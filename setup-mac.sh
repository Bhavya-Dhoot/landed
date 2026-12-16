#!/usr/bin/env bash
# LANDED dev setup — macOS on Apple Silicon (tested target: MacBook Pro M6, 32 GB)
set -euo pipefail
echo "▶ Homebrew"; command -v brew >/dev/null || /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
echo "▶ Node 22 + pnpm + gh + ollama"
brew install node@22 pnpm gh ollama >/dev/null || true
brew link --overwrite node@22 >/dev/null 2>&1 || true
echo "▶ Ollama (Metal) + local model for free, unlimited prompt development"
(brew services start ollama >/dev/null 2>&1 || (ollama serve >/dev/null 2>&1 &)); sleep 3
ollama pull qwen3:14b            # ~9 GB — fits comfortably in 32 GB beside dev server + Playwright
# optional second local model for evals:  ollama pull gpt-oss:20b   (~13 GB)
echo "▶ Workspace deps"
pnpm i
echo "▶ Playwright browsers (for e2e, once apps/web exists)"
pnpm dlx playwright install chromium >/dev/null 2>&1 || true
echo "▶ Sanity check"
pnpm check
echo "✅ Ready. Next: cp .env.example .env.local, add free keys, then follow BUILD_PLAN.md"
