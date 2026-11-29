# Benchmark: latency-mini-low-quality-smoke-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","serviceTier":"priority","promptConfigVersion":"1ffe0d06cdb852cf42da4b15"}`. 4 cases × 1 runs.


## Metrics

Runs: 4 (4 scored; representative 2, hard 2, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 75% | 50% | 100% | — |
| Recommended = gold strategy | 75% | 50% | 100% | — |
| Recommended = gold or acceptable | 100% | 100% | 100% | — |
| Recommended = bad strategy | 0% | 0% | 0% | — |
| Recommended = unlabeled strategy | 0% | 0% | 0% | — |
| Math-heavy default (math score ≥ 2) | 0% | 0% | 0% | — |
| Gold strategy listed (default or alternative) | 75% | 50% | 100% | — |
| Default is a Desmos way | 100% | 100% | 100% | — |
| Lists both a Desmos way and a math way | 75% | 50% | 100% | — |
| Only one method listed | 25% | 50% | 0% | — |
| Default fell back to generic (paper) math | 0% | 0% | 0% | — |
| Default cites a library strategy | 100% | 100% | 100% | — |
| Library miss (detected trick never tried) | 0% | 0% | 0% | — |
| Avg Desmos rows (default) | 3 | 3.5 | 2.5 | — |
| Avg manual-math score (default) | 0 | 0 | 0 | — |
| Avg hidden derivation (calculator defaults) | 0 | 0 | 0 | — |
| Avg methods listed | 2 | 1.5 | 2.5 | — |
| Avg distinct method families listed | 2 | 1.5 | 2.5 | — |
| Explanation rubric score (0–1) | 0.92 | 0.92 | 0.92 | — |
| Solver failure rate | 0% | 0% | 0% | — |
| Clarification rate | 0% | 0% | 0% | — |
| Validation retry rate | 50% | 50% | 50% | — |
| Desmos retry rate | 0% | 0% | 0% | — |
| Explanation fallback rate | 0% | 0% | 0% | — |
| Infrastructure failures (excluded) | 0% | 0% | 0% | — |
| Time to first useful result p50 (ms) | 18847 | 16186 | 18847 | — |
| Time to first useful result p75 (ms) | 28551 | 28551 | 47862 | — |
| Time to first useful result p95 (ms) | 47862 | 28551 | 47862 | — |
| Complete p50 (ms) | 24323 | 21237 | 24323 | — |
| Complete p95 (ms) | 53029 | 31663 | 53029 | — |
| Output tokens per solve | 5634 | 4549 | 6719 | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 4 | 0 | 0 |
| model_candidates | 4 | 18820 | 47851 |
| usage_record | 4 | 0 | 0 |
| cache_lookup_problem | 4 | 0 | 0 |
| validate_select | 4 | 4 | 23 |
| cache_write | 4 | 0 | 0 |
| resolve | 4 | 0 | 1 |
| model_explanation | 4 | 5050 | 5471 |
| explanation | 4 | 5051 | 5475 |
| desmos_rescue | 2 | 18107 | 27436 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| condition-incomplete | 2 |
| list-shape | 1 |
| row-fails-to-insert | 1 |
| answer-state | 1 |
| hidden-derivation | 1 |
| extra-math-way | 1 |

Desmos rescues: applied 2.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 009-integer-list-coefficient-read | hard | 1/1 | integer-list-filter(gold)×1 | 0 |
| 016-tangent-line-parabola | hard | 1/1 | vertex-of-difference(gold)×1 | 0 |
| 036-moving-budget-inequality | representative | 1/1 | integer-list-filter(gold)×1 | 0 |
| 040-no-solution-parameter-k | representative | 0/1 | slider-condition(acceptable)×1 | 0 |
