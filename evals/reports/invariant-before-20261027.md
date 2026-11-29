# Benchmark: invariant-before-20261027

Configuration: `{"model":"gpt-6-luna","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"293ed448622c3686a7d1cf01"}`. 1 cases × 2 runs.


## Metrics

Runs: 2 (2 scored; representative 0, hard 2, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 100% | — | 100% | — |
| Recommended = gold strategy | 0% | — | 0% | — |
| Recommended = gold or acceptable | 0% | — | 0% | — |
| Recommended = bad strategy | 0% | — | 0% | — |
| Recommended = unlabeled strategy | 100% | — | 100% | — |
| Math-heavy default (math score ≥ 2) | 0% | — | 0% | — |
| Gold strategy listed (default or alternative) | 0% | — | 0% | — |
| Default is a Desmos way | 50% | — | 50% | — |
| Lists both a Desmos way and a math way | 50% | — | 50% | — |
| Only one method listed | 50% | — | 50% | — |
| Default fell back to generic (paper) math | 0% | — | 0% | — |
| Default cites a library strategy | 100% | — | 100% | — |
| Library miss (detected trick never tried) | 0% | — | 0% | — |
| Avg Desmos rows (default) | 1 | — | 1 | — |
| Avg manual-math score (default) | 1 | — | 1 | — |
| Avg hidden derivation (calculator defaults) | 1 | — | 1 | — |
| Avg methods listed | 1.5 | — | 1.5 | — |
| Avg distinct method families listed | 1.5 | — | 1.5 | — |
| Explanation rubric score (0–1) | 1 | — | 1 | — |
| Solver failure rate | 0% | — | 0% | — |
| Clarification rate | 0% | — | 0% | — |
| Validation retry rate | 50% | — | 50% | — |
| Desmos retry rate | 0% | — | 0% | — |
| Explanation fallback rate | 0% | — | 0% | — |
| Infrastructure failures (excluded) | 0% | — | 0% | — |
| Server methods ready (before browser verification) p50 (ms) | 7938 | — | 7938 | — |
| Server methods ready (before browser verification) p75 (ms) | 48613 | — | 48613 | — |
| Server methods ready (before browser verification) p95 (ms) | 48613 | — | 48613 | — |
| Complete p50 (ms) | 10997 | — | 10997 | — |
| Complete p95 (ms) | 51948 | — | 51948 | — |
| Output tokens per solve | 5469.5 | — | 5469.5 | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 2 | 0 | 0 |
| model_candidates | 2 | 7912 | 48588 |
| usage_record | 2 | 0 | 0 |
| cache_lookup_problem | 2 | 0 | 0 |
| validate_select | 2 | 12 | 18 |
| cache_write | 2 | 0 | 0 |
| resolve | 2 | 1 | 1 |
| model_explanation | 2 | 3052 | 3330 |
| explanation | 2 | 3059 | 3335 |
| desmos_rescue | 1 | 42202 | 42202 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| extra-math-way | 1 |

Desmos rescues: failed 1.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 100-user-original-constraint-invariant | hard | 2/2 | graph-raw(unlisted)×1, calculator-arithmetic(unlisted)×1 | 0 |
