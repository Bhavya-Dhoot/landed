"use client";
import { useState } from "react";
import { useLanded } from "@/lib/store";
import { api } from "@/lib/api";
import { fieldOf } from "@/lib/model";
import { Btn, Card, Kicker, Mark, ProvChip, Stamp, inputCls } from "../doodle";

/** Step 3: LLM #2 drafts every engine input with provenance; the citation verifier runs on the server. */
export function AssumptionsStep() {
  const s = useLanded();
  const spec = s.spec!;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const drafted = s.baseInput !== null;
  const lastTrace = [...s.traces].reverse().find((t) => t.step === "assumptions");

  async function draft() {
    setBusy(true);
    setError(null);
    try {
      s.applyAssumptions(await api.assumptions(spec, s.fixtureId, s.missingAnswers));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const counts = { founder_input: 0, benchmark_cited: 0, agent_estimate: 0 } as Record<string, number>;
  if (s.baseInput) {
    for (const [path] of Object.entries(s.lineMeta)) {
      const prov = provOf(s.baseInput, path);
      if (prov) counts[prov] = (counts[prov] ?? 0) + 1;
    }
  }
  const rejected = s.verdicts.filter((v) => !v.accepted);
  const accepted = s.verdicts.filter((v) => v.accepted);

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
      <section>
        <Kicker n={3}>Draft assumptions</Kicker>
        <h1 className="disp text-[40px]">
          Every input gets a <Mark>label</Mark>: yours, cited, or a guess.
        </h1>
        <p className="hand mt-3 text-[20px] leading-snug text-muted">
          The agent proposes a value for each of the {12 + 1 + spec.channels.length * 12} inputs. A citation it can&apos;t verify word-for-word against the stored source is rejected, in front of you.
        </p>
        {spec.missing.length > 0 && !drafted && (
          <Card seed="missing" className="mt-6" tone="white">
            <h3 className="mb-2 font-bold">The brief didn&apos;t say. Answer what you can:</h3>
            <ul className="space-y-3">
              {spec.missing.map((q) => (
                <li key={q}>
                  <p className="hand text-[17px] leading-tight">{q}</p>
                  <div className="mt-1 flex gap-2">
                    <input className={`${inputCls} !py-1`} value={s.missingAnswers[q] === "I don't know" ? "" : (s.missingAnswers[q] ?? "")} onChange={(e) => s.setMissingAnswer(q, e.target.value)} disabled={s.missingAnswers[q] === "I don't know"} />
                    <label className="flex shrink-0 items-center gap-1 text-[12px]">
                      <input type="checkbox" className="accent-ink" checked={s.missingAnswers[q] === "I don't know"} onChange={(e) => s.setMissingAnswer(q, e.target.checked ? "I don't know" : "")} />
                      I don&apos;t know
                    </label>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 mono text-[11px] text-muted">&quot;I don&apos;t know&quot; becomes a low-confidence agent estimate.</p>
          </Card>
        )}
        <div className="mt-6 flex items-center gap-4">
          {!drafted ? (
            <Btn data-testid="draft-assumptions" onClick={draft} disabled={busy}>
              {busy ? "Drafting with free models…" : "Draft my assumptions →"}
            </Btn>
          ) : (
            <Btn data-testid="to-ledger" onClick={() => s.go("ledger")}>
              Review the ledger 🔒 →
            </Btn>
          )}
          {drafted && (
            <button className="text-[13px] underline decoration-dotted underline-offset-4" onClick={draft} disabled={busy}>
              redraft
            </button>
          )}
        </div>
        {error && <p className="mt-3 font-bold text-risk">{error}</p>}
      </section>

      <section aria-live="polite">
        {busy && <p className="hand text-[22px]">Drafting… the agent proposes inputs; it does not compute anything.</p>}
        {drafted && (
          <div className="space-y-5">
            <Card seed="counts" tone="white" className="pop">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="num text-[34px] font-bold">{counts.founder_input}</div>
                  <ProvChip p="founder_input" />
                </div>
                <div>
                  <div className="num text-[34px] font-bold">{counts.benchmark_cited}</div>
                  <ProvChip p="benchmark_cited" />
                </div>
                <div>
                  <div className="num text-[34px] font-bold">{counts.agent_estimate}</div>
                  <ProvChip p="agent_estimate" />
                </div>
              </div>
              {lastTrace && (
                <p className="mt-3 mono text-[11px] text-muted">
                  served by {lastTrace.servedBy}
                  {lastTrace.provider ? ` · ${lastTrace.provider}/${lastTrace.model}` : ""} · {lastTrace.notes[0] ?? ""}
                </p>
              )}
            </Card>

            <div data-testid="citation-verdicts">
              <h3 className="kicker mb-2">Citation verifier</h3>
              {s.verdicts.length === 0 && <p className="hand text-[17px] text-muted">No citations were proposed in this draft.</p>}
              {rejected.map((v) => (
                <div key={v.path} className="pop mb-2 border-2 border-risk bg-[#fff4f2] p-3" data-testid="citation-rejected">
                  <div className="flex flex-wrap items-center gap-2">
                    <Stamp tone="risk">Citation rejected</Stamp>
                    <span className="mono text-[12px]">{v.path}</span>
                    {v.injected && <span className="mono text-[10px] uppercase tracking-wider text-warn">⚑ injected test case</span>}
                  </div>
                  <p className="mt-1 text-[13px]">
                    {fieldOf(v.path)?.label}: cited <span className="mono">{v.sourceId}</span> — <b>{v.reason}</b>. Downgraded to an estimate (confidence ≤ 40%).
                  </p>
                </div>
              ))}
              {accepted.map((v) => (
                <div key={v.path} className="mb-2 border-2 border-ink p-3">
                  <Stamp tone="ok">Verified</Stamp> <span className="mono text-[12px]">{v.path}</span>
                  <p className="mt-1 text-[13px]">
                    {v.reason}
                    {v.sourceUrl && (
                      <>
                        {" · "}
                        <a href={v.sourceUrl} target="_blank" rel="noreferrer" className="underline decoration-hl decoration-[3px] underline-offset-2">open source ↗</a>
                      </>
                    )}
                  </p>
                </div>
              ))}
            </div>
            {s.conflicts.length > 0 && (
              <div>
                <h3 className="kicker mb-1">Your numbers win</h3>
                {s.conflicts.map((c) => <p key={c} className="text-[13px]">{c}</p>)}
              </div>
            )}
            {s.filled.length > 0 && (
              <p className="text-[13px]">
                <b>{s.filled.length}</b> inputs came from the regional default template (estimate, 30% confidence). They&apos;re marked in the ledger.
              </p>
            )}
            <p className="hand text-[17px] text-muted">No results yet. You&apos;ll own the five inputs that matter most before seeing any.</p>
          </div>
        )}
      </section>
    </div>
  );
}

function provOf(input: NonNullable<ReturnType<typeof useLanded.getState>["baseInput"]>, path: string) {
  const parts = path.split(".");
  if (parts[0] === "channels") return (input.channels.find((c) => c.id === parts[1]) as unknown as Record<string, { provenance: string }> | undefined)?.[parts[2]!]?.provenance;
  return (input as unknown as Record<string, Record<string, { provenance: string }>>)[parts[0]!]?.[parts[1]!]?.provenance;
}
