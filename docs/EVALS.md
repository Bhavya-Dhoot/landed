# Prompt evals

Not yet run: no free provider was available on the build machine (no API keys set; the Ollama registry returned EOF for `qwen3:14b`).

Run it with any free provider configured:

```bash
pnpm eval                          # N=5 per fixture, every available provider
pnpm eval -- --n 2 --provider ollama
```

This file is overwritten with the measured table: schema-valid on first try, needed repair, failed → fallback, average tokens and latency, citations rejected and claims dropped per provider and step. No injected cases are used in evals.

Deterministic reliability that is measured today: 18 engine tests (incl. 3 golden fixtures), 9 agent-core tests, 39 web tests (flow guards, store, pipeline chaos: 429 failover, JSON repair, all-down → form, citation tamper/range/path, grounding), 6 Playwright e2e tests.
