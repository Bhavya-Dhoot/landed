/** Shared setup for record-replays.ts and eval-prompts.ts: loads repo data + .env.local, builds a provider chain. */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { geminiProvider, ollamaProvider, openAiCompatProvider, type BenchmarkEntry, type LlmProvider } from "@landed/agent-core";
import type { Fixture } from "../../apps/web/lib/model";
import type { PipelineDeps } from "../../apps/web/lib/server/pipeline";

export const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const read = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));

export function loadEnv(): void {
  const f = join(ROOT, ".env.local");
  if (!existsSync(f)) return;
  for (const line of readFileSync(f, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*([^#]*?)\s*(#.*)?$/);
    if (m?.[1] && m[2] && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}

export const FIXTURE_IDS = ["nourish-bar-in", "kombu-fr", "glow-uae"];
export function fixtures(): Fixture[] {
  const briefs = read("data/fixtures/briefs.json");
  return FIXTURE_IDS.map((id) => ({ id, ...read(`data/fixtures/${id}.json`), ...briefs[id] }));
}

export function baseDeps(providers: LlmProvider[]): PipelineDeps {
  const pack = read("data/benchmarks/benchmark-pack.json") as { entries: BenchmarkEntry[] };
  const snapshots: Record<string, string> = {};
  for (const e of pack.entries) {
    const f = join(ROOT, "data/benchmarks/sources", e.snapshotFile);
    if (existsSync(f)) snapshots[e.snapshotFile] = readFileSync(f, "utf8");
  }
  const prompts: Record<string, string> = {};
  for (const f of readdirSync(join(ROOT, "prompts"))) if (f.endsWith(".md")) prompts[f.replace(/\.md$/, "")] = readFileSync(join(ROOT, "prompts", f), "utf8");
  return { mode: "live", providers, replays: [], fixtures: fixtures(), pack: pack.entries, snapshots, prompts };
}

/** Each free provider on its own (so evals and recordings name exactly one model). */
export function singleProviders(env = process.env): LlmProvider[] {
  return [
    geminiProvider(env.GEMINI_API_KEY, env.GEMINI_MODEL ?? "gemini-3.6-flash"),
    openAiCompatProvider("openrouter", env.OPENROUTER_API_KEY, env.OPENROUTER_MODEL ?? "openai/gpt-oss-20b:free"),
    openAiCompatProvider("groq", env.GROQ_API_KEY, env.GROQ_MODEL ?? "openai/gpt-oss-20b"),
    ollamaProvider(env.OLLAMA_BASE_URL, env.OLLAMA_MODEL ?? "qwen3:14b"),
  ];
}

export async function ollamaHasModel(env = process.env): Promise<boolean> {
  try {
    const r = await fetch(`${env.OLLAMA_BASE_URL ?? "http://localhost:11434"}/api/tags`);
    const j = (await r.json()) as { models?: { name: string }[] };
    return !!j.models?.some((m) => m.name === (env.OLLAMA_MODEL ?? "qwen3:14b"));
  } catch {
    return false;
  }
}

/** Wrap a provider to capture the raw text it returned for each replay key. */
export function capturing(p: LlmProvider, sink: Map<string, { text: string; inputTokens?: number; outputTokens?: number; latencyMs: number }>): LlmProvider {
  return {
    ...p,
    async generate(req, signal) {
      const res = await p.generate(req, signal);
      if (req.replayKey) sink.set(req.replayKey, { text: res.text, inputTokens: res.inputTokens, outputTokens: res.outputTokens, latencyMs: res.latencyMs });
      return res;
    },
  };
}
