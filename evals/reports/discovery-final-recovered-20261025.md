# Benchmark: discovery-final-recovered-20261025

Configuration: `{"model":"gpt-5-mini","reasoningEffort":"low","explanationReasoningEffort":"low","strategyRetrieval":"hint","serviceTier":"priority","promptConfigVersion":"34f34aea7c2083f7f0c344c3"}`. 16 cases × 2 runs.
Compared with `discovery-baseline-20261025` (prompt 1ffe0d06cdb852cf42da4b15).

## Metrics

Runs: 32 (32 scored; representative 6, hard 26, gold 0).

| Metric | All | Δ all | Representative | Δ rep | Hard | Δ hard | Gold | Δ gold |
|---|---|---|---|---|---|---|---|---|
| Answer accuracy | 100% | 0 | 100% | 0 | 100% | 0 | — | — |
| Recommended = gold strategy | 50% | +12.5 ✓ | 33.3% | 0 | 53.8% | +15.3 ✓ | — | — |
| Recommended = gold or acceptable | 78.1% | +18.7 ✓ | 100% | 0 | 73.1% | +23.1 ✓ | — | — |
| Recommended = bad strategy | 0% | -3.1 ✓ | 0% | 0 | 0% | -3.8 ✓ | — | — |
| Recommended = unlabeled strategy | 21.9% | -15.6 ✓ | 0% | 0 | 26.9% | -19.3 ✓ | — | — |
| Math-heavy default (math score ≥ 2) | 12.5% | +3.1 ✗ | 0% | 0 | 15.4% | +3.9 ✗ | — | — |
| Gold strategy listed (default or alternative) | 68.8% | +12.5 ✓ | 66.7% | 0 | 69.2% | +15.4 ✓ | — | — |
| Default is a Desmos way | 93.8% | +3.2 ✓ | 100% | 0 | 92.3% | +3.8 ✓ | — | — |
| Lists both a Desmos way and a math way | 90.6% | +6.2 ✓ | 83.3% | 0 | 92.3% | +7.7 ✓ | — | — |
| Only one method listed | 9.4% | -6.2 ✓ | 16.7% | 0 | 7.7% | -7.7 ✓ | — | — |
| Default fell back to generic (paper) math | 6.3% | -3.1 ✓ | 0% | 0 | 7.7% | -3.8 ✓ | — | — |
| Default cites a library strategy | 65.6% | -21.9 ✗ | 100% | 0 | 57.7% | -26.9 ✗ | — | — |
| Library miss (detected trick never tried) | 6.3% | 0 | 0% | 0 | 7.7% | 0 | — | — |
| Avg Desmos rows (default) | 2.59 | -0.04 ✓ | 2.17 | -0.16 ✓ | 2.69 | 0 | — | — |
| Avg manual-math score (default) | 0.28 | 0 | 0 | 0 | 0.35 | 0 | — | — |
| Avg hidden derivation (calculator defaults) | 0.07 | 0 | 0 | 0 | 0.08 | -0.01 ✓ | — | — |
| Avg methods listed | 2.28 | +0.06 ✓ | 2.17 | -0.16 ✗ | 2.31 | +0.12 ✓ | — | — |
| Avg distinct method families listed | 2 | +0.09 ✓ | 1.83 | 0 | 2.04 | +0.12 ✓ | — | — |
| Explanation rubric score (0–1) | 0.87 | -0.01 ✗ | 0.94 | +0.02 ✓ | 0.85 | -0.02 ✗ | — | — |
| Solver failure rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Clarification rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Validation retry rate | 9.4% | +3.1 ✗ | 0% | 0 | 11.5% | +3.8 ✗ | — | — |
| Desmos retry rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Explanation fallback rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Infrastructure failures (excluded) | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Server methods ready (before browser verification) p50 (ms) | 12460 | -2034 ✓ | 10666 | -3105 ✓ | 12645 | -2091 ✓ | — | — |
| Server methods ready (before browser verification) p75 (ms) | 14654 | -1385 ✓ | 13382 | -505 ✓ | 14693 | -2206 ✓ | — | — |
| Server methods ready (before browser verification) p95 (ms) | 43062 | +7817 ✗ | 16724 | +2230 ✗ | 43062 | +7817 ✗ | — | — |
| Complete p50 (ms) | 15435 | -2985 ✓ | 15083 | -2399 ✓ | 15435 | -3558 ✓ | — | — |
| Complete p95 (ms) | 47917 | +8539 ✗ | 21120 | +1928 ✗ | 47917 | +8539 ✗ | — | — |
| Output tokens per solve | 3165.63 | -55.12 ✓ | 2716.5 | +171 ✗ | 3269.27 | -107.31 ✓ | — | — |

## Where the time goes (per solve)

| Stage | Runs | p50 ms | p95 ms |
|---|---|---|---|
| cache_lookup | 32 | 0 | 0 |
| model_candidates | 32 | 12451 | 43049 |
| usage_record | 32 | 0 | 0 |
| cache_lookup_problem | 32 | 0 | 0 |
| validate_select | 32 | 3 | 13 |
| cache_write | 32 | 0 | 0 |
| resolve | 32 | 0 | 3 |
| model_explanation | 22 | 3829 | 5239 |
| explanation | 32 | 3521 | 5240 |
| desmos_rescue | 3 | 30216 | 35666 |

## Validation rejections

| Rule | Rejected candidates |
|---|---|
| condition-incomplete | 2 |
| unproven-universal | 2 |
| answer-state | 1 |

Desmos rescues: applied 3.

## Per case

| Case | Group | Correct | Default technique (class) × runs | Infra fails |
|---|---|---|---|---|
| 001-quadratic-three-points | hard | 2/2 | parameter-regression(unlisted)×1, bracket-regression(acceptable)×1 | 0 |
| 009-integer-list-coefficient-read | hard | 2/2 | integer-list-filter(gold)×2 | 0 |
| 016-tangent-line-parabola | hard | 2/2 | derivative-regression(acceptable)×2 | 0 |
| 032-linear-equation-fractions | representative | 2/2 | intercept-read(acceptable)×2 | 0 |
| 040-no-solution-parameter-k | representative | 2/2 | slider-condition(acceptable)×2 | 0 |
| 051-identity-unknown-constants | representative | 2/2 | identity-regression(gold)×2 | 0 |
| 079-hard-rational-identity-sum | hard | 2/2 | bracket-regression(unlisted)×1, identity-regression(gold)×1 | 0 |
| 085-hard-rational-table-regression | hard | 2/2 | three-point-regression(acceptable)×1, bracket-regression(acceptable)×1 | 0 |
| 087-hard-underdetermined-system-sum | hard | 2/2 | bracket-regression(gold)×2 | 0 |
| 088-hard-integer-expression-factor | hard | 2/2 | substitution(unlisted)×1, factoring(unlisted)×1 | 0 |
| 089-user-polynomial-identity-regression | hard | 2/2 | identity-regression(gold)×2 | 0 |
| 090-user-radical-roots-regression | hard | 2/2 | bracket-regression(gold)×2 | 0 |
| 091-heldout-fixed-cubic-constraint | hard | 2/2 | parameter-regression(gold)×2 | 0 |
| 092-heldout-polynomial-identity-regression | hard | 2/2 | identity-regression(gold)×1, bracket-regression(unlisted)×1 | 0 |
| 093-heldout-radical-roots-regression | hard | 2/2 | bracket-regression(gold)×2 | 0 |
| 094-heldout-noninvariant-constraint | hard | 2/2 | graph-raw(unlisted)×1, graph-both-sides(unlisted)×1 | 0 |
