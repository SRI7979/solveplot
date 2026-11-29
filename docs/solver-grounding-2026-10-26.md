# Shortcut discovery, stronger-model diagnostic, and method grounding — 2026-10-26

Local work in `Documents/Desmo`. The solver still uses **GPT-5-mini, Low candidate reasoning, Low explanation reasoning, priority processing, and the full curated library with hints**. Conditional stronger-model escalation is **not enabled**. No production deployment, new solver modes, solution-family fast path, or new cache was introduced. The main interface and separate port-3001 prototype are preserved; only verification wording and calculator gating changed in the UI.

The concrete improvement is rejecting more demonstrably invalid methods and explanations. **This study does not establish better production shortcut discovery, latency, or cost.** A small stronger-model diagnostic is promising, but a full-pipeline geometry run still failed. That failure is retained below.

## Diagnosis and changes

The library was already available. The missing step was reliably translating a mathematical observation into the right calculator representation. Geometry retrieval did not explicitly prioritize the chain “equal angles → justified correspondence → scalar proportion.” Known roots and unknown coefficients similarly needed a stronger cue toward evaluating the original polynomial at those roots. A model's assertion that it searched a library entry was also being confused with actually proposing that technique.

- **Existing retrieval extended:** similarity/proportion and known-root/coefficient hypotheses now point to existing library entries, with prerequisites, identifiability warnings, and instructions to preserve given relationships. These are search suggestions, not established facts. No classification or embedding call is added. The complete 79-strategy library stays in the stable prompt prefix. Existing `hint`, `focused`, and `off` controls remain; focused mode is not enabled.
- **Discovery diagnostics:** each detected structure records raw first-call techniques, retained techniques, and whether a shortcut was absent, rejected/replaced, offered as an alternative, recommended, or added after generation. Claiming a library match without a candidate does not count as discovery. These diagnostics describe observable candidate output, not hidden reasoning.
- **Actual readout checks:** numeric/list readouts are compared with the real hidden Desmos instance before promotion and display. A syntax-clean fit returning 0 while claiming −15 now fails this check. Alternatives can be promoted through the existing flow. Missing evaluations and graph-only results remain unverified; they are not rejected solely for lacking a numeric output. Readout mismatches are method-specific and do not poison the expression-only engine cache.
- **Source-condition validation:** a bounded AA validator checks explicitly stated intersecting segments, interior point orders, equal named angles, and side lengths. It rejects an answer contradicting the necessary corresponding-side ratio. It handles changed labels and lengths, declines unsupported/ambiguous wording, and generates neither a corrected answer nor calculator rows. It also applies when reopening old cached/saved claims. This is a mathematical validator, not the postponed deterministic solution fast path.
- **Explanation grounding:** prompts distinguish candidate claims from observed engine evidence and require the idea, row purposes, and readout to stay grounded in the selected method. Checks reject unexplained geometric vertices, invented Desmos parallel/no-solution messages, and claims of live testing when no such evidence was supplied. Non-given decimals are no longer automatically described as clicked graph coordinates. Invalid explanations follow the existing bounded retry/fallback path.
- **Verification language:** the numeric badge now says “Readout checked,” with a tooltip explaining that this does not prove every problem condition. Calculator failures and source contradictions are described accurately in retry instructions instead of claiming every failure was an engine syntax error.

The comparison prompted the AA validator: a clean-running graph used a wrong proportion and returned 12 instead of 16. Merely adding a “verify your answer” instruction or checking Desmos syntax would not have caught that.

## Sources and experimental limits

Public Bedrock was tried first. The usable source remained [homepage Similarity 77m](https://www.bedrockprep.com/) and its [public diagram](https://www.bedrockprep.com/diagrams/p_ah7bc5e7.png). The approved fallback supplied Math 12 (horizontal-line tangency) and Math 16 (tree/shadow similarity) from [College Board's official digital SAT sample questions](https://satsuite.collegeboard.org/media/pdf/digital-sat-sample-questions.pdf), printed pages 16 and 18. Their official answer labels are separate from our agent-reviewed method labels. Math 16 is an easy transfer control, not a hard geometry test. These questions are new to this repository's evaluation set, not necessarily unseen by the models.

The two user-approved identity/root examples (089/090) and the existing rational-identity parameter case (079) complete the diagnostic. Bedrock is repeated three times; the other five cases once. All inputs are text, including the diagram-faithful Bedrock transcription. **No image-input reliability or broad unseen-hard-problem coverage is claimed.** Source text and raw captures remain in ignored local files.

The remaining budget could not conservatively reserve repeated stronger-model calls with the roughly 35K-token production prompt. Instead, both models received identical compact instructions, structural retrieval suggestions, the same inputs, Low reasoning, priority processing, and an 1,800-token output cap. Each pair's prompt hash is retained. Calls were serial, with pair order reversed on the second Bedrock repeat. This tests representation discovery in a smaller request, not the existing production candidate schema, selection, explanation, or a live conditional recovery.

## Stronger-model comparison

Only **GPT-6.1 Sol Low** was live-tested against GPT-5-mini Low. Official [model guidance](https://developers.openai.com/api/docs/guides/latest-model), [GPT-6.1 Sol documentation](https://developers.openai.com/api/docs/models/gpt-6.1-sol), and [pricing](https://developers.openai.com/api/docs/pricing) informed the choice. GPT-5.4 was inspected but not tested. There was no global reasoning change.

| Compact diagnostic, 8 attempts per model | GPT-5-mini Low | GPT-6.1 Sol Low |
|---|---:|---:|
| Correct stated answer | 6/8 | 8/8 |
| Complete output | 7/8 | 8/8 |
| Engine-clean emitted method | 1/8 | 7/8 |
| Working, mathematically useful calculator method | 0/8 | 7/8 |
| Working native shortcut, excluding formula arithmetic | 0/8 | 5/8 |
| User-approved shortcut reproduced (089/090) | 0/2 | 1/2 |
| Working Bedrock proportions | 0/3 | 2/3 |
| Detected misleading justifications among completed outputs | 2/7 | 0/8 |
| Completion p50 / p95 | 5.33 / 12.26 s | 6.03 / 9.51 s |
| Mean reasoning tokens | 896 | 212 |
| Mean usage cost per attempt | $0.00465 | $0.01007 |

Percentiles include incomplete attempts; nearest-rank p95 is simply the maximum of eight attempts. Neither model had cached input tokens in this small diagnostic. The method/justification grades are agent-reviewed, not an independent human certification. The compact format lacks the production solver's full instruction/schema safeguards, so GPT-5-mini's poor syntax results here must **not** be substituted for its production benchmark scores.

GPT-6.1 Sol identified the correct Bedrock correspondence in all three repeats, but one emitted `m[list]`, which Desmos interprets as indexing rather than multiplication. Only two are working methods. GPT-5-mini's sole engine-clean plan used the wrong correspondence and produced 12. Its other completed outputs included comments/prose or unsupported operations in calculator rows; one identity response exhausted the output allowance. Correct answer labels did not rescue these failures.

The stronger model produced two working identity fits, including the approved polynomial identity. It still chose quadratic-formula arithmetic for the radical-root question and completing-the-square arithmetic for the tangency question. Those are usable calculator computations but miss the desired native shortcuts. Thus every diagnostic case has a meaningful Desmos route; the absent/invalid methods are discovery or execution failures, not evidence that Desmos cannot help.

[Original-row engine audit](../evals/reports/evidence/shortcut-probe-v2-20261026-desmos.json) checks all 15 complete outputs. Seven stronger-model plans are engine-clean. Five already expose matching numeric outputs; separate appended parameter readouts confirm the other two values, 16 and 4. Those diagnostic rows are clearly **not model-generated rows**. The [supplemental audit](../evals/reports/evidence/grounding-supplement-20261026-desmos.json) also verifies authored College Board reference methods, including an explicit positive-parameter restriction for the tangency fit. These references were not passed to the model.

**Escalation decision:** leave it disabled. This compact comparison supports investigating GPT-6.1 Sol further, but does not measure production recovery success, total solve latency, or cost after a failed first call. Its mean diagnostic request cost is about 2.16× Mini's, and it still misses desired shortcuts. Escalation frequency remains zero; production escalation success rate is unmeasured. Existing bounded same-model correction/recovery remains intact.

## Production before/after: failure retained

One full GPT-5-mini production-pipeline diagnostic used the new retrieval hints, before adding the AA guard. It is compared below with the three previously recorded v11 Bedrock attempts only to expose the outcome; these are different runs, not a controlled aggregate improvement claim.

| Explicit Bedrock input | Previous v11, 3 attempts | New hints, 1 attempt before AA guard |
|---|---:|---:|
| Correct stated answer | 3/3 | **0/1 (12 instead of 16)** |
| Correct practical calculator method offered | 3/3 | **0/1** |
| Intended short proportion | 0/3 | 0/1 |
| Candidate calls per solve | 2 | 1 |
| Completion | 61.75, 65.20, 67.94 s | 20.10 s |
| Mean reasoning tokens | 9,280 | 1,920 |
| Mean usage cost | $0.04737 | $0.02796 |

The faster run is **a failure, not an optimization**. It graphed a ratio using the wrong side correspondence. Its regression alternative was rejected for list shape, and its paper fallback also had an invalid result contract. The diagnostic records this as proposed-but-rejected regression. The full library was still present; the candidate input was 35,014 tokens, with zero cached tokens on this call. Historical warm-cache percentages therefore do not apply to this run.

The final v13 AA guard now rejects the graph in [captured-candidate replay](../evals/reports/evidence/grounding-bedrock-v13-replay.json). No acceptable alternative remains in that capture, so a live solve would enter the existing bounded correction path. **No paid post-guard rerun was performed. Replay does not establish successful recovery, latency, or cost.** Saved wrong claims are also blocked or replaced by an already-valid alternative, not silently rewritten to 16.

## Verification evidence

- Ten targeted grounding tests cover invented vertices/status messages, numeric/list contradictions, missing evidence, alternative promotion, actual-versus-claimed discovery, changed AA labels/lengths/orientations, unsupported givens, and reopening old wrong claims without altering syntax evidence.
- [Explanation/readout replay](../evals/reports/evidence/grounding-replay-20261026.json) examines 56 captured solved explanations. It flags two invented parallel-line messages and one nonexistent vertex. It also rejects the historical engine-clean 0 readout that claimed −15. These are demonstrated rejection improvements, not a complete invalid-explanation rate or evidence that regenerated prose is always correct.
- Current selection preserves all [32 previous discovery winners](../evals/reports/evidence/grounding-core32-v13-replay.json) and all [three previous final Bedrock winners](../evals/reports/evidence/grounding-bedrock3-v13-replay.json). Unchanged rows are not a fresh semantic certification.
- The [real-browser rendering check](../evals/reports/evidence/grounding-render-gate-20261026.json) runs the actual calculator and explanation components. Invalid syntax and a syntax-clean contradictory readout both remain hidden without a verification badge; the valid control loads both entries and shows “Readout checked.” The isolated harness shims unrelated Next navigation/auth boundaries. It is not an authenticated end-to-end solve.

The AA validator depends on explicit transcription facts and cannot certify that an uploaded image was read correctly. General nonlinear identifiability, graph-only proofs, arbitrary domains, invented conditions without new point labels, and all forms of hidden algebra remain outside the new checks. The prior bounded mathematical guards remain, but there is no general theorem prover. Numerical tolerance is a readout consistency check, not symbolic exactness. Explanation checks can reject observed patterns without proving every surviving sentence.

## Budget, validation, and reproduction

The original $5 ledger was reused unchanged in identity and limit. It now accounts for approximately **$4.8182**, comprising **$4.3943 returned-usage cost** and **$0.4240 unresolved reservations**, leaving about **$0.1818**. Three reservations remain unresolved: the two historical interrupted calls and a $0.013727 initial diagnostic request that returned HTTP 400 without usage. Its required JSON-mode input instruction was then fixed; the reservation was conservatively retained. No unknown request is treated as free. The completed compact comparison cost $0.117823; the full-pipeline failure cost $0.027960. Costs use returned usage and applied service tier, not invoices.

Validation: **628 application tests, three budget tests, lint, TypeScript, production build, client-secret audit, evaluation-schema validation (99 local cases including four private, plus 16 reviewed prompt examples), and diff checks**. No deployment. Ports 3000 and 3001 remain local.

Free reproduction:

```sh
node --import tsx scripts/report-shortcut-probe.mts
node --import tsx scripts/audit-explanation-grounding.mts
node --import tsx scripts/replay-reliability.mts evals/results/reliability-grounding-bedrock-20261026.json grounding-bedrock-v13-review
node --import tsx scripts/check-render-gate.mts
```

`scripts/probe-shortcut-models.mts` defaults to a dry-run reservation preview. Its `--live` mode is billable, reuses the existing ledger, and refuses to overwrite the recorded comparison. Do not reset the cap or rename a run merely to bypass its spending limit. The pre-change source snapshot is `.solveplot-debug/recovery/20261026-093902-before-grounding/source.tar.gz`.
