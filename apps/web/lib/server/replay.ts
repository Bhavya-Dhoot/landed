import { createHash } from "node:crypto";
import { canonicalJson } from "./template";

export type LlmStep = "intake" | "assumptions" | "redteam";

/**
 * Replay key = sha256(step + canonical JSON of the step input).
 * For the sample brands the input is the fixture id, so a recording still serves the run after the
 * founder edits the ledger (red-team numbers that no longer match the edited model are then dropped
 * by the grounding validator — honest by construction).
 */
export function replayKey(step: LlmStep, payload: unknown): string {
  return createHash("sha256").update(`${step}\n${canonicalJson(payload)}`).digest("hex").slice(0, 32);
}

export function stepPayload(fixtureId: string | undefined | null, input: unknown): unknown {
  return fixtureId ? { fixtureId } : input;
}

export interface ReplayFile {
  file?: string;
  key: string;
  step: LlmStep;
  fixtureId?: string;
  text: string;
  provider: string;
  model: string;
  recordedAt: string;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs?: number;
  injected?: { kind: "fake_citation" | "ungrounded_claim"; target: string; note: string }[];
}

export function recordingsMap(replays: ReplayFile[]): Record<string, string> {
  return Object.fromEntries(replays.map((r) => [r.key, r.text]));
}
