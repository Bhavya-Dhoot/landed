"use client";
import { useEffect, useState } from "react";
import { runModel } from "@landed/engine";
import { FIXTURES, GOLDEN } from "@/lib/fixtures";
import { api } from "@/lib/api";
import type { HealthResponse } from "@/lib/types";
import disclosure from "@/content/disclosure.json";
import { BoilDefs, Btn, Card, Chip, Kicker, Mark, Stamp } from "./doodle";

const REPO = process.env.NEXT_PUBLIC_REPO_URL ?? "https://github.com/Bhavya-Dhoot/landed";
const VIDEO = process.env.NEXT_PUBLIC_VIDEO_URL || "https://youtu.be/GfDH-n5J9Hg";
const doc = (p: string) => (REPO.includes("github.com/") && REPO.split("/").length > 4 ? `${REPO.replace(/\/$/, "")}/blob/main/${p}` : `#${p}`);

interface RunSummary {
  at: string;
  fixtureId: string | null;
  durationMs: number | null;
  traces: { step: string; servedBy: string; provider?: string; inputTokens?: number; outputTokens?: number; latencyMs: number; attempts: number }[];
}

function deepDiff(a: unknown, b: unknown, path = ""): string[] {
  if (typeof a !== typeof b) return [`${path}: type`];
  if (a && b && typeof a === "object") {
    const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
    return [...keys].flatMap((k) => deepDiff((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], path ? `${path}.${k}` : k));
  }
  return a === b ? [] : [`${path}: ${String(a)} ≠ ${String(b)}`];
}

export function Judge() {
  const [golden, setGolden] = useState<{ id: string; ok: boolean; ms: number; diffs: string[] }[] | null>(null);
  const [breakRes, setBreakRes] = useState<Record<string, unknown>>({});
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [history, setHistory] = useState<RunSummary[]>([]);

  useEffect(() => {
    api.health().then(setHealth).catch(() => null);
    try {
      setHistory(JSON.parse(localStorage.getItem("landed-run-history") ?? "[]") as RunSummary[]);
    } catch {
      setHistory([]);
    }
  }, []);

  function runGolden() {
    setGolden(
      FIXTURES.map((fx) => {
        const t0 = performance.now();
        const out = runModel(fx.model);
        const ms = performance.now() - t0;
        const diffs = deepDiff(JSON.parse(JSON.stringify(out)), GOLDEN[fx.id]);
        return { id: fx.id, ok: diffs.length === 0, ms, diffs };
      }),
    );
  }
  async function breakIt(kind: string) {
    const r = await fetch("/api/judge", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind }) });
    const j: unknown = await r.json().catch(() => ({ error: r.status }));
    setBreakRes((x) => ({ ...x, [kind]: j }));
  }

  const llmTraces = history.flatMap((h) => h.traces);
  const callsPerRun = history.length ? (llmTraces.reduce((t, x) => t + x.attempts, 0) / history.length).toFixed(1) : "—";
  const tok = llmTraces.filter((t) => t.inputTokens || t.outputTokens);
  const avgTok = history.length && tok.length ? Math.round(tok.reduce((t, x) => t + (x.inputTokens ?? 0) + (x.outputTokens ?? 0), 0) / history.length) : null;
  const byProvider = llmTraces.reduce<Record<string, number>>((m, t) => ((m[t.servedBy === "llm" ? (t.provider ?? "llm") : t.servedBy] = (m[t.servedBy === "llm" ? (t.provider ?? "llm") : t.servedBy] ?? 0) + 1), m), {});

  return (
    <div className="min-h-screen">
      <BoilDefs />
      <header className="border-b-2 border-ink bg-paper/95">
        <div className="mx-auto flex max-w-[1240px] items-center gap-4 px-6 py-3">
          <a href="/" className="disp text-[26px]"><Mark>LANDED</Mark></a>
          <span className="kicker">/judge · control room</span>
          <a href="/" className="ml-auto mono text-[12px] underline decoration-2 underline-offset-4">← back to the app</a>
        </div>
      </header>
      <main className="mx-auto max-w-[1240px] space-y-10 px-6 py-8">
        <section>
          <Kicker>For judges</Kicker>
          <h1 className="disp text-[44px]">
            Don&apos;t trust us. <Mark>Try to break it.</Mark>
          </h1>
          <p className="hand mt-2 max-w-[820px] text-[20px] text-muted">
            Every number in LANDED comes from a deterministic TypeScript engine. The LLMs only draft inputs and prose, and two validators sit between them and the founder. Here you can run the checks yourself.
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-[14px]">
            <a className="border-2 border-ink px-3 py-1 font-bold" href={REPO}>Repo</a>
            {VIDEO && <a className="border-2 border-ink px-3 py-1 font-bold" href={VIDEO}>Video</a>}
            <a className="border-2 border-ink px-3 py-1" href={doc("docs/AI_DISCLOSURE.md")}>AI Disclosure</a>
            <a className="border-2 border-ink px-3 py-1" href={doc("docs/TIME_SAVED_REPORT.md")}>Time-Saved Report</a>
            <a className="border-2 border-ink px-3 py-1" href={doc("docs/HUMAN_JUDGMENT.md")}>Human Judgment</a>
            <a className="border-2 border-ink px-3 py-1" href={doc("docs/RESPONSIBLE_AI.md")}>Responsible AI</a>
            <a className="border-2 border-ink px-3 py-1" href="/architecture.png">Architecture diagram</a>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card seed="j-golden" tone="white">
            <span className="kicker">1 · Golden tests, in your browser</span>
            <p className="mt-2 text-[14px]">Runs <span className="mono">runModel()</span> on the 3 fictional brands here in your browser and diffs every field against the frozen outputs committed in <span className="mono">packages/engine/test/golden/</span>.</p>
            <Btn className="mt-3" onClick={runGolden} data-testid="run-golden">Run golden tests</Btn>
            {golden && (
              <ul className="mt-3 space-y-1 mono text-[13px]" data-testid="golden-results">
                {golden.map((g) => (
                  <li key={g.id}>
                    {g.ok ? "✅" : "❌"} {g.id} · {g.ms.toFixed(2)} ms {g.diffs.slice(0, 2).join("; ")}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card seed="j-break" tone="white">
            <span className="kicker">2 · Try to break it (real validators)</span>
            <div className="mt-3 space-y-3">
              <div>
                <Btn variant="ghost" onClick={() => breakIt("citation")} data-testid="break-citation">Inject a fake citation</Btn>
                {breakRes.citation !== undefined && <BreakOut v={breakRes.citation} pick={(r) => { const v = (r as { verdict?: { accepted: boolean; reason: string } }).verdict; return v ? `${v.accepted ? "accepted?!" : "REJECTED"} · ${v.reason}` : "…"; }} />}
              </div>
              <div>
                <Btn variant="ghost" onClick={() => breakIt("claim")} data-testid="break-claim">Inject an invented number</Btn>
                {breakRes.claim !== undefined && <BreakOut v={breakRes.claim} pick={(r) => { const d = (r as { dropped?: { reason: string }[] }).dropped; return d?.length ? `DROPPED · ${d[0]!.reason}` : "kept?!"; }} />}
              </div>
              <div>
                <Btn variant="ghost" onClick={() => breakIt("failover")} data-testid="break-failover">Simulate a 429 from Gemini</Btn>
                {breakRes.failover !== undefined && <BreakOut v={breakRes.failover} pick={(r) => { const x = r as { attempts?: { provider: string; status: number | null }[]; servedBy?: string }; return x.attempts ? `${x.attempts.map((a) => `${a.provider}:${a.status}`).join(" → ")} · served by ${x.servedBy}` : "…"; }} />}
              </div>
            </div>
            <p className="mt-3 mono text-[11px] text-muted">The 429 uses mock providers, so no network call is made and no quota is used. Demo runs also contain one injected fake citation and one injected ungrounded claim per sample brand, labelled ⚑.</p>
          </Card>
        </div>

        <Card seed="j-counters" tone="white">
          <span className="kicker">3 · Frugality · your runs in this browser only (no tracking)</span>
          <div className="mt-3 grid grid-cols-2 gap-6 md:grid-cols-5">
            <Stat label="runs exported here" value={String(history.length)} />
            <Stat label="LLM calls / run" value={callsPerRun} note="design: 3 (max 6 with repairs)" />
            <Stat label="tokens / run" value={avgTok === null ? "—" : String(avgTok)} note="replays report the recording's tokens" />
            <Stat label="mode" value={health?.mode ?? "…"} />
            <Stat label="served by" value={Object.entries(byProvider).map(([k, v]) => `${k} ${Math.round((100 * v) / Math.max(1, llmTraces.length))}%`).join(" · ") || "—"} />
          </div>
          {health && (
            <p className="mt-3 mono text-[11px] text-muted">
              live chain: {health.liveChain.map((p) => `${p.name} (${p.model}) ${p.available ? "✓" : "–"}`).join(" → ")} → replay · {health.replays} recorded replays · {health.verifiedBenchmarks} verified benchmark sources
            </p>
          )}
        </Card>

        <section>
          <Kicker>4 · AI disclosure</Kicker>
          <div className="overflow-x-auto border-2 border-ink bg-[#fbfaf7]">
            <table className="w-full text-[13px]" data-testid="disclosure">
              <thead><tr className="border-b-2 border-ink text-left"><th className="p-2">Where</th><th className="p-2">Model</th><th className="p-2">Plan</th><th className="p-2">Role</th><th className="p-2">Calls / run</th></tr></thead>
              <tbody>
                {(disclosure.rows as string[][]).map((r) => (
                  <tr key={r[0]} className="border-b border-ink/15">
                    {r.map((c, i) => <td key={i} className={`p-2 ${i === 0 ? "font-bold" : ""}`}>{c}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {[
            ["Blind call before any number", "Enforced in lib/flow.ts, unit-tested and asserted in Playwright e2e for all 3 brands."],
            ["Agent can't write the decision", "Decision fields change only from UI events; a store test proves API results never touch them."],
            ["Locked top-5 drivers", "Continue stays disabled until each is confirmed or edited with a reason. There is no accept-all."],
          ].map(([t, d], i) => (
            <Card key={t} seed={`inv-${i}`} tone="white">
              <Stamp tone="ok">invariant</Stamp>
              <h3 className="mt-2 font-bold">{t}</h3>
              <p className="hand text-[16px] leading-tight text-muted">{d}</p>
            </Card>
          ))}
        </section>
        <Chip className="inline-block">Fictional data · not financial advice · no external actions (L4 autonomy = nobody, by design)</Chip>
      </main>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <div className="disp text-[28px]">{value}</div>
      <div className="kicker">{label}</div>
      {note && <div className="hand text-[14px] text-muted">{note}</div>}
    </div>
  );
}

function BreakOut({ v, pick }: { v: unknown; pick: (r: unknown) => string }) {
  return <div className="pop mt-1 bg-ink px-3 py-2 mono text-[12px] text-hl" data-testid="break-result">{pick(v)}</div>;
}
