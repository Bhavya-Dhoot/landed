import { runModel } from "./engine.js";
import type { ModelInput, SensitivityBar } from "./types.js";

type Driver = { path: string; label: string; percent?: boolean };

/** Drivers perturbed for the tornado. "channels.*.x" perturbs field x on EVERY channel together. */
export const DEFAULT_DRIVERS: Driver[] = [
  { path: "product.consumerPrice", label: "Consumer price (MRP/RRP)" },
  { path: "cogs.bomPerUnit", label: "Ingredient cost / unit" },
  { path: "cogs.packagingPerUnit", label: "Packaging cost / unit" },
  { path: "cogs.conversionPerUnit", label: "Co-packer conversion fee / unit" },
  { path: "cogs.wastagePct", label: "Wastage %", percent: true },
  { path: "supply.moqUnits", label: "MOQ (units)" },
  { path: "supply.leadTimeDays", label: "Production lead time" },
  { path: "supply.supplierBalanceDays", label: "Supplier payment terms" },
  { path: "channels.*.monthlyUnits", label: "Sell-through velocity (all channels)" },
  { path: "channels.*.adSpendPctOfGmv", label: "Ad spend % of GMV", percent: true },
  { path: "channels.*.retailerMarginPct", label: "Retailer margin", percent: true },
  { path: "channels.*.platformCommissionPct", label: "Platform commission", percent: true },
  { path: "channels.*.paymentDays", label: "Channel payment days" },
  { path: "channels.*.returnsPct", label: "Returns / damages %", percent: true },
];

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

function scale(input: ModelInput, path: string, factor: number, percent: boolean): ModelInput {
  const m = clone(input);
  const apply = (obj: Record<string, { value: number }>, key: string) => {
    const a = obj[key];
    if (!a) return;
    let nv = a.value * factor;
    if (percent) nv = Math.min(0.95, Math.max(0, nv));
    a.value = nv;
  };
  const [head, mid, tail] = path.split(".");
  if (head === "channels" && mid === "*" && tail) {
    for (const ch of m.channels) apply(ch as unknown as Record<string, { value: number }>, tail);
  } else if (head && mid) {
    apply((m as unknown as Record<string, Record<string, { value: number }>>)[head]!, mid);
  }
  return m;
}

/**
 * One-at-a-time ±swing sensitivity. Deterministic, ~2×drivers engine runs (fast: pure arithmetic).
 * Returns bars sorted by swing (largest first) for both blended CM2 and peak cash.
 */
export function tornado(
  input: ModelInput,
  opts: { swing?: number; drivers?: Driver[] } = {},
): { cm2: SensitivityBar[]; peakCash: SensitivityBar[] } {
  const swing = opts.swing ?? 0.2;
  const drivers = opts.drivers ?? DEFAULT_DRIVERS;
  const cm2: SensitivityBar[] = [];
  const peakCash: SensitivityBar[] = [];
  for (const d of drivers) {
    const lo = runModel(scale(input, d.path, 1 - swing, !!d.percent));
    const hi = runModel(scale(input, d.path, 1 + swing, !!d.percent));
    const base = { driver: d.path, label: d.label, lowValue: 1 - swing, highValue: 1 + swing };
    cm2.push({ ...base, metric: "blended.cm2", metricAtLow: lo.blended.cm2, metricAtHigh: hi.blended.cm2, swing: Math.abs(hi.blended.cm2 - lo.blended.cm2) });
    peakCash.push({
      ...base,
      metric: "wc.peakCash",
      metricAtLow: lo.workingCapital.peakCashRequired,
      metricAtHigh: hi.workingCapital.peakCashRequired,
      swing: Math.abs(hi.workingCapital.peakCashRequired - lo.workingCapital.peakCashRequired),
    });
  }
  cm2.sort((a, b) => b.swing - a.swing);
  peakCash.sort((a, b) => b.swing - a.swing);
  return { cm2, peakCash };
}

/** Top-N driver paths by combined normalised swing — these get LOCKED at Checkpoint 2. */
export function topDrivers(input: ModelInput, n = 5): string[] {
  const t = tornado(input);
  const maxCm2 = Math.max(1e-9, ...t.cm2.map((b) => b.swing));
  const maxCash = Math.max(1e-9, ...t.peakCash.map((b) => b.swing));
  const score = new Map<string, number>();
  t.cm2.forEach((b) => score.set(b.driver, (score.get(b.driver) ?? 0) + b.swing / maxCm2));
  t.peakCash.forEach((b) => score.set(b.driver, (score.get(b.driver) ?? 0) + b.swing / maxCash));
  return [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
}
