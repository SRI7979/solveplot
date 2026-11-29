import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import OpenAI from "openai";
import { unwrapMathDelimiters } from "../src/lib/math-delimiters";
import { affineInvariantPlan } from "../src/lib/affine-invariant-plan";
import { constrainedRewriteBurden } from "../src/lib/constrained-polynomial";
import { repairDesmosNativePlans, repairSavedNativeSolution } from "../src/lib/desmos-native-plans";
import { buildRetrievalIndex, retrieveStrategies } from "../src/lib/strategy-retrieval";
import { createMemorySolveCache, problemKey, type CacheEntry } from "../src/lib/solve-cache";
import { explainMethod, resolveEntry, retryAfterDesmosErrors, solveProblem, type PipelineDeps } from "../src/lib/solve-pipeline";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { providerBody } from "./method-fixtures";
import { expectedInvariantRows, invariantTarget, mathWrappers, screenshotCandidates, screenshotDerivative, screenshotVariants } from "./method-consistency-fixtures";

function dependencies(question: string) {
  let requests = 0;
  const deps: PipelineDeps = {
    cache: createMemorySolveCache(), context: { model: "gpt-6-luna", candidateInstructions: "test", version: "consistency-test" },
    diagnosticId: "method-consistency-test", tier: { priorityUnavailable: false },
    client: new OpenAI({ apiKey: "unit-test-key", fetch: async (_url, options) => {
      const body = JSON.parse(String(options?.body));
      assert.equal(body.text.format.name, "solveplot_candidates", "the checked native plan needs no explanation request");
      requests++;
      return new Response(JSON.stringify(providerBody(screenshotCandidates(question))), { headers: { "content-type": "application/json" } });
    } }),
  };
  return { deps, requestCount: () => requests };
}

test("presentation wrappers share recognition, retrieval, algebra cost and a problem key", () => {
  const index = buildRetrievalIndex(readFileSync("src/content/desmos-tricks.md", "utf8"));
  const baseKey = problemKey(screenshotVariants[0], null);
  const baseHints = retrieveStrategies(index, screenshotVariants[0]);
  for (const question of screenshotVariants) {
    assert.equal(problemKey(question, null), baseKey);
    assert.deepEqual(affineInvariantPlan(question)?.candidate.rows.map(row => row.latex), expectedInvariantRows);
    assert.equal(constrainedRewriteBurden(question, screenshotDerivative.rows!), 4);
    const hints = retrieveStrategies(index, question);
    assert.deepEqual(hints.strategyIds, baseHints.strategyIds);
    assert.deepEqual(hints.structures, baseHints.structures);
    const raw = candidatesResponseSchema.parse(screenshotCandidates(question));
    for (const candidates of [raw.candidates, [...raw.candidates].reverse()]) {
      const selected = selectMethods(repairDesmosNativePlans({ ...raw, candidates }));
      assert.equal(selected.winnerId, "parameter-regression");
      const derivative = selected.methods.find(method => method.techniqueId === "derivative-slope")!;
      assert.equal(derivative.rejected, null, "a valid but harder method may stay as an alternative");
      assert.equal(derivative.cost.derivationSteps, 4, "even a zero reported cost cannot hide repeated substitution");
    }
  }
});

test("normalization preserves grouping, restrictions, currency, and malformed delimiters", () => {
  for (const text of [String.raw`\((x+1)^2\)`, "$x_{1}$", "$$x+y$$"]) {
    assert.equal(unwrapMathDelimiters(unwrapMathDelimiters(text)), unwrapMathDelimiters(text));
  }
  assert.equal(unwrapMathDelimiters(String.raw`\((x+1)^2\)`), "(x+1)^2");
  for (const text of ["Costs $5 and $10", String.raw`Costs \$5`, String.raw`\(x+y\]`, String.raw`\(x+\(y\)\)`, "$x+y", String.raw`x+y\)`]) {
    assert.equal(unwrapMathDelimiters(text), text);
  }
  for (const wrap of mathWrappers) {
    for (const [target, condition] of [["x+y", "2x+y=20"], [invariantTarget, "2x+y=20 and x>0"], [invariantTarget, "2x+y=20 or x=0"], ["x/x", "x+y=3"], ["(x+y)^2", "x+y=3 and x+y=4"]]) {
      const question = `What is the value of ${wrap(target)} when ${wrap(condition)}?`;
      assert.equal(affineInvariantPlan(question), null, question);
      assert.notEqual(problemKey(question, null), problemKey(screenshotVariants[0], null));
    }
    const changed = `What is the value of ${wrap("12u^2+12uv+3v^2+10u+5v")} when ${wrap("2u+v=7")}?`;
    assert.equal(affineInvariantPlan(changed)?.candidate.answer, "182");
  }
});

test("a fresh solve streams and returns the direct fit even when the model only proposes the screenshot methods", async () => {
  for (const question of screenshotVariants) {
    const { deps, requestCount } = dependencies(question);
    const announced: string[][] = [];
    const result = await solveProblem(deps, { kind: "text", problem: question }, ready => { announced.push(ready.resolved.winner.rows.map(row => row.latex)); });
    assert.equal(result.kind, "solved");
    if (result.kind !== "solved") continue;
    assert.deepEqual(announced, [expectedInvariantRows]);
    assert.deepEqual(result.solution.expressions.map(row => row.latex), expectedInvariantRows);
    assert.equal(result.solution.handMath, null);
    assert.equal(result.solution.answer, "980");
    assert.deepEqual(result.calls, { candidates: 1, explanation: 0 });
    const cached = await solveProblem(deps, { kind: "text", problem: question });
    assert.equal(cached.kind, "solved");
    if (cached.kind === "solved") assert.deepEqual(cached.solution.expressions.map(row => row.latex), expectedInvariantRows);
    assert.equal(requestCount(), 1, "reopening an identical solve makes no new model request");
  }
});

test("cached and saved derivative results recover the fit without inheriting old verdicts or calling the model", async () => {
  for (const question of screenshotVariants) {
    const selected = selectMethods(candidatesResponseSchema.parse(screenshotCandidates(question)));
    for (const retryOf of [null, "previous-entry"]) {
      const { deps, requestCount } = dependencies(question);
      const entry: CacheEntry = { version: 1, cacheKey: "old-screenshot", promptConfigVersion: "old", question, choices: null, structure: null, methods: selected.methods,
        winnerId: selected.winnerId, modelPreference: "derivative-slope", retryOf, createdAt: "" };
      const resolved = await resolveEntry(deps.cache, entry);
      assert.equal(resolved.status, "ready");
      if (resolved.status !== "ready") continue;
      assert.deepEqual(resolved.winner.rows.map(row => row.latex), expectedInvariantRows);
      const explained = await explainMethod(deps, resolved.entry, resolved.winner);
      const oldSolution = { ...explained.solution, trick: "Derivative slope finder", expressions: screenshotDerivative.rows!.map(row => ({ ...row, purpose: "Old substitution" })) };
      const saved = repairSavedNativeSolution(oldSolution);
      assert.deepEqual(saved.expressions.map(row => row.latex), expectedInvariantRows);
      assert.equal(saved.handMath, null);
      assert.equal(requestCount(), 0);
      // A real rejection of the NEW fit must still be respected; preference
      // for fewer algebra steps cannot bypass browser validation.
      await deps.cache.putPreflight(entry.cacheKey, resolved.winner.id, { status: "error", errors: [{ row: 1, message: "Injected engine failure" }] });
      const fallback = await resolveEntry(deps.cache, resolved.entry);
      assert.equal(fallback.status, "ready");
      if (fallback.status === "ready") assert.notEqual(fallback.winner.id, resolved.winner.id);
    }
  }
});

test("the bounded calculator retry applies the same native repair before persisting its winner", async () => {
  const question = screenshotVariants[3];
  const { deps, requestCount } = dependencies(question);
  const selected = selectMethods(candidatesResponseSchema.parse(screenshotCandidates(question)));
  const entry: CacheEntry = { version: 1, cacheKey: "retry-screenshot", promptConfigVersion: "old", question, choices: null, structure: null, methods: selected.methods,
    winnerId: selected.winnerId, modelPreference: null, retryOf: null, createdAt: "" };
  const retried = await retryAfterDesmosErrors(deps, entry, {});
  assert.equal(retried.retryOf, entry.cacheKey);
  assert.deepEqual(retried.methods.find(method => method.id === retried.winnerId)?.rows.map(row => row.latex), expectedInvariantRows);
  assert.equal(requestCount(), 1);
});
