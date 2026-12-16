/**
 * The three LLM steps. Each one: template prompt → structuredCall (zod + one repair) → code validators.
 * Failure never dead-ends: intake → guided form; assumptions → fixture or regional defaults;
 * red team → rule-based grounded claims. Numbers always come from @landed/engine.
 */
import { runModel, topDrivers, validateInput, type ModelInput } from "@landed/engine";
import {
  AssumptionSetZ,
  IntakeSpecZ,
  RedTeamZ,
  StepFailed,
  groundClaims,
  structuredCall,
  verifyCitations,
  type AssumptionLine,
  type BenchmarkEntry,
  type IntakeSpec,
  type LlmProvider,
  type RedTeamClaim,
  type RouterOptions,
  type StepTrace,
} from "@landed/agent-core";
import { buildModelInput, fieldOf, linesFromModel, requiredPaths, specFromFixture, type Fixture } from "../model";
import { injectFakeCitation, injectUngroundedClaim } from "../inject";
import type { AppTrace, AssumptionsResponse, CitationVerdictLite, DroppedClaim, InjectedCase, IntakeResponse, LandedMode, RedTeamResponse } from "../types";
import { renderPrompt, stripPii } from "./template";
import { replayKey, stepPayload, type ReplayFile } from "./replay";
import { rulesRedTeam } from "./rules-redteam";

export interface PipelineDeps {
  mode: LandedMode;
  providers: LlmProvider[];
  replays: ReplayFile[];
  fixtures: Fixture[];
  pack: BenchmarkEntry[];
  snapshots: Record<string, string>;
  prompts: Record<string, string>;
  routerOpts?: RouterOptions;
  includePrompts?: boolean;
}

function newTrace(step: StepTrace["step"], mode: LandedMode): AppTrace {
  return { step, mode, servedBy: "llm", attempts: [], repairs: 0, ok: false, validationErrors: [], startedAt: new Date().toISOString(), latencyMs: 0, notes: [] };
}

function finish(trace: AppTrace, t0: number, st?: StepTrace): AppTrace {
  const out: AppTrace = st ? { ...trace, ...st } : trace;
  if (st?.provider === "replay") out.servedBy = "replay";
  out.latencyMs = Date.now() - t0;
  return out;
}

function replayMeta(deps: PipelineDeps, key: string): ReplayFile | undefined {
  return deps.replays.find((r) => r.key === key);
}

/** When a replay served the call, report the model that originally produced it. */
function annotateReplay(trace: AppTrace, rec: ReplayFile | undefined): void {
  if (trace.servedBy !== "replay" || !rec) return;
  trace.notes.push(`Recorded from ${rec.provider}/${rec.model} on ${rec.recordedAt.slice(0, 10)}; validators and engine ran live.`);
  if (rec.inputTokens) trace.inputTokens = rec.inputTokens;
  if (rec.outputTokens) trace.outputTokens = rec.outputTokens;
  if (rec.injected?.length) trace.injected = rec.injected;
}

async function call<T>(deps: PipelineDeps, step: StepTrace["step"], prompt: { system: string; user: string }, key: string, schema: Parameters<typeof structuredCall<T>>[2]) {
  return structuredCall<T>(deps.providers, { step, system: prompt.system, user: prompt.user, replayKey: key }, schema, deps.routerOpts);
}

/* ---------------------------------- intake ---------------------------------- */

export async function runIntake(deps: PipelineDeps, body: { brief: string; bomCsv?: string; fixtureId?: string }): Promise<IntakeResponse> {
  const t0 = Date.now();
  const trace = newTrace("intake", deps.mode);
  const fixture = deps.fixtures.find((f) => f.id === body.fixtureId);
  const brief = stripPii(body.brief.slice(0, 4000));
  const bom = stripPii((body.bomCsv ?? "").split("\n").slice(0, 200).join("\n"));
  if (brief !== body.brief.slice(0, 4000)) trace.notes.push("Emails/phone numbers were removed from the brief before it left the server.");
  const prompt = renderPrompt(deps.prompts.intake ?? "", { brief, bom_csv: bom });
  if (deps.includePrompts) trace.prompt = prompt;
  const key = replayKey("intake", stepPayload(fixture?.id, { brief, bom }));
  try {
    const { data, trace: st } = await call<IntakeSpec>(deps, "intake", prompt, key, IntakeSpecZ);
    const out = finish(trace, t0, st);
    annotateReplay(out, replayMeta(deps, key));
    return { spec: data, trace: out };
  } catch (e) {
    const st = e instanceof StepFailed ? e.trace : undefined;
    const out = finish(trace, t0, st);
    if (fixture) {
      out.servedBy = "fixture";
      out.ok = true;
      out.notes.push("No AI response available; used the sample brand's known spec (fictional fixture).");
      return { spec: specFromFixture(fixture), trace: out };
    }
    out.servedBy = "defaults";
    out.notes.push("The AI couldn't produce a valid draft, so here's the form instead (nothing lost).");
    return { fallback: "form", trace: out };
  }
}

/* -------------------------------- assumptions ------------------------------- */

/** Drop lines for unknown paths and values outside what the engine accepts; defaults fill the gaps. */
export function sanitiseLines(lines: AssumptionLine[], paths: string[]): { lines: AssumptionLine[]; notes: string[] } {
  const allowed = new Set(paths);
  const notes: string[] = [];
  const out = lines.filter((l) => {
    if (!allowed.has(l.path)) {
      notes.push(`Ignored a line for unknown path ${l.path}.`);
      return false;
    }
    const kind = fieldOf(l.path)?.kind;
    const bad = kind === "pct" ? l.value < 0 || l.value >= 1 : l.value < 0;
    if (bad) notes.push(`Rejected ${l.path} = ${l.value} (out of range); the default template fills it.`);
    return !bad;
  });
  return { lines: out, notes };
}

export async function runAssumptions(
  deps: PipelineDeps,
  body: { spec: IntakeSpec; fixtureId?: string; answers?: Record<string, string> },
): Promise<AssumptionsResponse> {
  const t0 = Date.now();
  const trace = newTrace("assumptions", deps.mode);
  const spec = IntakeSpecZ.parse(body.spec);
  const fixture = deps.fixtures.find((f) => f.id === body.fixtureId);
  const paths = requiredPaths(spec.channels.map((c) => c.id));
  const verifiedPack = deps.pack.filter((e) => e.verified);
  const prompt = renderPrompt(deps.prompts.assumptions ?? "", {
    currency: spec.currency,
    required_paths: paths.join("\n"),
    intake_spec_json: JSON.stringify({ ...spec, founderAnswers: body.answers ?? {} }, null, 1),
    benchmark_pack_verified_json: JSON.stringify(
      verifiedPack.map(({ id, region, metric, appliesTo, min, max, unit, currency, sourceTitle, caveat }) => ({ id, region, metric, appliesTo, min, max, unit, currency, sourceTitle, caveat })),
    ),
  });
  if (deps.includePrompts) trace.prompt = prompt;
  const key = replayKey("assumptions", stepPayload(fixture?.id, { spec, answers: body.answers ?? {} }));

  let lines: AssumptionLine[] = [];
  let out: AppTrace;
  try {
    const { data, trace: st } = await call<{ lines: AssumptionLine[] }>(deps, "assumptions", prompt, key, AssumptionSetZ);
    out = finish(trace, t0, st);
    annotateReplay(out, replayMeta(deps, key));
    lines = data.lines;
  } catch (e) {
    out = finish(trace, t0, e instanceof StepFailed ? e.trace : undefined);
    if (fixture) {
      out.servedBy = "fixture";
      out.ok = true;
      out.notes.push("No AI response available; drafted from the sample brand's fixture (fictional). One citation is injected as a test case.");
      const inj = injectFakeCitation(linesFromModel(fixture.model), spec.channels.map((c) => c.id));
      lines = inj.lines;
      out.injected = [inj.injected];
    } else {
      out.servedBy = "defaults";
      out.notes.push("The AI couldn't draft assumptions, so every value comes from the regional default template (estimates, confidence 0.3). Please review them all.");
    }
  }

  const clean = sanitiseLines(lines, paths);
  out.notes.push(...clean.notes);
  const { lines: checked, verdicts } = verifyCitations(clean.lines, deps.pack, (f) => deps.snapshots[f] ?? null);
  const injectedPaths = new Set((out.injected ?? []).filter((i) => i.kind === "fake_citation").map((i) => i.target));
  const citationVerdicts: CitationVerdictLite[] = verdicts.map((v) => {
    const c: CitationVerdictLite = { path: v.path, accepted: v.accepted, reason: v.reason, injected: injectedPaths.has(v.path) };
    const sid = lines.find((l) => l.path === v.path)?.sourceId;
    if (sid) c.sourceId = sid;
    const url = deps.pack.find((e) => e.id === sid)?.sourceUrl;
    if (v.accepted && url) c.sourceUrl = url;
    return c;
  });
  const built = buildModelInput(spec, checked, fixture?.model.horizonDays ? { horizonDays: fixture.model.horizonDays } : {});
  const issues = validateInput(built.input);
  if (issues.length) throw new Error(`Assembled input failed engine validation: ${issues.join("; ")}`);
  return {
    input: built.input,
    meta: built.meta,
    lines: checked,
    citationVerdicts,
    topDrivers: topDrivers(built.input, 5),
    filled: built.filled,
    conflicts: built.conflicts,
    trace: out,
  };
}

/* ---------------------------------- red team --------------------------------- */

const RECOMMEND_RE = /\b(you should|we recommend|i recommend|you must|launch on .* first)\b/i;

export async function runRedteam(deps: PipelineDeps, body: { input: ModelInput; fixtureId?: string }): Promise<RedTeamResponse> {
  const t0 = Date.now();
  const trace = newTrace("redteam", deps.mode);
  const input = body.input;
  // Re-run the engine server-side: never trust cells sent by the client.
  const result = runModel(input);
  const drivers = topDrivers(input, 5);
  const fixture = deps.fixtures.find((f) => f.id === body.fixtureId);
  const cellsTable = Object.entries(result.cells)
    .filter(([k]) => !/^cash\.w\d+\./.test(k) || k === `cash.w${result.workingCapital.peakCashWeek}.cumulative`)
    .map(([k, v]) => `${k} = ${v}`)
    .join("\n");
  const prompt = renderPrompt(deps.prompts.redteam ?? "", {
    top_drivers: drivers.join(", "),
    warnings: result.warnings.join(" | ") || "none",
    cells_table: cellsTable,
  });
  if (deps.includePrompts) trace.prompt = prompt;
  const key = replayKey("redteam", stepPayload(fixture?.id, input));

  let claims: RedTeamClaim[];
  let out: AppTrace;
  try {
    const { data, trace: st } = await call<{ claims: RedTeamClaim[] }>(deps, "redteam", prompt, key, RedTeamZ);
    out = finish(trace, t0, st);
    annotateReplay(out, replayMeta(deps, key));
    claims = data.claims;
  } catch (e) {
    out = finish(trace, t0, e instanceof StepFailed ? e.trace : undefined);
    out.servedBy = "rules";
    out.ok = true;
    out.notes.push("No AI response available; these claims are rule-based (no LLM) and built only from engine cells.");
    claims = rulesRedTeam(result);
    if (fixture) {
      const inj = injectUngroundedClaim(claims);
      claims = inj.claims;
      out.injected = [inj.injected];
    }
  }

  const { kept, dropped } = groundClaims(claims, result.cells);
  const injectedTitles = new Set((out.injected ?? []).filter((i) => i.kind === "ungrounded_claim").map((i) => i.target));
  const lint = kept
    .filter((c) => RECOMMEND_RE.test(`${c.narrative} ${c.question}`))
    .map((c) => `"${c.title}" reads like a recommendation; the founder decides, not the agent.`);
  if (fixture && out.servedBy === "replay" && JSON.stringify(result.cells) !== JSON.stringify(runModel(fixture.model).cells))
    out.notes.push("Claims were recorded against the unedited sample brand; any whose numbers no longer match your edited model are dropped.");
  const droppedOut: DroppedClaim[] = dropped.map((d) => ({ ...d, injected: injectedTitles.has(d.claim.title) }));
  return { kept, dropped: droppedOut, lint, trace: out };
}

export type { InjectedCase };
