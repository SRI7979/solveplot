import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import OpenAI from "openai";
import { matchesProposedResidualList, proposedGraphReadCount, proposedSolutionsPlan, proveProposedSolutions } from "../src/lib/proposed-solutions-plan";
import { repairCachedDesmosNativePlans, repairDesmosNativePlans, repairSavedNativeSolution } from "../src/lib/desmos-native-plans";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { createMemorySolveCache, type CacheEntry } from "../src/lib/solve-cache";
import { explainMethod } from "../src/lib/solve-pipeline";
import { validateExplanationQuality } from "../src/lib/method-presentation";
import { buildRetrievalIndex, retrieveStrategies } from "../src/lib/strategy-retrieval";
import { candidatesResponse, graphCandidate } from "./method-fixtures";
import { proposedQuestion as question, proposedChoices as choices, proposedVariants, separateGraphs } from "./proposed-solutions-fixtures";

const response = (q = question, c = choices) => candidatesResponseSchema.parse(candidatesResponse([separateGraphs()], { question: q, choices: c }));
test("source proof establishes the full residual pattern, not just the convenient sample", () => {
  const proof = proveProposedSolutions(question, choices)!;
  assert.deepEqual(proof.residuals, ["0", "4a-28", "0"]);
  assert.deepEqual(proof.sampleValues, [0, 36, 0]);
  assert.equal(proof.choice.label, "B");
  for (const variant of proposedVariants) assert.deepEqual(proveProposedSolutions(variant.question, choices)?.sampleValues, variant.values, variant.id);
});

test("boundary roots and unsupported conditions never become universal sample claims", () => {
  assert.ok(proveProposedSolutions(question.replace("a>15", "a>7"), choices));
  assert.ok(proveProposedSolutions(question.replace("a>15", "a<7"), choices));
  for (const q of [
    question.replace("a>15", "a>=7"), question.replace("a>15", "a<=7"), question.replace("a>15", "a>6"),
    question.replace("a>15", "a>15 and a is an integer"), question + " Also x>0.",
    question.replace("Which are", "Which are not"), question.replace("III. -7", "III. -7+a"),
    question.replace("(x+a)(4x+28)", "(x+a)(4x+28)/(x+7)"),
    question.replace("III. -7", "III. -7+z"), question.replace("a>15", "a>99999"),
  ]) assert.equal(proveProposedSolutions(q, choices), null, q);
});

test("labels and statement order are independently mapped; duplicate or missing combinations decline", () => {
  const reordered = choices.map((choice, i) => ({ ...choice, label: String.fromCharCode(68 - i) })).reverse();
  assert.equal(proposedSolutionsPlan(question, reordered)?.candidate.result.choiceLabel, "C");
  const reorderedStatements = question.replace("I. 1-a II. -a", "I. -a II. 1-a");
  assert.equal(proposedSolutionsPlan(reorderedStatements, choices)?.candidate.result.choiceLabel, "C");
  assert.equal(proposedSolutionsPlan(question, [...choices, { label: "E", text: "III and I only" }]), null);
  assert.equal(proposedSolutionsPlan(question, choices.filter(choice => choice.label !== "B")), null);
  const plan = proposedSolutionsPlan(question, choices)!;
  assert.equal(plan.candidate.result.answerFrom, "reasoning");
  assert.equal(plan.candidate.result.listIndex, null);
  assert.equal(plan.candidate.result.value, null);
});

test("supported transcription punctuation and delimiters preserve the complete question", () => {
  const wrapped = question.replace("(x+a)(4x+28)=4x+28", "$ (x+a)(4x+28)=4x+28 $").replace("1-a", "1−a");
  assert.ok(proveProposedSolutions(wrapped, choices));
  assert.ok(proveProposedSolutions(question + " Answer choices: " + choices.map(c => `${c.label}) ${c.text}`).join(", "), choices));
  assert.equal(proveProposedSolutions(question + " Answer choices: extra restrictions", choices), null);
});

test("list beats repeated graphs by ordinary workflow cost while the graphs remain available", () => {
  const selected = selectMethods(repairDesmosNativePlans(response()));
  assert.equal(selected.winnerId, "answer-choice-list");
  assert.ok(selected.methods.some(method => method.techniqueId === "graph-each-choice" && !method.rejected));
  const winner = selected.methods.find(method => method.id === selected.winnerId)!;
  assert.equal(winner.mathScore, 0);
  assert.equal(winner.rows.length, 3);
  assert.equal(winner.answer, "B) I and III only");
  assert.doesNotThrow(() => validateExplanationQuality(winner, proposedSolutionsPlan(question, choices)!.explanation));
  // Unrelated root problems retain their direct graphs. No global list rung.
  assert.equal(selectMethods(candidatesResponseSchema.parse(candidatesResponse([graphCandidate()]))).winnerId, "intercept-read");
});

test("only the proved sample definition is exempt from derived-number rejection", () => {
  const plan = proposedSolutionsPlan(question, choices)!;
  const wrong = { ...plan.candidate, rows: plan.candidate.rows.map((row, i) => i === 0 ? { ...row, latex: "a=900" } : row) };
  assert.throws(() => selectMethods(candidatesResponseSchema.parse(candidatesResponse([wrong], { question, choices }))), /hidden-derivation/);
  const label = { ...plan.candidate, result: { ...plan.candidate.result, choiceLabel: "A" } };
  assert.throws(() => selectMethods(candidatesResponseSchema.parse(candidatesResponse([label], { question, choices }))), /exact original-equation/);
});

test("a proved model list keeps its rows when its scalar metadata should be a statement combination", () => {
  for (const q of [question, ...proposedVariants.map(v => v.question)]) {
    const candidate = structuredClone(proposedSolutionsPlan(q, choices)!.candidate);
    candidate.result = { ...candidate.result, type: "list_entry", value: 0, listIndex: 1 };
    const selected = selectMethods(candidatesResponseSchema.parse(candidatesResponse([candidate], { question: q, choices })));
    const method = selected.methods[0];
    assert.equal(method.result.type, "visual_choice");
    assert.equal(method.result.value, null);
    assert.equal(method.result.listIndex, null);
    assert.deepEqual(method.rows.map(r => r.latex), candidate.rows.map(r => r.latex));
    assert.ok(method.repairs.some(r => r.includes("calculator rows are unchanged")));
  }
  const proof = proveProposedSolutions(question, choices)!;
  const original = proposedSolutionsPlan(question, choices)!.candidate;
  for (const [index, latex] of [[0, "a=7"], [1, "L=[-a,1-a,-7]"], [1, "L=[1-a,-a]"], [2, "L-L"], [2, "(L+a)(4L+28)"]] as const) {
    const changed = structuredClone(original.rows); changed[index].latex = latex;
    assert.equal(matchesProposedResidualList(proof, changed), false, latex);
  }
  const unrelated = structuredClone(original);
  unrelated.rows[2].latex = "L-L";
  unrelated.result = { ...unrelated.result, type: "list_entry", value: 0, listIndex: 1 };
  assert.throws(() => selectMethods(candidatesResponseSchema.parse(candidatesResponse([unrelated], { question, choices }))), /list_entry/);
});

test("simultaneous list outranks equal-row graphs requiring two matching coordinate reads", () => {
  const list = proposedSolutionsPlan(question, choices)!.candidate;
  const graph = { ...structuredClone(list), techniqueId: "graph-both-sides" as const,
    rows: ["a=16", "y=(x+a)(4x+28)", "y=4x+28"].map(latex => ({ latex, slider: null, copiesRow: null })),
    result: { ...list.result, type: "intersection" as const, row: 2, relatedRows: [3] } };
  const proof = proveProposedSolutions(question, choices)!;
  assert.equal(proposedGraphReadCount(proof, graph.rows), 2);
  assert.equal(proposedGraphReadCount(proof, list.rows), 0);
  assert.equal(proposedGraphReadCount(proof, graph.rows.map((r, i) => i === 2 ? { ...r, latex: "y=4x+29" } : r)), 0);
  for (const candidates of [[graph, list], [list, graph]]) {
    const selected = selectMethods(candidatesResponseSchema.parse(candidatesResponse(candidates, { question, choices })));
    assert.equal(selected.winnerId, "answer-choice-list");
    assert.equal(selected.methods.find(m => m.techniqueId === "graph-both-sides")?.rejected, null);
  }
});

test("cache, retried entries, saved methods and authored explanations repair without a model request", async () => {
  const original = selectMethods(response());
  const entry: CacheEntry = { version: 1, cacheKey: "proposals", promptConfigVersion: "old", question, choices, structure: null, methods: original.methods, winnerId: original.winnerId, modelPreference: null, retryOf: "old-retry", createdAt: "" };
  const fixed = repairCachedDesmosNativePlans(entry);
  const method = fixed.methods.find(method => method.id === fixed.winnerId)!;
  assert.equal(method.techniqueId, "answer-choice-list");
  assert.match(method.id, /-native-/);
  const cache = createMemorySolveCache();
  await cache.putEntry(fixed);
  const explained = await explainMethod({ client: new OpenAI({ apiKey: "test", maxRetries: 0 }), cache,
    context: { model: "test-model", candidateInstructions: "", version: "test" }, tier: { priorityUnavailable: false }, diagnosticId: "proposals-test" }, fixed, method);
  assert.equal(explained.source, "cache");
  assert.equal(explained.solution.answer, "B) I and III only");
  const saved = repairSavedNativeSolution({ ...explained.solution, expressions: separateGraphs().rows.map(row => ({ ...row, purpose: "Compare the two sides" })) });
  assert.equal(saved.expressions.length, 3);
  assert.equal(saved.result?.choiceLabel, "B");
});

test("retrieval points to existing simultaneous tests without asserting a universal proof", () => {
  const index = buildRetrievalIndex(readFileSync(new URL("../src/content/desmos-tricks.md", import.meta.url), "utf8"));
  const hints = retrieveStrategies(index, question, choices);
  assert.ok(hints.structures.includes("proposed-solutions"));
  assert.ok(hints.strategyIds.includes(21));
  assert.match(hints.focusHint, /entire permitted domain/);
  assert.match(hints.focusHint, /Keep a graph/);
  assert.equal(index.strategies.length, 80);
});
