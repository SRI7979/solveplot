import assert from "node:assert/strict";
import test from "node:test";
import katex from "katex";
import { DECEMBER_FORMS, DECEMBER_QUESTIONS } from "../src/content/december-predictions";
import { BANK_QUESTIONS } from "../src/content/question-bank";
import { BANK_BATCH_3 } from "../src/content/question-bank-batch-3";
import { safeAuthRedirect } from "../src/lib/auth-redirect";
import { gradeBankAnswer } from "../src/lib/question-bank-answer";
import { restoreModule, settleModule, startModule } from "../src/lib/prediction-attempt";

test("each December form has 22 distinct sourced items and usable answer keys", () => {
  assert.equal(DECEMBER_FORMS.mixed.length, 22);
  assert.equal(DECEMBER_FORMS.advanced.length, 22);
  assert.equal(new Set(DECEMBER_QUESTIONS.map(q => q.id)).size, 44);
  assert.equal(new Set([...BANK_QUESTIONS, ...DECEMBER_QUESTIONS].map(q => q.prompt)).size, 96);
  assert.equal(BANK_BATCH_3.length, 12);
  assert.equal(BANK_BATCH_3.filter(q => q.difficulty === "Hard").length, 8);
  for (const q of DECEMBER_QUESTIONS) {
    assert.ok(gradeBankAnswer(q, q.answer));
    assert.ok(q.source.url.startsWith("https://"));
    if (q.choices) {
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices).size, 4);
      assert.equal(q.choices.filter(choice => gradeBankAnswer(q, choice)).length, 1);
    }
    for (const field of [q.prompt, q.solution, ...(q.choices ?? [])]) {
      for (const match of field.matchAll(/\$([^$]+)\$/g)) katex.renderToString(match[1], { throwOnError: true });
    }
    assert.equal(safeAuthRedirect("/predictions?question=" + q.id), "/predictions?question=" + q.id);
  }
  assert.ok(DECEMBER_QUESTIONS.some(q => q.source.url.endsWith("question=HB2-ADV-164")));
  assert.equal(safeAuthRedirect("/predictions?test=advanced"), "/predictions?test=advanced");
  assert.equal(safeAuthRedirect("/predictions?test=advanced&next=//bad.example"), "/solve");
});

test("December answer keys agree with the questions' numeric and structural conditions", () => {
  const factor = (u: number, v: number) => (u+2)*v**2 - 25*(u+2)**3;
  for (const u of [-7,0,4,10]) assert.equal(Math.abs(factor(u,-5*u-10)), 0);
  const expected = [
    780-18*15, "15%", 8+2, 34-300*.07, 42/.8*60/100, (346-7*38)/5,
    (-5+11)/2, "10 through 19", 62-4*(44-62)/6, 96*.5**4, -2*3**2+12*3+5,
    5*8*12*(2*1.5-1), "$9h+12$", "$(-3,5)$", (52-28)/(3-1.5), Math.hypot(10,24)/2,
    12*6/-9, "20%", (Math.sqrt(4**2+4*165)-18)/4, "$v+5u+10$", 1.5*60**2/1000, 2*4**2-18,
    48+16*5, "$(9,3)$", "10%", 12/(18/3), (2+3)*(2-8), (9*14+6*19)/15,
    18*2.5**2, 15-(4-5)**2, (8*18/-12-2)+20*18/-12, 5**2-10*5+18,
    45*Math.sqrt(54/150), -2-4-5, -4, .48*.25*1000, Math.min(...[1,3,5,15].map(m=>4*m+45/m)),
    2+12/(4-1), 18**2/4, "$(30,5600)$", 4/3, 3+15/4, Math.round(720/(1215/720)**(2/3)), 3-(-1),
  ];
  expected.forEach((value, i) => {
    const q = DECEMBER_QUESTIONS[i];
    const entered = typeof value === "number" ? String(Math.round(value*1e9)/1e9) : value;
    assert.ok(gradeBankAnswer(q, entered), q.id + " expected " + entered);
  });
});

test("a refreshed or expired test retains its deadline and answers", () => {
  const attempt = { ...startModule(1000), answers: { "dec-01": "510" } };
  const ids = DECEMBER_FORMS.mixed.map(q => q.id);
  assert.equal(attempt.deadline, 1000 + 35*60_000);
  assert.deepEqual(restoreModule(JSON.stringify(attempt), ids, 10_000), attempt);
  const expired = restoreModule(JSON.stringify(attempt), ids, attempt.deadline);
  assert.equal(expired?.finished, true);
  assert.equal(expired?.answers["dec-01"], "510");
  assert.equal(settleModule(attempt, attempt.deadline+10).finished, true);
  assert.equal(restoreModule("{", ids, 3000), null);
  assert.equal(restoreModule(JSON.stringify({ ...attempt, index: 100 }), ids, 3000), null);
});
