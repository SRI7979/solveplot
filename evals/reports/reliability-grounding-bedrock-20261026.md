# Benchmark: reliability-grounding-bedrock-20261026

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"e6c2f6f7025d85b503117550"}`. 1 cases × 1 runs.


## Metrics

Runs: 1 (1 scored; representative 1, hard 0, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 0% | 0% | — | — |
| Recommended = gold strategy | 0% | 0% | — | — |
| Recommended = gold or acceptable | 0% | 0% | — | — |
| Recommended = bad strategy | 0% | 0% | — | — |
| Recommended = unlabeled strategy | 100% | 100% | — | — |
| Math-heavy default (math score ≥ 2) | 0% | 0% | — | — |
| Gold strategy listed (default or alternative) | 0% | 0% | — | — |
| Default is a Desmos way | 100% | 100% | — | — |
| Lists both a Desmos way and a math way | 100% | 100% | — | — |
| Only one method listed | 0% | 0% | — | — |
| Default fell back to generic (paper) math | 0% | 0% | — | — |
| Default cites a library strategy | 100% | 100% | — | — |
| Library miss (detected trick never tried) | 0% | 0% | — | — |
| Avg Desmos rows (default) | 2 | 2 | — | — |
| Avg manual-math score (default) | 0 | 0 | — | — |
| Avg hidden derivation (calculator defaults) | 0 | 0 | — | — |
| Avg methods listed | 2 | 2 | — | — |
| Avg distinct method families listed | 2 | 2 | — | — |
| Explanation rubric score (0–1) | 0.83 | 0.83 | — | — |
| Solver failure rate | 0% | 0% | — | — |
| Clarification rate | 0% | 0% | — | — |
| Validation retry rate | 0% | 0% | — | — |
| Desmos retry rate | 0% | 0% | — | — |
| Explanation fallback rate | 0% | 0% | — | — |
| Infrastructure failures (excluded) | 0% | 0% | — | — |
| Server methods ready (before browser verification) p50 (ms) | 16065 | 16065 | — | — |
| Server methods ready (before browser verification) p75 (ms) | 16065 | 16065 | — | — |
| Server methods ready (before browser verification) p95 (ms) | 16065 | 16065 | — | — |
| Complete p50 (ms) | 20097 | 20097 | — | — |
| Complete p95 (ms) | 20097 | 20097 | — | — |
| Output tokens per solve | 3157 | 3157 | — | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 1 | 0 | 0 |
| model_candidates | 1 | 16032 | 16032 |
| usage_record | 1 | 0 | 0 |
| cache_lookup_problem | 1 | 0 | 0 |
| validate_select | 1 | 21 | 21 |
| cache_write | 1 | 0 | 0 |
| resolve | 1 | 1 | 1 |
| model_explanation | 1 | 4024 | 4024 |
| explanation | 1 | 4032 | 4032 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| list-shape | 1 |

Desmos rescues: none.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| private/bedrock-homepage-77m-explicit | representative | 0/1 | graph-both-sides(unlisted)×1 | 0 |
