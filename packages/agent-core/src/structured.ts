import type { z } from "zod";
import { routeGenerate, type LlmProvider, type LlmRequest, type RouterAttempt, type RouterOptions } from "./providers.js";

/** Pull the first JSON object/array out of model text (handles ```json fences and chatter). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (fenced ? fenced[1]! : text).trim();
  try {
    return JSON.parse(body);
  } catch {
    const start = body.search(/[[{]/);
    if (start < 0) throw new Error("no JSON found in model output");
    const open = body[start];
    const close = open === "{" ? "}" : "]";
    let depth = 0, inStr = false, esc = false;
    for (let i = start; i < body.length; i++) {
      const ch = body[i]!;
      if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
      if (ch === '"') inStr = true;
      else if (ch === open) depth++;
      else if (ch === close && --depth === 0) return JSON.parse(body.slice(start, i + 1));
    }
    throw new Error("unterminated JSON in model output");
  }
}

export interface StepTrace {
  step: LlmRequest["step"];
  attempts: RouterAttempt[];
  repairs: number;
  ok: boolean;
  validationErrors: string[];
  provider?: string;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
}

export class StepFailed extends Error {
  constructor(public readonly trace: StepTrace) {
    super(`Step ${trace.step} failed after ${trace.repairs} repair(s)`);
    this.name = "StepFailed";
  }
}

/**
 * Call → extract JSON → zod-validate → (on failure) ONE repair call with the validation errors appended.
 * Throws StepFailed so the UI can fall back to the guided manual form (never a dead end).
 */
export async function structuredCall<T>(
  providers: LlmProvider[],
  req: LlmRequest,
  schema: z.ZodType<T>,
  opts: RouterOptions & { maxRepairs?: number } = {},
): Promise<{ data: T; trace: StepTrace }> {
  const trace: StepTrace = { step: req.step, attempts: [], repairs: 0, ok: false, validationErrors: [] };
  const maxRepairs = opts.maxRepairs ?? 1;
  let current = req;
  for (let i = 0; i <= maxRepairs; i++) {
    let text: string;
    try {
      const { response, attempts } = await routeGenerate(providers, current, opts);
      trace.attempts.push(...attempts);
      Object.assign(trace, { provider: response.provider, model: response.model });
      trace.inputTokens = (trace.inputTokens ?? 0) + (response.inputTokens ?? 0);
      trace.outputTokens = (trace.outputTokens ?? 0) + (response.outputTokens ?? 0);
      text = response.text;
    } catch (e) {
      trace.attempts.push(...(((e as { attempts?: RouterAttempt[] }).attempts) ?? []));
      throw new StepFailed(trace);
    }
    let errs: string[];
    try {
      const parsed = schema.safeParse(extractJson(text));
      if (parsed.success) {
        trace.ok = true;
        return { data: parsed.data, trace };
      }
      errs = parsed.error.issues.map((iss) => `${iss.path.join(".") || "(root)"}: ${iss.message}`);
    } catch (e) {
      errs = [(e as Error).message];
    }
    trace.validationErrors.push(...errs);
    if (i < maxRepairs) {
      trace.repairs++;
      current = {
        ...req,
        replayKey: req.replayKey ? `${req.replayKey}:repair${trace.repairs}` : undefined,
        user: `${req.user}\n\nYour previous output was INVALID. Fix exactly these problems and return ONLY the corrected JSON:\n- ${errs.slice(0, 12).join("\n- ")}`,
      };
    }
  }
  throw new StepFailed(trace);
}
