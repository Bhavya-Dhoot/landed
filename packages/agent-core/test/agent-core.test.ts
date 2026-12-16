import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { runModel } from "@landed/engine";
import {
  AssumptionSetZ,
  ProviderError,
  extractJson,
  groundClaims,
  routeGenerate,
  sha256,
  structuredCall,
  verifyCitations,
  type BenchmarkEntry,
  type LlmProvider,
} from "../src/index.js";

const fake = (name: string, outputs: (string | ProviderError)[]): LlmProvider & { calls: number } => {
  const p = {
    name,
    model: `${name}-m`,
    calls: 0,
    available: () => true,
    async generate() {
      const o = outputs[Math.min(p.calls, outputs.length - 1)]!;
      p.calls++;
      if (o instanceof ProviderError) throw o;
      return { text: o, provider: name, model: `${name}-m`, latencyMs: 1 };
    },
  };
  return p;
};
const noSleep = { sleep: async () => {}, baseBackoffMs: 0 };

describe("router", () => {
  it("retries 429 then fails over to the next provider", async () => {
    const a = fake("gemini", [new ProviderError("429", 429, true)]);
    const b = fake("openrouter", ['{"ok":true}']);
    const { response, attempts } = await routeGenerate([a, b], { step: "intake", system: "", user: "" }, noSleep);
    expect(response.provider).toBe("openrouter");
    expect(a.calls).toBe(2);
    expect(attempts.filter((x) => !x.ok)).toHaveLength(2);
  });
  it("does not retry non-retryable errors on the same provider", async () => {
    const a = fake("gemini", [new ProviderError("400", 400, false)]);
    const b = fake("groq", ['{"ok":1}']);
    await routeGenerate([a, b], { step: "intake", system: "", user: "" }, noSleep);
    expect(a.calls).toBe(1);
  });
});

describe("structured output", () => {
  it("extracts JSON from fenced chatter", () => {
    expect(extractJson('Sure!\n```json\n{"a":[1,2]}\n```\nhope this helps')).toEqual({ a: [1, 2] });
    expect(extractJson('blah {"a":"x}y","b":{"c":1}} trailing')).toEqual({ a: "x}y", b: { c: 1 } });
  });
  it("repairs once with validation errors, then succeeds", async () => {
    const good = JSON.stringify({ lines: Array.from({ length: 5 }, (_, i) => ({ path: "cogs.bomPerUnit", value: i, provenance: "agent_estimate", confidence: 0.4, rationale: "typical range" })) });
    const p = fake("gemini", ['{"lines": []}', good]);
    const { data, trace } = await structuredCall([p], { step: "assumptions", system: "", user: "u" }, AssumptionSetZ, noSleep);
    expect(data.lines).toHaveLength(5);
    expect(trace.repairs).toBe(1);
    expect(trace.validationErrors.length).toBeGreaterThan(0);
  });
  it("throws StepFailed (so UI falls back to manual form) after repairs exhausted", async () => {
    const p = fake("gemini", ["not json at all"]);
    await expect(structuredCall([p], { step: "assumptions", system: "", user: "u" }, AssumptionSetZ, noSleep)).rejects.toThrow(/failed/);
  });
});

describe("citation verifier", () => {
  const snapshot = "Quick commerce platforms take a real cut that is often 30-45% of MRP once ads and promos are counted.";
  const entry: BenchmarkEntry = {
    id: "in.qc.take",
    region: "IN",
    metric: "qc.effective_take_pct_of_mrp",
    appliesTo: ["channels.*.retailerMarginPct"],
    min: 0.3,
    max: 0.45,
    unit: "fraction",
    sourceTitle: "Test source",
    sourceUrl: "https://example.org",
    quote: "often 30–45% of MRP", // en-dash normalised to hyphen
    snapshotFile: "in.qc.take.txt",
    snapshotSha256: sha256(snapshot),
    verified: true,
  };
  const read = (f: string) => (f === "in.qc.take.txt" ? snapshot : null);
  const line = (value: number, sourceId = "in.qc.take", path = "channels.blinkit.retailerMarginPct") => ({ path, value, provenance: "benchmark_cited" as const, sourceId, confidence: 0.8, rationale: "cited" });

  it("accepts a quote present in the snapshot with an in-range value", () => {
    const { verdicts } = verifyCitations([line(0.35)], [entry], read);
    expect(verdicts[0]!.accepted).toBe(true);
  });
  it("downgrades out-of-range, unknown-source, wrong-path and tampered citations", () => {
    const { lines, verdicts } = verifyCitations(
      [line(0.6), line(0.35, "nope"), line(0.35, "in.qc.take", "cogs.bomPerUnit")],
      [entry],
      read,
    );
    expect(verdicts.every((v) => !v.accepted)).toBe(true);
    expect(lines.every((l) => l.provenance === "agent_estimate" && l.confidence <= 0.4)).toBe(true);
    const tampered = verifyCitations([line(0.35)], [entry], () => snapshot + " edited");
    expect(tampered.verdicts[0]!.reason).toMatch(/hash mismatch/);
  });
});

describe("red-team grounding", () => {
  const fx = JSON.parse(readFileSync(new URL("../../../data/fixtures/nourish-bar-in.json", import.meta.url), "utf8"));
  const r = runModel(fx.model);
  const cm2 = r.cells["ch.blinkit.cm2"]!;
  it("keeps claims whose numbers match referenced cells", () => {
    const { kept } = groundClaims(
      [{ title: "Blinkit loses money per unit", narrative: `Each Blinkit unit has a CM2 of ${cm2.toFixed(1)} after ads and listing.`, cellRefs: ["ch.blinkit.cm2"], severity: "high", question: "What price fixes this?" }],
      r.cells,
    );
    expect(kept).toHaveLength(1);
  });
  it("drops claims with invented numbers or unknown cells", () => {
    const { kept, dropped } = groundClaims(
      [
        { title: "Made up", narrative: "Blinkit CM2 is 42% which is great for the brand overall.", cellRefs: ["ch.blinkit.cm2"], severity: "low", question: "Really sure?" },
        { title: "Ghost cell", narrative: "This references a cell that does not exist at all.", cellRefs: ["ch.zepto.cm2"], severity: "low", question: "Really sure?" },
      ],
      r.cells,
    );
    expect(kept).toHaveLength(0);
    expect(dropped.map((d) => d.reason).join("|")).toMatch(/not backed/);
    expect(dropped.map((d) => d.reason).join("|")).toMatch(/unknown cell/);
  });
});
