# Original constraints instead of manual substitution

Local changes in `Documents/Desmo`, with GPT-6 Luna Low unchanged. No deployment, UI changes, new modes, extra unconditional inference, or replacement symbolic engine. The application has one Desmos-first selection policy; no separate Weaponized/Desmos First/Fastest mode controls exist to modify.

## Root cause, reproduced before changing behavior

The existing exact rational reducer already proves the answer is 980. Its native-plan recognizer required `Real numbers x and y satisfy ...`. The supplied `What is the value ... when ...` wording returned no plan, and retrieval produced no constrained-target hint. The full curated library was still present.

Ranking also undercounted construction effort. In a constructed pair using the pre-change source, both two-row methods passed validation and received cost 2 when the model reported zero derivation. The substituted function won on its lower simplicity rung. The regression was not rejected. Checking whether numeric literals came from the question did not expose rearrangement and repeated substitution using those same literals. See [pre-change diagnosis](../evals/reports/evidence/invariant-outsourcing-20261027-before-diagnosis.json).

The original user solve's raw trace was unavailable. A subsequent two-attempt live baseline from the preserved pre-change source reproduced the failure: one first response proposed a substituted function; the other proposed `2(20)^2+9(20)`. Neither proposed the original-constraint fit. The second attempt's conditional rescue exhausted its 8,000-token allowance. This is observed discovery failure, not evidence that validation rejected an emitted good fit.

## Changes

- Extended the existing invariant plan's complete grammar to target-first and condition-first wording, two to four one-letter variables, and up to three affine equations. Unsupported wording, additional domains, inequalities, nonlinear constraints and unknown symbols decline safely.
- Reused exact affine elimination and polynomial reduction to prove the target constant over the entire solution space. No samples or zero residual are used as proof. Inconsistent conditions cannot produce a plan.
- Fit the original equation, or bracket corresponding sides of multiple equations, then evaluate the original target. Simultaneous variable renaming avoids Desmos coordinate variables. The supplied question now uses:

  ```text
  2p+q~20
  8p²+18p+8pq+9q+2q²
  ```

  Row 2 returns **980**. The existing authored explanation and cache/saved-plan repair paths are reused.
- Retrieval now identifies this structure regardless of whether the constraint or target comes first. Its guidance asks for original-constraint fitting, an independent invariance proof, and explicit accounting for construction effort. The full strategy library remains the stable prefix; the new gold fixture is not inserted into the model prompt.
- A bounded construction-cost floor recognizes equivalent function rewrites that eliminate original variables. Repeated inserted affine expressions count as additional work. The supplied substitution receives four construction steps even if the model reports zero; direct transcription receives none. This is a ranking penalty, not a syntax rejection.
- A normalized row-length proxy breaks otherwise equal effort ties. It does not reject long original expressions or override mathematical validity. Existing Desmos-first ordering, rescue limits, verification gates, and lazy explanations remain. Cache validation is v14.

## Repeated checks

Ten supported variants cover changed coefficients, renamed variables, negative and fractional coefficients, cubic targets, multiple constraints with free parameters, and uniquely determined solutions. Each selected the complete two-row method 20 times: **200/200 local deterministic selections**. All **30/30 real Desmos checks** (three per variant) were clean, and row 2 matched the exact expected value within the readout tolerance. Numerical engine checks confirm execution; the exact reducer supplies the universal proof. [Selection evidence](../evals/reports/evidence/invariant-outsourcing-20261027-selection.json), [engine evidence](../evals/reports/evidence/invariant-outsourcing-20261027-desmos.json).

Fourteen negative/out-of-scope fixtures decline, including varying targets, incompatible equations, extra assumptions and variable denominators. A separate test verifies that `2p+q~20; p+q` is rejected as underdetermined. Ordinary one-variable graphing remains on its existing path. The exact supplied problem is pinned as human-approved case 100; changed-coefficient variants are engineering tests, not human-approved or newly sourced SAT questions.

The 32 captured discovery winners retain identical rows. Another 21 historical reliability captures all produce engine-clean winners after current selection; this does not certify every explanation. [32-case replay](../evals/reports/evidence/invariant-core32-20261027.json), [21-case engine audit](../evals/reports/evidence/invariant-reliability-20261027-desmos.json).

## Fresh production-pipeline comparison

Two fresh application-cache attempts per version on the same supplied text, serial, with the same model, Low reasoning, priority, full library and output limits. The baseline bundle substitutes only preserved pre-change source files; the running app was never rolled back. Prompt guidance and deterministic selection are the experimental changes. These are complete server-pipeline times, excluding image upload and browser verification.

| Metric | Before | Updated |
|---|---:|---:|
| Correct stated answer | 2/2 | 2/2 |
| Direct original-constraint method recommended | 0/2 | 2/2 |
| Direct fit in raw first response, inspected semantically | 0/2 | 1/2 |
| Completion times | 11.00, 51.95 s | 5.71, 7.65 s |
| Mean reasoning tokens per solve | 4,768.5 | 698.5 |
| Candidate / paid explanation calls | 3 / 2 | 2 / 0 |
| Mean usage-derived cost | $0.015328 | $0.010321 |

Both updated winners return **980 in real Desmos**. One updated first response supplied a valid bracket fit using `x_1,y_1`; the exact family selected its canonical equivalent using `p,q`. The other proposed a slider method, so that winner was added deterministically. Raw technique-ID scoring misses the first fit because it uses `bracket-regression` rather than the gold `parameter-regression` label. Do not describe both wins as spontaneous model discovery. [Before run](../evals/reports/invariant-before-20261027.md), [updated run](../evals/reports/invariant-after-20261027.md), [verified readouts](../evals/reports/evidence/invariant-after-20261027-readouts.json).

This tiny comparison does not establish p95 or a general speed/cost improvement. The old slow run included a failed rescue; cache conditions also differed. The first updated call was uncached and cost $0.018568, while its warm repeat cost $0.002074. Baseline first candidate calls were warm, but its rescue was uncached. The local proof/selection checks have per-case medians below 1 ms, with a 15.3 ms initialization maximum. No extra model call is introduced by these checks.

## Limits, budget and validation

The proof remains bounded to supported polynomial syntax and affine constraints. General nonlinear invariance, arbitrary prose, subscripts in source variable declarations, and image transcription correctness are outside this change. The construction-cost detector catches a specific generalizable class of equivalent variable-eliminating function rewrites; it is not a universal measure of hidden student algebra. Existing verification remains necessary.

The four live solves used approximately **$0.051298**. The original shared $5 ledger now accounts for **$4.893276**, including all three historical unresolved reservations. No cap was reset. No further paid testing is needed.

Validation: **665 application tests**, ESLint, TypeScript, production build, client-secret audit, evaluation schemas (100 cases plus 16 prompt examples), and diff checks pass. Duplicate generated Next type files were archived outside the generated directories before rerunning typecheck. Localhost 3000 responds successfully; no production deployment.

Free reproduction:

```sh
node --import tsx scripts/check-invariant-outsourcing.mts
node --import tsx scripts/check-desmos-preflight.mts --results=.solveplot-debug/invariant-outsourcing-plans.json --output=evals/reports/evidence/invariant-outsourcing-20261027-desmos.json
```
