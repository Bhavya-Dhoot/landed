# Devpost page draft (English)

**Name:** LANDED — first-production-run cash agent for consumer-brand founders
**Tagline:** Before you sign the co-packer's MOQ, see where your cash lands. Then you decide.

## Inspiration
(BD, two short paragraphs in your own voice: running production MRP/ops systems at a food brand, and E-Cell founders signing MOQs priced on the MRP. Fictional numbers only.)

## What it does
- Paste a product brief (or load one of 3 fictional sample brands). The agent parses it into a spec.
- **★ Checkpoint 1, blind call:** before seeing anything, the founder guesses CM2 % per channel, the cash they'll need and the first channel. Timestamped.
- The agent drafts every cost and fee input with a label: founder input, cited benchmark or estimate. A citation that can't be verified word-for-word against a hash-locked source snapshot is rejected on screen.
- **★ Checkpoint 2, ledger:** the five inputs that move the result most are locked until the founder confirms or edits them (with a reason). No "accept all".
- A deterministic engine (no LLM) computes each channel's price waterfall, CM1/CM2, break-even price, MOQ days of stock vs shelf life, cash conversion cycle, a weekly cash curve, peak cash and a sensitivity tornado. The founder sees how far off their gut was.
- A red team writes a pre-mortem; any claim whose numbers don't match an engine cell is deleted.
- **★ Checkpoint 3, decision:** go / modify / no-go per channel with no default, in the founder's words. Exported as a one-page First PO Memo, a model CSV, an audit log and a run trace.

## How we built it
TypeScript monorepo: `packages/engine` (pure, deterministic, golden-tested), `packages/agent-core` (free-tier router Gemini → OpenRouter → Groq → Ollama → replay, zod + one repair, citation verifier, grounding validator), `apps/web` (Next.js 15, Tailwind, Recharts, Zustand + a tested state machine). 66 unit tests + 6 Playwright e2e tests in CI, plus a no-Claude-at-runtime guard. Architecture: `docs/architecture.png`.

## Human judgment by design → docs/HUMAN_JUDGMENT.md
## Time saved (measured) → table from docs/TIME_SAVED_REPORT.md (MEASURED)
## AI Disclosure → docs/AI_DISCLOSURE.md (Claude Code / Max is build-time only)
## Responsible AI → docs/RESPONSIBLE_AI.md
## Challenges · Accomplishments · What we learned · What's next
(Next: velocity ramp, multi-SKU, input-tax-credit timing, second-PO reorder simulation, live regional fee packs.)

**Try it:** https://landed-omega-six.vercel.app (demo mode, no key) · **Judge control room:** https://landed-omega-six.vercel.app/judge · **Repo:** https://github.com/Bhavya-Dhoot/landed · **Video:** <youtube>
**Built with:** typescript, next.js, zod, recharts, zustand, tailwind, gemini-api, openrouter, groq, ollama, vitest, playwright, vercel
