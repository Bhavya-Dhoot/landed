/**
 * Rule-based pre-mortem used ONLY when no LLM response is available. No model involved: each claim is
 * assembled from engine cells and still passes through groundClaims() like any LLM claim.
 */
import type { ModelResult } from "@landed/engine";
import type { RedTeamClaim } from "@landed/agent-core";

const r0 = (n: number) => Math.round(n);

export function rulesRedTeam(r: ModelResult): RedTeamClaim[] {
  const claims: RedTeamClaim[] = [];
  const worst = [...r.channels].sort((a, b) => a.cm2Pct - b.cm2Pct)[0];
  if (worst) {
    claims.push({
      title: `${worst.id} keeps the least of each sale`,
      narrative: `On ${worst.id}, contribution after ads and listing (CM2) is ${r0(worst.cm2Pct * 100)}% of the ex-tax price. If velocity or promo depth slips, this channel eats cash faster than it returns it.`,
      cellRefs: [`ch.${worst.id}.cm2Pct`],
      severity: worst.cm2Pct < 0 ? "high" : "medium",
      question: `What would have to be true about ${worst.id} fees or price for this channel to earn its place in the first run?`,
    });
  }
  const leakiest = [...r.channels].sort((a, b) => a.netRealisationPctOfConsumerPrice - b.netRealisationPctOfConsumerPrice)[0];
  if (leakiest && leakiest.id !== worst?.id) {
    claims.push({
      title: `The price on the pack is not your revenue on ${leakiest.id}`,
      narrative: `Only ${r0(leakiest.netRealisationPctOfConsumerPrice * 100)}% of the list price reaches you on ${leakiest.id} after tax, margins, fees, freight and returns.`,
      cellRefs: [`ch.${leakiest.id}.netRealisationPctOfConsumerPrice`],
      severity: "medium",
      question: `Which line of that waterfall could you realistically negotiate down before signing?`,
    });
  }
  if (r.moq.expiryRisk) {
    claims.push({
      title: "The MOQ outlives its shelf life",
      narrative: `The MOQ is ${r0(r.moq.daysOfCover)} days of stock, but only ${r0(r.moq.sellableWindowDays)} days are sellable before retailers reject it, leaving about ${r0(r.moq.unitsAtRiskOfExpiry)} units at risk.`,
      cellRefs: ["moq.daysOfCover", "moq.sellableWindowDays", "moq.unitsAtRiskOfExpiry"],
      severity: "high",
      question: "What MOQ, or what sell-through, would you need for the whole run to sell before it expires?",
    });
  }
  claims.push({
    title: "Cash runs out before the money comes back",
    narrative:
      r.workingCapital.breakevenWeek === null
        ? `You need ${r0(r.workingCapital.peakCashRequired)} in the bank at the low point (week ${r.workingCapital.peakCashWeek}), and the run does not pay itself back within the horizon.`
        : `You need ${r0(r.workingCapital.peakCashRequired)} in the bank at the low point (week ${r.workingCapital.peakCashWeek}); cash only turns positive again in week ${r.workingCapital.breakevenWeek}.`,
    cellRefs:
      r.workingCapital.breakevenWeek === null
        ? ["wc.peakCashRequired", "wc.peakCashWeek"]
        : ["wc.peakCashRequired", "wc.peakCashWeek", "wc.breakevenWeek"],
    severity: "high",
    question: "Where would that cash come from, and what happens if a channel pays you a month later than planned?",
  });
  return claims.slice(0, 5);
}
