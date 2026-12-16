/**
 * In-memory limiter for LIVE runs (PRD FR-9.2): per-IP runs/day + a global daily cap.
 * A "run" is counted at intake. Demo mode is never limited (no quota is spent).
 * Memory resets on cold start, which is acceptable for a free hobby deployment.
 */
export interface Limiter {
  check(ip: string, now?: number): { ok: true } | { ok: false; reason: string };
}

export function createLimiter(perIp: number, globalCap: number): Limiter {
  let day = "";
  let total = 0;
  const byIp = new Map<string, number>();
  return {
    check(ip, now = Date.now()) {
      const d = new Date(now).toISOString().slice(0, 10);
      if (d !== day) { day = d; total = 0; byIp.clear(); }
      if (total >= globalCap) return { ok: false, reason: `The free live-AI budget for today (${globalCap} runs) is used up. Demo mode still works.` };
      const n = byIp.get(ip) ?? 0;
      if (n >= perIp) return { ok: false, reason: `You've used your ${perIp} live runs for today. Demo mode still works.` };
      byIp.set(ip, n + 1);
      total++;
      return { ok: true };
    },
  };
}

export const liveLimiter = createLimiter(5, Number(process.env.LANDED_DAILY_CAP ?? 300));

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}
