"use client";
/** Recharts in the Doodle system: ink strokes, paper fills, one highlighter, red only for losses/risk. */
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CashWeek, ChannelResult, SensitivityBar } from "@landed/engine";
import type { CalibrationReport } from "@landed/engine";
import { money, moneyShort, pct } from "@/lib/format";
import { describeCell } from "@/lib/cells";

const INK = "#0a0a0a";
const HL = "#c8ff00";
const RISK = "#d92d20";
const MUTED = "#6f6c66";
const tickStyle = { fontFamily: "var(--font-jetbrains)", fontSize: 11, fill: MUTED };

function InkTooltip({ active, payload, render }: { active?: boolean; payload?: { payload: unknown }[]; render: (p: never) => React.ReactNode }) {
  if (!active || !payload?.[0]) return null;
  return <div className="max-w-[280px] rounded-[3px] bg-ink p-2.5 text-[12px] leading-snug text-paper">{render(payload[0].payload as never)}</div>;
}

/* ------------------------------- waterfall ------------------------------- */
interface WStep {
  name: string;
  range: [number, number];
  value: number;
  kind: "total" | "minus" | "result";
  cell: string;
}

export function waterfallSteps(c: ChannelResult, listPrice: number): WStep[] {
  const steps: WStep[] = [];
  let cur = listPrice;
  const minus = (name: string, amt: number, cell: string) => {
    if (Math.abs(amt) < 1e-9) return;
    steps.push({ name, range: [cur - amt, cur], value: -amt, kind: "minus", cell });
    cur -= amt;
  };
  const total = (name: string, v: number, cell: string, kind: "total" | "result" = "total") => {
    steps.push({ name, range: [Math.min(0, v), Math.max(0, v)], value: v, kind, cell });
    cur = v;
  };
  total("List price", listPrice, "product.consumerPrice");
  minus("Promo", listPrice - c.consumerPrice, `ch.${c.id}.consumerPrice`);
  minus("GST/VAT", c.consumerPrice - c.exTaxPrice, `ch.${c.id}.exTaxPrice`);
  minus("Retailer", c.exTaxPrice - c.priceToRetailer, `ch.${c.id}.priceToRetailer`);
  minus("Distributor", c.priceToRetailer - c.priceToDistributor, `ch.${c.id}.priceToDistributor`);
  minus("Commission", c.platformCommission, `ch.${c.id}.platformCommission`);
  minus("Pay. fee", c.paymentFee, `ch.${c.id}.paymentFee`);
  minus("Fulfilment", c.fulfilment, `ch.${c.id}.fulfilment`);
  minus("Freight", c.outboundFreight, `ch.${c.id}.outboundFreight`);
  minus("Returns", c.netRealisation - c.netRealisationAfterReturns, `ch.${c.id}.netRealisationAfterReturns`);
  total("Net realisation", c.netRealisationAfterReturns, `ch.${c.id}.netRealisationAfterReturns`);
  minus("COGS", c.landedCogs, "cogs.landed");
  total("CM1", c.cm1, `ch.${c.id}.cm1`);
  minus("Ads", c.adPerUnit, `ch.${c.id}.adPerUnit`);
  minus("Listing", c.listingPerUnit, `ch.${c.id}.listingPerUnit`);
  total("CM2", c.cm2, `ch.${c.id}.cm2`, "result");
  return steps;
}

export function Waterfall({ c, listPrice, currency }: { c: ChannelResult; listPrice: number; currency: string }) {
  const data = waterfallSteps(c, listPrice);
  return (
    <div className="h-[300px] w-full" data-testid="waterfall">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 16, right: 8, bottom: 8, left: 8 }}>
          <CartesianGrid stroke="rgba(10,10,10,.08)" vertical={false} />
          <XAxis dataKey="name" tick={{ ...tickStyle, fontSize: 10 }} interval={0} angle={-30} textAnchor="end" height={56} stroke={INK} />
          <YAxis tick={tickStyle} stroke={INK} tickFormatter={(v: number) => moneyShort(v, currency)} width={70} />
          <ReferenceLine y={0} stroke={INK} strokeWidth={2} />
          <Tooltip
            cursor={{ fill: "rgba(200,255,0,.25)" }}
            content={
              <InkTooltip
                render={(p: WStep) => (
                  <>
                    <b>{p.name}</b>: {money(p.value, currency)} / unit
                    <div className="mt-1 mono text-[10px] text-hl">{p.cell}</div>
                    <div className="mt-0.5 text-[11px] opacity-80">{describeCell(p.cell).formula}</div>
                  </>
                )}
              />
            }
          />
          <Bar dataKey="range" isAnimationActive animationDuration={700} stroke={INK} strokeWidth={2}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.kind === "minus" ? "#f0ede8" : d.kind === "result" ? (d.value < 0 ? RISK : HL) : d.name === "Net realisation" ? HL : "#d9d5cc"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ------------------------------ cash curve ------------------------------ */
export function CashCurve({ weeks, currency, peakWeek, breakevenWeek }: { weeks: CashWeek[]; currency: string; peakWeek: number; breakevenWeek: number | null }) {
  const peak = weeks.find((w) => w.week === peakWeek);
  const be = breakevenWeek === null ? undefined : weeks.find((w) => w.week === breakevenWeek);
  return (
    <div className="h-[280px] w-full" data-testid="cash-curve">
      <ResponsiveContainer>
        <AreaChart data={weeks} margin={{ top: 20, right: 20, bottom: 4, left: 8 }}>
          <defs>
            <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke={RISK} strokeWidth="1.5" opacity=".35" />
            </pattern>
          </defs>
          <CartesianGrid stroke="rgba(10,10,10,.08)" />
          <XAxis dataKey="week" tick={tickStyle} stroke={INK} tickFormatter={(w: number) => `w${w}`} />
          <YAxis tick={tickStyle} stroke={INK} tickFormatter={(v: number) => moneyShort(v, currency)} width={74} />
          <ReferenceLine y={0} stroke={INK} strokeWidth={2} />
          <Tooltip
            content={
              <InkTooltip
                render={(w: CashWeek) => (
                  <>
                    <b>Week {w.week}</b> · cumulative {money(w.cumulative, currency, { dp: 0 })}
                    <div className="mt-1 text-[11px] opacity-80">
                      in {money(w.cashIn, currency, { dp: 0 })} · out {money(w.cashOut, currency, { dp: 0 })} · {Math.round(w.unitsSold)} units sold
                    </div>
                    <div className="mt-1 mono text-[10px] text-hl">cash.w{w.week}.cumulative</div>
                  </>
                )}
              />
            }
          />
          <Area type="stepAfter" dataKey="cumulative" stroke={INK} strokeWidth={2.5} fill="url(#hatch)" isAnimationActive animationDuration={900} />
          {peak && <ReferenceDot x={peak.week} y={peak.cumulative} r={7} fill={HL} stroke={INK} strokeWidth={2} label={{ value: "peak cash", position: "bottom", style: { ...tickStyle, fill: INK } }} />}
          {be && <ReferenceDot x={be.week} y={be.cumulative} r={7} fill="#fff" stroke={INK} strokeWidth={2} label={{ value: "break-even", position: "top", style: { ...tickStyle, fill: INK } }} />}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* -------------------------------- tornado -------------------------------- */
export function Tornado({ bars, base, format }: { bars: SensitivityBar[]; base: number; format: (n: number) => string }) {
  const data = bars.slice(0, 8).map((b) => ({
    label: b.label,
    low: [Math.min(base, b.metricAtLow), Math.max(base, b.metricAtLow)] as [number, number],
    high: [Math.min(base, b.metricAtHigh), Math.max(base, b.metricAtHigh)] as [number, number],
    b,
  }));
  return (
    <div className="h-[320px] w-full" data-testid="tornado">
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 20, bottom: 4, left: 8 }} barCategoryGap={6}>
          <CartesianGrid stroke="rgba(10,10,10,.08)" horizontal={false} />
          <XAxis type="number" domain={["auto", "auto"]} tick={tickStyle} stroke={INK} tickFormatter={format} />
          <YAxis type="category" dataKey="label" tick={{ ...tickStyle, fill: INK, fontSize: 11 }} width={210} stroke={INK} />
          <ReferenceLine x={base} stroke={INK} strokeWidth={2} />
          <Tooltip
            cursor={{ fill: "rgba(200,255,0,.25)" }}
            content={
              <InkTooltip
                render={(d: { b: SensitivityBar }) => (
                  <>
                    <b>{d.b.label}</b>
                    <div>−20% → {format(d.b.metricAtLow)}</div>
                    <div>+20% → {format(d.b.metricAtHigh)}</div>
                    <div className="mt-1 mono text-[10px] text-hl">{d.b.driver}</div>
                  </>
                )}
              />
            }
          />
          <Bar dataKey="low" fill="#f0ede8" stroke={INK} strokeWidth={1.5} isAnimationActive animationDuration={600} />
          <Bar dataKey="high" fill={HL} stroke={INK} strokeWidth={1.5} isAnimationActive animationDuration={600} />
        </BarChart>
      </ResponsiveContainer>
      <div className="mt-1 flex gap-4 mono text-[11px] text-muted">
        <span>
          <span className="mr-1 inline-block h-3 w-3 border border-ink bg-paper align-middle" />
          input −20%
        </span>
        <span>
          <span className="mr-1 inline-block h-3 w-3 border border-ink bg-hl align-middle" />
          input +20%
        </span>
        <span>centre line = your current model</span>
      </div>
    </div>
  );
}

/* ------------------------- calibration dumbbell ------------------------- */
export function Dumbbell({ report, names }: { report: CalibrationReport; names: Record<string, string> }) {
  const vals = report.channels.flatMap((c) => [c.guessedCm2Pct, c.computedCm2Pct]);
  const lo = Math.min(-0.2, ...vals) - 0.05;
  const hi = Math.max(0.6, ...vals) + 0.05;
  const x = (v: number) => 180 + ((v - lo) / (hi - lo)) * 500;
  const rowH = 48;
  const h = report.channels.length * rowH + 40;
  return (
    <svg viewBox={`0 0 720 ${h}`} className="w-full" data-testid="calibration-dumbbell" role="img" aria-label="Your guess versus the model, CM2 % per channel">
      {[lo + 0.05, 0, 0.25, 0.5].filter((t) => t >= lo && t <= hi).map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={10} y2={h - 26} stroke={t === 0 ? INK : "rgba(10,10,10,.15)"} strokeWidth={t === 0 ? 2 : 1} />
          <text x={x(t)} y={h - 8} textAnchor="middle" style={tickStyle}>
            {pct(t)}
          </text>
        </g>
      ))}
      {report.channels.map((c, i) => {
        const y = 30 + i * rowH;
        const g = x(c.guessedCm2Pct);
        const m = x(c.computedCm2Pct);
        return (
          <g key={c.channelId} className="pop" style={{ animationDelay: `${i * 0.15}s` }}>
            <text x={0} y={y + 5} style={{ fontFamily: "var(--font-archivo)", fontSize: 14, fontWeight: 700 }}>
              {names[c.channelId] ?? c.channelId}
            </text>
            <line x1={g} x2={m} y1={y} y2={y} stroke={Math.abs(c.gapPctPoints) > 20 ? RISK : INK} strokeWidth={4} strokeLinecap="round" />
            <circle cx={g} cy={y} r={9} fill="#f0ede8" stroke={INK} strokeWidth={2.5} />
            <circle cx={m} cy={y} r={9} fill={c.computedCm2Pct < 0 ? RISK : HL} stroke={INK} strokeWidth={2.5} />
            <text x={g} y={y - 15} textAnchor="middle" style={{ fontFamily: "var(--font-patrick)", fontSize: 15, fill: MUTED }}>
              you {pct(c.guessedCm2Pct)}
            </text>
            <text x={m} y={y + 26} textAnchor="middle" style={{ ...tickStyle, fill: INK, fontWeight: 700 }}>
              model {pct(c.computedCm2Pct)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
