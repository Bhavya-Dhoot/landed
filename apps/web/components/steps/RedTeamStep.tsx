"use client";
import { useEffect, useState } from "react";
import { useLanded } from "@/lib/store";
import { api } from "@/lib/api";
import { describeCell } from "@/lib/cells";
import { tidyProse } from "@/lib/format";
import { Btn, Card, Kicker, Mark, Stamp } from "../doodle";
import { CellNum, useModel } from "./RevealStep";

/** Step 6: LLM #3 pre-mortem; server re-runs the engine and the grounding validator deletes ungrounded claims. */
export function RedTeamStep() {
  const s = useLanded();
  const m = useModel();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDropped, setShowDropped] = useState(true);

  async function run() {
    if (!m) return;
    setBusy(true);
    setError(null);
    try {
      s.applyRedteam(await api.redteam(m.input, s.fixtureId, Object.keys(s.edits).length > 0));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!s.redteam) void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!m) return null;
  const { r } = m;
  const rt = s.redteam;
  const trace = [...s.traces].reverse().find((t) => t.step === "redteam");

  return (
    <div>
      <Kicker n={6}>Red team · grounded pre-mortem</Kicker>
      <h1 className="disp text-[40px]">
        It&apos;s a year from now and the first run <Mark tone="red">failed</Mark>. Why?
      </h1>
      <p className="hand mt-2 max-w-[780px] text-[20px] leading-snug text-muted">
        A sceptical CFO writes the failure stories. Every number must point at a cell in your model, or the claim is deleted before you see it. Each ends in a question, not advice.
      </p>
      {busy && <p className="mt-6 hand text-[22px]">The red team is reading your model…</p>}
      {error && (
        <p className="mt-6 font-bold text-risk">
          {error} <button className="underline" onClick={run}>retry</button>
        </p>
      )}
      {rt && (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-5" data-testid="redteam-kept">
            {rt.kept.map((c, i) => (
              <Card key={c.title} seed={`rt-${i}`} tone="white" className="pop">
                <div className="flex items-center gap-3">
                  <Stamp tone={c.severity === "high" ? "risk" : "ink"}>{c.severity}</Stamp>
                  <h3 className="text-[18px] font-bold leading-tight">{tidyProse(c.title)}</h3>
                </div>
                <p className="mt-2 text-[15px] leading-relaxed">{tidyProse(c.narrative)}</p>
                <p className="hand mt-3 text-[20px] leading-tight">→ {tidyProse(c.question)}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {c.cellRefs.map((ref) => (
                    <button
                      key={ref}
                      onMouseEnter={() => s.setHighlight(ref)}
                      onMouseLeave={() => s.setHighlight(null)}
                      onClick={() => s.setHighlight(s.highlightCell === ref ? null : ref)}
                      className={`border-2 border-ink px-2 py-0.5 mono text-[11px] ${s.highlightCell === ref ? "bg-hl" : ""}`}
                      title={describeCell(ref).formula}
                    >
                      {ref} = <CellNum id={ref} r={r} currency={r.currency} />
                    </button>
                  ))}
                </div>
              </Card>
            ))}
            {rt.kept.length === 0 && <p className="hand text-[19px]">No claim survived grounding this time.</p>}
          </div>
          <aside className="space-y-5">
            <div className="bg-ink p-4 text-paper" data-testid="redteam-dropped">
              <div className="disp text-[26px]">
                <span className="text-hl">{rt.dropped.length}</span> claim{rt.dropped.length === 1 ? "" : "s"} removed for being ungrounded
              </div>
              <button className="mt-1 mono text-[11px] underline" onClick={() => setShowDropped((x) => !x)}>
                {showDropped ? "hide" : "show"} what was removed
              </button>
              {showDropped &&
                rt.dropped.map((d) => (
                  <div key={d.claim.title} className="mt-3 border-t border-paper/30 pt-2 text-[13px]">
                    <div className="line-through opacity-70">{d.claim.title}</div>
                    <div className="mono text-[11px] text-hl">{d.reason}</div>
                    {d.injected && <div className="mono text-[10px] uppercase tracking-wider text-[#ffb27a]">⚑ injected test case</div>}
                  </div>
                ))}
            </div>
            {rt.lint.length > 0 && (
              <div className="border-2 border-warn p-3 text-[13px] text-warn">
                {rt.lint.map((l) => <p key={l}>⚠ {l}</p>)}
              </div>
            )}
            {trace && <p className="mono text-[11px] text-muted">served by {trace.servedBy}{trace.provider ? ` · ${trace.provider}/${trace.model}` : ""}. {trace.notes.join(" ")}</p>}
            <Btn variant="ghost" onClick={run} disabled={busy}>Re-run red team</Btn>
          </aside>
        </div>
      )}
      <div className="mt-10">
        <Btn data-testid="to-decision" onClick={() => s.go("decision")} disabled={!rt}>Now you decide →</Btn>
      </div>
    </div>
  );
}
