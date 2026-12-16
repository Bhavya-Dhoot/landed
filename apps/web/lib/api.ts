import type { ModelInput } from "@landed/engine";
import type { IntakeSpec } from "@landed/agent-core";
import type { AssumptionsResponse, HealthResponse, IntakeResponse, RedTeamResponse } from "./types";

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(j.error ?? `Request failed (${res.status})`);
  return j;
}

export const api = {
  intake: (brief: string, bomCsv: string, fixtureId: string | null) =>
    post<IntakeResponse>("/api/intake", { brief, bomCsv: bomCsv || undefined, fixtureId: fixtureId ?? undefined }),
  assumptions: (spec: IntakeSpec, fixtureId: string | null, answers: Record<string, string>) =>
    post<AssumptionsResponse>("/api/assumptions", { spec, fixtureId: fixtureId ?? undefined, answers }),
  redteam: (input: ModelInput, fixtureId: string | null, edited: boolean) =>
    post<RedTeamResponse>("/api/redteam", { input, fixtureId: fixtureId ?? undefined, edited }),
  health: async (): Promise<HealthResponse> => (await fetch("/api/health")).json() as Promise<HealthResponse>,
};
