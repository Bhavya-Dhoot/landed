/** Plain-English formula for every engine cell ID (tooltips, CSV, red-team chips). Mirrors PRD §6. */
const CHANNEL: Record<string, [string, string]> = {
  consumerPrice: ["Consumer price after promo", "list consumer price × (1 − promo discount)"],
  exTaxPrice: ["Price excluding GST/VAT", "consumer price after promo ÷ (1 + tax rate)"],
  priceToRetailer: ["Price to retailer", "ex-tax price × (1 − retailer margin)"],
  priceToDistributor: ["Price to distributor", "price to retailer × (1 − distributor margin)"],
  platformCommission: ["Marketplace commission / unit", "ex-tax price × commission %"],
  paymentFee: ["Payment fee / unit", "consumer price after promo × payment fee %"],
  fulfilment: ["Fulfilment / unit", "founder or agent input"],
  outboundFreight: ["Outbound freight / unit", "founder or agent input"],
  netRealisation: ["Net realisation / unit", "price to distributor − commission − payment fee − fulfilment − outbound freight"],
  netRealisationAfterReturns: ["Net realisation after returns", "net realisation × (1 − returns %)"],
  netRealisationPctOfConsumerPrice: ["Share of list price that reaches you", "net realisation after returns ÷ list consumer price"],
  cm1: ["CM1 / unit", "net realisation after returns − landed COGS"],
  cm1Pct: ["CM1 %", "CM1 ÷ ex-tax price"],
  adPerUnit: ["Ads / unit", "consumer price after promo × ad spend % of GMV"],
  listingPerUnit: ["Listing fee / unit", "one-time listing fee ÷ channel's share of the first PO"],
  cm2: ["CM2 / unit", "CM1 − ads per unit − listing fee per unit"],
  cm2Pct: ["CM2 %", "CM2 ÷ ex-tax price"],
  firstPoUnits: ["Channel's share of first PO", "sellable MOQ × channel velocity ÷ total velocity"],
  breakEvenConsumerPrice: ["Break-even consumer price", "list price where CM2 = 0 (CM2 is linear in price, solved exactly)"],
};

const FIXED: Record<string, [string, string]> = {
  "cogs.landed": ["Landed COGS / sellable unit", "(ingredients + packaging + conversion + inbound freight) ÷ (1 − wastage)"],
  "blended.cm1": ["Blended CM1 / unit", "velocity-weighted average of channel CM1"],
  "blended.cm1Pct": ["Blended CM1 %", "blended CM1 ÷ blended ex-tax price"],
  "blended.cm2": ["Blended CM2 / unit", "velocity-weighted average of channel CM2"],
  "blended.cm2Pct": ["Blended CM2 %", "blended CM2 ÷ blended ex-tax price"],
  "blended.monthlyUnits": ["Total units / month", "sum of channel velocities"],
  "moq.units": ["MOQ", "founder or agent input"],
  "moq.daysOfCover": ["Days of stock in the MOQ", "MOQ × (1 − wastage) ÷ daily sell-through"],
  "moq.sellableWindowDays": ["Sellable window", "shelf life × (1 − min. remaining shelf life at retailer)"],
  "moq.unitsAtRiskOfExpiry": ["Units at risk of expiry", "sellable units − daily sell-through × sellable window"],
  "moq.expiryRisk": ["Expiry risk flag (1 = yes)", "days of cover > sellable window"],
  "wc.firstPoCost": ["First PO cost", "MOQ × (ingredients + packaging + conversion + inbound freight)"],
  "wc.dio": ["Days inventory outstanding", "lead time + half the sell-through period"],
  "wc.dsoWeighted": ["Days sales outstanding", "velocity-weighted channel payment days"],
  "wc.dpo": ["Days payables outstanding", "(1 − deposit %) × supplier balance days"],
  "wc.cashConversionCycleDays": ["Cash conversion cycle", "DIO + DSO − DPO"],
  "wc.peakCashRequired": ["Peak cash you need in the bank", "deepest point of the cumulative daily cash simulation"],
  "wc.peakCashWeek": ["Week of peak cash need", "week where cumulative cash is lowest"],
  "wc.breakevenWeek": ["Break-even week", "first week cumulative cash is back to ≥ 0"],
};

export function describeCell(id: string): { label: string; formula: string } {
  const f = FIXED[id];
  if (f) return { label: f[0], formula: f[1] };
  const ch = id.match(/^ch\.([^.]+)\.(.+)$/);
  if (ch) {
    const d = CHANNEL[ch[2]!];
    if (d) return { label: `${d[0]} (${ch[1]})`, formula: d[1] };
  }
  const wk = id.match(/^cash\.w(\d+)\.cumulative$/);
  if (wk) return { label: `Cumulative cash, week ${wk[1]}`, formula: "sum of all cash in − cash out up to that week (daily simulation)" };
  return { label: id, formula: "engine output" };
}

/** Which cells are percentages (fractions) for display. */
export function isPctCell(id: string): boolean {
  return /Pct|PctOfConsumerPrice/.test(id);
}
