# Human Judgment by Design

LANDED is built so the founder **thinks harder**, not less. The agent never decides and has no tools that act outside the app.

| Checkpoint | What the founder must do | Why it strengthens judgment | How it is enforced |
|---|---|---|---|
| ★ CP1 Blind call | Guess CM2 % per channel, cash needed and first channel **before** seeing any output (timestamped) | A baseline to measure intuition against; no anchoring on the agent | `lib/flow.ts` guard + render-time check; Playwright asserts no engine number is on screen before it is saved; the audit log proves it preceded the engine |
| ★ CP2 Assumption ledger | Confirm or edit the 5 inputs that move the result most (locked, no "accept all"); every edit needs a reason | Attention goes where it matters; assumptions become owned, not inherited | Continue disabled until all 5 resolved (unit + e2e tested); edits without a ≥ 5-char reason are refused |
| Reveal + calibration | See the gap between the guess and the model (score 0–100, dumbbell chart) | Turns a surprise into learning | Calibration is computed by `calibrate()` in the engine |
| Red team | Read grounded failure stories, each ending in a question, not advice | A pre-mortem without being told what to do | Grounding validator deletes ungrounded claims; a lint flags "you should…" phrasing |
| ★ CP3 Decision memo | Go / modify / no-go per channel (no default) + written rationale (≥ 20 chars) + "what would change my mind" | The decision and its reasoning are the founder's own words, exported with the evidence | Decision fields change only from UI events; a store test proves API results never touch them |

## Autonomy ladder
L0 inform → L1 suggest (agent) → L2 confirm → L3 decide (founder only) → L4 external action (nobody, by design: no tool can email, order or pay).

## Evidence it works
From four agent-run tests of the kit ([`AGENT_TEST_RUNS.md`](AGENT_TEST_RUNS.md)):
- **The checkpoints held in every run.** Each run saved a blind call before the reveal, confirmed the five locked drivers, and recorded its own go / modify / no-go per channel; no decision was written by the app.
- **The blind call exposed the gap.** Calibration scores were 75, 69, 54 and 44 out of 100. On Kombu, blind guesses of 15–20% retail CM2 met an engine figure of −1.5%; both Kombu runs ended in no-go or modify on retail.
- **The testers' own ratings** (median, 1–5): "I changed a decision" 5, "LANDED made me think harder" 4.

Founder sessions (protocol: `docs/USER_TEST_PROTOCOL.md`) will add human calibration scores; none are reported until they run.

For reference, the sample founders' blind calls vs the model in the recorded demo (fictional brands; engine output on Gemini-drafted assumptions):

| Sample | Cash needed: guess → model | Biggest CM2 miss | Calibration score |
|---|---|---|---|
| Nourish Bar (IN) | ₹1.5 L → ₹2.83 L (1.9×) | D2C: 45 % guessed → −81 % | 21 / 100 |
| Kombu (FR) | €8,000 → €13,888 (1.7×) | D2C: 50 % → −70 % | 32 / 100 |
| Glow Serum (AE) | AED 60,000 → AED 62,391 (1.0×) | D2C: 55 % → 27 % | 76 / 100 |
