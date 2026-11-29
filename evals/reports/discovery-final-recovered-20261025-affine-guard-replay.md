# Replay of discovery-final-recovered-20261025 with the current server code

32 recorded runs; 2 default(s) changed; 0 would trigger a Desmos rescue; 0 not replayable. Latency columns are the recorded ones.

Runs: 32 (32 scored; representative 6, hard 26, gold 0).

| Metric | All | Δ all | Representative | Δ rep | Hard | Δ hard | Gold | Δ gold |
|---|---|---|---|---|---|---|---|---|
| Answer accuracy | 100% | 0 | 100% | 0 | 100% | 0 | — | — |
| Recommended = gold strategy | 56.3% | +6.3 ✓ | 33.3% | 0 | 61.5% | +7.7 ✓ | — | — |
| Recommended = gold or acceptable | 78.1% | 0 | 100% | 0 | 73.1% | 0 | — | — |
| Recommended = bad strategy | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Recommended = unlabeled strategy | 21.9% | 0 | 0% | 0 | 26.9% | 0 | — | — |
| Math-heavy default (math score ≥ 2) | 12.5% | 0 | 0% | 0 | 15.4% | 0 | — | — |
| Gold strategy listed (default or alternative) | 75% | +6.2 ✓ | 66.7% | 0 | 76.9% | +7.7 ✓ | — | — |
| Default is a Desmos way | 93.8% | 0 | 100% | 0 | 92.3% | 0 | — | — |
| Lists both a Desmos way and a math way | 90.6% | 0 | 83.3% | 0 | 92.3% | 0 | — | — |
| Only one method listed | 9.4% | 0 | 16.7% | 0 | 7.7% | 0 | — | — |
| Default fell back to generic (paper) math | 6.3% | 0 | 0% | 0 | 7.7% | 0 | — | — |
| Default cites a library strategy | 65.6% | 0 | 100% | 0 | 57.7% | 0 | — | — |
| Library miss (detected trick never tried) | 6.3% | 0 | 0% | 0 | 7.7% | 0 | — | — |
| Avg Desmos rows (default) | 2.53 | -0.06 ✓ | 2.17 | 0 | 2.62 | -0.07 ✓ | — | — |
| Avg manual-math score (default) | 0.28 | 0 | 0 | 0 | 0.35 | 0 | — | — |
| Avg hidden derivation (calculator defaults) | 0.07 | 0 | 0 | 0 | 0.08 | 0 | — | — |
| Avg methods listed | 2.28 | 0 | 2.17 | 0 | 2.31 | 0 | — | — |
| Avg distinct method families listed | 2 | 0 | 1.83 | 0 | 2.04 | 0 | — | — |
| Explanation rubric score (0–1) | 0.87 | 0 | 0.94 | 0 | 0.85 | 0 | — | — |
| Solver failure rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Clarification rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Validation retry rate | 9.4% | 0 | 0% | 0 | 11.5% | 0 | — | — |
| Desmos retry rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Explanation fallback rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Infrastructure failures (excluded) | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Server methods ready (before browser verification) p50 (ms) | 12460 | 0 | 10666 | 0 | 12645 | 0 | — | — |
| Server methods ready (before browser verification) p75 (ms) | 14654 | 0 | 13382 | 0 | 14693 | 0 | — | — |
| Server methods ready (before browser verification) p95 (ms) | 43062 | 0 | 16724 | 0 | 43062 | 0 | — | — |
| Complete p50 (ms) | 15435 | 0 | 15083 | 0 | 15435 | 0 | — | — |
| Complete p95 (ms) | 47917 | 0 | 21120 | 0 | 47917 | 0 | — | — |
| Output tokens per solve | 3165.63 | 0 | 2716.5 | 0 | 3269.27 | 0 | — | — |

## Changed defaults

- 016-tangent-line-parabola#1: derivative-regression → vertex-of-difference
- 016-tangent-line-parabola#2: derivative-regression → vertex-of-difference
