# Calculator products and duplicate graphs — November 10, 2026

This local change addresses two user-supplied solver regressions. Production and the configured model were not changed. No paid requests were made ($0 of the authorized $4 experiment limit).

## Findings

1. The calculator normalizer interpreted every multi-letter left-hand side except strings made only of x/y as a helper name. Consequently `ay=...` became `a_{y}=...`, changing multiplication into a separate variable. Removing an explicit multiplication sign on one pass could trigger the same change on the next pass. This behavior is deterministically reproduced from the source. The original raw model response was not recovered, so we cannot determine whether that particular response already contained a subscript before normalization.
2. Condition validation recognized equations containing both x and y as graphs, but did not recognize scalar function definitions `f(x)=...` as plotted curves. Its correction instructions requested both original graphs, encouraging redundant `y=...` rows even when the functions already drew them.
3. Explanation validation did not distinguish an admission that the calculator method was broken from a prose-quality failure. The fallback and streamed error message could still call those steps complete.

## Changes

- Preserve products such as ay, ty, ab, abc, and xy through repeated normalization. Restrict helper-name repairs to recognizable names and numeric suffixes; preserve explicit subscripted identifiers and products of separately declared scalars.
- Accept scalar function definitions as graph evidence. Compact exact duplicate y= graph rows, remapping structured references and row references in accompanying metadata. Restricted or different graphs remain separate.
- Add an exact rational determinant/intercept proof for a bounded, completely recognized family of linear no-solution questions. Extra conditions, nonlinear or degenerate cases, ambiguous roots, and unsupported wording decline this repair and retain normal solving/validation.
- Supply a three-row derivative regression for recognized equations and a derivative alternative alongside the direct slider for recognized two-equation systems. The latter explicitly discloses collecting terms and isolating y. Equal slopes alone never establish no solution: distinct intercepts are checked exactly and both function graphs remain present.
- Repair recognized cached and saved methods without paid regeneration; changed rows receive fresh validation IDs. Keep only the source-proved calculator plans for these recognized cases, so a broken variant cannot survive under another technique name.
- Treat explicit admissions of broken rows as method failures. Persist an invalid verdict, skip prose retries/fallback, and retract streamed provisional rows. Ordinary explanation-network failures retain their existing retry behavior.
- Bump the validation version so fresh requests cannot silently reuse earlier normalization semantics.

## Verification

User regression 1:

```
4x - 6y = 10y + 2
ty = 1/2 + 2x
```

The no-solution value is t=8. Both slopes are 1/4 and the intercepts are -1/8 and 1/16. The direct slider and derivative alternative each use three rows.

User regression 2:

```
3(kx + 13) = (48/17)x + 36
```

The no-solution value is k=16/17. Defining both sides as functions and matching their derivatives uses three rows. The intercepts are 39 and 36, so the lines are distinct. The fitted decimal needs interpretation as the exact fraction; the explanation discloses that step.

Real Desmos v1.11.4 passed 15 plans across the two user cases and authored coefficient/sign/order and fractional-parameter controls. Original rows were checked and captured before diagnostic expressions were appended in the isolated audit calculator to read the fitted parameter, slope difference, and intercept difference. This was an actual engine check, not an authenticated production solve. Evidence: `evals/reports/evidence/parallel-lines-20261110.json`.

Offline regression tests cover repeated normalization, intentional subscripts, coefficient variants, impossible/coincident cases, unsupported restrictions, exact graph deduplication, row-reference mapping, cached/saved repair, authored alternatives without model calls, and invalidation instead of prose fallback. The final full suite passed 875 tests. Typecheck, lint, and production build passed. The rebuilt app is served on localhost:3000; a fresh guest browser smoke check verifies the Solver loads without requesting a solve or tutor response. These checks do not exercise real authenticated model calls.

These protections address the reproduced failure classes. They do not establish that arbitrary future model-generated mathematics can never be wrong. No model comparison was necessary to reproduce or fix either code defect, and no new model recommendation is made.
