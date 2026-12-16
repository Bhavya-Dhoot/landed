/**
 * Single Zustand store (persisted to localStorage). Guards come from lib/flow.ts.
 * Decision fields are written ONLY by the set*Decision UI actions below; the apply* actions that
 * receive API results never touch `decision` (asserted in test/store.test.ts).
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ModelInput } from "@landed/engine";
import type { IntakeSpec, RedTeamClaim } from "@landed/agent-core";
import {
  type BlindCallState,
  type DecisionDraft,
  type FlowState,
  type LockResolution,
  type Step,
  type Verdict,
  blockedReason,
  emptyDecision,
  goTo,
  isValidEditReason,
} from "./flow";
import { getAssumed, setAssumed, expandDriver, type LineMeta } from "./model";
import type { AppTrace, AssumptionsResponse, CitationVerdictLite, DroppedClaim, InjectedCase, IntakeResponse, RedTeamResponse } from "./types";

export interface AuditEvent {
  at: string;
  type: string;
  detail: Record<string, unknown>;
}

export interface EditRecord {
  value: number;
  previous: number;
  reason: string;
  at: string;
}

export interface LandedState {
  step: Step;
  fixtureId: string | null;
  brief: string;
  bomCsv: string;
  startedAt: string | null;
  exportedAt: string | null;
  spec: IntakeSpec | null;
  intakeFallback: boolean;
  missingAnswers: Record<string, string>;
  blindCall: BlindCallState | null;
  blindSkippedAt: string | null;
  baseInput: ModelInput | null;
  lineMeta: Record<string, LineMeta>;
  verdicts: CitationVerdictLite[];
  topDrivers: string[];
  filled: string[];
  conflicts: string[];
  edits: Record<string, EditRecord>;
  locks: Record<string, LockResolution>;
  redteam: { kept: RedTeamClaim[]; dropped: DroppedClaim[]; lint: string[] } | null;
  decision: DecisionDraft;
  decidedAt: string | null;
  traces: AppTrace[];
  injected: InjectedCase[];
  audit: AuditEvent[];
  whatIf: Record<string, number>;
  highlightCell: string | null;
}

export interface LandedActions {
  reset(): void;
  loadFixture(id: string, brief: string): void;
  setBrief(brief: string): void;
  setBomCsv(csv: string): void;
  startTimer(): void;
  applyIntake(r: IntakeResponse): void;
  setSpecFromForm(spec: IntakeSpec): void;
  setMissingAnswer(q: string, a: string): void;
  saveBlindCall(bc: Omit<BlindCallState, "recordedAt">): void;
  skipBlindCall(): void;
  applyAssumptions(r: AssumptionsResponse): void;
  confirmLock(driver: string): void;
  editValue(path: string, value: number, reason: string): boolean;
  markLockEdited(driver: string, reason: string): boolean;
  applyRedteam(r: RedTeamResponse): void;
  setVerdict(channelId: string, v: Verdict): void;
  setRationale(channelId: string, text: string): void;
  setModification(channelId: string, text: string): void;
  setChangeMyMind(text: string): void;
  finaliseDecision(): void;
  setWhatIf(driver: string, factor: number): void;
  setHighlight(cell: string | null): void;
  markExported(kind: string): void;
  go(step: Step): boolean;
  log(type: string, detail?: Record<string, unknown>): void;
}

const now = () => new Date().toISOString();

const initial = (): LandedState => ({
  step: "brief",
  fixtureId: null,
  brief: "",
  bomCsv: "",
  startedAt: null,
  exportedAt: null,
  spec: null,
  intakeFallback: false,
  missingAnswers: {},
  blindCall: null,
  blindSkippedAt: null,
  baseInput: null,
  lineMeta: {},
  verdicts: [],
  topDrivers: [],
  filled: [],
  conflicts: [],
  edits: {},
  locks: {},
  redteam: null,
  decision: emptyDecision([]),
  decidedAt: null,
  traces: [],
  injected: [],
  audit: [],
  whatIf: {},
  highlightCell: null,
});

export function flowStateOf(s: LandedState): FlowState {
  return {
    step: s.step,
    hasSpec: s.spec !== null,
    blindCall: s.blindCall,
    blindSkippedAt: s.blindSkippedAt,
    hasAssumptions: s.baseInput !== null,
    lockedDrivers: s.topDrivers,
    locks: s.locks,
    channelIds: s.spec?.channels.map((c) => c.id) ?? [],
    decision: s.decision,
  };
}

/** Base input with the founder's ledger edits applied (edited values become founder_input + editReason). */
export function effectiveInput(s: Pick<LandedState, "baseInput" | "edits">): ModelInput | null {
  if (!s.baseInput) return null;
  let m = s.baseInput;
  for (const [path, e] of Object.entries(s.edits)) {
    const a = getAssumed(m, path);
    if (!a) continue;
    m = setAssumed(m, path, { value: e.value, provenance: "founder_input", editReason: e.reason, confidence: 1 });
  }
  return m;
}

export const createLandedStore = (withPersist = true) => {
  const body = (set: (fn: (s: LandedState & LandedActions) => Partial<LandedState>) => void, get: () => LandedState & LandedActions): LandedState & LandedActions => ({
    ...initial(),
    reset: () => set(() => initial()),
    log: (type, detail = {}) => set((s) => ({ audit: [...s.audit, { at: now(), type, detail }] })),
    loadFixture: (id, brief) => {
      set(() => ({ ...initial(), fixtureId: id, brief, startedAt: now() }));
      get().log("fixture_loaded", { fixtureId: id });
    },
    setBrief: (brief) => set((s) => ({ brief, fixtureId: brief === s.brief ? s.fixtureId : null })),
    setBomCsv: (bomCsv) => set(() => ({ bomCsv })),
    startTimer: () => set((s) => (s.startedAt ? {} : { startedAt: now() })),
    applyIntake: (r) => {
      set((s) => ({
        spec: r.spec ?? null,
        intakeFallback: r.fallback === "form",
        traces: [...s.traces, r.trace],
        injected: [...s.injected, ...(r.trace.injected ?? [])],
      }));
      get().log("intake", { servedBy: r.trace.servedBy, provider: r.trace.provider ?? null, fallback: r.fallback ?? null });
      if (r.spec) get().go("blind");
    },
    setSpecFromForm: (spec) => {
      set(() => ({ spec, intakeFallback: false }));
      get().log("intake_form_submitted", { productName: spec.productName });
      get().go("blind");
    },
    setMissingAnswer: (q, a) => set((s) => ({ missingAnswers: { ...s.missingAnswers, [q]: a } })),
    saveBlindCall: (bc) => {
      const blindCall = { ...bc, recordedAt: now() };
      set(() => ({ blindCall, blindSkippedAt: null }));
      get().log("blind_call_saved", { ...blindCall });
      get().go("assumptions");
    },
    skipBlindCall: () => {
      const at = now();
      set(() => ({ blindSkippedAt: at, blindCall: null }));
      get().log("blind_call_skipped", { at });
      get().go("assumptions");
    },
    applyAssumptions: (r) => {
      set((s) => ({
        baseInput: r.input,
        lineMeta: r.meta,
        verdicts: r.citationVerdicts,
        topDrivers: r.topDrivers,
        filled: r.filled,
        conflicts: r.conflicts,
        edits: {},
        locks: {},
        traces: [...s.traces, r.trace],
        injected: [...s.injected, ...(r.trace.injected ?? [])],
      }));
      get().log("assumptions_drafted", {
        servedBy: r.trace.servedBy,
        citations: r.citationVerdicts.map((v) => ({ path: v.path, accepted: v.accepted, reason: v.reason, injected: v.injected ?? false })),
        topDrivers: r.topDrivers,
        filledFromDefaults: r.filled.length,
      });
    },
    confirmLock: (driver) => {
      set((s) => ({ locks: { ...s.locks, [driver]: { status: "confirmed", at: now() } } }));
      get().log("driver_confirmed", { driver });
    },
    editValue: (path, value, reason) => {
      const s = get();
      if (!isValidEditReason(reason) || !Number.isFinite(value) || !s.baseInput) return false;
      const prev = getAssumed(effectiveInput(s)!, path)?.value ?? NaN;
      set((st) => ({ edits: { ...st.edits, [path]: { value, previous: prev, reason: reason.trim(), at: now() } } }));
      get().log("assumption_edited", { path, from: prev, to: value, reason: reason.trim() });
      return true;
    },
    markLockEdited: (driver, reason) => {
      if (!isValidEditReason(reason)) return false;
      set((s) => ({ locks: { ...s.locks, [driver]: { status: "edited", reason: reason.trim(), at: now() } } }));
      get().log("driver_edited", { driver, reason: reason.trim() });
      return true;
    },
    applyRedteam: (r) => {
      set((s) => ({ redteam: { kept: r.kept, dropped: r.dropped, lint: r.lint }, traces: [...s.traces, r.trace], injected: [...s.injected, ...(r.trace.injected ?? [])] }));
      get().log("redteam", { kept: r.kept.length, dropped: r.dropped.map((d) => ({ title: d.claim.title, reason: d.reason, injected: d.injected ?? false })) });
    },
    setVerdict: (id, v) => set((s) => ({ decision: { ...s.decision, channels: { ...s.decision.channels, [id]: { ...(s.decision.channels[id] ?? { verdict: null, rationale: "", modification: "" }), verdict: v } } }, decidedAt: null })),
    setRationale: (id, text) => set((s) => ({ decision: { ...s.decision, channels: { ...s.decision.channels, [id]: { ...(s.decision.channels[id] ?? { verdict: null, rationale: "", modification: "" }), rationale: text } } }, decidedAt: null })),
    setModification: (id, text) => set((s) => ({ decision: { ...s.decision, channels: { ...s.decision.channels, [id]: { ...(s.decision.channels[id] ?? { verdict: null, rationale: "", modification: "" }), modification: text } } } })),
    setChangeMyMind: (text) => set((s) => ({ decision: { ...s.decision, whatWouldChangeMyMind: text }, decidedAt: null })),
    finaliseDecision: () => {
      const s = get();
      if (blockedReason("memo", flowStateOf(s))) return;
      const at = now();
      set(() => ({ decidedAt: at }));
      get().log("decision_recorded", { decision: s.decision, at });
      get().go("memo");
    },
    setWhatIf: (driver, factor) => set((s) => ({ whatIf: { ...s.whatIf, [driver]: factor } })),
    setHighlight: (cell) => set(() => ({ highlightCell: cell })),
    markExported: (kind) => {
      const first = !get().exportedAt;
      set((s) => ({ exportedAt: s.exportedAt ?? now() }));
      get().log("exported", { kind });
      if (first && typeof localStorage !== "undefined") recordRunSummary(get());
    },
    go: (step) => {
      const s = get();
      const target = goTo(step, flowStateOf(s));
      if (target !== s.step) set(() => ({ step: target }));
      return target === step;
    },
  });
  return withPersist
    ? create<LandedState & LandedActions>()(
        persist((set, get) => body(set as never, get), {
          name: "landed-run-v1",
          storage: createJSONStorage(() => localStorage),
          partialize: (s) => {
            const { highlightCell: _h, ...rest } = s;
            return Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== "function")) as Partial<LandedState>;
          },
        }),
      )
    : create<LandedState & LandedActions>()((set, get) => body(set as never, get));
};

export const useLanded = createLandedStore(typeof window !== "undefined");

/** Local-only run history for the /judge counters (never sent anywhere). */
function recordRunSummary(s: LandedState): void {
  try {
    const hist = JSON.parse(localStorage.getItem("landed-run-history") ?? "[]") as unknown[];
    hist.push({
      at: s.exportedAt,
      fixtureId: s.fixtureId,
      durationMs: s.startedAt && s.exportedAt ? Date.parse(s.exportedAt) - Date.parse(s.startedAt) : null,
      traces: s.traces.map((t) => ({ step: t.step, servedBy: t.servedBy, provider: t.provider, inputTokens: t.inputTokens, outputTokens: t.outputTokens, latencyMs: t.latencyMs, attempts: t.servedBy === "llm" || t.servedBy === "replay" ? Math.max(1, t.attempts.filter((a) => a.ok).length + t.repairs) : 0 })),
    });
    localStorage.setItem("landed-run-history", JSON.stringify(hist.slice(-50)));
  } catch {
    /* storage full or blocked — counters are optional */
  }
}

/** Locked driver → concrete paths (for "channels.*.x" this is every channel's x). */
export function driverPaths(s: Pick<LandedState, "baseInput">, driver: string): string[] {
  return s.baseInput ? expandDriver(s.baseInput, driver) : [];
}
