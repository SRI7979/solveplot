# Benchmark: weaponized-before-20261027

> Interpretation: mixed diagnostic, not a pristine baseline. Earlier bundled instructions/selection read the updated runtime strategy library. See [measurement boundaries](../../docs/solver-weaponized-philosophy-2026-10-27.md#live-diagnostic-and-budget-limitation).

Configuration: `{"model":"gpt-6-luna","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"21dab72f6eeaef27c9f83735"}`. 1 cases × 2 runs.


## Metrics

Runs: 2 (2 scored; representative 0, hard 2, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 100% | — | 100% | — |
| Recommended = gold strategy | 100% | — | 100% | — |
| Recommended = gold or acceptable | 100% | — | 100% | — |
| Recommended = bad strategy | 0% | — | 0% | — |
| Recommended = unlabeled strategy | 0% | — | 0% | — |
| Math-heavy default (math score ≥ 2) | 0% | — | 0% | — |
| Gold strategy listed (default or alternative) | 100% | — | 100% | — |
| Default is a Desmos way | 100% | — | 100% | — |
| Lists both a Desmos way and a math way | 0% | — | 0% | — |
| Only one method listed | 100% | — | 100% | — |
| Default fell back to generic (paper) math | 0% | — | 0% | — |
| Default cites a library strategy | 100% | — | 100% | — |
| Library miss (detected trick never tried) | 0% | — | 0% | — |
| Avg Desmos rows (default) | 3 | — | 3 | — |
| Avg manual-math score (default) | 0 | — | 0 | — |
| Avg hidden derivation (calculator defaults) | 0 | — | 0 | — |
| Avg methods listed | 1 | — | 1 | — |
| Avg distinct method families listed | 1 | — | 1 | — |
| Explanation rubric score (0–1) | 0.67 | — | 0.67 | — |
| Solver failure rate | 0% | — | 0% | — |
| Clarification rate | 0% | — | 0% | — |
| Validation retry rate | 0% | — | 0% | — |
| Desmos retry rate | 0% | — | 0% | — |
| Explanation fallback rate | 0% | — | 0% | — |
| Infrastructure failures (excluded) | 0% | — | 0% | — |
| Server methods ready (before browser verification) p50 (ms) | 5823 | — | 5823 | — |
| Server methods ready (before browser verification) p75 (ms) | 9913 | — | 9913 | — |
| Server methods ready (before browser verification) p95 (ms) | 9913 | — | 9913 | — |
| Complete p50 (ms) | 9448 | — | 9448 | — |
| Complete p95 (ms) | 13253 | — | 13253 | — |
| Output tokens per solve | 1514 | — | 1514 | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 2 | 0 | 0 |
| model_candidates | 2 | 5808 | 9878 |
| usage_record | 2 | 0 | 0 |
| cache_lookup_problem | 2 | 0 | 0 |
| validate_select | 2 | 10 | 21 |
| cache_write | 2 | 0 | 0 |
| resolve | 2 | 1 | 2 |
| model_explanation | 2 | 3333 | 3619 |
| explanation | 2 | 3341 | 3625 |

## Validation rejections

_No candidate was rejected._

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 101-user-coefficient-sum-identity | hard | 2/2 | identity-regression(gold)×2 | 0 |
