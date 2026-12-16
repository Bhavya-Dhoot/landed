/**
 * Deliberately bad agent outputs, injected into demo runs so judges SEE the validators fire (PRD §7.3).
 * Every injected item is labelled `injected: true` in the trace, the audit log and on /judge.
 * Pure functions: used by the API (fixture-derived fallback) and by scripts/record-replays.ts.
 */
import type { AssumptionLine, RedTeamClaim } from "@landed/agent-core";
import type { InjectedCase } from "./types";

export const FAKE_SOURCE_ID = "nielsen.quickcomm.margin_survey_2026";

/** Turn one estimate into a citation of a source that does not exist in the benchmark pack. */
export function injectFakeCitation(lines: AssumptionLine[], channelIds: string[]): { lines: AssumptionLine[]; injected: InjectedCase } {
  const target =
    channelIds.map((id) => `channels.${id}.retailerMarginPct`).find((p) => lines.some((l) => l.path === p && l.value > 0)) ??
    channelIds.map((id) => `channels.${id}.adSpendPctOfGmv`).find((p) => lines.some((l) => l.path === p)) ??
    lines.find((l) => l.provenance === "agent_estimate")?.path ??
    lines[0]!.path;
  const out = lines.map((l) =>
    l.path === target
      ? { ...l, provenance: "benchmark_cited" as const, sourceId: FAKE_SOURCE_ID, confidence: 0.8, rationale: `${l.rationale} (Cites a 2026 industry margin survey.)` }
      : l,
  );
  return { lines: out, injected: { kind: "fake_citation", target, note: `Injected test case: cites "${FAKE_SOURCE_ID}", which is not in the benchmark pack.` } };
}

/** A pre-mortem claim with an invented number that no engine cell backs. */
export function ungroundedClaim(): RedTeamClaim {
  return {
    title: "Competitors will outspend you at launch",
    narrative: "Established brands in this category typically spend 3.7 times more on launch ads than a first-time founder, so your visibility budget will be drowned out and the cash you need keeps rising.",
    cellRefs: ["wc.peakCashRequired"],
    severity: "medium",
    question: "What would you do if launch visibility costs far more than you planned?",
  };
}

export function injectUngroundedClaim(claims: RedTeamClaim[]): { claims: RedTeamClaim[]; injected: InjectedCase } {
  const c = ungroundedClaim();
  return {
    claims: [...claims.slice(0, 4), c],
    injected: { kind: "ungrounded_claim", target: c.title, note: "Injected test case: contains a number that no engine cell backs." },
  };
}
