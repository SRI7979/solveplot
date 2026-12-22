# Benchmark: latency-mini-low-040-verified-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","serviceTier":"priority","promptConfigVersion":"1ffe0d06cdb852cf42da4b15"}`. 1 cases × 1 runs.


## Metrics

Runs: 1 (1 scored; representative 1, hard 0, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 100% | 100% | — | — |
| Recommended = gold strategy | 0% | 0% | — | — |
| Recommended = gold or acceptable | 100% | 100% | — | — |
| Recommended = bad strategy | 0% | 0% | — | — |
| Recommended = unlabeled strategy | 0% | 0% | — | — |
| Math-heavy default (math score ≥ 2) | 0% | 0% | — | — |
| Gold strategy listed (default or alternative) | 0% | 0% | — | — |
| Default is a Desmos way | 100% | 100% | — | — |
| Lists both a Desmos way and a math way | 0% | 0% | — | — |
| Only one method listed | 100% | 100% | — | — |
| Default fell back to generic (paper) math | 0% | 0% | — | — |
| Default cites a library strategy | 100% | 100% | — | — |
| Library miss (detected trick never tried) | 0% | 0% | — | — |
| Avg Desmos rows (default) | 3 | 3 | — | — |
| Avg manual-math score (default) | 0 | 0 | — | — |
| Avg hidden derivation (calculator defaults) | 0 | 0 | — | — |
| Avg methods listed | 1 | 1 | — | — |
| Avg distinct method families listed | 1 | 1 | — | — |
| Explanation rubric score (0–1) | 1 | 1 | — | — |
| Solver failure rate | 0% | 0% | — | — |
| Clarification rate | 0% | 0% | — | — |
| Validation retry rate | 0% | 0% | — | — |
| Desmos retry rate | 0% | 0% | — | — |
| Explanation fallback rate | 0% | 0% | — | — |
| Infrastructure failures (excluded) | 0% | 0% | — | — |
| Time to first useful result p50 (ms) | 15751 | 15751 | — | — |
| Time to first useful result p75 (ms) | 15751 | 15751 | — | — |
| Time to first useful result p95 (ms) | 15751 | 15751 | — | — |
| Complete p50 (ms) | 18993 | 18993 | — | — |
| Complete p95 (ms) | 18993 | 18993 | — | — |
| Output tokens per solve | 3240 | 3240 | — | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 1 | 0 | 0 |
| model_candidates | 1 | 15728 | 15728 |
| usage_record | 1 | 0 | 0 |
| cache_lookup_problem | 1 | 0 | 0 |
| validate_select | 1 | 20 | 20 |
| cache_write | 1 | 0 | 0 |
| resolve | 1 | 1 | 1 |
| model_explanation | 1 | 3239 | 3239 |
| explanation | 1 | 3242 | 3242 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| condition-incomplete | 2 |

Desmos rescues: none.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 040-no-solution-parameter-k | representative | 1/1 | slider-condition(acceptable)×1 | 0 |
