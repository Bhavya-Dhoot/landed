/**
 * Free-tier provider router. Runtime models MUST be free (hackathon rule):
 *   1. Gemini API free tier (Google AI Studio key)        — primary
 *   2. OpenRouter ":free" models                           — fallback
 *   3. Groq free plan (10 RPM / 100 RPD per model from 14 Dec 2026) — last remote fallback
 *   4. Ollama local (on the MacBook Pro M6, 32 GB)         — offline mode
 *   5. Replay (recorded responses)                         — judge demo mode, no key, no quota
 * Claude / Claude Max is NEVER called at runtime.
 */

export interface LlmRequest {
  step: "intake" | "assumptions" | "redteam";
  system: string;
  user: string;
  temperature?: number;
  /** replay key — sha of (step + canonical input); computed by the pipeline */
  replayKey?: string;
}
export interface LlmResponse {
  text: string;
  provider: string;
  model: string;
  latencyMs: number;
  inputTokens?: number;
  outputTokens?: number;
}
export interface LlmProvider {
  name: string;
  model: string;
  available(): boolean;
  generate(req: LlmRequest, signal: AbortSignal): Promise<LlmResponse>;
}

export class ProviderError extends Error {
  constructor(message: string, public readonly status: number | null, public readonly retryable: boolean) {
    super(message);
    this.name = "ProviderError";
  }
}

type FetchFn = typeof fetch;

async function postJson(fetchFn: FetchFn, url: string, body: unknown, headers: Record<string, string>, signal: AbortSignal) {
  const res = await fetchFn(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal });
  if (!res.ok) {
    const retryable = res.status === 429 || res.status >= 500;
    throw new ProviderError(`${url.split("?")[0]} → HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`, res.status, retryable);
  }
  return res.json() as Promise<any>;
}

export function geminiProvider(apiKey: string | undefined, model = "gemini-2.5-flash", fetchFn: FetchFn = fetch): LlmProvider {
  return {
    name: "gemini",
    model,
    available: () => !!apiKey,
    async generate(req, signal) {
      const t0 = Date.now();
      const j = await postJson(
        fetchFn,
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          systemInstruction: { parts: [{ text: req.system }] },
          contents: [{ role: "user", parts: [{ text: req.user }] }],
          generationConfig: { temperature: req.temperature ?? 0.2, responseMimeType: "application/json" },
        },
        { "x-goog-api-key": apiKey! },
        signal,
      );
      const text = j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
      return { text, provider: "gemini", model, latencyMs: Date.now() - t0, inputTokens: j?.usageMetadata?.promptTokenCount, outputTokens: j?.usageMetadata?.candidatesTokenCount };
    },
  };
}

/** OpenAI-compatible chat completions (OpenRouter, Groq). */
export function openAiCompatProvider(name: "openrouter" | "groq", apiKey: string | undefined, model: string, fetchFn: FetchFn = fetch): LlmProvider {
  const url = name === "openrouter" ? "https://openrouter.ai/api/v1/chat/completions" : "https://api.groq.com/openai/v1/chat/completions";
  return {
    name,
    model,
    available: () => !!apiKey,
    async generate(req, signal) {
      const t0 = Date.now();
      const j = await postJson(
        fetchFn,
        url,
        {
          model,
          temperature: req.temperature ?? 0.2,
          response_format: { type: "json_object" },
          messages: [{ role: "system", content: req.system }, { role: "user", content: req.user }],
        },
        { authorization: `Bearer ${apiKey}` },
        signal,
      );
      return { text: j?.choices?.[0]?.message?.content ?? "", provider: name, model, latencyMs: Date.now() - t0, inputTokens: j?.usage?.prompt_tokens, outputTokens: j?.usage?.completion_tokens };
    },
  };
}

/** Local open-weight model via Ollama (Apple Silicon Metal). */
export function ollamaProvider(baseUrl: string | undefined, model = "qwen3:14b", fetchFn: FetchFn = fetch): LlmProvider {
  return {
    name: "ollama",
    model,
    available: () => !!baseUrl,
    async generate(req, signal) {
      const t0 = Date.now();
      const j = await postJson(
        fetchFn,
        `${baseUrl}/api/chat`,
        { model, stream: false, format: "json", options: { temperature: req.temperature ?? 0.2 }, messages: [{ role: "system", content: req.system }, { role: "user", content: req.user }] },
        {},
        signal,
      );
      return { text: j?.message?.content ?? "", provider: "ollama", model, latencyMs: Date.now() - t0, inputTokens: j?.prompt_eval_count, outputTokens: j?.eval_count };
    },
  };
}

/** Demo mode — serves recorded responses keyed by replayKey. Engine still runs live. */
export function replayProvider(recordings: Record<string, string>): LlmProvider {
  return {
    name: "replay",
    model: "recorded",
    available: () => true,
    async generate(req) {
      const text = req.replayKey ? recordings[req.replayKey] : undefined;
      if (text === undefined) throw new ProviderError(`no recording for ${req.step}:${req.replayKey}`, null, false);
      return { text, provider: "replay", model: "recorded", latencyMs: 0 };
    },
  };
}

export interface RouterAttempt {
  provider: string;
  model: string;
  ok: boolean;
  status: number | null;
  error?: string;
  latencyMs: number;
}

export interface RouterOptions {
  maxAttemptsPerProvider?: number; // default 2
  timeoutMs?: number; // default 45s
  baseBackoffMs?: number; // default 800
  sleep?: (ms: number) => Promise<void>;
}

/** Try providers in order; retry retryable errors with exponential backoff + jitter, then fail over. */
export async function routeGenerate(
  providers: LlmProvider[],
  req: LlmRequest,
  opts: RouterOptions = {},
): Promise<{ response: LlmResponse; attempts: RouterAttempt[] }> {
  const maxAttempts = opts.maxAttemptsPerProvider ?? 2;
  const timeoutMs = opts.timeoutMs ?? 45_000;
  const base = opts.baseBackoffMs ?? 800;
  const sleep = opts.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const attempts: RouterAttempt[] = [];
  for (const p of providers.filter((x) => x.available())) {
    for (let a = 0; a < maxAttempts; a++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      const t0 = Date.now();
      try {
        const response = await p.generate(req, ctrl.signal);
        if (!response.text.trim()) throw new ProviderError("empty response", null, true);
        attempts.push({ provider: p.name, model: p.model, ok: true, status: 200, latencyMs: Date.now() - t0 });
        return { response, attempts };
      } catch (e) {
        const pe = e instanceof ProviderError ? e : new ProviderError(String((e as Error)?.message ?? e), null, true);
        attempts.push({ provider: p.name, model: p.model, ok: false, status: pe.status, error: pe.message, latencyMs: Date.now() - t0 });
        if (!pe.retryable) break;
        if (a < maxAttempts - 1) await sleep(base * 2 ** a + Math.floor(Math.random() * 250));
      } finally {
        clearTimeout(timer);
      }
    }
  }
  throw Object.assign(new Error("All providers failed"), { attempts });
}

/** Build the default chain from env. Order matters. */
export function providersFromEnv(env: Record<string, string | undefined>, recordings?: Record<string, string>): LlmProvider[] {
  if (env.LANDED_MODE === "demo") return [replayProvider(recordings ?? {})];
  const chain: LlmProvider[] = [
    geminiProvider(env.GEMINI_API_KEY, env.GEMINI_MODEL ?? "gemini-2.5-flash"),
    openAiCompatProvider("openrouter", env.OPENROUTER_API_KEY, env.OPENROUTER_MODEL ?? "openai/gpt-oss-20b:free"),
    openAiCompatProvider("groq", env.GROQ_API_KEY, env.GROQ_MODEL ?? "openai/gpt-oss-20b"),
    ollamaProvider(env.OLLAMA_BASE_URL, env.OLLAMA_MODEL ?? "qwen3:14b"),
  ];
  if (recordings) chain.push(replayProvider(recordings)); // last-resort safety net
  return env.LANDED_MODE === "local" ? chain.filter((p) => p.name === "ollama" || p.name === "replay") : chain;
}
