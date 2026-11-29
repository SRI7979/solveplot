# Proposed-solution testing and compact model comparison

Local changes in `Developer/SolvePlot-landing`, November 1, 2026. The existing solver still uses **GPT-6 Luna Low**. No deployment, commit, model switch, additional budget, or unconditional model request was added. The comparison ran before the strategy changes, with a frozen compact prompt that did not reveal the preferred method.

The improvement is a bounded exact check that supplies a short simultaneous test for supported proposed-solution questions. It does not establish that the model now independently discovers the best method on arbitrary questions.

## The problem and the diagnosis

The user supplied `(x+a)(4x+28)=4x+28`, with `a>15`, and the proposed solutions I. `1-a`, II. `-a`, III. `-7`. Choice B contains I and III only.

The reported old method compared the three candidates using six separate graph expressions. Its original output was not available in the captures, so this investigation cannot establish whether a list was never generated, rejected, or outranked in that particular solve. The graph control used below is an explicitly authored reconstruction: six comparison graphs plus `a=16`, seven rows total. It is not a recovered original response.

The code already contained list techniques and an effort-based ranker. Three gaps were actionable:

- Retrieval did not explicitly recognize proposed solutions under a parameter restriction as an opportunity for simultaneous testing.
- There was no exact family proof that could safely supply the list when the model omitted it. A convenient parameter value such as 16 could also be rejected as an unexplained derived number.
- Existing native choice mapping largely expected numeric answer choices. Roman statement positions must instead map to their combination in A/B/C/D.

The compact comparison separately demonstrates different raw discovery outcomes: Luna Low produced separate scalar tests with an invalid setup; Terra 6.1 Low independently produced a complete simultaneous list. These compact requests are not evidence of the original production selection path.

## Preferred calculator workflow

```text
a=16
L=[1-a,-a,-7]
(L+a)(4L+28)-(4L+28)
```

Real Desmos returns `[0,36,0]`. Each zero identifies a proposed solution, so statements I and III map to B. The server first derives the residuals exactly as `[0,4a-28,0]`. The middle residual can vanish only at `a=7`, outside `a>15`. Thus the same statements work for every permitted parameter value. **The displayed sample alone is not the proof.**

This uses three copied rows, no hand substitution, factoring, or slider search. A function containing the original residual, evaluated at a list of candidates, is equally useful; that is the method Terra discovered. Separate graphs remain valid alternatives but repeat setup and visual comparison work here.

## Controlled comparison

One fresh request at most per configuration, serial execution, identical question and choices, identical compact Desmos-first instructions and JSON format, 4,096 output tokens, Low verbosity, requested priority processing, no retries and no separate explanation calls. The three completed API requests returned service tier `fast`. Every input contained 262 tokens, with zero cached tokens.

The prompt hash is `0b66a59682b2b7fc548665dbdaa0ca8e7432519e0b1b27c18e451bc5bf8c4f74`. The compact format excludes the production library, candidate schema, repairs, ranking, explanation generation, and image input. Latency is the entire API request, excluding calculator audit time. One observation per configuration cannot establish reliability, p50/p95, or statistical superiority.

Quality is agent-reviewed: correct answer 2 points, complete runnable calculator workflow 3, minimal reproducible student work 3, and justification over the whole permitted domain 2. An unfinished deliverable receives 0. These are case-specific grades, not independently human-certified model scores.

| Model | Answer | Method | Quality /10 | Desmos valid? | Time | Tokens | Cost |
|---|---|---|---:|---|---:|---|---:|
| GPT-6 Luna Low | B, correct | Three separate residuals and an undefined parameter | 4 | No, first row errors | 8.126 s | 262 input; 1,246 output, including 1,004 reasoning | $0.001298 |
| GPT-6 Luna Medium | Incomplete; partial text begins B | No complete method | 0 | No rows to test | 20.959 s | 262 input; 4,096 output, including 4,076 reasoning | $0.004148 |
| GPT-6 Sol Low | Not tested | Budget reservation did not fit | N/A | Not tested | N/A | N/A | $0 |
| GPT-6.1 Sol Low | Not tested | Budget reservation did not fit | N/A | Not tested | N/A | N/A | $0 |
| GPT-6.1 Terra Low | B, correct | Original residual function evaluated at a candidate list | 10 | Yes, original row returns `[0,36,0]` | 4.186 s | 262 input; 395 output, including 197 reasoning | $0.004474 |
| GPT-6 Terra Low | Unavailable | Exact requested model ID returned 404 | N/A | Not tested | N/A | N/A | $0 |

### Original emitted methods

Luna Low emitted four rows:

```text
a
r_1=(1-a+a)(4(1-a)+28)-(4(1-a)+28)
r_2=(-a+a)(4(-a)+28)-(4(-a)+28)
r_3=(-7+a)(4(-7)+28)-(4(-7)+28)
```

Its exact residual argument is correct, but bare `a` does not create the slider its instructions require. Its suggested minimum of 15 also includes the excluded boundary. The actual engine flags row 1. There is no complete executable workflow or independent claimed numeric readout to credit. The method repeats substitutions rather than testing the candidates together. Visible output was 242 tokens.

Luna Medium exhausted the shared output allowance. Its 20 visible tokens do not form a complete JSON answer or calculator plan. No retry was attempted and no missing rows were reconstructed for scoring.

Terra 6.1 Low emitted three rows:

```text
a=16
f(x)=(x+a)(4x+28)-(4x+28)
\left[f(1-a),f(-a),f(-7)\right]
```

All three original rows run after the application's normal LaTeX normalization; row 3 independently evaluates to `[0,36,0]`. No appended diagnostic row was needed. Its justification factors the residual internally and correctly excludes `a=7`. Its student steps require only entering the rows and reading the zero positions. Visible output was 198 tokens. This is an excellent alternative to the supplied list representation, not a failure to reproduce it literally.

Every tested question here has a useful Desmos method. Luna Low's unusable setup and Medium's incomplete response are execution/completion failures, not evidence that Desmos offers no benefit.

## Availability, pricing, and budget

Official pages for [Luna](https://developers.openai.com/api/docs/models/gpt-6-luna), [Sol 6](https://developers.openai.com/api/docs/models/gpt-6-sol), [Sol 6.1](https://developers.openai.com/api/docs/models/gpt-6.1-sol), and [Terra 6.1](https://developers.openai.com/api/docs/models/gpt-6.1-terra), together with [OpenAI pricing](https://developers.openai.com/api/docs/pricing), were checked before inference. API model lookup confirmed those exact IDs. Low is supported for those models, and Medium for Luna. The exact `gpt-6-terra` ID was unavailable in both the model lookup and documentation check; no replacement was silently used.

The existing ledger was reused at `Documents/Desmo/evals/results/solver-discovery-20261025-budget.json`. It started at **$4.914973 accounted**, leaving **$0.085027**. Reservations conservatively covered uncached input/framing, the full output allowance, Fast pricing, and the possible cache-write premium. The low-cost order was fixed before results: Luna Low, Luna Medium, Terra 6.1 Low, then the two Sol configurations. Worst-case reservations were $0.006777, $0.006779, $0.067785, $0.135530, and $0.135550 respectively. Each Sol reservation exceeded the remaining balance even after settling the affordable calls, so both were skipped.

Total new usage-derived cost is **$0.009920**. The original ledger now accounts for **$4.924893 of $5**: $4.500927 returned-usage cost and $0.423966 retained across the same three unresolved historical reservations. **$0.075107 remains.** No reservation was released without usage, no cap was reset, and no paid post-change comparison was run. Costs include reasoning tokens as output and use the returned service tier; they are calculated costs, not invoice totals.

## Implementation

- `proposed-solutions-plan.ts` recognizes a complete bounded family: a polynomial equation, three affine proposed solutions, one parameter half-line restriction, and explicit Roman-combination choices. It uses exact rational polynomial reduction before choosing a display sample. Identically zero residuals pass; constant nonzero residuals and affine residuals whose roots are outside the permitted domain fail. Cases where the zero pattern changes, nonlinear residuals, extra conditions, unsupported syntax, and ambiguous choice mappings decline to ordinary solving.
- `desmos-native-plans.ts` integrates the proved plan into the existing repair pipeline, maps the Roman combination directly, retains alternative techniques with the correct answer for ordinary validation/ranking, and repairs recognized cached/saved entries without paid regeneration. The existing ranker remains unchanged: student mathematical burden and practical effort decide, not a new global preference for lists.
- `strategy-selection.ts` rejects a contradictory statement-choice label and exempts only the exact proved sample-definition row from derived-number rejection. This is not permission to insert arbitrary answer-derived constants.
- Retrieval and existing library entry 21 now describe simultaneous candidate testing, universal parameter checks, and statement-to-choice mapping. All 79 library strategies remain. The user's coefficients and worked answer were not inserted into the prompt. Cache validation is v19; retrieval version is v5. A changed prompt prefix may initially lose provider prompt-cache reuse.
- The user-provided question is evaluation case 102 with pinned reviewed-content provenance. Changed-coefficient cases are separately identified as agent-authored controls. Pricing metadata was extended for the requested diagnostic models; active solver routing was not changed.

This is not a general theorem prover or a claim that all natural-language variants are recognized. Unsupported cases still depend on model proposals and the existing bounded recovery. A syntax-clean graph alone does not establish a universal claim. The native result is a statement combination, not a fabricated scalar readout or an A/B/C/D list index.

## Validation

Targeted tests cover the supplied proof, changed roots/coefficients, a reversed bound, strict versus inclusive boundaries, a sample that would falsely suggest a universal answer, extra conditions, reordered statements/choices, duplicate combinations, preserved graph alternatives, rejection of arbitrary derived constants, and cached/saved repairs without network calls.

Real Desmos checks pass for **5/5 authored batches**: four list plans and the separate-graph control. The four exact list readouts are `[0,36,0]`, `[0,42,0]`, `[0,-12,0]`, and `[0,-1,0]`. Separately, the original completed model outputs yield one clean plan (Terra) and one erroring plan (Luna Low). No model row was repaired before grading.

Captured replays compare the final source against the preserved pre-change source: 32 discovery attempts/33 candidate calls, 24 reliability attempts/24 calls, and three public-Bedrock attempts/five calls. All **62 replayed selection results across 59 recorded attempts are unchanged**, including null/clarification results. This is not 59 newly verified mathematical solutions or new model-discovery evidence. No new external evaluation question was sourced for this task.

Validation passes: **714/714 application tests**, **3/3 budget tests**, lint, typecheck, production build, client-secret audit, and diff checks. Schema validation passes for **98 public cases plus 16 reviewed prompt examples**; private cases were not loaded by that command. There is no paid full-pipeline or image-upload test, no post-change inference measurement, and no production deployment.

## Tentative recommendation

On this one compact request, **Terra 6.1 Low ranks first**: it independently found a simple, complete, correct method and was fastest. **Luna Low ranks second**: cheapest, with correct mathematical reasoning, but its emitted calculator setup failed. **Luna Medium ranks third**: it used its entire output allowance without a usable deliverable. Untested configurations cannot be ranked.

Broader future testing should compare **Terra 6.1 Low and Luna Low** using the actual production pipeline and varied public Bedrock questions, with the approved College Board fallback where needed. Terra's request cost about 3.45 times Luna Low's here, despite being faster; production prompt size, caching, and recovery frequency could change that tradeoff. This task makes no model switch and requests no new spending allowance.

## Evidence and free reproduction

- [Statistics and case-specific grades](../evals/reports/evidence/strategy-quality-20261101-summary.json)
- [API model availability](../evals/reports/evidence/strategy-quality-20261101-availability.json)
- [Original model-row engine checks](../evals/reports/evidence/strategy-quality-20261101-model-desmos.json)
- [Native-plan engine checks](../evals/reports/evidence/strategy-quality-20261101-native-desmos.json)
- [Exact proofs, selection, and historical replays](../evals/reports/evidence/strategy-quality-20261101-selection.json)

Raw journal: `evals/results/strategy-quality-20261101.json`. Pre-change source: `.solveplot-debug/strategy-quality-20261101/before-source.tar.gz`. Free report regeneration:

```sh
node --import tsx scripts/report-strategy-quality.mts
node --import tsx --test --import ./tests/no-network.ts tests/proposed-solutions.test.ts
npm test
node --import tsx --test evals/benchmark/api-budget.test.ts
npm run lint
npm run typecheck
npm run build
npm run audit:secrets
npm run eval:validate
git diff --check
```

`scripts/compare-strategy-quality.mts` defaults to a free reservation preview. Its billable `--live` mode refuses to overwrite this single-attempt journal and uses only the original ledger; do not rename the run or ledger to evade those limits.

## User-selected local testing configuration

After reviewing the comparison, the user requested GPT-6.1 Terra Low on localhost. The local `.env.local` now selects `gpt-6.1-terra`, with Low candidate and explanation reasoning. The tutor shares that model setting and retains Low reasoning. Existing bounded correction calls can still increase reasoning within the same model. Production and code defaults remain unchanged; the comparison above records the earlier experiment, not a full-pipeline migration benchmark. No additional paid inference was used to apply this setting.

## Production switch — November 3, 2026

At the user's request, production now uses GPT-6.1 Terra with Low candidate and explanation reasoning; the tutor shares Terra and retains Low. Existing bounded correction efforts remain unchanged. Production-specific Vercel overrides were separated from Preview, preserving Preview settings. Code defaults and Terra pricing were updated.

Deployment `dpl_BvYpEFufJm7Bv8sbZYKu7x6KbeDp` was built from the previously deployed dark-default source with only the model/configuration, pricing, tests, and dated release-note changes. The local v19 strategy experiment and unrelated UI work were not included. Validation passed: 706 application tests, build, lint, typecheck, client-secret scan, and release-note check. The production solver page loads in dark mode without browser errors. No paid solve or new quality benchmark was run.

## Full localhost release — November 3, 2026

The user subsequently authorized deploying the entire localhost application. Deployment `dpl_6p4ewxxuGMTbq21p6SPCUUwkt2jP` now serves solveplot.com and includes the v19 proposed-solution changes and local tutor, practice, Learn, and landing-page refinements. Terra Low and dark-default settings are preserved. Private captures, local environment files, and development artifacts were excluded.

The release snapshot matches localhost source and public assets. All 714 application tests, build, lint, typecheck, secret scan, release-note check, and diff checks passed. Live homepage, solver entrance, Learn, guides, and the new release note return HTTP 200; mobile-width checks found no horizontal overflow or browser errors. This was not a paid authenticated solve or fresh model-quality benchmark.
