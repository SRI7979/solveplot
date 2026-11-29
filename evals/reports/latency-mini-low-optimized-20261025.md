# Benchmark: latency-mini-low-optimized-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","serviceTier":"priority","promptConfigVersion":"1ffe0d06cdb852cf42da4b15"}`. 8 cases × 2 runs.


## Metrics

Runs: 16 (16 scored; representative 8, hard 8, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 100% | 100% | 100% | — |
| Recommended = gold strategy | 75% | 75% | 75% | — |
| Recommended = gold or acceptable | 87.5% | 100% | 75% | — |
| Recommended = bad strategy | 0% | 0% | 0% | — |
| Recommended = unlabeled strategy | 12.5% | 0% | 25% | — |
| Math-heavy default (math score ≥ 2) | 12.5% | 0% | 25% | — |
| Gold strategy listed (default or alternative) | 87.5% | 100% | 75% | — |
| Default is a Desmos way | 87.5% | 100% | 75% | — |
| Lists both a Desmos way and a math way | 87.5% | 100% | 75% | — |
| Only one method listed | 12.5% | 0% | 25% | — |
| Default fell back to generic (paper) math | 12.5% | 0% | 25% | — |
| Default cites a library strategy | 87.5% | 100% | 75% | — |
| Library miss (detected trick never tried) | 12.5% | 0% | 25% | — |
| Avg Desmos rows (default) | 2.44 | 2.25 | 2.63 | — |
| Avg manual-math score (default) | 0.25 | 0 | 0.5 | — |
| Avg hidden derivation (calculator defaults) | 0 | 0 | 0 | — |
| Avg methods listed | 2.19 | 2.5 | 1.88 | — |
| Avg distinct method families listed | 1.88 | 2 | 1.75 | — |
| Explanation rubric score (0–1) | 0.96 | 0.98 | 0.94 | — |
| Solver failure rate | 0% | 0% | 0% | — |
| Clarification rate | 0% | 0% | 0% | — |
| Validation retry rate | 0% | 0% | 0% | — |
| Desmos retry rate | 0% | 0% | 0% | — |
| Explanation fallback rate | 0% | 0% | 0% | — |
| Infrastructure failures (excluded) | 0% | 0% | 0% | — |
| Time to first useful result p50 (ms) | 12490 | 12526 | 11785 | — |
| Time to first useful result p75 (ms) | 14186 | 14087 | 14186 | — |
| Time to first useful result p95 (ms) | 19367 | 16980 | 19367 | — |
| Complete p50 (ms) | 15642 | 15642 | 15066 | — |
| Complete p95 (ms) | 23246 | 20373 | 23246 | — |
| Output tokens per solve | 2811.56 | 2737.75 | 2885.38 | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 16 | 0 | 0 |
| model_candidates | 16 | 12487 | 19364 |
| usage_record | 16 | 0 | 0 |
| cache_lookup_problem | 16 | 0 | 0 |
| validate_select | 16 | 2 | 19 |
| cache_write | 16 | 0 | 1 |
| resolve | 16 | 0 | 1 |
| model_explanation | 16 | 3613 | 4649 |
| explanation | 16 | 3614 | 4651 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| unproven-universal | 3 |
| duplicate-technique | 1 |

Desmos rescues: none.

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
| 088-hard-integer-expression-factor | hard | 2/2 | substitution(unlisted)×2 | 0 |
