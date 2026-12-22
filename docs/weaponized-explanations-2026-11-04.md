# Student effort, explanations, and solve loading

Local update in `Developer/SolvePlot-landing`. No deployment, model change, live inference, or new dependency. Existing unrelated local changes are preserved.

## Strategy and validation

The comparator already prioritizes student mathematics over row count and does not rank techniques by a fixed ladder. That ordering stays intact. A new construction floor charges an introduced `(x-p)(x-q)` root-factor form for both its construction and its mathematical fact; copying a form already printed in the question is exempt. An explanation must describe why the factors vanish at the roots and where the leading coefficient comes from. Honest disclosure of a charged formula is allowed instead of rejecting every mention of paper algebra.

The contradictory instruction prohibiting combined techniques is removed: graphing roots and fitting the given relationship is one complete workflow. Retrieval and existing library entry 78 now investigate that representation. All 79 entries remain; the supplied coefficients are not inserted into the prompt.

Case 103 records the user's human-approved graph-root-product method, with pinned reviewed-content provenance. The actual seven rows include the two root-coordinate definitions, approximately -37.992931450 and -2.632068550. These are authored fixture coordinates calculated offline, not a new observed browser readout.

A bounded validator proves that a positive-parameter quadratic's root product is a constant multiple of the stated positive affine relationship. For this example, the constant coefficient is exactly four times that relationship and the leading coefficient is 32, giving 1/8. It separately checks positive sample assignments, the original graph polynomial, two distinct real root approximations, precision, the unchanged regression relation, and the final fitted readout. Only verified sample/root assignments bypass the derived-number guard. It sets a graph window containing both roots and the vertex. Unsupported wording, added restrictions, other workflows, or varying ratios decline this proof. The initial implementation only validated a proposed method; it did not supply a missing candidate. The corrective follow-up below addresses that gap.

## Explanation contract

Fresh generated calculator explanations must supply a concise Math required disclosure of concepts, manual algebra, manual calculations, and operations delegated to Desmos, using the existing field and schema. The UI title now reads “Math required.” A claim of “No math required” is rejected; so is “Manual algebra: None” when the selected method has derivation steps. Existing bounded explanation retry/fallback handles omissions. Legacy cached and authored explanations remain readable rather than receiving invented generic disclosures.

Each row still uses one paragraph of 1–3 sentences, at most four, describing source, purpose, calculator operation, and connection to the answer. Existing basic-algebra explanations must describe both-side operations and cancellation. These checks catch specific omissions, not every semantic error. Some costs remain model-reported. New disclosure requirements may trigger the existing retry when a response omits them; no latency improvement is claimed.

For the approved method, a suitable disclosure is: “Concepts: roots make the polynomial zero; their product multiplies the two coordinates. Positive sample values are allowed because k is constant. A regression fits k to the given relationship. Manual algebra: None. Manual calculations: None. Desmos: root finding, arithmetic, and parameter fitting.” The internal exact proof is not assigned to the student.

## Loading and checks

Submitting retains the existing question display and shows a solution-shaped skeleton for the answer, idea, and rows. The indeterminate label says “Question received. Preparing your solution…” without fabricated stages or percentages. CSS opacity motion respects reduced motion. Existing progressive validation and explanation handling remain unchanged; unverified rows are not revealed early. No new request or animation library is added.

Validation: 723 application tests; three budget tests; lint, typecheck, build, client-secret audit, evaluation schema validation (99 public cases and 16 reviewed prompt examples), and diff checks. Local search audit recorded 45 routes, two resources, and 21 local user-agent probes. These are localhost checks, not search-engine access verification. Build ran in an isolated copy to preserve the running preview.

Tests cover the approved selector workflow, changed coefficients/samples, inaccurate or duplicate roots, illegal samples, changed graphs/relations, extra restrictions, factored-form disclosure, and student-work-first ranking. Existing approved regression tests also pass. Exact proof evidence is in `evals/reports/evidence/weaponized-root-proof-20261104.json`.

No external services or paid inference were used. Real-Desmos and fresh authenticated end-to-end solves were not run under the no-network instruction; numerical proof and syntax normalization are not substitutes for a fresh engine audit. No measured model discovery, explanation quality rate, or latency claim is made. Production is unchanged.

## Corrective follow-up: screenshot workflow, November 5

The next screenshot still showed a five-row identity fit followed by a rearranged quotient. Reconstructing those exact rows exposed three remaining contradictions:

- The full source recognizer accepted the earlier “roots” fixture but missed “In the given equation” and “product of the solutions to the given equation.”
- The construction detector missed indexed inputs such as `(x_1-u)(x_1-v)` and the word “solutions,” leaving the factor construction undercharged. The final quotient also needed its own rearrangement charge.
- The candidate instructions still said never to reuse multiplied clicked decimals and suggested fitting factors instead. That directly conflicted with the approved checked-root workflow.

The parser now accepts the screenshot's complete wording without discarding restrictions. A bounded native plan supplies the original graph, two sufficiently precise root coordinates, and the original root-product fit when generation omits that method. It derives coefficients and answers from the source rather than matching this question's numbers. The exact constant relationship must hold before trying permitted positive samples; a same-value coincidence at `a=b` is insufficient. Roots, sample restrictions, finite values, relative numerical error, and the final exact relationship are checked. The recipe declines when its nine-decimal coordinates cannot preserve accuracy, including tiny roots rounded to zero. It does not claim those coordinates were observed in a live browser.

Ranking now independently counts the introduced factor form and the rearranged quotient, including indexed variables and “solutions” wording. Supplied factor forms and fits of the original relationship remain exempt. Explanations for the more demanding alternative must disclose both operations. No fixed ranking between graphs, lists, sliders, or regressions was introduced. The model instructions now permit checked root reuse while requiring independent support for exact values.

For the screenshot, the recommended workflow is the original quadratic with `a=b=100`, checked approximate root coordinates, `p*q~k(5a+3b)`, then `k`. Its seven rows beat the five-row identity fit because they require less student algebra. The identity fit remains an available alternative. Fresh selection, cached entries including retry entries, and reopened saved solutions use the repair without a model call. Cache validation is v21. Already displayed in-memory results are not remotely replaced; reopen the problem from History or start a new solve on localhost to load the updated result.

Offline evidence: [four source variants and ten order-varied selection checks](../evals/reports/evidence/root-product-discovery-20261105.json). The screenshot candidate is an authored reconstruction, not a recovered API response. Changed coefficients and labels are agent-authored controls. These deterministic checks do not measure repeated model discovery. The general source parser remains bounded, so unsupported wording and other mathematical families still depend on ordinary candidate generation and validation.

Final checks: **739/739 application tests**, **3/3 budget tests**, lint, typecheck, production build, client-secret pattern audit, evaluation-schema validation, and diff checks. The isolated build did not load `.env.local`; its secret scan checks key-shaped patterns, not configured local secret values. The local search audit passes for 45 routes, two resources, and 21 user-agent probes. Two earlier suite runs hit wall-clock timeout assertions during long execution stalls; the unchanged timing tests pass in the final complete run (17.90 seconds). No timeout assertion was weakened. Build ran in an isolated copy, preserving the active localhost preview. No paid inference, external service calls, commit, or deployment. Production is unchanged.

Free reproduction:

```sh
node --import tsx --import ./tests/no-network.ts scripts/check-root-product-workflow.mts
npm test
npm run typecheck
npm run lint
npm run build
npm run audit:secrets
npm run audit:search -- --base=http://localhost:3000 --verify
```
