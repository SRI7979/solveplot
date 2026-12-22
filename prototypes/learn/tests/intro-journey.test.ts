import assert from "node:assert/strict";
import { test } from "node:test";
import { INTRO_JOURNEY } from "../src/content/lessons/intro-journey";
import { gradeLessonCheck } from "../src/lib/lesson-check";
import type { LessonSlide } from "../src/lib/lesson-journey-types";

function slide(id: string): LessonSlide {
  const result = INTRO_JOURNEY.slides.find((item) => item.id === id);
  assert.ok(result, `Missing teaching step: ${id}`);
  return result;
}

const independentTasks = [
  {
    id: "evaluate-a-new-input",
    definition: "f(x)=3x+2",
    evaluation: "f(7)",
    expected: 3 * 7 + 2,
    fraction: "46/2",
    input: 7,
    incompleteOutput: 3 * 7,
  },
  {
    id: "use-a-new-function",
    definition: "g(x)=4x-3",
    evaluation: "g(6)",
    expected: 4 * 6 - 3,
    fraction: "42/2",
    input: 6,
    incompleteOutput: 4 * 6,
  },
];

test("independent exercises accept outputs calculated from their given rules", () => {
  for (const task of independentTasks) {
    const check = slide(task.id).check;
    assert.ok(check?.kind === "number");
    assert.equal(check.answer, task.expected, `${task.id}: authored answer agrees with its function`);
    for (const response of [String(task.expected), `${task.expected}.0`, task.fraction]) {
      assert.equal(gradeLessonCheck(check, response)?.correct, true, `${task.id}: ${response}`);
    }
  }
});

test("numeric feedback distinguishes an input from its output and a partially applied rule", () => {
  for (const task of independentTasks) {
    const check = slide(task.id).check;
    assert.ok(check?.kind === "number");
    const inputResponse = gradeLessonCheck(check, String(task.input));
    assert.equal(inputResponse?.correct, false);
    assert.match(inputResponse.feedback, /input/i, `${task.id}: explain the input/output mix-up`);
    const partialResponse = gradeLessonCheck(check, String(task.incompleteOutput));
    assert.equal(partialResponse?.correct, false);
    assert.match(partialResponse.feedback, /leaves out/i, `${task.id}: identify the missing part of the rule`);
    assert.notEqual(inputResponse.feedback, partialResponse.feedback, "different errors need different feedback");
  }
});

test("fresh calculator exercises start with givens and require the student to add the evaluation", () => {
  for (const task of independentTasks) {
    const exercise = slide(task.id);
    assert.deepEqual(
      exercise.calculator.expressions.map((entry) => entry.latex),
      [task.definition],
      `${task.id}: no solved evaluation or answer row is loaded`,
    );
    assert.ok(
      !(exercise.entries ?? []).some((entry) => entry.latex.includes(task.evaluation)),
      `${task.id}: do not give away the independent task as a copyable evaluation`,
    );
  }
});

test("function-notation checks reward supplying an input rather than setting an output", () => {
  const check = slide("choose-an-evaluation").check;
  assert.ok(check?.kind === "choice");
  const evaluation = check.choices.find((choice) => choice.text === "$f(6)$");
  const equation = check.choices.find((choice) => choice.text === "$f(x)=6$");
  assert.ok(evaluation && equation);
  assert.equal(gradeLessonCheck(check, evaluation.id)?.correct, true);
  const response = gradeLessonCheck(check, equation.id);
  assert.equal(response?.correct, false);
  assert.match(response.feedback, /output/i);
  assert.match(response.feedback, /parentheses/i);
});

test("coordinate checks keep the input first and explain a reversed pair", () => {
  const check = slide("connect-a-point").check;
  assert.ok(check?.kind === "choice");
  const ordered = check.choices.find((choice) => choice.text === "$(4,14)$");
  const reversed = check.choices.find((choice) => choice.text === "$(14,4)$");
  assert.ok(ordered && reversed);
  assert.equal(gradeLessonCheck(check, ordered.id)?.correct, true);
  const response = gradeLessonCheck(check, reversed.id);
  assert.equal(response?.correct, false);
  assert.match(response.feedback, /reversed/i);
  assert.match(response.feedback, /input, output/i);
});
