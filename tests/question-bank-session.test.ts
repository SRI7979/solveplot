import assert from "node:assert/strict";
import test from "node:test";
import { EMPTY_BANK_PROGRESS, type BankAttempt, type QuestionBankProgress } from "../src/lib/question-bank-progress";
import {
  bankRecordedCheckHistory, bankSessionKey, loadBankSession, normalizeBankSession, saveBankSession,
  type BankSessionStorage,
} from "../src/lib/question-bank-session";

function storage() {
  const entries = new Map<string, string>();
  return {
    entries,
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => { entries.set(key, value); },
    removeItem: (key: string) => { entries.delete(key); },
  };
}
const session = {
  ids: ["qb-003", "qb-001", "qb-002"], index: 1,
  attempts: { "qb-001": "attempt-0001", "qb-003": "attempt-0003" }, stopwatchEnabled: true,
};

test("a saved practice set preserves shuffled order, current question, attempt references, and stopwatch choice", () => {
  const disk = storage();
  assert.equal(saveBankSession("user:person-one", session, undefined, disk), true);
  assert.deepEqual(loadBankSession("user:person-one", undefined, disk), session);
  assert.deepEqual(normalizeBankSession({ ...session, stopwatchEnabled: undefined }), { ...session, stopwatchEnabled: false });
});

test("removed and duplicate catalog IDs are discarded without moving away from the current question", () => {
  assert.deepEqual(normalizeBankSession({ ...session, ids: ["retired", "qb-003", "qb-001", "qb-001", "qb-002"], index: 2 }), session);
  const next = normalizeBankSession(session, ["qb-002", "qb-003"]);
  assert.deepEqual(next, { ids: ["qb-003", "qb-002"], index: 1, attempts: { "qb-003": "attempt-0003" }, stopwatchEnabled: true });
  assert.equal(normalizeBankSession({ ...session, index: 2 }, ["qb-003"])?.index, 0);
  assert.equal(normalizeBankSession(session, []), null);
});

test("normalization excludes question contents, answer data, and invalid attempt references", () => {
  const clean = normalizeBankSession({
    ...session, prompt: "Private prompt", answer: "7", notes: "Private note",
    attempts: { "qb-001": { id: "attempt-0001", answer: "7" }, "qb-002": "attempt-0002", "qb-003": "bad", "qb-004": "attempt-0004" },
  });
  assert.deepEqual(clean, { ...session, attempts: { "qb-002": "attempt-0002" } });
  assert.equal(JSON.stringify(clean).includes("Private"), false);
  assert.equal(JSON.stringify(clean).includes("answer"), false);
  assert.equal(normalizeBankSession({ ids: ["__proto__", "constructor", "prototype"], index: 0 }, ["__proto__", "constructor", "prototype"]), null);
});

test("malformed sessions are safe and invalid positions recover to an existing question", () => {
  for (const value of [null, [], {}, { ids: "qb-001" }, { ids: [] }, { ids: [null, 42, "not-current"] }, { ids: Array(1001).fill("qb-001") }]) {
    assert.equal(normalizeBankSession(value), null);
  }
  for (const index of [undefined, "1", NaN, 0.2, -2]) assert.equal(normalizeBankSession({ ...session, index })?.index, 0);
  assert.equal(normalizeBankSession({ ...session, index: 9000 })?.index, 2);
  const disk = storage();
  for (const raw of ["not JSON", "null", "[]", '{"version":2,"session":{}}', JSON.stringify({ version: 1, session: { ids: [] } }), "x".repeat(128 * 1024 + 1)]) {
    disk.setItem(bankSessionKey("guest"), raw);
    assert.equal(loadBankSession("guest", undefined, disk), null);
  }
});

test("guest and signed-in practice sets are isolated and clearing one account preserves the others", () => {
  const disk = storage();
  saveBankSession("guest", session, undefined, disk);
  saveBankSession("user:person-one", { ...session, index: 2 }, undefined, disk);
  assert.equal(loadBankSession("guest", undefined, disk)?.index, 1);
  assert.equal(loadBankSession("user:person-one", undefined, disk)?.index, 2);
  assert.equal(loadBankSession("user:person-two", undefined, disk), null);
  assert.equal(saveBankSession("user:person-one", null, undefined, disk), true);
  assert.equal(loadBankSession("user:person-one", undefined, disk), null);
  assert.equal(loadBankSession("guest", undefined, disk)?.index, 1);
  for (const invalid of ["", "user:", "other", "user:../guest"]) {
    assert.equal(loadBankSession(invalid, undefined, disk), null);
    assert.equal(saveBankSession(invalid, session, undefined, disk), false);
  }
});

test("SSR, blocked storage, quota errors, and invalid writes never prevent practice", () => {
  assert.equal(loadBankSession("guest"), null);
  assert.equal(saveBankSession("guest", session), false);
  const blocked: BankSessionStorage = {
    getItem: () => { throw new Error("blocked"); },
    setItem: () => { throw new Error("quota"); },
    removeItem: () => { throw new Error("blocked"); },
  };
  assert.equal(loadBankSession("guest", undefined, blocked), null);
  assert.equal(saveBankSession("guest", session, undefined, blocked), false);
  assert.equal(saveBankSession("guest", null, undefined, blocked), false);
  const disk = storage();
  saveBankSession("guest", session, undefined, disk);
  assert.equal(saveBankSession("guest", {}, undefined, disk), false);
  assert.deepEqual(loadBankSession("guest", undefined, disk), session);
});

test("previously incorrect includes a wrong check followed by a correction, while drafts do not count as checked", () => {
  const at = "2026-11-08T12:00:00.000Z";
  const attempt: BankAttempt = { id: "attempt-0001", questionId: "qb-001", startedAt: at, updatedAt: at, answer: "7", elapsedMs: 1000,
    firstCheck: { at, answer: "8", correct: false }, lastCheck: { at, answer: "7", correct: true }, revealedAt: null };
  const progress: QuestionBankProgress = { ...EMPTY_BANK_PROGRESS, attempts: {
    [attempt.id]: attempt,
    "attempt-0002": { ...attempt, id: "attempt-0002", questionId: "qb-002", firstCheck: null, lastCheck: null },
  } };
  assert.deepEqual(bankRecordedCheckHistory(progress, "qb-001"), { answered: true, previouslyIncorrect: true });
  assert.deepEqual(bankRecordedCheckHistory(progress, "qb-002"), { answered: false, previouslyIncorrect: false });
  assert.deepEqual(bankRecordedCheckHistory(progress, "qb-003"), { answered: false, previouslyIncorrect: false });
});
