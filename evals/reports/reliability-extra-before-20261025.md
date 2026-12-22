# Benchmark: reliability-extra-before-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"1faa45a6ec83c20d67e8e657"}`. 2 cases × 3 runs.


## Metrics

Runs: 6 (6 scored; representative 0, hard 6, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 100% | — | 100% | — |
| Recommended = gold strategy | 66.7% | — | 66.7% | — |
| Recommended = gold or acceptable | 100% | — | 100% | — |
| Recommended = bad strategy | 0% | — | 0% | — |
| Recommended = unlabeled strategy | 0% | — | 0% | — |
| Math-heavy default (math score ≥ 2) | 0% | — | 0% | — |
| Gold strategy listed (default or alternative) | 100% | — | 100% | — |
| Default is a Desmos way | 100% | — | 100% | — |
| Lists both a Desmos way and a math way | 100% | — | 100% | — |
| Only one method listed | 0% | — | 0% | — |
| Default fell back to generic (paper) math | 0% | — | 0% | — |
| Default cites a library strategy | 100% | — | 100% | — |
| Library miss (detected trick never tried) | 0% | — | 0% | — |
| Avg Desmos rows (default) | 2.5 | — | 2.5 | — |
| Avg manual-math score (default) | 0 | — | 0 | — |
| Avg hidden derivation (calculator defaults) | 0 | — | 0 | — |
| Avg methods listed | 2.33 | — | 2.33 | — |
| Avg distinct method families listed | 2 | — | 2 | — |
| Explanation rubric score (0–1) | 0.94 | — | 0.94 | — |
| Solver failure rate | 0% | — | 0% | — |
| Clarification rate | 0% | — | 0% | — |
| Validation retry rate | 0% | — | 0% | — |
| Desmos retry rate | 0% | — | 0% | — |
| Explanation fallback rate | 0% | — | 0% | — |
| Infrastructure failures (excluded) | 0% | — | 0% | — |
| Server methods ready (before browser verification) p50 (ms) | 11600 | — | 11600 | — |
| Server methods ready (before browser verification) p75 (ms) | 13252 | — | 13252 | — |
| Server methods ready (before browser verification) p95 (ms) | 14564 | — | 14564 | — |
| Complete p50 (ms) | 12777 | — | 12777 | — |
| Complete p95 (ms) | 19134 | — | 19134 | — |
| Output tokens per solve | 2477 | — | 2477 | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 6 | 0 | 0 |
| model_candidates | 6 | 11582 | 14551 |
| usage_record | 6 | 0 | 0 |
| cache_lookup_problem | 6 | 0 | 0 |
| validate_select | 6 | 6 | 21 |
| cache_write | 6 | 0 | 0 |
| resolve | 6 | 1 | 3 |
| model_explanation | 3 | 4569 | 5222 |
| explanation | 6 | 1 | 5225 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| row-fails-to-insert | 1 |

Desmos rescues: none.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 004-factor-shared-zero-integer-slider | hard | 3/3 | shared-zero(gold)×1, integer-list-filter(acceptable)×2 | 0 |
| 087-hard-underdetermined-system-sum | hard | 3/3 | bracket-regression(gold)×3 | 0 |
