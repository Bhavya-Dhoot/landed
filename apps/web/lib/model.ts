/**
 * Engine-input plumbing shared by server routes and the browser.
 * Pure functions only: no I/O, no node built-ins (this file is bundled client-side).
 * Nothing here computes a result number; it only assembles ModelInput for @landed/engine.
 */
import type { Assumed, ChannelInput, ModelInput, Provenance } from "@landed/engine";
import type { AssumptionLine, IntakeSpec } from "@landed/agent-core";
import { defaultAssumed, type Region } from "./defaults";

export type FieldKind = "pct" | "money" | "days" | "units";
export interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  hint: string;
}

export const PRODUCT_FIELDS: FieldDef[] = [
  { key: "consumerPrice", label: "Consumer price (MRP/RRP, incl. tax)", kind: "money", hint: "The price printed on the pack." },
  { key: "taxRate", label: "GST / VAT rate", kind: "pct", hint: "Indirect tax included in the consumer price." },
  { key: "shelfLifeDays", label: "Shelf life", kind: "days", hint: "From production date." },
  { key: "minRemainingShelfLifePct", label: "Min. shelf life remaining at retailer receipt", kind: "pct", hint: "Retailers reject stock older than this." },
];
export const COGS_FIELDS: FieldDef[] = [
  { key: "bomPerUnit", label: "Ingredients / unit", kind: "money", hint: "Bill of materials per unit." },
  { key: "packagingPerUnit", label: "Packaging / unit", kind: "money", hint: "Primary + secondary packaging." },
  { key: "conversionPerUnit", label: "Co-packer conversion fee / unit", kind: "money", hint: "What the manufacturer charges to make it." },
  { key: "inboundFreightPerUnit", label: "Inbound freight / unit", kind: "money", hint: "Getting materials in and goods to your warehouse." },
  { key: "wastagePct", label: "Production wastage", kind: "pct", hint: "Units lost in production and handling." },
];
export const SUPPLY_FIELDS: FieldDef[] = [
  { key: "moqUnits", label: "MOQ (first production run)", kind: "units", hint: "Minimum order the co-packer accepts." },
  { key: "supplierDepositPct", label: "Supplier deposit", kind: "pct", hint: "Share of the PO paid upfront." },
  { key: "supplierBalanceDays", label: "Supplier balance due (days after PO)", kind: "days", hint: "When the rest is due." },
  { key: "leadTimeDays", label: "Lead time (PO → sellable stock)", kind: "days", hint: "" },
];
export const CHANNEL_FIELDS: FieldDef[] = [
  { key: "monthlyUnits", label: "Sell-through (units / month)", kind: "units", hint: "Your velocity assumption once live — LANDED does not forecast demand." },
  { key: "promoDiscountPct", label: "Promo discount", kind: "pct", hint: "Average discount off consumer price." },
  { key: "retailerMarginPct", label: "Retailer / platform margin", kind: "pct", hint: "Of the tax-exclusive consumer price." },
  { key: "distributorMarginPct", label: "Distributor margin", kind: "pct", hint: "Of the price to retailer." },
  { key: "platformCommissionPct", label: "Marketplace commission", kind: "pct", hint: "Of the tax-exclusive consumer price." },
  { key: "paymentFeePct", label: "Payment gateway fee", kind: "pct", hint: "Of consumer price (mostly D2C)." },
  { key: "fulfilmentPerUnit", label: "Fulfilment / pick-pack per unit", kind: "money", hint: "" },
  { key: "outboundFreightPerUnit", label: "Outbound freight per unit", kind: "money", hint: "" },
  { key: "adSpendPctOfGmv", label: "Ads / visibility spend", kind: "pct", hint: "As a share of GMV (consumer price)." },
  { key: "returnsPct", label: "Returns / damages / RTO", kind: "pct", hint: "Share of units with zero recovery." },
  { key: "paymentDays", label: "Days until you get paid", kind: "days", hint: "DSO for this channel." },
  { key: "listingFeeFixed", label: "One-time listing fee", kind: "money", hint: "Per SKU onboarding charges." },
];

const ALL_FIELDS = new Map<string, FieldDef>(
  [...PRODUCT_FIELDS, ...COGS_FIELDS, ...SUPPLY_FIELDS, ...CHANNEL_FIELDS].map((f) => [f.key, f]),
);
export function fieldOf(path: string): FieldDef | undefined {
  return ALL_FIELDS.get(path.split(".").pop() ?? "");
}

export function requiredPaths(channelIds: string[]): string[] {
  return [
    ...PRODUCT_FIELDS.map((f) => `product.${f.key}`),
    ...COGS_FIELDS.map((f) => `cogs.${f.key}`),
    ...SUPPLY_FIELDS.map((f) => `supply.${f.key}`),
    ...channelIds.flatMap((id) => CHANNEL_FIELDS.map((f) => `channels.${id}.${f.key}`)),
  ];
}

/** All concrete paths of an input, in display order. */
export function inputPaths(input: ModelInput): string[] {
  return requiredPaths(input.channels.map((c) => c.id));
}

export function getAssumed(input: ModelInput, path: string): Assumed | undefined {
  const parts = path.split(".");
  if (parts[0] === "channels") {
    const ch = input.channels.find((c) => c.id === parts[1]);
    return ch ? (ch as unknown as Record<string, Assumed>)[parts[2] ?? ""] : undefined;
  }
  const group = (input as unknown as Record<string, Record<string, Assumed>>)[parts[0] ?? ""];
  return group?.[parts[1] ?? ""];
}

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

/** Immutable set of one assumption. */
export function setAssumed(input: ModelInput, path: string, a: Assumed): ModelInput {
  const m = clone(input);
  const parts = path.split(".");
  if (parts[0] === "channels") {
    const ch = m.channels.find((c) => c.id === parts[1]);
    if (ch) (ch as unknown as Record<string, Assumed>)[parts[2] ?? ""] = a;
  } else {
    const group = (m as unknown as Record<string, Record<string, Assumed>>)[parts[0] ?? ""];
    if (group) group[parts[1] ?? ""] = a;
  }
  return m;
}

/** Expand a tornado driver path ("channels.*.adSpendPctOfGmv") to concrete paths. */
export function expandDriver(input: ModelInput, driver: string): string[] {
  const [head, mid, tail] = driver.split(".");
  if (head === "channels" && mid === "*" && tail) return input.channels.map((c) => `channels.${c.id}.${tail}`);
  return [driver];
}

/** What-if: multiply a driver (all channels for "*") by a factor; percents clamped like the engine's tornado. */
export function scaleDriver(input: ModelInput, driver: string, factor: number): ModelInput {
  let m = input;
  for (const p of expandDriver(input, driver)) {
    const a = getAssumed(m, p);
    if (!a) continue;
    let nv = a.value * factor;
    if (fieldOf(p)?.kind === "pct") nv = Math.min(0.95, Math.max(0, nv));
    m = setAssumed(m, p, { ...a, value: nv });
  }
  return m;
}

export interface LineMeta {
  rationale: string;
  filledFromDefault?: boolean;
}

/**
 * Assemble a ModelInput from the intake spec + assumption lines.
 * Rules: founder-stated numbers in the spec win (FR-3.3); missing paths are filled from the regional
 * default template as agent_estimate with confidence 0.3 (FR-3.4) and reported in `filled`.
 */
export function buildModelInput(
  spec: IntakeSpec,
  lines: AssumptionLine[],
  opts: { horizonDays?: number } = {},
): { input: ModelInput; meta: Record<string, LineMeta>; filled: string[]; conflicts: string[] } {
  const region = (["IN", "FR", "AE"].includes(spec.region) ? spec.region : spec.region === "EU" ? "FR" : "IN") as Region;
  const byPath = new Map<string, AssumptionLine>();
  for (const l of lines) if (!byPath.has(l.path)) byPath.set(l.path, l);
  const meta: Record<string, LineMeta> = {};
  const filled: string[] = [];
  const conflicts: string[] = [];

  const stated: Record<string, number | null> = {
    "product.consumerPrice": spec.statedConsumerPrice,
    "supply.moqUnits": spec.statedMoqUnits,
    "product.shelfLifeDays": spec.statedShelfLifeDays,
  };

  const pick = (path: string, kind: string): Assumed => {
    const s = stated[path];
    const l = byPath.get(path);
    if (s !== undefined && s !== null) {
      if (l && Math.abs(l.value - s) > 1e-9) conflicts.push(`${path}: agent proposed ${l.value}, your brief says ${s} — your number wins.`);
      meta[path] = { rationale: "Stated in your brief." };
      return { value: s, provenance: "founder_input" };
    }
    if (l) {
      meta[path] = { rationale: l.rationale };
      const a: Assumed = { value: l.value, provenance: l.provenance as Provenance, confidence: l.confidence };
      if (l.sourceId) a.sourceId = l.sourceId;
      return a;
    }
    filled.push(path);
    const priceLine = byPath.get("product.consumerPrice");
    const price = stated["product.consumerPrice"] ?? priceLine?.value ?? null;
    const d = defaultAssumed(region, path, kind, price);
    meta[path] = { rationale: d.rationale, filledFromDefault: true };
    return d.assumed;
  };

  const group = (prefix: string, fields: FieldDef[]) =>
    Object.fromEntries(fields.map((f) => [f.key, pick(`${prefix}.${f.key}`, "")]));

  const input: ModelInput = {
    schemaVersion: "1.0",
    product: {
      name: spec.productName,
      currency: spec.currency,
      packLabel: spec.packLabel,
      ...(group("product", PRODUCT_FIELDS) as unknown as Omit<ModelInput["product"], "name" | "currency" | "packLabel">),
    },
    cogs: group("cogs", COGS_FIELDS) as unknown as ModelInput["cogs"],
    supply: group("supply", SUPPLY_FIELDS) as unknown as ModelInput["supply"],
    channels: spec.channels.map(
      (c) =>
        ({
          id: c.id,
          name: c.name,
          kind: c.kind,
          ...Object.fromEntries(CHANNEL_FIELDS.map((f) => [f.key, pick(`channels.${c.id}.${f.key}`, c.kind)])),
        }) as unknown as ChannelInput,
    ),
  };
  if (opts.horizonDays) input.horizonDays = opts.horizonDays;
  return { input, meta, filled, conflicts };
}

/** Lines that reproduce an existing ModelInput exactly (fixture-derived demo data). */
export function linesFromModel(input: ModelInput, rationale = "From the sample brand's fixture (fictional)."): AssumptionLine[] {
  return inputPaths(input).flatMap((path) => {
    const a = getAssumed(input, path);
    if (!a) return [];
    const line: AssumptionLine = {
      path,
      value: a.value,
      provenance: a.provenance,
      confidence: a.confidence ?? (a.provenance === "founder_input" ? 1 : a.provenance === "benchmark_cited" ? 0.8 : 0.4),
      rationale: a.provenance === "founder_input" ? "Stated in the founder's brief." : rationale,
    };
    if (a.sourceId) line.sourceId = a.sourceId;
    return [line];
  });
}

export interface Fixture {
  id: string;
  region: "IN" | "FR" | "AE";
  category: IntakeSpec["category"];
  brief: string;
  meta: {
    title: string;
    fictional: boolean;
    blindCall: { cm2PctByChannel: Record<string, number>; peakCash: number; firstChannel?: string };
  };
  model: ModelInput;
}

/** The spec a perfect intake parser would produce for a fixture (used when no recording exists). */
export function specFromFixture(fx: Fixture): IntakeSpec {
  const p = fx.model.product;
  const founder = (a: Assumed) => (a.provenance === "founder_input" ? a.value : null);
  return {
    productName: p.name,
    category: fx.category,
    packLabel: p.packLabel,
    currency: p.currency,
    region: fx.region,
    statedConsumerPrice: founder(p.consumerPrice),
    statedMoqUnits: founder(fx.model.supply.moqUnits),
    statedShelfLifeDays: founder(p.shelfLifeDays),
    channels: fx.model.channels.map((c) => ({ id: c.id, name: c.name, kind: c.kind })),
    missing: [
      "What does your co-packer charge per unit to make it (conversion fee)?",
      "How many units per month do you expect to sell on each channel?",
      "What margin or commission does each channel take?",
    ],
  };
}
