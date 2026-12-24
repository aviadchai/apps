# Hebrew command regressions — 2026-12-24

Baseline inspected and executed: master commit 4f8a09446a45726493061eb64011bec52dc79e9b, using the actual parser, classifier and resolver in isolated JavaScript with empty synthetic storage and simulated dialogs. No production data, mobile browser, or live deployment was tested.

## Reproduced command-level failures

| Input | Observed on baseline | Required behavior |
| --- | --- | --- |
| מלפפונים קצת | One row named מלפפונים קצת; empty note | One מלפפונים row, note קצת |
| הרבה עגבניות | One row named הרבה עגבניות; empty note | One עגבניות row, note הרבה |
| אל תוסיף חלב | Add action for a row literally named אל תוסיף חלב | No add or destructive operation |
| חלב ו־3 מלפפונים | חלב ו־3 plus מלפפונים without quantity | חלב and מלפפונים, quantity 3 for מלפפונים |
| צ׳יפס חמוץ | Clarification still needs verification | Do not silently invent or add an unrecognized product |

Independent execution of the same-list add routine (baseline lines 2386–2401) showed that a new row stores the note, whereas the existing-row path drops the incoming note. The cross-list existing-row merge (lines 2260–2274) also does not copy incoming notes. Regression tests must assert note persistence for a new row, existing row with an empty note, existing row with a prior note, and cross-list routing/merge. Preserve prior user-entered notes; avoid duplicate fragments and do not silently overwrite them.

## Isolated prototype result

A temporary prototype passed 18/18 targeted parser checks versus 9/18 for the original. Cases included vague quantity words at edges, explicit negated add clauses, 3 מלפפונים, קוטג׳ 5%, חלב ביצים לחם, לחם ללא גלוטן. Additional smoke tests showed כמה תפוחים as a note, כמה תפוחים? not added; spelling accept/cancel, direct actual-price edit and mixed add/price deferral continued to work. These figures are from a small targeted set, not a holdout or overall app accuracy. The candidate code was not retained in the repository; no fix is published. The joined conjunction/quantity case and the chip clarification remain separate.

## Next development iteration

1. Re-run these exact fixtures against the current development branch; do not assume it is identical to master.
2. Preserve explicit questions, known full product phrases (e.g. לחם ללא גלוטן), numeric quantities and the established price/update commands. Extract קצת / הרבה / כמה into notes only when the remaining product is recognized. Negated add commands must never silently mutate a list; mixed clauses can defer or clarify if ambiguous.
3. Exercise command resolution and actual list mutation with synthetic storage, including same- and cross-list merges, corrected spelling acceptance/cancellation, mixed add/price deferral, unknown items, quantities and existing notes. Test new holdout cases beyond the above.
4. Add automated regression fixtures and measure before/after results. Do not publish until relevant behavior and regressions pass. Clearly distinguish parser-level checks from device/production verification.
