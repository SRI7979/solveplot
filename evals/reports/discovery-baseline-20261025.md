# Benchmark: discovery-baseline-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"off","serviceTier":"priority","promptConfigVersion":"1ffe0d06cdb852cf42da4b15"}`. 16 cases × 2 runs.


## Metrics

Runs: 32 (32 scored; representative 6, hard 26, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 100% | 100% | 100% | — |
| Recommended = gold strategy | 37.5% | 33.3% | 38.5% | — |
| Recommended = gold or acceptable | 59.4% | 100% | 50% | — |
| Recommended = bad strategy | 3.1% | 0% | 3.8% | — |
| Recommended = unlabeled strategy | 37.5% | 0% | 46.2% | — |
| Math-heavy default (math score ≥ 2) | 9.4% | 0% | 11.5% | — |
| Gold strategy listed (default or alternative) | 56.3% | 66.7% | 53.8% | — |
| Default is a Desmos way | 90.6% | 100% | 88.5% | — |
| Lists both a Desmos way and a math way | 84.4% | 83.3% | 84.6% | — |
| Only one method listed | 15.6% | 16.7% | 15.4% | — |
| Default fell back to generic (paper) math | 9.4% | 0% | 11.5% | — |
| Default cites a library strategy | 87.5% | 100% | 84.6% | — |
| Library miss (detected trick never tried) | 6.3% | 0% | 7.7% | — |
| Avg Desmos rows (default) | 2.63 | 2.33 | 2.69 | — |
| Avg manual-math score (default) | 0.28 | 0 | 0.35 | — |
| Avg hidden derivation (calculator defaults) | 0.07 | 0 | 0.09 | — |
| Avg methods listed | 2.22 | 2.33 | 2.19 | — |
| Avg distinct method families listed | 1.91 | 1.83 | 1.92 | — |
| Explanation rubric score (0–1) | 0.88 | 0.92 | 0.87 | — |
| Solver failure rate | 0% | 0% | 0% | — |
| Clarification rate | 0% | 0% | 0% | — |
| Validation retry rate | 6.3% | 0% | 7.7% | — |
| Desmos retry rate | 0% | 0% | 0% | — |
| Explanation fallback rate | 0% | 0% | 0% | — |
| Infrastructure failures (excluded) | 0% | 0% | 0% | — |
| Time to first useful result p50 (ms) | 14494 | 13771 | 14736 | — |
| Time to first useful result p75 (ms) | 16039 | 13887 | 16899 | — |
| Time to first useful result p95 (ms) | 35245 | 14494 | 35245 | — |
| Complete p50 (ms) | 18420 | 17482 | 18993 | — |
| Complete p95 (ms) | 39378 | 19192 | 39378 | — |
| Output tokens per solve | 3220.75 | 2545.5 | 3376.58 | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 32 | 0 | 0 |
| model_candidates | 32 | 14493 | 35239 |
| usage_record | 32 | 0 | 0 |
| cache_lookup_problem | 32 | 0 | 0 |
| validate_select | 32 | 2 | 13 |
| cache_write | 32 | 0 | 0 |
| resolve | 32 | 0 | 3 |
| model_explanation | 29 | 4180 | 5626 |
| explanation | 32 | 4132 | 5627 |
| desmos_rescue | 2 | 24171 | 34602 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| answer-consistency | 3 |
| answer-state | 2 |
| list-shape | 2 |
| row-fails-to-insert | 2 |
| unproven-universal | 2 |
| extra-math-way | 2 |
| linear-system-answer-mismatch | 1 |

Desmos rescues: kept 1, applied 1.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 001-quadratic-three-points | hard | 2/2 | parameter-regression(unlisted)×1, bracket-regression(acceptable)×1 | 0 |
| 009-integer-list-coefficient-read | hard | 2/2 | answer-choice-list(bad)×1, integer-list-filter(gold)×1 | 0 |
| 016-tangent-line-parabola | hard | 2/2 | vertex-of-difference(gold)×1, derivative-regression(acceptable)×1 | 0 |
| 032-linear-equation-fractions | representative | 2/2 | intercept-read(acceptable)×2 | 0 |
| 040-no-solution-parameter-k | representative | 2/2 | slider-condition(acceptable)×2 | 0 |
| 051-identity-unknown-constants | representative | 2/2 | identity-regression(gold)×2 | 0 |
| 079-hard-rational-identity-sum | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 085-hard-rational-table-regression | hard | 2/2 | identity-regression(unlisted)×1, bracket-regression(acceptable)×1 | 0 |
| 087-hard-underdetermined-system-sum | hard | 2/2 | bracket-regression(gold)×2 | 0 |
| 088-hard-integer-expression-factor | hard | 2/2 | direct-arithmetic(gold)×1, factoring(unlisted)×1 | 0 |
| 089-user-polynomial-identity-regression | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 090-user-radical-roots-regression | hard | 2/2 | parameter-regression(unlisted)×2 | 0 |
| 091-heldout-fixed-cubic-constraint | hard | 2/2 | direct-arithmetic(unlisted)×1, function-evaluation(unlisted)×1 | 0 |
| 092-heldout-polynomial-identity-regression | hard | 2/2 | bracket-regression(unlisted)×1, identity-regression(gold)×1 | 0 |
| 093-heldout-radical-roots-regression | hard | 2/2 | parameter-regression(unlisted)×2 | 0 |
| 094-heldout-noninvariant-constraint | hard | 2/2 | graph-raw(unlisted)×1, integer-list-filter(unlisted)×1 | 0 |
