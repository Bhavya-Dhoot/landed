/**
 * The LANDED step state machine. Every guard lives here and is unit-tested (test/flow.test.ts).
 *
 * Invariants:
 *  1. No engine output may be rendered before the blind call is saved (or an explicit, logged skip).
 *  2. Continue from the ledger is blocked until every locked top driver is confirmed or edited with a reason.
 *  3. The decision has no default verdict; it is complete only when the founder wrote every field.
 *  4. Only UI events write the decision — API results never touch it (see applyApiResult in store.ts).
 */

export const STEPS = ["brief", "blind", "assumptions", "ledger", "reveal", "redteam", "decision", "memo"] as const;
export type Step = (typeof STEPS)[number];

export const STEP_LABELS: Record<Step, string> = {
  brief: "Brief",
  blind: "Blind call",
  assumptions: "Draft assumptions",
  ledger: "Ledger",
  reveal: "Reveal",
  redteam: "Red team",
  decision: "Your decision",
  memo: "Memo",
};

export type Verdict = "go" | "modify" | "no_go";

export interface BlindCallState {
  cm2PctByChannel: Record<string, number>;
  peakCash: number;
  firstChannel?: string;
  recordedAt: string;
}

export interface LockResolution {
  status: "confirmed" | "edited";
  reason?: string;
  at: string;
}

export interface DecisionDraft {
  channels: Record<string, { verdict: Verdict | null; rationale: string; modification: string }>;
  whatWouldChangeMyMind: string;
}

/** The subset of app state the guards need. */
export interface FlowState {
  step: Step;
  hasSpec: boolean;
  blindCall: BlindCallState | null;
  blindSkippedAt: string | null;
  hasAssumptions: boolean;
  lockedDrivers: string[];
  locks: Record<string, LockResolution>;
  channelIds: string[];
  decision: DecisionDraft;
}

export const MIN_EDIT_REASON = 5;
export const MIN_RATIONALE = 20;
export const MIN_CHANGE_MY_MIND = 10;

export function emptyDecision(channelIds: string[]): DecisionDraft {
  return {
    channels: Object.fromEntries(channelIds.map((id) => [id, { verdict: null, rationale: "", modification: "" }])),
    whatWouldChangeMyMind: "",
  };
}

export function blindResolved(s: Pick<FlowState, "blindCall" | "blindSkippedAt">): boolean {
  return Boolean(s.blindCall?.recordedAt) || Boolean(s.blindSkippedAt);
}

/** Invariant 1. Every component that renders an engine number must check this. */
export function canShowEngineOutput(s: Pick<FlowState, "blindCall" | "blindSkippedAt">): boolean {
  return blindResolved(s);
}

export function isValidEditReason(reason: string | undefined): boolean {
  return (reason ?? "").trim().length >= MIN_EDIT_REASON;
}

export function lockResolved(r: LockResolution | undefined): boolean {
  if (!r) return false;
  return r.status === "confirmed" || isValidEditReason(r.reason);
}

export function unresolvedLocks(s: Pick<FlowState, "lockedDrivers" | "locks">): string[] {
  return s.lockedDrivers.filter((d) => !lockResolved(s.locks[d]));
}

export function decisionErrors(d: DecisionDraft, channelIds: string[]): string[] {
  const errs: string[] = [];
  for (const id of channelIds) {
    const c = d.channels[id];
    if (!c || c.verdict === null) errs.push(`${id}: choose go, modify or no-go`);
    if (!c || c.rationale.trim().length < MIN_RATIONALE) errs.push(`${id}: write a rationale of at least ${MIN_RATIONALE} characters`);
  }
  if (d.whatWouldChangeMyMind.trim().length < MIN_CHANGE_MY_MIND) errs.push(`"What would change my mind?" needs at least ${MIN_CHANGE_MY_MIND} characters`);
  return errs;
}

/** Why a step cannot be entered (null = allowed). Steps must be entered in order. */
export function blockedReason(step: Step, s: FlowState): string | null {
  const i = STEPS.indexOf(step);
  if (i >= STEPS.indexOf("blind") && !s.hasSpec) return "Parse a brief first.";
  if (i >= STEPS.indexOf("assumptions") && !blindResolved(s)) return "Save your blind call first — no numbers before you commit.";
  if (i >= STEPS.indexOf("ledger") && !s.hasAssumptions) return "Draft the assumptions first.";
  if (i >= STEPS.indexOf("reveal") && unresolvedLocks(s).length > 0)
    return `Confirm or edit every locked driver (${unresolvedLocks(s).length} left).`;
  if (i >= STEPS.indexOf("memo") && decisionErrors(s.decision, s.channelIds).length > 0) return "Finish your decision first.";
  return null;
}

export function canEnter(step: Step, s: FlowState): boolean {
  return blockedReason(step, s) === null;
}

export function nextStep(step: Step): Step | null {
  return STEPS[STEPS.indexOf(step) + 1] ?? null;
}
export function prevStep(step: Step): Step | null {
  const i = STEPS.indexOf(step);
  return i > 0 ? STEPS[i - 1]! : null;
}

/** Transition: returns the new step, or the current one if the guard blocks it. */
export function goTo(target: Step, s: FlowState): Step {
  return canEnter(target, s) ? target : s.step;
}

/** Furthest step the founder may jump to from the stepper. */
export function maxReachable(s: FlowState): Step {
  let last: Step = "brief";
  for (const st of STEPS) {
    if (!canEnter(st, s)) break;
    last = st;
  }
  return last;
}
