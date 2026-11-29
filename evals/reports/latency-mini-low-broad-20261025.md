# Benchmark: latency-mini-low-broad-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","serviceTier":"priority","promptConfigVersion":"1ffe0d06cdb852cf42da4b15"}`. 30 cases × 1 runs.


## Metrics

Runs: 30 (30 scored; representative 14, hard 16, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 100% | 100% | 100% | — |
| Recommended = gold strategy | 73.3% | 78.6% | 68.8% | — |
| Recommended = gold or acceptable | 96.7% | 100% | 93.8% | — |
| Recommended = bad strategy | 3.3% | 0% | 6.3% | — |
| Recommended = unlabeled strategy | 0% | 0% | 0% | — |
| Math-heavy default (math score ≥ 2) | 0% | 0% | 0% | — |
| Gold strategy listed (default or alternative) | 83.3% | 85.7% | 81.3% | — |
| Default is a Desmos way | 96.7% | 92.9% | 100% | — |
| Lists both a Desmos way and a math way | 90% | 92.9% | 87.5% | — |
| Only one method listed | 6.7% | 7.1% | 6.3% | — |
| Default fell back to generic (paper) math | 0% | 0% | 0% | — |
| Default cites a library strategy | 93.3% | 100% | 87.5% | — |
| Library miss (detected trick never tried) | 3.3% | 0% | 6.3% | — |
| Avg Desmos rows (default) | 2.97 | 2.57 | 3.31 | — |
| Avg manual-math score (default) | 0.13 | 0.07 | 0.19 | — |
| Avg hidden derivation (calculator defaults) | 0.13 | 0.07 | 0.19 | — |
| Avg methods listed | 2.4 | 2.43 | 2.38 | — |
| Avg distinct method families listed | 2.07 | 2 | 2.13 | — |
| Explanation rubric score (0–1) | 0.92 | 0.94 | 0.9 | — |
| Solver failure rate | 0% | 0% | 0% | — |
| Clarification rate | 0% | 0% | 0% | — |
| Validation retry rate | 13.3% | 21.4% | 6.3% | — |
| Desmos retry rate | 0% | 0% | 0% | — |
| Explanation fallback rate | 0% | 0% | 0% | — |
| Infrastructure failures (excluded) | 0% | 0% | 0% | — |
| Time to first useful result p50 (ms) | 14348 | 13779 | 14348 | — |
| Time to first useful result p75 (ms) | 17621 | 21046 | 17377 | — |
| Time to first useful result p95 (ms) | 38057 | 38057 | 49306 | — |
| Complete p50 (ms) | 18568 | 18448 | 18807 | — |
| Complete p95 (ms) | 43712 | 43712 | 54010 | — |
| Output tokens per solve | 3690.87 | 3774.43 | 3617.75 | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 30 | 0 | 0 |
| model_candidates | 30 | 14340 | 38052 |
| usage_record | 30 | 0 | 0 |
| cache_lookup_problem | 30 | 0 | 0 |
| validate_select | 30 | 3 | 10 |
| cache_write | 30 | 0 | 0 |
| resolve | 30 | 0 | 2 |
| model_explanation | 28 | 3524 | 5654 |
| explanation | 30 | 3474 | 5654 |
| desmos_rescue | 4 | 22757 | 30019 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| hidden-derivation | 4 |
| condition-incomplete | 3 |
| row-fails-to-insert | 3 |
| extra-math-way | 2 |
| answer-state | 1 |
| answer-consistency | 1 |
| list-shape | 1 |

Desmos rescues: applied 3, kept 1.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 001-quadratic-three-points | hard | 1/1 | three-point-regression(gold)×1 | 0 |
| 002-quadratic-inequality-integer-count | hard | 1/1 | integer-list-filter(gold)×1 | 0 |
| 004-factor-shared-zero-integer-slider | hard | 1/1 | shared-zero(gold)×1 | 0 |
| 008-restricted-domain-minimum | representative | 1/1 | restricted-extremum(gold)×1 | 0 |
| 009-integer-list-coefficient-read | hard | 1/1 | answer-choice-list(bad)×1 | 0 |
| 011-no-solution-slider-both-graphed | hard | 1/1 | slider-condition(acceptable)×1 | 0 |
| 013-trig-intersection | representative | 1/1 | intercept-read(acceptable)×1 | 0 |
| 014-stdev-list | representative | 1/1 | statistics-builtin(gold)×1 | 0 |
| 016-tangent-line-parabola | hard | 1/1 | vertex-of-difference(gold)×1 | 0 |
| 018-rational-quadratic-table | hard | 1/1 | parameter-regression(gold)×1 | 0 |
| 022-bedrock-quadratic-line-no-intersection | hard | 1/1 | vertex-of-difference(acceptable)×1 | 0 |
| 026-bedrock-hard-radical-model | hard | 1/1 | bracket-regression(acceptable)×1 | 0 |
| 031-bedrock-hard-minimum-factor-product | hard | 1/1 | shared-zero(acceptable)×1 | 0 |
| 036-moving-budget-inequality | representative | 1/1 | integer-list-filter(gold)×1 | 0 |
| 037-absolute-value-one-solution | representative | 1/1 | slider-condition(gold)×1 | 0 |
| 040-no-solution-parameter-k | representative | 1/1 | slider-condition(acceptable)×1 | 0 |
| 042-inequality-system-point | representative | 1/1 | graph-inequality(gold)×1 | 0 |
| 052-rational-equation | representative | 1/1 | intercept-read(gold)×1 | 0 |
| 053-radical-extraneous-root | representative | 1/1 | intercept-read(gold)×1 | 0 |
| 062-reverse-percent-increase-price | representative | 1/1 | graph-both-sides(gold)×1 | 0 |
| 063-square-feet-to-square-yards-cost | representative | 1/1 | calculator-arithmetic(gold)×1 | 0 |
| 065-line-of-best-fit-tank-empty | representative | 1/1 | linear-regression(gold)×1 | 0 |
| 071-triangle-area-from-coordinates | representative | 1/1 | distance-builtin(acceptable)×1 | 0 |
| 074-arc-length-central-angle | representative | 1/1 | graph-both-sides(gold)×1 | 0 |
| 076-hard-intercept-distance-parameter | hard | 1/1 | bracket-regression(gold)×1 | 0 |
| 080-hard-cubic-restricted-minimum | hard | 1/1 | restricted-extremum(gold)×1 | 0 |
| 083-hard-symbolic-choice-vertex | hard | 1/1 | strategic-value-test(gold)×1 | 0 |
| 085-hard-rational-table-regression | hard | 1/1 | parameter-regression(gold)×1 | 0 |
| 086-hard-quadratic-inequality-integers | hard | 1/1 | integer-list-filter(gold)×1 | 0 |
| 087-hard-underdetermined-system-sum | hard | 1/1 | bracket-regression(gold)×1 | 0 |
