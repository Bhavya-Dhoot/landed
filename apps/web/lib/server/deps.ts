import "server-only";
import { providersFromEnv, type BenchmarkEntry } from "@landed/agent-core";
import serverData from "../generated/server-data.json";
import fixturesJson from "../generated/fixtures.json";
import promptsJson from "../generated/prompts.json";
import type { Fixture } from "../model";
import type { LandedMode } from "../types";
import type { PipelineDeps } from "./pipeline";
import { recordingsMap, type ReplayFile } from "./replay";

export const SERVER_DATA = serverData as unknown as { pack: { packVersion: string; entries: BenchmarkEntry[] }; snapshots: Record<string, string>; replays: ReplayFile[] };
export const FIXTURES = fixturesJson as unknown as Fixture[];
export const PROMPTS = promptsJson as Record<string, string>;

export function currentMode(): LandedMode {
  const m = process.env.LANDED_MODE;
  return m === "live" || m === "local" ? m : "demo";
}

export function makeDeps(): PipelineDeps {
  const mode = currentMode();
  const recordings = recordingsMap(SERVER_DATA.replays);
  return {
    mode,
    providers: providersFromEnv({ ...process.env, LANDED_MODE: mode }, recordings),
    replays: SERVER_DATA.replays,
    fixtures: FIXTURES,
    pack: SERVER_DATA.pack.entries,
    snapshots: SERVER_DATA.snapshots,
    prompts: PROMPTS,
    // Thinking models (Gemini 3.x Flash) can need well over 45 s for the long assumptions step.
    routerOpts: { timeoutMs: Number(process.env.LANDED_LLM_TIMEOUT_MS ?? 100_000) },
    includePrompts: process.env.NODE_ENV === "development",
  };
}
