# Desmos coverage and fixed graph comparisons — November 14, 2026

## What failed

The persisted production result for the reported no-solution multiple-choice question was located in the solve cache. Its timestamp is `2026-11-14T05:37:57.085Z`. The cache retained all four choices correctly. The model generated the original equation plus all four choice equations as five unchanged graph rows, and its recorded preference was `count-intersections`. That method was rejected by `condition-incomplete`; elimination became the surviving recommendation. No deterministic rewrite replaced those five graph rows.

The condition validator assumed that a visual no-solution/infinitely-many method needed a slider answer state or a fitted parameter. These were fixed equations, so neither was appropriate. It also did not recognize the `visual_choice` readout in this check. The rejection message incorrectly directed recovery toward adding a parameter. The mathematical fallback could then be served from cache.

The record establishes generation, preference, rejection, and fallback. It does not retain the original retrieval trace, complete raw model response, or recovery-attempt history. The available Vercel log requests were outside this account's retention window; this report does not infer that recovery was never attempted. A fresh diagnostic reproduced the same validation failure on the reported question and two transfer cases.

The active checkout has a Desmos-first recommendation pipeline and user-selectable alternative methods. It does not expose separate “Fastest SAT Method” and “Weaponized” modes; the historical cache also has no mode field. This release does not invent a mode or claim to know which nonexistent mode was selected. Mathematical alternatives and interpretation exemptions remain intact.

## Changes

- Added an exact affine-equation certificate. It checks crossing, coincidence, and distinct parallel lines, including vertical lines, fractions, negative scale factors, and nearly equal but unequal slopes. It refuses parameter-dependent, nonlinear, restricted, or degenerate equations.
- For supported equation-choice comparisons, match the source equation and every choice to the actual calculator rows, establish the unique correct label internally, and verify the readout includes the original and selected graphs. An answer-seeded graph alone, a wrong sign, an ambiguous choice set, or a wrong row binding fails validation.
- Admit a verified fixed graph comparison without requiring an artificial slider or regression. Existing parametric checks remain. A mislabeled fixed visual workflow can be renamed from slider to graph comparison without generating or replacing any rows.
- Added a structural retrieval recipe for comparing original equations and answer choices. It supplies relevant existing strategies rather than a fixed technique ranking. Broader discovery instructions ask for a few relevant representations based on the givens and requested observation: graphs, tables, fits, lists, sliders, or direct evaluation as appropriate.
- Strengthened the existing bounded coverage recovery request with explicit choice-graph mapping and alternative-representation guidance. It still requires missing usable Desmos coverage, available time/budget, and the existing attempt limit. Successful first-pass calculator methods do not trigger another request. If recovery fails, retain the honest math fallback and report missing calculator coverage.
- Added explanation guidance for copying choices, toggling graph icons to reveal overlap, and separating the mathematical concept from manual algebra. A finite viewing window is not treated as a proof of global nonintersection.
- Changed the solve-context version to invalidate older shared solve-cache recommendations for new solves. Stored history records are not retroactively rewritten by this change.

There is no hardcoded answer to the reported question, global reasoning increase, production model switch, new unconditional model request, or UI redesign. Existing copy-first methods, student-effort scoring, redundant-row removal, calculator prewarming, and loading-stage UI are preserved.

## Fresh before/after diagnostic

Seven inputs were generated twice using frozen request bodies: the user regression, a changed-number/sign variant, coincident-line choices, a vertical-line one-intersection case, an unrelated quadratic graph-choice case, a pure interpretation control, and public Bedrock Similarity 77m. The five new transfer/control questions are agent-authored, not official SAT items. The Bedrock item retains its public homepage/problem ID and source label B = 16; it was previously used and is not held out. No new benchmark result is attributed to the source provider.

| Measure | Before | After |
| --- | ---: | ---: |
| Correct final answers | 7/7 | 7/7 |
| Raw pools containing a practical calculator idea, suitable cases | 6/6 | 6/6 |
| Initial selected usable calculator methods, suitable cases | 3/6 | 6/6 |
| Unnecessary initial math-only selections | 3/6 | 0/6 |
| Interpretation-only control kept as math | 1/1 | 1/1 |
| Mean candidate-generation latency | 9.00 s | 7.24 s |
| Median candidate-generation latency | 9.30 s | 7.07 s |
| Total candidate API cost | $0.375193 | $0.457779 |

These are initial candidate generation plus selection measurements, not live end-to-end recovery or production success rates. All six calculator-suitable questions already had a usable raw idea before the change. Therefore **this sample does not demonstrate an improvement in raw discovery recall**. It demonstrates that valid generated methods no longer disappear at this validation gate. All fresh after winners came from model-generated rows rather than a synthetic family fallback. Replaying the unchanged historical production graph now selects it and retains elimination as an alternative.

The sample is small, single-run, and sequential; prompt caching and service variation differ across calls. The lower measured latency is not a demonstrated causal speed improvement. Mean candidate cost was $0.053599 before and $0.065397 after. Model and effort settings were unchanged.

## Generalization and complete-method checks

Twelve additional recorded cases were replayed without new AI calls: relative-position tables, a parameter-dependent parallel-line slider, two fractional same-line table fits, radical roots, quadratic regression from three points, integer-list filtering, tangency, polynomial identity regression, an official perpendicular-line question, an official quadratic intersection question, and public Bedrock similarity. All twelve retained a usable calculator recommendation.

These are **regression replays, not fresh discovery wins**. Existing deterministic repairs remain material: the radical-root replay changes to a repaired bracket workflow, and the integer-list replay changes from a raw math winner to an existing repaired calculator candidate. The two table cases retain the existing copy-first table certification/normalization. Other candidates still fail appropriately, including an underdetermined relative-position fit, an undefined-parameter derivative row, and a continuous fit for an integer-restricted question. An unproved coincident-choice list method also remains rejected.

The real Desmos v1.11 engine accepted all **33 accepted method instances** checked: 14 fresh before/after instances, the historical production method, and 18 methods across the twelve older cases. These are not 33 independent questions. The deliberately invalid native table failed as expected. Numeric probes confirmed both fractional table-fit parameters. Graph snapshots confirmed the reported original and C are distinct parallel lines, while D overlaps the original. A/B cross it. Exact source/choice arithmetic supplies the relationship proof, independently of screenshot appearance.

The fresh quadratic control was manually checked for zero/two/one/zero roots; C is the single-root choice. The geometry control fits the source proportion to 16. Interpretation correctly identifies the fixed joining fee. These semantic reviews are separate from an engine “clean” result, which alone proves neither the answer nor instructional adequacy.

Three fresh explanations (reported, coincidence, vertical-line intersection) passed the explanation checks and manual review. They identify each row's provenance, what Desmos draws, which graph to compare, and how to toggle overlap; they disclose concepts with no manual algebra/calculation. The real solver components rendered the recorded result with real Desmos in dark/light desktop and phone fixtures, without overflow or runtime errors. Loading transitions and reduced-motion behavior passed. Authentication and API results were fixtures, not an authenticated production solve.

## Verification and budget

- `npm test`: 908 passed, including exact relationships, incorrect labels/signs/rows, changed-number and vertical cases, one-call success, one bounded recovery, and failed recovery retaining math.
- `npm run typecheck` and `npm run lint`: passed.
- Production build, client-secret audit, search audit, and public release validation passed. The secret audit scanned 414 client-served files and found no server-only secrets. Local homepage, solver, question bank, updates archive, and new release page returned 200 with no browser errors or horizontal overflow; these checks made no AI requests.
- This task used **$0.856813** in reported-usage API estimates: $0.832972 for fourteen candidate calls and $0.023841 for three explanations.
- The shared authorized $4 ledger totals **$2.484835** across this task and the preceding work, leaving **$1.515165**. No outstanding reservations or retries. These are usage-based estimates, not a billing invoice.

Private frozen requests, raw responses, cache evidence, stage selections, engine results, screenshots, and budget records are under `.solveplot-debug/coverage-20261114/` and the shared prior budget ledger. They are excluded from deployment. The public release note describes behavior without private question text or experiment traces.

## Remaining limits

Exact relationship certification currently covers fixed affine equation choices. Nonlinear and parameter-dependent methods still use their existing validators and real-engine checks; they do not inherit a false affine proof. Model discovery can still miss a useful representation, and bounded recovery can still fail or be unavailable due to deadline/budget. No claim of universal minimal effort or guaranteed calculator coverage is made. New solves refresh the shared cache; an older saved history result may still require solving again. A larger independent benchmark would be needed to measure raw discovery improvement or production latency reliably.

## Deployment verified

Deployed the active checkout, preserving the preceding changes, to the existing SolvePlot Vercel production project. Deployment `dpl_DCD5NBxHECcRbRYtkbgTR7Y7cr71` reached `READY` and was aliased to https://solveplot.com. At `2026-11-14T06:15:21Z`, browser checks confirmed 200 responses for the homepage, solver, question bank, updates archive, and [new public release entry](https://solveplot.com/updates/better-graphing-recommendations-2026-11-14). Desktop/phone checks found no runtime errors or horizontal overflow and made no solve/tutor API requests. The local production build remains on localhost:3000. No database migration, production model change, commit, or Git push was performed.
