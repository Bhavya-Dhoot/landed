import { z } from "zod";

/** Every LLM step output is validated against one of these. Invalid → one repair retry → fallback. */

export const ProvenanceZ = z.enum(["founder_input", "benchmark_cited", "agent_estimate"]);

export const ChannelKindZ = z.enum(["d2c", "marketplace", "quick_commerce", "modern_trade", "general_trade", "export"]);

/** Step 1 — intake parser: free-text brief → structured spec (NO cost numbers invented here). */
export const IntakeSpecZ = z.object({
  productName: z.string().min(1).max(80),
  category: z.enum(["food", "beverage", "personal_care", "home_care", "supplement", "other"]),
  packLabel: z.string().min(1).max(60),
  currency: z.enum(["INR", "EUR", "AED", "USD"]),
  region: z.enum(["IN", "FR", "EU", "AE", "OTHER"]),
  /** only numbers the founder literally stated; null when not stated */
  statedConsumerPrice: z.number().positive().nullable(),
  statedMoqUnits: z.number().positive().nullable(),
  statedShelfLifeDays: z.number().positive().nullable(),
  channels: z
    .array(z.object({ id: z.string().regex(/^[a-z0-9_-]+$/), name: z.string().min(1), kind: ChannelKindZ }))
    .min(1)
    .max(6),
  /** facts the parser could NOT find and the founder must supply */
  missing: z.array(z.string()).max(20),
});
export type IntakeSpec = z.infer<typeof IntakeSpecZ>;

/** Step 2 — assumption builder: one line per engine input path. */
export const AssumptionLineZ = z.object({
  path: z.string().regex(/^(product|cogs|supply)\.[a-zA-Z]+$|^channels\.[a-z0-9_-]+\.[a-zA-Z]+$/),
  value: z.number().finite(),
  provenance: ProvenanceZ,
  sourceId: z.string().optional(),
  confidence: z.number().min(0).max(1),
  rationale: z.string().min(3).max(400),
});
export const AssumptionSetZ = z.object({ lines: z.array(AssumptionLineZ).min(5).max(120) });
export type AssumptionLine = z.infer<typeof AssumptionLineZ>;

/** Step 6 — red team: every claim must point at engine cells. */
export const RedTeamClaimZ = z.object({
  title: z.string().min(3).max(90),
  narrative: z.string().min(20).max(600),
  cellRefs: z.array(z.string()).min(1).max(6),
  severity: z.enum(["high", "medium", "low"]),
  question: z.string().min(5).max(200), // "What would change your mind?" style prompt for the founder
});
export const RedTeamZ = z.object({ claims: z.array(RedTeamClaimZ).min(1).max(5) });
export type RedTeamClaim = z.infer<typeof RedTeamClaimZ>;

/** Checkpoint 3 — the founder's decision. The agent never fills this. */
export const DecisionZ = z.object({
  channels: z.array(
    z.object({
      channelId: z.string(),
      verdict: z.enum(["go", "modify", "no_go"]),
      rationale: z.string().min(20, "Write at least one real sentence — this is your decision, not the agent's."),
    }),
  ),
  whatWouldChangeMyMind: z.string().min(10),
  decidedAt: z.string(),
});
export type Decision = z.infer<typeof DecisionZ>;
