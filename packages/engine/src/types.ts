/**
 * LANDED deterministic engine — input/output types.
 * RULE: no LLM ever computes a number. Every number in an output is produced here
 * and addressed by a stable cell ID (see cells.ts).
 */

export type Provenance = "founder_input" | "benchmark_cited" | "agent_estimate";

/** A single assumption value plus where it came from. */
export interface Assumed<T = number> {
  value: T;
  provenance: Provenance;
  /** benchmark id in data/benchmarks/benchmark-pack.json when provenance = benchmark_cited */
  sourceId?: string;
  /** 0..1 — agent_estimate lines should be <= 0.5 */
  confidence?: number;
  /** founder's reason when they edited it at Checkpoint 2 */
  editReason?: string;
}

export type ChannelKind = "d2c" | "marketplace" | "quick_commerce" | "modern_trade" | "general_trade" | "export";

export interface ChannelInput {
  id: string; // slug, e.g. "blinkit"
  name: string;
  kind: ChannelKind;
  /** expected sell-through in units per month once live */
  monthlyUnits: Assumed;
  /** fraction off consumer price given as promo (0..1) */
  promoDiscountPct: Assumed;
  /** retailer margin as fraction of tax-exclusive consumer price (0..1) */
  retailerMarginPct: Assumed;
  /** distributor margin as fraction of price-to-retailer (0..1) */
  distributorMarginPct: Assumed;
  /** platform/marketplace commission as fraction of tax-exclusive consumer price (0..1) */
  platformCommissionPct: Assumed;
  /** payment gateway fee as fraction of consumer price (D2C) (0..1) */
  paymentFeePct: Assumed;
  /** per-unit fulfilment / pick-pack fee, currency */
  fulfilmentPerUnit: Assumed;
  /** per-unit outbound freight to channel/customer, currency */
  outboundFreightPerUnit: Assumed;
  /** ads/visibility spend as fraction of GMV (consumer price) (0..1) */
  adSpendPctOfGmv: Assumed;
  /** returns / damages / RTO as fraction of units (0..1) */
  returnsPct: Assumed;
  /** days from sale until cash is received (DSO) */
  paymentDays: Assumed;
  /** one-time listing / onboarding fee, currency (e.g. per-SKU listing charges) */
  listingFeeFixed: Assumed;
}

export interface ProductInput {
  name: string;
  currency: "INR" | "EUR" | "AED" | "USD";
  packLabel: string; // "40 g bar"
  /** consumer price INCLUDING indirect tax (MRP in India, RRP elsewhere) */
  consumerPrice: Assumed;
  /** indirect tax rate (GST/VAT) as fraction (0..1) */
  taxRate: Assumed;
  shelfLifeDays: Assumed;
  /** retailers often require this fraction of shelf life remaining at receipt (0..1) */
  minRemainingShelfLifePct: Assumed;
}

export interface CogsInput {
  bomPerUnit: Assumed; // ingredients
  packagingPerUnit: Assumed;
  conversionPerUnit: Assumed; // co-packer fee
  inboundFreightPerUnit: Assumed;
  /** production + handling wastage fraction (0..1) */
  wastagePct: Assumed;
}

export interface SupplyInput {
  moqUnits: Assumed;
  /** fraction of PO paid upfront as deposit (0..1) */
  supplierDepositPct: Assumed;
  /** days after PO placement the balance is due (DPO) */
  supplierBalanceDays: Assumed;
  /** days from PO to goods available for sale */
  leadTimeDays: Assumed;
}

export interface ModelInput {
  schemaVersion: "1.0";
  product: ProductInput;
  cogs: CogsInput;
  supply: SupplyInput;
  channels: ChannelInput[];
  /** cash simulation horizon in days (default 180) */
  horizonDays?: number;
}

export interface ChannelResult {
  id: string;
  name: string;
  consumerPrice: number;
  exTaxPrice: number;
  priceToRetailer: number;
  priceToDistributor: number;
  platformCommission: number;
  paymentFee: number;
  fulfilment: number;
  outboundFreight: number;
  netRealisation: number; // per unit sold, before returns
  netRealisationAfterReturns: number;
  netRealisationPctOfConsumerPrice: number; // the "MRP illusion" number
  landedCogs: number;
  cm1: number;
  cm1Pct: number; // of ex-tax consumer price
  adPerUnit: number;
  listingPerUnit: number; // amortised over the channel's share of first PO
  cm2: number;
  cm2Pct: number;
  breakEvenConsumerPrice: number | null; // consumer price at which CM2 = 0
  firstPoUnits: number; // channel's allocation of MOQ
  warnings: string[];
}

export interface CashWeek {
  week: number;
  cashOut: number;
  cashIn: number;
  cumulative: number;
  unitsSold: number;
  inventoryUnits: number;
}

export interface ModelResult {
  engineVersion: string;
  currency: string;
  landedCogs: number;
  channels: ChannelResult[];
  blended: { cm1: number; cm1Pct: number; cm2: number; cm2Pct: number; monthlyUnits: number };
  moq: {
    units: number;
    daysOfCover: number;
    sellableWindowDays: number;
    expiryRisk: boolean;
    unitsAtRiskOfExpiry: number;
  };
  workingCapital: {
    firstPoCost: number;
    dio: number;
    dsoWeighted: number;
    dpo: number;
    cashConversionCycleDays: number;
    peakCashRequired: number; // positive number = cash founder must have
    peakCashWeek: number;
    breakevenWeek: number | null; // first week cumulative >= 0 after going negative
  };
  cashWeeks: CashWeek[];
  /** flat map of every number above, by stable cell ID */
  cells: Record<string, number>;
  warnings: string[];
}

export interface SensitivityBar {
  driver: string; // cell-like path of the input, e.g. "cogs.conversionPerUnit"
  label: string;
  lowValue: number;
  highValue: number;
  metric: "blended.cm2" | "wc.peakCash";
  metricAtLow: number;
  metricAtHigh: number;
  swing: number;
}
