import { NextResponse } from "next/server";
import { SERVER_DATA, currentMode, makeDeps } from "@/lib/server/deps";
import type { HealthResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const deps = makeDeps();
  const body: HealthResponse = {
    mode: currentMode(),
    providers: deps.providers.map((p) => ({ name: p.name, model: p.model, available: p.available() })),
    replays: SERVER_DATA.replays.length,
    verifiedBenchmarks: SERVER_DATA.pack.entries.filter((e) => e.verified).length,
    dailyCap: Number(process.env.LANDED_DAILY_CAP ?? 300),
  };
  return NextResponse.json(body);
}
