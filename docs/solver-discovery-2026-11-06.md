# Model discovery and student-work ranking

Local changes in `Developer/SolvePlot-landing`, November 6, 2026. GPT-6.1 Terra Low remains the solver model. No deployment, commit, model switch, or unconditional additional model request was added. The user approved up to $1 of additional verification spending; the eight completed requests cost **$0.324900**.

## What changed

The candidate instructions contained competing objectives: enumerate every working technique, include the lowest technique rung, and minimize student mathematics. The revised instructions consistently ask for a small set of useful workflows, normally two to four, and prioritize student mathematical work before calculator effort. Before choosing, the model must consider whether the original equation, a fit, a simultaneous list, or a graph can replace each proposed hand rearrangement, substitution, or constructed expression. A regression is not automatically simpler than a graph, and fewer rows do not automatically mean less work.

Each new candidate also reports `studentWork`: short lists of the algebra operations and non-given facts the student must reproduce. This is a description of the delivered workflow, not an internal reasoning transcript. The selector uses those lists as conservative cost floors, preserves them through selection and explanation generation, and keeps its existing independent mathematical and syntax checks. An empty report cannot certify a method. Older captures can omit this field.

The live comparison exposed two validation gaps and one selection gap after the model had found a shortcut:

- The root-relationship validator recognized `f(x)=P(x)` but rejected the equivalent original graph `y=P(x)`. It now accepts either while still checking the polynomial, legal samples, distinct copied roots, and requested product relation.
- A simultaneous statement test had correct rows but a scalar `list_entry` result label. The existing exact proposed-solutions proof can now correct that metadata only when the original emitted list and residual match the entire proved problem. No calculator rows are substituted.
- A three-row pair of comparison graphs could beat a three-row simultaneous list on typing length, despite requiring two matching coordinates to be read. The selector now counts those extra readings for this proved family. This is a bounded effort estimate, not a universal preference for lists.

These changes do not add a new coefficient-specific solution template. Existing family repairs remain. The new discovery instructions and prerequisite report apply across problems; the two validation extensions and graph-reading check have explicitly bounded mathematical coverage. Cache validation is v23. Changing the prompt/schema creates a new provider cache prefix.

## Live comparison

Four questions, one baseline and one revised request per question. All eight used the actual production **candidate** prompt and strict schema, the complete 79-strategy library, hint retrieval, Terra Low, priority processing, and an 8,000-token output cap. Returned service tier was `fast`. Calls were serial, with revised-phase question order reversed within each pair. There were no retries, separate explanations, image inputs, or complete authenticated solves.

The first pair used the user-supplied boundary question (104) and the existing explicit transcription of [Bedrock Similarity 77m](https://www.bedrockprep.com/), retaining its [diagram source](https://www.bedrockprep.com/diagrams/p_ah7bc5e7.png). The transfer pair used prior user regressions 102 and 103. These are known regression questions, not unseen-model questions. Both baseline cohorts use the preserved pre-edit source. The revised prompt was frozen before the live calls and not retuned after their results. No supplied coefficients or answers were inserted into the new discovery instructions.

| Question | Baseline model output | Revised model output and final selection |
|---|---|---|
| Rational-function boundary (104) | Already proposed a boundary fit, with simplified coefficient expressions | Preferred a fit evaluating the original function at the supplied points; returns −2. Normalization and boundary validity still require justification |
| Bedrock similarity | Preferred comparison graphs but also proposed a correct proportion fit; the selector already chose that fit | Preferred the direct proportion fit; returns 16 |
| Proposed solutions (102) | Already preferred the simultaneous residual list, but the previous selector chose graphs | Again preferred the list. Corrected its result metadata after exact validation; original rows return `[0,36,0]`, selecting B. Final selection keeps the list |
| Root product (103) | Preferred a coefficient fit relying on the root-product formula | Preferred the original graph, copied intercepts, and a fit of the stated product relation. Final selection retains these original model rows; returns approximately 0.125 |

The strongest observed discovery change is the root-product workflow. The boundary and statement-list shortcuts were already present in the baseline, so it would be inaccurate to claim none of the earlier calls discovered them. Final selection retains all four revised model-preferred workflows without generating their rows through family repair. This includes the narrowly validated metadata correction above; it is not a claim that every original result contract was correct.

### Measured request statistics

Times include the provider input-token counting request and inference. They exclude calculator checking, separate explanation generation, and recovery. Output tokens include reasoning.

| Question | Before / after seconds | Before / after input tokens | Before / after output tokens | Before / after reasoning tokens | Before / after usage cost |
|---|---:|---:|---:|---:|---:|
| Boundary | 10.728 / 11.275 | 36,041 / 36,649 | 891 / 992 | 350 / 201 | $0.189106 / $0.018084 |
| Bedrock | 8.478 / 9.027 | 36,117 / 36,725 | 1,018 / 935 | 152 / 135 | $0.018526 / $0.017894 |
| Proposed solutions | 8.090 / 10.293 | 36,022 / 36,630 | 856 / 1,339 | 103 / 191 | $0.016431 / $0.021459 |
| Root product | 14.340 / 15.130 | 36,165 / 36,773 | 1,339 / 1,264 | 764 / 633 | $0.021976 / $0.021424 |

The first baseline call had no cache hits and wrote 36,038 tokens into the 12-hour cache. Later baseline calls had 35,149 cached tokens; revised calls had 35,729. **The large first-row cost difference is a cache-state difference, not evidence of an optimization.** Revised requests were slightly slower in every pair. One observation per phase cannot establish a latency distribution, reliability rate, or statistical superiority. Costs use returned usage, including cache writes and actual service tier, not invoices.

## Validation and limits

[Original-row Desmos evidence](../evals/reports/evidence/discovery-workflow-20261106-desmos.json) records **13/13 emitted calculator plans running without syntax errors**. These include alternatives and repeated representations, not 13 independent questions. Each revised preferred plan has its own numeric/list readout; no diagnostic readout rows were appended. The revised values are 16, −2, `[0,36,0]`, and `0.12499999998981362`. The baseline Bedrock preference reads a graph intersection instead. Separate fixed harness fixtures include deliberately invalid controls and are not part of the 13-plan count. Graph syntax alone is not mathematical certification; supplied labels and exact bounded validators provide the additional checks where applicable.

[Selection and comparison evidence](../evals/reports/evidence/discovery-workflow-20261106-summary.json) separates baseline selection, current selection without family repairs, and current selection with existing repairs. Historical replays retain **62/62 selections across 59 recorded attempts**, including null or rejected results. These are unchanged historical captures, not fresh correct solves.

The prerequisite report is still model-reported. Some revised outputs incorrectly counted choosing a sample or copying graph coordinates as algebra; the conservative floors did not prevent the preferred method from winning here. The report is not a complete semantic measure of difficulty. General nonlinear identifiability, arbitrary domains, image transcription, and explanation quality remain outside what this experiment establishes. A prompt cannot guarantee globally optimal future choices. There is no paid post-validation full-pipeline run or new explanation-quality measurement.

Checks passed: **753 application tests, five budget tests, lint, typecheck, production build, client-secret scan, 100 public evaluation cases plus 16 reviewed examples, and diff checks**. The local production-build search audit passed 46 routes, two resources, and 21 crawler user-agent probes. It does not establish real crawler access or indexing. The production build used a temporary copy to preserve the running development preview; localhost:3000/solve returns HTTP 200.

## Budget and reproduction

The original $5 ledger remains unchanged at **$4.937414 accounted**, including its three unresolved reservations. The separate user-approved $1 supplement has eight settled entries totaling **$0.324900**, no unresolved reservations, and **$0.675100 remaining**. No cap was reset or reservation silently released. The benchmark now supports the provider's input-token count while still reserving a conservative framing margin, cache-write pricing, and the complete output allowance before inference. Request-mutation checks prevent counting a different request from the one sent.

Raw requests, journals, and source snapshot stay local under `.solveplot-debug/discovery-workflow-20261106/` and ignored `evals/results/discovery-workflow-*.json`. `scripts/compare-discovery-workflow.mts` defaults to a free preview and refuses to overwrite frozen requests or existing live journals. Do not rename runs or ledgers to evade those protections.

Free reproduction with the retained local captures:

```sh
node --import tsx scripts/report-discovery-workflow.mts
node --import tsx scripts/check-desmos-preflight.mts --results=.solveplot-debug/discovery-workflow-20261106/model-plans.json --output=evals/reports/evidence/discovery-workflow-20261106-desmos.json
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

The Desmos and localhost audits are free network/browser checks. They do not call the OpenAI inference API. Production has not been changed by this task.

## Later same-day follow-up

The subsequent [representation-discovery update](solver-representation-discovery-2026-11-06.md) adds general repeated-power discovery cues and hidden-setup workload checks. Its two baseline requests timed out without candidates or usage. The supplement budget figures above describe this earlier completed study; the later ledger retains those two additional reservations and now has $0.072379 available. No revised-prompt live discovery improvement is claimed for that follow-up.
