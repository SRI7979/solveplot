import { test } from "node:test";
import assert from "node:assert/strict";
import { BANK_QUESTIONS, BANK_PREVIEW_ID } from "../src/content/question-bank";
import { BANK_BATCH_5, challengeMath, rushMath } from "../src/content/question-bank-batch-5";
import { bankEnglish, challengeEnglish, rushEnglish } from "../src/content/english-extra";
import { englishQuestions } from "../src/content/english";
import { studyPool } from "../src/lib/study-pools";
import { readingItem, mathItem, summarize, type Item } from "../src/lib/study-tools";
import { safeAuthRedirect } from "../src/lib/auth-redirect";
import { routeFeature } from "../src/lib/billing/preview-gates";

const additions = {
  bank: [...BANK_BATCH_5.map(mathItem), ...bankEnglish.map(readingItem)],
  rush: [...rushMath.map(mathItem), ...rushEnglish.map(readingItem)],
  challenge: [...challengeMath.map(mathItem), ...challengeEnglish.map(readingItem)],
};

function key(q: Item) {
  return [q.passage, q.prompt, JSON.stringify(q.table)].join(" ").replace(/\s+/g, " ").trim().toLowerCase();
}

test("six sets of 100 fresh questions stay in their intended activities", () => {
  const pools = {
    bank: [...BANK_QUESTIONS.map(mathItem), ...englishQuestions.map(readingItem)],
    rush: studyPool("rush", true),
    challenge: studyPool("challenge", true),
  };
  const all = Object.values(additions).flat();
  assert.equal(new Set(all.map((q) => q.id)).size, 600);
  assert.equal(new Set(all.map(key)).size, 600);
  for (const [mode, items] of Object.entries(additions)) {
    for (const subject of ["Math", "English"]) {
      assert.equal(items.filter((q) => q.subject === subject).length, 100, mode + " " + subject);
    }
    for (const [activity, pool] of Object.entries(pools)) {
      const contents = new Set(pool.map(key));
      const ids = new Set(pool.map((q) => q.id));
      assert.equal(ids.size, pool.length);
      for (const item of items) {
        assert.equal(ids.has(item.id), mode === activity, item.id + " in " + activity);
        assert.equal(contents.has(key(item)), mode === activity, item.id + " repeats in " + activity);
      }
    }
  }
  assert.ok(pools.challenge.every((q) => q.difficulty === "Hard"));
});

test("guests can start both timed and challenge sets while bank math still requires sign-in", () => {
  const restricted = new Set(BANK_QUESTIONS.filter((q) => q.id !== BANK_PREVIEW_ID).map((q) => q.id));
  for (const mode of ["rush", "challenge"] as const) {
    const items = studyPool(mode, false);
    const ids = new Set(items.map((q) => q.id));
    assert.ok(additions[mode].every((q) => ids.has(q.id)));
    assert.ok(items.every((q) => !restricted.has(q.id)));
  }
  assert.equal(studyPool("sheets", false).length, 0);
  assert.equal(studyPool("cards", true).length, 0);
  const bankId = BANK_BATCH_5[0].id;
  assert.deepEqual(studyPool("sets", false, bankId), []);
  assert.deepEqual(studyPool("sets", true, bankId), [mathItem(BANK_BATCH_5[0])]);
  assert.deepEqual(studyPool("sets", false, bankEnglish[0].id), [readingItem(bankEnglish[0])]);
});

test("Rush and Challenge attempts survive analysis, notebook, planner, and sign-in for a retry", () => {
  const extra = [...additions.rush, ...additions.challenge];
  const ids = new Set(extra.map((q) => q.id));
  const notebook = new Map(studyPool("mistakes", false).map((q) => [q.id, q]));
  for (const mode of ["sets", "adaptive"] as const)
    assert.ok(studyPool(mode, true).every((q) => !ids.has(q.id)));
  const results = extra.map((q) => ({ id: q.id, correct: false, at: "2026-04-01" }));
  assert.equal(
    summarize(studyPool("analysis", false), results).reduce((n, row) => n + row.total, 0),
    400,
  );
  for (const q of extra) {
    const url = "/study/sets?question=" + q.id;
    assert.equal(safeAuthRedirect(url), url);
    assert.deepEqual(notebook.get(q.id), q);
    assert.deepEqual(studyPool("sets", false, q.id), [q]);
    assert.equal(
      routeFeature("/study/sets", new URLSearchParams({ question: q.id })),
      additions.challenge.includes(q) ? "challenge" : "mistakes",
    );
  }
});
