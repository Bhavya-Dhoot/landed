"use client";
import { useState } from "react";
import { useLanded } from "@/lib/store";
import { fixtureById } from "@/lib/fixtures";
import { Btn, Card, Field, Kicker, Mark, inputCls } from "../doodle";

/** ★ CP1 — the founder commits a guess BEFORE any engine output exists on screen. */
export function BlindStep() {
  const s = useLanded();
  const spec = s.spec!;
  const sample = fixtureById(s.fixtureId)?.meta.blindCall;
  const [cm2, setCm2] = useState<Record<string, string>>(() =>
    Object.fromEntries(spec.channels.map((c) => [c.id, s.blindCall?.cm2PctByChannel[c.id] !== undefined ? String(Math.round(s.blindCall.cm2PctByChannel[c.id]! * 100)) : ""])),
  );
  const [cash, setCash] = useState(s.blindCall ? String(s.blindCall.peakCash) : "");
  const [first, setFirst] = useState(s.blindCall?.firstChannel ?? "");
  const numOk = (v: string) => v.trim() !== "" && Number.isFinite(Number(v));
  const complete = spec.channels.every((c) => numOk(cm2[c.id] ?? "") && Number(cm2[c.id]) > -100 && Number(cm2[c.id]) < 100) && numOk(cash) && Number(cash) > 0 && first !== "";

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
      <section>
        <Kicker n={2}>Checkpoint 1 · blind call</Kicker>
        <h1 className="disp text-[42px]">
          Commit to your <Mark>gut</Mark> first.
        </h1>
        <p className="hand mt-3 text-[21px] leading-snug text-muted">
          No numbers from LANDED until you&apos;ve guessed. Later you&apos;ll see how far off your intuition was — that gap is the most useful number in the whole run.
        </p>
        <div className="mt-6 space-y-2 text-[14px]">
          <p>
            <b>CM2</b> = what&apos;s left per unit after the channel, tax, COGS, freight, returns, ads and listing fees, as a % of the price excluding tax.
          </p>
          <p className="mono text-[12px] text-muted">
            {spec.productName} · {spec.packLabel} · {spec.currency}
          </p>
          {sample && (
            <button
              className="hand text-[17px] underline decoration-hl decoration-[6px] underline-offset-[-2px]"
              data-testid="fill-sample-guess"
              onClick={() => {
                setCm2(Object.fromEntries(spec.channels.map((c) => [c.id, String(Math.round((sample.cm2PctByChannel[c.id] ?? 0) * 100))])));
                setCash(String(sample.peakCash));
                setFirst(sample.firstChannel ?? spec.channels[0]!.id);
              }}
            >
              Fill in the sample founder&apos;s guess (for a quick demo)
            </button>
          )}
        </div>
      </section>
      <Card seed="blind" tone="white" draw>
        <div className="space-y-5" data-testid="blind-form">
          {spec.channels.map((c) => (
            <Field key={c.id} label={`${c.name}: your guess of CM2 %`}>
              <div className="flex items-center gap-2">
                <input
                  data-testid={`blind-cm2-${c.id}`}
                  className={`${inputCls} mono w-28`}
                  inputMode="decimal"
                  value={cm2[c.id] ?? ""}
                  onChange={(e) => setCm2({ ...cm2, [c.id]: e.target.value })}
                  placeholder="35"
                />
                <span className="mono">%</span>
              </div>
            </Field>
          ))}
          <Field label={`Cash you'll need in the bank to fund the first PO until customers pay you (${spec.currency})`}>
            <input data-testid="blind-cash" className={`${inputCls} mono`} inputMode="numeric" value={cash} onChange={(e) => setCash(e.target.value.replace(/[^\d.]/g, ""))} placeholder="150000" />
          </Field>
          <fieldset>
            <legend className="mb-1 text-[13px] font-bold">Which channel would you launch first?</legend>
            <div className="flex flex-wrap gap-3">
              {spec.channels.map((c) => (
                <label key={c.id} className={`flex cursor-pointer items-center gap-2 border-2 border-ink px-3 py-1.5 text-[14px] ${first === c.id ? "bg-hl" : ""}`}>
                  <input type="radio" name="first" className="accent-ink" checked={first === c.id} onChange={() => setFirst(c.id)} data-testid={`blind-first-${c.id}`} />
                  {c.name}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex items-center gap-4 pt-2">
            <Btn
              data-testid="save-blind-call"
              disabled={!complete}
              onClick={() =>
                s.saveBlindCall({
                  cm2PctByChannel: Object.fromEntries(spec.channels.map((c) => [c.id, Number(cm2[c.id]) / 100])),
                  peakCash: Number(cash),
                  firstChannel: first,
                })
              }
            >
              Lock my guess →
            </Btn>
            <button className="text-[13px] underline decoration-dotted underline-offset-4" onClick={() => s.skipBlindCall()} data-testid="skip-blind-call">
              skip (logged; the memo will say &quot;No blind call recorded&quot;)
            </button>
          </div>
          <p className="mono text-[11px] text-muted">Your guess is timestamped. The audit log proves it came before the engine ran.</p>
        </div>
      </Card>
    </div>
  );
}
