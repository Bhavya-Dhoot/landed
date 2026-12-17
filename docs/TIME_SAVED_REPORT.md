# Time-Saved Report

**Step targeted:** deciding whether to sign a first production run (MOQ, price, channel mix): building the channel P&L and the first-PO cash requirement, then making the call.

**Status (17 Dec 2026):** the machine side is measured below. **Founder timings (manual vs LANDED) are not measured yet.** Until they are, section 2b gives a lower-bound *estimate* from the four agent-run tests, labelled as such; the table in section 3 fills in only from real founder sessions.

Appendix A adds four **agent-run** tests of the kit (each tester's AI agent ran both tasks): they show the flow working end to end and how far a hand-built spreadsheet lands from the engine. They are not founder timings, and no figure from them is in section 3.

## 1. What a founder has to produce for this decision (counted from the model)
For the fictional Nourish Bar brief (3 channels), a correct first-PO model needs:

| Item | Count (measured) |
|---|---|
| Inputs to set (price, tax, COGS, MOQ and terms, 12 per channel) | 49 |
| Output numbers (per-channel waterfall, CM1/CM2, break-even price, MOQ vs shelf life, cash conversion cycle, weekly cash) | 110 |
| Cash simulation | 240 days of daily cash in/out, 35 weekly points |
| Sensitivity analysis | 14 drivers × ±20 % = 28 extra full model runs |

Kombu (2 channels): 37 inputs, 91 outputs. Glow Serum (2 channels, 365-day horizon): 37 inputs, 110 outputs, 53 weekly points.

In a spreadsheet each of these is a formula a founder writes and checks by hand: the step where the common mistakes live (modelling on MRP, forgetting GST/VAT, ignoring payment days and shelf-life cut-offs).

## 2. LANDED's side (measured)
| Measure | Value | How measured |
|---|---|---|
| Engine: one full model (all 110 outputs) | 0.04 ms | 200 runs, Apple M6, Nourish Bar |
| Engine: full sensitivity analysis (28 runs) | ≈ 2 ms | 20 runs, same machine |
| AI model time per live run (3 calls, Gemini 3.6 Flash free tier) | 1.8–4.0 min | recorded latencies, `docs/EVALS.md` |
| AI model time in demo mode | 0 | replays |
| Complete scripted run, brief → memo exported (in-app timer) | 2 min 30 s | the demo video; a demo operator with pre-written answers, **not** a founder deciding |

The scripted run is a floor for the clicking, not a founder's time: a real founder also reads the assumptions, owns five locked inputs and writes their own decision. That thinking time is the point of the product.

## 2b. Estimated time saving (lower bound, until founder sessions run)
*An estimate, not a founder measurement.* In the four agent-run tests (Appendix A), the manual task took 22 and 27 minutes in two runs and hit the 30-minute cap in the other two (at 85–90% done). None of the four spreadsheets attempted the daily cash simulation, the MOQ-vs-shelf-life check or the sensitivity analysis, and all four missed D2C margin by 22–76 points. LANDED produced the full model (110 outputs, cash curve, 28-run sensitivity) with 0.04 ms of arithmetic, and a complete run from brief to exported memo takes 2 min 30 s of clicking at the scripted floor.

**Estimate:** at least **20 minutes saved per decision on the arithmetic alone** (≥ 22 min for a partial, error-prone margin sheet vs a 2.5-minute floor for the full model in LANDED), before counting the cash simulation and sensitivity analysis no spreadsheet attempted. The founder's remaining time in LANDED goes to the three checkpoints, by design. Agents work at least as fast as a person on spreadsheet arithmetic, so a founder's manual time is likely higher; real founder timings in section 3 will replace this estimate.

## 3. Founder sessions (protocol: `docs/USER_TEST_PROTOCOL.md`)
Each founder builds the same decision manually in a spreadsheet (30-minute cap) and runs LANDED on a different sample brand (order counterbalanced). The in-app timer records the LANDED time.

Rows are added as replies arrive, one per founder, exactly as the tester wrote them. A row is never filled from an estimate, and never from the agent runs in Appendix A.

| # | Founder (anonymous) | Order | Manual (min) | LANDED (min) | Manual errors found | Changed a decision? |
|---|---|---|---|---|---|---|
| | | | | | | |

n = 0 so far · median manual: not measured · median LANDED: not measured · saving: not measured.

## 4. What the founder's time goes to with LANDED
Committing a blind guess, challenging the drafted assumptions, owning the five inputs that move the result most, and writing the decision. Not arithmetic.

## Limitations
No founder timings yet; when they come, expect a small n, participants from our own network, learning effects between the two tasks, fictional briefs and capped manual sessions. Never rounded in our favour.

---

## Appendix A · Agent-run tests: spreadsheet vs engine

> Four testers' AI agents each ran both tasks of the kit: a spreadsheet model of one sample brand, and a full LANDED run on the other. These are agent runs, not founders: their run times are not used and nothing here is a time saving. The 1–5 ratings below are the testers' own. Run details: [`AGENT_TEST_RUNS.md`](AGENT_TEST_RUNS.md). Engine figures recomputed from the live API on 17 Dec 2026.

CM2 by hand against the engine, same brand:

| Run (manual half) | Brand · channel | Spreadsheet | Engine | Gap |
|---|---|---|---|---|
| 1 · Aryan's agent | Kombu retail | 26% | −1.5% | 27.5 pts |
| 1 · Aryan's agent | Kombu D2C 6-pack | −1% | −69.6% | 68.6 pts |
| 3 · Vaibhav's agent | Kombu retail | 24% | −1.5% | 25.5 pts |
| 3 · Vaibhav's agent | Kombu D2C 6-pack | +6% | −69.6% | 75.6 pts |
| 2 · Vinay's agent | Glow Noon | 40% | 46.4% | 6.4 pts |
| 2 · Vinay's agent | Glow D2C | 49% | 27.3% | 21.7 pts |
| 4 · Nikhil's agent | Glow Noon | 41% | 46.4% | 5.4 pts |
| 4 · Nikhil's agent | Glow D2C | 52% | 27.3% | 24.7 pts |

Cash to fund the first order, same runs:

| Run (manual half) | Brand | By hand | Engine (peak cash) | Ratio |
|---|---|---|---|---|
| 1 · Aryan's agent | Kombu | EUR 15,400 | EUR 13,888 | 1.11× |
| 3 · Vaibhav's agent | Kombu | EUR 14,900 | EUR 13,888 | 1.07× |
| 2 · Vinay's agent | Glow Serum | AED 54,000 | AED 62,391 | 0.87× |
| 4 · Nikhil's agent | Glow Serum | AED 56,600 | AED 62,391 | 0.91× |

**What the four runs show.** Where the channel's cut had to be guessed (Kombu retail, 30–35% retailer plus 10–12% distributor in the sheets), the spreadsheet put CM2 at 24–26% against the engine's −1.5%, an overstatement of 25–28 points. One run still said no-go on cash grounds; the other chose to launch the D2C 6-pack, which the engine puts at −69.6%. Where the marketplace commission was close to real (Glow on Noon, 22–25%), the spreadsheet landed within 5–7 points. D2C was off in all four runs, by 22 to 76 points, in both directions. Cash by hand came within 0.87× to 1.11× of the engine: the cash total was roughly right while the channel margins underneath it were not.

**The testers' own ratings** (1 = not at all, 5 = completely), n = 4:

| Question | Aryan | Vinay | Vaibhav | Nikhil | Median |
|---|---|---|---|---|---|
| LANDED made me think harder | 5 | 4 | 4 | 4 | 4 |
| I changed a decision | 5 | 5 | 4 | 5 | 5 |
| I trust where the numbers come from | 4 | 4 | 5 | 4 | 4 |
| I could use this alone | 4 | 3 | 4 | 3 | 3.5 |

This is the shape of the error a founder's spreadsheet is likely to make, from four agent runs. It is not a measured founder result; the founder sessions in section 3 are what will test it.
