# Context-sensitive Desmos workflow ranking

Local update in `Documents/Desmo`, 2026-10-27. The existing Weaponized solver remains GPT-6 Luna Low, with the full curated library, retrieval hints, bounded retries, and lazy alternative explanations. No new controls, unconditional model requests, or deployment. Cache validation is v16.

## Diagnosis

The available captures do not reproduce a final slider recommendation for the supplied invariant problem. They do establish two distinct discovery outcomes and a filtering defect:

- First captured attempt: the model proposed the original-equation bracket fit. The existing exact family repair normalized it to the equivalent two-row `p/q` fit and recommended it.
- Second attempt: the model proposed the original-equation slider and paper arithmetic, but no direct regression. The family repair supplied the proved regression and recommended it. Previously, that repair discarded every calculator alternative, including this valid slider.
- The visible calculator also applied `answerState`, opening at the known answer even when the authored slider row started at zero or one. That misrepresented an answer-finding workflow.
- The ranker still used a technique rung tie-breaker and did not consistently account for slider adjustments and visual interpretation. A short setup could also conceal a derived root formula or numeric cofactor.

[Captured discovery and filtering trace](../evals/reports/evidence/workflow-ranking-20261027-discovery.json). These are historical calls replayed through current code, not new inference. The screenshot alone cannot establish which earlier selection path produced the reported recommendation.

## Changes

Mathematical validation remains before ranking. Within the existing native-method pool, student mathematical burden, derivation, and setup precede practical effort. At equal burden, the comparator uses rows plus interaction floors, then choice dependence, rows, and normalized typing effort. Numeric technique rungs no longer determine the winner.

Actual answer-dependent slider rows incur at least one adjustment; graph and visual results incur a reading/interpretation step. A fixed slider used only to explore a given value has no automatic search penalty. These are conservative workflow proxies, not measured click counts or a claim that one drag equals one typed row in every problem.

Expression checks now charge construction of a root formula from a line's coefficients and an introduced numeric affine cofactor in a factor problem. A regression label cannot make those derivations free. A cofactor left as fitted unknowns does not receive the numeric-cofactor charge. Existing constrained-rewrite and identity checks remain.

The invariant repair preserves an original-equation level-set slider when bounded exact polynomial checks establish the target's constancy and confirm that the slider graphs encode the actual constraint and target. Existing proved rewritten-function alternatives can remain, with their algebra charged. Unsupported or unrelated graphs do not qualify merely by stating the right answer. This is bounded family validation, not a general proof engine or a new coefficient-specific solution.

Visible calculators now open at the authored non-answer slider state. Hidden verification checks the answer state separately; both batches must run cleanly before display. Old answer-seeded rows receive a distinct legal starting stop where available. A method without a distinct starting state is withheld for correction. A mismatching live numeric readout while exploring a slider does not rewrite the problem's answer. A matching readout can still be checked, but does not prove the visual condition.

Candidate and explanation instructions describe the whole workflow, ask for genuinely different useful representations, and distinguish starting state from answer condition. No extra discovery request was added. The library remains intact, although edited prompt text requires a new matching provider-cache prefix on its first use.

## Evidence

The supplied problem is human-approved case 100, now documenting both acceptable methods and why the original regression is preferred. Two changed-coefficient controls are agent-authored, not new human-approved or unseen-model questions. Existing user/regression fixtures and public Bedrock captures were reused; no additional external questions or live solves were obtained.

| Check | Result |
|---|---|
| Authored fit/slider pairs, 3 problems × 100 order-varied selection replays | Regression recommended 300/300; valid slider retained 300/300 |
| Exact regression readouts | 980, 182, 12 |
| User's original `x_1/y_1` regression | Runs cleanly; returns 980 |
| Original slider, changed variants, and captured slider | Starting and answer states run cleanly |
| Real Desmos audit | 68/68 calculator batches clean, including repeated/captured states |
| Earlier captured winners vs immediately preceding v15 replay | 32/32 discovery, 21/21 reliability, 3/3 Bedrock winner rowsets unchanged |
| Browser rendering | Visible slider starts at `c=1`; three entries loaded; no error icon or numeric verification badge |
| Paid requests / API cost for this update | 0 / $0 |

The 300 replays check deterministic selection consistency, not repeated model discovery. The 68 engine checks include duplicate states and plans, not 68 independent questions. Graph syntax acceptance is not a proof of overlap; the bounded polynomial check supplies the invariant justification. Other historical captures retain their previously documented semantic limitations.

The tests also cover a slider beating a fit with hidden derivation, an original graph beating a constructed regression, a simultaneous list beating individual graph comparisons, and a longer setup beating a short algebra-heavy expression. Those comparator controls are synthetic. Existing captured benchmark tests continue to recommend sliders for parallel/overlap conditions and graph roots instead of unnecessary root formulas. An unrelated graph stating the correct answer is not retained as a valid invariant alternative.

A replay initially exposed an uncharged `3x+7` cofactor in a two-row identity fit. The new construction floor prevents that shorter method from displacing the existing list winner. It keeps the fit available with its actual mathematical burden charged, rather than banning identity regression.

Evidence: [selection](../evals/reports/evidence/workflow-ranking-20261027-selection.json), [real engine](../evals/reports/evidence/workflow-ranking-20261027-desmos.json), [browser](../evals/reports/evidence/workflow-ranking-20261027-render.json), [comparison with v15](../evals/reports/evidence/workflow-ranking-20261027-summary.json).

## Limits and validation

No fresh answer-accuracy rate, model-discovery rate, solve p50/p95, or cost reduction is established. The existing $5 ledger remains unchanged at $4.914973 accounted, with $0.085027 remaining, including retained reservations. No cap was reset. The new starting-state engine check can add a local calculator evaluation for slider methods; identical payloads reuse the existing in-flight/memoized checks. End-to-end impact was not benchmarked.

General construction difficulty, numerical conditioning, nonlinear identifiability, and explanation quality still exceed these narrow checks. Some burden scores remain model-reported. Preserving a valid alternative does not guarantee that a future call proposes it. The direct regression's consistency on this family still depends partly on the existing exact native repair, not a demonstrated improvement in raw model discovery.

Validation: 674 application tests, ESLint, TypeScript, production build, client-secret audit, 101 evaluation cases plus 16 reviewed prompt examples, real-engine/browser checks, and `git diff --check`. Ports 3000 and 3001 return HTTP 200. The pre-change source snapshot is `.solveplot-debug/recovery/workflow-ranking-20261027/`.

Free reproduction after generating the captured replays with `scripts/replay-reliability.mts`:

```sh
node --import tsx scripts/check-workflow-ranking.mts
node --import tsx scripts/check-desmos-preflight.mts --results=.solveplot-debug/workflow-audit-plans.json --output=evals/reports/evidence/workflow-ranking-20261027-desmos.json
node --import tsx scripts/check-render-gate.mts
npm test
npm run lint
npm run typecheck
npm run build
npm run audit:secrets
```

## Follow-up: exact screenshot wording

The next localhost screenshot exposed a missed input variant: **“What is the value of the expression … when …?”** The earlier fixture omitted “the expression.” The complete grammar consequently treated those words as part of the polynomial, declined the exact family proof, and could leave a paper fallback. This is a reproduced recognition gap, not evidence that the browser was running the wrong checkout.

The target parser now accepts the anchored introductory phrase “the expression” (or “expression:”) while retaining all checks on the full target, conditions, and mathematical invariance. Added tests use the screenshot's actual wording and math delimiters, changed coefficients, conditional-first wording, varying targets, and extra restrictions. Unsupported qualifiers still decline rather than silently dropping conditions.

Fresh selection, saved-history repair, and old cached/retried entries now recover the direct original-condition regression without a model call. Cache validation is v17. The visible-calculator recovery callback also compares the discovery-state key, matching the batch now displayed for sliders rather than their hidden answer state.

The [real browser check](../evals/reports/evidence/invariant-wording-20261027-render.json) loads two calculator entries, reads **980**, and shows “Readout checked,” with no error icon. It exercises the actual calculator and explanation components with the recognized plan, not a paid authenticated image solve. The previously rendered in-memory page is not remotely replaced; reopen the saved problem from History to use the repaired server result.

Follow-up validation: 676 application tests, lint, typecheck, production build, client-secret audit, and diff checks. No paid inference or deployment. The previous 300 deterministic replays did not cover this phrase, and must not be interpreted as natural-language recognition coverage.
