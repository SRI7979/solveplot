# Benchmark: discovery-final-off-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"off","serviceTier":"priority","promptConfigVersion":"db0dd20cb3c5c9e7d4068f16"}`. 16 cases × 2 runs.
Compared with `discovery-baseline-20261025` (prompt 1ffe0d06cdb852cf42da4b15).

## Metrics

Runs: 32 (32 scored; representative 6, hard 26, gold 0).

| Metric | All | Δ all | Representative | Δ rep | Hard | Δ hard | Gold | Δ gold |
|---|---|---|---|---|---|---|---|---|
| Answer accuracy | 100% | 0 | 100% | 0 | 100% | 0 | — | — |
| Recommended = gold strategy | 59.4% | +21.9 ✓ | 33.3% | 0 | 65.4% | +26.9 ✓ | — | — |
| Recommended = gold or acceptable | 81.3% | +21.9 ✓ | 100% | 0 | 76.9% | +26.9 ✓ | — | — |
| Recommended = bad strategy | 0% | -3.1 ✓ | 0% | 0 | 0% | -3.8 ✓ | — | — |
| Recommended = unlabeled strategy | 18.8% | -18.7 ✓ | 0% | 0 | 23.1% | -23.1 ✓ | — | — |
| Math-heavy default (math score ≥ 2) | 12.5% | +3.1 ✗ | 0% | 0 | 15.4% | +3.9 ✗ | — | — |
| Gold strategy listed (default or alternative) | 75% | +18.7 ✓ | 66.7% | 0 | 76.9% | +23.1 ✓ | — | — |
| Default is a Desmos way | 93.8% | +3.2 ✓ | 100% | 0 | 92.3% | +3.8 ✓ | — | — |
| Lists both a Desmos way and a math way | 90.6% | +6.2 ✓ | 83.3% | 0 | 92.3% | +7.7 ✓ | — | — |
| Only one method listed | 9.4% | -6.2 ✓ | 16.7% | 0 | 7.7% | -7.7 ✓ | — | — |
| Default fell back to generic (paper) math | 6.3% | -3.1 ✓ | 0% | 0 | 7.7% | -3.8 ✓ | — | — |
| Default cites a library strategy | 65.6% | -21.9 ✗ | 100% | 0 | 57.7% | -26.9 ✗ | — | — |
| Library miss (detected trick never tried) | 6.3% | 0 | 0% | 0 | 7.7% | 0 | — | — |
| Avg Desmos rows (default) | 2.56 | -0.07 ✓ | 2.17 | -0.16 ✓ | 2.65 | -0.04 ✓ | — | — |
| Avg manual-math score (default) | 0.25 | -0.03 ✓ | 0 | 0 | 0.31 | -0.04 ✓ | — | — |
| Avg hidden derivation (calculator defaults) | 0.07 | 0 | 0 | 0 | 0.08 | -0.01 ✓ | — | — |
| Avg methods listed | 2.22 | 0 | 2.17 | -0.16 ✗ | 2.23 | +0.04 ✓ | — | — |
| Avg distinct method families listed | 2 | +0.09 ✓ | 1.83 | 0 | 2.04 | +0.12 ✓ | — | — |
| Explanation rubric score (0–1) | 0.87 | -0.01 ✗ | 0.89 | -0.03 ✗ | 0.87 | 0 | — | — |
| Solver failure rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Clarification rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Validation retry rate | 6.3% | 0 | 16.7% | +16.7 ✗ | 3.8% | -3.9 ✓ | — | — |
| Desmos retry rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Explanation fallback rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Infrastructure failures (excluded) | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Server methods ready (before browser verification) p50 (ms) | 11865 | -2629 ✓ | 9960 | -3811 ✓ | 12167 | -2569 ✓ | — | — |
| Server methods ready (before browser verification) p75 (ms) | 14642 | -1397 ✓ | 15964 | +2077 ✗ | 14642 | -2257 ✓ | — | — |
| Server methods ready (before browser verification) p95 (ms) | 44176 | +8931 ✗ | 44176 | +29682 ✗ | 19456 | -15789 ✓ | — | — |
| Complete p50 (ms) | 15071 | -3349 ✓ | 15067 | -2415 ✓ | 15117 | -3876 ✓ | — | — |
| Complete p95 (ms) | 50567 | +11189 ✗ | 50567 | +31375 ✗ | 23918 | -15460 ✓ | — | — |
| Output tokens per solve | 2967.84 | -252.91 ✓ | 3722.5 | +1177 ✗ | 2793.69 | -582.89 ✓ | — | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 32 | 0 | 0 |
| model_candidates | 32 | 11864 | 44169 |
| usage_record | 32 | 0 | 0 |
| cache_lookup_problem | 32 | 0 | 0 |
| validate_select | 32 | 2 | 17 |
| cache_write | 32 | 0 | 0 |
| resolve | 32 | 0 | 3 |
| model_explanation | 22 | 3960 | 6117 |
| explanation | 32 | 3405 | 6119 |
| desmos_rescue | 1 | 32561 | 32561 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| condition-incomplete | 3 |
| unproven-universal | 2 |
| row-fails-to-insert | 1 |
| answer-state | 1 |
| hidden-derivation | 1 |

Desmos rescues: applied 1.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 001-quadratic-three-points | hard | 2/2 | parameter-regression(unlisted)×1, three-point-regression(gold)×1 | 0 |
| 009-integer-list-coefficient-read | hard | 2/2 | integer-list-filter(gold)×2 | 0 |
| 016-tangent-line-parabola | hard | 2/2 | derivative-regression(acceptable)×1, vertex-of-difference(gold)×1 | 0 |
| 032-linear-equation-fractions | representative | 2/2 | intercept-read(acceptable)×2 | 0 |
| 040-no-solution-parameter-k | representative | 2/2 | slider-condition(acceptable)×2 | 0 |
| 051-identity-unknown-constants | representative | 2/2 | identity-regression(gold)×2 | 0 |
| 079-hard-rational-identity-sum | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 085-hard-rational-table-regression | hard | 2/2 | three-point-regression(acceptable)×1, bracket-regression(acceptable)×1 | 0 |
| 087-hard-underdetermined-system-sum | hard | 2/2 | bracket-regression(gold)×2 | 0 |
| 088-hard-integer-expression-factor | hard | 2/2 | substitution(unlisted)×2 | 0 |
| 089-user-polynomial-identity-regression | hard | 2/2 | bracket-regression(unlisted)×1, identity-regression(gold)×1 | 0 |
| 090-user-radical-roots-regression | hard | 2/2 | bracket-regression(gold)×2 | 0 |
| 091-heldout-fixed-cubic-constraint | hard | 2/2 | parameter-regression(gold)×2 | 0 |
| 092-heldout-polynomial-identity-regression | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 093-heldout-radical-roots-regression | hard | 2/2 | bracket-regression(gold)×2 | 0 |
| 094-heldout-noninvariant-constraint | hard | 2/2 | graph-both-sides(unlisted)×1, slider-condition(unlisted)×1 | 0 |
