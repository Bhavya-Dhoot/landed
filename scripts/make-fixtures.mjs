// Generates the three FICTIONAL golden fixtures in data/fixtures/.
// All numbers are illustrative demo values (provenance mostly "agent_estimate" / "founder_input").
// They are NOT real benchmarks and must never be presented as such. Run: node scripts/make-fixtures.mjs
import { writeFileSync, mkdirSync } from "node:fs";

const F = (value) => ({ value, provenance: "founder_input" });
const E = (value, confidence = 0.4) => ({ value, provenance: "agent_estimate", confidence });
const B = (value, sourceId) => ({ value, provenance: "benchmark_cited", sourceId });

const ch = (id, name, kind, o) => ({
  id, name, kind,
  monthlyUnits: o.monthlyUnits,
  promoDiscountPct: o.promo ?? E(0),
  retailerMarginPct: o.retailer ?? F(0),
  distributorMarginPct: o.distributor ?? F(0),
  platformCommissionPct: o.commission ?? F(0),
  paymentFeePct: o.payFee ?? F(0),
  fulfilmentPerUnit: o.fulfil ?? F(0),
  outboundFreightPerUnit: o.freight ?? F(0),
  adSpendPctOfGmv: o.ads ?? E(0),
  returnsPct: o.returns ?? E(0.02),
  paymentDays: o.payDays ?? F(0),
  listingFeeFixed: o.listing ?? F(0),
});

const fixtures = {
  "nourish-bar-in": {
    meta: { title: "Nourish Bar — 40 g protein bar, India", fictional: true, blindCall: { cm2PctByChannel: { blinkit: 0.35, amazon: 0.3, d2c: 0.45 }, peakCash: 150000, firstChannel: "blinkit" } },
    model: {
      schemaVersion: "1.0",
      product: { name: "Nourish Bar", currency: "INR", packLabel: "40 g bar", consumerPrice: F(60), taxRate: E(0.18, 0.5), shelfLifeDays: F(150), minRemainingShelfLifePct: E(0.6, 0.5) },
      cogs: { bomPerUnit: F(14), packagingPerUnit: F(3.5), conversionPerUnit: E(4, 0.35), inboundFreightPerUnit: E(1.2), wastagePct: E(0.04) },
      supply: { moqUnits: F(10000), supplierDepositPct: F(0.5), supplierBalanceDays: F(30), leadTimeDays: F(21) },
      channels: [
        ch("blinkit", "Blinkit (quick commerce)", "quick_commerce", { monthlyUnits: E(900, 0.3), promo: E(0.1), retailer: E(0.25, 0.35), distributor: E(0.06), freight: E(1.5), ads: E(0.12, 0.3), returns: E(0.03), payDays: E(30), listing: B(25000, "in.blinkit.listing_fee") }),
        ch("amazon", "Amazon.in", "marketplace", { monthlyUnits: E(500, 0.3), promo: E(0.08), commission: E(0.16, 0.35), fulfil: E(6), freight: E(1), ads: E(0.1), returns: E(0.04), payDays: E(14) }),
        ch("d2c", "Own D2C site", "d2c", { monthlyUnits: E(300, 0.3), promo: E(0.05), payFee: E(0.02), fulfil: E(8), freight: E(9), ads: E(0.22, 0.3), returns: E(0.05), payDays: E(3) }),
      ],
      horizonDays: 240,
    },
  },
  "kombu-fr": {
    meta: { title: "Kombu — 330 ml kombucha, France", fictional: true, blindCall: { cm2PctByChannel: { retail: 0.3, d2c: 0.5 }, peakCash: 8000, firstChannel: "retail" } },
    model: {
      schemaVersion: "1.0",
      product: { name: "Kombu", currency: "EUR", packLabel: "330 ml bottle", consumerPrice: F(3.2), taxRate: B(0.055, "fr.vat.reduced_food"), shelfLifeDays: F(120), minRemainingShelfLifePct: E(0.5) },
      cogs: { bomPerUnit: F(0.35), packagingPerUnit: F(0.42), conversionPerUnit: E(0.45), inboundFreightPerUnit: E(0.08), wastagePct: E(0.05) },
      supply: { moqUnits: F(12000), supplierDepositPct: F(0.3), supplierBalanceDays: F(45), leadTimeDays: F(28) },
      channels: [
        ch("retail", "Épiceries fines & organic retail", "modern_trade", { monthlyUnits: E(2200), retailer: E(0.35), distributor: E(0.2), freight: E(0.12), ads: E(0.03), returns: E(0.02), payDays: E(60) }),
        ch("d2c", "Own D2C site (6-packs)", "d2c", { monthlyUnits: E(400), payFee: E(0.018), fulfil: E(0.6), freight: E(0.9), ads: E(0.18), returns: E(0.03), payDays: E(2) }),
      ],
      horizonDays: 240,
    },
  },
  "glow-uae": {
    meta: { title: "Glow Serum — 30 ml skincare, UAE", fictional: true, blindCall: { cm2PctByChannel: { noon: 0.4, d2c: 0.55 }, peakCash: 60000, firstChannel: "d2c" } },
    model: {
      schemaVersion: "1.0",
      product: { name: "Glow Serum", currency: "AED", packLabel: "30 ml bottle", consumerPrice: F(129), taxRate: B(0.05, "ae.vat.standard"), shelfLifeDays: F(720), minRemainingShelfLifePct: E(0.5) },
      cogs: { bomPerUnit: F(9), packagingPerUnit: F(7), conversionPerUnit: E(5), inboundFreightPerUnit: E(2.5), wastagePct: E(0.02) },
      supply: { moqUnits: F(3000), supplierDepositPct: F(0.5), supplierBalanceDays: F(0), leadTimeDays: F(45) },
      channels: [
        ch("noon", "Noon marketplace", "marketplace", { monthlyUnits: E(180), promo: E(0.15), commission: E(0.15), fulfil: E(8), ads: E(0.12), returns: E(0.04), payDays: E(15) }),
        ch("d2c", "Own D2C site", "d2c", { monthlyUnits: E(120), promo: E(0.1), payFee: E(0.029), fulfil: E(6), freight: E(15), ads: E(0.3, 0.3), returns: E(0.05), payDays: E(3) }),
      ],
      horizonDays: 365,
    },
  },
};

mkdirSync(new URL("../data/fixtures/", import.meta.url), { recursive: true });
for (const [k, f] of Object.entries(fixtures)) {
  writeFileSync(new URL(`../data/fixtures/${k}.json`, import.meta.url), JSON.stringify(f, null, 2) + "\n");
  console.log("wrote", k);
}
void B;
