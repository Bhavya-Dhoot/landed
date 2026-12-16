/**
 * "Try to break it" (PRD §5.10). Runs the REAL validators / router on deliberately bad input.
 * The 429 case uses mock providers (no network, no quota) and says so.
 */
import { NextResponse } from "next/server";
import { ProviderError, groundClaims, routeGenerate, verifyCitations, type LlmProvider } from "@landed/agent-core";
import { runModel } from "@landed/engine";
import { FIXTURES, SERVER_DATA } from "@/lib/server/deps";
import { FAKE_SOURCE_ID, ungroundedClaim } from "@/lib/inject";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { kind } = (await req.json().catch(() => ({}))) as { kind?: string };
  const fx = FIXTURES[0]!;
  if (kind === "citation") {
    const line = { path: "channels.blinkit.retailerMarginPct", value: 0.25, provenance: "benchmark_cited" as const, sourceId: FAKE_SOURCE_ID, confidence: 0.9, rationale: "Cites a 2026 industry survey." };
    const { verdicts, lines } = verifyCitations([line], SERVER_DATA.pack.entries, (f) => SERVER_DATA.snapshots[f] ?? null);
    return NextResponse.json({ input: line, verdict: verdicts[0], after: lines[0] });
  }
  if (kind === "claim") {
    const claim = ungroundedClaim();
    const r = groundClaims([claim], runModel(fx.model).cells);
    return NextResponse.json({ input: claim, ...r });
  }
  if (kind === "failover") {
    let n = 0;
    const gemini: LlmProvider = { name: "gemini", model: "mock", available: () => true, generate: async () => { n++; throw new ProviderError("HTTP 429: quota exceeded (simulated)", 429, true); } };
    const openrouter: LlmProvider = { name: "openrouter", model: "mock", available: () => true, generate: async () => ({ text: '{"ok":true}', provider: "openrouter", model: "mock", latencyMs: 3 }) };
    const { response, attempts } = await routeGenerate([gemini, openrouter], { step: "intake", system: "s", user: "u" }, { sleep: async () => {}, baseBackoffMs: 1 });
    return NextResponse.json({ note: "Simulated with mock providers: no network call, no quota used.", servedBy: response.provider, geminiCalls: n, attempts });
  }
  return NextResponse.json({ error: "kind must be citation | claim | failover" }, { status: 400 });
}
