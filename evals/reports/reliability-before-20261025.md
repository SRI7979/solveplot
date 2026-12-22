# Benchmark: reliability-before-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"1faa45a6ec83c20d67e8e657"}`. 6 cases × 3 runs.


## Metrics

Runs: 18 (18 scored; representative 3, hard 15, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 94.4% | 66.7% | 100% | — |
| Recommended = gold strategy | 58.8% | 0% | 66.7% | — |
| Recommended = gold or acceptable | 76.5% | 0% | 86.7% | — |
| Recommended = bad strategy | 0% | 0% | 0% | — |
| Recommended = unlabeled strategy | 23.5% | 100% | 13.3% | — |
| Math-heavy default (math score ≥ 2) | 23.5% | 0% | 26.7% | — |
| Gold strategy listed (default or alternative) | 64.7% | 0% | 73.3% | — |
| Default is a Desmos way | 82.4% | 0% | 93.3% | — |
| Lists both a Desmos way and a math way | 82.4% | 0% | 93.3% | — |
| Only one method listed | 17.6% | 100% | 6.7% | — |
| Default fell back to generic (paper) math | 17.6% | 100% | 6.7% | — |
| Default cites a library strategy | 41.2% | 0% | 46.7% | — |
| Library miss (detected trick never tried) | 0% | 0% | 0% | — |
| Avg Desmos rows (default) | 2.24 | 0 | 2.53 | — |
| Avg manual-math score (default) | 0.65 | 1 | 0.6 | — |
| Avg hidden derivation (calculator defaults) | 0.29 | — | 0.29 | — |
| Avg methods listed | 1.88 | 1 | 2 | — |
| Avg distinct method families listed | 1.82 | 1 | 1.93 | — |
| Explanation rubric score (0–1) | 0.82 | 1 | 0.8 | — |
| Solver failure rate | 0% | 0% | 0% | — |
| Clarification rate | 5.6% | 33.3% | 0% | — |
| Validation retry rate | 11.8% | 100% | 0% | — |
| Desmos retry rate | 0% | 0% | 0% | — |
| Explanation fallback rate | 0% | 0% | 0% | — |
| Infrastructure failures (excluded) | 0% | 0% | 0% | — |
| Server methods ready (before browser verification) p50 (ms) | 13252 | 54584 | 12102 | — |
| Server methods ready (before browser verification) p75 (ms) | 15471 | 59316 | 15036 | — |
| Server methods ready (before browser verification) p95 (ms) | 59316 | 59316 | 17019 | — |
| Complete p50 (ms) | 14616 | 58257 | 14152 | — |
| Complete p95 (ms) | 62059 | 62059 | 21297 | — |
| Output tokens per solve | 3461.41 | 11039.5 | 2451 | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 18 | 0 | 0 |
| model_candidates | 18 | 12092 | 59310 |
| usage_record | 18 | 0 | 0 |
| cache_lookup_problem | 17 | 0 | 0 |
| validate_select | 17 | 3 | 21 |
| cache_write | 17 | 0 | 0 |
| resolve | 17 | 1 | 3 |
| model_explanation | 10 | 3711 | 4885 |
| explanation | 17 | 3421 | 4890 |
| desmos_rescue | 2 | 42895 | 43219 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| extra-math-way | 2 |
| hidden-derivation | 1 |
| answer-consistency | 1 |
| row-fails-to-insert | 1 |

Desmos rescues: failed 2.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 009-integer-list-coefficient-read | hard | 3/3 | translate-the-words(unlisted)×1, integer-list-filter(gold)×2 | 0 |
| 079-hard-rational-identity-sum | hard | 3/3 | identity-regression(gold)×2, bracket-regression(unlisted)×1 | 0 |
| 089-user-polynomial-identity-regression | hard | 3/3 | identity-regression(gold)×3 | 0 |
| 091-heldout-fixed-cubic-constraint | hard | 3/3 | parameter-regression(gold)×3 | 0 |
| 095-root-minimum-regression | hard | 3/3 | function-evaluation(acceptable)×3 | 0 |
| private/bedrock-homepage-77m | representative | 2/3 | direct-arithmetic(unlisted)×2, clarification×1 | 0 |
