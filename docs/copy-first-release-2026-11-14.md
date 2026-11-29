# Copy-first methods and loading progress — November 14, 2026

The solver now explicitly compares preserving the printed givens against constructing expressions, rearranging, calculating intermediate values, and substituting coordinates. A short calculator setup is not automatically an easier student workflow. The model, reasoning effort, mathematical checks, and bounded correction policy are unchanged.

## Why the reported bracket method could win

The existing selection penalty could recognize repeated coordinate substitution, but it could only rank the candidates discovery supplied. When discovery omitted the table representation, a cost penalty could not create it. Inline image transcriptions also prevented some whole-equation matches, so supported methods could miss exact graph-point certification and native table presentation.

The fix adds a narrowly checked representation alternative for affine same-line systems: reconstruct the copied second equation from both bracket entries, verify two distinct exact intercepts of the copied first equation, establish that the nondegenerate model determines the requested parameter, then submit the resulting table method through ordinary validation and ranking. Different coefficients and parameter names are covered. Incorrect points, changed models, wrong claimed answers, nonlinear models, and inappropriate solution-count conditions are rejected. This is not a rule that table methods must always win.

The approved example displays three calculator rows: the original graph, one native table, and the copied second equation fitted to those columns. It reads the answer from that fit, without an extra redraw. Exact fractions supplied by SolvePlot are identified as checked values; the explanation does not claim that rounded clicked graph labels display exact fractions.

## Loading and latency

- Prepare the existing hidden Desmos validator while discovery runs; preparation grants no validation result and does not bypass the normal gate.
- Show actual discovery, calculator-check, and explanation stages with a restrained animation and reduced-motion support. No invented percentages or countdowns.
- Keep checked steps usable while the explanation finishes, using the existing streamed delivery.
- Use a focused discovery prompt for recognized text structures, retaining the complete strategy catalog and safeguards. Images, uncertain matches, and correction retries retain the full library.
- Change the cache validation version so a prior cached discovery does not bypass the new behavior.

Fresh single-pass diagnostic, same GPT-6.1 Terra Low model:

| Measurement, 11 text cases | Before | After |
| --- | ---: | ---: |
| Mean discovery inference latency | 9.94 s | 9.55 s |
| Median discovery inference latency | 9.95 s | 9.34 s |
| Mean input tokens | 39,908 | 31,119 |
| Mean output tokens | 1,122 | 1,223 |

This is about 22% less prompt input and 4% lower mean discovery latency in a small diagnostic, not an end-to-end speed guarantee. Cache warmth differed, so observed request costs do not demonstrate cost savings. One image case took 8.53 s before and 11.98 s after; the full image prompt is intentionally retained. The browser test verifies stage behavior and concurrent preparation, not a measured production latency gain.

## Evaluation provenance and limits

- Four user/agent regression controls: the approved intercept example, changed fractions, parallel lines, and relative positions. The approved example is not held out.
- Five existing regression controls: a polynomial identity, tangent parabola, integer-list filter, quadratic points, and radical-root relationship. Existing labels are retained separately from method review.
- Two official College Board fallback cases: [practice test 6](https://satsuite.collegeboard.org/media/pdf/sat-practice-test-6-digital.pdf), Math module 2 questions 17 and 18.
- One image version of the approved example; not an additional independent problem.
- One additional public [Bedrock homepage](https://www.bedrockprep.com/) example, Problem 77m, diagram `p_ah7bc5e7`. Source answer B, 16. The diagram relationships were transcribed from the publicly visible explanation, so this is a text/geometry check, not a vision test. Table regressions (`p_2r2t4chl`), infinite solutions (`p_d0kkdx9h`), and parallel lines (`p_oso1gbgc`) redirected to sign-in; those protected questions were not accessed.

All 12 paired before/after captures supplied the correct answer. Both sets were replayed through the current selector, so this is not a historical production accuracy comparison. The baseline parallel-lines capture had no accepted Desmos method and fell back to algebra: a discovery/validation failure, not a problem where Desmos lacks a useful method. All 12 after captures retained a usable calculator method. The additional Bedrock case also returned the correct answer and working scalar fit, while acknowledging that similarity and corresponding sides require interpretation.

Real Desmos checked all 34 accepted calculator methods in the paired captures, two methods in a controlled bracket-only reconstruction, and two in the additional Bedrock check. All 38 loaded cleanly. Numeric probes confirmed the fitted parameters in the approved and changed-fraction examples and the Bedrock length. Invalid native-table data failed the negative control. A clean parser result alone is not treated as proof of mathematical correctness; the original givens, method assumptions, and target readouts were also reviewed.

Four fresh explanations passed the explanation checks and manual review, including a forced bracket-only discovery converted to a table. They explain table columns and `~`; the explicit repeated right-hand list is explained where used. Relative-position re-anchoring still discloses its setup reasoning.

API usage: **$1.628022 of the new $4 cap**, 29 requests. The on-disk ledger reserves bounded request costs before each call, retains uncertain reservations, and disables SDK automatic retries. No model comparison or model switch was performed. Private requests, answers, and traces remain under the ignored `.solveplot-debug/copy-first-20261113/` directory.

## Verification

- 898 repository tests passed; six additional API-budget tests passed.
- Typecheck, lint, production build, client-secret audit, and search audit passed.
- Public release-note check passed for November 14, 2026.
- Real solver component review at 1440 px and 390 px, dark and light themes: stage transitions, usable provisional rows, no horizontal overflow or runtime errors. Reduced-motion mode disables the animation. Authentication and API streaming were mocked with recorded fixtures; Desmos was real. This was not an authenticated production end-to-end solve.

## Production release

Deployed November 14, 2026: `dpl_6LMvDv1yyvvpncZBXnX7ZevJ8h5v`, Vercel status Ready, aliased to [solveplot.com](https://solveplot.com). No model routing, production environment settings, or remote database migrations were changed.

Public browser checks returned 200 for the homepage, solver, question bank, updates archive, and [new release entry](https://solveplot.com/updates/copy-first-methods-and-clearer-loading-2026-11-14). The release entry was visually checked on a phone-sized viewport. No page runtime errors or horizontal overflow were observed, and no paid production solve was submitted. The same build remains available at localhost:3000.
