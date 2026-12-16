import { NextResponse } from "next/server";
import { z } from "zod";
import { makeDeps } from "@/lib/server/deps";
import { runIntake } from "@/lib/server/pipeline";
import { clientIp, liveLimiter } from "@/lib/server/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 300; // seconds; one LLM step can retry and fail over
const Body = z.object({ brief: z.string().min(20).max(4000), bomCsv: z.string().max(20000).optional(), fixtureId: z.string().optional() });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Brief must be 20–4,000 characters." }, { status: 400 });
  const deps = makeDeps();
  if (deps.mode !== "demo") {
    const lim = liveLimiter.check(clientIp(req));
    if (!lim.ok) return NextResponse.json({ error: lim.reason }, { status: 429 });
  }
  return NextResponse.json(await runIntake(deps, parsed.data));
}
