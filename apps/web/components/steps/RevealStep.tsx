"use client";
import { useMemo, useState } from "react";
import { DEFAULT_DRIVERS, calibrate, runModel, tornado, type ModelInput, type ModelResult } from "@landed/engine";
import { effectiveInput, flowStateOf, useLanded } from "@/lib/store";
import { canShowEngineOutput } from "@/lib/flow";
import { scaleDriver } from "@/lib/model";
import { describeCell, isPctCell } from "@/lib/cells";
import { money, moneyShort, num, pct } from "@/lib/format";
import { CashCurve, Dumbbell, Tornado, Waterfall } from "../charts";
import { Btn, Card, Chip, Kicker, Mark, Stamp, Tip } from "../doodle";

/** A number from the engine with its cell ID, formula and provenance on hover (FR-5.7). */
export function CellNum({ id, r, currency, className = "", children }: { id: string; r: ModelResult; currency: string; className?: string; children?: React.ReactNode }) {
  const v = r.cells[id];
  const d = describeCell(id);
  const hl = useLanded((s) => s.highlightCell) === id;
  if (v === undefined) return <span className={className}>—</span>;
  const shown = children ?? (isPctCell(id) ? pct(v, 1) : /Days|Week|units|Units/.test(id) ? num(v) : money(v, currency));
  return (
    <Tip
      tip={
        <>
          <b>{d.label}</b>
          <div className="mt-1 mono text-[10px] text-hl">{id} = {v}</div>
          <div className="mt-1 opacity-80">= {d.formula}</div>
          <div className="mt-1 opacity-60">Computed by the deterministic engine. No model did this arithmetic.</div>
        </>
      }
    >
      <span className={`num ${hl ? "bg-hl outline outline-2 outline-ink" : ""} ${className}`} data-cell={id}>
        {shown}
      </span>
    </Tip>
  );
}

export function useModel(): { input: ModelInput; r: ModelResult } | null {
  const s = useLanded();
  const input = effectiveInput(s);
  return useMemo(() => (input ? { input, r: runModel(input) } : null), [JSON.stringify(input)]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function RevealStep() {
  const s = useLanded();
  const m = useModel();
  // Invariant 1, enforced again at render time (defence in depth; the state machine already blocks entry).
  if (!canShowEngineOutput(flowStateOf(s)) || !m) return <p className="kicker">Locked: save your blind call first.</p>;
  const { input, r } = m;
  const cur = r.currency;
  const names = Object.fromEntries(input.channels.map((c) => [c.id, c.name]));
  const cal = s.blindCall ? calibrate({ ...s.blindCall }, r) : null;
  const leakiest = [...r.channels].sort((a, b) => a.netRealisationPctOfConsumerPrice - b.netRealisationPctOfConsumerPrice)[0]!;

  return (
    <div data-testid="reveal">
      <Kicker n={5}>The reveal · deterministic engine, no LLM</Kicker>
      <h1 className="disp text-[44px]" data-testid="reveal-headline">
        {leakiest.netRealisationAfterReturns <= 0 ? (
          <>
            On {leakiest.name}, every sale <Mark tone="red">loses {money(-leakiest.netRealisationAfterReturns, cur)}</Mark> before the product costs you a thing.
          </>
        ) : (
          <>
            Only <Mark tone={leakiest.netRealisationPctOfConsumerPrice < 0.5 ? "red" : "hl"}>{pct(leakiest.netRealisationPctOfConsumerPrice)}</Mark> of your price reaches you on {leakiest.name}.
          </>
        )}
      </h1>

      <div className="mt-6 grid gap-5 md:grid-cols-3">
        <Card seed="aha1" tone="white" className="pop">
          <span className="kicker">Cash you need in the bank</span>
          <div className="disp mt-2 text-[38px]">
            <CellNum id="wc.peakCashRequired" r={r} currency={cur}>{moneyShort(r.workingCapital.peakCashRequired, cur)}</CellNum>
          </div>
          <p className="hand mt-1 text-[17px] leading-tight">
            {cal?.cash.ratio ? <>That&apos;s <b className="num">{cal.cash.ratio.toFixed(1)}×</b> your guess of {moneyShort(cal.cash.guessed, cur)}.</> : "No blind call recorded."} Lowest point in week <CellNum id="wc.peakCashWeek" r={r} currency={cur} />.
          </p>
        </Card>
        <Card seed="aha2" tone="white" className="pop">
          <span className="kicker">MOQ vs shelf life</span>
          <div className="disp mt-2 text-[38px]">
            <CellNum id="moq.daysOfCover" r={r} currency={cur}>{num(r.moq.daysOfCover)} days</CellNum>
          </div>
          <p className="hand mt-1 text-[17px] leading-tight">
            of stock, but only <CellNum id="moq.sellableWindowDays" r={r} currency={cur}>{num(r.moq.sellableWindowDays)} days</CellNum> are sellable.{" "}
            {r.moq.expiryRisk ? <>About <CellNum id="moq.unitsAtRiskOfExpiry" r={r} currency={cur} /> units at risk of expiry.</> : "The run sells before it expires."}
          </p>
          {r.moq.expiryRisk && <div className="mt-2"><Stamp tone="risk">expiry risk</Stamp></div>}
        </Card>
        <Card seed="aha3" tone="white" className="pop">
          <span className="kicker">Blended CM2 per unit</span>
          <div className={`disp mt-2 text-[38px] ${r.blended.cm2 < 0 ? "text-risk" : ""}`}>
            <CellNum id="blended.cm2" r={r} currency={cur} />
          </div>
          <p className="hand mt-1 text-[17px] leading-tight">
            <CellNum id="blended.cm2Pct" r={r} currency={cur} /> of the ex-tax price, after channel, COGS, ads and listing. Cash back {r.workingCapital.breakevenWeek === null ? <b>not within the horizon</b> : <>in week <CellNum id="wc.breakevenWeek" r={r} currency={cur} /></>}.
          </p>
        </Card>
      </div>

      {cal && (
        <Card seed="calib" tone="white" className="mt-8">
          <div className="flex items-start justify-between gap-6">
            <div className="min-w-0 flex-1">
              <span className="kicker">Calibration · your gut vs the model</span>
              <h2 className="disp mt-1 text-[28px]">{cal.headline}</h2>
            </div>
            <div className="shrink-0 border-2 border-ink bg-hl px-4 py-2 text-center" data-testid="calibration-score">
              <div className="disp text-[56px] leading-none">{cal.score}</div>
              <div className="mono text-[11px] text-muted">calibration score / 100</div>
            </div>
          </div>
          <div className="mt-4">
            <Dumbbell report={cal} names={names} />
          </div>
          {s.blindCall?.firstChannel && (
            <p className="hand text-[18px]">
              You&apos;d have launched first on <b>{names[s.blindCall.firstChannel]}</b> — model CM2 there:{" "}
              <CellNum id={`ch.${s.blindCall.firstChannel}.cm2Pct`} r={r} currency={cur} />.
            </p>
          )}
        </Card>
      )}
      {!cal && (
        <Chip className="mt-8 inline-block">No blind call recorded — calibration unavailable for this run.</Chip>
      )}

      <ChannelWaterfalls input={input} r={r} />

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card seed="cash" tone="white">
          <span className="kicker">Weekly cash curve · first production run</span>
          <h3 className="mt-1 text-[18px] font-bold">
            Peak need <CellNum id="wc.peakCashRequired" r={r} currency={cur} /> in week {r.workingCapital.peakCashWeek} ·{" "}
            {r.workingCapital.breakevenWeek === null ? <span className="text-risk">doesn&apos;t pay back within {input.horizonDays ?? 240} days</span> : <>break-even week {r.workingCapital.breakevenWeek}</>}
          </h3>
          <CashCurve weeks={r.cashWeeks} currency={cur} peakWeek={r.workingCapital.peakCashWeek} breakevenWeek={r.workingCapital.breakevenWeek} />
          <p className="mt-2 mono text-[11px] text-muted">
            CCC <CellNum id="wc.cashConversionCycleDays" r={r} currency={cur} /> days = DIO <CellNum id="wc.dio" r={r} currency={cur} /> + DSO <CellNum id="wc.dsoWeighted" r={r} currency={cur} /> − DPO <CellNum id="wc.dpo" r={r} currency={cur} /> · first PO <CellNum id="wc.firstPoCost" r={r} currency={cur} />
          </p>
        </Card>
        <TornadoPanel input={input} r={r} />
      </div>

      <WhatIf input={input} r={r} />

      {r.warnings.length > 0 && (
        <div className="mt-8">
          <h3 className="kicker mb-2">Engine warnings</h3>
          <ul className="space-y-1">{r.warnings.map((w) => <li key={w} className="text-[14px]"><span className="text-risk">▲</span> {w}</li>)}</ul>
        </div>
      )}

      <div className="mt-10 flex items-center gap-4">
        <Btn data-testid="to-redteam" onClick={() => s.go("redteam")}>Let the red team attack it →</Btn>
        <span className="hand text-[17px] text-muted">engine v{r.engineVersion} · {Object.keys(r.cells).length} cells · all numbers above are hoverable</span>
      </div>
    </div>
  );
}

function ChannelWaterfalls({ input, r }: { input: ModelInput; r: ModelResult }) {
  const [tab, setTab] = useState(r.channels[0]!.id);
  const c = r.channels.find((x) => x.id === tab) ?? r.channels[0]!;
  const cur = r.currency;
  return (
    <Card seed="wf" tone="white" className="mt-8">
      <div className="flex flex-wrap items-center gap-2">
        <span className="kicker mr-2">Price waterfall per unit</span>
        {r.channels.map((x) => (
          <button key={x.id} onClick={() => setTab(x.id)} className={`border-2 border-ink px-3 py-1 text-[13px] ${x.id === tab ? "bg-ink text-paper" : ""}`}>
            {x.name}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Waterfall c={c} listPrice={input.product.consumerPrice.value} currency={cur} />
        <div className="space-y-2 text-[14px]">
          <p className="hand text-[20px] leading-tight">
            Of a list price of {money(input.product.consumerPrice.value, cur)}, <CellNum id={`ch.${c.id}.netRealisationAfterReturns`} r={r} currency={cur} /> reaches you (
            <CellNum id={`ch.${c.id}.netRealisationPctOfConsumerPrice`} r={r} currency={cur} />).
          </p>
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t-2 border-ink pt-2">
            <dt>Landed COGS</dt><dd className="text-right"><CellNum id="cogs.landed" r={r} currency={cur} /></dd>
            <dt>CM1</dt><dd className="text-right"><CellNum id={`ch.${c.id}.cm1`} r={r} currency={cur} /> · <CellNum id={`ch.${c.id}.cm1Pct`} r={r} currency={cur} /></dd>
            <dt className="font-bold">CM2</dt><dd className={`text-right font-bold ${c.cm2 < 0 ? "text-risk" : ""}`}><CellNum id={`ch.${c.id}.cm2`} r={r} currency={cur} /> · <CellNum id={`ch.${c.id}.cm2Pct`} r={r} currency={cur} /></dd>
            <dt>Break-even consumer price</dt>
            <dd className="text-right">{c.breakEvenConsumerPrice === null ? "none (CM2 can't reach 0)" : <CellNum id={`ch.${c.id}.breakEvenConsumerPrice`} r={r} currency={cur} />}</dd>
            <dt>Share of first PO</dt><dd className="text-right"><CellNum id={`ch.${c.id}.firstPoUnits`} r={r} currency={cur} /> units</dd>
          </dl>
          {c.warnings.map((w) => <p key={w} className="text-[12px] text-risk">▲ {w}</p>)}
        </div>
      </div>
    </Card>
  );
}

function TornadoPanel({ input, r }: { input: ModelInput; r: ModelResult }) {
  const [tab, setTab] = useState<"cm2" | "peakCash">("cm2");
  const t = useMemo(() => tornado(input), [input]);
  const cur = r.currency;
  return (
    <Card seed="tornado" tone="white">
      <div className="flex items-center gap-2">
        <span className="kicker mr-2">Sensitivity · ±20% one at a time</span>
        <button onClick={() => setTab("cm2")} className={`border-2 border-ink px-2 py-0.5 text-[12px] ${tab === "cm2" ? "bg-ink text-paper" : ""}`}>CM2 / unit</button>
        <button onClick={() => setTab("peakCash")} className={`border-2 border-ink px-2 py-0.5 text-[12px] ${tab === "peakCash" ? "bg-ink text-paper" : ""}`}>Peak cash</button>
      </div>
      <Tornado
        bars={tab === "cm2" ? t.cm2 : t.peakCash}
        base={tab === "cm2" ? r.blended.cm2 : r.workingCapital.peakCashRequired}
        format={(n) => (tab === "cm2" ? money(n, cur) : moneyShort(n, cur))}
      />
    </Card>
  );
}

/** FR-5.8: what-if sliders for the locked drivers; re-runs the engine in the browser. Does not change the ledger. */
function WhatIf({ input, r }: { input: ModelInput; r: ModelResult }) {
  const s = useLanded();
  const drivers = s.topDrivers;
  const scaled = useMemo(() => drivers.reduce((m, d) => scaleDriver(m, d, s.whatIf[d] ?? 1), input), [input, drivers, s.whatIf]);
  const w = useMemo(() => {
    const t0 = performance.now();
    const out = runModel(scaled);
    return { out, ms: performance.now() - t0 };
  }, [scaled]);
  const cur = r.currency;
  const touched = drivers.some((d) => (s.whatIf[d] ?? 1) !== 1);
  return (
    <Card seed="whatif" tone="white" className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="kicker">What if? · your top drivers · engine re-runs in your browser ({w.ms.toFixed(1)} ms)</span>
        {touched && <button className="text-[12px] underline" onClick={() => drivers.forEach((d) => s.setWhatIf(d, 1))}>reset sliders</button>}
      </div>
      <div className="mt-4 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
          {drivers.map((d) => (
            <label key={d} className="grid grid-cols-[1fr_160px_56px] items-center gap-3 text-[13px]">
              <span>{DEFAULT_DRIVERS.find((x) => x.path === d)?.label ?? d}</span>
              <input type="range" min={0.5} max={1.5} step={0.05} value={s.whatIf[d] ?? 1} onChange={(e) => s.setWhatIf(d, Number(e.target.value))} className="accent-ink" />
              <span className="num text-right">{Math.round(((s.whatIf[d] ?? 1) - 1) * 100) >= 0 ? "+" : ""}{Math.round(((s.whatIf[d] ?? 1) - 1) * 100)}%</span>
            </label>
          ))}
        </div>
        <dl className="grid grid-cols-[1fr_auto_auto] gap-x-4 gap-y-2 self-center text-[14px]">
          <dt className="kicker">metric</dt><dt className="kicker text-right">model</dt><dt className="kicker text-right">what-if</dt>
          <dd>Blended CM2 / unit</dd><dd className="num text-right">{money(r.blended.cm2, cur)}</dd><dd className={`num text-right font-bold ${w.out.blended.cm2 < 0 ? "text-risk" : ""}`}>{money(w.out.blended.cm2, cur)}</dd>
          <dd>Peak cash needed</dd><dd className="num text-right">{moneyShort(r.workingCapital.peakCashRequired, cur)}</dd><dd className="num text-right font-bold">{moneyShort(w.out.workingCapital.peakCashRequired, cur)}</dd>
          <dd>Days of stock in MOQ</dd><dd className="num text-right">{num(r.moq.daysOfCover)}</dd><dd className="num text-right font-bold">{num(w.out.moq.daysOfCover)}</dd>
          <dd>Break-even week</dd><dd className="num text-right">{r.workingCapital.breakevenWeek ?? "—"}</dd><dd className="num text-right font-bold">{w.out.workingCapital.breakevenWeek ?? "—"}</dd>
        </dl>
      </div>
      <p className="hand mt-3 text-[15px] text-muted">Sliders explore; they don&apos;t change your ledger. To change an input for real, edit it in the ledger with a reason.</p>
    </Card>
  );
}

