import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { EngineInputError, calibrate, computeChannel, landedCogs, runModel, topDrivers, tornado, type ModelInput } from "../src/index.js";

const F = (value: number) => ({ value, provenance: "founder_input" as const });
const fixture = (name: string) =>
  JSON.parse(readFileSync(new URL(`../../../data/fixtures/${name}.json`, import.meta.url), "utf8"));

/** Hand-checkable toy model: every number below can be verified on paper. */
function toy(over: Partial<Record<string, number>> = {}): ModelInput {
  return {
    schemaVersion: "1.0",
    product: { name: "Toy", currency: "INR", packLabel: "1 unit", consumerPrice: F(over.price ?? 118), taxRate: F(0.18), shelfLifeDays: F(over.shelf ?? 365), minRemainingShelfLifePct: F(0.5) },
    cogs: { bomPerUnit: F(20), packagingPerUnit: F(5), conversionPerUnit: F(5), inboundFreightPerUnit: F(0), wastagePct: F(0) },
    supply: { moqUnits: F(over.moq ?? 3000), supplierDepositPct: F(0.5), supplierBalanceDays: F(30), leadTimeDays: F(0) },
    channels: [
      {
        id: "retail", name: "Retail", kind: "modern_trade",
        monthlyUnits: F(1000), promoDiscountPct: F(0), retailerMarginPct: F(0.2), distributorMarginPct: F(0.1),
        platformCommissionPct: F(0), paymentFeePct: F(0), fulfilmentPerUnit: F(0), outboundFreightPerUnit: F(2),
        adSpendPctOfGmv: F(over.ads ?? 0.05), returnsPct: F(0), paymentDays: F(over.payDays ?? 30), listingFeeFixed: F(over.listing ?? 0),
      },
    ],
    horizonDays: 180,
  };
}

describe("price waterfall (hand-verified)", () => {
  it("strips tax, margins and freight in the right order", () => {
    const m = toy();
    const r = computeChannel(m, m.channels[0]!);
    // 118 incl 18% tax -> 100 ex-tax; -20% retailer -> 80; -10% distributor -> 72; -2 freight -> 70
    expect(r.exTaxPrice).toBeCloseTo(100, 6);
    expect(r.priceToRetailer).toBeCloseTo(80, 6);
    expect(r.priceToDistributor).toBeCloseTo(72, 6);
    expect(r.netRealisation).toBeCloseTo(70, 6);
    expect(r.netRealisationPctOfConsumerPrice).toBeCloseTo(70 / 118, 4);
    // COGS 30 -> CM1 40 (40% of ex-tax); ads 5% of 118 = 5.9 -> CM2 34.1
    expect(r.cm1).toBeCloseTo(40, 6);
    expect(r.cm1Pct).toBeCloseTo(0.4, 6);
    expect(r.adPerUnit).toBeCloseTo(5.9, 6);
    expect(r.cm2).toBeCloseTo(34.1, 6);
  });

  it("wastage spreads cost over sellable units", () => {
    const m = toy();
    m.cogs.wastagePct = F(0.25);
    expect(landedCogs(m)).toBeCloseTo(40, 6); // 30 / 0.75
  });

  it("listing fees amortise over the channel's first-PO units", () => {
    const m = toy({ listing: 3000 });
    const r = computeChannel(m, m.channels[0]!);
    expect(r.listingPerUnit).toBeCloseTo(1, 6); // 3000 / 3000 units
  });

  it("break-even price makes CM2 exactly zero", () => {
    const m = toy({ ads: 0.1, listing: 1500 });
    const be = computeChannel(m, m.channels[0]!).breakEvenConsumerPrice!;
    const m2 = toy({ ads: 0.1, listing: 1500, price: be });
    expect(Math.abs(computeChannel(m2, m2.channels[0]!).cm2)).toBeLessThan(0.01);
  });
});

describe("working capital & cash simulation", () => {
  it("first PO cost and peak cash are consistent", () => {
    const r = runModel(toy());
    expect(r.workingCapital.firstPoCost).toBeCloseTo(90000, 6);
    // peak cash can never be less than the deposit already paid on day 0
    expect(r.workingCapital.peakCashRequired).toBeGreaterThanOrEqual(45000);
    // cumulative ends positive for a profitable toy, and break-even week exists
    expect(r.workingCapital.breakevenWeek).not.toBeNull();
  });

  it("longer channel payment terms never reduce peak cash", () => {
    const fast = runModel(toy({ payDays: 7 })).workingCapital.peakCashRequired;
    const slow = runModel(toy({ payDays: 90 })).workingCapital.peakCashRequired;
    expect(slow).toBeGreaterThanOrEqual(fast);
  });

  it("bigger MOQ never reduces peak cash", () => {
    const small = runModel(toy({ moq: 2000 })).workingCapital.peakCashRequired;
    const big = runModel(toy({ moq: 8000 })).workingCapital.peakCashRequired;
    expect(big).toBeGreaterThan(small);
  });

  it("flags expiry when MOQ outlasts the sellable window", () => {
    const r = runModel(toy({ moq: 6000, shelf: 120 })); // 180 days cover vs 60 sellable
    expect(r.moq.expiryRisk).toBe(true);
    expect(r.moq.unitsAtRiskOfExpiry).toBeCloseTo(4000, 0);
    expect(r.warnings.some((w) => w.includes("shelf-life"))).toBe(true);
  });
});

describe("invariants", () => {
  it("CM2 is monotonic increasing in consumer price", () => {
    let prev = -Infinity;
    for (const p of [60, 90, 118, 150, 200]) {
      const cm2 = runModel(toy({ price: p })).blended.cm2;
      expect(cm2).toBeGreaterThan(prev);
      prev = cm2;
    }
  });

  it("every numeric output is addressable by a cell ID", () => {
    const r = runModel(fixture("nourish-bar-in").model);
    expect(r.cells["ch.blinkit.cm2"]).toBe(r.channels.find((c) => c.id === "blinkit")!.cm2);
    expect(r.cells["wc.peakCashRequired"]).toBe(r.workingCapital.peakCashRequired);
    expect(Object.values(r.cells).every(Number.isFinite)).toBe(true);
  });

  it("is deterministic", () => {
    const m = fixture("kombu-fr").model;
    expect(JSON.stringify(runModel(m))).toBe(JSON.stringify(runModel(m)));
  });
});

describe("validation refuses garbage", () => {
  it("rejects out-of-range percentages and empty channels", () => {
    const m = toy();
    m.product.taxRate = F(1.5);
    m.channels = [];
    expect(() => runModel(m)).toThrow(EngineInputError);
    try { runModel(m); } catch (e) {
      expect((e as EngineInputError).issues.join("|")).toMatch(/taxRate/);
      expect((e as EngineInputError).issues.join("|")).toMatch(/at least one channel/);
    }
  });
  it("rejects NaN", () => {
    const m = toy();
    m.cogs.bomPerUnit = F(Number.NaN);
    expect(() => runModel(m)).toThrow(/finite/);
  });
});

describe("sensitivity + calibration", () => {
  it("tornado is sorted and top drivers are real input paths", () => {
    const m = fixture("nourish-bar-in").model;
    const t = tornado(m);
    for (let i = 1; i < t.cm2.length; i++) expect(t.cm2[i - 1]!.swing).toBeGreaterThanOrEqual(t.cm2[i]!.swing);
    const top = topDrivers(m, 5);
    expect(top).toHaveLength(5);
    top.forEach((p) => expect(p).toMatch(/^(product|cogs|supply|channels)\./));
  });

  it("calibration score is 100 for a perfect blind call and lower otherwise", () => {
    const m = fixture("nourish-bar-in").model;
    const r = runModel(m);
    const perfect = calibrate({ cm2PctByChannel: Object.fromEntries(r.channels.map((c) => [c.id, c.cm2Pct])), peakCash: r.workingCapital.peakCashRequired, recordedAt: "" }, r);
    expect(perfect.score).toBe(100);
    const naive = calibrate({ ...fixture("nourish-bar-in").meta.blindCall, recordedAt: "" }, r);
    expect(naive.score).toBeLessThan(60);
    expect(naive.headline).toMatch(/biggest miss/);
  });
});
