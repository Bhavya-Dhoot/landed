# LANDED

**An agent that shows consumer-brand founders where their cash lands before they sign the first production run. The founder makes the decision.**

Entry for the *AI Agents for Founders Challenge, HETIC 2026*.

## What's in this kit
| Path | Status |
|---|---|
| `PRD.md` | Full product requirements (start here) |
| `CLAUDE.md`, `BUILD_PLAN.md`, `ONE_SHOT_PROMPT.md` | How Claude Code builds the rest, in parallel or in one shot |
| `packages/engine` | ✅ Deterministic unit-economics and cash engine, sensitivity and calibration, with 18 tests including golden fixtures |
| `packages/agent-core` | ✅ Free-tier provider router, structured-output repair loop, citation verifier and red-team grounding validator, with 9 tests |
| `data/fixtures` | ✅ 3 fictional brands (India protein bar, French kombucha, UAE serum) with blind calls |
| `data/benchmarks` | ✅ Benchmark pack skeleton plus snapshot and verify scripts (sources still to be located and verified) |
| `prompts/` | ✅ Intake, assumptions and red-team prompts |
| `docs/` | ✅ Submission doc templates (AI Disclosure, Time-Saved, Human Judgment, Responsible AI, video, Devpost, architecture) |
| `apps/web` | ⬜ Built by Claude Code per BUILD_PLAN.md |

## Quick start (macOS, Apple Silicon)
```bash
./setup-mac.sh          # node 22, pnpm, ollama + qwen3:14b, deps, runs pnpm check
cp .env.example .env.local
pnpm check              # typecheck + 27 tests + benchmark integrity
```

## Design principle
The agent handles the arithmetic (in deterministic code) and the sourcing (verified). The founder makes every call.
