import { describe, expect, it } from "vitest";
import { runModel, validateInput } from "@landed/engine";
import { FIXTURES, GOLDEN } from "@/lib/fixtures";
import { buildModelInput, linesFromModel, requiredPaths, scaleDriver, specFromFixture } from "@/lib/model";

describe("model plumbing", () => {
  for (const fx of FIXTURES) {
    it(`${fx.id}: spec + fixture-derived lines rebuild the exact fixture → golden output`, () => {
      const spec = specFromFixture(fx);
      const { input, filled, conflicts } = buildModelInput(spec, linesFromModel(fx.model), { horizonDays: fx.model.horizonDays });
      expect(filled).toEqual([]);
      expect(conflicts).toEqual([]);
      expect(runModel(input)).toEqual(GOLDEN[fx.id]);
    });
  }
  it("missing paths are filled from the regional default template as low-confidence estimates", () => {
    const fx = FIXTURES[0]!;
    const { input, filled, meta } = buildModelInput(specFromFixture(fx), []);
    expect(validateInput(input)).toEqual([]);
    expect(filled.length).toBe(requiredPaths(fx.model.channels.map((c) => c.id)).length - 3); // 3 stated in the brief
    expect(input.cogs.conversionPerUnit.provenance).toBe("agent_estimate");
    expect(input.cogs.conversionPerUnit.confidence).toBe(0.3);
    expect(meta["cogs.conversionPerUnit"]?.filledFromDefault).toBe(true);
    expect(input.product.consumerPrice).toEqual({ value: 60, provenance: "founder_input" });
  });
  it("the founder's stated number wins over the agent (FR-3.3)", () => {
    const fx = FIXTURES[0]!;
    const lines = linesFromModel(fx.model).map((l) => (l.path === "supply.moqUnits" ? { ...l, value: 5000, provenance: "agent_estimate" as const } : l));
    const { input, conflicts } = buildModelInput(specFromFixture(fx), lines);
    expect(input.supply.moqUnits.value).toBe(10000);
    expect(conflicts[0]).toMatch(/your number wins/);
  });
  it("what-if scaling clamps percentages and expands channel wildcards", () => {
    const m = scaleDriver(FIXTURES[0]!.model, "channels.*.adSpendPctOfGmv", 10);
    expect(m.channels.every((c) => c.adSpendPctOfGmv.value === 0.95)).toBe(true);
    expect(FIXTURES[0]!.model.channels[0]!.adSpendPctOfGmv.value).toBe(0.12); // immutable
  });
});
