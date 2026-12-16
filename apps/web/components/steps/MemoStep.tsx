"use client";
import { useMemo } from "react";
import { calibrate } from "@landed/engine";
import { useLanded } from "@/lib/store";
import { auditLog, download, memoMarkdown, modelCsv, provenanceCounts, runMinutes, traceJson } from "@/lib/exports";
import { money, moneyShort, pct } from "@/lib/format";
import { Btn, Card, Kicker, Mark, Stamp } from "../doodle";
import { useModel } from "./RevealStep";

const VERDICT: Record<string, string> = { go: "GO", modify: "MODIFY", no_go: "NO-GO" };

export function MemoStep() {
  const s = useLanded();
  const m = useModel();
  const md = useMemo(() => (m ? memoMarkdown(s, m.input, m.r) : ""), [m, s]);
  if (!m) return null;
  const { input, r } = m;
  const cur = r.currency;
  const slug = input.product.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const cal = s.blindCall ? calibrate(s.blindCall, r) : null;
  const pc = provenanceCounts(input);

  const exp = (kind: string, fn: () => void) => () => {
    s.markExported(kind);
    fn();
  };

  return (
    <div>
      <div className="no-print">
        <Kicker n={8}>First PO memo</Kicker>
        <h1 className="disp text-[42px]">
          Your call, <Mark>on one page.</Mark>
        </h1>
        <div className="mt-6 flex flex-wrap gap-3" data-testid="exports">
          <Btn data-testid="export-md" onClick={exp("memo.md", () => download(`${slug}-first-po-memo.md`, md, "text/markdown"))}>Memo (.md)</Btn>
          <Btn variant="ghost" data-testid="export-pdf" onClick={exp("memo.pdf", () => window.print())}>Print / PDF</Btn>
          <Btn variant="ghost" data-testid="export-csv" onClick={exp("model.csv", () => download(`${slug}-model.csv`, modelCsv(s, input, r), "text/csv"))}>Model (.csv)</Btn>
          <Btn variant="ghost" data-testid="export-audit" onClick={exp("audit.json", () => download(`${slug}-audit-log.json`, auditLog(s), "application/json"))}>Audit log (.json)</Btn>
          <Btn variant="ghost" data-testid="export-trace" onClick={exp("trace.json", () => download(`${slug}-run-trace.json`, traceJson(s), "application/json"))}>Run trace (.json)</Btn>
        </div>
        <p className="mono mt-3 text-[12px] text-muted" data-testid="memo-runtime">Run time {runMinutes(s) ?? "—"}{s.exportedAt ? " (stopped at first export)" : " (stops at first export)"}</p>
      </div>

      <Card seed="memo" tone="white" className="memo-sheet mt-8 max-w-[880px] !p-10">
        <article data-testid="memo">
          <div className="flex items-baseline justify-between border-b-2 border-ink pb-3">
            <span className="disp text-[22px]"><Mark>LANDED</Mark> · First PO Memo</span>
            <span className="mono text-[11px] text-muted">{(s.decidedAt ?? "").slice(0, 10)} · engine v{r.engineVersion}</span>
          </div>
          <h2 className="disp mt-5 text-[34px]">{input.product.name} <span className="text-muted">· {input.product.packLabel}</span></h2>

          <h3 className="kicker mt-6 mb-2">The founder&apos;s decision (verbatim)</h3>
          <ul className="space-y-3">
            {input.channels.map((c) => {
              const d = s.decision.channels[c.id];
              return (
                <li key={c.id} className="grid grid-cols-[110px_1fr] gap-3">
                  <Stamp tone={d?.verdict === "no_go" ? "risk" : d?.verdict === "go" ? "ok" : "ink"}>{d?.verdict ? VERDICT[d.verdict] : "—"}</Stamp>
                  <div>
                    <b>{c.name}.</b> <span className="hand text-[19px]">{d?.rationale}</span>
                    {d?.modification && <div className="mono text-[12px]">modification: {d.modification}</div>}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-3"><b>What would change my mind:</b> <span className="hand text-[19px]">{s.decision.whatWouldChangeMyMind}</span></p>

          <h3 className="kicker mt-6 mb-2">Key numbers</h3>
          <table className="w-full text-[13px]">
            <thead><tr className="border-b-2 border-ink text-left"><th className="py-1">Channel</th><th className="text-right">Reaches you</th><th className="text-right">CM2 / unit</th><th className="text-right">CM2 %</th><th className="text-right">Break-even price</th></tr></thead>
            <tbody className="num">
              {r.channels.map((c) => (
                <tr key={c.id} className="border-b border-ink/15"><td className="py-1 font-sans">{c.name}</td><td className="text-right">{pct(c.netRealisationPctOfConsumerPrice)}</td><td className={`text-right ${c.cm2 < 0 ? "text-risk" : ""}`}>{money(c.cm2, cur)}</td><td className="text-right">{pct(c.cm2Pct, 1)}</td><td className="text-right">{c.breakEvenConsumerPrice === null ? "n/a" : money(c.breakEvenConsumerPrice, cur)}</td></tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 grid grid-cols-3 gap-4 text-[13px]">
            <div><span className="kicker">peak cash</span><div className="disp text-[24px]">{moneyShort(r.workingCapital.peakCashRequired, cur)}</div>week {r.workingCapital.peakCashWeek}</div>
            <div><span className="kicker">MOQ cover</span><div className="disp text-[24px]">{Math.round(r.moq.daysOfCover)} d</div>vs {Math.round(r.moq.sellableWindowDays)} sellable{r.moq.expiryRisk ? " · expiry risk" : ""}</div>
            <div><span className="kicker">calibration</span><div className="disp text-[24px]">{cal ? `${cal.score}/100` : "—"}</div>{cal ? `cash ${cal.cash.ratio ?? "—"}× guess` : "No blind call recorded"}</div>
          </div>

          <h3 className="kicker mt-6 mb-2">Top risks (grounded)</h3>
          <ul className="list-disc space-y-1 pl-5 text-[14px]">
            {(s.redteam?.kept ?? []).map((c) => <li key={c.title}><b>{c.title}.</b> {c.question}</li>)}
          </ul>
          {!!s.redteam?.dropped.length && <p className="mt-1 mono text-[11px] text-muted">{s.redteam.dropped.length} ungrounded claim(s) removed by the validator.</p>}

          <h3 className="kicker mt-6 mb-2">Assumptions</h3>
          <p className="text-[13px]">{pc.founder_input} founder inputs · {pc.benchmark_cited} cited (verified) · {pc.agent_estimate} agent estimates · {Object.keys(s.edits).length} founder edits with reasons · {s.verdicts.filter((v) => !v.accepted).length} citation(s) rejected</p>
          <p className="mt-6 border-t-2 border-ink pt-2 mono text-[10px] text-muted">Not financial, tax or legal advice. Velocity is the founder&apos;s assumption, not a forecast. The agent did not write the decision above.</p>
        </article>
      </Card>
    </div>
  );
}
