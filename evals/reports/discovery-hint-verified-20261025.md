# Benchmark: discovery-hint-verified-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"c92c1a704507629be1cb98d1"}`. 16 cases × 2 runs.
Compared with `discovery-baseline-20261025` (prompt 1ffe0d06cdb852cf42da4b15).

## Metrics

Runs: 32 (32 scored; representative 6, hard 26, gold 0).

| Metric | All | Δ all | Representative | Δ rep | Hard | Δ hard | Gold | Δ gold |
|---|---|---|---|---|---|---|---|---|
| Answer accuracy | 100% | 0 | 100% | 0 | 100% | 0 | — | — |
| Recommended = gold strategy | 53.1% | +15.6 ✓ | 33.3% | 0 | 57.7% | +19.2 ✓ | — | — |
| Recommended = gold or acceptable | 71.9% | +12.5 ✓ | 100% | 0 | 65.4% | +15.4 ✓ | — | — |
| Recommended = bad strategy | 0% | -3.1 ✓ | 0% | 0 | 0% | -3.8 ✓ | — | — |
| Recommended = unlabeled strategy | 28.1% | -9.4 ✓ | 0% | 0 | 34.6% | -11.6 ✓ | — | — |
| Math-heavy default (math score ≥ 2) | 9.4% | 0 | 0% | 0 | 11.5% | 0 | — | — |
| Gold strategy listed (default or alternative) | 68.8% | +12.5 ✓ | 66.7% | 0 | 69.2% | +15.4 ✓ | — | — |
| Default is a Desmos way | 90.6% | 0 | 100% | 0 | 88.5% | 0 | — | — |
| Lists both a Desmos way and a math way | 87.5% | +3.1 ✓ | 83.3% | 0 | 88.5% | +3.9 ✓ | — | — |
| Only one method listed | 12.5% | -3.1 ✓ | 16.7% | 0 | 11.5% | -3.9 ✓ | — | — |
| Default fell back to generic (paper) math | 9.4% | 0 | 0% | 0 | 11.5% | 0 | — | — |
| Default cites a library strategy | 78.1% | -9.4 ✗ | 100% | 0 | 73.1% | -11.5 ✗ | — | — |
| Library miss (detected trick never tried) | 6.3% | 0 | 0% | 0 | 7.7% | 0 | — | — |
| Avg Desmos rows (default) | 2.78 | +0.15 ✗ | 2.33 | 0 | 2.88 | +0.19 ✗ | — | — |
| Avg manual-math score (default) | 0.28 | 0 | 0 | 0 | 0.35 | 0 | — | — |
| Avg hidden derivation (calculator defaults) | 0.03 | -0.04 ✓ | 0 | 0 | 0.04 | -0.05 ✓ | — | — |
| Avg methods listed | 2.09 | -0.13 ✗ | 2.17 | -0.16 ✗ | 2.08 | -0.11 ✗ | — | — |
| Avg distinct method families listed | 1.91 | 0 | 1.83 | 0 | 1.92 | 0 | — | — |
| Explanation rubric score (0–1) | 0.9 | +0.02 ✓ | 0.94 | +0.02 ✓ | 0.88 | +0.01 ✓ | — | — |
| Solver failure rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Clarification rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Validation retry rate | 3.1% | -3.2 ✓ | 0% | 0 | 3.8% | -3.9 ✓ | — | — |
| Desmos retry rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Explanation fallback rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Infrastructure failures (excluded) | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Time to first useful result p50 (ms) | 12611 | -1883 ✓ | 10631 | -3140 ✓ | 12611 | -2125 ✓ | — | — |
| Time to first useful result p75 (ms) | 15870 | -169 ✓ | 14251 | +364 ✗ | 16013 | -886 ✓ | — | — |
| Time to first useful result p95 (ms) | 20679 | -14566 ✓ | 17557 | +3063 ✗ | 20679 | -14566 ✓ | — | — |
| Complete p50 (ms) | 16756 | -1664 ✓ | 13794 | -3688 ✓ | 16756 | -2237 ✓ | — | — |
| Complete p95 (ms) | 25725 | -13653 ✓ | 23468 | +4276 ✗ | 25725 | -13653 ✓ | — | — |
| Output tokens per solve | 3010.81 | -209.94 ✓ | 2717.83 | +172.33 ✗ | 3078.42 | -298.16 ✓ | — | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 32 | 0 | 0 |
| model_candidates | 32 | 12604 | 20674 |
| usage_record | 32 | 0 | 0 |
| cache_lookup_problem | 32 | 0 | 0 |
| validate_select | 32 | 3 | 19 |
| cache_write | 32 | 0 | 1 |
| resolve | 32 | 0 | 3 |
| model_explanation | 26 | 3932 | 5910 |
| explanation | 32 | 3717 | 5911 |
| desmos_rescue | 1 | 27543 | 27543 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| condition-incomplete | 3 |
| unproven-universal | 3 |
| hidden-derivation | 1 |
| answer-state | 1 |
| extra-math-way | 1 |
| row-fails-to-insert | 1 |
| list-shape | 1 |

Desmos rescues: kept 1.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 001-quadratic-three-points | hard | 2/2 | three-point-regression(gold)×2 | 0 |
| 009-integer-list-coefficient-read | hard | 2/2 | shared-zero(unlisted)×1, integer-list-filter(gold)×1 | 0 |
| 016-tangent-line-parabola | hard | 2/2 | derivative-regression(acceptable)×1, vertex-of-difference(gold)×1 | 0 |
| 032-linear-equation-fractions | representative | 2/2 | intercept-read(acceptable)×2 | 0 |
| 040-no-solution-parameter-k | representative | 2/2 | slider-condition(acceptable)×2 | 0 |
| 051-identity-unknown-constants | representative | 2/2 | identity-regression(gold)×2 | 0 |
| 079-hard-rational-identity-sum | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 085-hard-rational-table-regression | hard | 2/2 | identity-regression(unlisted)×1, three-point-regression(acceptable)×1 | 0 |
| 087-hard-underdetermined-system-sum | hard | 2/2 | bracket-regression(gold)×2 | 0 |
| 088-hard-integer-expression-factor | hard | 2/2 | factoring(unlisted)×2 | 0 |
| 089-user-polynomial-identity-regression | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 090-user-radical-roots-regression | hard | 2/2 | bracket-regression(gold)×1, graph-both-sides(unlisted)×1 | 0 |
| 091-heldout-fixed-cubic-constraint | hard | 2/2 | list-evaluation(unlisted)×1, direct-arithmetic(unlisted)×1 | 0 |
| 092-heldout-polynomial-identity-regression | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 093-heldout-radical-roots-regression | hard | 2/2 | bracket-regression(gold)×2 | 0 |
| 094-heldout-noninvariant-constraint | hard | 2/2 | list-evaluation(unlisted)×1, graph-each-choice(unlisted)×1 | 0 |
