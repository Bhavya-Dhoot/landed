/** API contract shared by route handlers (server) and the client. Type-only imports keep node code out of the bundle. */
import type { ModelInput } from "@landed/engine";
import type { AssumptionLine, IntakeSpec, RedTeamClaim, StepTrace } from "@landed/agent-core";
import type { LineMeta } from "./model";

export type LandedMode = "demo" | "live" | "local";

export interface InjectedCase {
  kind: "fake_citation" | "ungrounded_claim";
  target: string; // path or claim title
  note: string;
}

/** StepTrace from agent-core plus what the app adds. */
export interface AppTrace extends StepTrace {
  mode: LandedMode;
  servedBy: "llm" | "replay" | "fixture" | "defaults" | "rules";
  startedAt: string;
  latencyMs: number;
  notes: string[];
  injected?: InjectedCase[];
  prompt?: { system: string; user: string }; // dev only
}

export interface IntakeResponse {
  spec?: IntakeSpec;
  fallback?: "form";
  trace: AppTrace;
}

export interface CitationVerdictLite {
  path: string;
  accepted: boolean;
  reason: string;
  sourceId?: string;
  sourceUrl?: string;
  injected?: boolean;
}

export interface AssumptionsResponse {
  input: ModelInput;
  meta: Record<string, LineMeta>;
  lines: AssumptionLine[];
  citationVerdicts: CitationVerdictLite[];
  topDrivers: string[];
  filled: string[];
  conflicts: string[];
  trace: AppTrace;
}

export interface DroppedClaim {
  claim: RedTeamClaim;
  reason: string;
  injected?: boolean;
}

export interface RedTeamResponse {
  kept: RedTeamClaim[];
  dropped: DroppedClaim[];
  lint: string[];
  trace: AppTrace;
}

export interface HealthResponse {
  mode: LandedMode;
  providers: { name: string; model: string; available: boolean }[];
  liveChain: { name: string; model: string; available: boolean }[];
  replays: number;
  verifiedBenchmarks: number;
  dailyCap: number;
}
