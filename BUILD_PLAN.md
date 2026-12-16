# BUILD_PLAN — from this zip to submission in about 40 hours

Machine: MacBook Pro M6, 32 GB. Run **4 Claude Code sessions in parallel**, each in its own git worktree. A human (BD) reviews, merges and runs user tests.

> ⏰ Hard stop: **submit by Fri 18 Dec 15:00 CET (19:30 IST)**. The official deadline is 17:00 CET.
> 👥 Before anything else, confirm 2–4 **enrolled students** as teammates and get them registered on Devpost today.

## H0 — setup (30 min, BD)
```bash
unzip landed-build-kit.zip && cd landed
./setup-mac.sh                       # brew, node 22, pnpm, ollama + model, playwright, gh
cp .env.example .env.local           # add GEMINI_API_KEY (free, aistudio.google.com), OPENROUTER_API_KEY, GROQ_API_KEY
pnpm i && pnpm check                 # 27 tests should pass
git init && git add -A && git commit -m "LANDED build kit"
gh repo create landed --public --source . --push
for b in web api docs qa; do git worktree add ../landed-$b -b feat/$b; done
```
Then open 4 terminals, one per worktree, and run `claude` in each. Paste the session prompt below.

---

## Session A — `feat/web`: the app shell, flow and visuals
```
Read CLAUDE.md and PRD.md (§4, §5, §8, §9). Create apps/web as a Next.js 15 App Router + TS + Tailwind + shadcn/ui
workspace package "@landed/web" that consumes @landed/engine and @landed/agent-core (transpilePackages).
Build the 8-step wizard exactly per PRD §5 and §8 with a Zustand store + step state machine in apps/web/lib/flow.ts
(guards: no engine output before blindCall.recordedAt; Continue disabled until all topDrivers confirmed; decision has no
default and rationale ≥ 20 chars). Unit-test flow.ts with vitest.
Charts with Recharts: channel waterfall, cumulative cash curve (peak + break-even markers), tornado (CM2 / peak cash tabs),
calibration dumbbell. Provenance chips. Tooltips show cell ID + plain-English formula. What-if sliders for top 5 drivers
re-run runModel client-side. Memo export (Markdown + print CSS for PDF), CSV export of cells+inputs, audit-log JSON,
run timer. "Load sample brand" for the 3 fixtures in data/fixtures. Until Session B's routes exist, call a mock
client in apps/web/lib/api.ts that reads data/replays/* if present or returns fixture-derived assumptions.
Make it look finance-grade and calm. Must work at 1280×720. Run pnpm check + next build before committing.
```

## Session B — `feat/api`: LLM routes, demo mode, replays
```
Read CLAUDE.md and PRD.md (§5, §7, §9.3). Implement Next.js route handlers in apps/web/app/api/{intake,assumptions,
redteam,health}/route.ts using @landed/agent-core: providersFromEnv(process.env, recordings), structuredCall with
IntakeSpecZ / AssumptionSetZ / RedTeamZ, prompts loaded from /prompts with {{var}} templating, verifyCitations with the
benchmark pack (only verified entries passed to the prompt), topDrivers from the engine, groundClaims on red-team output
(re-run runModel server-side; never trust client cells). Fallbacks per PRD (StepFailed → {fallback:"form"}; default
assumption template per region in apps/web/lib/defaults.ts, all agent_estimate conf 0.3).
Replay keys = sha256(step + canonical JSON of input). Write scripts/record-replays.ts that runs the real chain
(Gemini free) on the 3 fixtures and writes data/replays/<key>.json {text, provider, model, recordedAt, tokens}; also
writes one INJECTED bad assumptions response (fake citation) and one INJECTED ungrounded red-team claim per fixture,
flagged injected:true, so validators visibly fire in demo mode. LANDED_MODE=demo|live|local. In-memory per-IP limiter
(5 live runs/day) + LANDED_DAILY_CAP. Strip emails/phones from briefs. Add vitest tests for templating, replay key
stability and the routes (mock providers). Develop prompts against Ollama (qwen3:14b) to save Gemini quota.
Write scripts/eval-prompts.ts (N=5 per fixture per provider → schema-valid %, repairs %, rejections, drops → docs/EVALS.md).
```

## Session C — `feat/docs`: benchmark sourcing and all submission docs
```
Read CLAUDE.md, PRD.md (§1.3, §11, §12, §13, §18) and every file in /docs. For each entry in
data/benchmarks/benchmark-pack.json with empty sourceUrl: find the real page (web search the sourceTitle + quote),
run node scripts/snapshot-source.mjs <id> <url>, and if the quote is not literally present, fix the quote to the exact
sentence fragment on the page (keep the meaning; if the number differs, update min/max and add a caveat) — never mark
verified by hand. Add 4–8 more verified entries useful as engine inputs (FR VAT, UAE VAT, Amazon.in / Noon referral fee
pages, payment-gateway fees) from official pages. Then fill docs/ templates (leave MEASURED placeholders for numbers
we haven't measured yet — never invent). Render docs/architecture.mmd to docs/architecture.png with
npx @mermaid-js/mermaid-cli. Write README.md (judge-first: 30-second pitch, live link, how to run, reliability report,
AI disclosure summary, links to docs).
```

## Session D — `feat/qa`: e2e, chaos, CI, /judge page
```
Read CLAUDE.md and PRD.md (§5.10, §9.6, §10). Add Playwright (apps/web/e2e) running against `LANDED_MODE=demo pnpm dev`:
for each fixture, full flow to memo export; assert no engine number (e.g. text matching the fixture's computed
ch.*.cm2Pct) is visible before the blind call is saved; locked rows block Continue; decision has no default; downloads
exist. Chaos tests with mocked providers: 429 → failover toast; invalid JSON → repair; all down → guided form.
Build the /judge page per PRD §5.10 (in-browser golden test runner comparing runModel(fixture) to
packages/engine/test/golden/*.json; "try to break it" buttons; disclosure table). Add .github/workflows/ci.yml from
the template in .github/ (already present) and make it green. Add the no-Claude-at-runtime grep guard.
```

---

## Merge order and milestones
1. Merge **A** first (shell plus mock client), then **B** (real routes), then **D** (e2e against both), then **C** (docs).
2. **Thu 02:00 IST (M1):** demo mode runs the Nourish fixture end to end locally.
3. **Thu 14:00 IST (M2):** live mode works; replays recorded; deployed to Vercel (`vercel --prod`, env vars set, `LANDED_MODE=demo` default with a "Live AI" toggle).
4. **Thu 15:00–21:00 IST:** **user tests** (BD runs 3–5 founders per docs/USER_TEST_PROTOCOL.md, on Zoom with screen share and timers).
5. **Thu 22:00 IST (M3):** e2e green; `/judge` live.
6. **Fri 10:00 IST:** fill the Time-Saved Report and AI Disclosure with **measured** numbers. Record the video (docs/VIDEO_SCRIPT.md).
7. **Fri 14:00 IST (M4):** video on YouTube (unlisted is fine, if allowed; otherwise public); Devpost page filled from docs/DEVPOST_SUBMISSION.md.
8. **Fri 19:30 IST:** SUBMIT. Then do a re-test in incognito from a phone.

## Pre-submit checklist
- [ ] `pnpm check && pnpm e2e` green; CI green
- [ ] `grep -RniE "health factory|thf" data apps/web/public` → nothing confidential
- [ ] Incognito: public URL → all 3 fixtures → memo
- [ ] Video ≤ 3:00 shows CP1, CP2, CP3
- [ ] AI Disclosure includes Claude Code (Max) as build-time only, plus measured calls/tokens
- [ ] All teammates registered; deadline buffer ≥ 2 h
