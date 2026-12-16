# ONE_SHOT_PROMPT — paste into a single Claude Code session (if you don't run 4 in parallel)

```
You are building LANDED, a hackathon entry, from this repository. Read CLAUDE.md, then PRD.md in full, then BUILD_PLAN.md.
packages/engine and packages/agent-core are DONE and tested — build on them; do not rewrite them.

Execute BUILD_PLAN sessions A → B → D → C in order inside this one session, committing after each with `pnpm check` green.
Use a TodoWrite list mirroring PRD §17 acceptance criteria and keep it updated.

Constraints you must never break (CLAUDE.md "Non-negotiables"): no Anthropic/Claude at runtime; no LLM arithmetic;
blind call before any engine output; the agent never writes the founder's decision; fictional data only;
every LLM step via structuredCall + zod; citations via verifyCitations; red team via groundClaims.

Work order:
1. apps/web scaffold + flow state machine + tests → fixtures load in demo mode → reveal charts.
2. API routes + providersFromEnv + prompts templating + replay provider + defaults fallback; use Ollama locally
   (OLLAMA_BASE_URL=http://localhost:11434, OLLAMA_MODEL=qwen3:14b) while developing.
3. scripts/record-replays.ts (needs GEMINI_API_KEY) — if no key is set, record from Ollama and label provider honestly.
4. Playwright e2e + chaos tests + /judge page + CI workflow + no-Claude guard.
5. Benchmark sourcing via scripts/snapshot-source.mjs (never hand-mark verified), docs filled (MEASURED placeholders
   stay until BD supplies real numbers), architecture.png, README.

Stop and ask me only if: a teammate/eligibility decision is needed, a paid service would be required, or a test of
engine maths must change. Otherwise keep going until PRD §17 is satisfied except items that need human measurement.
```
