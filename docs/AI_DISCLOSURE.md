# AI Disclosure Statement

## Runtime (what the product uses when a founder runs it): free only
| Step | Model | Provider | Plan | Role | Calls / run | Tokens / run (measured) |
|---|---|---|---|---|---|---|
| Intake parser | Gemini 3.6 Flash (`GEMINI_MODEL=gemini-3.6-flash`) | Google AI Studio | Free tier | Brief → structured spec (numbers only if literally stated) | 1 (+≤1 repair) | ≈ 800 (528–844) |
| Assumption builder | same | same | Free tier | Proposes every engine input with provenance + confidence | 1 (+≤1 repair) | ≈ 4,300 (3,561–5,550) |
| Red team | same | same | Free tier | Grounded pre-mortem prose (no numbers of its own) | 1 (+≤1 repair) | ≈ 1,920 (1,637–2,262) |
| Fallbacks | OpenRouter `openai/gpt-oss-20b:free` → Groq free `openai/gpt-oss-20b` → Ollama local `qwen3:14b` | OpenRouter / Groq / local | Free / local | Same roles when the primary fails (429/5xx retried twice, then failover) | 0 normally | — |
| Demo mode | Recorded responses from **Gemini 3.6 Flash (free tier) on 16 Dec 2026** (`data/replays/`); the engine and both validators run live on them | — | — | Judges test with no key | 0 | 0 |

**Total per run (measured on the 3 recorded runs):** 3 LLM calls, 0 repairs, **≈ 6,950 tokens** (5,861–8,656, excluding hidden thinking tokens), 1.8–4.0 min of model time. Details: `docs/EVALS.md`.
**All arithmetic is deterministic TypeScript (`packages/engine`) — no model computes any number shown to a user.**

### Validators that sit between the models and the founder
- **Citation verifier** — a "cited" input is accepted only if the source exists in `data/benchmarks/benchmark-pack.json`, was verified by `scripts/snapshot-source.mjs`, applies to that input, its stored snapshot still hashes to the recorded SHA-256, the quote is literally in the snapshot, and the value is in range. Otherwise it is downgraded to an estimate and shown as rejected.
- **Grounding validator** — every red-team claim must reference engine cells and every number in it must match a referenced cell; otherwise the claim is deleted and the deletion is logged.
- **Injected test cases** — each sample brand's demo run contains one deliberately fake citation and one deliberately ungrounded claim, labelled "⚑ injected test case", so judges can watch both validators fire.

## Build time (not used at runtime)
| Tool | Plan | How we used it |
|---|---|---|
| Claude Code (Anthropic) | Claude Max subscription | Scaffolding the web app, writing tests, prompts and docs drafts, refactors. Never called by the app; CI greps `apps/` and `packages/` for Anthropic/Claude identifiers and fails if any appear. |
| Claude (claude.ai, research mode) | Claude Max subscription | Hackathon research and idea selection. |
| Testers' own AI agents (their choice of tool) | Theirs | Testing only, outside the app: ran the test kit end to end (spreadsheet task + live LANDED run). See [AGENT_TEST_RUNS.md](AGENT_TEST_RUNS.md). |

## Data
Fixtures are fictional. Free-tier prompts may be used by providers to improve their models outside the EEA/UK/CH — the brief screen warns users not to paste confidential numbers, and emails/phone numbers are stripped before any call.
