# Benchmark: latency-low-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","serviceTier":"priority","promptConfigVersion":"e2dd136e493fafccc010bf48"}`. 8 cases × 2 runs.


## Metrics

Runs: 16 (16 scored; representative 8, hard 8, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 100% | 100% | 100% | — |
| Recommended = gold strategy | 75% | 75% | 75% | — |
| Recommended = gold or acceptable | 87.5% | 100% | 75% | — |
| Recommended = bad strategy | 12.5% | 0% | 25% | — |
| Recommended = unlabeled strategy | 0% | 0% | 0% | — |
| Math-heavy default (math score ≥ 2) | 0% | 0% | 0% | — |
| Gold strategy listed (default or alternative) | 87.5% | 100% | 75% | — |
| Default is a Desmos way | 100% | 100% | 100% | — |
| Lists both a Desmos way and a math way | 100% | 100% | 100% | — |
| Only one method listed | 0% | 0% | 0% | — |
| Default fell back to generic (paper) math | 0% | 0% | 0% | — |
| Default cites a library strategy | 100% | 100% | 100% | — |
| Library miss (detected trick never tried) | 12.5% | 0% | 25% | — |
| Avg Desmos rows (default) | 2.81 | 2.25 | 3.38 | — |
| Avg manual-math score (default) | 0 | 0 | 0 | — |
| Avg hidden derivation (calculator defaults) | 0 | 0 | 0 | — |
| Avg methods listed | 2.19 | 2.38 | 2 | — |
| Avg distinct method families listed | 1.94 | 1.88 | 2 | — |
| Explanation rubric score (0–1) | 0.89 | 0.96 | 0.81 | — |
| Solver failure rate | 0% | 0% | 0% | — |
| Clarification rate | 0% | 0% | 0% | — |
| Validation retry rate | 6.3% | 12.5% | 0% | — |
| Desmos retry rate | 0% | 0% | 0% | — |
| Explanation fallback rate | 0% | 0% | 0% | — |
| Infrastructure failures (excluded) | 0% | 0% | 0% | — |
| Time to first useful result p50 (ms) | 11346 | 11122 | 11811 | — |
| Time to first useful result p75 (ms) | 13136 | 13136 | 12569 | — |
| Time to first useful result p95 (ms) | 37680 | 37680 | 16761 | — |
| Complete p50 (ms) | 15252 | 14506 | 16299 | — |
| Complete p95 (ms) | 41890 | 41890 | 30534 | — |
| Output tokens per solve | 3196.06 | 3201.25 | 3190.88 | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 16 | 0 | 0 |
| model_candidates | 16 | 11343 | 37670 |
| cache_lookup_problem | 16 | 0 | 0 |
| validate_select | 16 | 2 | 19 |
| cache_write | 16 | 0 | 1 |
| resolve | 16 | 0 | 1 |
| model_explanation | 16 | 4208 | 17963 |
| explanation | 16 | 4210 | 17965 |
| desmos_rescue | 1 | 23065 | 23065 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| hidden-derivation | 2 |
| duplicate-technique | 1 |
| extra-math-way | 1 |

Desmos rescues: applied 1.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 006-identity-regression-r-plus-s | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 032-linear-equation-fractions | representative | 2/2 | intercept-read(acceptable)×2 | 0 |
| 033-linear-table-x-intercept | representative | 2/2 | linear-regression(gold)×2 | 0 |
| 047-projectile-maximum-height | representative | 2/2 | vertex-read(gold)×2 | 0 |
| 051-identity-unknown-constants | representative | 2/2 | identity-regression(gold)×2 | 0 |
| 059-hard-exponential-two-points | hard | 2/2 | exponential-regression(gold)×2 | 0 |
| 079-hard-rational-identity-sum | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 088-hard-integer-expression-factor | hard | 2/2 | identity-regression(bad)×2 | 0 |
