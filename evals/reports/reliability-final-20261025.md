# Benchmark: reliability-final-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"bc3a416b7a321ce132e80be8"}`. 8 cases × 3 runs.


## Metrics

Runs: 24 (24 scored; representative 3, hard 21, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 100% | 100% | 100% | — |
| Recommended = gold strategy | 83.3% | 0% | 95.2% | — |
| Recommended = gold or acceptable | 91.7% | 33.3% | 100% | — |
| Recommended = bad strategy | 0% | 0% | 0% | — |
| Recommended = unlabeled strategy | 8.3% | 66.7% | 0% | — |
| Math-heavy default (math score ≥ 2) | 12.5% | 0% | 14.3% | — |
| Gold strategy listed (default or alternative) | 87.5% | 0% | 100% | — |
| Default is a Desmos way | 95.8% | 66.7% | 100% | — |
| Lists both a Desmos way and a math way | 95.8% | 66.7% | 100% | — |
| Only one method listed | 4.2% | 33.3% | 0% | — |
| Default fell back to generic (paper) math | 0% | 0% | 0% | — |
| Default cites a library strategy | 58.3% | 66.7% | 57.1% | — |
| Library miss (detected trick never tried) | 0% | 0% | 0% | — |
| Avg Desmos rows (default) | 2.71 | 2.67 | 2.71 | — |
| Avg manual-math score (default) | 0.42 | 0.33 | 0.43 | — |
| Avg hidden derivation (calculator defaults) | 0.17 | 0.33 | 0.14 | — |
| Avg methods listed | 2.21 | 2 | 2.24 | — |
| Avg distinct method families listed | 2.04 | 2 | 2.05 | — |
| Explanation rubric score (0–1) | 0.88 | 0.94 | 0.87 | — |
| Solver failure rate | 0% | 0% | 0% | — |
| Clarification rate | 0% | 0% | 0% | — |
| Validation retry rate | 4.2% | 33.3% | 0% | — |
| Desmos retry rate | 0% | 0% | 0% | — |
| Explanation fallback rate | 0% | 0% | 0% | — |
| Infrastructure failures (excluded) | 0% | 0% | 0% | — |
| Server methods ready (before browser verification) p50 (ms) | 14283 | 18360 | 13430 | — |
| Server methods ready (before browser verification) p75 (ms) | 17932 | 52184 | 16060 | — |
| Server methods ready (before browser verification) p95 (ms) | 20300 | 52184 | 20061 | — |
| Complete p50 (ms) | 15979 | 22881 | 14895 | — |
| Complete p95 (ms) | 22881 | 57177 | 20061 | — |
| Output tokens per solve | 3031.79 | 6090 | 2594.9 | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 24 | 0 | 0 |
| model_candidates | 24 | 14279 | 20287 |
| usage_record | 24 | 0 | 0 |
| cache_lookup_problem | 24 | 0 | 0 |
| validate_select | 24 | 3 | 9 |
| cache_write | 24 | 0 | 0 |
| resolve | 24 | 0 | 3 |
| model_explanation | 12 | 3644 | 4991 |
| explanation | 24 | 1 | 4521 |
| desmos_rescue | 1 | 41764 | 41764 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| hidden-derivation | 2 |
| list-shape | 2 |
| extra-math-way | 1 |

Desmos rescues: applied 1.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 004-factor-shared-zero-integer-slider | hard | 3/3 | integer-list-filter(acceptable)×1, shared-zero(gold)×2 | 0 |
| 009-integer-list-coefficient-read | hard | 3/3 | integer-list-filter(gold)×3 | 0 |
| 079-hard-rational-identity-sum | hard | 3/3 | identity-regression(gold)×3 | 0 |
| 087-hard-underdetermined-system-sum | hard | 3/3 | bracket-regression(gold)×3 | 0 |
| 089-user-polynomial-identity-regression | hard | 3/3 | identity-regression(gold)×3 | 0 |
| 091-heldout-fixed-cubic-constraint | hard | 3/3 | parameter-regression(gold)×3 | 0 |
| 095-root-minimum-regression | hard | 3/3 | bracket-regression(gold)×3 | 0 |
| private/bedrock-homepage-77m | representative | 3/3 | graph-both-sides(unlisted)×1, slider-condition(unlisted)×1, calculator-arithmetic(acceptable)×1 | 0 |
