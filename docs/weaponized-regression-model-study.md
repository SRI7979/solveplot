# Condition batching, student effort, and a frozen model comparison

Local work in `Developer/SolvePlot-landing`, November 5, 2026. The active model remains **GPT-6.1 Terra Low**. No deployment, commit, model switch, extra budget, or unconditional model request was added. The comparison was captured before changing solver behavior.

The user-approved method now wins for the supported rational-function family, including recognized entries reopened from History. This demonstrates improved deterministic selection and recovery. It does **not** establish better raw model discovery on arbitrary problems.

## Diagnosis from the screenshot and source

The saved-result screenshot gives the correct answer, −2, using `4+2x+y=0{y>=0}`. Its explanation asks the student to derive `d=-10`, establish the sign of `c/a`, substitute the intercept, divide by `a`, and reinterpret the graph axes as coefficient ratios. One row hides several setup operations.

The original candidate payload and original generation trace were not available. The screenshot establishes the displayed method, not whether the preferred fit was absent, rejected, or replaced in that historical solve. The graph fixture is explicitly reconstructed from the screenshot; its zero reported effort is an authored control, not a recovered model claim.

The controlled source replay does reproduce a ranking defect. Supply both this graph and the approved fit, with both reporting zero setup effort: the previous selector accepts both but recommends the one-row graph. It does not detect the coefficient elimination in those rows. After the change, the graph receives a conservative three-step derivation floor and the original-condition fit wins. The graph remains an alternative. This is a workflow comparison, not a global preference for regression.

The complete 79-strategy library already included condition batching. Existing retrieval did not explicitly connect optimization conditions to a **proved, attainable boundary**, and no deterministic plan covered this family. The similarly named `repairQuadraticRationalIntercept` handles a different table/intercept problem and does not overwrite this fit. Ordinary validation already accepts the approved rows. In the compact experiment below, none of the three completed calls discovers them.

[Before/after selection and historical replays](../evals/reports/evidence/weaponized-regression-20261105-selection.json).

## Implemented behavior

- Retrieval points relevant unknown-coefficient/extremum questions toward the existing condition-batching entries. The short prompt/library addition requires global optimality, attainability, safe normalization, and domain checks before fitting an equality boundary. These are search suggestions, not proof that a particular shortcut applies.
- `condition-boundary-plan.ts` recognizes a complete quadratic-over-linear family with a stated nonzero pole, nonzero intercept, opening direction, non-strict sign condition at zero, and a greatest/least coefficient-ratio target. It checks the polynomial structure, signs, finite integer bounds, attainment, and noncancellation before supplying the fit. Changed coefficients, labels, signs, and a minimum variant are covered. Extra conditions, unsupported wording, strict boundaries, unbounded cases, and ambiguous/canceled cases decline to ordinary solving.
- Selection counts the hidden algebra in ratio-coordinate graphs for this recognized family, independent of their technique label. Original-function graphs and original-condition fits do not inherit that penalty. Contradictory extrema are rejected; valid different techniques remain available.
- Fresh candidate selection, retry/cache repair, and saved-result reopening use the existing native-plan path. Matched explanations state the normalization and boundary reasons without asking the student to derive either. No database rewrite or paid historical regeneration is required.
- Cache validation is v22 and retrieval is v7. The library remains complete. Changed prompt text can initially lose provider prefix-cache reuse; no latency or cost reduction is claimed.

The broader strategy is reusable: translate function values, intercepts, asymptotes, slopes, tangency, and justified boundaries into simultaneous conditions. The deterministic proof is deliberately narrower. This is not a theorem prover or a guarantee that every natural-language variant is recognized.

## Gold method and mathematical check

User-supplied evaluation case **104** retains the exact question and approved method:

```text
a=-1
[2(5)+d,a(2)^2+b(2)+c,c]~[0,0,0]
b/a
```

The pole gives `d=-10`, so `f(0)>=0` implies `c<=0`. The intercept gives `4a+2b+c=0`, hence `b/a=-2-c/(2a)<=-2`, since `a<0` and `c<=0`. Equality occurs at `c=0`. Choosing `a=-1` is valid because positive scaling of all numerator coefficients preserves their ratio, the intercept, the opening direction, and the sign at zero. At the endpoint, `b=2` and the numerator at 5 is −15, so the vertical asymptote is genuine.

This is the internal justification. Student instructions explain each row's source, purpose, and output in two or three sentences. Math Required identifies the mathematical ideas and says **Manual algebra: None; Manual arithmetic: None**. Desmos solves the coefficients and evaluates the unchanged requested ratio.

Real Desmos runs the original three rows and returns **−2** on row 3. A separately labeled diagnostic extension reads `b=2`, `c=0`, and `d=-10`; those extra readouts are not counted as part of the student method.

## Frozen comparison

One request at most per configuration, in the approved order: Terra Low, Terra Medium, Luna Low, Luna Medium, Sol Low if affordable. Each attempted call receives the identical question, compact Desmos-first instructions, JSON format, Low verbosity, and a 4,096-token output cap. The prompt does not reveal the preferred fit or boundary. All completed calls returned `fast` service, equivalent to the requested priority tier. There were no retries or separate explanation calls.

All completed requests used **286 input tokens and zero cached tokens**. Prompt hash: `c729b2375a1384ac30d674ad22e316436eb3e06b8ee07c7acdd0c119daa6cf9f`.

| Configuration | Answer | Original method | Rows run? | Time | Reasoning / visible / total output tokens | Cost |
|---|---|---|---|---:|---:|---:|
| GPT-6.1 Terra Low | −2, correct | Derived ratio graph | Yes, 1 row | 8.875 s | 516 / 225 / 741 | $0.007982 |
| GPT-6.1 Terra Medium | Not tested | Reservation did not fit | N/A | N/A | N/A | $0 |
| GPT-6 Luna Low | −2, correct | Graph of an already-derived bound | Yes, 1 row | 8.140 s | 1,012 / 220 / 1,232 | $0.001289 |
| GPT-6 Luna Medium | −2, correct | Derived inequality and feasibility arithmetic | Yes, 2 rows | 17.609 s | 2,870 / 324 / 3,194 | $0.003251 |
| GPT-6.1 Sol Low | Not tested | Reservation did not fit | N/A | N/A | N/A | $0 |

**No completed configuration discovered the approved fit or an equally good minimal-math alternative.** All three emitted executable calculator entries, but each required substantial derived setup. This problem has a useful native shortcut; these are discovery/workflow-quality failures, not evidence that Desmos cannot help.

These are compact text requests, excluding the production library, full candidate schema, repairs, ranking, separate explanations, image input, and calculator audit time. Quality is agent-reviewed, not independently human-certified. One observation per configuration does not support reliability rates, p50/p95, or broad model superiority. No paid post-change inference was performed.

### Original Terra Low output

```text
y=\frac{-4-2x}{10}\left\{y\ge 0\right\}
```

The endpoint is `(−2,0)`. Its short justification correctly normalizes `a`, derives the ratio-coordinate graph, and checks endpoint feasibility. Its student steps mainly say to enter the row and click the endpoint, leaving the construction in the justification. It is a usable bound visualization, but retains the algebra the user wants to avoid.

### Original Luna Low output

```text
y=-x\{x\ge2\}
```

The highest endpoint is `(2,−2)`. The response first derives `b/a<=-2`, then draws a ray displaying that bound. The graph-variable interpretation is implicit, and it contributes little to finding the answer. The justification also says the numerator at 5 is **15**; the actual value is **−15**. Nonzero remains true, so this error does not change the optimum, but the explanation is not fully correct.

### Original Luna Medium output

```text
4+2x\le0
-3(-2+7)
```

The inequality has right boundary −2, and row 2 evaluates to −15. The student steps explicitly require normalization, substitution, and constructing `c=4+2x`. The numbers −3 and 7 in the feasibility-check row are derived without explaining their source. Its global-bound argument is correct, but extra reasoning did not produce the desired shortcut here.

For all three models, the chosen endpoint satisfies the original conditions. The entire plotted set does **not** exactly represent all feasible coefficients: ratio −7 would cancel the claimed pole (graph x=7 for Luna Low). Removing that excluded point does not change the maximum. These are valid necessary-bound arguments with a feasible endpoint, not complete feasible-set plots. Their answer rows are graph-only and have no scalar evaluation in the engine API; no checked numeric answer readout is credited. Luna Medium's separate −15 evaluation is a feasibility check, not the answer.

[Original rows, usage, and separate quality assessments](../evals/reports/evidence/weaponized-regression-20261105-summary.json). Raw immutable local journal: `evals/results/weaponized-regression-20261105.json`.

## Budget and availability

The exact [Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra), [Luna](https://developers.openai.com/api/docs/models/gpt-6-luna), and [Sol](https://developers.openai.com/api/docs/models/gpt-6.1-sol) IDs/settings and [pricing](https://developers.openai.com/api/docs/pricing) were checked; readonly model lookup confirmed availability. Skips are budget decisions, not unavailable models.

The original ledger began at **$4.924893 accounted**, including unresolved reservations. Worst-case reservations were $0.068355, $0.068370, $0.006834, $0.006836, and $0.136690 in the approved order. Terra Medium's reservation exceeded the $0.067125 remaining after Terra Low. The cheaper Luna requests still fit; Sol's reservation exceeded the final balance.

The experiment cost **$0.012522**. The original cumulative ledger now accounts for **$4.937415 of $5**, comprising **$4.513449 returned-usage cost** and **$0.423966 retained across the same three unresolved reservations**. **$0.062585 remains.** No cap was reset or unresolved reservation released. Costs include reasoning as output and use actual returned service tiers; these are calculated usage costs, not invoice totals.

## Validation and limits

- The supplied fit and five agent-authored transfer controls produce real readouts **−2, −3, 4, −2, −2, −2**. These controls are not new human-reviewed or unseen-model questions.
- **11/11 real Desmos batches run cleanly:** three original model methods after normal application LaTeX normalization, six authored fits, one reconstructed screenshot graph, and one diagnostic parameter-readout extension. Fixture failures elsewhere in the audit are intentional invalid controls. An earlier raw audit's screenshot reconstruction used plain `>=` inside braces and failed; the final audit uses the app's normal conversion to valid Desmos LaTeX. That harness-input issue is retained in the earlier audit, not attributed to the screenshot's method.
- Actual calculator and explanation components load the selected fit, show all three explanation entries, return −2, and show “Readout checked” with no visible error icon. This isolated real-browser harness shims unrelated auth/navigation boundaries; it is not a paid authenticated solve.
- **62 historical candidate-selection results across 59 recorded attempts are unchanged** versus the saved pre-change source: 32 discovery attempts/33 calls, 24 reliability attempts/24 calls, and three Bedrock attempts/five eligible calls. Null/rejected results are included. This checks deterministic selection preservation, not new discovery or semantic recertification of old answers.
- Tests cover ranking with both candidate orders, saved/cache/retry repair, changed labels and values, opposite signs and minima, strict inequalities, unbounded directions, canceled asymptotes, zero inputs, extra conditions, wrong answers, alternative preservation, and retrieval safety.

Validation: **747 application tests**, **3 budget tests**, lint, typecheck, production build, client-secret audit, evaluation schemas (**100 public cases plus 16 reviewed prompt examples**), and localhost search audit. The production build runs in an isolated temporary copy so the localhost development build is not overwritten. No production release was made.

The recommendation is to keep Terra Low unchanged and review the local fit. Future evaluation should test varied public Bedrock conditions, with official College Board fallback when necessary, in the actual production pipeline if a budget is approved. General nonlinear identifiability, arbitrary optimization boundaries, image transcription, and unrestricted wording remain outside the new exact guard. A successful fitted example alone never certifies a universal extremum.

## Free reproduction

```sh
node --import tsx --test --import ./tests/no-network.ts tests/condition-boundary.test.ts tests/strategy-retrieval.test.ts
node --import tsx scripts/check-condition-boundary.mts
node --import tsx scripts/check-desmos-preflight.mts --results=.solveplot-debug/weaponized-regression-20261105/normalized-plans.json --output=evals/reports/evidence/weaponized-regression-20261105-desmos.json
node --import tsx scripts/check-render-gate.mts
node --import tsx scripts/report-condition-boundary.mts
npm test
npm run lint
npm run typecheck
npm run build
npm run audit:secrets
npm run eval:validate
npm run audit:search -- --verify
```

For the historical comparison, pass `--baseline-lib=<extracted-before-source>/src/lib` and the three capture paths to `check-condition-boundary.mts`; its output without those arguments contains no cohort comparison. The pre-change archive is `.solveplot-debug/weaponized-regression-20261105/before-source.tar.gz`. Reproducing the real-browser checks uses Desmos but no paid AI.

`scripts/compare-weaponized-regression.mts` defaults to a free reservation preview. Its `--live` mode is billable, uses only the original ledger, and refuses to overwrite the frozen journal. Do not rename the journal or reset the ledger to repeat the experiment.
