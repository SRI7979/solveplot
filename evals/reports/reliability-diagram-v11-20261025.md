# Benchmark: reliability-diagram-v11-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"ee563efbfc242288c94c00ce"}`. 1 cases × 3 runs.


## Metrics

Runs: 3 (3 scored; representative 3, hard 0, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 100% | 100% | — | — |
| Recommended = gold strategy | 0% | 0% | — | — |
| Recommended = gold or acceptable | 33.3% | 33.3% | — | — |
| Recommended = bad strategy | 0% | 0% | — | — |
| Recommended = unlabeled strategy | 66.7% | 66.7% | — | — |
| Math-heavy default (math score ≥ 2) | 0% | 0% | — | — |
| Gold strategy listed (default or alternative) | 0% | 0% | — | — |
| Default is a Desmos way | 33.3% | 33.3% | — | — |
| Lists both a Desmos way and a math way | 33.3% | 33.3% | — | — |
| Only one method listed | 33.3% | 33.3% | — | — |
| Default fell back to generic (paper) math | 33.3% | 33.3% | — | — |
| Default cites a library strategy | 33.3% | 33.3% | — | — |
| Library miss (detected trick never tried) | 0% | 0% | — | — |
| Avg Desmos rows (default) | 1.67 | 1.67 | — | — |
| Avg manual-math score (default) | 1 | 1 | — | — |
| Avg hidden derivation (calculator defaults) | 1 | 1 | — | — |
| Avg methods listed | 1.67 | 1.67 | — | — |
| Avg distinct method families listed | 1.67 | 1.67 | — | — |
| Explanation rubric score (0–1) | 0.89 | 0.89 | — | — |
| Solver failure rate | 0% | 0% | — | — |
| Clarification rate | 0% | 0% | — | — |
| Validation retry rate | 100% | 100% | — | — |
| Desmos retry rate | 0% | 0% | — | — |
| Explanation fallback rate | 0% | 0% | — | — |
| Infrastructure failures (excluded) | 0% | 0% | — | — |
| Server methods ready (before browser verification) p50 (ms) | 60593 | 60593 | — | — |
| Server methods ready (before browser verification) p75 (ms) | 65174 | 65174 | — | — |
| Server methods ready (before browser verification) p95 (ms) | 65174 | 65174 | — | — |
| Complete p50 (ms) | 65197 | 65197 | — | — |
| Complete p95 (ms) | 67937 | 67937 | — | — |
| Output tokens per solve | 11736 | 11736 | — | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 3 | 0 | 0 |
| model_candidates | 3 | 60564 | 65161 |
| usage_record | 3 | 0 | 0 |
| cache_lookup_problem | 3 | 0 | 0 |
| validate_select | 3 | 11 | 20 |
| desmos_rescue | 3 | 40803 | 44251 |
| cache_write | 3 | 0 | 0 |
| resolve | 3 | 0 | 3 |
| model_explanation | 3 | 2762 | 4601 |
| explanation | 3 | 2763 | 4603 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| extra-math-way | 3 |
| hidden-derivation | 2 |
| list-shape | 1 |

Desmos rescues: failed 1, applied 1, kept 1.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| private/bedrock-homepage-77m-explicit | representative | 3/3 | calculator-arithmetic(acceptable)×1, answer-choice-list(unlisted)×1, direct-arithmetic(unlisted)×1 | 0 |
