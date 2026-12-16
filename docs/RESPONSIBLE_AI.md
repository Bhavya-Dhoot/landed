# Responsible AI

- **Human in charge:** the founder makes every decision; the agent cannot write the decision object or take external actions.
- **No model arithmetic:** all numbers come from a deterministic, unit-tested engine with golden fixtures. Each number is traceable: cell ID → formula → inputs → provenance.
- **Anti-hallucination by construction:** (1) the citation verifier accepts a "cited" figure only if the exact quote is present in a hash-locked snapshot of the source and the value is in range; otherwise it is downgraded to an estimate and shown as rejected. (2) The grounding validator deletes red-team claims that reference unknown cells or contain numbers not backed by engine cells.
- **Honest uncertainty:** every input is labelled founder input / cited benchmark / agent estimate with confidence; a sensitivity analysis shows which unknowns matter.
- **Privacy:** no accounts, no database; data stays in the browser except LLM calls; emails/phones stripped; users warned not to paste confidential numbers (free-tier providers may train on prompts outside the EEA/UK/CH). Demo data is fictional.
- **Frugality:** 3 calls per run on free models; demo mode makes 0 calls; an offline local mode.
- **Known limits:** benchmarks cover India / France-EU / UAE and go stale (pack date shown); one SKU; constant sales velocity; D2C cut off at the retail sellable window; returns assumed unrecoverable; no overheads or tax-credit timing. **Not financial, tax or legal advice.**
- **Failure behaviour:** provider failover, a repair loop and a guided-form fallback; the founder is never stuck and never shown an unvalidated number.
