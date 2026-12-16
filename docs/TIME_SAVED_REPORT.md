# Time-Saved Report

**Step targeted:** deciding whether to sign a first production run (MOQ, price, channel mix): building the channel P&L and the first-PO cash requirement, then making the call.

**Status (17 Dec 2026):** the machine side is measured below. **Founder timings (manual vs LANDED) are not measured yet**, so this report states no time-saving figure. We will not estimate one; the table in section 3 fills in as user tests run.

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

## 3. Founder sessions (protocol: `docs/USER_TEST_PROTOCOL.md`)
Each founder builds the same decision manually in a spreadsheet (90-minute cap) and runs LANDED on a different sample brand (order counterbalanced). The in-app timer records the LANDED time.

| # | Founder (anonymous) | Order | Manual (min) | LANDED (min) | Manual errors found | Changed a decision? |
|---|---|---|---|---|---|---|
| | | | | | | |

n = 0 so far · median manual: not measured · median LANDED: not measured · saving: not measured.

## 4. What the founder's time goes to with LANDED
Committing a blind guess, challenging the drafted assumptions, owning the five inputs that move the result most, and writing the decision. Not arithmetic.

## Limitations
No founder timings yet; when they come, expect a small n, participants from our own network, learning effects between the two tasks, fictional briefs and capped manual sessions. Never rounded in our favour.
