import { NextResponse } from "next/server";
import { z } from "zod";
import { EngineInputError, type ModelInput } from "@landed/engine";
import { makeDeps } from "@/lib/server/deps";
import { runRedteam } from "@/lib/server/pipeline";

export const runtime = "nodejs";
export const maxDuration = 300; // seconds; one LLM step can retry and fail over
// The engine validates the input itself (validateInput); here we only bound the payload shape.
const Body = z.object({ input: z.object({ schemaVersion: z.literal("1.0"), channels: z.array(z.unknown()).min(1).max(6) }).passthrough(), fixtureId: z.string().optional(), edited: z.boolean().optional() });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid model input" }, { status: 400 });
  try {
    return NextResponse.json(await runRedteam(makeDeps(), { input: parsed.data.input as unknown as ModelInput, fixtureId: parsed.data.fixtureId, edited: parsed.data.edited }));
  } catch (e) {
    if (e instanceof EngineInputError) return NextResponse.json({ error: "Engine rejected the input", issues: e.issues }, { status: 422 });
    throw e;
  }
}
