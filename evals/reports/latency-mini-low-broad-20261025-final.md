# Replay of latency-mini-low-broad-20261025 with the current server code

30 recorded runs; 1 default(s) changed; 0 would trigger a Desmos rescue; 0 not replayable. Latency columns are the recorded ones.

Runs: 30 (30 scored; representative 14, hard 16, gold 0).

| Metric | All | Δ all | Representative | Δ rep | Hard | Δ hard | Gold | Δ gold |
|---|---|---|---|---|---|---|---|---|
| Answer accuracy | 100% | 0 | 100% | 0 | 100% | 0 | — | — |
| Recommended = gold strategy | 76.7% | +3.4 ✓ | 78.6% | 0 | 75% | +6.2 ✓ | — | — |
| Recommended = gold or acceptable | 100% | +3.3 ✓ | 100% | 0 | 100% | +6.2 ✓ | — | — |
| Recommended = bad strategy | 0% | -3.3 ✓ | 0% | 0 | 0% | -6.3 ✓ | — | — |
| Recommended = unlabeled strategy | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Math-heavy default (math score ≥ 2) | 3.3% | +3.3 ✗ | 0% | 0 | 6.3% | +6.3 ✗ | — | — |
| Gold strategy listed (default or alternative) | 83.3% | 0 | 85.7% | 0 | 81.3% | 0 | — | — |
| Default is a Desmos way | 96.7% | 0 | 92.9% | 0 | 100% | 0 | — | — |
| Lists both a Desmos way and a math way | 90% | 0 | 92.9% | 0 | 87.5% | 0 | — | — |
| Only one method listed | 6.7% | 0 | 7.1% | 0 | 6.3% | 0 | — | — |
| Default fell back to generic (paper) math | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Default cites a library strategy | 93.3% | 0 | 100% | 0 | 87.5% | 0 | — | — |
| Library miss (detected trick never tried) | 3.3% | 0 | 0% | 0 | 6.3% | 0 | — | — |
| Avg Desmos rows (default) | 2.9 | -0.07 ✓ | 2.5 | -0.07 ✓ | 3.25 | -0.06 ✓ | — | — |
| Avg manual-math score (default) | 0.2 | +0.07 ✗ | 0.07 | 0 | 0.31 | +0.12 ✗ | — | — |
| Avg hidden derivation (calculator defaults) | 0.17 | +0.04 ✗ | 0.07 | 0 | 0.25 | +0.06 ✗ | — | — |
| Avg methods listed | 2.33 | -0.07 ✗ | 2.43 | 0 | 2.25 | -0.13 ✗ | — | — |
| Avg distinct method families listed | 2.03 | -0.04 ✗ | 2.07 | +0.07 ✓ | 2 | -0.13 ✗ | — | — |
| Explanation rubric score (0–1) | 0.92 | 0 | 0.94 | 0 | 0.9 | 0 | — | — |
| Solver failure rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Clarification rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Validation retry rate | 13.3% | 0 | 21.4% | 0 | 6.3% | 0 | — | — |
| Desmos retry rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Explanation fallback rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Infrastructure failures (excluded) | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Time to first useful result p50 (ms) | 14348 | 0 | 13779 | 0 | 14348 | 0 | — | — |
| Time to first useful result p75 (ms) | 17621 | 0 | 21046 | 0 | 17377 | 0 | — | — |
| Time to first useful result p95 (ms) | 38057 | 0 | 38057 | 0 | 49306 | 0 | — | — |
| Complete p50 (ms) | 18568 | 0 | 18448 | 0 | 18807 | 0 | — | — |
| Complete p95 (ms) | 43712 | 0 | 43712 | 0 | 54010 | 0 | — | — |
| Output tokens per solve | 3690.87 | 0 | 3774.43 | 0 | 3617.75 | 0 | — | — |

## Changed defaults

- 009-integer-list-coefficient-read#1: answer-choice-list → integer-list-filter
