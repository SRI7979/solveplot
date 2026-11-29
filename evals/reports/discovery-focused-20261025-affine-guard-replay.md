# Replay of discovery-focused-20261025 with the current server code

32 recorded runs; 8 default(s) changed; 0 would trigger a Desmos rescue; 0 not replayable. Latency columns are the recorded ones.

Runs: 32 (32 scored; representative 6, hard 26, gold 0).

| Metric | All | Δ all | Representative | Δ rep | Hard | Δ hard | Gold | Δ gold |
|---|---|---|---|---|---|---|---|---|
| Answer accuracy | 100% | 0 | 100% | 0 | 100% | 0 | — | — |
| Recommended = gold strategy | 62.5% | +25 ✓ | 33.3% | 0 | 69.2% | +30.7 ✓ | — | — |
| Recommended = gold or acceptable | 87.5% | +25 ✓ | 100% | 0 | 84.6% | +30.8 ✓ | — | — |
| Recommended = bad strategy | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Recommended = unlabeled strategy | 12.5% | -25 ✓ | 0% | 0 | 15.4% | -30.8 ✓ | — | — |
| Math-heavy default (math score ≥ 2) | 12.5% | +6.2 ✗ | 0% | 0 | 15.4% | +7.7 ✗ | — | — |
| Gold strategy listed (default or alternative) | 78.1% | +18.7 ✓ | 66.7% | 0 | 80.8% | +23.1 ✓ | — | — |
| Default is a Desmos way | 93.8% | 0 | 100% | 0 | 92.3% | 0 | — | — |
| Lists both a Desmos way and a math way | 93.8% | 0 | 100% | 0 | 92.3% | 0 | — | — |
| Only one method listed | 6.3% | 0 | 0% | 0 | 7.7% | 0 | — | — |
| Default fell back to generic (paper) math | 6.3% | 0 | 0% | 0 | 7.7% | 0 | — | — |
| Default cites a library strategy | 93.8% | 0 | 100% | 0 | 92.3% | 0 | — | — |
| Library miss (detected trick never tried) | 9.4% | 0 | 0% | 0 | 11.5% | 0 | — | — |
| Avg Desmos rows (default) | 2.69 | +0.06 ✗ | 2.33 | 0 | 2.77 | +0.08 ✗ | — | — |
| Avg manual-math score (default) | 0.28 | +0.06 ✗ | 0 | 0 | 0.35 | +0.08 ✗ | — | — |
| Avg hidden derivation (calculator defaults) | 0.07 | 0 | 0 | 0 | 0.08 | 0 | — | — |
| Avg methods listed | 2.31 | -0.13 ✗ | 2.67 | 0 | 2.23 | -0.15 ✗ | — | — |
| Avg distinct method families listed | 1.97 | -0.09 ✗ | 2.17 | 0 | 1.92 | -0.12 ✗ | — | — |
| Explanation rubric score (0–1) | 0.89 | 0 | 0.86 | 0 | 0.89 | 0 | — | — |
| Solver failure rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Clarification rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Validation retry rate | 9.4% | 0 | 33.3% | 0 | 3.8% | 0 | — | — |
| Desmos retry rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Explanation fallback rate | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Infrastructure failures (excluded) | 0% | 0 | 0% | 0 | 0% | 0 | — | — |
| Server methods ready (before browser verification) p50 (ms) | 13543 | 0 | 15332 | 0 | 13371 | 0 | — | — |
| Server methods ready (before browser verification) p75 (ms) | 18501 | 0 | 31775 | 0 | 15846 | 0 | — | — |
| Server methods ready (before browser verification) p95 (ms) | 42538 | 0 | 47345 | 0 | 25607 | 0 | — | — |
| Complete p50 (ms) | 17965 | 0 | 19598 | 0 | 17421 | 0 | — | — |
| Complete p95 (ms) | 46239 | 0 | 52498 | 0 | 29092 | 0 | — | — |
| Output tokens per solve | 3388.25 | 0 | 4483.33 | 0 | 3135.54 | 0 | — | — |

## Changed defaults

- 009-integer-list-coefficient-read#1: shared-zero → integer-list-filter
- 009-integer-list-coefficient-read#2: shared-zero → integer-list-filter
- 090-user-radical-roots-regression#1: parameter-regression → bracket-regression
- 090-user-radical-roots-regression#2: graph-both-sides → bracket-regression
- 091-heldout-fixed-cubic-constraint#1: identity-regression → parameter-regression
- 091-heldout-fixed-cubic-constraint#2: identity-regression → parameter-regression
- 093-heldout-radical-roots-regression#1: intercept-read → bracket-regression
- 093-heldout-radical-roots-regression#2: parameter-regression → bracket-regression
