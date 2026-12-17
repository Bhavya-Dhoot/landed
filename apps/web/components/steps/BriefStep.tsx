"use client";
import { useState } from "react";
import type { IntakeSpec } from "@landed/agent-core";
import { useLanded } from "@/lib/store";
import { api } from "@/lib/api";
import { FIXTURES } from "@/lib/fixtures";
import { ArrowDoodle, Btn, Card, Circled, Field, Kicker, Mark, inputCls } from "../doodle";

const KIND_OPTIONS = ["d2c", "marketplace", "quick_commerce", "modern_trade", "general_trade", "export"] as const;
const KIND_LABELS: Record<(typeof KIND_OPTIONS)[number], string> = {
  d2c: "Own website (D2C)",
  marketplace: "Marketplace",
  quick_commerce: "Quick commerce",
  modern_trade: "Modern trade (supermarkets)",
  general_trade: "General trade (corner shops)",
  export: "Export",
};
const CATEGORY_LABELS: Record<string, string> = {
  food: "Food",
  beverage: "Beverage",
  personal_care: "Personal care",
  home_care: "Home care",
  supplement: "Supplement",
  other: "Other",
};
const REGIONS: Record<string, { label: string; currency: IntakeSpec["currency"] }> = {
  IN: { label: "India (₹ INR)", currency: "INR" },
  FR: { label: "France / EU (€ EUR)", currency: "EUR" },
  AE: { label: "UAE (AED)", currency: "AED" },
};

export function BriefStep() {
  const s = useLanded();
  const [region, setRegion] = useState("IN");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function parse() {
    setBusy(true);
    setError(null);
    s.startTimer();
    try {
      const text = s.fixtureId ? s.brief : `${s.brief}\n\nMarket: ${REGIONS[region]?.label ?? region}`;
      s.applyIntake(await api.intake(text, s.bomCsv, s.fixtureId));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (s.intakeFallback) return <GuidedForm />;

  return (
    <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr]">
      <section>
        <Kicker n={1}>The brief</Kicker>
        <h1 className="disp text-[44px]">
          Before you sign the MOQ, see where your <Mark>cash lands.</Mark>
        </h1>
        <p className="hand mt-3 max-w-[560px] text-[20px] leading-snug text-muted">
          Paste your product brief. The agent drafts the inputs, deterministic code does every sum, and you make every call.
        </p>
        <div className="mt-6 space-y-4">
          <Field label="Your brief" hint="Product, price, co-packer quote (MOQ, terms, lead time), costs you know, channels. Don't paste confidential numbers: free AI tiers may train on prompts.">
            <textarea
              data-testid="brief-input"
              className={`${inputCls} h-[220px] resize-y leading-relaxed`}
              maxLength={4000}
              value={s.brief}
              onChange={(e) => s.setBrief(e.target.value)}
              placeholder="e.g. 40 g protein bar, MRP ₹60. Co-packer MOQ 10,000 bars, 50% advance…"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-[1fr_1.4fr]">
            <Field label="Market">
              <select className={inputCls} value={region} onChange={(e) => setRegion(e.target.value)} disabled={!!s.fixtureId}>
                {Object.entries(REGIONS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="BOM CSV (optional, ≤ 200 rows)">
              <textarea className={`${inputCls} h-[42px] mono text-[12px]`} value={s.bomCsv} onChange={(e) => s.setBomCsv(e.target.value)} placeholder="item,qty,unit_cost" />
            </Field>
          </div>
          <div className="flex items-center gap-4">
            <Btn data-testid="parse-brief" onClick={parse} disabled={busy || s.brief.trim().length < 20}>
              {busy ? "Reading your brief…" : "Read my brief →"}
            </Btn>
            <span className="mono text-[12px] text-muted">{s.brief.length} / 4000</span>
            {s.fixtureId && <span className="mono text-[12px]">sample: {s.fixtureId}</span>}
          </div>
          {error && <p className="font-bold text-risk">{error}</p>}
        </div>
      </section>

      <aside>
        <div className="mb-3 flex items-center gap-3">
          <span className="kicker">Or load a sample brand</span>
          <ArrowDoodle className="h-5 w-12" />
        </div>
        <div className="space-y-4">
          {FIXTURES.map((fx, i) => (
            <button key={fx.id} className="block w-full text-left" onClick={() => s.loadFixture(fx.id, fx.brief)} data-testid={`load-${fx.id}`}>
              <Card seed={`fx-${fx.id}`} className={`transition-transform hover:-translate-y-0.5 ${s.fixtureId === fx.id ? "bg-hl/40" : ""}`}>
                <div className="flex items-baseline justify-between">
                  <span className="disp text-[22px]">{fx.model.product.name}</span>
                  <span className="mono text-[11px] text-muted">0{i + 1} · {fx.region}</span>
                </div>
                <p className="hand mt-1 text-[17px] leading-tight text-muted">{fx.meta.title.split("—")[1]?.trim()}</p>
                <p className="mt-2 mono text-[11px] uppercase tracking-wider">{fx.model.channels.map((c) => c.id).join(" · ")}</p>
              </Card>
            </button>
          ))}
        </div>
        <p className="hand mt-4 text-[16px] text-muted">All three brands are fictional. In demo mode their AI steps are served from recordings (or the fixture data, labelled in the trace), so you need no key and spend no quota.</p>
        <HowItWorks />
      </aside>
    </div>
  );
}

/** FR-1.3: the guided form when the AI can't parse the brief. Same fields as IntakeSpec. */
function GuidedForm() {
  const s = useLanded();
  const [f, setF] = useState({ productName: "", packLabel: "", category: "food", region: "IN", price: "", moq: "", shelf: "" });
  const [channels, setChannels] = useState([{ id: "d2c", name: "Own website", kind: "d2c" as (typeof KIND_OPTIONS)[number] }]);
  const valid = f.productName.trim() && f.packLabel.trim() && channels.every((c) => /^[a-z0-9_-]+$/.test(c.id) && c.name.trim());
  const num = (v: string) => (v.trim() && Number(v) > 0 ? Number(v) : null);
  const demo = [...s.traces].reverse().find((t) => t.step === "intake")?.mode === "demo";
  function submit() {
    const spec: IntakeSpec = {
      productName: f.productName.trim(),
      category: f.category as IntakeSpec["category"],
      packLabel: f.packLabel.trim(),
      currency: REGIONS[f.region]!.currency,
      region: f.region as IntakeSpec["region"],
      statedConsumerPrice: num(f.price),
      statedMoqUnits: num(f.moq),
      statedShelfLifeDays: num(f.shelf),
      channels,
      missing: [],
    };
    s.setSpecFromForm(spec);
  }
  return (
    <div className="max-w-[820px]" data-testid="guided-form">
      <Kicker n={1}>Guided form</Kicker>
      <h1 className="disp text-[36px]">{demo ? "No recording for this brief, so here\u2019s the form instead." : "The AI couldn\u2019t produce a valid draft, so here\u2019s the form instead."}</h1>
      {demo && (
        <p className="hand mt-2 text-[19px]">
          This site runs in demo mode: the AI steps replay recordings of the three sample brands, so a brief of your own lands here. Fill in the form and the engine models it live.
        </p>
      )}
      <p className="hand mt-2 text-[19px] text-muted">Nothing is lost. Fill in what you know; leave numbers blank if you don&apos;t know them.</p>
      <Card seed="guided" className="mt-6" tone="white">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Product name"><input className={inputCls} value={f.productName} onChange={(e) => setF({ ...f, productName: e.target.value })} /></Field>
          <Field label="Pack (e.g. 40 g bar)"><input className={inputCls} value={f.packLabel} onChange={(e) => setF({ ...f, packLabel: e.target.value })} /></Field>
          <Field label="Category">
            <select className={inputCls} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <Field label="Market">
            <select className={inputCls} value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })}>
              {Object.entries(REGIONS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </Field>
          <Field label="Consumer price incl. tax (if known)"><input className={inputCls} inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></Field>
          <Field label="MOQ units (if known)"><input className={inputCls} inputMode="numeric" value={f.moq} onChange={(e) => setF({ ...f, moq: e.target.value })} /></Field>
          <Field label="Shelf life, days (if known)"><input className={inputCls} inputMode="numeric" value={f.shelf} onChange={(e) => setF({ ...f, shelf: e.target.value })} /></Field>
        </div>
        <h3 className="mt-6 mb-2 font-bold">Channels</h3>
        {channels.map((c, i) => (
          <div key={i} className="mb-2 grid grid-cols-[1fr_1.4fr_1fr_auto] gap-2">
            <input className={inputCls} aria-label="channel id" value={c.id} onChange={(e) => setChannels(channels.map((x, j) => (j === i ? { ...x, id: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "") } : x)))} />
            <input className={inputCls} aria-label="channel name" value={c.name} onChange={(e) => setChannels(channels.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            <select className={inputCls} value={c.kind} onChange={(e) => setChannels(channels.map((x, j) => (j === i ? { ...x, kind: e.target.value as (typeof KIND_OPTIONS)[number] } : x)))}>
              {KIND_OPTIONS.map((k) => <option key={k} value={k}>{KIND_LABELS[k]}</option>)}
            </select>
            <Btn variant="ghost" onClick={() => setChannels(channels.filter((_, j) => j !== i))} disabled={channels.length === 1}>✕</Btn>
          </div>
        ))}
        <Btn variant="ghost" onClick={() => setChannels([...channels, { id: `ch${channels.length + 1}`, name: "", kind: "marketplace" }])} disabled={channels.length >= 6}>
          + channel
        </Btn>
        <div className="mt-6">
          <Btn onClick={submit} disabled={!valid}>Continue to the blind call →</Btn>
        </div>
      </Card>
    </div>
  );
}

/** Hand-drawn "how it works": the three checkpoints the founder owns. */
function HowItWorks() {
  const steps = [
    { n: 1, t: "You guess first", d: "CM2 and cash, before any number" },
    { n: 2, t: "You own the inputs", d: "5 locked drivers, edits need a reason" },
    { n: 3, t: "You decide", d: "go / modify / no-go, in your words" },
  ];
  return (
    <div className="mt-8">
      <span className="kicker">The agent does the sums. You make the calls.</span>
      <ol className="mt-3 space-y-1">
        {steps.map((st, i) => (
          <li key={st.n}>
            <div className="flex items-center gap-3">
              <Circled n={st.n} active={i === 0} />
              <div>
                <div className="text-[15px] font-bold leading-tight">{st.t}</div>
                <div className="hand text-[16px] leading-tight text-muted">{st.d}</div>
              </div>
            </div>
            {i < steps.length - 1 && (
              <svg className="ink draw boil ml-[14px] h-6 w-6" viewBox="0 0 24 24" aria-hidden>
                <path d="M6 2 Q4 12 7 20 M3 15 L7 21 L11 16" pathLength={1} strokeWidth={2.2} />
              </svg>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
