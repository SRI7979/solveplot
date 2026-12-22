# Replay of discovery-hint-verified-20261025 with the current server code

32 recorded runs; 5 default(s) changed; 0 would trigger a Desmos rescue; 0 not replayable. Latency columns are the recorded ones.

Runs: 32 (32 scored; representative 6, hard 26, gold 0).

| Metric | All | Δ all | Representative | Δ rep | Hard | Δ hard | Gold | Δ gold |
|---|---|---|---|---|---|---|---|---|
| Answer accuracy | 100% | 0 | 100% | 0 | 100% | 0 | — | — |
| Recommended = gold strategy | 68.8% | +15.7 ✓ | 33.3% | 0 | 76.9% | +19.2 ✓ | — | — |
| Recommended = gold or acceptable | 84.4% | +12.5 ✓ | 100% | 0 | 80.8% | +15.4 ✓ | — | — |
| Recommended = bad strategy | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Recommended = unlabeled strategy | 15.6% | -12.5 ✓ | 0% | 0 | 19.2% | -15.4 ✓ | — | — |
| Math-heavy default (math score ≥ 2) | 12.5% | +3.1 ✗ | 0% | 0 | 15.4% | +3.9 ✗ | — | — |
| Gold strategy listed (default or alternative) | 78.1% | +9.3 ✓ | 66.7% | 0 | 80.8% | +11.6 ✓ | — | — |
| Default is a Desmos way | 93.8% | +3.2 ✓ | 100% | 0 | 92.3% | +3.8 ✓ | — | — |
| Lists both a Desmos way and a math way | 90.6% | +3.1 ✓ | 83.3% | 0 | 92.3% | +3.8 ✓ | — | — |
| Only one method listed | 9.4% | -3.1 ✓ | 16.7% | 0 | 7.7% | -3.8 ✓ | — | — |
| Default fell back to generic (paper) math | 6.3% | -3.1 ✓ | 0% | 0 | 7.7% | -3.8 ✓ | — | — |
| Default cites a library strategy | 78.1% | 0 | 100% | 0 | 73.1% | 0 | — | — |
| Library miss (detected trick never tried) | 6.3% | 0 | 0% | 0 | 7.7% | 0 | — | — |
| Avg Desmos rows (default) | 2.78 | 0 | 2.33 | 0 | 2.88 | 0 | — | — |
| Avg manual-math score (default) | 0.31 | +0.03 ✗ | 0 | 0 | 0.38 | +0.03 ✗ | — | — |
| Avg hidden derivation (calculator defaults) | 0.07 | +0.04 ✗ | 0 | 0 | 0.08 | +0.04 ✗ | — | — |
| Avg methods listed | 2.13 | +0.04 ✓ | 2.17 | 0 | 2.12 | +0.04 ✓ | — | — |
| Avg distinct method families listed | 1.94 | +0.03 ✓ | 1.83 | 0 | 1.96 | +0.04 ✓ | — | — |
| Explanation rubric score (0–1) | 0.9 | 0 | 0.94 | 0 | 0.88 | 0 | — | — |
| Solver failure rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Clarification rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Validation retry rate | 3.1% | 0 | 0% | 0 | 3.8% | 0 | — | — |
| Desmos retry rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Explanation fallback rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Infrastructure failures (excluded) | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Server methods ready (before browser verification) p50 (ms) | 12611 | 0 | 10631 | 0 | 12611 | 0 | — | — |
| Server methods ready (before browser verification) p75 (ms) | 15870 | 0 | 14251 | 0 | 16013 | 0 | — | — |
| Server methods ready (before browser verification) p95 (ms) | 20679 | 0 | 17557 | 0 | 20679 | 0 | — | — |
| Complete p50 (ms) | 16756 | 0 | 13794 | 0 | 16756 | 0 | — | — |
| Complete p95 (ms) | 25725 | 0 | 23468 | 0 | 25725 | 0 | — | — |
| Output tokens per solve | 3010.81 | 0 | 2717.83 | 0 | 3078.42 | 0 | — | — |

## Changed defaults

- 009-integer-list-coefficient-read#1: shared-zero → integer-list-filter
- 016-tangent-line-parabola#1: derivative-regression → vertex-of-difference
- 090-user-radical-roots-regression#2: graph-both-sides → bracket-regression
- 091-heldout-fixed-cubic-constraint#1: list-evaluation → parameter-regression
- 091-heldout-fixed-cubic-constraint#2: direct-arithmetic → parameter-regression
