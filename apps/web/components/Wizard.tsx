"use client";
import { useEffect, useState } from "react";
import { STEPS, STEP_LABELS, blockedReason, canEnter, type Step } from "@/lib/flow";
import { flowStateOf, useLanded } from "@/lib/store";
import { api } from "@/lib/api";
import { duration } from "@/lib/format";
import type { AppTrace, HealthResponse } from "@/lib/types";
import { BoilDefs, Btn, Circled, Mark } from "./doodle";
import { BriefStep } from "./steps/BriefStep";
import { BlindStep } from "./steps/BlindStep";
import { AssumptionsStep } from "./steps/AssumptionsStep";
import { LedgerStep } from "./steps/LedgerStep";
import { RevealStep } from "./steps/RevealStep";
import { RedTeamStep } from "./steps/RedTeamStep";
import { DecisionStep } from "./steps/DecisionStep";
import { MemoStep } from "./steps/MemoStep";
import { TraceDrawer } from "./TraceDrawer";

const VIEWS: Record<Step, () => React.JSX.Element | null> = {
  brief: BriefStep,
  blind: BlindStep,
  assumptions: AssumptionsStep,
  ledger: LedgerStep,
  reveal: RevealStep,
  redteam: RedTeamStep,
  decision: DecisionStep,
  memo: MemoStep,
};

function RunTimer() {
  const startedAt = useLanded((s) => s.startedAt);
  const exportedAt = useLanded((s) => s.exportedAt);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!startedAt || exportedAt) return;
    const id = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [startedAt, exportedAt]);
  if (!startedAt) return <span className="mono text-[12px] text-muted">timer starts with your brief</span>;
  const end = exportedAt ? Date.parse(exportedAt) : Date.now();
  return (
    <span className="mono text-[13px]" data-testid="run-timer" title="Run timer: start → first export (stored for the Time-Saved Report)">
      ⏱ {duration(end - Date.parse(startedAt))}
      {exportedAt ? " · done" : ""}
    </span>
  );
}

/** "Gemini busy (429) → switched to OpenRouter" toasts derived from router attempts. */
function failoverMessages(t: AppTrace): string[] {
  const msgs: string[] = [];
  for (let i = 1; i < t.attempts.length; i++) {
    const a = t.attempts[i - 1]!;
    const b = t.attempts[i]!;
    if (!a.ok && a.provider !== b.provider) msgs.push(`${a.provider} ${a.status ? `busy (${a.status})` : "failed"} → switched to ${b.provider}`);
  }
  return msgs;
}

export function Wizard() {
  const s = useLanded();
  const fs = flowStateOf(s);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [showTrace, setShowTrace] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const View = VIEWS[s.step];

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null));
  }, []);
  useEffect(() => {
    const last = s.traces[s.traces.length - 1];
    if (!last) return;
    const m = failoverMessages(last);
    if (m.length) {
      setToast(m.join(" · "));
      const id = setTimeout(() => setToast(null), 6000);
      return () => clearTimeout(id);
    }
  }, [s.traces]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [s.step]);

  return (
    <div className="min-h-screen">
      <BoilDefs />
      <header className="no-print sticky top-0 z-40 border-b-2 border-ink bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1240px] items-center gap-4 px-6 py-3">
          <a href="/" className="disp text-[26px]">
            <Mark>LANDED</Mark>
          </a>
          <span className="hand hidden text-[17px] text-muted md:inline">see where your cash lands — then decide</span>
          <div className="ml-auto flex items-center gap-4">
            {health && (
              <span className="mono text-[11px] uppercase tracking-[.16em]" data-testid="mode-badge" title={health.providers.map((p) => `${p.name}:${p.available ? "on" : "off"}`).join(" ")}>
                {health.mode === "demo" ? "● demo mode · no key, 0 quota" : health.mode === "local" ? "● local · ollama" : "● live · free models"}
              </span>
            )}
            <RunTimer />
            <Btn variant="ghost" onClick={() => setShowTrace((x) => !x)} className="!py-1 !text-[12px]">
              Trace ({s.traces.length})
            </Btn>
            <a href="/judge" className="mono text-[12px] underline decoration-2 underline-offset-4">
              /judge
            </a>
            <Btn
              variant="ghost"
              className="!py-1 !text-[12px]"
              onClick={() => {
                if (confirm("Start a new run? This clears the current run from this browser.")) s.reset();
              }}
            >
              New run
            </Btn>
          </div>
        </div>
        <nav aria-label="Steps" className="mx-auto flex max-w-[1240px] items-center gap-1 overflow-x-auto px-6 pb-3">
          {STEPS.map((st, i) => {
            const allowed = canEnter(st, fs);
            const active = st === s.step;
            const done = STEPS.indexOf(st) < STEPS.indexOf(s.step);
            return (
              <button
                key={st}
                onClick={() => s.go(st)}
                disabled={!allowed}
                title={blockedReason(st, fs) ?? STEP_LABELS[st]}
                aria-current={active ? "step" : undefined}
                className="flex shrink-0 items-center gap-2 px-1.5 py-1 disabled:cursor-not-allowed"
              >
                <Circled n={i + 1} active={active} done={done} size={30} />
                <span className={`text-[13px] ${active ? "font-bold" : allowed ? "" : "text-muted"}`}>
                  {STEP_LABELS[st]}
                  {st === "ledger" ? " 🔒" : ""}
                </span>
                {i < STEPS.length - 1 && <span className="ml-1 h-[2px] w-4 bg-ink/30" />}
              </button>
            );
          })}
        </nav>
      </header>
      {toast && (
        <div role="status" className="no-print fixed bottom-6 left-1/2 z-50 -translate-x-1/2 pop rounded-[3px] bg-ink px-4 py-3 mono text-[13px] text-paper">
          <span className="text-hl">failover</span> · {toast}
        </div>
      )}
      <main className="mx-auto max-w-[1240px] px-6 py-8">
        <View />
      </main>
      {showTrace && <TraceDrawer onClose={() => setShowTrace(false)} />}
      <footer className="no-print mx-auto max-w-[1240px] px-6 pb-10 pt-4 mono text-[11px] uppercase tracking-[.14em] text-muted">
        Fictional sample data · not financial, tax or legal advice · the agent never decides
      </footer>
    </div>
  );
}
