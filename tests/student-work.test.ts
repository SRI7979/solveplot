import assert from "node:assert/strict";
import test from "node:test";
import { zodTextFormat } from "openai/helpers/zod";
import { candidateSchema, candidatesResponseSchema, methodSchema, selectMethods } from "../src/lib/strategy-selection";
import { candidatesResponse, graphCandidate } from "./method-fixtures";

const audit = { algebraSteps: ["Move the constant term to the other side"], factsRequired: [] };

test("explicit student prerequisites cannot be priced at zero, and remain attached to the stored method", () => {
  const raw = candidatesResponseSchema.parse(candidatesResponse([graphCandidate({ studentWork: audit })]));
  const selected = selectMethods(raw).methods[0];
  assert.equal(selected.rejected, null);
  assert.equal(selected.cost.derivationSteps, 1);
  assert.deepEqual(methodSchema.parse(JSON.parse(JSON.stringify(selected))).studentWork, audit);
  assert.match(selected.repairs.join(" "), /prerequisite report/);
  const moreCost = selectMethods(candidatesResponseSchema.parse(candidatesResponse([graphCandidate({
    studentWork: { algebraSteps: [], factsRequired: ["Use a non-given identity"] },
    cost: { ...raw.candidates[0].cost, derivationSteps: 5, oneOffFacts: 3 },
  })]))).methods[0];
  assert.equal(moreCost.cost.derivationSteps, 5, "empty algebra report never lowers the reported or established cost");
  assert.equal(moreCost.cost.oneOffFacts, 3);
});

test("an original fit beats a shorter constructed graph when its required hand work is disclosed", () => {
  const graph = graphCandidate({ studentWork: audit });
  const fit = graphCandidate({
    techniqueId: "parameter-regression", rung: 4,
    rows: [{ latex: "a^2\\sim9\\{a>0\\}", slider: null }, { latex: "a", slider: null }],
    result: { ...graph.result, type: "numeric", row: 2, relatedRows: [1], detail: "read a", answerFrom: "value" },
    studentWork: { algebraSteps: [], factsRequired: [] },
  });
  for (const order of [[graph, fit], [fit, graph]]) {
    const result = selectMethods(candidatesResponseSchema.parse(candidatesResponse(order)));
    assert.equal(result.winnerId, "parameter-regression");
    assert.equal(result.methods.filter(method => !method.rejected).length, 2, "the graph remains an alternative");
  }
});

test("prerequisite reports cannot certify validity, duplicate phrases do not inflate cost, and legacy captures still parse", () => {
  const duplicate = { algebraSteps: ["Rearrange the equation", "  REARRANGE   the equation  "], factsRequired: ["A special identity", "A special identity"] };
  const result = selectMethods(candidatesResponseSchema.parse(candidatesResponse([graphCandidate({ studentWork: duplicate })]))).methods[0];
  assert.equal(result.cost.derivationSteps, 1);
  assert.equal(result.cost.oneOffFacts, 1);
  const invalid = graphCandidate({ rows: [{ latex: "x^2\\sim9", slider: null }], studentWork: { algebraSteps: [], factsRequired: [] } });
  const checked = selectMethods(candidatesResponseSchema.parse(candidatesResponse([invalid, graphCandidate({ techniqueId: "graph-raw" })])));
  assert.ok(checked.methods.find(method => method.techniqueId === "intercept-read")?.rejected);
  assert.equal(candidateSchema.parse(graphCandidate()).studentWork, undefined);
  assert.equal(candidateSchema.parse(graphCandidate({ studentWork: null })).studentWork, null);
  const format = zodTextFormat(candidatesResponseSchema, "solveplot_candidates");
  const schema = format.schema as { properties: { candidates: { items: { required: string[] } } } };
  assert.ok(schema.properties.candidates.items.required.includes("studentWork"), "the API schema requests an audit even though old captures can omit it");
});
