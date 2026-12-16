# Devpost submission checklist (status as of 17 Dec 2026)

Deadline: **Fri 18 Dec 2026, 17:00 CET** (target: submit by 15:00 CET). ✅ done in the repo · 🧑 needs you · ⏳ waiting on something outside the repo.

## Mandatory items (PRD §1.3)
| Item | Status | Where / what's left |
|---|---|---|
| English Devpost page | 🧑 | Paste from `docs/DEVPOST_SUBMISSION.md`; fill Inspiration in your own words |
| Demo video ≤ 3:00 showing a full run with the checkpoints | 🧑 | Script and verified numbers in `docs/VIDEO_SCRIPT.md`. A 30-second teaser is ready: `brag-output/brag.mp4` (not a substitute for the full-run video) |
| Free way for judges to test (public URL, demo mode, no key) | 🧑 | Deploy steps in README → "Deploy". Set `LANDED_MODE=demo` |
| Public repo | 🧑 | `gh repo create landed --public --source . --push` (decide first about the Storyboard18 page snapshot, see below) |
| Architecture diagram | ✅ | `docs/architecture.png` (also served at `/architecture.png`) |
| AI Disclosure (incl. Claude Code / Max as build-time) | ✅ / 🧑 | `docs/AI_DISCLOSURE.md`: runtime models, plan, measured calls/tokens done; add any other tool the team used |
| Time-Saved Report | 🧑 | `docs/TIME_SAVED_REPORT.md`: run 3–5 user tests per `docs/USER_TEST_PROTOCOL.md`; the in-app timer records LANDED time |
| Human Judgment section | ✅ / 🧑 | `docs/HUMAN_JUDGMENT.md`: design + enforcement done; add user-test evidence |
| Responsible AI section | ✅ | `docs/RESPONSIBLE_AI.md` |
| Ready for a live demo | ✅ | `pnpm dev`, or the public URL; `/judge` for the "try to break it" buttons |

## Acceptance criteria (PRD §17)
| Criterion | Status | Evidence |
|---|---|---|
| Public URL works in incognito with no key; all 3 brands run to the memo | ✅ locally / 🧑 after deploy | Playwright e2e runs all 3 brands to the memo in demo mode on the production build |
| No engine number visible before the blind call | ✅ | e2e asserts the demo's own engine numbers are absent until the blind call is saved; also a render guard and unit tests |
| ≥ 1 citation rejection and ≥ 1 dropped red-team claim visible in the demo | ✅ | Injected (labelled) cases on every brand; on Glow Serum the validator also deletes a real Gemini claim |
| `pnpm check` green; CI green; no-Claude guard passes | ✅ locally / ⏳ CI | CI runs on the first push to GitHub |
| Memo has verbatim decision, calibration, grounded risks, provenance counts | ✅ | e2e checks the memo and the 4 downloads |
| AI Disclosure: every model, provider, role, plan, measured calls/tokens, Claude Code as build-time | ✅ | `docs/AI_DISCLOSURE.md` |
| Time-Saved Report with raw table, n, median, limitations | 🧑 | Needs user tests |
| Video ≤ 3:00 showing all 3 checkpoints | 🧑 | Script ready |
| Architecture PNG in repo and on Devpost | ✅ / 🧑 | Upload `docs/architecture.png` to Devpost |
| All team members registered; submitted before 17:00 CET | 🧑 | Teams of 2–4 enrolled students; every member registered on Devpost |

## Pre-submit checks (BUILD_PLAN)
- [x] `pnpm check && pnpm e2e` green locally (18 + 9 + 39 unit tests, 6 e2e)
- [x] `grep -RniE "health factory" data apps` → nothing
- [x] No Anthropic/Claude identifiers in `apps/` or `packages/` source
- [ ] CI green on GitHub (first push)
- [ ] Incognito: public URL → all 3 brands → memo; then `/judge`
- [ ] Video ≤ 3:00 shows CP1, CP2, CP3
- [ ] Teammates registered; ≥ 2 h buffer before 17:00 CET

## Decisions only you can make
- **Storyboard18 snapshot:** `data/benchmarks/sources/in.blinkit.listing_fee.txt` stores the article's full page text so the verifier can prove the quote. Publishing it in a public repo redistributes the article. Options: keep it (cite + hash), or trim the snapshot to the quoted paragraph and re-run `snapshot-source.mjs` (the hash changes; verification still works if the quote is kept).
- **Model for live mode:** `gemini-3.6-flash` takes 15–110 s per call and its free daily quota ran out after ~20 calls. The public demo doesn't need it (replays), but if judges use live mode, consider adding a free OpenRouter or Groq key as fallback.
- **Prompt evals (N=5):** re-run `pnpm eval` after the quota resets if you want repeat numbers in `docs/EVALS.md`.
