import { describe, expect, it } from "vitest";
import { createLandedStore, effectiveInput } from "@/lib/store";
import { FIXTURES } from "@/lib/fixtures";
import { linesFromModel, specFromFixture, buildModelInput } from "@/lib/model";
import { topDrivers } from "@landed/engine";
import type { AppTrace } from "@/lib/types";

const fx = FIXTURES[0]!;
const trace = (step: AppTrace["step"]): AppTrace => ({ step, mode: "demo", servedBy: "fixture", attempts: [], repairs: 0, ok: true, validationErrors: [], startedAt: "", latencyMs: 0, notes: [] });

function seeded() {
  const st = createLandedStore(false);
  const s = st.getState();
  s.loadFixture(fx.id, fx.brief);
  const spec = specFromFixture(fx);
  st.getState().applyIntake({ spec, trace: trace("intake") });
  return { st, spec };
}

describe("store", () => {
  it("API results never write the decision (FR-7.4)", () => {
    const { st, spec } = seeded();
    st.getState().saveBlindCall({ cm2PctByChannel: { blinkit: 0.3 }, peakCash: 1 });
    const before = JSON.stringify(st.getState().decision);
    const built = buildModelInput(spec, linesFromModel(fx.model), { horizonDays: fx.model.horizonDays });
    st.getState().applyAssumptions({ input: built.input, meta: built.meta, lines: [], citationVerdicts: [], topDrivers: topDrivers(built.input), filled: [], conflicts: [], trace: trace("assumptions") });
    st.getState().applyRedteam({ kept: [], dropped: [], lint: [], trace: trace("redteam") });
    expect(JSON.stringify(st.getState().decision)).toBe(before);
    expect(st.getState().decidedAt).toBeNull();
  });
  it("cannot reach assumptions before the blind call; saving it timestamps and advances", () => {
    const { st } = seeded();
    expect(st.getState().step).toBe("blind");
    expect(st.getState().go("assumptions")).toBe(false);
    st.getState().saveBlindCall({ cm2PctByChannel: { blinkit: 0.3 }, peakCash: 1 });
    expect(st.getState().blindCall?.recordedAt).toMatch(/^\d{4}-/);
    expect(st.getState().step).toBe("assumptions");
    expect(st.getState().audit.some((e) => e.type === "blind_call_saved")).toBe(true);
  });
  it("edits require a reason and become founder_input with editReason", () => {
    const { st, spec } = seeded();
    st.getState().skipBlindCall();
    const built = buildModelInput(spec, linesFromModel(fx.model), { horizonDays: fx.model.horizonDays });
    st.getState().applyAssumptions({ input: built.input, meta: built.meta, lines: [], citationVerdicts: [], topDrivers: topDrivers(built.input), filled: [], conflicts: [], trace: trace("assumptions") });
    expect(st.getState().editValue("cogs.conversionPerUnit", 5, "no")).toBe(false);
    expect(st.getState().editValue("cogs.conversionPerUnit", 5, "written quote from co-packer")).toBe(true);
    const eff = effectiveInput(st.getState())!;
    expect(eff.cogs.conversionPerUnit).toEqual({ value: 5, provenance: "founder_input", editReason: "written quote from co-packer", confidence: 1 });
  });
});
