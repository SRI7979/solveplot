# Solver discovery experiment

`solver-discovery-20261025.json` fixes the same 16 public text problems for before/after comparison. Use two repeats, concurrency 2, GPT-5-mini Low candidates / Low explanation, and priority service. Change only the stated experiment flag between runs. Timeouts count in completion latency and failure rates; report successful methods-ready latency separately.

Cases 089–090 are the exact questions, preferred methods, and answers supplied by the user. They are human-approved examples, not unseen generalization tests. Cases 091–094 are synthetic variants/counterexamples with **agent-generated silver** labels. Case 091 concretizes the user's invariant example with a target equal to `(2x+y)^3`; the user did not supply that target. The inherited cases also retain their existing provenance. Calculator expressions need engine validation independently of correct symbolic answers.

The record stores initial raw model technique IDs and whether final selected rows appeared in any raw response. This distinguishes discovery from server-added plans, but an exact row match does not establish correctness. `rawGoldProposed` is label-based and does not validate the proposed candidate. Saved raw outputs remain available for a fuller audit.

Every paid run for this task must use **the same** ledger and $5 cap:

```sh
OPENAI_MODEL=gpt-5-mini OPENAI_REASONING_EFFORT=low OPENAI_EXPLANATION_REASONING_EFFORT=low SOLVEPLOT_STRATEGY_RETRIEVAL=off npm run bench:solver -- discovery-baseline-20261025 --manifest=evals/manifests/solver-discovery-20261025.json --runs=2 --concurrency=2 --capture-solution --no-private --budget-usd=5 --budget-ledger=evals/results/solver-discovery-20261025-budget.json
```

Repeat with a new result label and `SOLVEPLOT_STRATEGY_RETRIEVAL=hint` or `focused`, retaining the ledger. `--dry-run` lists cases/configuration without reading an API key or making calls. The guard covers every candidate, correction, rescue, and explanation request through this benchmark client, including concurrent runs sharing the ledger. It is not installed in the app or other standalone benchmark scripts.

Before sending each request, the guard reserves serialized UTF-8 bytes plus 4096 framing tokens, priced as uncached input with a 2.5× cache-write allowance, and the complete output allowance at the maximum known default/priority prices. Returned usage replaces this conservative reservation. Timeouts and missing usage keep the full reservation because they can still incur charges. Unknown models, tools, stateful responses, streaming, and non-text inputs are refused rather than assigned a guessed bound. This ledger estimates API cost from known rates; provider invoices remain authoritative. Do not delete/reset the ledger to make a run fit the cap.

Free checks:

```sh
npx tsx --test --import ./tests/no-network.ts evals/benchmark/api-budget.test.ts
npm run eval:validate
```

The imported `latency-*-20261025` artifacts and `docs/solver-latency-2026-10-25.md` document the earlier checkout's work. They are historical measurements, not fresh performance measurements of this checkout. Reports ending in `-final` can contain offline selection replays; their old timing fields must not be presented as a newly measured speedup.
