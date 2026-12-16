import type { RedTeamClaim } from "./schemas.js";

/**
 * Red-team grounding validator.
 * A claim survives only if:
 *  - every cellRef exists in the engine's cell map, and
 *  - every number written in the narrative/title matches (±tolerance) a referenced cell value,
 *    that value ×100 (percent cells), or a number embedded in a referenced cell ID (e.g. week in cash.w9).
 * Unreferenced numbers = hallucination risk → claim dropped, reason logged in the trace.
 */

const NUM_RE = /(-?\d[\d,]*(?:\.\d+)?)\s*(%|k|K|L|lakh|lakhs|cr|crore)?/g;

export function extractNumbers(text: string): number[] {
  const nums: number[] = [];
  for (const m of text.matchAll(NUM_RE)) {
    let n = Number(m[1]!.replace(/,/g, ""));
    if (!Number.isFinite(n)) continue;
    const suf = m[2];
    if (suf === "k" || suf === "K") n *= 1e3;
    if (suf === "L" || suf === "lakh" || suf === "lakhs") n *= 1e5;
    if (suf === "cr" || suf === "crore") n *= 1e7;
    nums.push(n);
  }
  return nums;
}

function close(a: number, b: number): boolean {
  const tol = Math.max(0.5, Math.abs(b) * 0.03); // 3% or 0.5 absolute — allows human rounding
  return Math.abs(a - b) <= tol;
}

export interface GroundingResult {
  kept: RedTeamClaim[];
  dropped: { claim: RedTeamClaim; reason: string }[];
}

export function groundClaims(claims: RedTeamClaim[], cells: Record<string, number>): GroundingResult {
  const kept: RedTeamClaim[] = [];
  const dropped: GroundingResult["dropped"] = [];
  for (const claim of claims) {
    const missing = claim.cellRefs.filter((r) => !(r in cells));
    if (missing.length) {
      dropped.push({ claim, reason: `unknown cell(s): ${missing.join(", ")}` });
      continue;
    }
    const allowed: number[] = [];
    for (const ref of claim.cellRefs) {
      const val = cells[ref]!;
      allowed.push(val, Math.abs(val), val * 100, Math.abs(val * 100));
      for (const m of ref.matchAll(/\d+/g)) allowed.push(Number(m[0]));
    }
    const nums = extractNumbers(`${claim.title} ${claim.narrative}`);
    const ungrounded = nums.filter((n) => !allowed.some((a) => close(n, a)));
    if (ungrounded.length) {
      dropped.push({ claim, reason: `numbers not backed by referenced cells: ${ungrounded.join(", ")}` });
      continue;
    }
    kept.push(claim);
  }
  return { kept, dropped };
}
