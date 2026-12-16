import type {
  Assumed,
  CashWeek,
  ChannelInput,
  ChannelResult,
  ModelInput,
  ModelResult,
} from "./types.js";

export const ENGINE_VERSION = "1.0.0";

export class EngineInputError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Invalid engine input:\n - ${issues.join("\n - ")}`);
    this.name = "EngineInputError";
  }
}

const v = (a: Assumed): number => a.value;
const round = (n: number, dp = 4): number => {
  const f = 10 ** dp;
  return Math.round((n + Number.EPSILON) * f) / f;
};

/* ------------------------------------------------------------------ */
/* Validation — the engine refuses garbage instead of computing it.    */
/* ------------------------------------------------------------------ */

const PCT_FIELDS_CHANNEL: (keyof ChannelInput)[] = [
  "promoDiscountPct",
  "retailerMarginPct",
  "distributorMarginPct",
  "platformCommissionPct",
  "paymentFeePct",
  "adSpendPctOfGmv",
  "returnsPct",
];
const NONNEG_FIELDS_CHANNEL: (keyof ChannelInput)[] = [
  "monthlyUnits",
  "fulfilmentPerUnit",
  "outboundFreightPerUnit",
  "paymentDays",
  "listingFeeFixed",
];

export function validateInput(input: ModelInput): string[] {
  const issues: string[] = [];
  const fin = (path: string, n: unknown) => {
    if (typeof n !== "number" || !Number.isFinite(n)) issues.push(`${path} must be a finite number`);
    return typeof n === "number" && Number.isFinite(n);
  };
  const pct = (path: string, a: Assumed | undefined) => {
    if (!a) return issues.push(`${path} missing`);
    if (fin(path, a.value) && (a.value < 0 || a.value >= 1)) issues.push(`${path} must be in [0,1) — got ${a.value}`);
  };
  const nonneg = (path: string, a: Assumed | undefined) => {
    if (!a) return issues.push(`${path} missing`);
    if (fin(path, a.value) && a.value < 0) issues.push(`${path} must be >= 0 — got ${a.value}`);
  };
  const pos = (path: string, a: Assumed | undefined) => {
    if (!a) return issues.push(`${path} missing`);
    if (fin(path, a.value) && a.value <= 0) issues.push(`${path} must be > 0 — got ${a.value}`);
  };

  if (input.schemaVersion !== "1.0") issues.push(`schemaVersion must be "1.0"`);
  const { product: p, cogs: c, supply: s } = input;
  pos("product.consumerPrice", p?.consumerPrice);
  pct("product.taxRate", p?.taxRate);
  pos("product.shelfLifeDays", p?.shelfLifeDays);
  pct("product.minRemainingShelfLifePct", p?.minRemainingShelfLifePct);
  nonneg("cogs.bomPerUnit", c?.bomPerUnit);
  nonneg("cogs.packagingPerUnit", c?.packagingPerUnit);
  nonneg("cogs.conversionPerUnit", c?.conversionPerUnit);
  nonneg("cogs.inboundFreightPerUnit", c?.inboundFreightPerUnit);
  pct("cogs.wastagePct", c?.wastagePct);
  pos("supply.moqUnits", s?.moqUnits);
  pct("supply.supplierDepositPct", s?.supplierDepositPct);
  nonneg("supply.supplierBalanceDays", s?.supplierBalanceDays);
  nonneg("supply.leadTimeDays", s?.leadTimeDays);

  if (!Array.isArray(input.channels) || input.channels.length === 0) {
    issues.push("channels must contain at least one channel");
  } else {
    const ids = new Set<string>();
    input.channels.forEach((ch, i) => {
      const base = `channels[${i}:${ch?.id ?? "?"}]`;
      if (!ch?.id || !/^[a-z0-9_-]+$/.test(ch.id)) issues.push(`${base}.id must be a lowercase slug`);
      if (ids.has(ch.id)) issues.push(`${base}.id duplicated`);
      ids.add(ch.id);
      PCT_FIELDS_CHANNEL.forEach((f) => pct(`${base}.${String(f)}`, ch[f] as Assumed));
      NONNEG_FIELDS_CHANNEL.forEach((f) => nonneg(`${base}.${String(f)}`, ch[f] as Assumed));
    });
    const total = input.channels.reduce((t, ch) => t + (ch?.monthlyUnits?.value ?? 0), 0);
    if (total <= 0) issues.push("sum of channels[].monthlyUnits must be > 0");
  }
  if (input.horizonDays !== undefined && (input.horizonDays < 30 || input.horizonDays > 730))
    issues.push("horizonDays must be within [30, 730]");
  return issues;
}

/* ------------------------------------------------------------------ */
/* Core economics                                                      */
/* ------------------------------------------------------------------ */

export function unitProductionCost(input: ModelInput): number {
  const c = input.cogs;
  return v(c.bomPerUnit) + v(c.packagingPerUnit) + v(c.conversionPerUnit) + v(c.inboundFreightPerUnit);
}

/** Cost per SELLABLE unit — wastage spreads production cost over fewer units. */
export function landedCogs(input: ModelInput): number {
  return unitProductionCost(input) / (1 - v(input.cogs.wastagePct));
}

function totalMonthlyUnits(input: ModelInput): number {
  return input.channels.reduce((t, ch) => t + v(ch.monthlyUnits), 0);
}

/** Per-unit CM2 for a channel at a given list consumer price (used for break-even solve). */
function channelCm2AtPrice(input: ModelInput, ch: ChannelInput, listPrice: number, firstPoUnits: number): number {
  const tax = v(input.product.taxRate);
  const cp = listPrice * (1 - v(ch.promoDiscountPct));
  const exTax = cp / (1 + tax);
  const ptr = exTax * (1 - v(ch.retailerMarginPct));
  const ptd = ptr * (1 - v(ch.distributorMarginPct));
  const nr =
    ptd -
    exTax * v(ch.platformCommissionPct) -
    cp * v(ch.paymentFeePct) -
    v(ch.fulfilmentPerUnit) -
    v(ch.outboundFreightPerUnit);
  const nrAfter = nr * (1 - v(ch.returnsPct));
  const cm1 = nrAfter - landedCogs(input);
  const ad = cp * v(ch.adSpendPctOfGmv);
  const listing = firstPoUnits > 0 ? v(ch.listingFeeFixed) / firstPoUnits : 0;
  return cm1 - ad - listing;
}

export function computeChannel(input: ModelInput, ch: ChannelInput): ChannelResult {
  const warnings: string[] = [];
  const tax = v(input.product.taxRate);
  const list = v(input.product.consumerPrice);
  const cp = list * (1 - v(ch.promoDiscountPct));
  const exTax = cp / (1 + tax);
  const priceToRetailer = exTax * (1 - v(ch.retailerMarginPct));
  const priceToDistributor = priceToRetailer * (1 - v(ch.distributorMarginPct));
  const platformCommission = exTax * v(ch.platformCommissionPct);
  const paymentFee = cp * v(ch.paymentFeePct);
  const fulfilment = v(ch.fulfilmentPerUnit);
  const outboundFreight = v(ch.outboundFreightPerUnit);
  const netRealisation = priceToDistributor - platformCommission - paymentFee - fulfilment - outboundFreight;
  const netRealisationAfterReturns = netRealisation * (1 - v(ch.returnsPct));
  const lc = landedCogs(input);
  const cm1 = netRealisationAfterReturns - lc;
  const adPerUnit = cp * v(ch.adSpendPctOfGmv);

  const share = v(ch.monthlyUnits) / totalMonthlyUnits(input);
  const sellable = v(input.supply.moqUnits) * (1 - v(input.cogs.wastagePct));
  const firstPoUnits = sellable * share;
  const listingPerUnit = firstPoUnits > 0 ? v(ch.listingFeeFixed) / firstPoUnits : 0;
  const cm2 = cm1 - adPerUnit - listingPerUnit;

  // Break-even list price: CM2 is affine in list price → solve from two points.
  const f1 = channelCm2AtPrice(input, ch, list, firstPoUnits);
  const f2 = channelCm2AtPrice(input, ch, list * 2, firstPoUnits);
  const slope = (f2 - f1) / list;
  const breakEvenConsumerPrice = slope > 1e-12 ? list - f1 / slope : null;

  const nrPct = netRealisationAfterReturns / list;
  if (netRealisation <= 0) warnings.push(`${ch.name}: net realisation is ≤ 0 — every sale loses money before COGS.`);
  if (cm2 < 0) warnings.push(`${ch.name}: CM2 is negative (${round(cm2, 2)} per unit).`);
  if (nrPct < 0.5)
    warnings.push(
      `${ch.name}: only ${Math.round(nrPct * 100)}% of the consumer price reaches the brand — models built on consumer price overstate revenue.`,
    );
  if (v(ch.monthlyUnits) === 0) warnings.push(`${ch.name}: zero monthly units — channel excluded from first-PO allocation.`);

  return {
    id: ch.id,
    name: ch.name,
    consumerPrice: round(cp),
    exTaxPrice: round(exTax),
    priceToRetailer: round(priceToRetailer),
    priceToDistributor: round(priceToDistributor),
    platformCommission: round(platformCommission),
    paymentFee: round(paymentFee),
    fulfilment: round(fulfilment),
    outboundFreight: round(outboundFreight),
    netRealisation: round(netRealisation),
    netRealisationAfterReturns: round(netRealisationAfterReturns),
    netRealisationPctOfConsumerPrice: round(nrPct),
    landedCogs: round(lc),
    cm1: round(cm1),
    cm1Pct: round(exTax > 0 ? cm1 / exTax : 0),
    adPerUnit: round(adPerUnit),
    listingPerUnit: round(listingPerUnit),
    cm2: round(cm2),
    cm2Pct: round(exTax > 0 ? cm2 / exTax : 0),
    breakEvenConsumerPrice: breakEvenConsumerPrice === null ? null : round(breakEvenConsumerPrice, 2),
    firstPoUnits: round(firstPoUnits, 2),
    warnings,
  };
}

/* ------------------------------------------------------------------ */
/* Daily cash simulation of the first production run                   */
/* ------------------------------------------------------------------ */

interface SimResult {
  weeks: CashWeek[];
  peakCash: number;
  peakWeek: number;
  breakevenWeek: number | null;
  unitsExpired: number;
}

export function simulateCash(input: ModelInput, channels: ChannelResult[]): SimResult {
  const horizon = input.horizonDays ?? 240;
  const s = input.supply;
  const moq = v(s.moqUnits);
  const poCost = moq * unitProductionCost(input);
  const lead = Math.round(v(s.leadTimeDays));
  const balanceDay = Math.round(v(s.supplierBalanceDays));
  const sellable = moq * (1 - v(input.cogs.wastagePct));
  const sellableWindow = v(input.product.shelfLifeDays) * (1 - v(input.product.minRemainingShelfLifePct));
  const lastSellDay = lead + Math.floor(sellableWindow);

  const out = new Float64Array(horizon + 1);
  const inn = new Float64Array(horizon + 1);
  const sold = new Float64Array(horizon + 1);
  const inv = new Float64Array(horizon + 1);
  const add = (arr: Float64Array, i: number, x: number) => { arr[i] = (arr[i] ?? 0) + x; };

  add(out, 0, poCost * v(s.supplierDepositPct));
  if (balanceDay <= horizon) add(out, balanceDay, poCost * (1 - v(s.supplierDepositPct)));
  for (const ch of input.channels) add(out, 0, v(ch.listingFeeFixed));

  const byId = new Map(channels.map((c) => [c.id, c]));
  let inventory = 0;
  for (let d = 0; d <= horizon; d++) {
    if (d === lead) inventory = sellable;
    if (d >= lead && d <= lastSellDay && inventory > 1e-9) {
      const demand = input.channels.map((ch) => v(ch.monthlyUnits) / 30);
      const totalDemand = demand.reduce((a, b) => a + b, 0);
      const scale = totalDemand > inventory ? inventory / totalDemand : 1;
      input.channels.forEach((ch, i) => {
        const units = demand[i]! * scale;
        if (units <= 0) return;
        const r = byId.get(ch.id)!;
        add(sold, d, units);
        add(out, d, units * r.adPerUnit);
        const payDay = d + Math.round(v(ch.paymentDays));
        if (payDay <= horizon) add(inn, payDay, units * r.netRealisationAfterReturns);
      });
      inventory -= totalDemand * scale;
    }
    inv[d] = inventory;
  }
  const unitsExpired = inventory > 1e-6 ? inventory : 0;

  const weeks: CashWeek[] = [];
  let cum = 0;
  let minCum = 0;
  let minWeek = 0;
  for (let w = 0; w * 7 <= horizon; w++) {
    let o = 0, i = 0, u = 0;
    for (let d = w * 7; d < Math.min((w + 1) * 7, horizon + 1); d++) {
      o += out[d]!;
      i += inn[d]!;
      u += sold[d]!;
    }
    cum += i - o;
    if (cum < minCum) {
      minCum = cum;
      minWeek = w;
    }
    const lastDay = Math.min((w + 1) * 7 - 1, horizon);
    weeks.push({ week: w, cashOut: round(o, 2), cashIn: round(i, 2), cumulative: round(cum, 2), unitsSold: round(u, 2), inventoryUnits: round(inv[lastDay]!, 2) });
  }
  let breakevenWeek: number | null = null;
  for (const wk of weeks) if (wk.week > minWeek && wk.cumulative >= 0) { breakevenWeek = wk.week; break; }
  return { weeks, peakCash: round(-minCum, 2), peakWeek: minWeek, breakevenWeek, unitsExpired: round(unitsExpired, 2) };
}

/* ------------------------------------------------------------------ */
/* Orchestration                                                       */
/* ------------------------------------------------------------------ */

export function runModel(input: ModelInput): ModelResult {
  const issues = validateInput(input);
  if (issues.length) throw new EngineInputError(issues);

  const channels = input.channels.map((ch) => computeChannel(input, ch));
  const totalUnits = totalMonthlyUnits(input);
  const w = (f: (c: ChannelResult) => number) =>
    input.channels.reduce((t, ch, i) => t + f(channels[i]!) * v(ch.monthlyUnits), 0) / totalUnits;
  const blendedCm1 = w((c) => c.cm1);
  const blendedCm2 = w((c) => c.cm2);
  const blendedExTax = w((c) => c.exTaxPrice);

  const moqUnits = v(input.supply.moqUnits);
  const sellable = moqUnits * (1 - v(input.cogs.wastagePct));
  const dailyRate = totalUnits / 30;
  const daysOfCover = sellable / dailyRate;
  const sellableWindowDays = v(input.product.shelfLifeDays) * (1 - v(input.product.minRemainingShelfLifePct));
  const expiryRisk = daysOfCover > sellableWindowDays;
  const unitsAtRiskOfExpiry = Math.max(0, sellable - dailyRate * sellableWindowDays);

  const sim = simulateCash(input, channels);
  const firstPoCost = moqUnits * unitProductionCost(input);
  // CCC definitions (documented in docs/ENGINE.md):
  //   DIO = lead time + half the sell-through period (average unit waits this long from PO to sale)
  //   DSO = unit-weighted channel payment days
  //   DPO = deposit-weighted supplier payment day
  const sellThrough = Math.min(daysOfCover, sellableWindowDays);
  const dio = v(input.supply.leadTimeDays) + sellThrough / 2;
  const dso = w((c) => v(input.channels.find((x) => x.id === c.id)!.paymentDays));
  const dpo = (1 - v(input.supply.supplierDepositPct)) * v(input.supply.supplierBalanceDays);
  const ccc = dio + dso - dpo;

  const warnings = channels.flatMap((c) => c.warnings);
  if (expiryRisk)
    warnings.push(
      `MOQ covers ${Math.round(daysOfCover)} days of sales but only ${Math.round(sellableWindowDays)} days are sellable before retailer shelf-life cut-off — ~${Math.round(unitsAtRiskOfExpiry)} units at risk.`,
    );
  if (blendedCm2 < 0) warnings.push("Blended CM2 is negative — the first run loses money on every unit even before overheads.");
  if (sim.breakevenWeek === null)
    warnings.push(`First production run does not pay itself back within the ${input.horizonDays ?? 240}-day horizon.`);

  const result: ModelResult = {
    engineVersion: ENGINE_VERSION,
    currency: input.product.currency,
    landedCogs: round(landedCogs(input)),
    channels,
    blended: {
      cm1: round(blendedCm1),
      cm1Pct: round(blendedExTax > 0 ? blendedCm1 / blendedExTax : 0),
      cm2: round(blendedCm2),
      cm2Pct: round(blendedExTax > 0 ? blendedCm2 / blendedExTax : 0),
      monthlyUnits: round(totalUnits, 2),
    },
    moq: {
      units: moqUnits,
      daysOfCover: round(daysOfCover, 2),
      sellableWindowDays: round(sellableWindowDays, 2),
      expiryRisk,
      unitsAtRiskOfExpiry: round(unitsAtRiskOfExpiry, 2),
    },
    workingCapital: {
      firstPoCost: round(firstPoCost, 2),
      dio: round(dio, 2),
      dsoWeighted: round(dso, 2),
      dpo: round(dpo, 2),
      cashConversionCycleDays: round(ccc, 2),
      peakCashRequired: sim.peakCash,
      peakCashWeek: sim.peakWeek,
      breakevenWeek: sim.breakevenWeek,
    },
    cashWeeks: sim.weeks,
    cells: {},
    warnings,
  };
  result.cells = buildCells(result);
  return result;
}

/** Flatten every number into stable, citeable cell IDs. Red-team claims MUST reference these. */
export function buildCells(r: ModelResult): Record<string, number> {
  const cells: Record<string, number> = {};
  cells["cogs.landed"] = r.landedCogs;
  for (const c of r.channels) {
    const keys: (keyof ChannelResult)[] = [
      "consumerPrice", "exTaxPrice", "priceToRetailer", "priceToDistributor", "platformCommission",
      "paymentFee", "fulfilment", "outboundFreight", "netRealisation", "netRealisationAfterReturns",
      "netRealisationPctOfConsumerPrice", "cm1", "cm1Pct", "adPerUnit", "listingPerUnit", "cm2", "cm2Pct",
      "firstPoUnits",
    ];
    for (const k of keys) cells[`ch.${c.id}.${String(k)}`] = c[k] as number;
    if (c.breakEvenConsumerPrice !== null) cells[`ch.${c.id}.breakEvenConsumerPrice`] = c.breakEvenConsumerPrice;
  }
  for (const [k, val] of Object.entries(r.blended)) cells[`blended.${k}`] = val;
  cells["moq.units"] = r.moq.units;
  cells["moq.daysOfCover"] = r.moq.daysOfCover;
  cells["moq.sellableWindowDays"] = r.moq.sellableWindowDays;
  cells["moq.unitsAtRiskOfExpiry"] = r.moq.unitsAtRiskOfExpiry;
  cells["moq.expiryRisk"] = r.moq.expiryRisk ? 1 : 0;
  for (const [k, val] of Object.entries(r.workingCapital)) if (typeof val === "number") cells[`wc.${k}`] = val;
  for (const wk of r.cashWeeks) cells[`cash.w${wk.week}.cumulative`] = wk.cumulative;
  return cells;
}
