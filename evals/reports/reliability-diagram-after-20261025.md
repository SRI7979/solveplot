# Benchmark: reliability-diagram-after-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"5312d72358e011c327b67ff3"}`. 1 cases × 3 runs.


## Metrics

Runs: 3 (3 scored; representative 3, hard 0, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 100% | 100% | — | — |
| Recommended = gold strategy | 33.3% | 33.3% | — | — |
| Recommended = gold or acceptable | 33.3% | 33.3% | — | — |
| Recommended = bad strategy | 0% | 0% | — | — |
| Recommended = unlabeled strategy | 66.7% | 66.7% | — | — |
| Math-heavy default (math score ≥ 2) | 0% | 0% | — | — |
| Gold strategy listed (default or alternative) | 33.3% | 33.3% | — | — |
| Default is a Desmos way | 66.7% | 66.7% | — | — |
| Lists both a Desmos way and a math way | 66.7% | 66.7% | — | — |
| Only one method listed | 0% | 0% | — | — |
| Default fell back to generic (paper) math | 33.3% | 33.3% | — | — |
| Default cites a library strategy | 66.7% | 66.7% | — | — |
| Library miss (detected trick never tried) | 0% | 0% | — | — |
| Avg Desmos rows (default) | 4.33 | 4.33 | — | — |
| Avg manual-math score (default) | 0.33 | 0.33 | — | — |
| Avg hidden derivation (calculator defaults) | 0 | 0 | — | — |
| Avg methods listed | 2 | 2 | — | — |
| Avg distinct method families listed | 2 | 2 | — | — |
| Explanation rubric score (0–1) | 0.94 | 0.94 | — | — |
| Solver failure rate | 0% | 0% | — | — |
| Clarification rate | 0% | 0% | — | — |
| Validation retry rate | 33.3% | 33.3% | — | — |
| Desmos retry rate | 0% | 0% | — | — |
| Explanation fallback rate | 0% | 0% | — | — |
| Infrastructure failures (excluded) | 0% | 0% | — | — |
| Server methods ready (before browser verification) p50 (ms) | 24161 | 24161 | — | — |
| Server methods ready (before browser verification) p75 (ms) | 68288 | 68288 | — | — |
| Server methods ready (before browser verification) p95 (ms) | 68288 | 68288 | — | — |
| Complete p50 (ms) | 28032 | 28032 | — | — |
| Complete p95 (ms) | 71069 | 71069 | — | — |
| Output tokens per solve | 7092.67 | 7092.67 | — | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 3 | 0 | 0 |
| model_candidates | 3 | 24146 | 68272 |
| usage_record | 3 | 0 | 0 |
| cache_lookup_problem | 3 | 0 | 0 |
| validate_select | 3 | 4 | 18 |
| cache_write | 3 | 0 | 0 |
| resolve | 3 | 0 | 1 |
| model_explanation | 3 | 3869 | 4255 |
| explanation | 3 | 3871 | 4260 |
| desmos_rescue | 1 | 43474 | 43474 |

## Validation rejections

_No candidate was rejected._

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| private/bedrock-homepage-77m-explicit | representative | 3/3 | parameter-regression(gold)×1, slider-condition(unlisted)×1, direct-arithmetic(unlisted)×1 | 0 |
