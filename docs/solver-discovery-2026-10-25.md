# SolvePlot solver discovery and latency — 2026-10-25

This work is local in `Documents/Desmo`. It first imports the measured solver baseline from `Developer/Desmo-solver`, preserving the current UI, authentication, tutoring, practice, and lazy alternative explanations. There are no new mode controls and no deployment. The port includes earlier backend fixes; the discovery work is an incremental addition to that baseline.

## Comparison and measurement boundaries

The new comparison uses the same 16 public text problems, twice each, at concurrency 2. It is deliberately hard-heavy: 6 representative and 26 hard attempts. Every configuration uses GPT-5-mini, Low candidate reasoning, Low explanation reasoning, and priority processing. Each solve starts with an empty application cache; OpenAI prompt caching remains enabled. Different prompts and deterministic checks are experimental variables, not hidden changes.

| Configuration | Correct answers | Gold / acceptable method | Methods ready p50 / p95 | Complete p50 / p95 | Mean reasoning tokens | Usage cost / solve |
|---|---:|---:|---:|---:|---:|---:|
| [Baseline ported Low](../evals/reports/discovery-baseline-20261025.md) | 32/32 | 59.4% | 14.49 / 35.24 s | 18.42 / 39.38 s | 1,894 | $0.01400 |
| [Focused subset experiment](../evals/reports/discovery-focused-20261025.md) | 32/32 | 62.5% | 13.54 / 42.54 s | 17.96 / 46.24 s | 1,890 | $0.01529 |
| [Initial full-library hints](../evals/reports/discovery-hint-verified-20261025.md) | 32/32 | 71.9% | 12.61 / 20.68 s | 16.76 / 25.73 s | 1,672 | $0.01333 |
| [Hints + complete family guards](../evals/reports/discovery-final-recovered-20261025.md) | 32/32 | 78.1% | 12.46 / 43.06 s | 15.44 / 47.92 s | 1,812 | $0.01376 |
| [Same guards, hints off](../evals/reports/discovery-final-off-20261025.md) | 32/32 | 81.3% | 11.87 / 44.18 s | 15.07 / 50.57 s | 1,798 | $0.01295 |
| [Optimized: hints + tangency family](../evals/reports/discovery-final-tangent-20261025.md) | 32/32 | 87.5% | 11.68 / 22.38 s | 14.39 / 27.26 s | 1,452 | $0.01189 |

**Final versus baseline:** median completion improved 21.9%, p95 completion 30.8%, and mean usage cost 15.1%. Server method readiness improved from 14.49/35.25 s to 11.68/22.38 s (p50/p95). The 3–8-second goals are not met. One final non-invariant problem still needed a rescue and took 36.53 s; the 12-row integer-proof method took 27.26 s. The final run has only one second candidate call, versus two in the baseline and three in the preceding hint run. Repeated inference is stochastic; the overall p95 improvement cannot all be attributed to the tangency change.

The final code uses **GPT-5-mini, Low candidates, Low explanations, priority, full-library hint retrieval**. It does not turn High back on. The earlier matched Low-versus-High study is a different cohort and remains separate in [the historical report](solver-latency-2026-10-25.md#matched-eight-case-benchmark). Its High configuration completed only 3/16 attempts and spent most of the output allowance on reasoning; it is not a competitive default on the available evidence.

Answer accuracy checks the final answer against the case label. It does **not** establish that the recommended calculator method works. Strategy percentages use existing technique IDs and are also imperfect: several valid bracket fits are labeled `parameter-regression` and therefore score as unlisted. The separate real-Desmos and semantic audits below matter more than these labels alone.

`methodsMs` measures server selection readiness, before browser Desmos verification, network transit, and rendering. The report now names it accordingly. Browser preflight still gates calculator rows, and numeric confirmation still depends on calculator reconciliation. No end-to-end image-upload p50/p95 or independently verified-answer latency is claimed. Percentiles from 32 attempts are directional, not service guarantees.

Cases 089 and 090 reproduce the user's approved examples; they are not unseen generalization tests. Cases 091–094 and inherited problem labels are agent-authored silver. The full fixture collection contains 92 silver cases and 2 user-approved cases, separately from the 16 reviewed examples in the prompt. Raw first-call techniques and whether the selected rows existed in model output are recorded, distinguishing discovery from deterministic repair.

## Why shortcuts were missed

The old first call already received the complete curated library, reviewed examples, a Desmos-first instruction, and a library-search reporting schema. It was not missing access to the tricks. However, deterministic structure detection ran mainly afterward as an audit. A single model call still had to notice the right entry in roughly 34.6K input tokens.

There were also failures after discovery. An incomplete graph could beat a complete regression by reporting fewer rows and zero hand algebra. On the radical-root example, one candidate said to fit the radical parameters later but supplied only the graph. On the invariant example, a graph equation was treated as a variable assignment inside a function, or a few matching samples were presented as a universal proof. Correct written answers hid these defects in answer-only metrics.

## Discovery mechanism

`strategy-retrieval.ts` indexes the 79 numbered curated strategies, their triggers, prerequisites, counterexamples, and reviewed examples. Its parser retains the global safety rules separately; the former prompt-budget script accidentally counted seven footer rules as extra strategies.

Deterministic structural recipes and lexical scoring suggest 5–10 entries without an embedding or classification API call. Recognized families include identities, radical roots, shared zeros, simultaneous equations, invariants, data regression, extrema, integer searches, inequalities, and circles. A single constraint plus a target is only a hypothesis: the target may vary. The non-invariant counterexample deliberately receives the same shortlist as the invariant problem.

Three reversible settings are available:

- `hint`: append a shortlist and an integrated shortcut challenge while preserving the entire original prompt as a byte-for-byte prefix.
- `focused`: send the relevant subset and up to three reviewed examples, retaining all global safety rules. Unknown cases, images, and correction attempts use the complete library.
- `off`: use the baseline prompt.

The challenge asks the existing candidate call to compare genuinely different representations and remove student algebra, without emitting its internal exploration. It is not an additional model call. Development traces include matched strategy IDs, confidence/fallback, and retrieval timing. Cache versions include discovery configuration and a separate deterministic-validation version.

## Correctness and method selection

The final code adds or strengthens general checks, rather than recognizing the benchmark's coefficients:

1. A bounded exact rational polynomial reducer proves that a target is constant over the entire solution space of affine constraints. It accepts higher-degree invariants and rejects varying targets, inconsistent equations, unsupported syntax, variable denominators, and over-budget expressions. It does not use a few numerical samples as proof.
2. A closed two-variable problem family uses that proof to supply the original equation as a regression plus the original expanded target. Variables are renamed safely for Desmos. The cubic example becomes two reproducible rows without hand substitution or expansion. Unsupported wording or extra conditions fall back to ordinary solving.
3. A general integer radical-root family verifies the coefficients exactly, fits both conjugate forms to both approximate roots, checks rounding margins, and explicitly rounds the required integer parameters. A graph-only method cannot replace its missing fit. Rational/repeated roots, wrong denominators, extra assumptions, and poorly conditioned matches are declined.
4. Shared recognition and hidden coefficient derivation are charged consistently in the integer-root choice family. A model cannot win simply by reporting zero algebra for a manually reduced coefficient expression.
5. A graph coordinate is no longer treated as a scalar definition inside a function. Exact parsers also reject ambiguous bare exponents and unsupported parenthesized exponents; real Desmos showed these could otherwise represent a different expression.
6. The imported question-specific integer-factor proof preference is generalized to a verified polynomial family and arbitrary choice order. Saved/cache repairs safely decline when the choices do not contain one unique matching answer.
7. A complete line–parabola intersection grammar recognizes tangency with either sign on the missing constant. It reuses the proved vertex-of-the-difference method and its authored explanation, avoiding a second candidate search or explanation request. Coefficients vary; extra conditions, negation, unsupported coefficients, and restricted domains are declined. This was added after both hint and off runs repeatedly sent this ordinary structure through a slow rescue.
8. A bounded affine-graph check rejects a claimed x-intercept that contradicts the emitted row. In the off ablation, a candidate omitted the equation's right side and claimed root 13 for a line whose root is −3.5. The existing correct two-graph candidate now wins without another call. Unsupported functions, parameters, nonlinear expressions, and explicit approximation questions remain outside this check.

These are independent mathematical checks for bounded families, not a general theorem prover. Most generated plans still rely on model reasoning plus the existing syntax, consistency, domain, and browser checks. In particular, an engine-clean graph is not by itself a proof of the requested statement.

## Calculator audits and shortcut evidence

The emitted winning plans were run in the real Desmos engine, not just the reference/gold rows.

- Baseline: 27/29 calculator plans were engine-clean; one used invalid list filtering and another used a free coordinate inside a function. Three methods were written proofs. Root fits also needed proper approximation/rounding treatment.
- Focused subset: 29/30 were engine-clean, but two additional graph-only methods were incomplete. Its worse latency tail and cost do not support enabling focused mode.
- First full-library hint trial: 29/29 were engine-clean, but an incomplete root graph still won, and the invariant example used insufficient sampling or a manual fallback. This motivated the final checks above.
- Independent family checks: six changed quadratic-root variants and seven affine-invariant variants produced their expected calculator readouts. These are engineering checks, not human-approved gold labels.

The final tangent run has **31/31 engine-clean calculator winners**, one valid written coefficient proof, and **23/23 exposed numeric/list readouts matching their declared values exactly**. Both tangency cases use the correctly signed vertex method. Both non-invariant cases establish different sums using valid counterexamples. The complete root fits return 248/82 after rounding, and the affine-invariant plan returns 8000. See [the final semantic audit](../evals/reports/evidence/discovery-final-tangent-20261025-semantic-audit.md) and [actual engine outputs](../evals/reports/evidence/discovery-final-tangent-20261025-desmos.json).

That is **not** a clean teaching-quality certification. Both 040 explanations invent a textual Desmos message announcing parallel lines; the actual graphs and answer state are correct. One 085 method conceals three manual table divisions. One 088 method exhaustively enumerates divisors in 12 rows even though a concise coefficient proof is possible. These should be the next targeted quality work; they are not hidden by the 100% answer score. The automatic rubric averages 0.87 and does not reliably catch such teaching defects.

The final method mix is 31/32 calculator workflows, versus 29/32 at baseline. Label-based gold/acceptable selection improves from 59.4% to 87.5%; the model-reported manual-math score changes only from 0.28 to 0.22 and hidden derivation from 0.07 to 0.06. Average rows increase from 2.63 to 3.06, largely because the 12-row enumeration is inefficient. This is not a claim that every final method is shorter or easier.

The final live run used validation version v5. The later v6 affine-intercept contradiction check is separately tested: replay leaves **all 32 final winning techniques and expression strings unchanged**, with no new rescue, while fixing the off trial's wrong-root winner by selecting its existing correct alternative. Across the preceding 160 captured winners, that guard affects only the one demonstrated mismatch. No live latency or cost is inferred from replay. The v4 notation/stale-choice fixes likewise leave the captured final-hint rowsets unchanged. See [v6 replay evidence](../evals/reports/evidence/discovery-final-tangent-20261025-v6-replay.json) and [guard evidence](../evals/reports/evidence/affine-intercept-guard-replay-20261025.json).

Example A's identity regression was already found in the baseline and must not be advertised as newly discovered. Example B's baseline also generated actual fits despite misleading technique labels; the improvement is complete, reliably rounded method selection. Example C is where the exact family plan removes the sample-proof/manual-algebra failure. Changed coefficients, variable names, and non-invariant counterexamples exercise the families beyond the supplied examples, but do not establish broad SAT reliability.

## Where time and money go

Across baseline → final, total API calls fall from **63 to 53** (candidate calls 34 → 33; explanation calls 29 → 20). Total output tokens, including reasoning, fall from 3,221 to 2,703 per solve. Reasoning tokens fall from 1,894 to 1,452. Mean candidate-model time per solve falls from 15.97 to 13.41 s, and paid explanation time from 4.05 to 2.44 s. These are observed combined changes, not isolated causal estimates for every feature.

Candidate input remains about 34–35K tokens per call. Candidate cached-token coverage is **99.03% baseline, 88.90% focused, and 99.55% final** in these warm runs. The focused subset averages about 23.9K candidate input tokens but costs more overall because generation/retries dominate. Shrinking the stable library is not justified by these measurements.

The first candidate inference dominates; local retrieval, validation, ranking, and cache work are normally milliseconds. Two streamed Low/hint diagnostics measured:

| Problem | Before first candidate text | Text generation through completion | Reasoning / visible tokens | Cached / input tokens |
|---|---:|---:|---:|---:|
| Linear equation 032 | 6.078 s | 6.288 s | 960 / 1,171 | 34,432 / 34,555 |
| Identity 089 | 8.225 s | 4.440 s | 1,024 / 846 | 34,688 / 34,790 |

The first interval includes network, queueing, prompt processing, and hidden reasoning. The API does not expose a pure reasoning-duration timer. Streaming these incomplete JSON candidates would not safely provide a verified result earlier. The existing application already streams selected methods before the detailed explanation and explains alternatives only on demand.

Prompt caching depends on matching prefixes, which is why hint mode keeps the stable full prompt first. See [OpenAI's prompt caching documentation](https://developers.openai.com/api/docs/guides/prompt-caching). Costs use returned input, cached-input, output usage, and applied tier, with GPT-5-mini priority rates of $0.45/$0.045/$3.60 per million tokens respectively. Reasoning tokens are included in output tokens. These are calculated usage costs, not invoices; see [OpenAI pricing](https://developers.openai.com/api/docs/pricing).

No classifier, embedding request, or unconditional second discovery call was added. The existing conditional rescue/correction remains; corrections can use Medium, while truncation retries preserve effort and increase the output allowance. Deterministic family explanations avoid another paid generation when the verified plan already has a complete explanation. The candidate call still runs for new problems; this is not a zero-inference solver.

The focused experiment reduced input size but did not reduce visible candidate output or improve the slow tail. It should remain experimental. Difficulty-based adaptive reasoning is not enabled: there is no reliable routing evidence here, and the prior matched High study had 13 failures in 16 attempts. That historical experiment, on a different cohort, is preserved in [the earlier latency report](solver-latency-2026-10-25.md); it is not mixed into the new timing table.

The evidence does not show that a shortlist alone makes the model intrinsically more clever. Across all six trials, raw first-call gold-technique proposals were 19/32 (baseline), 18/32 (focused), 18/32 (first hint), 15/32 (hint with final family guards), 16/32 (off with those guards), and 18/32 (final with tangency recognition). These are label-based discovery counts, not a human-reviewed shortcut pass rate. Much of the reliable improvement comes from exact family validation, complete native plans, and fairer ranking after generation. The off ablation also exposed two invalid winning workflows despite its higher automatic technique score; preserving full-library hints is a conservative quality choice, not proof of a causal discovery-rate gain.

## Recovery, budget, and validation

The host interruption stopped both development servers and the first final benchmark. Code edits survived. A tracked diff and untracked-file archive were saved under `.solveplot-debug/recovery/20261025-170114/`; VS Code's recovery folder was empty. The benchmark now journals each completed solve to a unique file under `.solveplot-debug/recovery`, so a later interruption need not erase the whole run.

The interrupted run's two unknown API calls retain their full reservations in the same persistent $5 ledger. They are not treated as free, settled, or included in successful timing statistics. The recovered final comparison starts fresh under a new label. Its strict ledger is reused by every paid benchmark and stream diagnostic.

The shared ledger accounts for **$3.147105 of the $5 cap**: $2.736866 calculated from returned usage plus $0.410239 reserved for two interrupted calls with unknown charges. No further paid work is needed for the final checks. The six completed 32-attempt trials cost $2.599135 in total; the remaining reported usage belongs to diagnostics and the interrupted run.

Final validation passes: **504/504 application tests, 3/3 budget tests, ESLint, TypeScript, production build, client secrets audit, 94 evaluation cases plus 16 reviewed prompt examples, and `git diff --check`**. Generic lazy-explanation/quota tests now use equivalent wording outside the new closed tangency grammar; their assertions remain unchanged. Separate native-plan tests verify the removed calls.

Local previews are running at **http://localhost:3000** (this checkout) and **http://localhost:3001** (the existing UI-only prototype in `Developer/Desmo-solver`). Both respond successfully; the mock Learn and Introduction pages also return HTTP 200. The main workspace retains its existing authentication behavior. No production service was updated.

Reproduction (billable; reuses the existing cap rather than resetting it):

```sh
OPENAI_MODEL=gpt-5-mini OPENAI_REASONING_EFFORT=low OPENAI_EXPLANATION_REASONING_EFFORT=low SOLVEPLOT_STRATEGY_RETRIEVAL=hint npm run bench:solver -- discovery-review --manifest=evals/manifests/solver-discovery-20261025.json --runs=2 --concurrency=2 --capture-solution --no-private --budget-usd=5 --budget-ledger=evals/results/solver-discovery-20261025-budget.json
```

Free calculator audit:

```sh
node --import tsx scripts/audit-captured-solutions.mts --results=evals/results/discovery-final-tangent-20261025.json
```

Full trial evidence is in `evals/results/discovery-*.json`, with reports and actual calculator readouts under `evals/reports/`. The budget ledger is `evals/results/solver-discovery-20261025-budget.json`. No UI files or production deployment were changed.


## Follow-up: restore the current local interface

After the solver study, port 3000 was found to be serving the older UI from this checkout. The current SolvePlot interface was still intact in `Developer/Desmo-solver`. Its working-tree pages, components, branding, assets, Learn/practice content, and compatible UI/auth/history support were restored into `Documents/Desmo`. The v6 solver pipeline, ranking, exact guards, model configuration, and benchmark artifacts were preserved. This restoration happened after the measurements above; it does not change those results.

Port 3000 now serves the current interface from `Documents/Desmo`; port 3001 remains the separate UI mock. Browser checks cover Solver, Learn, Settings, History, Saved tricks, the landing page, mobile layout, and guest sample/auth interactions. Validation passes with **604 tests**, lint, typecheck, production build, and the client secrets audit. No deployment or paid inference was performed for this restoration. The pre-restoration snapshot is `.solveplot-debug/recovery/20261025-173828-before-ui-restore/`.


## Follow-up: failed calculator method recovery

The supplied quadratic-root minimum problem has answer 14: its roots give `f(x)=a(x-1)(x+7)`, so `a+b=7a` and the least permitted integer `a` is 2. A closed, bounded family recognizer now supplies `a=2`, the factored function, and `f(1)-f(0)`. It proves monotonicity over every allowed integer rather than testing neighboring slider positions. Changed-root/bound cases and unsupported/negated conditions are covered by regression tests. Saved and cached old methods, including earlier failed retries, receive the repair on read without another model call. Cache validation is now v7; the earlier benchmark timings remain historical.

Separately, a later calculator error now overrides a cached clean verdict in both memory and durable caches. Later clean reports cannot restore the failed method. Live rendering failures notify the solver, which rechecks the server's repaired methods or existing alternatives and retains the existing single bounded correction path. The rendering gate still hides failed entries. Failed methods do not show a verification badge or offer Save/Practice actions while blocked.

[Actual Desmos evidence](../evals/reports/evidence/quadratic-root-minimum-20261025.json) confirms readouts 14, 18, and 28 for the original and two changed-coefficient/bound variants. An isolated browser test injected a broken cached entry and verified automatic promotion to the working method, one solve submission, no page errors, and `14 — Verified in Desmos`. No original failed rows were available in the screenshot, so that injected row is a recovery test rather than a claim about the exact original syntax error. No paid inference or deployment was used for this fix.

Validation for the recovery fix: **610/610 tests**, ESLint, typecheck, production build, client secrets audit, and diff checks pass. Both local preview ports return HTTP 200.

## Follow-up: Desmos coverage and consistency

The [reliability follow-up](solver-reliability-2026-10-25.md) replaces the root-minimum fallback with the user-approved bracket regression, preserves useful calculator alternatives, records explicit coverage/recovery outcomes, and fixes missed integer/list validation for juxtaposed variables. It also rejects two real-Desmos syntax failures found in the public Bedrock similarity diagnostic. Final validation is v11, with 618 application tests plus three budget tests passing; lint, typecheck, build, and the secrets audit pass. Both local ports remain available; nothing was deployed.

This follow-up does not claim universal consistency or another latency win. The core repeated runs improve preferred-method coverage while median completion remains about 14 seconds and cost rises slightly. Public Bedrock sample 77m still fails to consistently yield the short proportions regression; working calculator alternatives are preserved and remaining discovery/explanation defects are reported explicitly. The shared original $5 ledger now accounts for $4.658715, including the earlier unresolved reservations. All preceding metrics in this document remain historical.
