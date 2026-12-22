# Simpler Desmos representations and hidden setup work

Local follow-up in `Developer/SolvePlot-landing`, November 6, 2026. The user identified **localhost** as the source of the reported method. Terra 6.1 Low, the complete 79-strategy library, hint retrieval, bounded recovery, lazy explanations, and existing mathematical checks remain. No UI changes, commit, deployment, model switch, or unconditional extra request were added. Cache validation is v24; retrieval is v8.

**The implementation improves discovery instructions and corrects observable workload undercounting. It does not establish a new live discovery improvement. Both new baseline requests timed out without candidates or usage, and no revised-prompt inference was run.**

## Diagnosis

The supplied question asks for the smallest positive-integer `ab` in `24x⁴+60x²+24 = k(ax²+b)(cx²+d)`. The user-transcribed calculator workflow tests 576 pairs through `24(P/Q+Q/P)=60` and returns 2. Its original candidate response was unavailable. Consequently, this investigation cannot establish whether a shorter method was absent from generation, rejected, or outranked in that specific localhost solve.

The code exposed actionable gaps:

- Retrieval lacked an explicit repeated-power cue, and its factor wording missed “factors in the form.” The complete library was present, so a missing library was not the cause.
- Candidate instructions still described a fixed order for investigating techniques. They could accept a constructed search without explicitly challenging its representation.
- The introduced reciprocal coefficient condition was not independently charged for matching and eliminating coefficients. The existing native shared-zero search also undercounted its preparation. Automatic evaluation does not make those constructions free.
- Evaluation case 031 already covers this supplied problem, but documented only the list-oriented preference and understated its derivation burden. It now records the graph as a conditional acceptable alternative with its required factor interpretation and minimum proof. This is an agent-reviewed addition, not a newly human-approved gold method.

The existing native minimum-factor fallback remains a finite search. It has not been replaced with a forced graph solution, and its recognizer was not broadened to patch this incident's wording. Future discovery still depends on the model proposing a better representation.

## Best verified alternative and its limits

Among the methods examined, the shortest setup is:

```text
y=24x^2+60x+24
```

Here the calculator's horizontal variable stands for the original repeated expression `x²`. The reduced polynomial's roots are −2 and −1/2, identifying primitive integer factors `t+2` and `2t+1`. Returning to the original variable gives `x²+2` and `2x²+1`. Either primitive factor has coefficient product 2. Positive integer scaling only increases that product, and `12(2x²+1)(x²+2)` attains it. Thus the minimum is **2**.

Negative roots of this *formal factor polynomial* are useful even though a real original `x²` cannot be negative. They are not real roots of the original quartic. The calculator does not display `ab=2` on this graph: the factor interpretation and minimum argument are genuine student prerequisites. This is a low-setup alternative, not a zero-math workflow or a proof of universal optimality.

| Examined workflow | Actual result | Student-work assessment |
|---|---|---|
| User-transcribed 576-pair search, four rows | 2 | Runnable, but its reciprocal test hides coefficient derivation |
| Reduced quadratic, one graph row | Roots −2 and −1/2 | Least typing; requires root-to-integer-factor interpretation and a minimum argument |
| Existing six-row shared-zero search | 2 | Automates comparison, but requires the repeated-power replacement, factor-zero construction, and justified bounds |
| Graph plus copied roots and GCD-based integer reconstruction | 2 | Works for the checked rational roots; introduces a denominator theorem, GCD formula, and precision check, so it was not promoted as simpler |
| Continuous identity fit with free coefficients | About 655.5605 for `ab` | Syntax-clean, but neither integer constrained nor a minimum proof; rejected |

Graph readouts were checked separately with diagnostic root evaluations; those rows are authored audit rows, not model-generated output or part of the one-row setup. The GCD experiment likewise starts with authored values corresponding to the graph roots. It is not evidence that a model independently found them.

## General changes

Repeated powers now trigger a retrieval hypothesis about a lower-degree representation across changed coefficients, variables, and exponents. It directs the model to verify every term, preserve the transformed domain where relevant, compare graph/fit/search workflows, and justify integer extrema. A cue is not a proof or an automatic answer. Broader factor phrasing retrieves the same existing library techniques.

The existing candidate call now explicitly asks: “Have we found the easiest Desmos representation, or merely the first correct one?” It compares promising representations internally before polishing a derived filter or multidimensional search. It does not enumerate every technique, expose a reasoning transcript, or make another unconditional request. No question coefficients or answers were added to the prompt or library.

Ranking continues to prioritize student mathematical burden before practical effort. A narrow observable check charges introduced reciprocal factor conditions for coefficient matching and elimination; supplied reciprocal relationships and large lists alone receive no such penalty. The existing native search's cost now includes its actual preparation. Authored controls show that an honestly costed graph can beat that search while retaining the valid search alternative. No fixed preference for graphs, regressions, or lists was introduced.

The extremum validator now recognizes “smallest” and “largest,” closing a wording gap in the existing rejection of one unconstrained factor fit as an integer optimum. Explanation instructions require concise source, purpose, calculator action, and next-readout wording, including any transformation, constructed coefficient condition, or root interpretation. There was no new generated-explanation audit, so better future prose remains unmeasured.

## Evidence and generalization

[Replay evidence](../evals/reports/evidence/representation-discovery-20261106-replay.json) records raw preferences, all proposed candidates, selection before this update, current selection without family repair, and current selection with existing repairs for **eight previously captured full-prompt calls**. These are the earlier boundary, public Bedrock similarity, proposed-solution, and root-product comparison. Their before/after phase labels belong to that earlier study, not this update. Their winners remain unchanged under this update.

The broader historical comparison preserves **62/62 selection results across 59 recorded attempts**, including rejected/null outcomes. This is selection replay, not repeated discovery or fresh mathematical certification.

[Real Desmos checks](../evals/reports/evidence/representation-discovery-20261106-desmos.json) ran **39/39 batches without engine errors**: 13 original prior-model plans, 14 authored experiments, and 12 existing reference plans. This includes the mathematically inadequate continuous-fit control; engine acceptance alone does not make a method valid.

Changed factor cases use `18x⁸+78x⁴+24` and `6x⁶+13x³+6`. The reduced polynomials yield minimum coefficient products **3** and **6**, respectively. Independent exact enumeration of every positive-integer factorization verifies minima 2, 3, and 6 for all three cases. These are authored controls, not new model discoveries. [Exact certificates and failed-request accounting](../evals/reports/evidence/representation-discovery-20261106-verification.json) retain the witnesses.

The 12 existing reference checks cover systems, tangency, integer-factor extrema, higher-degree graphs, equivalent factor forms, similarity, rational identities, polynomial identities, quadratic roots, invariants, and strategic-value statement testing. Their recorded readouts and provenance are in [reference-plan evidence](../evals/reports/evidence/representation-discovery-20261106-reference-plans.json). Case 031 repeats the supplied problem and is not independent coverage. References remain authored methods; graph-only checks do not newly certify all their explanations. No fresh external evaluation questions or image-input tests were obtained, and no case was silently removed because its method failed.

## Live testing, performance, and budget

Two baseline candidate requests used the real production prompt/schema, Terra Low, the full library, priority processing, and an 8,000-token output cap. Both timed out without candidates or usage, after approximately 326.80 and 116.79 seconds including token counting. These are failed-request elapsed times, not completed-inference latency statistics. There is no after inference, new discovery rate, answer-quality comparison, or measured cost/latency improvement. No retry was made.

The original $5 ledger remains unchanged at **$4.937414 accounted**, leaving **$0.062586**, including its three unresolved reservations. The previously approved $1 supplement now accounts for **$0.927621**: **$0.324900** from the earlier eight completed calls and **$0.602721** retained for these two unresolved requests. **$0.072379 remains in that supplement.** Their unknown actual charges are not treated as zero. No ledger was reset, reserve released, or new allowance assumed.

The revised instruction string adds 1,867 characters relative to this task's preserved baseline; no new paid token count was made for it. A changed prompt/library prefix must warm the existing provider cache again. End-to-end impact is unmeasured. Calculator batch timings are local engine checks, not solver inference timings.

## Validation and reproduction

Passed: **758 application tests, five budget tests, lint, typecheck, production build, client-secret scan, 100 public evaluation cases plus 16 reviewed examples, and diff checks**. After the evaluation-label update, 43 targeted tests also passed. The local search audit passed 46 routes, two resources, and 21 crawler user-agent probes. These are not production crawler/indexing claims. The build used a temporary copy to preserve the running development server; `http://localhost:3000/solve` returns HTTP 200.

The immediately preceding source is preserved under `.solveplot-debug/representation-discovery-20261106/before-source.tar.gz`. Raw requests and failed journals remain local in that directory. Free reproduction:

```sh
node --import tsx scripts/report-representation-discovery.mts
node --import tsx scripts/check-desmos-preflight.mts --results=.solveplot-debug/representation-discovery-20261106/all-plans.json --output=evals/reports/evidence/representation-discovery-20261106-desmos.json
npm test
node --import tsx --test evals/benchmark/api-budget.test.ts
npm run lint
npm run typecheck
npm run build
npm run audit:secrets
npm run eval:validate
npm run audit:search -- --base=http://localhost:3000 --verify
git diff --check
```

`scripts/compare-representation-discovery.mts` defaults to a free preview; `--live` is billable, preserves the existing ledger, and refuses to overwrite the fixed journals. Do not rename a run to repeat the timed-out calls. Desmos/browser checks use network access but do not call OpenAI inference.

The new cues and workload checks are bounded. They do not prove arbitrary domains, nonlinear identifiability, integer minima, or every surviving explanation. Model-reported workload is still imperfect. No claim is made that future calls always propose the best method, and an already rendered or saved explanation is not rewritten merely by updating the prompt. Production remains unchanged.
