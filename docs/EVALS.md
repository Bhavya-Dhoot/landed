# Prompt evals

## Measured: the replay recording run (Gemini 3.6 Flash, free tier, 16 Dec 2026)
`pnpm record` ran the real three-step pipeline once per sample brand. Every response is stored in `data/replays/` with its tokens and latency.

| Brand | Step | Schema-valid 1st try | Repairs | Tokens in / out | Latency |
|---|---|---|---|---|---|
| Nourish Bar (IN) | intake | ✅ | 0 | 584 / 260 | 27.0 s |
| | assumptions | ✅ | 0 | 1,804 / 3,746 | 110.0 s |
| | red team | ✅ | 0 | 1,751 / 511 | 103.4 s |
| Kombu (FR) | intake | ✅ | 0 | 563 / 141 | 15.1 s |
| | assumptions | ✅ | 0 | 1,660 / 2,108 | 67.4 s |
| | red team | ✅ | 0 | 1,414 / 456 | 39.7 s |
| Glow Serum (AE) | intake | ✅ | 0 | 528 / 135 | 35.0 s |
| | assumptions | ✅ | 0 | 1,654 / 1,907 | 41.8 s |
| | red team | ✅ | 0 | 1,264 / 373 | 33.7 s |

**Per full run:** 3 LLM calls, 0 repairs · **≈ 6,950 tokens** on average (5,861–8,656; output tokens exclude the model's hidden thinking tokens) · **1.8–4.0 min** of model time. That latency misses the PRD's "< 60 s p50" target; it comes from the model, not the pipeline (the engine runs in < 5 ms).

What the validators did on these real outputs (no injection):
- **Citations:** Gemini cited verified benchmark sources 6 times across the 3 brands (Blinkit listing fee, Razorpay / Stripe FR / Stripe AE card fees, FR and UAE VAT). The verifier accepted all 6 against their stored snapshots.
- **Grounding:** 1 real claim deleted (Glow Serum: a number, 800,000, that no engine cell backs). 10 claims kept.
- **Recommendation lint:** 0 claims phrased as advice.

(Each demo run also adds one labelled injected fake citation and one injected ungrounded claim; those are excluded from the counts above.)

## Not yet measured: N=5 repeat evals
`pnpm eval` (N=5 per brand) was run right after recording, and the free tier's daily quota for `gemini-3.6-flash` was exhausted: 14 of 15 intake calls returned `HTTP 429 "You exceeded your current quota"`. That run measured the quota, not the prompts, so it is not reported. Re-run after the quota resets (Pacific midnight):

```bash
pnpm eval                          # N=5 per brand, every available provider
pnpm eval -- --n 2 --provider gemini
```

## Deterministic reliability (measured every CI run)
18 engine tests (incl. 3 golden fixtures) · 9 agent-core tests · 42 web tests (flow guards, store, display formatting, pipeline chaos: 429 failover, JSON repair, all-down → form, citation tamper/range/path, grounding, rate limit) · 6 Playwright e2e tests on the recorded demo.
