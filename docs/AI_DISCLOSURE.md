# AI Disclosure Statement

## Runtime (what the product uses when a founder runs it) — FREE ONLY
| Step | Model | Provider | Plan | Role | Calls / run | Tokens / run (measured) |
|---|---|---|---|---|---|---|
| Intake parser | MEASURED (e.g. Gemini Flash) | Google AI Studio | Free tier | Brief → structured spec | 1 (+≤1 repair) | MEASURED |
| Assumption builder | same | same | Free tier | Proposes inputs with provenance | 1 (+≤1 repair) | MEASURED |
| Red team | same | same | Free tier | Grounded pre-mortem prose | 1 (+≤1 repair) | MEASURED |
| Fallbacks | OpenRouter `:free` model / Groq free / Ollama local (qwen3:14b) | — | Free | Same roles when primary fails | 0 normally | — |
| Demo mode | Recorded responses from <model> on <date> | — | — | Judges test with no key | 0 | 0 |

**Total per run:** 3 LLM calls (max 6 with repairs), ≈ MEASURED tokens. **All arithmetic is deterministic TypeScript — no model computes any number.**

## Build time (not used at runtime)
| Tool | Plan | How we used it |
|---|---|---|
| Claude Code (Anthropic) | Claude Max subscription | Scaffolding, writing tests, refactors, docs drafting. Never called by the app; CI blocks Anthropic SDK imports. |
| Claude (claude.ai, research mode) | Claude Max subscription | Hackathon research and idea selection. |
| MEASURED: any other tool | | |

## Data
Fixtures are fictional. Free-tier prompts may be used by the provider to improve models outside the EEA/UK/CH — users are warned not to paste confidential data.
