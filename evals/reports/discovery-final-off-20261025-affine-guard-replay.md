# Replay of discovery-final-off-20261025 with the current server code

32 recorded runs; 2 default(s) changed; 0 would trigger a Desmos rescue; 0 not replayable. Latency columns are the recorded ones.

Runs: 32 (32 scored; representative 6, hard 26, gold 0).

| Metric | All | Δ all | Representative | Δ rep | Hard | Δ hard | Gold | Δ gold |
|---|---|---|---|---|---|---|---|---|
| Answer accuracy | 100% | 0 | 100% | 0 | 100% | 0 | — | — |
| Recommended = gold strategy | 65.6% | +6.2 ✓ | 50% | +16.7 ✓ | 69.2% | +3.8 ✓ | — | — |
| Recommended = gold or acceptable | 81.3% | 0 | 100% | 0 | 76.9% | 0 | — | — |
| Recommended = bad strategy | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Recommended = unlabeled strategy | 18.8% | 0 | 0% | 0 | 23.1% | 0 | — | — |
| Math-heavy default (math score ≥ 2) | 12.5% | 0 | 0% | 0 | 15.4% | 0 | — | — |
| Gold strategy listed (default or alternative) | 75% | 0 | 66.7% | 0 | 76.9% | 0 | — | — |
| Default is a Desmos way | 93.8% | 0 | 100% | 0 | 92.3% | 0 | — | — |
| Lists both a Desmos way and a math way | 90.6% | 0 | 83.3% | 0 | 92.3% | 0 | — | — |
| Only one method listed | 9.4% | 0 | 16.7% | 0 | 7.7% | 0 | — | — |
| Default fell back to generic (paper) math | 6.3% | 0 | 0% | 0 | 7.7% | 0 | — | — |
| Default cites a library strategy | 65.6% | 0 | 100% | 0 | 57.7% | 0 | — | — |
| Library miss (detected trick never tried) | 6.3% | 0 | 0% | 0 | 7.7% | 0 | — | — |
| Avg Desmos rows (default) | 2.56 | 0 | 2.33 | +0.16 ✗ | 2.62 | -0.03 ✓ | — | — |
| Avg manual-math score (default) | 0.25 | 0 | 0 | 0 | 0.31 | 0 | — | — |
| Avg hidden derivation (calculator defaults) | 0.07 | 0 | 0 | 0 | 0.08 | 0 | — | — |
| Avg methods listed | 2.13 | -0.09 ✗ | 2 | -0.17 ✗ | 2.15 | -0.08 ✗ | — | — |
| Avg distinct method families listed | 1.97 | -0.03 ✗ | 1.83 | 0 | 2 | -0.04 ✗ | — | — |
| Explanation rubric score (0–1) | 0.87 | 0 | 0.89 | 0 | 0.87 | 0 | — | — |
| Solver failure rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Clarification rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Validation retry rate | 6.3% | 0 | 16.7% | 0 | 3.8% | 0 | — | — |
| Desmos retry rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Explanation fallback rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Infrastructure failures (excluded) | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Server methods ready (before browser verification) p50 (ms) | 11865 | 0 | 9960 | 0 | 12167 | 0 | — | — |
| Server methods ready (before browser verification) p75 (ms) | 14642 | 0 | 15964 | 0 | 14642 | 0 | — | — |
| Server methods ready (before browser verification) p95 (ms) | 44176 | 0 | 44176 | 0 | 19456 | 0 | — | — |
| Complete p50 (ms) | 15071 | 0 | 15067 | 0 | 15117 | 0 | — | — |
| Complete p95 (ms) | 50567 | 0 | 50567 | 0 | 23918 | 0 | — | — |
| Output tokens per solve | 2967.84 | 0 | 3722.5 | 0 | 2793.69 | 0 | — | — |

## Changed defaults

- 016-tangent-line-parabola#1: derivative-regression → vertex-of-difference
- 032-linear-equation-fractions#1: intercept-read → graph-both-sides
