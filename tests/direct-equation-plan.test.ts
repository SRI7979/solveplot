import assert from "node:assert/strict";
import { test } from "node:test";
import OpenAI from "openai";
import { directEquationPlan } from "../src/lib/direct-equation-plan";
import { repairCachedDesmosNativePlans, repairDesmosNativePlans } from "../src/lib/desmos-native-plans";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { validateExplanationQuality } from "../src/lib/method-presentation";
import { createMemorySolveCache, explanationSchema, type CacheEntry } from "../src/lib/solve-cache";
import { explainMethod, resolveEntry, type PipelineDeps } from "../src/lib/solve-pipeline";
import { candidatesResponse, paperCandidate } from "./method-fixtures";

const question = "5(t+3)-7(t+3)=38. What value of t is the solution to the given equation?";
const select = (text: string, answer: string) => selectMethods(repairDesmosNativePlans(candidatesResponseSchema.parse(candidatesResponse([paperCandidate({ answer })], { question: text }))));

test("direct regression copies the reported equation, wins, and keeps the two-graph alternative", () => {
  const plan = directEquationPlan(question)!;
  const selection = select(question, "-22");
  const winner = selection.methods.find(method => method.id === selection.winnerId)!;
  assert.equal(winner.techniqueId, "parameter-regression");
  assert.deepEqual(winner.rows.map(row => row.latex.replace(/\s/g, "")), ["5(t+3)-7(t+3)\\sim38"]);
  assert.equal(winner.answer, "-22");
  const graph = selection.methods.find(method => method.techniqueId === "graph-both-sides")!;
  assert.equal(graph.rejected, null);
  assert.equal(graph.rows.length, 2);
  assert.equal(graph.result.type, "intersection");
  assert.ok(graph.graphBounds!.left < -22 && graph.graphBounds!.right > -22);
  for (const [method, explanation] of [[winner, plan.explanation], [graph, plan.alternatives[0].explanation]] as const) {
    assert.doesNotThrow(() => explanationSchema.parse(explanation));
    assert.doesNotThrow(() => validateExplanationQuality(method, explanation));
  }
});

test("changed coefficients, both-side unknowns, fractions and reserved graph coordinates", () => {
  for (const [text, answer, fitted] of [
    ["8(t+2)-3(t+2)=35. What is the value of t?", "5", "t"],
    ["4(a-2)=2a+10. What is the value of a?", "9", "a"],
    ["3x=7. What is the value of x?", "7/3", "x_{1}"],
    ["What value of y satisfies 2(y+1)=10?", "4", "y_{1}"],
    [String.raw`\frac{1}{2}(t+3)=\frac{7}{4}. What is the value of t?`, "0.5", "t"],
    ["In the equation 0.5b+1=4, what is the value of b?", "6", "b"],
  ]) {
    const plan = directEquationPlan(text)!;
    assert.ok(plan, text);
    const selection = select(text, answer);
    const winner = selection.methods.find(method => method.id === selection.winnerId)!;
    assert.equal(winner.techniqueId, "parameter-regression", text);
    assert.equal(winner.answer, answer);
    assert.ok(winner.rows[0].latex.includes(fitted));
    assert.equal(winner.rows.length, 1);
    if (answer.includes("/")) {
      assert.match(plan.explanation.readAnswer!, /decimal approximation/);
      assert.match(plan.explanation.readAnswer!, /SolvePlot supplies the exact value/);
      assert.match(plan.alternatives[0].explanation.readAnswer!, /approximately/);
    }
  }
});

test("declines ambiguous, nonlinear, constrained, partial, and different-target questions", () => {
  for (const text of [
    "t^2=9. What is the value of t?",
    "t=t. What is the value of t?",
    "t+1=t+2. What is the value of t?",
    "1/t=2. What is the value of t?",
    "at+3=9. What is the value of t?",
    "sin(t)=0. What is the value of t?",
    "t=2, t=3. What is the value of t?",
    "2t=3, where t is an integer. What is the value of t?",
    "2t=3. What is the value of 2t+1?",
    "2e+1=7. What is the value of e?",
    "2t+3=9 meters. What is the value of t?",
  ]) assert.equal(directEquationPlan(text), null, text);
});

test("old graph-only cached entries gain the regression without losing graphing", () => {
  const plan = directEquationPlan(question)!;
  const old = selectMethods(candidatesResponseSchema.parse(candidatesResponse([plan.alternatives[0].candidate], { question })));
  const entry: CacheEntry = { version: 1, cacheKey: "direct-equation-test", promptConfigVersion: "old", question, choices: null, structure: null, methods: old.methods, winnerId: old.winnerId, modelPreference: null, retryOf: null, createdAt: "" };
  const repaired = repairCachedDesmosNativePlans(entry);
  assert.equal(repaired.methods.find(method => method.id === repaired.winnerId)!.techniqueId, "parameter-regression");
  assert.ok(repaired.methods.some(method => method.techniqueId === "graph-both-sides" && !method.rejected));
  assert.deepEqual(repairCachedDesmosNativePlans(repaired), repaired);
});

test("cached solve resolution and both explanations need no AI requests and preserve choice mapping", async () => {
  const plan = directEquationPlan(question)!;
  const choices = [{ label: "A", text: "22" }, { label: "B", text: "-22" }];
  const old = selectMethods(candidatesResponseSchema.parse(candidatesResponse([{ ...plan.alternatives[0].candidate, result: { ...plan.alternatives[0].candidate.result, choiceLabel: "B" } }], { question, choices })));
  const entry: CacheEntry = { version: 1, cacheKey: "cached-direct-equation", promptConfigVersion: "old", question, choices, structure: null, methods: old.methods, winnerId: old.winnerId, modelPreference: null, retryOf: null, createdAt: "" };
  const cache = createMemorySolveCache();
  const deps: PipelineDeps = { cache, context: { model: "test-model", candidateInstructions: "", version: "test" }, diagnosticId: "direct-equation-test", tier: { priorityUnavailable: false }, client: new OpenAI({ apiKey: "unit-test-key", maxRetries: 0, fetch: async () => { throw new Error("No AI calls allowed"); } }) };
  const resolved = await resolveEntry(cache, entry);
  assert.equal(resolved.status, "ready");
  if (resolved.status !== "ready") return;
  assert.equal(resolved.winner.techniqueId, "parameter-regression");
  for (const method of resolved.entry.methods.filter(method => !method.rejected)) {
    const calls = { candidates: 0, explanation: 0 };
    const explained = await explainMethod(deps, resolved.entry, method, calls);
    assert.equal(explained.source, "cache");
    assert.equal(explained.solution.answer, "B) -22");
    assert.equal(method.result.choiceLabel, "B");
    assert.deepEqual(calls, { candidates: 0, explanation: 0 });
  }
});
