/**
 * Per-region DEFAULT assumption template (FR-3.4). Used only when the assumption LLM fails or omits a path.
 * Every value is an `agent_estimate` with confidence 0.3 and says so. These are rough placeholders for the
 * founder to replace — not benchmarks, not sourced. Money values are expressed as a share of consumer price
 * so they scale with the product.
 */
import type { Assumed } from "@landed/engine";

export type Region = "IN" | "FR" | "AE";
type ChannelKind = "d2c" | "marketplace" | "quick_commerce" | "modern_trade" | "general_trade" | "export";

const TAX: Record<Region, number> = { IN: 0.18, FR: 0.055, AE: 0.05 };

/** fractions of consumer price unless the key ends in Days/Units/Fixed */
const PRODUCT_COGS_SUPPLY: Record<string, number> = {
  "product.minRemainingShelfLifePct": 0.5,
  "product.shelfLifeDays": 180,
  "cogs.bomPerUnit": 0.22,
  "cogs.packagingPerUnit": 0.07,
  "cogs.conversionPerUnit": 0.07,
  "cogs.inboundFreightPerUnit": 0.02,
  "cogs.wastagePct": 0.04,
  "supply.moqUnits": 5000,
  "supply.supplierDepositPct": 0.5,
  "supply.supplierBalanceDays": 30,
  "supply.leadTimeDays": 30,
};

const CHANNEL: Record<ChannelKind, Record<string, number>> = {
  d2c: { monthlyUnits: 200, promoDiscountPct: 0.05, retailerMarginPct: 0, distributorMarginPct: 0, platformCommissionPct: 0, paymentFeePct: 0.02, fulfilmentPerUnit: 0.1, outboundFreightPerUnit: 0.12, adSpendPctOfGmv: 0.25, returnsPct: 0.05, paymentDays: 3, listingFeeFixed: 0 },
  marketplace: { monthlyUnits: 300, promoDiscountPct: 0.08, retailerMarginPct: 0, distributorMarginPct: 0, platformCommissionPct: 0.15, paymentFeePct: 0, fulfilmentPerUnit: 0.08, outboundFreightPerUnit: 0.03, adSpendPctOfGmv: 0.12, returnsPct: 0.04, paymentDays: 14, listingFeeFixed: 0 },
  quick_commerce: { monthlyUnits: 600, promoDiscountPct: 0.1, retailerMarginPct: 0.25, distributorMarginPct: 0.06, platformCommissionPct: 0, paymentFeePct: 0, fulfilmentPerUnit: 0, outboundFreightPerUnit: 0.03, adSpendPctOfGmv: 0.12, returnsPct: 0.03, paymentDays: 30, listingFeeFixed: 0 },
  modern_trade: { monthlyUnits: 800, promoDiscountPct: 0.05, retailerMarginPct: 0.3, distributorMarginPct: 0.12, platformCommissionPct: 0, paymentFeePct: 0, fulfilmentPerUnit: 0, outboundFreightPerUnit: 0.04, adSpendPctOfGmv: 0.05, returnsPct: 0.03, paymentDays: 60, listingFeeFixed: 0 },
  general_trade: { monthlyUnits: 1000, promoDiscountPct: 0.03, retailerMarginPct: 0.2, distributorMarginPct: 0.1, platformCommissionPct: 0, paymentFeePct: 0, fulfilmentPerUnit: 0, outboundFreightPerUnit: 0.04, adSpendPctOfGmv: 0.03, returnsPct: 0.03, paymentDays: 45, listingFeeFixed: 0 },
  export: { monthlyUnits: 500, promoDiscountPct: 0, retailerMarginPct: 0.3, distributorMarginPct: 0.15, platformCommissionPct: 0, paymentFeePct: 0, fulfilmentPerUnit: 0, outboundFreightPerUnit: 0.1, adSpendPctOfGmv: 0.03, returnsPct: 0.02, paymentDays: 90, listingFeeFixed: 0 },
};

const MONEY_KEYS = new Set(["bomPerUnit", "packagingPerUnit", "conversionPerUnit", "inboundFreightPerUnit", "fulfilmentPerUnit", "outboundFreightPerUnit"]);

export function defaultAssumed(
  region: Region,
  path: string,
  channelKind: string,
  consumerPrice: number | null,
): { assumed: Assumed; rationale: string } {
  const key = path.split(".").pop() ?? "";
  const est = (value: number, why: string) => ({
    assumed: { value: Math.round(value * 10000) / 10000, provenance: "agent_estimate" as const, confidence: 0.3 },
    rationale: `Default template (${region}), not sourced: ${why} Replace with your own number.`,
  });
  if (path === "product.taxRate") return est(TAX[region], "standard indirect tax rate for the region.");
  if (path === "product.consumerPrice") return est(consumerPrice ?? 100, "no price was stated.");
  const price = consumerPrice ?? 100;
  if (path.startsWith("channels.")) {
    const table = CHANNEL[(channelKind as ChannelKind) in CHANNEL ? (channelKind as ChannelKind) : "marketplace"];
    const raw = table[key] ?? 0;
    return est(MONEY_KEYS.has(key) ? raw * price : raw, `typical ${channelKind.replace("_", " ")} placeholder.`);
  }
  const raw = PRODUCT_COGS_SUPPLY[path] ?? 0;
  return est(MONEY_KEYS.has(key) ? raw * price : raw, "generic first-run placeholder.");
}
