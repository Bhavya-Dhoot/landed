import { describe, expect, it } from "vitest";
import {
  STEPS,
  blockedReason,
  canEnter,
  canShowEngineOutput,
  decisionErrors,
  emptyDecision,
  goTo,
  maxReachable,
  unresolvedLocks,
  type FlowState,
} from "@/lib/flow";

const base = (over: Partial<FlowState> = {}): FlowState => ({
  step: "brief",
  hasSpec: true,
  blindCall: null,
  blindSkippedAt: null,
  hasAssumptions: true,
  lockedDrivers: ["supply.moqUnits", "channels.*.adSpendPctOfGmv"],
  locks: {},
  channelIds: ["a", "b"],
  decision: emptyDecision(["a", "b"]),
  ...over,
});
const blind = { cm2PctByChannel: { a: 0.3 }, peakCash: 1000, recordedAt: "2026-12-17T10:00:00.000Z" };
const fullLocks = { "supply.moqUnits": { status: "confirmed" as const, at: "x" }, "channels.*.adSpendPctOfGmv": { status: "edited" as const, reason: "quote in writing", at: "x" } };

describe("flow guards", () => {
  it("no engine output before the blind call is saved", () => {
    expect(canShowEngineOutput(base())).toBe(false);
    expect(canEnter("reveal", base({ locks: fullLocks }))).toBe(false);
    expect(blockedReason("assumptions", base())).toMatch(/blind call/);
  });
  it("a saved blind call or a logged skip unlocks output", () => {
    expect(canShowEngineOutput(base({ blindCall: blind }))).toBe(true);
    expect(canShowEngineOutput(base({ blindSkippedAt: "2026-12-17T10:00:00Z" }))).toBe(true);
  });
  it("a blind call without a timestamp does not count", () => {
    expect(canShowEngineOutput(base({ blindCall: { ...blind, recordedAt: "" } }))).toBe(false);
  });
  it("cannot enter the blind call without a spec", () => {
    expect(canEnter("blind", base({ hasSpec: false }))).toBe(false);
  });
  it("ledger Continue is blocked until every locked driver is confirmed or edited with a reason", () => {
    const s = base({ blindCall: blind });
    expect(canEnter("reveal", s)).toBe(false);
    expect(unresolvedLocks(s)).toHaveLength(2);
    expect(canEnter("reveal", base({ blindCall: blind, locks: { "supply.moqUnits": { status: "confirmed", at: "x" } } }))).toBe(false);
    expect(canEnter("reveal", base({ blindCall: blind, locks: { ...fullLocks, "channels.*.adSpendPctOfGmv": { status: "edited", reason: "no", at: "x" } } }))).toBe(false);
    expect(canEnter("reveal", base({ blindCall: blind, locks: fullLocks }))).toBe(true);
  });
  it("the decision has no default verdict and needs written reasons", () => {
    const d = emptyDecision(["a", "b"]);
    expect(Object.values(d.channels).every((c) => c.verdict === null)).toBe(true);
    expect(decisionErrors(d, ["a", "b"]).length).toBeGreaterThan(0);
    const filled = {
      channels: {
        a: { verdict: "go" as const, rationale: "Strong CM2 and fast payment terms here.", modification: "" },
        b: { verdict: "no_go" as const, rationale: "too short", modification: "" },
      },
      whatWouldChangeMyMind: "A 5k MOQ quote in writing",
    };
    expect(decisionErrors(filled, ["a", "b"])).toEqual(["b: write a rationale of at least 20 characters"]);
    filled.channels.b.rationale = "Negative CM2 even at full price; revisit later.";
    expect(decisionErrors(filled, ["a", "b"])).toEqual([]);
  });
  it("memo is unreachable until the decision is complete", () => {
    const s = base({ blindCall: blind, locks: fullLocks });
    expect(canEnter("decision", s)).toBe(true);
    expect(canEnter("memo", s)).toBe(false);
    expect(maxReachable(s)).toBe("decision");
  });
  it("goTo refuses blocked transitions and keeps the current step", () => {
    expect(goTo("reveal", base({ step: "ledger", blindCall: blind }))).toBe("ledger");
    expect(goTo("reveal", base({ step: "ledger", blindCall: blind, locks: fullLocks }))).toBe("reveal");
  });
  it("steps are the 8 of PRD §8.1 in order", () => {
    expect(STEPS).toEqual(["brief", "blind", "assumptions", "ledger", "reveal", "redteam", "decision", "memo"]);
  });
});
