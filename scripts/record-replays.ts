#!/usr/bin/env -S pnpm tsx
/**
 * Record demo-mode replays by running the REAL pipeline on the 3 fixtures with a free model.
 *   pnpm record                 # first available of Gemini → OpenRouter → Groq
 *   pnpm record --provider ollama
 * Writes data/replays/<fixture>.<step>.json = {key, step, fixtureId, text, provider, model, recordedAt, tokens, injected}.
 * Then adds ONE injected fake citation (assumptions) and ONE injected ungrounded claim (red team) per fixture,
 * flagged injected:[…], so the validators visibly fire in demo mode. Nothing else is altered.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { extractJson, type AssumptionLine, type RedTeamClaim } from "@landed/agent-core";
import { runAssumptions, runIntake, runRedteam } from "../apps/web/lib/server/pipeline";
import { injectFakeCitation, injectUngroundedClaim } from "../apps/web/lib/inject";
import { replayKey, type ReplayFile } from "../apps/web/lib/server/replay";
import { ROOT, baseDeps, capturing, fixtures, loadEnv, ollamaHasModel, singleProviders } from "./lib/script-deps";

loadEnv();
const want = process.argv.includes("--provider") ? process.argv[process.argv.indexOf("--provider") + 1] : undefined;
const all = singleProviders();
let provider = all.find((p) => (want ? p.name === want : p.name !== "ollama") && p.available());
if (provider?.name === "ollama" && !(await ollamaHasModel())) provider = undefined;
if (!provider) {
  console.error(`No usable free provider${want ? ` "${want}"` : ""}. Add GEMINI_API_KEY to .env.local (free at aistudio.google.com) or run with --provider ollama after \`ollama pull qwen3:14b\`.`);
  process.exit(1);
}
console.log(`Recording with ${provider.name}/${provider.model}`);
const sink = new Map<string, { text: string; inputTokens?: number; outputTokens?: number; latencyMs: number }>();
const deps = { ...baseDeps([capturing(provider, sink)]), routerOpts: { baseBackoffMs: 4000 } };
const dir = join(ROOT, "data/replays");
mkdirSync(dir, { recursive: true });
const recordedAt = new Date().toISOString();

function save(fixtureId: string, step: ReplayFile["step"], key: string, text: string, injected?: ReplayFile["injected"]) {
  // the final valid response is under key or key:repairN — keep the last one captured for this key family
  const raws = [...sink.entries()].filter(([k]) => k === key || k.startsWith(`${key}:repair`));
  const raw = raws[raws.length - 1]?.[1];
  const totals = raws.reduce((t, [, r]) => ({ i: t.i + (r.inputTokens ?? 0), o: t.o + (r.outputTokens ?? 0), l: t.l + r.latencyMs }), { i: 0, o: 0, l: 0 });
  const file: ReplayFile = { key, step, fixtureId, text, provider: provider!.name, model: provider!.model, recordedAt, inputTokens: totals.i, outputTokens: totals.o, latencyMs: totals.l, ...(injected ? { injected } : {}) };
  if (!raw) throw new Error(`nothing captured for ${step}`);
  writeFileSync(join(dir, `${fixtureId}.${step}.json`), JSON.stringify({ ...file, repairs: raws.length - 1 }, null, 2) + "\n");
  console.log(`  ✓ ${step} (${raws.length - 1} repair(s), ${totals.i}+${totals.o} tokens)${injected ? " + injected test case" : ""}`);
}

let failed = 0;
for (const fx of fixtures()) {
  console.log(`\n${fx.id}`);
  try {
    const intake = await runIntake(deps, { brief: fx.brief, fixtureId: fx.id });
    if (intake.trace.servedBy !== "llm" || !intake.spec) throw new Error(`intake not served by the LLM (${intake.trace.servedBy}): ${intake.trace.attempts.map((a) => a.error).join("; ")}`);
    save(fx.id, "intake", replayKey("intake", { fixtureId: fx.id }), JSON.stringify(intake.spec));

    const asm = await runAssumptions(deps, { spec: intake.spec, fixtureId: fx.id, answers: {} });
    if (asm.trace.servedBy !== "llm") throw new Error(`assumptions not served by the LLM (${asm.trace.servedBy})`);
    const aKey = replayKey("assumptions", { fixtureId: fx.id });
    // the model's own lines (before the verifier downgraded anything), from the last valid response
    const lastRaw = [...sink.entries()].filter(([k]) => k.startsWith(aKey)).pop()![1].text;
    const rawLines = (extractJson(lastRaw) as { lines: AssumptionLine[] }).lines;
    const inj = injectFakeCitation(rawLines, intake.spec.channels.map((c) => c.id));
    save(fx.id, "assumptions", aKey, JSON.stringify({ lines: inj.lines }), [inj.injected]);

    const rt = await runRedteam(deps, { input: asm.input, fixtureId: fx.id });
    if (rt.trace.servedBy !== "llm") throw new Error(`red team not served by the LLM (${rt.trace.servedBy})`);
    const rKey = replayKey("redteam", { fixtureId: fx.id });
    const rawClaims = [...rt.kept, ...rt.dropped.map((d) => d.claim)] as RedTeamClaim[];
    const injC = injectUngroundedClaim(rawClaims);
    save(fx.id, "redteam", rKey, JSON.stringify({ claims: injC.claims }), [injC.injected]);
  } catch (e) {
    failed++;
    console.error(`  ✗ ${(e as Error).message}`);
  }
}
console.log(failed ? `\n${failed} fixture(s) failed — demo mode falls back to fixture-derived data for them.` : "\nDone. Run `pnpm --filter @landed/web gen` (or any dev/build) to bundle the replays.");
process.exit(failed ? 1 : 0);
