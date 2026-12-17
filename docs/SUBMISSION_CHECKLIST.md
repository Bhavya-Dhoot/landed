# Devpost submission checklist (status as of 17 Dec 2026)

Deadline: **Fri 18 Dec 2026, 17:00 CET** (target: submit by 15:00 CET). ✅ done in the repo · 🧑 needs you · ⏳ waiting on something outside the repo.

## Mandatory items (PRD §1.3)
| Item | Status | Where / what's left |
|---|---|---|
| English Devpost page | ✅ | Submitted: https://devpost.com/software/landed-2unf0b |
| Demo video ≤ 3:00 showing a full run with the checkpoints | ✅ | https://youtu.be/GfDH-n5J9Hg (2:56, unlisted; recorded on the live site). Teaser: `brag-output/brag.mp4` |
| Free way for judges to test (public URL, demo mode, no key) | ✅ | https://landed-omega-six.vercel.app (Vercel, demo mode); e2e suite passes against it |
| Public repo | ✅ | https://github.com/Bhavya-Dhoot/landed |
| Architecture diagram | ✅ | `docs/architecture.png` (also served at `/architecture.png`) |
| AI Disclosure (incl. Claude Code / Max as build-time) | ✅ | `docs/AI_DISCLOSURE.md`: runtime models, plan, measured calls/tokens, build-time tools and the testers' agents |
| Time-Saved Report | ✅ / ⏳ | `docs/TIME_SAVED_REPORT.md`: machine side measured; four agent-run tests (Appendix A); human founder timings (n = 0) pending |
| Human Judgment section | ✅ | `docs/HUMAN_JUDGMENT.md`: design, enforcement and evidence from the agent-run tests |
| Responsible AI section | ✅ | `docs/RESPONSIBLE_AI.md` |
| Ready for a live demo | ✅ | `pnpm dev`, or the public URL; `/judge` for the "try to break it" buttons |

## Acceptance criteria (PRD §17)
| Criterion | Status | Evidence |
|---|---|---|
| Public URL works in incognito with no key; all 3 brands run to the memo | ✅ | `E2E_BASE_URL=https://landed-omega-six.vercel.app pnpm e2e`: 6/6 pass on the live deployment |
| No engine number visible before the blind call | ✅ | e2e asserts the demo's own engine numbers are absent until the blind call is saved; also a render guard and unit tests |
| ≥ 1 citation rejection and ≥ 1 dropped red-team claim visible in the demo | ✅ | Injected (labelled) cases on every brand; on Glow Serum the validator also deletes a real Gemini claim |
| `pnpm check` green; CI green; no-Claude guard passes | ✅ | GitHub Actions green: check, both guards, build, e2e |
| Memo has verbatim decision, calibration, grounded risks, provenance counts | ✅ | e2e checks the memo and the 4 downloads |
| AI Disclosure: every model, provider, role, plan, measured calls/tokens, Claude Code as build-time | ✅ | `docs/AI_DISCLOSURE.md` |
| Time-Saved Report with raw table, n, median, limitations | ✅ / ⏳ | Agent-run tables and ratings (n = 4); founder timings pending |
| Video ≤ 3:00 showing all 3 checkpoints | ✅ | Done: https://youtu.be/GfDH-n5J9Hg (2:56) |
| Architecture PNG in repo and on Devpost | ✅ | In the Devpost gallery and at /architecture.png |
| All team members registered; submitted before 17:00 CET | ✅ | Teams of 2–4 enrolled students; every member registered on Devpost |

## Pre-submit checks (BUILD_PLAN)
- [x] `pnpm check && pnpm e2e` green locally (18 + 9 + 42 unit tests, 6 e2e)
- [x] `grep -RniE "health factory" data apps` → nothing
- [x] No Anthropic/Claude identifiers in `apps/` or `packages/` source
- [x] CI green on GitHub (https://github.com/Bhavya-Dhoot/landed/actions)
- [x] Public URL → all 3 brands → memo, and `/judge` (Playwright against the live deployment, no login)
- [x] Video ≤ 3:00 shows CP1, CP2, CP3 (https://youtu.be/GfDH-n5J9Hg, 2:56)
- [x] Teammates registered; entry submitted on Devpost before the deadline

## Decisions only you can make
- **Storyboard18 snapshot:** `data/benchmarks/sources/in.blinkit.listing_fee.txt` stores the article's full page text so the verifier can prove the quote. Publishing it in a public repo redistributes the article. Options: keep it (cite + hash), or trim the snapshot to the quoted paragraph and re-run `snapshot-source.mjs` (the hash changes; verification still works if the quote is kept).
- **Model for live mode:** `gemini-3.6-flash` takes 15–110 s per call and its free daily quota ran out after ~20 calls. The public demo doesn't need it (replays), but if judges use live mode, consider adding a free OpenRouter or Groq key as fallback.
- **Prompt evals (N=5):** re-run `pnpm eval` after the quota resets if you want repeat numbers in `docs/EVALS.md`.
