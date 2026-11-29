# Benchmark: reliability-extra-after-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"2756305ce0839a8f478ef428"}`. 2 cases × 3 runs.
Compared with `reliability-extra-before-20261025` (prompt 1faa45a6ec83c20d67e8e657).

## Metrics

Runs: 6 (6 scored; representative 0, hard 6, gold 0).

| Metric | All | Δ all | Representative | Δ rep | Hard | Δ hard | Gold | Δ gold |
|---|---|---|---|---|---|---|---|---|
| Answer accuracy | 100% | 0 | — | — | 100% | 0 | — | — |
| Recommended = gold strategy | 66.7% | 0 | — | — | 66.7% | 0 | — | — |
| Recommended = gold or acceptable | 83.3% | -16.7 ✗ | — | — | 83.3% | -16.7 ✗ | — | — |
| Recommended = bad strategy | 0% | 0 | — | — | 0% | 0 | — | — |
| Recommended = unlabeled strategy | 16.7% | +16.7 ✗ | — | — | 16.7% | +16.7 ✗ | — | — |
| Math-heavy default (math score ≥ 2) | 0% | 0 | — | — | 0% | 0 | — | — |
| Gold strategy listed (default or alternative) | 100% | 0 | — | — | 100% | 0 | — | — |
| Default is a Desmos way | 100% | 0 | — | — | 100% | 0 | — | — |
| Lists both a Desmos way and a math way | 100% | 0 | — | — | 100% | 0 | — | — |
| Only one method listed | 0% | 0 | — | — | 0% | 0 | — | — |
| Default fell back to generic (paper) math | 0% | 0 | — | — | 0% | 0 | — | — |
| Default cites a library strategy | 100% | 0 | — | — | 100% | 0 | — | — |
| Library miss (detected trick never tried) | 0% | 0 | — | — | 0% | 0 | — | — |
| Avg Desmos rows (default) | 2.33 | -0.17 ✓ | — | — | 2.33 | -0.17 ✓ | — | — |
| Avg manual-math score (default) | 0 | 0 | — | — | 0 | 0 | — | — |
| Avg hidden derivation (calculator defaults) | 0 | 0 | — | — | 0 | 0 | — | — |
| Avg methods listed | 2.33 | 0 | — | — | 2.33 | 0 | — | — |
| Avg distinct method families listed | 2.17 | +0.17 ✓ | — | — | 2.17 | +0.17 ✓ | — | — |
| Explanation rubric score (0–1) | 0.94 | 0 | — | — | 0.94 | 0 | — | — |
| Solver failure rate | 0% | 0 | — | — | 0% | 0 | — | — |
| Clarification rate | 0% | 0 | — | — | 0% | 0 | — | — |
| Validation retry rate | 0% | 0 | — | — | 0% | 0 | — | — |
| Desmos retry rate | 0% | 0 | — | — | 0% | 0 | — | — |
| Explanation fallback rate | 0% | 0 | — | — | 0% | 0 | — | — |
| Infrastructure failures (excluded) | 0% | 0 | — | — | 0% | 0 | — | — |
| Server methods ready (before browser verification) p50 (ms) | 14091 | +2491 ✗ | — | — | 14091 | +2491 ✗ | — | — |
| Server methods ready (before browser verification) p75 (ms) | 14700 | +1448 ✗ | — | — | 14700 | +1448 ✗ | — | — |
| Server methods ready (before browser verification) p95 (ms) | 15902 | +1338 ✗ | — | — | 15902 | +1338 ✗ | — | — |
| Complete p50 (ms) | 14700 | +1923 ✗ | — | — | 14700 | +1923 ✗ | — | — |
| Complete p95 (ms) | 19081 | -53 ✓ | — | — | 19081 | -53 ✓ | — | — |
| Output tokens per solve | 2601 | +124 ✗ | — | — | 2601 | +124 ✗ | — | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 6 | 0 | 0 |
| model_candidates | 6 | 14060 | 15888 |
| usage_record | 6 | 0 | 0 |
| cache_lookup_problem | 6 | 0 | 0 |
| validate_select | 6 | 5 | 17 |
| cache_write | 6 | 0 | 0 |
| resolve | 6 | 1 | 2 |
| model_explanation | 3 | 3745 | 4881 |
| explanation | 6 | 1 | 4884 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| hidden-derivation | 2 |

Desmos rescues: none.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 004-factor-shared-zero-integer-slider | hard | 3/3 | identity-regression(unlisted)×1, shared-zero(gold)×1, integer-list-filter(acceptable)×1 | 0 |
| 087-hard-underdetermined-system-sum | hard | 3/3 | bracket-regression(gold)×3 | 0 |
