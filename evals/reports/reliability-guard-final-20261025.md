# Benchmark: reliability-guard-final-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"ae73d3b46bcbb6f033a22d0a"}`. 8 cases × 3 runs.


## Metrics

Runs: 24 (24 scored; representative 3, hard 21, gold 0).

| Metric | All | Representative | Hard | Gold |
|---|---|---|---|---|
| Answer accuracy | 87.5% | 0% | 100% | — |
| Recommended = gold strategy | 81% | — | 81% | — |
| Recommended = gold or acceptable | 81% | — | 81% | — |
| Recommended = bad strategy | 0% | — | 0% | — |
| Recommended = unlabeled strategy | 19% | — | 19% | — |
| Math-heavy default (math score ≥ 2) | 14.3% | — | 14.3% | — |
| Gold strategy listed (default or alternative) | 100% | — | 100% | — |
| Default is a Desmos way | 100% | — | 100% | — |
| Lists both a Desmos way and a math way | 95.2% | — | 95.2% | — |
| Only one method listed | 4.8% | — | 4.8% | — |
| Default fell back to generic (paper) math | 0% | — | 0% | — |
| Default cites a library strategy | 61.9% | — | 61.9% | — |
| Library miss (detected trick never tried) | 0% | — | 0% | — |
| Avg Desmos rows (default) | 2.62 | — | 2.62 | — |
| Avg manual-math score (default) | 0.43 | — | 0.43 | — |
| Avg hidden derivation (calculator defaults) | 0.14 | — | 0.14 | — |
| Avg methods listed | 2.33 | — | 2.33 | — |
| Avg distinct method families listed | 2.14 | — | 2.14 | — |
| Explanation rubric score (0–1) | 0.92 | — | 0.92 | — |
| Solver failure rate | 0% | 0% | 0% | — |
| Clarification rate | 12.5% | 100% | 0% | — |
| Validation retry rate | 0% | — | 0% | — |
| Desmos retry rate | 0% | — | 0% | — |
| Explanation fallback rate | 0% | — | 0% | — |
| Infrastructure failures (excluded) | 0% | 0% | 0% | — |
| Server methods ready (before browser verification) p50 (ms) | 13818 | — | 13818 | — |
| Server methods ready (before browser verification) p75 (ms) | 14403 | — | 14403 | — |
| Server methods ready (before browser verification) p95 (ms) | 17996 | — | 17996 | — |
| Complete p50 (ms) | 14132 | — | 14132 | — |
| Complete p95 (ms) | 20701 | — | 20701 | — |
| Output tokens per solve | 2650.52 | — | 2650.52 | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 24 | 0 | 0 |
| model_candidates | 24 | 12445 | 17987 |
| usage_record | 24 | 0 | 0 |
| cache_lookup_problem | 21 | 0 | 0 |
| validate_select | 21 | 3 | 12 |
| cache_write | 21 | 0 | 0 |
| resolve | 21 | 1 | 3 |
| model_explanation | 10 | 3640 | 4299 |
| explanation | 21 | 1 | 4201 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| hidden-derivation | 2 |
| list-shape | 1 |

Desmos rescues: none.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 004-factor-shared-zero-integer-slider | hard | 3/3 | identity-regression(unlisted)×2, shared-zero(gold)×1 | 0 |
| 009-integer-list-coefficient-read | hard | 3/3 | integer-list-filter(gold)×2, identity-regression(unlisted)×1 | 0 |
| 079-hard-rational-identity-sum | hard | 3/3 | bracket-regression(unlisted)×1, identity-regression(gold)×2 | 0 |
| 087-hard-underdetermined-system-sum | hard | 3/3 | bracket-regression(gold)×3 | 0 |
| 089-user-polynomial-identity-regression | hard | 3/3 | identity-regression(gold)×3 | 0 |
| 091-heldout-fixed-cubic-constraint | hard | 3/3 | parameter-regression(gold)×3 | 0 |
| 095-root-minimum-regression | hard | 3/3 | bracket-regression(gold)×3 | 0 |
| private/bedrock-homepage-77m | representative | 0/3 | clarification×3 | 0 |
