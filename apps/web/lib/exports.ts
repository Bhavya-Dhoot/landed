/**
 * Exports: First PO Memo (Markdown), model CSV, audit log JSON, run trace JSON.
 * Every number is read from the engine result; the founder's decision is quoted verbatim.
 */
import { calibrate, type ModelInput, type ModelResult } from "@landed/engine";
import type { LandedState } from "./store";
import { inputPaths, getAssumed, fieldOf } from "./model";
import { describeCell } from "./cells";
import { money, pct, duration, tidyProse } from "./format";

const VERDICT: Record<string, string> = { go: "GO", modify: "MODIFY", no_go: "NO-GO" };

export function provenanceCounts(input: ModelInput): Record<string, number> {
  const c: Record<string, number> = { founder_input: 0, benchmark_cited: 0, agent_estimate: 0 };
  for (const p of inputPaths(input)) {
    const a = getAssumed(input, p);
    if (a) c[a.provenance] = (c[a.provenance] ?? 0) + 1;
  }
  return c;
}

export function runMinutes(s: Pick<LandedState, "startedAt" | "exportedAt">): string | null {
  if (!s.startedAt) return null;
  const end = s.exportedAt ? Date.parse(s.exportedAt) : Date.now();
  return duration(end - Date.parse(s.startedAt));
}

export function memoMarkdown(s: LandedState, input: ModelInput, r: ModelResult): string {
  const cur = r.currency;
  const names = Object.fromEntries(input.channels.map((c) => [c.id, c.name]));
  const cal = s.blindCall ? calibrate(s.blindCall, r) : null;
  const pc = provenanceCounts(input);
  const L: string[] = [];
  L.push(`# First PO Memo: ${input.product.name} (${input.product.packLabel})`);
  L.push("");
  L.push(`Prepared with LANDED on ${new Date(s.decidedAt ?? Date.now()).toISOString().slice(0, 10)}. Engine v${r.engineVersion}. Currency ${cur}.${s.fixtureId ? ` Sample brand: ${s.fixtureId} (fictional).` : ""}`);
  L.push("");
  L.push("## The founder's decision (verbatim)");
  for (const c of input.channels) {
    const d = s.decision.channels[c.id];
    L.push(`- **${c.name}: ${d?.verdict ? VERDICT[d.verdict] : "—"}.** ${d?.rationale ?? ""}${d?.modification ? ` _Modification: ${d.modification}_` : ""}`);
  }
  L.push("");
  L.push(`**What would change my mind:** ${s.decision.whatWouldChangeMyMind}`);
  L.push("");
  L.push("_The decision above was written by the founder. LANDED's agent has no write access to it._");
  L.push("");
  L.push("## Key numbers (deterministic engine)");
  L.push("| Channel | Reaches you (% of list price) | CM1 / unit | CM2 / unit | CM2 % | Break-even price |");
  L.push("|---|---|---|---|---|---|");
  for (const c of r.channels)
    L.push(`| ${c.name} | ${pct(c.netRealisationPctOfConsumerPrice)} | ${money(c.cm1, cur)} | ${money(c.cm2, cur)} | ${pct(c.cm2Pct, 1)} | ${c.breakEvenConsumerPrice === null ? "n/a" : money(c.breakEvenConsumerPrice, cur)} |`);
  L.push("");
  L.push(`- Blended CM2: ${money(r.blended.cm2, cur)} per unit (${pct(r.blended.cm2Pct, 1)})`);
  L.push(`- Cash needed in the bank (peak): **${money(r.workingCapital.peakCashRequired, cur, { dp: 0 })}** in week ${r.workingCapital.peakCashWeek}; ${r.workingCapital.breakevenWeek === null ? `does not pay back within ${input.horizonDays ?? 240} days` : `break-even in week ${r.workingCapital.breakevenWeek}`}`);
  L.push(`- First PO cost: ${money(r.workingCapital.firstPoCost, cur, { dp: 0 })}; cash conversion cycle ${r.workingCapital.cashConversionCycleDays} days`);
  L.push(`- MOQ: ${r.moq.units} units = ${Math.round(r.moq.daysOfCover)} days of stock vs ${Math.round(r.moq.sellableWindowDays)} sellable days${r.moq.expiryRisk ? ` (**expiry risk**, ~${Math.round(r.moq.unitsAtRiskOfExpiry)} units)` : ""}`);
  L.push("");
  L.push("## Calibration (blind call vs model)");
  if (cal && s.blindCall) {
    L.push(`Blind call recorded at ${s.blindCall.recordedAt}, before the engine ran. Score: **${cal.score}/100**. ${cal.headline}`);
    for (const g of cal.channels) L.push(`- ${names[g.channelId] ?? g.channelId}: guessed ${pct(g.guessedCm2Pct)}, model ${pct(g.computedCm2Pct, 1)} (gap ${g.gapPctPoints} pts)`);
    L.push(`- Cash: guessed ${money(cal.cash.guessed, cur, { dp: 0 })}, model ${money(cal.cash.computed, cur, { dp: 0 })}${cal.cash.ratio ? ` (${cal.cash.ratio}×)` : ""}`);
  } else {
    L.push(`No blind call recorded${s.blindSkippedAt ? ` (skipped at ${s.blindSkippedAt})` : ""}.`);
  }
  L.push("");
  L.push("## Top risks (red team, grounded in engine cells)");
  if (s.redteam?.kept.length) {
    for (const c of s.redteam.kept) L.push(`- **[${c.severity}] ${tidyProse(c.title)}.** ${tidyProse(c.narrative)} _Question: ${tidyProse(c.question)}_ (cells: ${c.cellRefs.join(", ")})`);
  } else L.push("- (red team not run)");
  if (s.redteam?.dropped.length) L.push(`- ${s.redteam.dropped.length} claim(s) removed for being ungrounded (see audit log).`);
  L.push("");
  L.push("## Assumptions");
  L.push(`${pc.founder_input} founder inputs · ${pc.benchmark_cited} cited benchmarks (verified) · ${pc.agent_estimate} agent estimates. ${Object.keys(s.edits).length} edited by the founder with reasons. Locked drivers: ${s.topDrivers.join(", ")}.`);
  const rejected = s.verdicts.filter((v) => !v.accepted);
  if (rejected.length) L.push(`Citations rejected by the verifier: ${rejected.map((v) => `${v.path} (${v.reason}${v.injected ? "; injected test case" : ""})`).join("; ")}.`);
  L.push("");
  const mins = runMinutes(s);
  if (mins) L.push(`Run time (start → export): ${mins}.`);
  L.push("");
  L.push("---");
  L.push("Not financial, tax or legal advice. Velocity is the founder's assumption, not a forecast. Fictional data in samples.");
  return L.join("\n");
}

const csvCell = (x: unknown) => {
  const t = String(x ?? "");
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

export function modelCsv(s: LandedState, input: ModelInput, r: ModelResult): string {
  const rows: unknown[][] = [["type", "id", "label", "value", "provenance", "confidence", "source", "edit_reason", "formula_or_rationale"]];
  for (const p of inputPaths(input)) {
    const a = getAssumed(input, p)!;
    rows.push(["input", p, fieldOf(p)?.label ?? p, a.value, a.provenance, a.confidence ?? "", a.sourceId ?? "", a.editReason ?? "", s.lineMeta[p]?.rationale ?? ""]);
  }
  for (const [id, v] of Object.entries(r.cells)) {
    const d = describeCell(id);
    rows.push(["cell", id, d.label, v, "engine", "", "", "", d.formula]);
  }
  return rows.map((row) => row.map(csvCell).join(",")).join("\n") + "\n";
}

export function auditLog(s: LandedState): string {
  return JSON.stringify(
    {
      app: "LANDED",
      exportedAt: new Date().toISOString(),
      fixtureId: s.fixtureId,
      run: { startedAt: s.startedAt, exportedAt: s.exportedAt },
      blindCall: s.blindCall ?? { skippedAt: s.blindSkippedAt },
      citationVerdicts: s.verdicts,
      lockedDrivers: s.topDrivers,
      locks: s.locks,
      edits: s.edits,
      redTeamDropped: s.redteam?.dropped ?? [],
      decision: { ...s.decision, decidedAt: s.decidedAt, author: "founder (UI events only)" },
      injectedTestCases: s.injected,
      events: s.audit,
    },
    null,
    2,
  );
}

export function traceJson(s: LandedState): string {
  return JSON.stringify({ app: "LANDED", traces: s.traces.map(({ prompt: _p, ...t }) => t) }, null, 2);
}

export function download(filename: string, text: string, type: string): void {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
