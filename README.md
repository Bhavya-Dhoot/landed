# LANDED

**Before you sign the co-packer's MOQ, see where your cash lands. Then you decide.**

An agent for physical-product founders (food, beverage, personal care). It turns a product brief into a checked, channel-by-channel unit-economics and first-purchase-order cash plan. Deterministic code does all the arithmetic, every cited number is checked against a stored source, and **the founder makes every call**.

Entry for the *AI Agents for Founders Challenge, HETIC 2026*.

| | |
|---|---|
| **Repo** | https://github.com/Bhavya-Dhoot/landed |
| **Try it (no key, demo mode)** | https://landed-omega-six.vercel.app · judge control room: https://landed-omega-six.vercel.app/judge |
| **Video (≤ 3 min)** | [Full demo run, 2:56](https://youtu.be/GfDH-n5J9Hg) · 30-second teaser: [brag-output/brag.mp4](brag-output/brag.mp4) |
| **Architecture** | [docs/architecture.png](docs/architecture.png) |
| **Docs** | [AI Disclosure](docs/AI_DISCLOSURE.md) · [Time-Saved Report](docs/TIME_SAVED_REPORT.md) · [Agent-run tests](docs/AGENT_TEST_RUNS.md) · [Test kit](docs/USER_TEST_KIT.md) · [Human Judgment](docs/HUMAN_JUDGMENT.md) · [Responsible AI](docs/RESPONSIBLE_AI.md) · [Evals](docs/EVALS.md) · [Engine](docs/ENGINE.md) |

## 30-second pitch
Most first-time consumer brands model revenue on the price printed on the pack. In the recorded demo of the fictional Nourish Bar (₹60 MRP), **only ₹15.47 of each bar reaches the brand on Amazon.in**, every own-website order **loses ₹4.70 before the bar has cost anything** (shipping a single bar), and the founder needs **₹2.83 L in the bank, 1.9× their guess**. LANDED shows that in minutes, makes the founder commit a guess first, deletes any number it can't ground, and leaves the go / modify / no-go call to them.

(Demo numbers come from the deterministic engine run on assumptions Gemini 3.6 Flash drafted from the brief, recorded 16 Dec 2026. The engine's golden tests use the separate hand-built fixtures in `data/fixtures/`.)

## How a run works (8 steps, 3 human checkpoints)
`Brief → ★ Blind call → Draft assumptions → ★ Ledger 🔒 → Reveal → Red team → ★ Your decision → Memo`

1. **Brief** → LLM 1 parses it (numbers only if literally stated; failure → guided form).
2. **★ Blind call**: the founder guesses CM2 % per channel, cash needed, first channel. Timestamped; **no engine output can render before it** (state machine + render guard + e2e).
3. **Assumptions**: LLM 2 proposes every engine input with provenance + confidence. The **citation verifier** rejects any "cited" value whose quote isn't literally in a hash-locked source snapshot.
4. **★ Ledger**: the top-5 drivers (from the sensitivity analysis) are locked until confirmed or edited with a reason. No accept-all.
5. **Reveal** (deterministic engine, no LLM): price waterfall, CM1/CM2, break-even price, MOQ vs shelf life, cash conversion cycle, weekly cash curve, tornado, calibration gap, what-if sliders. Hover any number for its cell ID and formula.
6. **Red team**: LLM 3 pre-mortem; the **grounding validator** deletes claims whose numbers don't match engine cells.
7. **★ Decision**: go / modify / no-go per channel, no default, in the founder's words. The agent has no write access.
8. **Memo**: First PO Memo (Markdown / print-to-PDF), model CSV, audit log JSON, run trace JSON; run timer.

## Run it locally
```bash
./setup-mac.sh                 # node 22, pnpm, ollama, deps (macOS)
cp .env.example .env.local     # LANDED_MODE=demo works with no key
pnpm dev                       # http://localhost:3000
```
Modes: `LANDED_MODE=demo` (default; recorded responses or fictional fixture data, 0 LLM calls) · `live` (Gemini free → OpenRouter :free → Groq free → Ollama → replay; 5 live runs/IP/day + `LANDED_DAILY_CAP`) · `local` (Ollama only).

```bash
pnpm check      # typecheck + 69 unit tests + benchmark-pack integrity
pnpm e2e        # Playwright, demo mode, all 3 sample brands
pnpm record     # record demo replays with a free model (needs GEMINI_API_KEY or --provider ollama)
pnpm eval       # prompt evals → docs/EVALS.md
```

## Deploy (free: Vercel Hobby)
1. Import the GitHub repo in Vercel, set **Root Directory = `apps/web`** (keep "Include files outside the root directory" on; the build reads `data/`, `prompts/` and `docs/`).
2. Environment variables: `LANDED_MODE=demo` (the public URL judges use) · optional for live mode: `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.6-flash`, `LANDED_LLM_TIMEOUT_MS=100000`, `LANDED_DAILY_CAP=300` · links on `/judge`: `NEXT_PUBLIC_REPO_URL`, `NEXT_PUBLIC_VIDEO_URL`.
3. Deploy, then open `<url>` and `<url>/judge` in an incognito window and run one sample brand to the memo.

## Reliability report
| Layer | What | Status |
|---|---|---|
| Engine | 15 hand-verified maths/monotonicity/validation tests + 3 golden fixtures | ✅ 18 |
| Agent core | Router failover/backoff, JSON extraction, repair loop, StepFailed, citation accept/reject/tamper, grounding keep/drop | ✅ 9 |
| Web | Flow guards, "API never writes the decision", fixture → golden round-trip, pipeline chaos (429 failover, repair, all-down → form), verifier vs the committed pack, grounding, rate limit, display formatting | ✅ 42 |
| E2E (Playwright, demo) | Per brand: full run to memo + 4 downloads; **no engine number visible before the blind call**; locked rows block Continue; no default verdict; audit log proves order. Plus skip path, guided-form fallback, `/judge` | ✅ 6 |
| CI | install → check → **no-Claude-at-runtime grep** → no-confidential-data grep → build → e2e | `.github/workflows/ci.yml` |
| Prompt evals | Recording run on Gemini 3.6 Flash: 9/9 steps schema-valid first try, 0 repairs, ≈ 6,950 tokens/run, 6/6 model citations verified, 1 real ungrounded claim deleted. N=5 repeats pending the free daily quota | ✅ / ⏳ [docs/EVALS.md](docs/EVALS.md) |
| Benchmark pack | 6 of 10 sources verified by `scripts/snapshot-source.mjs` (never by hand); 4 stay unverified | ✅ `pnpm verify:sources` |

## AI disclosure (summary)
Runtime: free models only (Gemini free tier primary; OpenRouter `:free`, Groq free and local Ollama as fallbacks), 3 calls per run (≤ 6 with repairs), 0 in demo mode. **No model does arithmetic.** Build time only: Claude Code on a Claude Max subscription. The app never calls it, and CI fails if Anthropic/Claude identifiers appear in `apps/` or `packages/`. Full table: [docs/AI_DISCLOSURE.md](docs/AI_DISCLOSURE.md).

## Pre-existing components and licenses
Declared as the rules require:
- **Our own build kit:** the first commit (`PRD.md`, `BUILD_PLAN.md`, `packages/engine`, `packages/agent-core`, 27 tests) is the team's kit written for this challenge, with Claude Code at build time (see the AI disclosure). Everything after it was built on top in the submission period.
- **Open-source libraries:** Next.js, React, Tailwind CSS, Recharts, Zustand, zod, Vitest, Playwright, tsx (see each `package.json`; all MIT or Apache-2.0).
- **Fonts:** Archivo, Patrick Hand, JetBrains Mono, SIL Open Font License 1.1, self-hosted (`apps/web/app/fonts/LICENSE.txt`).
- **Benchmark sources:** public pages snapshotted by `scripts/snapshot-source.mjs` only so the verifier can prove a quote; URL, retrieval time and hash are recorded in `data/benchmarks/`.

LANDED itself is released under the [MIT License](LICENSE): anyone can reuse it.

## Non-goals
Not financial, tax or legal advice. No demand forecasting (velocity is the founder's assumption, stress-tested). No accounts, database, payments, supplier contact or autonomous action. One SKU per run.

## Repo map
`packages/engine` deterministic engine · `packages/agent-core` providers, structured calls, validators · `apps/web` Next.js app (`lib/flow.ts` state machine, `lib/server/pipeline.ts` LLM steps, `components/` Doodle UI) · `data/` fixtures, benchmark pack + snapshots, replays · `prompts/` · `scripts/` · `docs/`.
