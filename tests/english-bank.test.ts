import assert from "node:assert/strict";
import { test } from "node:test";
import { domains, englishQuestions } from "../src/content/english";
import { bankEnglish, rushEnglish, challengeEnglish } from "../src/content/english-extra";
import { readingItems } from "../src/lib/study-tools";

test("the Reading and Writing bank covers each skill with distinct passages and all difficulty levels", () => {
  const passages = new Set(englishQuestions.map((q) => q.passage.trim().replace(/\s+/g, " ")));
  assert.equal(passages.size, englishQuestions.length);
  for (const domain of domains) {
    const questions = englishQuestions.filter((q) => q.domain === domain);
    assert.deepEqual(new Set(questions.map((q) => q.difficulty)), new Set(["Easy", "Medium", "Hard"]));
    for (const skill of new Set(questions.map((q) => q.skill))) {
      assert.ok(questions.filter((q) => q.skill === skill).length >= 6, skill);
    }
  }
});

test("practice sessions preserve the answer, stimuli and feedback for each bank ID", () => {
  const practice = new Map(readingItems.map((item) => [item.id, item]));
  for (const q of englishQuestions) {
    const item = practice.get(q.id);
    assert.ok(item, q.id);
    assert.equal(item.answer, q.choices[q.correct], q.id);
    assert.deepEqual(item.table, q.table, q.id);
    assert.equal(item.why, q.explanation, q.id);
    if (q.skill === "Cross-text connections") assert.match(q.passage, /^Text 1\n[\s\S]+\n\nText 2\n[\s\S]+/);
    if (q.skill === "Quantitative evidence") assert.ok(q.table?.rows.length, q.id);
    if (q.skill === "Rhetorical synthesis") assert.ok(q.passage.includes("•"), q.id);
  }
});

test("quantitative evidence keys match the displayed counts and changes", () => {
  function data(id: string) {
    const q = englishQuestions.find((item) => item.id === id);
    assert.ok(q?.table);
    return { rows: q.table.rows, answer: q.choices[q.correct] };
  }
  const bikes = data("rw43");
  const rising = bikes.rows.filter(([, noon, evening]) => Number(evening) > Number(noon));
  assert.equal(rising.length, 1);
  assert.ok(bikes.answer.includes(rising[0][0].toLowerCase()));
  const calls = data("rw44");
  for (const [month, count, total] of calls.rows) {
    assert.ok(calls.answer.replace(" calls", "").includes(`${count} of ${total} in ${month}`));
  }
  const fabrics = data("rw45");
  const change = Number(fabrics.rows[1][2]) - Number(fabrics.rows[0][2]);
  assert.ok(fabrics.answer.includes(`L was ${change} degrees warmer`));
  const lamps = data("rw46");
  const [best] = lamps.rows.filter((r) => Number(r[1]) >= 800).sort((a, b) => Number(a[2]) - Number(b[2]));
  assert.ok(lamps.answer.includes(`Model ${best[0]} produces ${best[1]} lumens`));
  const foam = data("rw47");
  const forces = foam.rows.map(([, force]) => Number(force));
  const drops = forces.slice(1).map((force, i) => forces[i] - force);
  assert.ok(foam.answer.includes(drops.join(", then ")));
  const workshop = data("rw48");
  const counts = workshop.rows.map(([name, size, share]) => ({
    name,
    newVisitors: (Number(size) * Number.parseFloat(share)) / 100,
  }));
  const [winner] = counts.sort((a, b) => b.newVisitors - a.newVisitors);
  assert.ok(workshop.answer.startsWith(winner.name));
  assert.ok(workshop.answer.includes(`${winner.newVisitors} first-time attendees`));
});

test("each new Reading and Writing set has 100 original passages, complete keys and full skill coverage", () => {
  const all = [...englishQuestions, ...rushEnglish, ...challengeEnglish];
  assert.equal(new Set(all.map((q) => q.id)).size, all.length);
  assert.equal(new Set(all.map((q) => q.passage.replace(/\s+/g, " ").trim())).size, all.length);
  assert.ok(bankEnglish.every((q) => englishQuestions.includes(q)));
  assert.ok(challengeEnglish.every((q) => q.difficulty === "Hard"));
  for (const group of [bankEnglish, rushEnglish, challengeEnglish]) {
    assert.equal(group.length, 100);
    assert.deepEqual(new Set(group.map((q) => q.domain)), new Set(domains));
    assert.equal(new Set(group.map((q) => q.skill)).size, 11);
    for (const q of group) {
      assert.equal(new Set(q.choices.map((choice) => choice.trim())).size, 4, q.id);
      assert.ok(q.choices[q.correct]?.trim() && q.hint.trim() && q.explanation.trim(), q.id);
      if (q.skill === "Cross-text connections") assert.match(q.passage, /^Text 1\n[\s\S]+\n\nText 2\n[\s\S]+/);
      if (q.skill === "Rhetorical synthesis") assert.ok(q.passage.includes("•"), q.id);
      if (q.skill === "Quantitative evidence") {
        assert.ok(q.table, q.id);
        assert.ok(q.table.rows.every((row) => row.length === q.table?.headers.length), q.id);
        const choicesFromTable = q.table.rows.map(([name, first, second]) => `${name} (${first} to ${second}).`);
        assert.deepEqual(new Set(q.choices), new Set(choicesFromTable), q.id);
      }
    }
  }
});
