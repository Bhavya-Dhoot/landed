/**
 * Pipeline + chaos tests with mocked providers (no network):
 * templating, replay-key stability, 429 failover, JSON repair, all-down → guided form,
 * citation verifier on injected fakes, grounding validator on injected claims, server-side engine re-run.
 */
import { describe, expect, it } from "vitest";
import { ProviderError, replayProvider, type LlmProvider, type LlmRequest } from "@landed/agent-core";
import { runModel } from "@landed/engine";
import { FIXTURES } from "@/lib/fixtures";
import { linesFromModel, specFromFixture } from "@/lib/model";
import { runAssumptions, runIntake, runRedteam, sanitiseLines, type PipelineDeps } from "@/lib/server/pipeline";
import { canonicalJson, fill, renderPrompt, stripPii } from "@/lib/server/template";
import { replayKey, stepPayload } from "@/lib/server/replay";
import { createLimiter } from "@/lib/server/ratelimit";
import promptsJson from "@/lib/generated/prompts.json";
import serverData from "@/lib/generated/server-data.json";
import type { BenchmarkEntry } from "@landed/agent-core";
import { FAKE_SOURCE_ID } from "@/lib/inject";

const fx = FIXTURES[0]!; // nourish-bar-in
const prompts = promptsJson as Record<string, string>;
const SD = serverData as unknown as { pack: { entries: BenchmarkEntry[] }; snapshots: Record<string, string> };

function mock(name: string, script: (req: LlmRequest, n: number) => string | Error): LlmProvider & { calls: number } {
  const p = {
    name,
    model: `${name}-model`,
    calls: 0,
    available: () => true,
    async generate(req: LlmRequest) {
      const out = script(req, p.calls++);
      if (out instanceof Error) throw out;
      return { text: out, provider: name, model: `${name}-model`, latencyMs: 1, inputTokens: 100, outputTokens: 50 };
    },
  };
  return p;
}
const http = (status: number) => new ProviderError(`HTTP ${status}`, status, status === 429 || status >= 500);

function deps(providers: LlmProvider[], over: Partial<PipelineDeps> = {}): PipelineDeps {
  return { mode: "live", providers, replays: [], fixtures: FIXTURES, pack: [], snapshots: {}, prompts, routerOpts: { sleep: async () => {}, baseBackoffMs: 1 }, ...over };
}
const specJson = () => JSON.stringify(specFromFixture(fx));

describe("templating", () => {
  it("fills {{vars}} and splits system/user at # USER TEMPLATE", () => {
    const p = renderPrompt(prompts.intake!, { brief: "BRIEF-X", bom_csv: "" });
    expect(p.system).toMatch(/intake parser/);
    expect(p.system).not.toContain("BRIEF-X");
    expect(p.user).toContain("BRIEF-X");
  });
  it("throws on a missing variable instead of sending a broken prompt", () => {
    expect(() => fill("hi {{name}}", {})).toThrow(/name/);
  });
  it("every prompt file's variables are known to the pipeline", () => {
    const known = new Set(["brief", "bom_csv", "currency", "required_paths", "intake_spec_json", "benchmark_pack_verified_json", "top_drivers", "warnings", "cells_table"]);
    for (const [name, text] of Object.entries(prompts)) for (const m of text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)) expect(known.has(m[1]!), `${name}: ${m[1]}`).toBe(true);
  });
  it("strips emails and phone numbers but keeps prices", () => {
    const out = stripPii("Mail ananya@example.com or call +91 98765 43210. MRP ₹60, MOQ 10,000.");
    expect(out).not.toMatch(/example\.com|98765/);
    expect(out).toContain("₹60");
    expect(out).toContain("10,000");
  });
});

describe("replay keys", () => {
  it("are stable across key order and differ by step", () => {
    expect(canonicalJson({ b: 1, a: [2, { d: 1, c: 2 }] })).toBe('{"a":[2,{"c":2,"d":1}],"b":1}');
    expect(replayKey("intake", { a: 1, b: 2 })).toBe(replayKey("intake", { b: 2, a: 1 }));
    expect(replayKey("intake", { a: 1 })).not.toBe(replayKey("redteam", { a: 1 }));
  });
  it("sample brands key on the fixture id so a recording survives ledger edits", () => {
    expect(stepPayload("kombu-fr", { anything: 1 })).toEqual({ fixtureId: "kombu-fr" });
    expect(stepPayload(undefined, { x: 1 })).toEqual({ x: 1 });
  });
});

describe("intake", () => {
  it("chaos: 429 on Gemini fails over to the next provider (visible in the trace)", async () => {
    const gem = mock("gemini", () => http(429));
    const or = mock("openrouter", () => specJson());
    const r = await runIntake(deps([gem, or]), { brief: fx.brief });
    expect(r.spec?.productName).toBe("Nourish Bar");
    expect(gem.calls).toBe(2); // retried once with backoff
    expect(r.trace.attempts.map((a) => `${a.provider}:${a.status}`)).toEqual(["gemini:429", "gemini:429", "openrouter:200"]);
    expect(r.trace.provider).toBe("openrouter");
  });
  it("chaos: invalid JSON → one repair call with the validation errors → success", async () => {
    const p = mock("gemini", (req, n) => (n === 0 ? '{"productName": 5}' : (expect(req.user).toMatch(/INVALID/), specJson())));
    const r = await runIntake(deps([p]), { brief: fx.brief });
    expect(r.spec).toBeDefined();
    expect(r.trace.repairs).toBe(1);
    expect(r.trace.validationErrors.length).toBeGreaterThan(0);
  });
  it("chaos: all providers down → guided form, never a dead end", async () => {
    const r = await runIntake(deps([mock("gemini", () => http(503)), mock("groq", () => http(500))]), { brief: "A custom brief that is not a sample brand at all." });
    expect(r.fallback).toBe("form");
    expect(r.spec).toBeUndefined();
    expect(r.trace.notes.join(" ")).toMatch(/form instead/);
  });
  it("demo mode with no recording serves the fixture spec, labelled honestly", async () => {
    const r = await runIntake(deps([replayProvider({})], { mode: "demo" }), { brief: fx.brief, fixtureId: fx.id });
    expect(r.spec).toEqual(specFromFixture(fx));
    expect(r.trace.servedBy).toBe("fixture");
  });
  it("demo mode serves a recording when one exists", async () => {
    const key = replayKey("intake", { fixtureId: fx.id });
    const r = await runIntake(
      deps([replayProvider({ [key]: specJson() })], { mode: "demo", replays: [{ key, step: "intake", text: specJson(), provider: "gemini", model: "gemini-2.5-flash", recordedAt: "2026-12-17T00:00:00Z", inputTokens: 900 }] }),
      { brief: fx.brief, fixtureId: fx.id },
    );
    expect(r.trace.servedBy).toBe("replay");
    expect(r.trace.inputTokens).toBe(900);
    expect(r.trace.notes[0]).toMatch(/Recorded from gemini/);
  });
});

describe("assumptions", () => {
  it("fixture fallback: the real citation is verified and the injected fake one is rejected", async () => {
    const r = await runAssumptions(deps([replayProvider({})], { mode: "demo", pack: SD.pack.entries, snapshots: SD.snapshots }), { spec: specFromFixture(fx), fixtureId: fx.id });
    const ok = r.citationVerdicts.filter((v) => v.accepted);
    expect(ok.map((v) => v.sourceId)).toEqual(["in.blinkit.listing_fee"]);
    expect(r.input.channels[0]!.listingFeeFixed.provenance).toBe("benchmark_cited");
    const rej = r.citationVerdicts.filter((v) => !v.accepted);
    expect(rej).toHaveLength(1);
    expect(rej[0]!.injected).toBe(true);
    expect(rej[0]!.sourceId).toBe(FAKE_SOURCE_ID);
    expect(rej[0]!.reason).toMatch(/not in the benchmark pack/);
    // downgraded, value unchanged → engine output still equals the golden fixture
    expect(runModel(r.input)).toEqual(runModel(fx.model));
    expect(r.topDrivers).toHaveLength(5);
  });
  it("LLM lines with bad paths or out-of-range percents are dropped and defaults fill the gaps", async () => {
    const lines = linesFromModel(fx.model).map((l) => (l.path === "product.taxRate" ? { ...l, value: 18 } : l));
    lines.push({ path: "channels.nope.monthlyUnits", value: 1, provenance: "agent_estimate", confidence: 0.3, rationale: "bogus" });
    const p = mock("gemini", () => JSON.stringify({ lines }));
    const r = await runAssumptions(deps([p]), { spec: specFromFixture(fx) });
    expect(r.filled).toEqual(["product.taxRate"]);
    expect(r.input.product.taxRate.value).toBe(0.18);
    expect(r.trace.notes.join(" ")).toMatch(/out of range/);
  });
  it("all providers down on a custom brief → regional defaults, all estimates", async () => {
    const r = await runAssumptions(deps([mock("gemini", () => http(500))]), { spec: { ...specFromFixture(fx), statedConsumerPrice: null } });
    expect(r.trace.servedBy).toBe("defaults");
    expect(r.filled.length).toBeGreaterThan(40);
  });
  it("sanitiseLines keeps only known, in-range lines", () => {
    const { lines, notes } = sanitiseLines(
      [
        { path: "cogs.wastagePct", value: 1.2, provenance: "agent_estimate", confidence: 0.3, rationale: "x x x" },
        { path: "cogs.bomPerUnit", value: 3, provenance: "agent_estimate", confidence: 0.3, rationale: "x x x" },
      ],
      ["cogs.wastagePct", "cogs.bomPerUnit"],
    );
    expect(lines.map((l) => l.path)).toEqual(["cogs.bomPerUnit"]);
    expect(notes).toHaveLength(1);
  });
});

describe("citation verifier against the committed benchmark pack", () => {
  it("accepts a verified source in range; rejects out-of-range, wrong path and tampered snapshots", async () => {
    const { verifyCitations } = await import("@landed/agent-core");
    const line = (path: string, value: number, sourceId: string) => ({ path, value, provenance: "benchmark_cited" as const, sourceId, confidence: 0.8, rationale: "cited" });
    const read = (f: string) => SD.snapshots[f] ?? null;
    const v = verifyCitations(
      [line("product.taxRate", 0.05, "ae.vat.standard"), line("product.taxRate", 0.18, "ae.vat.standard"), line("cogs.bomPerUnit", 0.05, "ae.vat.standard")],
      SD.pack.entries,
      read,
    ).verdicts;
    expect(v.map((x) => x.accepted)).toEqual([true, false, false]);
    expect(v[1]!.reason).toMatch(/outside cited range/);
    expect(v[2]!.reason).toMatch(/does not apply/);
    const tampered = verifyCitations([line("product.taxRate", 0.05, "ae.vat.standard")], SD.pack.entries, (f) => (read(f) ?? "") + " edited").verdicts[0]!;
    expect(tampered.reason).toMatch(/hash mismatch/);
  });
});

describe("red team", () => {
  const cells = runModel(fx.model).cells;
  it("grounding drops a claim with an invented number and keeps a grounded one", async () => {
    const p = mock("gemini", () =>
      JSON.stringify({
        claims: [
          { title: "MOQ outlives the shelf", narrative: `The MOQ is ${Math.round(cells["moq.daysOfCover"]!)} days of stock against ${Math.round(cells["moq.sellableWindowDays"]!)} sellable days.`, cellRefs: ["moq.daysOfCover", "moq.sellableWindowDays"], severity: "high", question: "What MOQ would sell through in time?" },
          { title: "Invented", narrative: "Retail partners usually demand 42 days of extra credit on every invoice.", cellRefs: ["wc.dsoWeighted"], severity: "low", question: "What then?" },
          { title: "Ghost cell", narrative: "This references a cell that the engine never produced at all.", cellRefs: ["ch.nowhere.cm2"], severity: "low", question: "What then?" },
        ],
      }),
    );
    const r = await runRedteam(deps([p]), { input: fx.model });
    expect(r.kept.map((c) => c.title)).toEqual(["MOQ outlives the shelf"]);
    expect(r.dropped.map((d) => d.reason)).toEqual([expect.stringMatching(/42/), expect.stringMatching(/unknown cell/)]);
  });
  it("fixture fallback: rule-based claims all survive and the injected one is dropped", async () => {
    for (const f of FIXTURES) {
      const r = await runRedteam(deps([replayProvider({})], { mode: "demo" }), { input: f.model, fixtureId: f.id });
      expect(r.trace.servedBy).toBe("rules");
      expect(r.kept.length).toBeGreaterThanOrEqual(2);
      expect(r.dropped).toHaveLength(1);
      expect(r.dropped[0]!.injected).toBe(true);
    }
  });
  it("re-runs the engine server-side: an invalid client input is rejected, not trusted", async () => {
    const bad = JSON.parse(JSON.stringify(fx.model));
    bad.product.taxRate.value = 7;
    await expect(runRedteam(deps([mock("g", () => "{}")]), { input: bad })).rejects.toThrow(/Invalid engine input/);
  });
  it("lints recommendations (the founder decides)", async () => {
    const p = mock("gemini", () =>
      JSON.stringify({ claims: [{ title: "Channel call", narrative: "You should launch on Amazon first because the margin there is healthier overall.", cellRefs: ["blended.cm2"], severity: "low", question: "Which channel?" }] }),
    );
    const r = await runRedteam(deps([p]), { input: fx.model });
    expect(r.lint).toHaveLength(1);
  });
});

describe("rate limit", () => {
  it("caps live runs per IP per day and globally", () => {
    const l = createLimiter(2, 3);
    const t = Date.parse("2026-12-17T10:00:00Z");
    expect(l.check("a", t).ok).toBe(true);
    expect(l.check("a", t).ok).toBe(true);
    expect(l.check("a", t).ok).toBe(false);
    expect(l.check("b", t).ok).toBe(true);
    expect(l.check("c", t).ok).toBe(false); // global cap 3
    expect(l.check("a", t + 86_400_000).ok).toBe(true); // next day resets
  });
});
