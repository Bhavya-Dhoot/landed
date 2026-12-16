"use client";
import { useLanded, flowStateOf } from "@/lib/store";
import { MIN_CHANGE_MY_MIND, MIN_RATIONALE, decisionErrors, type Verdict } from "@/lib/flow";
import { Btn, Card, Kicker, Mark, inputCls } from "../doodle";
import { CellNum, useModel } from "./RevealStep";

const OPTIONS: { v: Verdict; label: string }[] = [
  { v: "go", label: "Go" },
  { v: "modify", label: "Modify" },
  { v: "no_go", label: "No-go" },
];

/** ★ CP3 — written only by the founder. No verdict is pre-selected; the agent cannot touch this. */
export function DecisionStep() {
  const s = useLanded();
  const m = useModel();
  if (!m) return null;
  const { input, r } = m;
  const errs = decisionErrors(s.decision, flowStateOf(s).channelIds);

  return (
    <div>
      <Kicker n={7}>Checkpoint 3 · your decision</Kicker>
      <h1 className="disp text-[42px]">
        The agent stops here. <Mark>You decide.</Mark>
      </h1>
      <p className="hand mt-2 max-w-[760px] text-[20px] leading-snug text-muted">
        For each channel: go, modify (say how) or no-go, in your own words. Nothing is pre-selected, and nothing here is written by AI.
      </p>
      <div className="mt-8 space-y-5" data-testid="decision-form">
        {input.channels.map((c, i) => {
          const d = s.decision.channels[c.id] ?? { verdict: null, rationale: "", modification: "" };
          return (
            <Card key={c.id} seed={`dec-${c.id}`} tone="white">
              <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
                <div>
                  <span className="mono text-[11px] text-muted">channel 0{i + 1}</span>
                  <h3 className="text-[20px] font-bold leading-tight">{c.name}</h3>
                  <p className="mt-1 text-[13px]">
                    CM2 <CellNum id={`ch.${c.id}.cm2`} r={r} currency={r.currency} /> · <CellNum id={`ch.${c.id}.cm2Pct`} r={r} currency={r.currency} />
                  </p>
                  <fieldset className="mt-3 flex gap-2" aria-label={`Verdict for ${c.name}`}>
                    {OPTIONS.map((o) => (
                      <label key={o.v} className={`cursor-pointer border-2 border-ink px-3 py-1.5 text-[14px] font-bold ${d.verdict === o.v ? (o.v === "no_go" ? "bg-[#ffc9c4]" : "bg-hl") : ""}`}>
                        <input type="radio" className="sr-only" name={`verdict-${c.id}`} checked={d.verdict === o.v} onChange={() => s.setVerdict(c.id, o.v)} data-testid={`verdict-${c.id}-${o.v}`} />
                        {o.label}
                      </label>
                    ))}
                  </fieldset>
                </div>
                <div className="space-y-3">
                  <label className="block">
                    <span className="text-[13px] font-bold">Why? (at least {MIN_RATIONALE} characters)</span>
                    <textarea data-testid={`rationale-${c.id}`} className={`${inputCls} hand h-[80px] !text-[18px]`} value={d.rationale} onChange={(e) => s.setRationale(c.id, e.target.value)} />
                    <span className="mono text-[10px] text-muted">{d.rationale.trim().length} chars</span>
                  </label>
                  {d.verdict === "modify" && (
                    <label className="block">
                      <span className="text-[13px] font-bold">What would you change? (e.g. &quot;MOQ 5k&quot;, &quot;price ₹70&quot;)</span>
                      <input className={inputCls} value={d.modification} onChange={(e) => s.setModification(c.id, e.target.value)} />
                    </label>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
        <Card seed="change-mind" tone="white">
          <label className="block">
            <span className="text-[16px] font-bold">What would change my mind? (required)</span>
            <textarea data-testid="change-my-mind" className={`${inputCls} hand mt-2 h-[80px] !text-[18px]`} value={s.decision.whatWouldChangeMyMind} onChange={(e) => s.setChangeMyMind(e.target.value)} placeholder="e.g. a co-packer agreeing to a 5,000 MOQ, or Blinkit sell-through above 1,500/month in the pilot" />
            <span className="mono text-[10px] text-muted">at least {MIN_CHANGE_MY_MIND} characters</span>
          </label>
        </Card>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Btn data-testid="record-decision" disabled={errs.length > 0} onClick={() => s.finaliseDecision()}>
          Record my decision &amp; write the memo →
        </Btn>
        {errs.length > 0 && <span className="mono text-[12px] text-muted">{errs.length} thing(s) left: {errs[0]}</span>}
      </div>
    </div>
  );
}
