# Strategy discovery and complete calculator workflows

Local update in `Developer/SolvePlot-landing`, November 6, 2026. GPT-6.1 Terra Low, the complete 80-strategy library, bounded recovery and lazy explanations remain. No UI change, model switch, commit, deployment or paid inference was made for this update.

**The demonstrated improvement is accepting and preserving a checked, complete factor fit while rejecting an incomplete graph workflow. Better first-call AI discovery has not been measured.** The new verifier does not generate a method, insert missing calculator rows or correct an answer.

## 1. Diagnosis: a clever representation without a finished workflow

Replacing the repeated power with a quadratic placeholder is useful. However, `y=24x²+60x+24` only exposes the placeholder roots, −2 and −1/2. It does not directly display positive integer factors or a minimum coefficient product. The previous representation test accepted that graph with an added burden score, even without a checked output-to-answer bridge. A correct answer card concealed the unfinished work.

The screenshot's original full candidate response is not available. Consequently, it is not possible to establish whether a complete fit was generated, rejected, ranked lower or absent in that particular solve. Controlled replay of the same authored fit through the preserved pre-change source does establish two pipeline barriers:

- Validation rejected it as an unproved integer extremum, without a way to check a candidate-supplied integer witness and global exclusion.
- The existing minimum-factor repair discarded the entire `identity-regression` technique before selection. With the original question wording, the old shared-zero search then won.

There was also conflicting generation advice: the candidate prompt required enumeration for integer factor extrema, even when a short fit plus an internal exact proof would suffice. The ranker's student-work accounting did not consistently expose work remaining after the final graph readout. The comparator itself has not been replaced with a technique hierarchy.

## 2. Best complete method investigated

This is an **agent-authored proposed/silver reference**, not a model-generated result or new human-approved gold method.

```text
b=1
x_1=[0,1,2]
24x_1^4+60x_1^2+24~(x_1^2+b)(cx_1^2+d)
b
```

Set the `b` slider to positive integers with step 1. Starting at 1, try 2. At 2, Desmos fits `c=24` and `d=12` with zero residual. Here `a=k=1`, so the final `b` row reads the requested product, **2**. The starting state stays at 1; the hidden answer-state check does not pre-fill the student's answer.

Suggested row explanations:

1. “Use `b` for the whole-number constant in the first factor. Start at 1 and increase it one at a time until the fit matches with positive integer coefficients.”
2. “These three inputs let Desmos compare the two sides of the given factorization. They give three different values of the repeated power.”
3. “Copy the original polynomial and its given factor shape, using 1 for `a` and `k`. The `~` sign asks Desmos to fit `c` and `d`; at `b=2`, check that both fitted values are positive integers and the fit matches.”
4. “This displays `b`. Since `a=1`, it also displays `ab`; SolvePlot's separate exact check confirms that no smaller positive integer product works.”

These are reviewed reference wording, not a newly generated explanation capture. The model may propose an equivalent complete workflow.

The fitted identity is `(x²+2)(24x²+12)`, equivalent to the user's `12(x²+2)(2x²+1)`. Only `c,d` are continuously fitted once `b` is fixed, so this is a linear fit rather than an unconstrained five-parameter regression. Both sides have degree two in the placeholder `t=x²`; the inputs give three distinct `t` values. Numerical agreement still is not our exact certificate.

The server separately checks all three coefficients using the candidate's positive integer witness. It excludes every smaller positive integer product, including nonmonic factors. For this question, `ab=1` forces `a=b=1`; coefficient equality would give a middle coefficient of 48, not 60. Thus 2 is attainable and minimal. The student is not asked to factor, expand or compare coefficients manually, and the explanation must not claim that the graph or rounded regression error proves the minimum.

Other investigations:

| Approach | Actual result and limitation |
|---|---|
| Original factor fit at `b=1` | `c≈25.5828`, `d≈27.3129`, maximum residual ≈3.3129; not an exact integer factorization |
| Original factor fit at `b=2` | `c=24`, `d=12`, residual 0; exact witness and minimum checked separately |
| Reduced quadratic plus factor fit | Runs and gives the same witness, but adds a placeholder transformation |
| Compact monic tests `f(-[1,2])` | Returns `[-12,0]`; tests those monic candidates only, not all integer factors |
| Reduced graph alone | Runs, but has no coefficient-product readout or complete minimum argument |
| Fit `ax_1+b~[0,0]` against both roots | Returns `a=b=0`; syntax-clean but invalid under the positive-integer requirement |

## 3. General discovery and completion changes

Within the existing candidate request, the model now supplies a compact `completion` audit: the output-to-answer bridge, a validity statement, numeric witness when applicable, and any unresolved operations. This is a deliverable check, not a hidden reasoning trace. Explicit unresolved work or duplicate witness symbols is rejected through the existing bounded correction path.

Candidate instructions challenge the weakest bridge with a genuinely different useful representation from the retrieved library. They count student work both before entering rows and after reading outputs. Integer optimization instructions now compare original factor forms, completed graphs and compact lists rather than mandating enumeration. These are instructions, not evidence that every future model call will comply.

The existing repeated-power retrieval hint now suggests fitting the supplied factor form with fixed integer controls and checking feasibility and global optimality separately. It does not contain this quartic's coefficients or answer. The entire library, including Claude's strategy 80, is byte-for-byte unchanged from the task-start snapshot. A claimed library match still does not count as an emitted method.

The available eight earlier full-prompt outputs show useful raw variation: proposed-solution lists and similarity proportions were emitted; a root-product identity fit was replaced by the existing root-product repair. Those calls predate this update and do not establish that the revised completion instructions improve retrieval influence. None is the missing raw quartic response.

## 4. Validation, repairs and ranking

`factor-minimum-verification.ts` is a **new bounded deterministic validator**, not a new deterministic solution planner. For a complete supported grammar, it checks a candidate-provided positive integer identity and rejects it if any smaller `ab` is feasible. Its limits are positive leading/constant coefficients at most 200, positive middle coefficient at most 10,000, and repeated power 1–12. Extra restrictions, other objectives, ambiguous wording and unsupported forms decline.

The exception to the continuous-fit rejection is bound to the original polynomial rows, an explicit positive integer slider, enough distinct transformed inputs, the certified answer state, and the correct result row. Arbitrary nonlinear fits, preassigned fitted coefficients, wrong equations and insufficient samples do not gain permission just by claiming the correct answer. Existing real-engine checks of both starting and answer states remain.

The old repair now preserves proposed identity fits for ordinary validation. A checked complete fit beats the older search through the existing student-burden comparator; no global regression preference was introduced. A reduced graph can remain as an alternative when accompanied by a checked complete bridge, with transformation and factor-interpretation burden charged. An incomplete one-line graph is rejected rather than credited just for its answer. Uncertified fits and a first feasible list entry remain insufficient evidence of a minimum.

Completion metadata survives the existing cached-method repair path. Candidate claims and server-verified completion are separate fields. Cache validation is v25 and retrieval is v9. Legacy missing completion remains parseable and is **not** treated as a general completeness certificate. Outside the supported family, the server cannot prove every model-supplied bridge.

**If the model fails to propose the short fit, this update does not manufacture it.** The prior shared-zero search can still be the fallback. This is a deliberate limit, not a claim that the original discovery problem has been permanently solved.

## 5. Claude handoff

Hash comparisons confirm that `relative-positions.ts`, its tests and document, cases 105–107, and the full gold-solutions file including gold 017 were preserved. Strategy 80, retrieval guidance, symbolic-line burden and the original bounded fallback remain in place; no competing implementation was added. The existing reference rows for 105, 106 and 107 were included in the real-engine audit.

One evidence discrepancy matters: Claude's report says “never generated” was confirmed, but its own evidence description says the cache contains only surviving methods. The defensible conclusion is that the re-anchored table was absent among survivors; without raw candidates, generation versus filtering cannot be determined. This update preserves Claude's document and records that qualification here.

## 6. Results and generalization

| Measure | Evidence |
|---|---|
| New authored factor fits | 3/3 selected after validation, with exact minima 2, 2, 4 |
| Changed inputs | Changed coefficients, variable `z`, and repeated power 3, producing a sixth-degree original polynomial |
| Counterexample | For coefficients 18,78,24, a valid monic fit gives 4 but a nonmonic factor gives 3; the false minimum is rejected |
| Other rejection controls | Wrong coefficients, continuous/nonpositive witnesses, fractional slider step, duplicate transformed samples, missing proof, extra conditions, different objective and answer mismatch |
| Historical A/B selection replay | 62/62 eligible selection results unchanged across 59 recorded attempts; one previously rejected candidate call reported separately |
| Earlier full-prompt outputs | 8 recorded outputs replayed, with unchanged recommendations; no fresh calls |
| Real Desmos v1.11.4 | 43/43 audited batches syntax-clean, with mathematical limitations retained rather than hidden |
| Original fit readouts | 2, 2, 4 in unchanged four-row answer states |
| Supplemental audit-only readouts | Fitted `(c,d)` values `(24,12)`, `(12,6)`, `(6,1)` and residual 0 for all three; three appended rows per diagnostic, not original model/student rows |
| Fresh answer accuracy / first-call discovery / generated explanation accuracy | Not measured |
| New model requests / usage cost | 0 / $0 |

The 43 batches comprise 13 unchanged calculator rowsets from eight recorded model calls, six authored starting/answer states, three supplemental diagnostic batches, six authored investigations, and 15 existing reference plans. They are not 43 independent questions or 43 semantically correct methods. In particular, the zero-factor counterexample runs cleanly while remaining mathematically invalid. The engine audit's fixed error-detection fixtures are separate from these 43 batches.

Existing references and historical captures cover polynomial identities, unknown factors, parameter fits, rational functions, Bedrock similarity, tangency, choice lists, sliders, invariants and the relative-position controls. Their recorded sources and labels are retained. No new external question was sourced, and unchanged historical rowsets are not new independent mathematical certification. The graph-only and degenerate-fit failures are incomplete/invalid methods for a problem that does have a useful Desmos route, not evidence that Desmos cannot help.

Local calculator batch p50/p95 were 81/87 ms, maximum 89 ms, including the auditor's 60 ms quiet window. These are calculator checks, not solve latency. The candidate-instruction/library/challenge token estimate increased from 29,704 to 30,096 (+392); this excludes schema and other request content and is not billed usage. The completion schema/output also adds overhead, and the changed prompt prefix needs a new matching provider cache. No cost or latency reduction is claimed.

Both existing ledgers are untouched. Using the existing helper's conservative microdollar ceiling, the original $5 ledger accounts for $4.937415, leaving $0.062585; the approved additional $1 verification ledger accounts for $0.927621, leaving $0.072379. Accounted amounts include retained unresolved reservations. No reservation was released, cap reset or new allowance assumed. A new full-production before/after comparison could not be conservatively reserved under the remaining allowance; earlier timeout reservations remain unresolved.

## 7. Explanation changes and remaining limits

The explanation request now receives the candidate's completion claim explicitly labelled as a claim, and any exact server check separately. It must explain the source, operation, purpose and useful output of each row together in concise beginner-friendly prose. For a transformed graph it must explain the placeholder; for a fit it must explain which letters are fitted and what `~` does; for a slider it must distinguish the starting setting from the answer condition. Math required must include operations after the final readout and distinguish internal verification from work the student performs.

Tests verify that this evidence and these instructions reach the explanation call. No new generated explanation or learner study establishes universal sentence accuracy or usability. The validator is not a theorem prover. Wording coverage, equivalent expression syntax, other integer domains, general nonlinear identifiability, conditioning, and misleading claims outside the bounded checks remain limitations. Candidate discovery and some burden estimates still depend on the model.

Validation passed: **778 application tests, five budget tests, lint, typecheck, webpack production build, client-secret audit, 103 public evaluation cases plus 17 reviewed gold examples, and diff checks**. A read-only localhost search audit recorded 46 routes, two resources and 21 crawler user-agent probes; it was not a production indexing verification. The production build ran in an isolated copy to preserve the active localhost server. No new API inference was needed for these checks.

## Evidence and reproduction

- [Raw/current selection, authored controls, protected hashes and prompt estimate](../evals/reports/evidence/workflow-completion-20261106-selection.json)
- [Real Desmos results, including invalid investigations](../evals/reports/evidence/workflow-completion-20261106-desmos.json)
- [Compact evidence summary](../evals/reports/evidence/workflow-completion-20261106-summary.json)

Task-start source: `.solveplot-debug/method-completeness-20261106/before-source.tar.gz`. The replay script requires the extracted snapshot and existing local captured journals; those private/local files are not recreated by the script.

```sh
node --import tsx scripts/check-workflow-completeness.mts
node --import tsx scripts/check-desmos-preflight.mts --results=.solveplot-debug/method-completeness-20261106/all-plans.json --output=evals/reports/evidence/workflow-completion-20261106-desmos.json
npm test
node --import tsx --test evals/benchmark/api-budget.test.ts
npm run lint
npm run typecheck
npm run eval:validate
npm run build -- --webpack
npm run audit:secrets
git diff --check
```

The calculator audit uses the real Desmos service, but none of these commands sends a paid model request. This update is local only and requires a separately authorized release before it changes solveplot.com.
