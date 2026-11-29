# Benchmark: discovery-focused-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"focused","serviceTier":"priority","promptConfigVersion":"6d23662f5f619a845d4cc85b"}`. 16 cases × 2 runs.
Compared with `discovery-baseline-20261025` (prompt 1ffe0d06cdb852cf42da4b15).

## Metrics

Runs: 32 (32 scored; representative 6, hard 26, gold 0).

| Metric | All | Δ all | Representative | Δ rep | Hard | Δ hard | Gold | Δ gold |
|---|---|---|---|---|---|---|---|---|
| Answer accuracy | 100% | 0 | 100% | 0 | 100% | 0 | — | — |
| Recommended = gold strategy | 37.5% | 0 | 33.3% | 0 | 38.5% | 0 | — | — |
| Recommended = gold or acceptable | 62.5% | +3.1 ✓ | 100% | 0 | 53.8% | +3.8 ✓ | — | — |
| Recommended = bad strategy | 0% | -3.1 ✓ | 0% | 0 | 0% | -3.8 ✓ | — | — |
| Recommended = unlabeled strategy | 37.5% | 0 | 0% | 0 | 46.2% | 0 | — | — |
| Math-heavy default (math score ≥ 2) | 6.3% | -3.1 ✓ | 0% | 0 | 7.7% | -3.8 ✓ | — | — |
| Gold strategy listed (default or alternative) | 59.4% | +3.1 ✓ | 66.7% | 0 | 57.7% | +3.9 ✓ | — | — |
| Default is a Desmos way | 93.8% | +3.2 ✓ | 100% | 0 | 92.3% | +3.8 ✓ | — | — |
| Lists both a Desmos way and a math way | 93.8% | +9.4 ✓ | 100% | +16.7 ✓ | 92.3% | +7.7 ✓ | — | — |
| Only one method listed | 6.3% | -9.3 ✓ | 0% | -16.7 ✓ | 7.7% | -7.7 ✓ | — | — |
| Default fell back to generic (paper) math | 6.3% | -3.1 ✓ | 0% | 0 | 7.7% | -3.8 ✓ | — | — |
| Default cites a library strategy | 93.8% | +6.3 ✓ | 100% | 0 | 92.3% | +7.7 ✓ | — | — |
| Library miss (detected trick never tried) | 9.4% | +3.1 ✗ | 0% | 0 | 11.5% | +3.8 ✗ | — | — |
| Avg Desmos rows (default) | 2.63 | 0 | 2.33 | 0 | 2.69 | 0 | — | — |
| Avg manual-math score (default) | 0.22 | -0.06 ✓ | 0 | 0 | 0.27 | -0.08 ✓ | — | — |
| Avg hidden derivation (calculator defaults) | 0.07 | 0 | 0 | 0 | 0.08 | -0.01 ✓ | — | — |
| Avg methods listed | 2.44 | +0.22 ✓ | 2.67 | +0.34 ✓ | 2.38 | +0.19 ✓ | — | — |
| Avg distinct method families listed | 2.06 | +0.15 ✓ | 2.17 | +0.34 ✓ | 2.04 | +0.12 ✓ | — | — |
| Explanation rubric score (0–1) | 0.89 | +0.01 ✓ | 0.86 | -0.06 ✗ | 0.89 | +0.02 ✓ | — | — |
| Solver failure rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Clarification rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Validation retry rate | 9.4% | +3.1 ✗ | 33.3% | +33.3 ✗ | 3.8% | -3.9 ✓ | — | — |
| Desmos retry rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Explanation fallback rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Infrastructure failures (excluded) | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Time to first useful result p50 (ms) | 13543 | -951 ✓ | 15332 | +1561 ✗ | 13371 | -1365 ✓ | — | — |
| Time to first useful result p75 (ms) | 18501 | +2462 ✗ | 31775 | +17888 ✗ | 15846 | -1053 ✓ | — | — |
| Time to first useful result p95 (ms) | 42538 | +7293 ✗ | 47345 | +32851 ✗ | 25607 | -9638 ✓ | — | — |
| Complete p50 (ms) | 17965 | -455 ✓ | 19598 | +2116 ✗ | 17421 | -1572 ✓ | — | — |
| Complete p95 (ms) | 46239 | +6861 ✗ | 52498 | +33306 ✗ | 29092 | -10286 ✓ | — | — |
| Output tokens per solve | 3388.25 | +167.5 ✗ | 4483.33 | +1937.83 ✗ | 3135.54 | -241.04 ✓ | — | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 32 | 0 | 0 |
| model_candidates | 32 | 13538 | 42530 |
| usage_record | 32 | 0 | 0 |
| cache_lookup_problem | 32 | 0 | 0 |
| validate_select | 32 | 2 | 10 |
| cache_write | 32 | 0 | 0 |
| resolve | 32 | 0 | 2 |
| model_explanation | 30 | 4053 | 6797 |
| explanation | 32 | 4040 | 6798 |
| desmos_rescue | 1 | 31060 | 31060 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| unproven-universal | 2 |
| answer-state | 1 |
| condition-incomplete | 1 |
| answer-consistency | 1 |

Desmos rescues: applied 1.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 001-quadratic-three-points | hard | 2/2 | bracket-regression(acceptable)×1, three-point-regression(gold)×1 | 0 |
| 009-integer-list-coefficient-read | hard | 2/2 | shared-zero(unlisted)×2 | 0 |
| 016-tangent-line-parabola | hard | 2/2 | vertex-of-difference(gold)×2 | 0 |
| 032-linear-equation-fractions | representative | 2/2 | intercept-read(acceptable)×2 | 0 |
| 040-no-solution-parameter-k | representative | 2/2 | slider-condition(acceptable)×2 | 0 |
| 051-identity-unknown-constants | representative | 2/2 | identity-regression(gold)×2 | 0 |
| 079-hard-rational-identity-sum | hard | 2/2 | bracket-regression(unlisted)×1, identity-regression(gold)×1 | 0 |
| 085-hard-rational-table-regression | hard | 2/2 | three-point-regression(acceptable)×1, bracket-regression(acceptable)×1 | 0 |
| 087-hard-underdetermined-system-sum | hard | 2/2 | bracket-regression(gold)×2 | 0 |
| 088-hard-integer-expression-factor | hard | 2/2 | factoring(unlisted)×1, substitution(unlisted)×1 | 0 |
| 089-user-polynomial-identity-regression | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 090-user-radical-roots-regression | hard | 2/2 | parameter-regression(unlisted)×1, graph-both-sides(unlisted)×1 | 0 |
| 091-heldout-fixed-cubic-constraint | hard | 2/2 | identity-regression(unlisted)×2 | 0 |
| 092-heldout-polynomial-identity-regression | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 093-heldout-radical-roots-regression | hard | 2/2 | intercept-read(unlisted)×1, parameter-regression(unlisted)×1 | 0 |
| 094-heldout-noninvariant-constraint | hard | 2/2 | strategic-value-test(acceptable)×1, slider-condition(unlisted)×1 | 0 |
