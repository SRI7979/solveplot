import assert from "node:assert/strict";
import { test } from "node:test";

import { scoreExplanation, unexplainedJargon } from "../src/lib/explanation-rubric";
import type { Solution } from "../src/lib/solver-schema";

const question = "The system 3x + ky = 12 and 6x + 10y = 24 has infinitely many solutions. What is the value of k?";

function solution(overrides: Partial<Solution>): Solution {
  return {
    status: "solved",
    question,
    choices: null,
    structure: null,
    trick: "Slider until it fits",
    answer: "5",
    method: "desmos",
    why: "",
    handMath: null,
    steps: [],
    readAnswer: null,
    expressions: [],
    result: null,
    answerState: null,
    parameters: [],
    conditionType: null,
    distinguishes: null,
    graphBounds: null,
    clarification: null,
    ...overrides,
  };
}

const rows = [
  { latex: "k=1", purpose: "", slider: { min: 0, max: 10, step: 1 } },
  { latex: "3x+ky=12", purpose: "" },
  { latex: "6x+10y=24", purpose: "" },
];

test("a compressed, jargon-heavy explanation scores low and names what is missing", () => {
  const terse = scoreExplanation(
    solution({
      why: "The coefficients are proportional.",
      expressions: rows.map((row) => ({ ...row, purpose: "Graph the equation." })),
      readAnswer: "Read k.",
    }),
  );
  assert.ok(terse.score < 0.5, `score ${terse.score}`);
  assert.deepEqual(terse.unexplainedJargon, ["proportional", "coefficients"]);
  assert.deepEqual(terse.checks.filter((check) => !check.passed).map((check) => check.id), ["idea", "row-depth", "row-grounding", "row-operation-purpose", "row-next-action", "read-result", "math-disclosure", "jargon"]);
});

test("the explanation structure the product asks for scores full marks", () => {
  const full = scoreExplanation(
    solution({
      why:
        "Infinitely many solutions means both equations describe the exact same line. So every part of the second equation must be the first one multiplied by the same number. Desmos lets you see that directly: when the two lines lie on top of each other, you have the right k.",
      handMath: "Concepts: infinitely many solutions means the lines overlap everywhere. Manual algebra: None. Manual calculations: None. Desmos: draws both lines while you adjust k and compare them.",
      expressions: [
        { ...rows[0], purpose: "This makes a slider for k, the unknown from the question, so you can try values without retyping the equation. The starting value 1 is only a trial value, not the answer. Next enter the two equations so you can watch what changing k does." },
        { ...rows[1], purpose: "Desmos draws the first equation exactly as the question gives it, using the current slider value for k. This is the line that will move so you can compare it with the other equation. Next enter line 3 to add that other equation." },
        { ...rows[2], purpose: "Desmos draws the second equation from the question, which contains no k, so it stays fixed. Drag the slider on line 1 and compare the moving line with this one until they overlap everywhere." },
      ],
      readAnswer: "Drag the slider on line 1 until the line from line 2 sits exactly on top of line 3. Read k = 5 from the slider at that setting. The lines then share every point, so 5 is the value giving infinitely many solutions.",
    }),
  );
  assert.equal(full.score, 1, JSON.stringify(full.checks.filter((check) => !check.passed)));
});

test("jargon counts as explained once a sentence glosses it, and later uses are fine", () => {
  assert.deepEqual(unexplainedJargon(["A regression means Desmos adjusts the unknowns until both sides agree.", "The regression row shows a."]), []);
  assert.deepEqual(unexplainedJargon(["The discriminant is zero."]), ["discriminant"]);
  assert.deepEqual(unexplainedJargon(["Use a regression.", "A regression means Desmos adjusts the unknowns until both sides agree."]), ["regression"], "a later definition does not explain the first encounter");
});

test("row depth and Read Result assess useful paragraph shape rather than word count alone", () => {
  const result = scoreExplanation(solution({
    why: "The original equation can be graphed directly to find its positive solution.",
    expressions: [{ latex: "x^2=9", purpose: "Graph the original equation in Desmos so you can see the positive value that solves the question and then click that point to read the answer." }],
    readAnswer: "Click the positive point on line 1 and read its x-coordinate, which is 3 and answers the original question.",
  }));
  assert.equal(result.checks.find((check) => check.id === "row-depth")?.passed, false);
  assert.equal(result.checks.find((check) => check.id === "read-result")?.passed, false);

  const decimals = scoreExplanation(solution({
    expressions: [{ latex: "x=5.20526", purpose: "The point label from line 1 supplies the x-value 5.20526. Desmos stores this value so the next row can use it in the requested calculation." }],
    readAnswer: "Read the value 5.20526 beside line 2. That is the requested x-coordinate, so use it as the answer without rounding it early.",
  }));
  assert.equal(decimals.checks.find((check) => check.id === "row-depth")?.passed, true);
  assert.equal(decimals.checks.find((check) => check.id === "read-result")?.passed, true);
});

test("each row needs a source cue and a next action; repeated numbers do not establish provenance", () => {
  const result = scoreExplanation(solution({
    expressions: [
      { ...rows[0], purpose: "The question calls its unknown k. This makes a slider so you can try values; next enter the equations." },
      { ...rows[1], purpose: "The given first equation uses the slider value for k. Desmos draws it so you can compare it with line 3 next." },
      { ...rows[2], purpose: "Desmos draws 6x + 10y = 24. This keeps a fixed line so the two lines can be compared." },
    ],
  }));
  const grounding = result.checks.find((check) => check.id === "row-grounding");
  assert.equal(grounding?.passed, false);
  assert.match(grounding!.detail, /2\/3/);
  assert.equal(result.checks.find((check) => check.id === "row-next-action")?.passed, false);
});

test("Math required distinguishes manual work from concepts and calculator work", () => {
  const base = solution({ expressions: rows });
  const score = (handMath: string | null) => scoreExplanation({ ...base, handMath }).checks.find((check) => check.id === "math-disclosure")?.passed;
  assert.equal(score(null), false);
  assert.equal(score("No math required; Desmos does everything."), false);
  assert.equal(score("Concepts: overlapping lines have all their points in common. Manual algebra: None. Manual calculations: None. Desmos: draws the lines while you adjust k and compare them."), true);
});

test("a slider explanation may not claim Desmos found the slider's value", () => {
  const dishonest = scoreExplanation(
    solution({
      why: "Desmos found the parameter value that makes the lines overlap, because both equations are the same line when k is right.",
      expressions: rows.map((row) => ({ ...row, purpose: "This row puts one piece of the question into Desmos so the lines can be compared on the graph." })),
      readAnswer: "Read the slider on line 1: the lines overlap at k = 5.",
    }),
  );
  assert.equal(dishonest.checks.find((check) => check.id === "honest-slider")?.passed, false);
});
