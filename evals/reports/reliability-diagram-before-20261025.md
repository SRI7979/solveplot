# Benchmark: reliability-diagram-before-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"1faa45a6ec83c20d67e8e657"}`. 1 cases × 3 runs.


## Metrics

Runs: 3 (3 scored; representative 3, hard 0, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 100% | 100% | — | — |
| Recommended = gold strategy | 0% | 0% | — | — |
| Recommended = gold or acceptable | 33.3% | 33.3% | — | — |
| Recommended = bad strategy | 0% | 0% | — | — |
| Recommended = unlabeled strategy | 66.7% | 66.7% | — | — |
| Math-heavy default (math score ≥ 2) | 66.7% | 66.7% | — | — |
| Gold strategy listed (default or alternative) | 0% | 0% | — | — |
| Default is a Desmos way | 33.3% | 33.3% | — | — |
| Lists both a Desmos way and a math way | 33.3% | 33.3% | — | — |
| Only one method listed | 66.7% | 66.7% | — | — |
| Default fell back to generic (paper) math | 66.7% | 66.7% | — | — |
| Default cites a library strategy | 33.3% | 33.3% | — | — |
| Library miss (detected trick never tried) | 0% | 0% | — | — |
| Avg Desmos rows (default) | 0.67 | 0.67 | — | — |
| Avg manual-math score (default) | 1.67 | 1.67 | — | — |
| Avg hidden derivation (calculator defaults) | 0 | 0 | — | — |
| Avg methods listed | 1.33 | 1.33 | — | — |
| Avg distinct method families listed | 1.33 | 1.33 | — | — |
| Explanation rubric score (0–1) | 1 | 1 | — | — |
| Solver failure rate | 0% | 0% | — | — |
| Clarification rate | 0% | 0% | — | — |
| Validation retry rate | 66.7% | 66.7% | — | — |
| Desmos retry rate | 0% | 0% | — | — |
| Explanation fallback rate | 0% | 0% | — | — |
| Infrastructure failures (excluded) | 0% | 0% | — | — |
| Server methods ready (before browser verification) p50 (ms) | 61615 | 61615 | — | — |
| Server methods ready (before browser verification) p75 (ms) | 76894 | 76894 | — | — |
| Server methods ready (before browser verification) p95 (ms) | 76894 | 76894 | — | — |
| Complete p50 (ms) | 64505 | 64505 | — | — |
| Complete p95 (ms) | 82120 | 82120 | — | — |
| Output tokens per solve | 10541 | 10541 | — | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 3 | 0 | 0 |
| model_candidates | 3 | 61583 | 76886 |
| usage_record | 3 | 0 | 0 |
| cache_lookup_problem | 3 | 0 | 0 |
| validate_select | 3 | 12 | 20 |
| desmos_rescue | 2 | 43568 | 44310 |
| cache_write | 3 | 0 | 0 |
| resolve | 3 | 0 | 1 |
| model_explanation | 3 | 4031 | 5225 |
| explanation | 3 | 4034 | 5226 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| extra-math-way | 2 |
| hidden-derivation | 1 |

Desmos rescues: failed 2.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| private/bedrock-homepage-77m-explicit | representative | 3/3 | direct-arithmetic(unlisted)×2, bracket-regression(acceptable)×1 | 0 |
