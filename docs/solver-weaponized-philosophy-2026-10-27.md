# Least-student-math selection — 2026-10-27

Local changes in `Documents/Desmo`, applied to the existing solver as requested. No new modes or controls. GPT-6 Luna Low, Low explanations/tutoring, priority processing, the complete 79-strategy library, retrieval hints, lazy explanations, validation and bounded recovery remain. No deployment or UI change was made for this task.

## Cause and correction

The old policy confused shorter calculator entry with less student mathematics. Candidate instructions asked for the shortest workflow, the library treated outsourcing as a tie-breaker, and selection used a weighted total in which saved rows could offset mathematical work. A strategic input could also masquerade as ordinary function evaluation with zero reported derivation.

Selection now preserves the existing native-method pool ahead of arithmetic/written fallbacks, then compares student math burden and hidden derivation before unfamiliar primitives, setup, manual iterations, technique complexity, rows and typing. The weighted total remains a diagnostic and badge tie-breaker, not the recommended-method objective. Correctness gates still run first. Existing explicit proof exceptions remain: a fitted numerical example is not proof of a universal integer statement.

Candidate and library instructions agree on this objective. Strategic value testing has a reasoning floor; a bounded original-polynomial identity recognizer also charges the special-input insight when it is mislabeled as ordinary function evaluation. Ordinary evaluation at an input supplied by the question is unchanged. Direct regression is not automatically rewarded when a simpler native graph does the same mathematical work.

The existing retrieval shortlist now recognizes “For every real number x.” Explanations are directed to describe the idea, exact rows and readout, without requiring expansion or coefficient comparison. This changes instructions, not a guarantee of perfect prose. Written and calculator fallbacks are retained independently when native coverage is missing. No extra unconditional inference call was added.

## Identity verification

New user-approved case 101 preserves the supplied original regression, `x_1=random(10)`, and `a+b+c`. It is a human-approved evaluation fixture, not a prompt example. Three coefficient variants are labeled agent-authored engineering fixtures.

The new validator uses the existing bounded exact rational polynomial parser to reduce the entire original identity, determine its degree, check that all coefficients are identifiable, and calculate the requested expression independently. Supported emitted regressions must preserve the original residual polynomial; deterministic data must contain at least degree + 1 distinct inputs. Supported readout/answer contradictions are rejected. The original random-list order remains allowed; deterministic lists avoid unnecessary sampling variability. Actual random fitted readouts were also tested, rather than assuming a correct fit from the sample count alone.

This is a closed grammar, not a general identity prover. Extra conditions, nonlinear unknown coefficients, variable denominators and unrecognized source wording decline the new proof. Unsupported rows receive the existing checks; returning no new issue does not certify them. No corrected answer or calculator plan is injected by this validator. Browser execution/readout checks remain necessary for numerical fitting and conditioning.

## Evidence

| Check | Earlier selection | Updated selection |
|---|---|---|
| Four controlled identities with a two-row special-input alternative and three-row original fit | Special-input function evaluation, 4/4 | Original fit, 200/200 deterministic selection replays |
| Approved identity answer | 18 | 18 |
| Four identities: deterministic fits, original random-order fits, strategic alternatives, each run three times in Desmos | Not a model-discovery experiment | 36/36 engine-clean; 36/36 expected readouts |
| Previous 32-case discovery capture | Historical winners | All 32 winning rowsets preserved; 31/31 calculator winners engine-clean, one written proof |
| Previous 21-case reliability capture, compared with preserved v14 selection | Existing selection | One incremental winner change; 21/21 calculator winners engine-clean |
| Three captured public Bedrock 77m attempts | Existing geometry limitations | Winners unchanged; 2/2 calculator winners engine-clean, one written winner with calculator alternative |

The identity variants return **18, 24, −84 and 9**. The approved coefficients are **−3, 63 and −42**. The 200 replays are repeated deterministic selection on authored candidate sets, not 200 fresh model solves. Measured selection medians were approximately 0.32–0.50 ms per case on this machine, excluding inference, browser verification and network work.

Broader replay covers data regression, unknown coefficients, systems, radical roots, invariants, factors, parameters and hard SAT fixtures, including prior user-approved methods. Unit comparisons additionally check that row savings cannot buy greater student math burden across eight native technique families. Those synthetic ranking checks are not new solver-quality benchmarks.

The single incremental reliability change is case 004: a list filter using the original polynomial at `-2B` replaces a fit with an implicit cofactor construction. Desmos returns `[3]`. The candidate's finite `B=[1...10]` search alone is not a universal uniqueness proof. Independent algebra confirms the source reduces to `12b(b−3)=0`, with positive integer solution 3. General bounded-list completeness remains a limitation. Three other differences from the historical capture already existed in v14 and are not credited to this change.

The previous Bedrock outputs still do not consistently offer the desired short proportion regression. A meaningful native method exists, so this remains a discovery gap, not an assertion that geometry cannot use Desmos. Selection changes cannot recover a missing representation without the existing conditional recovery. Engine-clean results alone do not certify every condition, explanation or alternative.

## Live diagnostic and budget limitation

Two paid attempts used the new approved identity. Both generated and recommended an actual three-row identity regression, returned 18, and produced a matching real Desmos readout. There was one candidate request and one explanation request each, with no retries.

**These are mixed-configuration diagnostics, not a pristine before/after benchmark.** The preserved bundle supplied the earlier candidate instructions, retrieval and selection code, but the runtime library loader read the updated library policy. The raw label `weaponized-before-20261027` is retained for traceability and must not be interpreted as an untouched baseline. The model already proposed the approved method in both attempts; no new discovery gain is inferred.

| Diagnostic attempt | Server methods ready | Complete | Reasoning tokens | Candidate cached/input tokens | Usage cost |
|---|---:|---:|---:|---:|---:|
| Cold prompt | 9.913 s | 13.253 s | 954 | 0 / 35,001 | $0.019330 |
| Warm prompt | 5.823 s | 9.448 s | 827 | 34,998 / 35,001 | $0.002367 |

These are individual observations, not service percentiles. The automatic explanation rubric was 0.67 on both, so no teaching-quality certification is claimed. The final-source replay retains both selected rowsets.

The attempted final-source benchmark was blocked **before any API request**: its conservative reservation was $0.0859 while only about $0.085027 remained. Its infrastructure-failure records are retained and excluded from latency/accuracy claims. No post-change live latency, cost, accuracy rate or discovery improvement has been measured. The full stable library remains cacheable, although edits to its prefix require a new cache warm-up.

The original $5 ledger now accounts for **$4.914973**, including **$4.491007 returned-usage cost** and **$0.423966 unresolved reservations**. This task's completed diagnostic cost $0.021697. The cap was not reset and unknown reservations were not released. Free replay and engine checks consumed no model API budget.

## Validation and files

669 application tests pass, along with ESLint, TypeScript, production build, client-secret audit, evaluation-schema validation (101 cases, including four private, plus 16 reviewed prompt examples), and diff checks. New cases remain separate from existing human-approved labels. No new external questions were sourced; existing public Bedrock evidence and supplied regression cases were reused.

- Policy: `PHILOSOPHY.md`, `src/lib/solver-instructions.ts`, `src/content/desmos-tricks.md`
- Ranking and validation: `src/lib/method-scoring.ts`, `src/lib/strategy-selection.ts`, `src/lib/polynomial-identity.ts`
- Cache validation version: `2026-10-27-student-math-priority-v15`
- [Controlled ranking](../evals/reports/evidence/weaponized-selection-20261027.json), [old selector](../evals/reports/evidence/weaponized-old-selection-20261027.json), [real identity readouts](../evals/reports/evidence/weaponized-identity-readouts-20261027.json)
- [32-case replay](../evals/reports/evidence/weaponized-core32-20261027.json), [21-case replay](../evals/reports/evidence/weaponized-reliability-20261027.json), [v14 comparison](../evals/reports/evidence/weaponized-v14-reliability-20261027.json), [Bedrock replay](../evals/reports/evidence/weaponized-bedrock-20261027.json)
- [Live diagnostic readouts](../evals/reports/evidence/weaponized-before-20261027-readouts.json)

Pre-change source: `.solveplot-debug/recovery/weaponized-20261027/`. Free reproduction:

```sh
node --import tsx scripts/check-weaponized-selection.mts
node --import tsx scripts/check-desmos-preflight.mts --results=.solveplot-debug/weaponized-identity-plans.json --output=evals/reports/evidence/weaponized-identity-20261027-desmos.json
```

The engine harness includes deliberate failing control fixtures, separately from the evaluated plans. Their expected errors are not solver-plan failures.
