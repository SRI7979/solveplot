// Network fixtures for the browser review only. Built using production schemas
// and scoring; no fixture is routed to a production API or persisted.
import { writeFileSync } from "node:fs";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { INTERSECTION_EXAMPLE as solution } from "../src/lib/product-example";
const graph = {
  techniqueId: "graph-both-sides", rung: 1, rows: solution.expressions.map(({ latex }) => ({ latex, slider: null })), answer: "7",
  result: solution.result, graphBounds: solution.graphBounds,
  cost: { derivationSteps: 0, oneOffFacts: 0, newPrimitives: 0, setupConstructions: 0, manualIterations: 0 },
};
const paper = {
  ...graph, techniqueId: "factoring", rows: [], rung: 2, graphBounds: null,
  result: { ...solution.result, type: "written", row: null, relatedRows: [], value: null, answerFrom: "reasoning", detail: "Factor the difference and take its positive root" },
  cost: { ...graph.cost, derivationSteps: 2 },
};
const selection = selectMethods(candidatesResponseSchema.parse({ status: "solved", question: solution.question, structure: solution.structure, choices: null, clarification: null, candidates: [graph, paper], preferredTechniqueId: null }));
const methods = selection.methods.filter(method => !method.rejected).map(method => ({ ...method, verified: true }));
const algebra = { ...solution, trick: "Factoring", method: "algebra", expressions: [], graphBounds: null, result: paper.result, why: "Set the two expressions for y equal, then factor their difference.", readAnswer: null, steps: ["Set x² − 4x + 1 = 2x + 8.", "Rearrange to x² − 6x − 7 = 0, then factor: (x − 7)(x + 1) = 0.", "The roots are 7 and −1. The positive one is 7."] };
writeFileSync("/tmp/desmo-redesign-fixture.json", JSON.stringify({
  payload: { cacheKey: "review", selectedMethodId: selection.winnerId, question: solution.question, choices: null, structure: solution.structure, methods },
  solution, algebra,
}));
