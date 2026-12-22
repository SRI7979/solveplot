import assert from "node:assert/strict";
import test from "node:test";
import { BANK_QUESTIONS } from "../src/content/question-bank";
import { bankSolverSolution } from "../src/lib/question-bank-solution";
import type { QuestionBankQuestion } from "../src/lib/question-bank-types";
import { solutionSchema } from "../src/lib/solver-schema";

function question(id: string) {
  const found = BANK_QUESTIONS.find(item => item.id === id);
  assert.ok(found);
  return structuredClone(found);
}

test("every bank question preserves authored content in a schema-valid solver solution", () => {
  for (const item of BANK_QUESTIONS) {
    const before = structuredClone(item);
    const solution = bankSolverSolution(item);
    assert.equal(solutionSchema.safeParse(solution).success, true, item.id);
    assert.equal(solution.question, item.prompt);
    assert.equal(solution.answer, item.answer);
    assert.equal(solution.why, item.solution.idea);
    assert.equal(solution.handMath, item.solution.mathRequired);
    assert.equal(solution.readAnswer, item.solution.readResult);
    assert.deepEqual(solution.expressions, item.solution.rows.map(row => ({ latex: row.latex, purpose: row.explanation })));
    assert.deepEqual(solution.graphBounds, item.solution.graphBounds ?? null);
    assert.deepEqual(item, before, "the adapter must not mutate the authored question");
  }
});

test("choice labels preserve order and a matching fraction readout maps to its choice", () => {
  const item = question("qb-018");
  const solution = bankSolverSolution(item);
  assert.deepEqual(solution.choices, [
    { label: "A", text: "3/5" }, { label: "B", text: "4/5" },
    { label: "C", text: "3/4" }, { label: "D", text: "5/3" },
  ]);
  assert.deepEqual(solution.result, {
    type: "numeric", row: 1, relatedRows: [], value: 0.6,
    listIndex: null, answerFrom: "value", choiceLabel: "A",
    detail: "Read the value beside calculator line 1.",
  });
  assert.equal(solution.answer, "3/5");
});

test("graph answers, list audits, and answers with units do not fabricate scalar readouts", () => {
  for (const id of ["qb-001", "qb-004", "qb-005", "qb-007", "qb-008"]) {
    assert.equal(bankSolverSolution(question(id)).result, null, id);
  }
});

test("conceptual solutions remain written walkthroughs without calculator claims", () => {
  const item = question("qb-014");
  const solution = bankSolverSolution(item);
  assert.equal(solution.method, "mental_math");
  assert.deepEqual(solution.steps, [item.solution.readResult]);
  assert.deepEqual(solution.expressions, []);
  assert.equal(solution.result, null);
  assert.equal(solution.readAnswer, item.solution.readResult);
});

test("only finite matching scalar audits on an existing row become numeric results", () => {
  const base = question("qb-006");
  assert.equal(bankSolverSolution(base).result?.value, -12);
  const invalidAudits: NonNullable<QuestionBankQuestion["solution"]["audit"]>[] = [
    { row: 3, value: -11 }, { row: 0, value: -12 },
    { row: 4, value: -12 }, { row: 1.5, value: -12 },
    { row: 3, value: Number.NaN }, { row: 3, value: Number.POSITIVE_INFINITY },
    { row: 3, value: [-12] },
  ];
  for (const audit of invalidAudits) {
    assert.equal(bankSolverSolution({ ...base, solution: { ...base.solution, audit } }).result, null);
  }
  base.solution.rows[2].latex = " ";
  assert.equal(bankSolverSolution(base).result, null);
});

test("numeric tolerance is respected without allowing invalid tolerance to approve a mismatch", () => {
  const item = question("qb-006");
  item.solution.audit = { row: 3, value: -12.00001 };
  item.numericTolerance = 0.0001;
  assert.equal(bankSolverSolution(item).result?.value, -12.00001);
  for (const tolerance of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    item.numericTolerance = tolerance;
    assert.equal(bankSolverSolution(item).result, null);
  }
});
