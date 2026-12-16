# LANDED — Product Requirements Document

**Before you sign the co-packer's MOQ, see where your cash really lands. Then decide for yourself.**

| | |
|---|---|
| Hackathon | AI Agents for Founders Challenge — HETIC 2026 (Devpost) |
| Deadline | **Fri 18 Dec 2026, 17:00 Paris (21:30 IST).** The Devpost header says 23:00 CET. Plan for 17:00. |
| Prizes | Grand €600 · Runner-up €250 · Critical Thinking by Design €150 |
| Eligibility | **College students only, teams of 2–4.** Every member must be registered on Devpost before submitting. |
| Owner | Bhavya Dhoot (BD) + team |
| Build machine | MacBook Pro M6, 32 GB RAM. Claude Code on the Claude Max plan, used for **building only** |
| PRD version | 1.0, 16 Dec 2026 |

---

## 0. TL;DR

- **What it is:** an agent for physical-product founders (food, beverage, personal care, D2C/CPG). It turns a product brief into a checked, channel-by-channel unit-economics and first-purchase-order cash plan.
- **Who decides:** the founder. There are three human checkpoints: a **blind call** (the founder guesses before seeing anything), an **assumption ledger** (they must confirm the top-5 drivers) and a **founder-written decision memo**. The agent never picks a channel, a price or an MOQ.
- **Why it wins:** every visible competing entry targets *software* founders. LANDED is aimed at the founder step with the most cash at stake. All maths is **deterministic code** (no LLM arithmetic), every cited number is **checked against a stored source snapshot**, and every red-team claim must **reference an engine cell** or it is deleted.
- **Unfair advantage:** BD runs a production multi-plant MRP (OTIF) and ops systems at The Health Factory, a Mumbai food brand, and chairs VIT's E-Cell. The story is real.
- **Already built (in this zip):** the deterministic engine, sensitivity analysis, calibration, citation verifier, red-team grounding validator, free-tier provider router with failover, structured-output repair loop, 3 golden fixtures and **27 passing tests**. Claude Code builds the web app, demo mode, docs and video assets on top.

---

## 1. The hackathon, decoded (what we optimise for)

### 1.1 Mission (organiser text, core)
Ship an AI agent that saves **measurable time** on one concrete step of an entrepreneurial project, while keeping **a human firmly in charge of the decisions**.

### 1.2 Weighted rubric and how LANDED scores on each

| Criterion | Weight | What judges look for | LANDED's answer |
|---|---|---|---|
| Business value & time saved | **25%** | A real founder problem plus a *measured* before/after | Survival-critical step (cash at first PO); a **timed** study of manual spreadsheet vs LANDED with 3–5 real founders, plus an in-app run timer |
| Human judgment by design | **20%** | Checkpoints that make the founder *think*, not click "approve" | Blind call → calibration gap; locked top-5 drivers with reasons for edits; written go/modify/no-go; "what would change your mind?" |
| Agent design & reliability | **20%** | Coherent pipeline, validation, retries, fallbacks, reproducibility | Deterministic engine plus golden tests; zod schemas plus a repair loop; citation verifier; cell-grounded red team; 5-provider failover; JSON traces |
| Frugality & accessibility | **15%** | Free models, few calls, offline/no-key mode | 3 LLM calls per run (≤ 5 with repairs); Gemini free tier; **demo mode with no key**; local Ollama mode; open source |
| User experience | **10%** | A founder can run it alone | 6-step wizard, a sample brand preloaded, one-click export, every number explained on hover |
| Docs & responsible AI | **10%** | AI disclosure, Time-Saved Report, Human Judgment, Responsible AI | All four as repo docs plus an in-app `/judge` page; honest limitations |

### 1.3 Mandatory submission items (all must exist or we lose points or get disqualified)
- [ ] English project page on Devpost
- [ ] Demo video **≤ 3:00** on YouTube or Vimeo showing a **full run including the human checkpoint(s)**
- [ ] A free way for judges to test (a public URL in demo mode, no key)
- [ ] Public repo
- [ ] Architecture diagram
- [ ] **AI Disclosure Statement**: models, provider, role, plan, tokens/calls per run. **Include Claude Code (Max) as a build-time tool.** Undeclared or false declaration of paid AI means **disqualification**.
- [ ] Time-Saved Report
- [ ] Human Judgment section
- [ ] Responsible AI section
- [ ] Be ready to give a **live demo** if a judge asks

### 1.4 Hard constraints
- **Runtime models must be free.** Claude/Claude Max must **never** be called by the app. CI includes a grep guard (§9.6).
- Use only **fictional or anonymised** data. **No The Health Factory confidential numbers** anywhere: repo, video or screenshots.
- No external actions: LANDED never emails a supplier, places an order or pays anyone.

### 1.5 Judges (21), by lens and what each lens rewards
- **Agent and platform engineers** (largest bloc: Sumit Bhasin, Kriti Faujdar, Avneet Bansal, Riji Krishnan, Vasanthi Dande, Jhan Liufu, Lena Schiwitz). They will open the repo. They reward a deterministic core, tests, evals, graceful degradation and no invented numbers.
- **Sudhindra Desai (Visa, agentic payments; graduated autonomy, explainable actions).** He rewards an explicit **autonomy ladder** and an auditable trail. LANDED ships both (§5.3).
- **Consultants (Prabhas Kumar, BCG; Román Vázquez Lorenzo, Bain AI due diligence).** They reward a real model: price waterfall, CM1/CM2, CCC, sensitivity and sourced assumptions.
- **Founders, growth and investors (YC founders and others).** They reward a pain they recognise in 10 seconds and a credible "I'd use this".
- **HETIC CMO-Master lens.** Channel choice and pricing *are* go-to-market decisions, so the output is a GTM channel memo.

---

## 2. Problem

### 2.1 The step we attack
**"Should I sign this first production run, and through which channels?"** This is the first-PO decision for a physical-product founder. They must commit to an MOQ, a price and a channel mix before they have sales data.

### 2.2 Why it kills companies (use these numbers as *estimates*, and cite sources in-app)
- About 30,000 new CPG brands launch each year and about 85% fail within a few years, mostly from **cash** during the 4–6 month conversion cycle (K-38 Consulting, a consultancy estimate).
- **The MRP illusion:** founders model revenue on the consumer price. Booked wholesale of $1M became $500K of actual revenue (FemFounded). India's quick commerce shows headline commissions of 15–28%, but the effective take is **often 30–45% of MRP** once ads, promos and freight are counted (FMCGMath worked P&L).
- **The MOQ trap:** a co-man needs 5,000 units while you sell 1,200 a month (Rella Solutions). Shelf life plus retailer minimum-remaining-life rules turn excess MOQ into write-offs.
- **Listing fees:** e.g. a reported ₹25,000 per SKU per state on Blinkit, credited to a non-refundable ad wallet (Storyboard18, July 2025).
- India has 11,000+ D2C companies and about 800 funded (Tracxn 2024). Founders need 50–70% gross margins to sustain multiple channels (IPV).

### 2.3 Status quo
| Option | Time | Problems |
|---|---|---|
| DIY spreadsheet | 4–8 h (to be **measured**) | Models on MRP, forgets GST/VAT, ignores DSO, no sensitivity, no sources |
| Fractional CFO / consultant | Days, ₹/€ hundreds to thousands | Not available to student founders |
| ChatGPT-style chat | Minutes | Invents fees, does arithmetic in tokens, no audit trail, makes the decision *for* you |

**LANDED** gives a sourced, tested model in about 20–30 minutes and leaves the decision with the founder.

### 2.4 Users
- **Primary:** first-time consumer-product founders (student founders at E-Cells and incubators, and food/beverage/personal-care startups pre-first-PO) in India, France/EU and the UAE.
- **Secondary:** incubator mentors checking a founder's plan; co-packers who want better-prepared clients.
- **Persona for the demo:** *Ananya, 21, VIT student, "Nourish Bar".* She has a co-packer quote for a 10,000-unit MOQ and wants Blinkit first.

---

## 3. Goals and non-goals

### 3.1 Goals (success = rubric points)
| ID | Goal | Metric | Target |
|---|---|---|---|
| G1 | Save measurable time | Median minutes, manual vs LANDED, n ≥ 3 founders | ≥ 70% reduction, reported honestly with raw data |
| G2 | Strengthen judgment | Founders who change at least one decision after the reveal; calibration-gap awareness (survey) | ≥ 2 of 3 change something; survey quotes |
| G3 | Reliability | Engine tests, golden fixtures, e2e green; 0 hallucinated numbers reaching the memo | 100% green; a grounding validator log in the trace |
| G4 | Frugality | LLM calls/run; tokens/run; works with no key | ≤ 3 calls (≤ 5 with repairs); ≤ 40k tokens; demo mode needs 0 calls |
| G5 | Usability | First-time user finishes unaided | 3 of 3 test users finish without help |

### 3.2 Non-goals (say so in the README)
- Not financial, tax or legal advice. No forecasting of demand: velocity is a **founder assumption** that LANDED stress-tests.
- No accounts, no database, no payments, no supplier contact, no autonomous action.
- Not a full ERP/MRP. One SKU per run (multi-SKU is on the roadmap).

---

## 4. Solution overview

### 4.1 One-paragraph product
The founder pastes a brief (and optionally a BOM CSV). LANDED parses it, **asks them to commit a blind guess**, then drafts every cost and fee assumption with provenance tags. Fake citations are rejected visibly. The founder must review the ledger and confirm the drivers that matter most. A **deterministic engine** computes each channel's price waterfall, landed COGS, CM1/CM2, MOQ days of cover vs shelf life, cash conversion cycle, a weekly cash curve, peak cash needed and a sensitivity tornado. The founder sees the **gap between their guess and reality**. A grounded red team writes a pre-mortem whose every number points at an engine cell. The founder writes their own go/modify/no-go per channel. LANDED exports a one-page **First PO Memo**, a CSV and a full audit log.

### 4.2 Pipeline and autonomy ladder

```
 Brief ─► [1 Intake LLM] ─► Spec ──► ★CP1 Blind call (founder) ─► [2 Assumption LLM] ─► Citation verifier
                                                                                       │
 ★CP2 Assumption ledger (founder confirms top-5 drivers, reasons for edits) ◄──────────┘
        │
        ▼
 [Deterministic engine: waterfall · CM1/CM2 · MOQ/expiry · CCC · cash sim · tornado]  ← NO LLM
        │
        ▼
 Reveal + calibration gap ─► [3 Red-team LLM] ─► Grounding validator (drops ungrounded claims)
        │
        ▼
 ★CP3 Founder decision memo (go / modify / no-go + rationale + "what would change my mind")
        │
        ▼
 Export: First PO Memo (MD/PDF) · model CSV · audit log JSON · run trace JSON
```

| Level | Who acts | What |
|---|---|---|
| L0 Inform | Agent | Parses, drafts, computes, critiques |
| L1 Suggest | Agent | Proposes assumptions with provenance and confidence |
| L2 Confirm | **Founder** | Must confirm locked drivers; edits need reasons |
| L3 Decide | **Founder only** | Verdict and rationale. The agent has no write access to `Decision` |
| L4 Act externally | **Nobody (by design)** | LANDED has no tools that touch the outside world |

---

## 5. Functional requirements

### 5.1 Step 1: Brief (Intake)
- **FR-1.1** Inputs: free-text brief (≤ 4,000 chars), optional BOM CSV (≤ 200 rows), region and currency picker. There is a **"Load sample brand"** button for each of the 3 fixtures.
- **FR-1.2** LLM call #1 → `IntakeSpecZ`. Numbers appear **only if literally stated**, otherwise `null`.
- **FR-1.3** On `StepFailed`, fall back to a **guided form** with the same fields. This is never a dead end.
- **FR-1.4** Show the `missing[]` items as a checklist. The founder answers them or marks "I don't know", which becomes an agent estimate with low confidence.

### 5.2 Step 2: ★ Checkpoint 1, the blind call
- **FR-2.1** *Before any output*, the founder enters their guess of CM2% per channel, the cash needed to fund the first PO through collection, and which channel they would launch first.
- **FR-2.2** Stored with an ISO timestamp. The audit log proves it preceded the engine run. The UI cannot show any engine number until the blind call is saved (enforced in the state machine; see the e2e test).
- **FR-2.3** Copy: *"Commit to your gut first. You'll see how far off it was. Most founders are off by more than 20 points."* (Verify that claim from our own user tests or remove it.)
- **FR-2.4** "Skip" is allowed but is logged and shown in the memo as "No blind call recorded".

### 5.3 Step 3: Assumptions (LLM #2) + citation verifier
- **FR-3.1** The agent proposes a value for every engine input path, with `provenance ∈ {founder_input, benchmark_cited, agent_estimate}`, confidence and a rationale.
- **FR-3.2** **Citation verifier** (built: `agent-core/src/citations.ts`). A `benchmark_cited` line is accepted only if the entry exists, is `verified`, applies to that path, the snapshot hash matches, the quote is literally present and the value is within range. Otherwise it is **downgraded** to agent_estimate (confidence ≤ 0.4) and shown with a red "Citation rejected: <reason>" chip. *This is a deliberate on-camera reliability moment.*
- **FR-3.3** Values that conflict with founder-stated numbers: the founder's number wins and the agent's line is discarded with a note.
- **FR-3.4** On LLM failure, fill from the per-region default template (all `agent_estimate`, confidence 0.3) and tell the user.

### 5.4 Step 4: ★ Checkpoint 2, the assumption ledger
- **FR-4.1** Table grouped by Product / COGS / Supply / each Channel. Columns: value (editable), provenance chip, confidence, source link (for cited), rationale.
- **FR-4.2** The engine runs `topDrivers(input, 5)` (built) on the draft. Those 5 rows are **🔒 locked**: each needs an explicit Confirm or Edit. "Continue" stays disabled until all 5 are resolved. There is **no "accept all"** for locked rows.
- **FR-4.3** Any edit requires a one-line **reason** (min 5 chars), stored as `editReason`.
- **FR-4.4** Live preview: as the founder edits, show only a neutral "model ready" indicator. **No results are shown before Step 5**, so they are not anchored mid-edit.

### 5.5 Step 5: The reveal (engine, no LLM)
- **FR-5.1** `runModel()` (built). Display per channel: a waterfall chart (consumer price → tax → retailer → distributor → commission → fees → freight → returns → **net realisation** → COGS → CM1 → ads → listing → **CM2**), with the "**only X% of MRP reaches you**" stat in large type.
- **FR-5.2** Blended CM1/CM2; MOQ days of cover vs sellable window with an **expiry risk** flag and units at risk.
- **FR-5.3** Weekly **cash curve** (area chart of cumulative cash), marking peak cash, peak week and break-even week (or "doesn't pay back within horizon").
- **FR-5.4** **Tornado** (two tabs: CM2 and peak cash), ±20% one-at-a-time.
- **FR-5.5** Break-even consumer price per channel.
- **FR-5.6** **Calibration panel** (built: `calibrate()`): guess vs computed per channel, cash ratio, a 0–100 score and a headline. Animated reveal. *This is the signature moment.*
- **FR-5.7** Every number has a tooltip with its cell ID, formula in words, and the input provenance that drives it.
- **FR-5.8** "What-if" slider panel for the top 5 drivers. It re-runs the engine live in the browser (pure TS, < 5 ms).

### 5.6 Step 6: Red team (LLM #3) + grounding validator
- **FR-6.1** Input: the cell table, top drivers and warnings. Output: `RedTeamZ` with 3–5 claims.
- **FR-6.2** **Grounding validator** (built: `groundClaims()`). It drops claims citing unknown cells or containing numbers not backed by referenced cells (±3% or 0.5). A "**N claims removed for being ungrounded**" note links to the trace.
- **FR-6.3** Each claim shows clickable cell chips that highlight the source number in the reveal view.
- **FR-6.4** Claims end in a *question*, never a recommendation (prompt rule plus a regex lint for "you should", which triggers a soft warning in the trace).

### 5.7 Step 7: ★ Checkpoint 3, the founder decision
- **FR-7.1** For each channel: verdict radio (go / modify / no-go) with **no default selected**, a rationale (min 20 chars) and an optional "modification" (e.g. "MOQ 5k").
- **FR-7.2** "What would change my mind?" (required).
- **FR-7.3** Optional "Re-run with my modifications": the founder edits inputs, the engine re-runs, and a delta is shown.
- **FR-7.4** The agent cannot populate this step. The `Decision` object is written only by UI events, which is asserted in tests.

### 5.8 Step 8: Export
- **FR-8.1** **First PO Memo** (Markdown and print-to-PDF): header, the founder's decision verbatim, key numbers, calibration gap, top risks (grounded), assumptions with provenance counts, and a "not financial advice" footer.
- **FR-8.2** **Model CSV**: every cell ID and value, plus every input with provenance and reason.
- **FR-8.3** **Audit log JSON**: blind call (timestamped), every assumption edit with reason, citation verdicts, dropped red-team claims and the decision.
- **FR-8.4** **Run trace JSON**: per LLM step, provider, model, attempts, latency, tokens, repairs and validation errors. Prompts are included in dev mode only.
- **FR-8.5** **Run timer**: from "Start" to "Export", shown on the memo and stored locally for the Time-Saved Report.

### 5.9 Modes
| Mode | How | Purpose |
|---|---|---|
| **Demo** (default on public URL) | `LANDED_MODE=demo`; replay provider serves recorded responses for the 3 fixtures; engine runs live | Judges test with **no key, no quota, no 429s** |
| **Live** | Server-side Gemini free key → OpenRouter `:free` → Groq → replay safety net | Real runs on custom briefs (rate-limited per IP) |
| **Local** | `LANDED_MODE=local`; Ollama on the Mac | Offline, private, max frugality |
| **BYO key** | User pastes their own free Gemini key (kept in sessionStorage, sent per request, never logged) | Heavy users, no team quota burn |

- **FR-9.1** If live mode exhausts the chain, auto-fall back to replay (if the brief is a fixture) or the guided form, with a visible banner.
- **FR-9.2** Public deployment: per-IP limit of 5 live runs/day and a global daily cap (env) to protect the free quota.

### 5.10 `/judge` page (a judge-facing control room)
- Links: repo, video, the 4 docs, architecture diagram.
- **"Run golden tests in your browser"**: runs `runModel` on the 3 fixtures and diffs against the golden JSON. It shows ✅ and timings.
- **"Try to break it"**: buttons that (a) inject a fake citation → watch it get rejected, (b) inject a red-team claim with an invented number → watch it get dropped, (c) simulate a 429 from Gemini → watch the failover in the trace.
- Live counters: LLM calls per run (3), average tokens, average latency, and the % of runs served by each provider (local only, no tracking).
- The AI Disclosure table, rendered.

---

## 6. The deterministic engine (BUILT: `packages/engine`)

### 6.1 Formulas (per unit, per channel)
```
cp            = consumerPrice × (1 − promoDiscount)
exTax         = cp / (1 + taxRate)                      # GST/VAT out
priceToRetail = exTax × (1 − retailerMargin)
priceToDist   = priceToRetail × (1 − distributorMargin)
NR            = priceToDist − exTax×commission − cp×paymentFee − fulfilment − outboundFreight
NR_after      = NR × (1 − returns)
landedCOGS    = (BOM + packaging + conversion + inboundFreight) / (1 − wastage)
CM1           = NR_after − landedCOGS
CM2           = CM1 − cp×adSpend − listingFee / channelFirstPoUnits
%s are of exTax.  "MRP illusion" stat = NR_after / consumerPrice
breakEvenPrice: CM2 is affine in price → solved exactly from two points
```
### 6.2 MOQ and working capital
```
sellable        = MOQ × (1 − wastage)
daysOfCover     = sellable / (Σ monthlyUnits / 30)
sellableWindow  = shelfLife × (1 − minRemainingShelfLifePct)
expiryRisk      = daysOfCover > sellableWindow;  unitsAtRisk = sellable − dailyRate × sellableWindow
DIO = leadTime + min(daysOfCover, sellableWindow)/2;  DSO = unit-weighted paymentDays;  DPO = (1−deposit)×balanceDays
CCC = DIO + DSO − DPO
```
### 6.3 Daily cash simulation (aggregated weekly)
Day 0: deposit + listing fees out. Balance due on `supplierBalanceDays`. Stock available at `leadTime`. Daily sales per channel at velocity until stock runs out or the sellable window closes (the remainder is written off). Ads are paid on the sale day; cash arrives `paymentDays` later at NR_after. Outputs: weekly in/out/cumulative/units/inventory, **peak cash required**, peak week and break-even week.

### 6.4 Sensitivity
`tornado()` gives ±20% one-at-a-time on 14 drivers, for blended CM2 and peak cash. `topDrivers()` gives combined normalised swing → the top 5 locked at CP2.

### 6.5 Cells
Every output number has a stable ID (`ch.blinkit.cm2`, `wc.peakCashRequired`, `moq.daysOfCover`, `cash.w9.cumulative`, …). Red-team claims, tooltips and the CSV all use these IDs.

### 6.6 Quality bar (already met)
- 18 engine tests: hand-verified waterfall, wastage, listing amortisation, exact break-even, monotonicity (price↑ → CM2↑; MOQ↑ → peak cash↑; DSO↑ → peak cash ≥), expiry, determinism, validation (NaN, ranges, empty channels) and **golden fixtures** for all 3 brands.
- Pure TypeScript with no dependencies. It runs identically on the server and in the browser.

### 6.7 Known simplifications (document in Responsible AI)
One SKU; constant velocity (no ramp or seasonality); D2C is also cut off at the retail sellable window; returns yield zero recovery; no overheads (CM2 is the right level for a first-PO decision); taxes are treated as pass-through (no input-credit timing). Possible v2 items: a velocity ramp curve, multi-SKU, input-tax-credit timing, and a reorder simulation for the second PO.

---

## 7. Agent layer (BUILT: `packages/agent-core`)

| Component | File | Behaviour |
|---|---|---|
| Schemas | `schemas.ts` | `IntakeSpecZ`, `AssumptionSetZ`, `RedTeamZ`, `DecisionZ` (zod) |
| Provider router | `providers.ts` | Gemini → OpenRouter `:free` → Groq → Ollama → Replay. Retries 429/5xx twice with exponential backoff and jitter, 45 s timeout, then fails over. Non-retryable errors skip to the next provider |
| Structured call | `structured.ts` | Extracts JSON (handles fences and chatter) → zod → **one repair call** with the validation errors → `StepFailed` → UI fallback |
| Citation verifier | `citations.ts` | Checks existence, verified flag, path applicability, snapshot hash, literal quote and value range. Otherwise downgrades with a reason |
| Grounding validator | `grounding.ts` | Red-team claims must reference real cells. Every number must match a referenced cell (±3%/0.5), a ×100 percent, or a number in the cell ID |
| Benchmark pack | `data/benchmarks/` | Versioned JSON plus plain-text snapshots plus SHA-256. `snapshot-source.mjs` fetches and verifies; `verify-benchmark-pack.mjs` is the CI gate |
| Prompts | `prompts/*.md` | Intake, assumptions, red team. Rules mirror the validators |

### 7.1 Call budget (for the AI Disclosure)
| Step | Calls | ~Input tok | ~Output tok |
|---|---|---|---|
| Intake | 1 (+1 repair) | 1.5k | 0.6k |
| Assumptions | 1 (+1 repair) | 6k | 5k |
| Red team | 1 (+1 repair) | 5k | 1.5k |
| **Total** | **3 (max 6)** | **≈ 12.5k** | **≈ 7k** |

Replace these with **measured** averages from traces before submitting.

### 7.2 Model choice (re-check console limits on submission day; free tiers changed often in 2026)
- **Primary:** Gemini Flash-class via the Google AI Studio free tier (`GEMINI_MODEL` env, default `gemini-2.5-flash`; use whatever current Flash model the console lists as free). Note: outside the EEA/UK/CH, free-tier prompts may be used for training, so use **fictional/anonymised data only** and say so in Responsible AI.
- **Fallback:** an OpenRouter `:free` model (e.g. `openai/gpt-oss-20b:free`; check availability).
- **Last remote:** Groq free (10 RPM / 100 RPD per model since 14 Dec 2026). Never primary.
- **Local:** Ollama `qwen3:14b` (≈ 9 GB) or `gpt-oss:20b` (≈ 13 GB). Both fit in 32 GB on the M6 alongside the dev server.
- **Avoid depending on:** Mistral (free-tier status conflicting).

### 7.3 Recording demo-mode replays (honest by construction)
`scripts/record-replays.ts` runs the real pipeline on the 3 fixtures with the **Gemini free tier** and saves raw responses to `data/replays/<fixture>.<step>.json` with provider, model, timestamp and token counts. Demo mode serves exactly these. The AI Disclosure states: *"Demo-mode responses were recorded from <model> on <date>; the engine and all validators run live."* Also record one deliberately bad response per fixture (a fake citation and an ungrounded claim), so the validators visibly fire in demo mode. Label them as injected test cases in `/judge`.

---

## 8. UX specification

### 8.1 Flow (stepper across the top; progress persists in localStorage)
`1 Brief → 2 Blind call → 3 Draft assumptions → 4 Ledger 🔒 → 5 Reveal → 6 Red team → 7 Your decision → 8 Memo`

### 8.2 Design language
- Calm, finance-grade, typography-first (Inter/Geist plus tabular numerals). Neutral background, one accent colour, red/amber/green **only** for risk states.
- Provenance chips: **Founder** (solid), **Cited ✓** (outline with link), **Estimate** (dashed, amber, confidence %), **Citation rejected** (red, reason on hover).
- Large-type "aha" stats: *"Only 50% of your MRP reaches you on Blinkit."* · *"Your MOQ is 169 days of stock; you can only sell for 60."* · *"You need ₹2.5 L, 1.7× your guess."*
- Charts (Recharts): waterfall (stacked bar), cash curve (area with zero line, peak and break-even markers), tornado (diverging bars), calibration (dumbbell: guess vs model).
- Keyboard navigable; WCAG AA contrast; works at 1280×720 (video) and on mobile (read-only memo).

### 8.3 Copy principles
Plain language ("cash you need in the bank", not just "working capital"); always show units and currency; never "we recommend". The agent's voice is a sceptical, kind CFO.

### 8.4 Empty, error and loading states
- LLM step loading shows the live provider ("Drafting with Gemini Flash (free)…") and an attempt counter.
- Failover shows a toast: "Gemini busy (429) → switched to OpenRouter."
- `StepFailed` → "The AI couldn't produce a valid draft, so here's the form instead (nothing lost)."
- Engine validation errors list the exact fields with plain-English fixes.

---

## 9. Architecture and tech stack

### 9.1 Stack
| Layer | Choice | Why |
|---|---|---|
| Monorepo | pnpm workspaces | Engine shared by server, browser and tests |
| Web | **Next.js 15 (App Router) + TypeScript + Tailwind + shadcn/ui** | Fast to build with Claude Code; Vercel free deploy |
| State | Zustand + a localStorage persist; an explicit **state machine** for steps (XState or a hand-rolled reducer) | The blind-call-before-results rule is enforceable and testable |
| Charts | Recharts | Simple, SSR-safe |
| Validation | zod | Shared with agent-core |
| LLM calls | Next.js Route Handlers (server-side keys) using `@landed/agent-core` | Keys never reach the browser (except BYO key) |
| Tests | Vitest (unit/golden), **Playwright** (e2e on all 3 fixtures in demo mode) | Reliability score |
| Deploy | Vercel Hobby (free) + GitHub Actions CI | Free and reproducible |
| Docs | Markdown in `/docs` + Mermaid → PNG via `@mermaid-js/mermaid-cli` | Architecture diagram required |
| Video | QuickTime/OBS screen capture at 1280×720, edit in iMovie/CapCut, captions | ≤ 3:00 |

### 9.2 Repo layout (target)
```
landed/
├─ PRD.md  CLAUDE.md  README.md  BUILD_PLAN.md  ONE_SHOT_PROMPT.md
├─ packages/engine        ✅ built + tested
├─ packages/agent-core    ✅ built + tested
├─ apps/web               ⬜ Claude Code builds (Next.js)
├─ data/fixtures          ✅ 3 fictional brands (+ blind calls)
├─ data/benchmarks        ✅ pack skeleton + snapshot/verify scripts (URLs to fill)
├─ data/replays           ⬜ recorded via scripts/record-replays.ts
├─ prompts/               ✅ intake / assumptions / redteam
├─ docs/                  ✅ templates → fill with measured numbers
└─ scripts/               ✅ fixtures, snapshot, verify · ⬜ record-replays, measure
```

### 9.3 API routes (apps/web)
| Route | Method | Body | Returns |
|---|---|---|---|
| `/api/intake` | POST | `{brief, bomCsv?, fixtureId?}` | `{spec, trace}` or `{fallback:"form", trace}` |
| `/api/assumptions` | POST | `{spec, fixtureId?}` | `{lines, citationVerdicts, topDrivers, trace}` |
| `/api/redteam` | POST | `{input, fixtureId?}` | `{kept, dropped, trace}` (engine re-run server-side; it does not trust client cells) |
| `/api/health` | GET | – | Provider availability and mode |

The engine also runs client-side for the reveal and what-ifs. The server re-runs it for the red team so the cells can't be spoofed.

### 9.4 Security and privacy
No database or accounts; data stays in the browser except LLM calls. Keys live in server env only. Rate limit per IP. No prompt or brief logging in production (traces stay in the browser). Strip PII from the brief before sending (email/phone regex), and warn the user not to paste confidential numbers on the free tier.

### 9.5 Performance targets
Engine < 5 ms per run; tornado (28 runs) < 50 ms. Full live run < 60 s p50. Demo-mode run end-to-end < 2 s of machine time. Lighthouse ≥ 90 on the landing page.

### 9.6 CI (GitHub Actions, free)
`pnpm i` → `typecheck` → `test` (engine + agent-core) → `verify:sources` → `build` → Playwright e2e (demo mode) → **guard:** `grep -RniE "anthropic|claude-(3|4|opus|sonnet|haiku)|api\.anthropic" apps packages --include=*.ts --include=*.tsx` must return nothing. This proves no Claude at runtime.

### 9.7 Using the M6 / 32 GB to the full
- **Parallel Claude Code sessions in git worktrees** (4 at once, about 1.5–2 GB RAM each): web UI · API + replays · docs + benchmark sourcing · e2e + CI. See BUILD_PLAN.md.
- **Local LLM for free, unlimited dev iteration:** Ollama with Metal acceleration (`qwen3:14b` at ≈ 9 GB). Develop prompts locally so the Gemini free quota is kept for recording replays and live judging.
- **Playwright** with Chromium headless in parallel workers (4), plus Next dev server, plus Ollama: comfortably within 32 GB.
- **Video:** record at 1280×720@60 with OBS (Apple VT H.264 hardware encoder) and edit in iMovie. No render bottleneck.
- Keep Docker off (not needed). Close Chrome tabs during e2e runs.

---

## 10. Testing and evaluation

| Layer | What | Status |
|---|---|---|
| Engine unit | 15 tests: hand-verified maths, monotonicity, expiry, validation | ✅ |
| Golden | 3 fixtures, frozen outputs | ✅ |
| Agent-core | Router failover/backoff, JSON extraction, repair loop, StepFailed, citation accept/reject/tamper, grounding keep/drop | ✅ 9 tests |
| Prompt evals | `scripts/eval-prompts.ts`: run each prompt N=5 times per fixture on the local model and Gemini; report schema-valid %, repairs %, citations rejected %, claims dropped % | ⬜ |
| E2E (Playwright, demo mode) | Per fixture: full happy path to the memo; **assert no engine number is visible before the blind call is saved**; locked rows block Continue; decision has no default; export files download | ⬜ |
| Chaos | Mock 429 → failover visible; invalid JSON → repair → success; all providers down → guided form | ⬜ |
| Human | 3–5 timed founder sessions (protocol in `docs/USER_TEST_PROTOCOL.md`) | ⬜ |

Publish the eval table in the README ("Reliability report").

---

## 11. Measurement plan (Time-Saved Report: the 25% criterion)
1. **Baseline (manual):** each founder builds the channel P&L plus first-PO cash need in a spreadsheet from the same brief (template brief plus a blank sheet). Time to "I'd sign/not sign" with numbers. Cap at 90 min; if capped, record ">90" and extrapolate *only* from BD's own full manual build of the Nourish fixture (timed, honest).
2. **LANDED run:** the same founder on a *different* fixture (counterbalance order across founders to limit learning effects). Use the in-app timer.
3. **Quality check:** compare each manual model to the engine output. Count errors (MRP basis, missing tax, missing DSO, no expiry check).
4. **Judgment survey (1–5 Likert plus one quote):** "LANDED made me think harder", "I changed my decision", "I trust where the numbers come from".
5. Report median, range, n, raw table and limitations (small n, learning effects, BD's network). **Never round in our favour.**

---

## 12. Responsible AI (summary → `docs/RESPONSIBLE_AI.md`)
- The human decides; the agent has no decision or external-action capability.
- No LLM arithmetic. Every number is traceable (cell ID → formula → inputs → provenance).
- Anti-hallucination: citation verifier plus grounding validator, with visible rejections.
- Honest uncertainty: confidence on estimates; the sensitivity analysis shows what matters.
- Data: fictional fixtures; a free-tier training caveat; PII strip; no storage.
- Bias and limits: benchmarks skew to India/France/UAE and go stale (pack version date shown); one SKU; constant velocity; not financial advice.
- Over-reliance mitigation: the blind call plus calibration score train intuition instead of replacing it.

---

## 13. Demo video script (≤ 3:00; full version in `docs/VIDEO_SCRIPT.md`)
| Time | Beat |
|---|---|
| 0:00–0:20 | BD on camera: "85% of new consumer brands fail, mostly from cash, not demand. I run production MRP and ops AI for a Mumbai food brand; here's what first-time founders don't see." |
| 0:20–0:40 | The MRP illusion: a founder's spreadsheet saying "60% margin" on MRP |
| 0:40–1:00 | Nourish Bar brief → intake → **blind call** ("Blinkit 35%, ₹1.5 L") |
| 1:00–1:20 | Assumptions drafted; **fake citation rejected live**; 5 locked drivers; edit co-packer fee with a reason |
| 1:20–1:50 | **Reveal:** only ~50% of MRP reaches the brand; Blinkit CM2 negative; MOQ 169 days vs 60 sellable; cash curve; **calibration gap** |
| 1:50–2:15 | Red team: grounded claims with cell chips; "1 claim removed for being ungrounded" |
| 2:15–2:35 | **Founder writes the decision:** "D2C + Amazon first, negotiate MOQ to 5k, Blinkit later" → memo export |
| 2:35–2:55 | Proof: measured time saved (n, median), 3 free LLM calls/run, demo mode, tests green, `/judge` |
| 2:55–3:00 | "LANDED does the arithmetic and the sourcing. You make every call." Links |

(Use the *actual* engine numbers from the final fixture and re-check before recording.)

---

## 14. Business model and GTM (founder framing; low rubric weight, keep it short)
- An open-source engine plus a free hosted tier.
- **Later paid tier:** saved scenarios, live regional fee packs (IN/FR-EU/GCC), mentor sharing, multi-SKU, second-PO reorder planning.
- **Distribution:** university E-Cells and incubators (VIT E-Cell first; BD chairs it), food/consumer accelerators, co-packers and ingredient suppliers.
- **Possible later expansion (do not claim in the submission):** working-capital/PO-financing referrals.

---

## 15. Risks and mitigations
| Risk | Likelihood | Mitigation |
|---|---|---|
| Team not eligible (2–4 enrolled students) | **High impact** | Register teammates **today**; every member must be a student on Devpost |
| Deadline (17:00 vs 23:00) | Med | Submit by 15:00 CET; email the organiser |
| Free-tier quota or 429 during judging | High | Demo mode is the default; replay safety net; BYO key |
| Benchmark URLs not found in time | Med | Ship with only verified entries; everything else is an honest "estimate". The verifier still demos via an injected fake |
| Judges call it "niche" | Med | Frame it as "the decision that decides survival for consumer brands"; cite the scale |
| LLM output quality on free models | Med | Strict schemas, repair loop, fallback form; prompt evals |
| Using THF data by accident | Low/critical | Fictional fixtures only; pre-submit grep for "Health Factory" in data |
| Scope creep | High | Cut list below |

**Cut list (in order):** PDF export (keep MD) → UAE fixture UI polish → BYO key → local mode UI (keep documented) → what-if sliders. **Never cut:** demo mode, tests, blind call, citation verifier, grounding validator, the 4 docs, video.

---

## 16. Timeline (from Wed 16 Dec evening IST to Fri 18 Dec 17:00 CET / 21:30 IST)
See **BUILD_PLAN.md** for hour-by-hour Claude Code session prompts. Milestones:
- **M1 (Thu 02:00 IST):** web skeleton, state machine, fixtures loading in demo mode, engine reveal working.
- **M2 (Thu 14:00 IST):** live LLM steps, replays recorded, CP1–CP3 complete, export working, deployed.
- **M3 (Thu 22:00 IST):** e2e green, `/judge` page, user tests done (3+).
- **M4 (Fri 14:00 IST):** docs filled with measured data, video uploaded, Devpost draft complete.
- **Submit by Fri 19:30 IST (15:00 CET).**

---

## 17. Acceptance criteria (definition of done)
- [ ] The public URL works in an incognito window with no key; all 3 fixtures run to the memo.
- [ ] No engine number is visible before the blind call (e2e asserted).
- [ ] At least one citation rejection and one dropped red-team claim are visible in the demo flow.
- [ ] `pnpm check` is green; CI is green; the no-Claude-at-runtime guard passes.
- [ ] The memo includes the founder's verbatim decision, calibration, grounded risks and provenance counts.
- [ ] The AI Disclosure lists every model and provider, its role, plan (free), measured calls/tokens per run, **and Claude Code (Max) as build-time only**.
- [ ] The Time-Saved Report has a raw data table, n, median and limitations.
- [ ] The video is ≤ 3:00 and shows all 3 checkpoints.
- [ ] The architecture diagram PNG is in the repo and on Devpost.
- [ ] All team members are registered; submitted before 17:00 CET.

---

## 18. Sources (from the research phase; re-verify before citing in-app)
- Devpost challenge page: https://ai-agents-founders-hetic-26.devpost.com/
- HackathonRadar listing: https://www.hackathonradar.com/database/hackathon/ai-agents-for-founders-challenge-hetic-2026
- Sudhindra Desai research page: https://connectsudhindra.github.io/
- Free LLM API tiers 2026: https://plugsky.com/articles/free-ai-api · https://klymentiev.com/blog/groq-api-free-tier · https://dev.to/unicodefawn/free-llm-api-tiers-in-2026-the-actual-rate-limits-and-why-they-keep-changing-32d6
- Competitor repos (bar-setting): https://github.com/aeaayushdeep36-ship-it/Hectic · https://github.com/Kabirroy12345/crucible-founder-agent · https://github.com/PrincePundir123/VERA-project
- Market statistics (K-38 Consulting, FemFounded, Rella Solutions, FMCGMath, Storyboard18, StartupTalky, Tracxn 2024 India D2C report, IPV): URLs must be located and snapshotted via `scripts/snapshot-source.mjs` before they are shown as "cited".
