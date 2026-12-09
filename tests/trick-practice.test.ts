import assert from "node:assert/strict";
import { test } from "node:test";
import { BANK_QUESTIONS } from "../src/content/question-bank";
import { safeAuthRedirect } from "../src/lib/auth-redirect";
import { TECHNIQUES } from "../src/lib/technique-vocabulary";
import { TRICK_PRACTICE_QUESTIONS, trickPracticeHref } from "../src/lib/trick-practice";

test("every solver technique opens a published bank exercise and survives sign-in", () => {
  for (const technique of TECHNIQUES) {
    const question = BANK_QUESTIONS.find(q => q.id === TRICK_PRACTICE_QUESTIONS[technique.id]);
    assert.ok(question, technique.name);
    const href = trickPracticeHref(technique.id);
    assert.equal(href, `/question-bank?question=${question.id}`);
    assert.equal(safeAuthRedirect(href), href);
  }
  assert.equal(trickPracticeHref("bracket-regression"), "/question-bank?question=qb-020");
  assert.equal(safeAuthRedirect("/question-bank?question=qb-999"), "/solve");
  assert.equal(safeAuthRedirect("/question-bank?question=qb-001&next=//example.test"), "/solve");
});
