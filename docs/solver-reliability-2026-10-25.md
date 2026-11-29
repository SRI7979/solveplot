# Desmos-first consistency — 2026-10-25

This is a local follow-up in `Documents/Desmo`. The existing solver remains GPT-5-mini with Low candidate reasoning, Low explanation reasoning, priority processing, and the full curated library plus retrieval hints. There are no new modes, UI changes, deployments, or unconditional extra model calls. Existing correction calls can still use Medium, as before.

## What was going wrong

The inconsistency had several causes, not simply insufficient reasoning:

- **Discovery:** the same first call did not always propose the same strategy. The full 79-strategy library was present; a missing library was not the cause.
- **Post-generation replacement:** on one baseline run of the supplied root-minimum question, the model produced the approved bracket regression. The deterministic family repair replaced it with the old factored-function plan and discarded calculator alternatives. The other two first calls did not produce that complete approved fit.
- **Recognition and fallback:** one integer-root choice transcription repeated its choices as `A) ..., B) ...` without an `Answer choices:` prefix. The exact family recognizer missed it. Other proposed rows were rightly rejected for syntax/hidden derivation or answer inconsistency, but a paper derivation labeled `translate-the-words` then bypassed recovery.
- **Alternative filtering:** when no native method survived, the one-math-method filter could keep paper arithmetic and remove the only executable calculator-arithmetic alternative. Two baseline Bedrock solves showed this.
- **Coverage exemptions:** rowless methods could inherit a Desmos technique label. A derived arithmetic formula could also bypass recovery because the model reported little setup work. Neither is evidence of a complete native shortcut.

The prior rendering/preflight fix remains in place. No new display failure was found in this study; the failures above occur before display. Syntax rejection is still necessary, and the checks were not weakened to raise a coverage score.

## Changes

`assessDesmosCoverage` distinguishes native Desmos coverage, calculator arithmetic only, and written-only output after selection. It records available native methods, whether one is recommended, matched library strategies, and the recovery outcome. Method names alone cannot satisfy coverage; executable rows are required.

Missing coverage invokes the existing single, conditional recovery with the structural shortlist and library prerequisites. Recovered candidates pass the same repairs, validation, and ranking as first-call candidates and are merged with the original methods. Failed recovery preserves the original solution and emits an explicit missing-coverage diagnostic. Cancellation, spending limits, attempt limits, and route deadlines still bound recovery. This is an enforced search-and-record requirement, not a promise that every generated plan is mathematically correct or that a valid shortcut can always be found.

Actual representation and conceptual interpretation questions remain exempt. A universal symbolic claim can retain a valid written coefficient proof; a fitted example would not prove it. The arithmetic exemption now requires an explicitly requested calculation matching the printed expression, rather than trusting a low model-reported algebra cost for a word problem. This can add a recovery call to some formerly exempt word problems; it does not add a second call to every solve.

The root-minimum family now uses the user-approved regression:

```text
a=2
[a(1)^2+b(1)+c,a(-7)^2+b(-7)+c]~[0,0]
a+b
```

The bounded recognizer derives and checks the positive coefficient of `a` in the target. For this question, the roots imply `b=6a`, hence `a+b=7a`; choosing `a=2` is a global minimum, not a neighboring-slider guess. Desmos fits `b=12,c=-14` and returns 14. Changed roots/bounds are covered; unsupported conditions are declined. Valid calculator alternatives are retained, with the hand derivation involved in factoring charged consistently. Saved versions of the old family method are repaired on read. Final cache validation is v11.

The exact choice-suffix repair strips only the supplied choices, not arbitrary trailing conditions. A paper fallback no longer deletes the only calculator arithmetic alternative. Explanation instructions now ask for a short idea, row purposes, and a readout, and prohibit invented Desmos status messages or claims of browser verification without evidence. Generated explanations still require semantic review; these instructions are not a proof system.

The approved example was added as human-reviewed evaluation case 095, with pinned provenance. It was **not appended to the model prompt**. Candidate caching, the full library prefix, lazy alternative explanations, deterministic plans, and browser verification are preserved.

## Evaluation boundaries

The comparison uses eight text problems, three fresh application-cache attempts each, at concurrency two. Baseline consists of the initial six-case batch and a disjoint two-case supplement run from a preserved pre-change source snapshot with identical configuration. The last full run repeats all eight cases on v9; subsequent safety changes are checked through replay, unit tests, and a separately labeled Bedrock diagnostic. Provider prompt caching remains enabled. Repeated inference is stochastic; three repeats per case are directional, not broad reliability or statistically significant causal evidence.

The cohort covers the supplied root minimum, polynomial/rational identities, an invariant, an underdetermined parameter system, shared zeros, integer-root choices, and one public Bedrock question. Two cases have explicit user-approved gold methods; the other labels are agent-authored silver. A gold technique label is not a human review of every generated explanation, and several valid regressions use different technique labels.

Only the **Similarity sample 77m on [Bedrock Prep's public homepage](https://www.bedrockprep.com/)** was accessible without sign-in. Individual question pages redirected to sign-in. Its diagram was transcribed into a local text fixture, including the equal-angle condition. No Pro session or restricted question data was used. The other cases are existing regression/user-supplied cases, not additional newly sourced Bedrock questions. This is not an image-upload benchmark or broad Bedrock coverage. Future source and real-calculator testing preferences are recorded in `AGENTS.md`.

Raw captures containing the Bedrock text stay local under ignored `evals/results/reliability-*.json` and `evals/private/`. Audits and aggregate evidence are under `evals/reports/evidence/`.

## Measured results and audit findings

The seven inherited/user-approved cases give the clearest like-for-like comparison, without the diagram-transcription ambiguity discussed below. Both columns contain 21 live attempts (three per case), concurrency two. Timings and costs are the recorded v7 baseline and v9 run, not estimates for subsequent validation replay.

| Core cohort metric | Before | Measured after (v9) |
|---|---:|---:|
| Correct answer label | 21/21 | 21/21 |
| Native method offered / recommended, server classification | 20/21 | 21/21 |
| User-approved gold method offered / recommended | 3/6 | 6/6 |
| Written-only solve | 1/21 | 0/21 |
| Server methods ready p50 / p95 | 12.10 / 16.50 s | 13.82 / 18.00 s |
| Complete p50 / p95 | 14.15 / 19.13 s | 14.13 / 20.70 s |
| Mean reasoning tokens | 1,347 | 1,475 |
| Mean usage cost per attempt | $0.01089 | $0.01151 |
| Candidate / explanation calls | 21 / 11 | 21 / 10 |
| Candidate cached-token coverage | 99.46% | 99.76% |

This is **not a broad latency or cost win**. Median completion is essentially unchanged; p95 is about 8.2% slower and average cost about 5.7% higher in this small core sample. The full library remains effectively cached. The root-minimum preferred regression is recommended in all three after attempts, versus none before. Invariants, parameter systems, and the approved polynomial identity retain their intended native methods. Shared-zero methods still vary between a slider and identity fits; method-label variation alone is not a correctness verdict.

### Why server coverage is not a verified-method score

The baseline's 20 calculator winners were engine-clean. The v9 core run's 21 winners were also engine-clean, but **one was mathematically wrong in the calculator**: case 009 fitted three coefficients to only two root constraints and displayed 0 while claiming −15. Its metadata and explanation claimed an integer “branch” that the rows did not encode.

The audit traced this to a reusable parsing defect: the integer/list checks used word boundaries, so `ax_1` hid both `a` and `x_1`. The fix reuses the existing Desmos identifier lexer. Spaced and juxtaposed versions now receive the same integer and determinacy checks. In [final-source replay](../evals/reports/evidence/reliability-v11-replay.json), exactly one of the 21 winners changes: the incomplete fit is rejected and the already-generated exact integer-list family method wins. No additional candidate is needed for that replay. The other 20 rowsets remain unchanged.

[Real-engine replay evidence](../evals/reports/evidence/reliability-v10-replay-desmos.json) shows all 21 repaired calculator winners are clean; the changed list contains −15 at the declared second entry. v11 leaves these v10 replay rowsets unchanged. All 18 exposed numeric/list readouts now match their claimed values. Two additional diagnostic `b` readout rows confirm the shared-zero identity fits return 3 in this engine run; the remaining slider opens at 3 and the graphs share the zero −6. The [original and changed-bound root regressions](../evals/reports/evidence/reliability-root-minimum-regression-desmos.json) return 14, 18, and 28. These are actual calculator checks, not model assertions.

The audit also checked all offered calculator methods in the v9 core capture: 29/29 were syntactically clean. This does not certify every alternative's proof or efficiency. One shared-zero identity explanation silently supplies the cofactor constant 7, while another nonlinear fit also admits a disallowed zero parameter unless its domain is considered. Their tested fitted readouts were 3, but the hidden derivation/domain explanation remains a teaching-quality weakness. No claim of perfect semantic consistency is made.

### Bedrock 77m: failures retained, not hidden

The original matched eight-case run included a shorthand transcription saying “angle J” and “angle L.” The baseline solved it twice and asked for clarification once. The v9 run asked for clarification in all three attempts. Consequently the **full original 24-attempt answer-label rate is 23/24 before versus 21/24 after**, and server native coverage is 20/24 versus 21/24. All of these records remain in the [aggregate evidence](../evals/reports/evidence/desmos-consistency-20261025-summary.json). Fast clarifications reduce aggregate time/cost, so those apparent savings are not presented as solver improvements.

Inspection of the actual public diagram showed that the text fixture should specify point order and `angle KJP = angle PLM`. A separate fixture supplies those diagram facts without adding the solution. It is a diagnostic revision, not a replacement of the original comparison. Public source solutions also show a practical calculator arithmetic route; requiring a regression label is stricter than requiring useful calculator assistance.

On this explicit transcription, three baseline and three v10 attempts all stated the correct answer 16. Baseline offered a working bracket regression once and paper-only output twice; its median completion was 64.51 s and its maximum 82.12 s. The v10 attempts proposed a regression, a slider construction, and a paper winner with a calculator arithmetic alternative. **Both recommended calculator plans failed in the real engine**: bare `x` was used as a fitted parameter, and point differences were multiplied as vectors. The slider also omitted a necessary geometric condition. A model's correct answer and technique label concealed unusable teaching plans.

v11 adds narrow static checks for the two observed invalid operations. Bare `x`/`y` cannot be regression parameters; multiplication of explicitly defined point differences is not a Desmos dot product. Scalar coordinate products and valid regressions with renamed variables/data lists remain allowed. [Replay](../evals/reports/evidence/reliability-diagram-v11-replay.json) rejects those two candidates; neither capture contains another valid candidate, so the live pipeline would need its existing bounded validation retry. Replay does **not** establish that such a retry succeeds or predict its cost.

A practical method does exist: AA similarity gives `JK/LM = JP/LP`; the two rows `45/18~40/m` and `m` return 16. [Reference-engine evidence](../evals/reports/evidence/bedrock-77m-reference-desmos.json) checks that method independently. Thus failure to generate it is a discovery/reliability gap, not a problem where Desmos cannot help. Incorrect circle/chord explanations and “right-angle-like” language in earlier captures are also semantic failures, even when arithmetic or graph coordinates happen to be correct.

The last v11 diagnostic repeats that explicit Bedrock input three times at **concurrency one**, staying within the same budget. It is a quality check, not a matched concurrency-two latency claim:

| Explicit public Bedrock 77m | Baseline (3 attempts) | Final v11 (3 attempts) |
|---|---:|---:|
| Correct stated answer | 3/3 | 3/3 |
| Native method offered / recommended | 1/3 | 1/3 |
| Any executable calculator method offered | 1/3 | 3/3 |
| Calculator winner passes real Desmos | 1/1 | 2/2 |
| Written-only method set | 2/3 | 0/3 |
| Completion times | 64.51, 28.86, 82.12 s | 61.75, 65.20, 67.94 s |
| Mean usage cost per attempt | $0.04218 | $0.04737 |

The final winners are calculator arithmetic, an answer-choice list, and a paper solution with the arithmetic alternative preserved. The three available calculator plans return 16. Two runs still record missing native coverage after bounded recovery. **The desired short proportions regression is not consistently discovered.** One paper explanation even names a nonexistent vertex R, and the list explanation asks for redundant hand algebra after the calculator has already identified the choice. These are remaining teaching/discovery defects, not passing native-method outcomes. See [diagnostic metrics](../evals/reports/evidence/reliability-bedrock-summary.json), [winning-plan audit](../evals/reports/evidence/reliability-diagram-v11-20261025-desmos.json), and [all offered calculator plans](../evals/reports/evidence/reliability-bedrock-v11-all-desmos.json).

The wider strict-recovery rule did not deliver a clear latency benefit for this geometry case: all three final attempts made two candidate calls and took roughly a minute. It enforces an attempt and keeps the useful fallback, but cannot make the model discover the right representation. No global reasoning increase, automatic extra search on successful native solves, or model switch is justified by these results.

## Budget and experiment accounting

The original shared ledger now accounts for **$4.658715 of the $5 cap**: $4.248476 from returned usage plus $0.410239 reserved for the two earlier interrupted calls with unknown charges. This task added $1.511610 to the previously accounted $3.147105; the budget was never reset. These are usage-derived costs and retained reservations, not invoice totals. No further paid experiments are required for this report.

All trials are retained, including the preliminary 18-attempt comparison, the two six-attempt supplements, both full 24-attempt after runs, and the explicit-diagram diagnostics. The improved early tail is not selectively promoted over the less favorable later evidence. The core summary and full original cohort are separate so neither fast clarifications nor slow geometry rescues silently determine the headline claim. Native coverage is reported separately from syntax, actual numeric readout, and explanation quality.

## Validation and scope

618 application tests and three budget tests pass, as do ESLint, TypeScript, production build, client-secret audit, and diff checks. Cases and reviewed prompt examples pass schema validation. The local previews respond at ports 3000 and 3001. No production service or UI was changed.

The final v11 safety changes are covered by unit tests and captured-candidate replay. The main timing table deliberately remains the measured v9 run; no synthetic latency or cost improvement is attributed to replay. Narrow guards improve rejection and preserve usable alternatives, but they cannot replace geometry reasoning or prove every generated explanation. The remaining Bedrock gap should be the next focused quality investigation, with the public diagram preserved in the test input.

## Reproduction

This command is billable and reuses the existing $5 cap; do not reset its ledger to repeat experiments:

```sh
OPENAI_MODEL=gpt-5-mini OPENAI_REASONING_EFFORT=low OPENAI_EXPLANATION_REASONING_EFFORT=low SOLVEPLOT_STRATEGY_RETRIEVAL=hint npm run bench:solver -- reliability-review --manifest=evals/manifests/desmos-reliability-20261025.json --runs=3 --concurrency=2 --capture-solution --budget-usd=5 --budget-ledger=evals/results/solver-discovery-20261025-budget.json
```

Free captured-plan calculator audit:

```sh
node --import tsx scripts/audit-captured-solutions.mts --results=evals/results/reliability-guard-final-20261025.json
```

Free aggregate report:

```sh
node --import tsx scripts/report-desmos-consistency.mts evals/results/reliability-combined-before-20261025.json evals/results/reliability-guard-final-20261025.json
```
