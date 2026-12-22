# Formatting-independent method selection

Local follow-up in `Developer/SolvePlot-landing`, October 30, 2026. GPT-6 Luna Low, the curated library, retrieval hints, ranking priorities, and bounded requests remain in place. No paid inference, deployment, or new controls. Cache validation is `2026-10-30-method-consistency-v18`.

## Reproduced failure

The user reported a **fresh production solve** recommending substitution into a function, a derivative, and evaluation at zero for the invariant expression whose answer is 980. The preferred method keeps the original condition and expression:

```text
2p+q~20
8p^2+18p+8pq+9q+2q^2
```

The earlier exact invariant plan already produced these rows, but its recognition depended on presentation. Plain text and dollar-delimited math worked; the same input inside `\(...\)` or `\[...\]` did not. The substitution-cost check depended on the same recognition, so both the preferred plan and the charge for repeated substitution disappeared together. Replaying candidates reconstructed from the screenshot against the preceding source reproduces the derivative recommendation for both LaTeX-delimited variants.

The original production provider response was not captured. This establishes a reproducible failure path, not proof that those delimiters caused the user's specific production result. A ready Vercel deployment alone does not establish its exact source contents.

## Changes

- Shared balanced-math-delimiter handling now feeds family recognition, the exact invariant proof and substitution floor, retrieval, and canonical problem keys. It preserves grouping, unsupported conditions, malformed delimiters, and currency. Original display text is unchanged.
- The existing exact proof supplies the direct fit across these representations, even when the candidate call proposes only the harder derivative and paper methods. The derivative can remain an alternative, with its substitution work charged. No global preference for regression over other techniques was added.
- Calculator-error retries now apply the same native repairs before persisting their winner as initial selection. The earlier integer-factor contradiction rejection still runs before repair, so a wrong retry cannot silently overwrite a checked answer.
- Fresh streaming results, cached results, saved results, and retry entries are covered. A real engine rejection of the preferred method still blocks it and allows fallback.

The fit is justified because the existing bounded exact reducer proves the requested expression is constant over every solution of the original constraints. One arbitrary fitted pair is **not** proof for a varying expression. Changed expressions, inconsistent systems, inequalities, extra restrictions, variable denominators, and malformed input retain their checks. Normalized canonical keys do not eliminate the initial candidate call for every different upload or transcription.

## Validation and limits

Five regression tests cover all five supported presentation forms, reversed candidate order, misreported zero substitution cost, changed coefficients, negative controls, fresh streaming, cache/save repair, and bounded retry. Full validation: **705 application tests and 3 budget tests**, lint, typecheck, production build, client-secret audit, 97 available evaluation cases plus 16 reviewed prompt examples, and diff checks.

[Source replay](../evals/reports/evidence/method-consistency-20261030-replay.json) compares the preceding source commit `2c56ac4` with current code. Across 59 historical attempts, all 56 solved winner techniques, answers, and rows remain unchanged, as do three clarification outcomes. This is deterministic replay, not new model-discovery or latency evidence.

Failures remain visible: historical factor case 088 retains its written coefficient proof; the three shorthand Bedrock 77m inputs still have no solved candidate. On the explicit Bedrock transcription, one paper winner still has a calculator-arithmetic alternative. A useful proportion method exists for Bedrock 77m, so its previously documented missing discovery is not evidence that Desmos cannot help. No new external problems or paid solves were obtained.

[Real Desmos checks](../evals/reports/evidence/method-consistency-20261030-desmos.json) pass 15 batches: three problems across five wrappers, not 15 independent questions. [All readouts](../evals/reports/evidence/method-consistency-20261030-readouts.json) match 980, 182, and 12. The [browser component check](../evals/reports/evidence/method-consistency-20261030-render.json) selects from the reconstructed candidates, loads two entries, reads 980, and shows “Readout checked” with no error icons. This isolated harness omits site styling and shims unrelated auth/navigation boundaries; it is neither a visual-design certification nor an authenticated production solve.

The original $5 ledger is unchanged. No extra request, model switch, or wider recognition promise is implied. Unsupported wording, general mathematical validity, and reliable discovery outside the checked families remain limitations. **Production has not been updated by this work.**

## Free reproduction

```sh
npm test
npm run lint
npm run typecheck
npm run build
npm run audit:secrets
npm run eval:validate
node --import tsx scripts/check-method-consistency.mts
node --import tsx scripts/check-desmos-preflight.mts --results=.solveplot-debug/method-consistency-20261030/plans.json --output=evals/reports/evidence/method-consistency-20261030-desmos.json
node --import tsx scripts/check-render-gate.mts
```

The selection script also accepts historical capture paths and `--baseline-lib=<preserved src/lib directory>` for comparison. Raw historical captures stay local. Evidence contains case identifiers and aggregate outcomes, not private problem text or account data.

## Deployment follow-up, October 31

The user subsequently authorized running localhost and deploying. This worktree was deployed with the current homepage, explanation, and calculator refinements to Vercel deployment `dpl_H573LQZtkHPFvoFCK1LMqq7aNxhp`, confirmed Ready and aliased to `https://solveplot.com`. The October 30 nondeployment statements above describe that earlier validation stage. The public release note is `/updates/clearer-methods-and-mobile-polish-2026-10-31`.

Fresh release checks pass: 705 tests, lint, typecheck, production build, release-note validation, client-secret audit, and diff checks. Live desktop/phone homepage checks show no horizontal overflow, page exceptions, or failed first-party assets. The live guest sample loads three calculator entries, returns 248 with “Readout checked,” and shows no expression errors. This sample uses no paid inference and does not establish success of a new authenticated production solve for the reported invariant problem. Production environment values were preserved. Localhost:3000 runs this same worktree; the separate checkout and port 3001 were not modified. Release evidence is in `.solveplot-debug/release-20261031/`.
