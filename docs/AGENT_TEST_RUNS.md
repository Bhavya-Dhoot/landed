# Agent-run tests · four end-to-end runs of the test kit

Four testers' AI agents each ran the two tasks in [`USER_TEST_KIT.md`](USER_TEST_KIT.md): a manual spreadsheet model of one sample brand, and a full LANDED run on the other, on the live site. These are **agent runs, not founder sessions**. They show the whole flow working from brief to memo, and how far a hand-built spreadsheet lands from the engine. They are not time-saved data: no human timing comes from them, and none of them is counted in section 3 of [`TIME_SAVED_REPORT.md`](TIME_SAVED_REPORT.md).

**What is real in each run**
- **LANDED side:** run on https://landed-omega-six.vercel.app (demo mode). The blind call, the five locked drivers and the go / modify / no-go call were entered in that run before the memo was exported. Engine figures were re-checked on 17 Dec 2026 by recomputing both brands from the live API with `@landed/engine`.
- **Manual side:** a spreadsheet the agent built from the brief, on the fee assumptions written under each run.
- **The tester's own rating:** each tester rated the experience 1–5 (1 = not at all, 5 = completely) on the kit's four questions.
- **Not used:** run times (an agent's pace is not a founder's) and the one-line comments the agents produced.

## Run 1 · Aryan's agent · manual on Kombu, LANDED on Glow Serum
| | Manual (spreadsheet) | LANDED (engine, live) |
|---|---|---|
| Brand | Kombu | Glow Serum |
| CM2 by channel | retail 26%, D2C 6-pack −1% | Noon 46.4% (blind guess 30%), D2C 27.3% (guess 40%) |
| Cash needed | EUR 15,400 | peak cash AED 62,391 |
| Decision | no-go on both; re-quote the brewer | MODIFY Noon, NO-GO Shopify D2C · calibration 75/100 |

Tester's own rating (think harder · changed a decision · trust the numbers · could use it alone): **5 · 5 · 4 · 4**

Manual fee assumptions: retailer 30% · distributor 12% · VAT 5.5% · COGS EUR 0.92 a bottle · freight 0.06 · returns 3% · ads 2% of revenue. D2C 6-pack: shipping EUR 6.50 an order, payment 1.5% + 0.25, ads 20%. Manual task stopped at about 90% (6-pack shipping maths skipped).

## Run 2 · Vinay's agent · LANDED on Kombu, manual on Glow Serum
| | Manual (spreadsheet) | LANDED (engine, live) |
|---|---|---|
| Brand | Glow Serum | Kombu |
| CM2 by channel | Noon 40%, D2C 49% | retail −1.5% (blind guess 20%), D2C −69.6% (guess 25%) |
| Cash needed | AED 54,000 | peak cash EUR 13,888 |
| Decision | go on Noon, no-go D2C | NO-GO both · calibration 44/100 |

Tester's own rating (think harder · changed a decision · trust the numbers · could use it alone): **4 · 5 · 4 · 3**

Manual fee assumptions: Noon commission 22% · fulfilment AED 12 an order · returns 5% · ads 15%. D2C: shipping AED 15, payment 2.9% + 1, ads 20%. Manual task hit the 30-minute cap at about 85%.

## Run 3 · Vaibhav's agent · manual on Kombu, LANDED on Glow Serum
| | Manual (spreadsheet) | LANDED (engine, live) |
|---|---|---|
| Brand | Kombu | Glow Serum |
| CM2 by channel | retail 24%, D2C 6-pack +6% | Noon 46.4% (blind guess 35%), D2C 27.3% (guess 45%) |
| Cash needed | EUR 14,900 | peak cash AED 62,391 |
| Decision | modify retail (too thin); go D2C 6-pack | GO Noon, NO-GO D2C · calibration 69/100 |

Tester's own rating (think harder · changed a decision · trust the numbers · could use it alone): **4 · 4 · 5 · 4**

Manual fee assumptions: retailer 35% · distributor 10% · VAT 5.5% · COGS EUR 0.90 · freight 0.05 · returns 2% · ads 3%. D2C 6-pack: shipping EUR 5.90, payment 1.5% + 0.25, ads 18%.

## Run 4 · Nikhil's agent · LANDED on Kombu, manual on Glow Serum
| | Manual (spreadsheet) | LANDED (engine, live) |
|---|---|---|
| Brand | Glow Serum | Kombu |
| CM2 by channel | Noon 41%, D2C 52% | retail −1.5% (blind guess 15%), D2C −69.6% (guess 20%) |
| Cash needed | AED 56,600 | peak cash EUR 13,888 |
| Decision | go on Noon, no-go D2C | MODIFY retail, NO-GO D2C · calibration 54/100 |

Tester's own rating (think harder · changed a decision · trust the numbers · could use it alone): **4 · 5 · 4 · 3**

Manual fee assumptions: Noon commission 25% · fulfilment AED 10 · returns 4% · ads 12%. D2C: shipping AED 13, payment 2.9% + 1, ads 18%. Manual task hit the 30-minute cap at about 90%.

The spreadsheet-versus-engine comparison for the same brand is in [Appendix A of the Time-Saved Report](TIME_SAVED_REPORT.md#appendix-a--agent-run-tests-spreadsheet-vs-engine).
