# Devpost page (English) — ready to paste

**Project name:** LANDED
**Elevator pitch (≤ 200 chars):** Before you sign the co-packer's MOQ, see where your cash really lands. Deterministic maths, verified sources, free models — and the founder makes every call.

**Try it (no key):** https://landed-omega-six.vercel.app · **Judge control room:** https://landed-omega-six.vercel.app/judge
**Repo:** https://github.com/Bhavya-Dhoot/landed · **Video:** https://youtu.be/GfDH-n5J9Hg (2:56, full run incl. all three checkpoints)
**Built with:** typescript, next.js, react, tailwindcss, zustand, zod, recharts, gemini-api, openrouter, groq, ollama, vitest, playwright, vercel, github-actions

---

## Inspiration
I build production-planning and ops systems for a food brand in Mumbai and chair my university's entrepreneurship cell. The same mistake keeps sinking student founders: they price their first production run off the number printed on the pack. By the time GST, the channel's margin, platform fees, freight, returns and ads come out, a fraction of that price reaches them — and the co-packer's minimum order has already locked up the cash.

## What it does
LANDED is an agent for physical-product founders (food, beverage, personal care) at the moment they decide whether to sign their first production run, at what MOQ, and through which channels.

1. **Brief** — paste a product brief (or load one of three fictional sample brands). LLM #1 turns it into a structured spec; numbers appear only if the founder literally wrote them.
2. **★ Checkpoint 1 · Blind call** — before seeing any number, the founder guesses CM2 % per channel, the cash they'll need and the first channel. It is timestamped; the app cannot render an engine number until it is saved.
3. **Assumptions** — LLM #2 proposes every engine input, each labelled *founder input*, *cited benchmark* or *estimate* with a confidence. A citation is accepted only if its quote is literally present in a hash-locked snapshot of the source and the value is in range; otherwise it is rejected in front of the founder.
4. **★ Checkpoint 2 · Ledger** — the five inputs that move the result most (from a sensitivity analysis) are locked until the founder confirms or edits them with a reason. There is no "accept all".
5. **Reveal** — a deterministic TypeScript engine (no LLM) computes each channel's price waterfall, CM1/CM2, break-even price, MOQ days of stock vs shelf life, cash conversion cycle, a weekly cash curve, peak cash and a tornado — and shows the gap between the founder's guess and the model. Every number shows its cell ID and formula on hover.
6. **Red team** — LLM #3 writes a pre-mortem. Any claim whose numbers don't match an engine cell is deleted before the founder sees it. Each claim ends with a question, never a recommendation.
7. **★ Checkpoint 3 · Decision** — go / modify / no-go per channel, no default, in the founder's own words, plus "what would change my mind". The agent has no write access.
8. **Memo** — a one-page First PO Memo (Markdown / PDF), the model as CSV, an audit log and a run trace, with a run timer.

In the recorded demo of the fictional Nourish Bar (₹60 MRP, 10,000-bar MOQ): only ₹15.47 reaches the brand on Amazon.in, every website order loses ₹4.70 before the bar costs anything, and the founder needs ₹2.83 L in the bank — 1.9× their guess.

## How we built it
- **`packages/engine`** — pure, deterministic TypeScript: waterfall, CM1/CM2, MOQ vs shelf life, daily cash simulation, ±20 % sensitivity, calibration. 18 tests incl. 3 golden fixtures, re-runnable in the browser on `/judge`.
- **`packages/agent-core`** — free-tier router (Gemini → OpenRouter :free → Groq → Ollama → replay) with retries and failover; `structuredCall` (zod + one repair call); the citation verifier; the grounding validator. 9 tests.
- **`apps/web`** — Next.js 15, Tailwind, Recharts, Zustand with a unit-tested state machine that enforces the checkpoints. 42 tests (flow guards, "API never writes the decision", pipeline chaos: 429 failover, JSON repair, all-down → guided form) and 6 Playwright e2e tests that pass against the live deployment.
- **Demo mode** replays real Gemini 3.6 Flash responses (recorded 16 Dec 2026), so judges spend no quota; the engine and validators run live on them. Each sample brand also carries one labelled injected fake citation and one injected ungrounded claim so both validators visibly fire.
- **Benchmark pack** — 6 sources verified by a script that snapshots the page, hashes it and checks the quote (official VAT pages, payment-gateway pricing, a trade-press report); 4 we couldn't locate stay unverified and can never back a "cited" number.
- CI (GitHub Actions): typecheck, tests, source verification, a **no-Claude-at-runtime grep guard**, build, e2e. Architecture: see the diagram.
- **Pre-existing components (declared):** the first commit is our own build kit for this challenge (PRD, engine, agent-core); open-source libraries (Next.js, React, Tailwind, Recharts, Zustand, zod, Vitest, Playwright) and OFL fonts; public benchmark pages snapshotted only to verify quotes. LANDED is MIT-licensed so anyone can reuse it.

## Human judgment by design
Three checkpoints the agent cannot skip or fill: a timestamped blind call before any number, five locked drivers the founder must own (edits need a reason), and a decision written only by the founder. The reveal shows a calibration score (0–100) so the founder learns how far their intuition was off; the red team asks questions instead of giving advice. Autonomy ladder: inform → suggest (agent) → confirm → decide (founder only) → act externally (nobody: LANDED has no tool that emails, orders or pays). Details: `docs/HUMAN_JUDGMENT.md`.

## Time saved
**Measured so far (machine side):** for the 3-channel Nourish Bar brief, a correct first-PO model needs 49 inputs and 110 output numbers, including a 240-day daily cash simulation and a 28-run sensitivity analysis: each one a formula a founder would write and check by hand in a spreadsheet. LANDED's engine computes all of it in 0.04 ms (sensitivity ≈ 2 ms); live AI model time is 1.8–4.0 min per run (0 in demo mode); a complete scripted run from brief to exported memo took 2 min 30 s on the in-app timer (a demo operator, not a founder deciding).
**Tested end to end by four testers' AI agents** (each ran both tasks of our test kit: a spreadsheet model of one sample brand, a full LANDED run on the other). Against the engine on the same brand, the spreadsheets overstated Kombu's retail margin by 25–28 points (engine: −1.5% CM2, so every bottle sold through retail loses money) and missed D2C by 22–76 points in all four runs, while their cash totals came within 0.87–1.11×: the total looked right while the channel margins underneath it were wrong. The testers' own ratings (median, 1–5): changed a decision 5 · made me think harder 4 · trust where the numbers come from 4 · could use it alone 3.5. Details: [docs/AGENT_TEST_RUNS.md](https://github.com/Bhavya-Dhoot/landed/blob/main/docs/AGENT_TEST_RUNS.md).

**Estimated saving (lower bound, not a founder measurement):** at least 20 minutes per decision on the arithmetic alone. In the agent runs a partial margin sheet took 22–30+ minutes and still skipped the cash simulation and sensitivity analysis; LANDED's full model takes a 2.5-minute floor of clicking. **Not measured yet:** founder timings by a human (n = 0); they will replace the estimate. Full report: [docs/TIME_SAVED_REPORT.md](https://github.com/Bhavya-Dhoot/landed/blob/main/docs/TIME_SAVED_REPORT.md).

## AI Disclosure
| Where | Model | Plan | Role | Calls / run |
|---|---|---|---|---|
| Runtime, primary | Gemini 3.6 Flash (Google AI Studio) | Free tier | Intake parse · assumption draft · red-team prose | 3 (≤ 6 with repairs) |
| Runtime, fallbacks | OpenRouter `:free`, Groq free, Ollama local (qwen3:14b) | Free / local | Same roles if the primary fails | 0 normally |
| Demo mode | Recorded Gemini 3.6 Flash responses | — | Judges test with no key | 0 |
| Arithmetic | None — deterministic TypeScript | — | Every number | 0 |
| Build time only | Claude Code (Anthropic), Claude Max subscription | Paid, build-time | Writing code, tests and docs; never called by the app (CI guard) | 0 at runtime |
| Build time only | Claude on claude.ai (Anthropic), Claude Max subscription | Paid, build-time | Hackathon research and idea selection | 0 at runtime |
| Testing only | Testers' own AI agents | Theirs | Ran the test kit end to end (agent-run tests) | 0 at runtime |

Measured per run: 3 LLM calls, 0 repairs, ≈ 6,950 tokens (5,861–8,656). Full statement: `docs/AI_DISCLOSURE.md`.

## Responsible AI
Fictional data only; no accounts or database (the run stays in the browser); emails and phone numbers stripped before any model call; users warned not to paste confidential numbers on free tiers. No model arithmetic; every cited number is verified against a stored source; ungrounded claims are deleted visibly. Known limits: one SKU, constant velocity (the founder's assumption, not a forecast), benchmarks cover India / France-EU / UAE, live mode on Gemini 3.6 Flash takes 2–4 minutes of model time. Not financial, tax or legal advice. Details: `docs/RESPONSIBLE_AI.md`.

## Challenges we ran into
- The kit's prompts named the schemas but never showed the model the JSON shape, so a free model would have to guess field names. We added the exact shape to every prompt; the recording run then came back 9/9 schema-valid on the first try.
- A thinking model blew through the 45 s per-call timeout on the long assumptions step; the timeout is now configurable.
- Gemini cited real sources on its own — and the validator still caught one claim with a number no engine cell backs. Building the validators first paid off.

## Accomplishments that we're proud of
Every number on screen is traceable to code and a formula; the founder can't be shown a result before committing a guess; and judges can try to break it themselves on `/judge`.

## What we learned
The hard part of "AI for founders" isn't generating an answer — it's making the founder think harder and making every number checkable.

## What's next for LANDED
Velocity ramp and seasonality, multi-SKU, input-tax-credit timing, a second-PO reorder simulation, live regional fee packs, and mentor sharing for incubators.
