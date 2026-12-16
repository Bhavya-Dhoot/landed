"use client";
import { useLanded } from "@/lib/store";
import { Btn, Stamp } from "./doodle";

export function TraceDrawer({ onClose }: { onClose: () => void }) {
  const traces = useLanded((s) => s.traces);
  return (
    <aside className="no-print fixed inset-y-0 right-0 z-50 w-[440px] overflow-y-auto border-l-2 border-ink bg-paper p-5" aria-label="Run trace">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="disp text-[22px]">Run trace</h2>
        <Btn variant="ghost" onClick={onClose} className="!py-1 !text-[12px]">
          Close
        </Btn>
      </div>
      <p className="hand mb-4 text-[16px] text-muted">Every LLM step: who answered, how many tries, repairs, tokens and what the validators did.</p>
      {traces.length === 0 && <p className="mono text-[12px] text-muted">No steps yet.</p>}
      {traces.map((t, i) => (
        <div key={i} className="mb-4 border-2 border-ink bg-[#fbfaf7] p-3" data-testid={`trace-${t.step}`}>
          <div className="flex items-center gap-2">
            <span className="mono text-[12px] font-bold uppercase">{t.step}</span>
            <Stamp tone={t.ok ? "ok" : "risk"}>{t.servedBy}</Stamp>
            <span className="ml-auto mono text-[11px] text-muted">{t.latencyMs} ms</span>
          </div>
          <dl className="mt-2 grid grid-cols-[110px_1fr] gap-x-2 gap-y-1 mono text-[11px]">
            <dt className="text-muted">provider</dt>
            <dd>{t.provider ? `${t.provider} / ${t.model}` : "—"}</dd>
            <dt className="text-muted">attempts</dt>
            <dd>
              {t.attempts.length === 0
                ? "0"
                : t.attempts.map((a, j) => (
                    <div key={j} className={a.ok ? "" : "text-risk"}>
                      {a.provider} {a.ok ? "200" : (a.status ?? "err")} {a.latencyMs}ms {a.error ? `· ${a.error.slice(0, 80)}` : ""}
                    </div>
                  ))}
            </dd>
            <dt className="text-muted">repairs</dt>
            <dd>{t.repairs}</dd>
            <dt className="text-muted">tokens</dt>
            <dd>{t.inputTokens || t.outputTokens ? `${t.inputTokens ?? 0} in / ${t.outputTokens ?? 0} out` : "—"}</dd>
            {t.validationErrors.length > 0 && (
              <>
                <dt className="text-muted">validation</dt>
                <dd className="text-risk">{t.validationErrors.slice(0, 4).join("; ")}</dd>
              </>
            )}
          </dl>
          {t.notes.map((n, j) => (
            <p key={j} className="hand mt-2 text-[15px] leading-tight">
              {n}
            </p>
          ))}
          {t.injected?.map((n, j) => (
            <p key={j} className="mt-2 mono text-[11px] text-warn">
              ⚑ {n.note}
            </p>
          ))}
        </div>
      ))}
    </aside>
  );
}
