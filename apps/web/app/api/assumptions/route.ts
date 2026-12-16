import { NextResponse } from "next/server";
import { z } from "zod";
import { IntakeSpecZ } from "@landed/agent-core";
import { makeDeps } from "@/lib/server/deps";
import { runAssumptions } from "@/lib/server/pipeline";

export const runtime = "nodejs";
export const maxDuration = 300; // seconds; one LLM step can retry and fail over
const Body = z.object({ spec: IntakeSpecZ, fixtureId: z.string().optional(), answers: z.record(z.string().max(300)).optional() });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid spec", issues: parsed.error.issues.slice(0, 5) }, { status: 400 });
  try {
    return NextResponse.json(await runAssumptions(makeDeps(), parsed.data));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 422 });
  }
}
