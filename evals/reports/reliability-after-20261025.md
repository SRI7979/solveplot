# Benchmark: reliability-after-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"2756305ce0839a8f478ef428"}`. 6 cases × 3 runs.
Compared with `reliability-before-20261025` (prompt 1faa45a6ec83c20d67e8e657).

## Metrics

Runs: 18 (18 scored; representative 3, hard 15, gold 0).

| Metric | All | Δ all | Representative | Δ rep | Hard | Δ hard | Gold | Δ gold |
|---|---|---|---|---|---|---|---|---|
| Answer accuracy | 94.4% | 0 | 66.7% | 0 | 100% | 0 | — | — |
| Recommended = gold strategy | 82.4% | +23.6 ✓ | 0% | 0 | 93.3% | +26.6 ✓ | — | — |
| Recommended = gold or acceptable | 94.1% | +17.6 ✓ | 100% | +100 ✓ | 93.3% | +6.6 ✓ | — | — |
| Recommended = bad strategy | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Recommended = unlabeled strategy | 5.9% | -17.6 ✓ | 0% | -100 ✓ | 6.7% | -6.6 ✓ | — | — |
| Math-heavy default (math score ≥ 2) | 17.6% | -5.9 ✓ | 0% | 0 | 20% | -6.7 ✓ | — | — |
| Gold strategy listed (default or alternative) | 88.2% | +23.5 ✓ | 0% | 0 | 100% | +26.7 ✓ | — | — |
| Default is a Desmos way | 88.2% | +5.8 ✓ | 0% | 0 | 100% | +6.7 ✓ | — | — |
| Lists both a Desmos way and a math way | 88.2% | +5.8 ✓ | 0% | 0 | 100% | +6.7 ✓ | — | — |
| Only one method listed | 11.8% | -5.8 ✓ | 100% | 0 | 0% | -6.7 ✓ | — | — |
| Default fell back to generic (paper) math | 0% | -17.6 ✓ | 0% | -100 ✓ | 0% | -6.7 ✓ | — | — |
| Default cites a library strategy | 47.1% | +5.9 ✓ | 100% | +100 ✓ | 40% | -6.7 ✗ | — | — |
| Library miss (detected trick never tried) | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Avg Desmos rows (default) | 2.59 | +0.35 ✗ | 1 | +1 ✗ | 2.8 | +0.27 ✗ | — | — |
| Avg manual-math score (default) | 0.65 | 0 | 1 | 0 | 0.6 | 0 | — | — |
| Avg hidden derivation (calculator defaults) | 0.29 | 0 | 1 | — | 0.2 | -0.09 ✓ | — | — |
| Avg methods listed | 2.06 | +0.18 ✓ | 1 | 0 | 2.2 | +0.2 ✓ | — | — |
| Avg distinct method families listed | 1.94 | +0.12 ✓ | 1 | 0 | 2.07 | +0.14 ✓ | — | — |
| Explanation rubric score (0–1) | 0.82 | 0 | 0.75 | -0.25 ✗ | 0.83 | +0.03 ✓ | — | — |
| Solver failure rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Clarification rate | 5.6% | 0 | 33.3% | 0 | 0% | 0 | — | — |
| Validation retry rate | 0% | -11.8 ✓ | 0% | -100 ✓ | 0% | 0 | — | — |
| Desmos retry rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Explanation fallback rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Infrastructure failures (excluded) | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Server methods ready (before browser verification) p50 (ms) | 11866 | -1386 ✓ | 16709 | -37875 ✓ | 11541 | -561 ✓ | — | — |
| Server methods ready (before browser verification) p75 (ms) | 13820 | -1651 ✓ | 21035 | -38281 ✓ | 13627 | -1409 ✓ | — | — |
| Server methods ready (before browser verification) p95 (ms) | 21035 | -38281 ✓ | 21035 | -38281 ✓ | 18517 | +1498 ✗ | — | — |
| Complete p50 (ms) | 14394 | -222 ✓ | 19264 | -38993 ✓ | 13821 | -331 ✓ | — | — |
| Complete p95 (ms) | 23681 | -38378 ✓ | 23681 | -38378 ✓ | 18518 | -2779 ✓ | — | — |
| Output tokens per solve | 2574.59 | -886.82 ✓ | 3719.5 | -7320 ✓ | 2421.93 | -29.07 ✓ | — | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 18 | 0 | 0 |
| model_candidates | 18 | 11533 | 21032 |
| usage_record | 18 | 0 | 0 |
| cache_lookup_problem | 17 | 0 | 0 |
| validate_select | 17 | 3 | 21 |
| cache_write | 17 | 0 | 0 |
| resolve | 17 | 1 | 5 |
| explanation | 17 | 1 | 6599 |
| model_explanation | 8 | 3666 | 6597 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| extra-math-way | 2 |
| list-shape | 1 |

Desmos rescues: none.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 009-integer-list-coefficient-read | hard | 3/3 | integer-list-filter(gold)×3 | 0 |
| 079-hard-rational-identity-sum | hard | 3/3 | bracket-regression(unlisted)×1, identity-regression(gold)×2 | 0 |
| 089-user-polynomial-identity-regression | hard | 3/3 | identity-regression(gold)×3 | 0 |
| 091-heldout-fixed-cubic-constraint | hard | 3/3 | parameter-regression(gold)×3 | 0 |
| 095-root-minimum-regression | hard | 3/3 | bracket-regression(gold)×3 | 0 |
| private/bedrock-homepage-77m | representative | 2/3 | calculator-arithmetic(acceptable)×2, clarification×1 | 0 |
