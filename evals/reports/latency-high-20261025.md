# Benchmark: latency-high-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"high","serviceTier":"priority","promptConfigVersion":"e2dd136e493fafccc010bf48"}`. 8 cases × 2 runs.


## Metrics

Runs: 16 (3 scored; representative 8, hard 8, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 100% | 100% | 100% | — |
| Recommended = gold strategy | 100% | 100% | 100% | — |
| Recommended = gold or acceptable | 100% | 100% | 100% | — |
| Recommended = bad strategy | 0% | 0% | 0% | — |
| Recommended = unlabeled strategy | 0% | 0% | 0% | — |
| Math-heavy default (math score ≥ 2) | 0% | 0% | 0% | — |
| Gold strategy listed (default or alternative) | 100% | 100% | 100% | — |
| Default is a Desmos way | 100% | 100% | 100% | — |
| Lists both a Desmos way and a math way | 100% | 100% | 100% | — |
| Only one method listed | 0% | 0% | 0% | — |
| Default fell back to generic (paper) math | 0% | 0% | 0% | — |
| Default cites a library strategy | 100% | 100% | 100% | — |
| Library miss (detected trick never tried) | 0% | 0% | 0% | — |
| Avg Desmos rows (default) | 2.33 | 2 | 3 | — |
| Avg manual-math score (default) | 0 | 0 | 0 | — |
| Avg hidden derivation (calculator defaults) | 0 | 0 | 0 | — |
| Avg methods listed | 2 | 2 | 2 | — |
| Avg distinct method families listed | 2 | 2 | 2 | — |
| Explanation rubric score (0–1) | 0.89 | 0.83 | 1 | — |
| Solver failure rate | 0% | 0% | 0% | — |
| Clarification rate | 0% | 0% | 0% | — |
| Validation retry rate | 100% | 100% | 100% | — |
| Desmos retry rate | 0% | 0% | 0% | — |
| Explanation fallback rate | 33.3% | 50% | 0% | — |
| Infrastructure failures (excluded) | 81.3% | 75% | 87.5% | — |
| Time to first useful result p50 (ms) | 99128 | 99128 | 96899 | — |
| Time to first useful result p75 (ms) | 149790 | 149790 | 96899 | — |
| Time to first useful result p95 (ms) | 149790 | 149790 | 96899 | — |
| Complete p50 (ms) | 144490 | 144490 | 140580 | — |
| Complete p95 (ms) | 201695 | 201695 | 140580 | — |
| Output tokens per solve | 23874.33 | 23272 | 25079 | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 3 | 0 | 0 |
| model_candidates | 3 | 99120 | 149779 |
| cache_lookup_problem | 3 | 0 | 0 |
| validate_select | 3 | 8 | 27 |
| cache_write | 3 | 0 | 2 |
| resolve | 3 | 0 | 0 |
| model_explanation | 3 | 45360 | 51901 |
| explanation | 3 | 45362 | 51904 |

## Validation rejections

_No candidate was rejected._

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 006-identity-regression-r-plus-s | hard | 1/1 | identity-regression(gold)×1 | 1 |
| 032-linear-equation-fractions | representative | 0/0 | — | 2 |
| 033-linear-table-x-intercept | representative | 0/0 | — | 2 |
| 047-projectile-maximum-height | representative | 1/1 | vertex-read(gold)×1 | 1 |
| 051-identity-unknown-constants | representative | 1/1 | identity-regression(gold)×1 | 1 |
| 059-hard-exponential-two-points | hard | 0/0 | — | 2 |
| 079-hard-rational-identity-sum | hard | 0/0 | — | 2 |
| 088-hard-integer-expression-factor | hard | 0/0 | — | 2 |
