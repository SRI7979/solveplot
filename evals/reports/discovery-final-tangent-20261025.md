# Benchmark: discovery-final-tangent-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"21c858cd1cad437efdf67d50"}`. 16 cases × 2 runs.
Compared with `discovery-baseline-20261025` (prompt 1ffe0d06cdb852cf42da4b15).

## Metrics

Runs: 32 (32 scored; representative 6, hard 26, gold 0).

| Metric | All | Δ all | Representative | Δ rep | Hard | Δ hard | Gold | Δ gold |
|---|---|---|---|---|---|---|---|---|
| Answer accuracy | 100% | 0 | 100% | 0 | 100% | 0 | — | — |
| Recommended = gold strategy | 71.9% | +34.4 ✓ | 33.3% | 0 | 80.8% | +42.3 ✓ | — | — |
| Recommended = gold or acceptable | 87.5% | +28.1 ✓ | 100% | 0 | 84.6% | +34.6 ✓ | — | — |
| Recommended = bad strategy | 0% | -3.1 ✓ | 0% | 0 | 0% | -3.8 ✓ | — | — |
| Recommended = unlabeled strategy | 12.5% | -25 ✓ | 0% | 0 | 15.4% | -30.8 ✓ | — | — |
| Math-heavy default (math score ≥ 2) | 9.4% | 0 | 0% | 0 | 11.5% | 0 | — | — |
| Gold strategy listed (default or alternative) | 78.1% | +21.8 ✓ | 66.7% | 0 | 80.8% | +27 ✓ | — | — |
| Default is a Desmos way | 96.9% | +6.3 ✓ | 100% | 0 | 96.2% | +7.7 ✓ | — | — |
| Lists both a Desmos way and a math way | 90.6% | +6.2 ✓ | 66.7% | -16.6 ✗ | 96.2% | +11.6 ✓ | — | — |
| Only one method listed | 9.4% | -6.2 ✓ | 33.3% | +16.6 ✗ | 3.8% | -11.6 ✓ | — | — |
| Default fell back to generic (paper) math | 3.1% | -6.3 ✓ | 0% | 0 | 3.8% | -7.7 ✓ | — | — |
| Default cites a library strategy | 65.6% | -21.9 ✗ | 100% | 0 | 57.7% | -26.9 ✗ | — | — |
| Library miss (detected trick never tried) | 6.3% | 0 | 0% | 0 | 7.7% | 0 | — | — |
| Avg Desmos rows (default) | 3.06 | +0.43 ✗ | 2.33 | 0 | 3.23 | +0.54 ✗ | — | — |
| Avg manual-math score (default) | 0.22 | -0.06 ✓ | 0 | 0 | 0.27 | -0.08 ✓ | — | — |
| Avg hidden derivation (calculator defaults) | 0.06 | -0.01 ✓ | 0 | 0 | 0.08 | -0.01 ✓ | — | — |
| Avg methods listed | 2 | -0.22 ✗ | 2 | -0.33 ✗ | 2 | -0.19 ✗ | — | — |
| Avg distinct method families listed | 1.94 | +0.03 ✓ | 1.67 | -0.16 ✗ | 2 | +0.08 ✓ | — | — |
| Explanation rubric score (0–1) | 0.87 | -0.01 ✗ | 0.92 | 0 | 0.86 | -0.01 ✗ | — | — |
| Solver failure rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Clarification rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Validation retry rate | 3.1% | -3.2 ✓ | 0% | 0 | 3.8% | -3.9 ✓ | — | — |
| Desmos retry rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Explanation fallback rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Infrastructure failures (excluded) | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Server methods ready (before browser verification) p50 (ms) | 11678 | -2816 ✓ | 11392 | -2379 ✓ | 11678 | -3058 ✓ | — | — |
| Server methods ready (before browser verification) p75 (ms) | 15227 | -812 ✓ | 14599 | +712 ✗ | 15544 | -1355 ✓ | — | — |
| Server methods ready (before browser verification) p95 (ms) | 22377 | -12868 ✓ | 15993 | +1499 ✗ | 22377 | -12868 ✓ | — | — |
| Complete p50 (ms) | 14391 | -4029 ✓ | 14258 | -3224 ✓ | 14391 | -4602 ✓ | — | — |
| Complete p95 (ms) | 27260 | -12118 ✓ | 20888 | +1696 ✗ | 27260 | -12118 ✓ | — | — |
| Output tokens per solve | 2703.31 | -517.44 ✓ | 2743.67 | +198.17 ✗ | 2694 | -682.58 ✓ | — | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 32 | 0 | 0 |
| model_candidates | 32 | 11673 | 22370 |
| usage_record | 32 | 0 | 0 |
| cache_lookup_problem | 32 | 0 | 0 |
| validate_select | 32 | 3 | 15 |
| cache_write | 32 | 0 | 0 |
| resolve | 32 | 0 | 3 |
| model_explanation | 20 | 3699 | 4893 |
| explanation | 32 | 3007 | 4895 |
| desmos_rescue | 1 | 20064 | 20064 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| condition-incomplete | 4 |
| unproven-universal | 2 |
| hidden-derivation | 1 |
| answer-consistency | 1 |

Desmos rescues: applied 1.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 001-quadratic-three-points | hard | 2/2 | three-point-regression(gold)×2 | 0 |
| 009-integer-list-coefficient-read | hard | 2/2 | integer-list-filter(gold)×2 | 0 |
| 016-tangent-line-parabola | hard | 2/2 | vertex-of-difference(gold)×2 | 0 |
| 032-linear-equation-fractions | representative | 2/2 | intercept-read(acceptable)×2 | 0 |
| 040-no-solution-parameter-k | representative | 2/2 | slider-condition(acceptable)×2 | 0 |
| 051-identity-unknown-constants | representative | 2/2 | identity-regression(gold)×2 | 0 |
| 079-hard-rational-identity-sum | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 085-hard-rational-table-regression | hard | 2/2 | three-point-regression(acceptable)×1, parameter-regression(gold)×1 | 0 |
| 087-hard-underdetermined-system-sum | hard | 2/2 | bracket-regression(gold)×2 | 0 |
| 088-hard-integer-expression-factor | hard | 2/2 | factoring(unlisted)×1, integer-list-filter(unlisted)×1 | 0 |
| 089-user-polynomial-identity-regression | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 090-user-radical-roots-regression | hard | 2/2 | bracket-regression(gold)×2 | 0 |
| 091-heldout-fixed-cubic-constraint | hard | 2/2 | parameter-regression(gold)×2 | 0 |
| 092-heldout-polynomial-identity-regression | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 093-heldout-radical-roots-regression | hard | 2/2 | bracket-regression(gold)×2 | 0 |
| 094-heldout-noninvariant-constraint | hard | 2/2 | list-evaluation(unlisted)×1, intercept-read(unlisted)×1 | 0 |
