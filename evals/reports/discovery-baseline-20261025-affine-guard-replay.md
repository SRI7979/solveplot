# Replay of discovery-baseline-20261025 with the current server code

32 recorded runs; 6 default(s) changed; 0 would trigger a Desmos rescue; 0 not replayable. Latency columns are the recorded ones.

Runs: 32 (32 scored; representative 6, hard 26, gold 0).

| Metric | All | Δ all | Representative | Δ rep | Hard | Δ hard | Gold | Δ gold |
|---|---|---|---|---|---|---|---|---|
| Answer accuracy | 100% | 0 | 100% | 0 | 100% | 0 | — | — |
| Recommended = gold strategy | 56.3% | +18.8 ✓ | 33.3% | 0 | 61.5% | +23 ✓ | — | — |
| Recommended = gold or acceptable | 75% | +15.6 ✓ | 100% | 0 | 69.2% | +19.2 ✓ | — | — |
| Recommended = bad strategy | 3.1% | 0 | 0% | 0 | 3.8% | 0 | — | — |
| Recommended = unlabeled strategy | 21.9% | -15.6 ✓ | 0% | 0 | 26.9% | -19.3 ✓ | — | — |
| Math-heavy default (math score ≥ 2) | 9.4% | 0 | 0% | 0 | 11.5% | 0 | — | — |
| Gold strategy listed (default or alternative) | 75% | +18.7 ✓ | 66.7% | 0 | 76.9% | +23.1 ✓ | — | — |
| Default is a Desmos way | 93.8% | +3.2 ✓ | 100% | 0 | 92.3% | +3.8 ✓ | — | — |
| Lists both a Desmos way and a math way | 87.5% | +3.1 ✓ | 83.3% | 0 | 88.5% | +3.9 ✓ | — | — |
| Only one method listed | 12.5% | -3.1 ✓ | 16.7% | 0 | 11.5% | -3.9 ✓ | — | — |
| Default fell back to generic (paper) math | 6.3% | -3.1 ✓ | 0% | 0 | 7.7% | -3.8 ✓ | — | — |
| Default cites a library strategy | 87.5% | 0 | 100% | 0 | 84.6% | 0 | — | — |
| Library miss (detected trick never tried) | 6.3% | 0 | 0% | 0 | 7.7% | 0 | — | — |
| Avg Desmos rows (default) | 2.66 | +0.03 ✗ | 2.33 | 0 | 2.73 | +0.04 ✗ | — | — |
| Avg manual-math score (default) | 0.22 | -0.06 ✓ | 0 | 0 | 0.27 | -0.08 ✓ | — | — |
| Avg hidden derivation (calculator defaults) | 0.03 | -0.04 ✓ | 0 | 0 | 0.04 | -0.05 ✓ | — | — |
| Avg methods listed | 2.28 | +0.06 ✓ | 2.33 | 0 | 2.27 | +0.08 ✓ | — | — |
| Avg distinct method families listed | 1.97 | +0.06 ✓ | 1.83 | 0 | 2 | +0.08 ✓ | — | — |
| Explanation rubric score (0–1) | 0.88 | 0 | 0.92 | 0 | 0.87 | 0 | — | — |
| Solver failure rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Clarification rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Validation retry rate | 6.3% | 0 | 0% | 0 | 7.7% | 0 | — | — |
| Desmos retry rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Explanation fallback rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Infrastructure failures (excluded) | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Server methods ready (before browser verification) p50 (ms) | 14494 | 0 | 13771 | 0 | 14736 | 0 | — | — |
| Server methods ready (before browser verification) p75 (ms) | 16039 | 0 | 13887 | 0 | 16899 | 0 | — | — |
| Server methods ready (before browser verification) p95 (ms) | 35245 | 0 | 14494 | 0 | 35245 | 0 | — | — |
| Complete p50 (ms) | 18420 | 0 | 17482 | 0 | 18993 | 0 | — | — |
| Complete p95 (ms) | 39378 | 0 | 19192 | 0 | 39378 | 0 | — | — |
| Output tokens per solve | 3220.75 | 0 | 2545.5 | 0 | 3376.58 | 0 | — | — |

## Changed defaults

- 016-tangent-line-parabola#2: derivative-regression → vertex-of-difference
- 090-user-radical-roots-regression#1: parameter-regression → bracket-regression
- 090-user-radical-roots-regression#2: parameter-regression → bracket-regression
- 091-heldout-fixed-cubic-constraint#1: direct-arithmetic → parameter-regression
- 091-heldout-fixed-cubic-constraint#2: function-evaluation → parameter-regression
- 093-heldout-radical-roots-regression#2: parameter-regression → bracket-regression
