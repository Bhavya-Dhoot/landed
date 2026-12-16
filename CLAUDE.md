# CLAUDE.md — rules for Claude Code building LANDED

Read `PRD.md` first. It is the source of truth. `BUILD_PLAN.md` has the session-by-session plan.

## Non-negotiables (breaking any of these can disqualify the entry)
1. **No Claude/Anthropic at runtime.** Never import an Anthropic SDK or call api.anthropic.com from `apps/` or `packages/`. Runtime LLMs are free tiers only: Gemini → OpenRouter `:free` → Groq → Ollama → replay. CI greps for this.
2. **No LLM arithmetic.** Every number shown to a user comes from `@landed/engine`. LLMs only produce structured *inputs* (spec, assumptions) and *grounded prose* (red team).
3. **Do not modify engine maths** without updating the tests and running `pnpm golden` deliberately. Explain the change in the commit message.
4. **The blind call must be saved before any engine output is rendered.** It is enforced in the state machine and asserted in e2e.
5. **The agent never writes the founder's decision.** `Decision` is set only from UI events.
6. **Fictional data only.** Never put real The Health Factory (THF) numbers, names of real suppliers' prices, or personal data in the repo.
7. Every LLM step goes through `structuredCall()` with its zod schema. Citations go through `verifyCitations()`; red-team output through `groundClaims()`.
8. Keys are read server-side from env. Never ship keys to the client (except a user's own BYO key in sessionStorage).

## Commands
```bash
pnpm i                 # install
pnpm test              # engine + agent-core unit/golden tests (must stay green)
pnpm typecheck
pnpm verify:sources    # benchmark pack integrity gate
pnpm dev               # Next.js app (apps/web) once created
pnpm e2e               # Playwright, demo mode
pnpm check             # typecheck + test + verify:sources
```

## Conventions
- TypeScript strict, ESM, `noUncheckedIndexedAccess`. No `any` in app code except at JSON boundaries.
- Import the engine as `@landed/engine` and the agent layer as `@landed/agent-core` (workspace packages; `transpilePackages` in next.config).
- UI: Tailwind + shadcn/ui, Recharts, tabular numerals for money. Currency formatting is via `Intl.NumberFormat` with the product currency. INR uses lakh grouping (`en-IN`).
- State: a single Zustand store with a `step` state machine. Guards live in one file (`apps/web/lib/flow.ts`) and are unit-tested.
- Every API route returns `{ ...data, trace }`. Traces are typed (`StepTrace` from agent-core).
- Small commits with clear messages. Run `pnpm check` before every commit.

## Definition of done
See PRD §17. If you are unsure, prefer the reliability and human-judgment choice over visual polish.
