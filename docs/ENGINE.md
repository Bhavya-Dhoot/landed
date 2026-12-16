# Engine reference
Formulas, definitions and simplifications are in PRD §6. Every output has a cell ID (see `buildCells()` in
`packages/engine/src/engine.ts`). Tests: `packages/engine/test`. Regenerate golden files only with `pnpm golden`
after an intentional maths change.

CCC definitions used here (first-production-run view):
- DIO = lead time + half the sell-through period (the average unit waits this long from PO to sale)
- DSO = unit-weighted channel payment days
- DPO = deposit-weighted supplier payment day = (1 − deposit%) × balance days
