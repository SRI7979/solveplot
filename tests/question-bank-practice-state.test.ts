import assert from "node:assert/strict";
import test from "node:test";
import { bankPracticeStatus, readEliminatedChoices } from "../src/lib/question-bank-practice-state";

test("practice navigation distinguishes unanswered, draft answers, and checks from this attempt", () => {
  assert.equal(bankPracticeStatus(), "new");
  assert.equal(bankPracticeStatus({ answer: "   ", lastCheck: null }), "new");
  assert.equal(bankPracticeStatus({ answer: "7", lastCheck: null }), "answered");
  const correct = { at: "2026-11-08T12:00:00.000Z", answer: "7", correct: true };
  assert.equal(bankPracticeStatus({ answer: "7", lastCheck: correct }), "correct");
  assert.equal(bankPracticeStatus({ answer: "8", lastCheck: { ...correct, answer: "8", correct: false } }), "incorrect");
  assert.equal(bankPracticeStatus({ answer: "8", lastCheck: correct }), "answered");
  assert.equal(bankPracticeStatus({ answer: "", lastCheck: correct }), "new");
  // Re-entering the same text after editing is a new draft, not a fresh check.
  assert.equal(bankPracticeStatus({ answer: "7", lastCheck: correct }, true), "answered");
  assert.equal(bankPracticeStatus({ answer: "7", lastCheck: { ...correct, correct: false } }, true), "answered");
});

test("stored answer eliminations retain valid choices without duplicates or stale values", () => {
  const choices = ["7", "8", "9", "10"];
  assert.deepEqual(readEliminatedChoices('["7","9","7","old",null,42]', choices), ["7", "9"]);
  for (const raw of [null, "not JSON", "null", "{}", '"7"', "x".repeat(5001)]) {
    assert.deepEqual(readEliminatedChoices(raw, choices), []);
  }
  assert.deepEqual(readEliminatedChoices('["7"]'), []);
});
