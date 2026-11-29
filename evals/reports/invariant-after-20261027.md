# Benchmark: invariant-after-20261027

Configuration: `{"model":"gpt-6-luna","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"e2538cf926e76ffd1c27890d"}`. 1 cases × 2 runs.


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
| Lists both a Desmos way and a math way | 100% | — | 100% | — |
| Only one method listed | 0% | — | 0% | — |
| Default fell back to generic (paper) math | 0% | — | 0% | — |
| Default cites a library strategy | 0% | — | 0% | — |
| Library miss (detected trick never tried) | 0% | — | 0% | — |
| Avg Desmos rows (default) | 2 | — | 2 | — |
| Avg manual-math score (default) | 0 | — | 0 | — |
| Avg hidden derivation (calculator defaults) | 0 | — | 0 | — |
| Avg methods listed | 2 | — | 2 | — |
| Avg distinct method families listed | 2 | — | 2 | — |
| Explanation rubric score (0–1) | 0.83 | — | 0.83 | — |
| Solver failure rate | 0% | — | 0% | — |
| Clarification rate | 0% | — | 0% | — |
| Validation retry rate | 0% | — | 0% | — |
| Desmos retry rate | 0% | — | 0% | — |
| Explanation fallback rate | 0% | — | 0% | — |
| Infrastructure failures (excluded) | 0% | — | 0% | — |
| Server methods ready (before browser verification) p50 (ms) | 5711 | — | 5711 | — |
| Server methods ready (before browser verification) p75 (ms) | 7649 | — | 7649 | — |
| Server methods ready (before browser verification) p95 (ms) | 7649 | — | 7649 | — |
| Complete p50 (ms) | 5713 | — | 5713 | — |
| Complete p95 (ms) | 7650 | — | 7650 | — |
| Output tokens per solve | 1190 | — | 1190 | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 2 | 0 | 0 |
| model_candidates | 2 | 5673 | 7643 |
| usage_record | 2 | 0 | 1 |
| cache_lookup_problem | 2 | 0 | 0 |
| validate_select | 2 | 2 | 18 |
| cache_write | 2 | 0 | 0 |
| resolve | 2 | 1 | 4 |
| explanation | 2 | 1 | 2 |

## Validation rejections

_No candidate was rejected._

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 100-user-original-constraint-invariant | hard | 2/2 | parameter-regression(gold)×2 | 0 |
