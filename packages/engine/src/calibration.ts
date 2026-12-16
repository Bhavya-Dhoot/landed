import type { ModelResult } from "./types.js";

/** Checkpoint 1 — what the founder believed BEFORE seeing any output. */
export interface BlindCall {
  /** founder's guess of CM2 % (of ex-tax price) per channel id, e.g. { blinkit: 0.35 } */
  cm2PctByChannel: Record<string, number>;
  /** founder's guess of cash needed to fund the first PO through collection */
  peakCash: number;
  /** which channel the founder would launch first, before seeing numbers */
  firstChannel?: string;
  recordedAt: string; // ISO timestamp — must precede the engine run
}

export interface CalibrationGap {
  channelId: string;
  guessedCm2Pct: number;
  computedCm2Pct: number;
  gapPctPoints: number; // computed - guessed, in percentage points
}

export interface CalibrationReport {
  channels: CalibrationGap[];
  cash: { guessed: number; computed: number; ratio: number | null };
  /** 0..100 — 100 = the founder's intuition matched the model exactly */
  score: number;
  headline: string;
}

/**
 * Score = 100 × (1 − mean normalised error), clipped to [0,100].
 * Channel error is |gap| in pct-points / 50pp; cash error is |log2(ratio)| / 2 (a 4× miss = max error).
 */
export function calibrate(blind: BlindCall, r: ModelResult): CalibrationReport {
  const channels: CalibrationGap[] = r.channels
    .filter((c) => blind.cm2PctByChannel[c.id] !== undefined)
    .map((c) => {
      const g = blind.cm2PctByChannel[c.id]!;
      return { channelId: c.id, guessedCm2Pct: g, computedCm2Pct: c.cm2Pct, gapPctPoints: Math.round((c.cm2Pct - g) * 1000) / 10 };
    });
  const computedCash = r.workingCapital.peakCashRequired;
  const ratio = blind.peakCash > 0 ? computedCash / blind.peakCash : null;

  const errs: number[] = channels.map((c) => Math.min(1, Math.abs(c.gapPctPoints) / 50));
  if (ratio !== null && ratio > 0) errs.push(Math.min(1, Math.abs(Math.log2(ratio)) / 2));
  const score = errs.length ? Math.max(0, Math.min(100, Math.round(100 * (1 - errs.reduce((a, b) => a + b, 0) / errs.length)))) : 0;

  const worst = [...channels].sort((a, b) => Math.abs(b.gapPctPoints) - Math.abs(a.gapPctPoints))[0];
  const parts: string[] = [];
  if (worst) parts.push(`Your biggest miss: ${worst.channelId} CM2 — you guessed ${Math.round(worst.guessedCm2Pct * 100)}%, model says ${Math.round(worst.computedCm2Pct * 100)}%.`);
  if (ratio !== null) parts.push(`Cash needed is ${ratio.toFixed(1)}× your guess.`);
  return { channels, cash: { guessed: blind.peakCash, computed: computedCash, ratio: ratio === null ? null : Math.round(ratio * 100) / 100 }, score, headline: parts.join(" ") };
}
