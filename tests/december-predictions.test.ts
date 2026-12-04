import assert from "node:assert/strict";
import test from "node:test";
import katex from "katex";
import { DECEMBER_FORMS, DECEMBER_QUESTIONS } from "../src/content/december-predictions";
import { BANK_QUESTIONS } from "../src/content/question-bank";
import { safeAuthRedirect } from "../src/lib/auth-redirect";
import { gradeBankAnswer } from "../src/lib/question-bank-answer";
import { BANK_SKILLS } from "../src/lib/question-bank-skills";
import { bankSolverSolution } from "../src/lib/question-bank-solution";
import { moduleKey, restoreModule, settleModule, snapshotModule, startModule, submitModule, toggleMarked } from "../src/lib/prediction-attempt";
import { buildPredictionCatalog } from "../src/lib/prediction-catalog";
import {
  DOMAINS, domainBreakdown, domainOf, leaning, leanFor, MODULE_CEILING, MODULE_FLOOR, moduleScore, outcomeOf, secondsUsed, sectionScore, summarizeModule, summarizeSection,
} from "../src/lib/prediction-score";
import {
  countdownLabel, daysUntilTestDay, isPredictionForm, isPredictionSection, MODULE_MINUTES, PREDICTION_FORM_ORDER, PREDICTION_FORMS, PREDICTION_SECTIONS, TEST_DAY,
  type PredictionForm,
} from "../src/lib/predictions";

const forms = PREDICTION_FORM_ORDER;
const idsOf = (form: PredictionForm) => DECEMBER_FORMS[form].map(q => q.id);

/** The answer key as reviewed, one entry per question. Every other test reads the key from the content itself. */
const KEY: Record<string, string> = {
  "01": "510", "02": "15%", "03": "10", "04": "13", "05": "31.5", "06": "16", "07": "3", "08": "10 through 19", "09": "74", "10": "6", "11": "8000",
  "12": "960", "13": "$9h+12$", "14": "42", "15": "16", "16": "13", "17": "-8", "18": "20%", "19": "2", "20": "$v+5u+10$", "21": "5.4", "22": "98",
  "23": "128", "24": "6", "25": "10%", "26": "2", "27": "40", "28": "16", "29": "112.5", "30": "14", "31": "-44", "32": "-7", "33": "27", "34": "-11",
  "35": "-4", "36": "120", "37": "768", "38": "6", "39": "81", "40": "16/3", "41": "4/3", "42": "27/4", "43": "508", "44": "17",
  "45": "9", "46": "39", "47": "48", "48": "68", "49": "283", "50": "5", "51": "65", "52": "4.5", "53": "5", "54": "16355", "55": "40", "56": "11/23",
  "57": "20", "58": "12", "59": "5", "60": "11", "61": "0", "62": "$2x-1$", "63": "$8x^2+20x-12$", "64": "1", "65": "100", "66": "10",
  "67": "10", "68": "3", "69": "6", "70": "84", "71": "56%", "72": "200", "73": "56", "74": "18", "75": "2", "76": "13", "77": "27", "78": "4/3",
  "79": "17", "80": "0", "81": "11", "82": "1", "83": "12", "84": "26", "85": "35/66", "86": "16/3", "87": "8", "88": "24",
  "89": "6", "90": "8", "91": "12", "92": "12%", "93": "154", "94": "(5, 9)", "95": "70", "96": "20", "97": "$x^2+7x-11$", "98": "6", "99": "2338",
  "100": "4", "101": "17.78", "102": "1", "103": "3/5", "104": "168", "105": "13.2", "106": "16/3", "107": "6", "108": "162", "109": "25", "110": "120",
  "111": "The supplement caused better sleep among these volunteers.", "112": "60", "113": "6.6",
  "114": "It is plausible that between 34% and 46% of all students prefer morning classes.", "115": "4.71", "116": "$3(x-2)(x+2)$", "117": "13",
  "118": "75", "119": "3", "120": "8", "121": "12", "122": "-1", "123": "9", "124": "-32", "125": "$\\frac{x+3}{x-2}$", "126": "1/3", "127": "3",
  "128": "94", "129": "3/10", "130": "12", "131": "61", "132": "8",
};

test("six modules of 22 questions are numbered dec-01 to dec-132, each used once", () => {
  assert.deepEqual(forms, ["mixed", "advanced", "mixed-2", "advanced-2", "drill-1", "drill-2"]);
  for (const form of forms) assert.equal(DECEMBER_FORMS[form].length, 22, form);
  assert.equal(DECEMBER_QUESTIONS.length, 132);
  assert.deepEqual(DECEMBER_QUESTIONS.map(q => q.id), Array.from({ length: 132 }, (_, i) => "dec-" + String(i + 1).padStart(2, "0")));
  assert.equal(new Set(DECEMBER_QUESTIONS.map(q => q.title)).size, 132);
  assert.equal(new Set([...BANK_QUESTIONS, ...DECEMBER_QUESTIONS].map(q => q.prompt)).size, BANK_QUESTIONS.length + 132);
});

test("every question is written like a question bank question and its answer grades itself", () => {
  const skills = new Set(BANK_SKILLS.map(skill => skill.id));
  for (const q of DECEMBER_QUESTIONS) {
    assert.ok(skills.has(q.skillId), q.id + " skill");
    assert.ok(DOMAINS.includes(domainOf(q)));
    assert.ok(q.hint.trim().length > 20, q.id + " hint");
    assert.ok(q.topic.trim() && q.source.title.trim() && q.source.url.startsWith("https://"), q.id + " source");
    assert.ok(gradeBankAnswer(q, q.answer), q.id + " answer");
    assert.equal(outcomeOf(q, q.answer), "correct");
    assert.equal(outcomeOf(q, "  "), "unanswered");
    if (q.choices) {
      assert.equal(q.choices.length, 4, q.id);
      assert.equal(new Set(q.choices).size, 4, q.id);
      assert.ok(q.choices.includes(q.answer), q.id + " answer is a choice");
      assert.equal(q.choices.filter(choice => gradeBankAnswer(q, choice)).length, 1, q.id + " exactly one correct choice");
    }
    const s = q.solution;
    assert.ok(s.idea.trim() && s.mathRequired.trim() && s.readResult.trim(), q.id + " solution text");
    if (s.kind === "desmos") {
      assert.ok(s.rows.length > 0 && s.rows.length <= 12, q.id + " rows");
      assert.ok(s.rows.every(row => row.latex.trim() && row.explanation.trim()), q.id + " row text");
    }
    if (s.audit) assert.ok(s.audit.row >= 1 && s.audit.row <= s.rows.length, q.id + " audit row");
    if (s.graphBounds) assert.ok(s.graphBounds.left < s.graphBounds.right && s.graphBounds.bottom < s.graphBounds.top, q.id + " bounds");
    const solver = bankSolverSolution(q);
    assert.equal(solver.answer, q.answer);
    assert.equal(solver.expressions.length, s.rows.length);
    const text = [q.prompt, ...(q.choices ?? []), s.idea, s.mathRequired, s.readResult, q.hint, ...s.rows.map(row => row.explanation)];
    for (const field of text) for (const match of field.matchAll(/\$([^$]+)\$/g)) katex.renderToString(match[1], { throwOnError: true });
  }
});

test("each module keeps the difficulty mix and domain spread it was designed with", () => {
  const mixes: Record<PredictionForm, [number, number, number]> = {
    mixed: [4, 12, 6], advanced: [1, 7, 14], "mixed-2": [5, 13, 4], "advanced-2": [1, 7, 14], "drill-1": [5, 12, 5], "drill-2": [1, 7, 14],
  };
  for (const form of forms) {
    const qs = DECEMBER_FORMS[form];
    const count = (level: string) => qs.filter(q => q.difficulty === level).length;
    assert.deepEqual([count("Easy"), count("Medium"), count("Hard")], mixes[form], form);
    const byDomain = DOMAINS.map(domain => qs.filter(q => domainOf(q) === domain).length);
    assert.deepEqual(byDomain, [7, 7, 4, 4], form + " covers the four domains like a real module");
  }
  // The second module of a section is the hard route, so it is harder than the first.
  for (const id of ["1", "2"] as const) {
    const [first, second] = PREDICTION_SECTIONS[id].modules;
    const hard = (form: PredictionForm) => DECEMBER_FORMS[form].filter(q => q.difficulty === "Hard").length;
    assert.ok(hard(second) > hard(first), id);
  }
});

test("the reviewed answer key matches every question", () => {
  assert.equal(Object.keys(KEY).length, 132);
  for (const q of DECEMBER_QUESTIONS) assert.equal(q.answer, KEY[q.id.slice(4)], q.id);
});

test("every answer agrees with an independent calculation from the question's own numbers", () => {
  const rad = (degrees: number) => degrees * Math.PI / 180;
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const choose = (n: number, k: number): number => (k === 0 ? 1 : (n * choose(n - 1, k - 1)) / k);
  const roots = (a: number, b: number, c: number) => { const d = Math.sqrt(b * b - 4 * a * c); return [(-b + d) / (2 * a), (-b - d) / (2 * a)]; };
  // Square-root equations: keep only the roots that satisfy the original, unsquared equation.
  const oneRootK = [-8, -7, -6, -4].filter(k => roots(1, -(2 * k + 1), k * k - 5).filter(x => !Number.isNaN(x) && x - k >= -1e-9).length === 1);
  assert.deepEqual(oneRootK, [-4]);
  let pairs = 0;
  for (let x = 1; x <= 20; x++) for (let y = 1; y <= 20; y++) if (3 * x + 2 * y <= 20) pairs++;
  let best = 0;
  for (let x = 1; x <= 8; x++) for (let y = 1; y <= 13; y++) if (5 * x + 3 * y <= 40) best = Math.max(best, x + y);
  let greatest = -Infinity;
  for (let x = -50; x <= 50; x++) if (-3 * (2 * x - 5) >= 4 * x - 15) greatest = x;
  const onLine = ["(4, 6)", "(5, 9)", "(6, 10)", "(7, 12)"].filter(point => { const [x, y] = point.slice(1, -1).split(",").map(Number); return y === 3 + 2 * (x - 2); });
  assert.equal(onLine.length, 1);
  const inMargin = ["46%", "50%", "56%", "61%"].filter(value => { const v = parseFloat(value); return v >= 54 - 3.5 && v <= 54 + 3.5; });
  assert.equal(inMargin.length, 1);
  const valid80 = [0, -4].filter(x => Math.abs(Math.sqrt(2 * x + 9) - (x + 3)) < 1e-9);
  const xs = [1, 2, 3, 4, 5, 6], ys = [52, 58, 63, 71, 75, 82];
  const mx = sum(xs) / 6, my = sum(ys) / 6;
  const slope = sum(xs.map((x, i) => (x - mx) * (ys[i] - my))) / sum(xs.map(x => (x - mx) ** 2));
  const y120 = 5 / (1 + 1 / 4);
  const heron = Math.sqrt(21 * 8 * 7 * 6);
  const tan = Math.tan(rad(35));
  const cot = (degrees: number) => 1 / Math.tan(rad(degrees));
  // dec-103's choices are fractions, so its computed 9 of 15 (reduced to 3/5) is entered as a fraction.
  const expected: (number | string)[] = [
    /* 01 */ 780 - 18 * 15, "15%", 8 + 2, 34 - 300 * .07, 42 / .8 * 60 / 100, (346 - 7 * 38) / 5, (-5 + 11) / 2, "10 through 19", 62 - 4 * (44 - 62) / 6, 96 * .5 ** 4,
    /* 11 */ 8400 / (1.4 * .75), 5 * 8 * 12 * (2 * 1.5 - 1), "$9h+12$", Math.round(60 * tan), (52 - 28) / (3 - 1.5), Math.hypot(10, 24) / 2, 12 * 6 / -9,
    `${Math.round(100 * (1 - Math.sqrt(.64)))}%`, (Math.sqrt(4 ** 2 + 4 * 165) - 18) / 4, "$v+5u+10$", 1.5 * 60 ** 2 / 1000, 5 * ((180 + 12) / 8) - 22,
    /* 23 */ 48 + 16 * 5, Math.floor((70 - 30) / (18 - 12)), `${Math.round((Math.sqrt(1.21) - 1) * 100)}%`, 12 / (18 / 3), .5 * (40 / 5) * (40 / 4), (9 * 14 + 6 * 19) / 15,
    18 * 2.5 ** 2, 15 - (4 - 5) ** 2, (8 * 18 / -12 - 2) + 20 * 18 / -12, 18 - 100 / 4,
    /* 33 */ 45 * Math.sqrt(54 / 150), -2 - (19 + 5 - 16) / 2 - 5, oneRootK[0], .48 * .25 * 1000, 6 * 2 ** 7, (11 + 7) / (4 - 1), 9 ** 2, 4 * 4 / 3, 24 / 18,
    (15 + 12) / 4, Math.round(720 / (1215 / 720) ** (2 / 3)), (90 - 10 + 5) / 5,
    /* 45 */ (175 - 40) / 15, 4 + 2.5 * 14, -16 * 9 + 64 * 3, 80 * (1 - .15), Math.round(Math.PI * 9 * 10), -3 + (0 - 4) / ((-2 - 4) / (9 + 3)), (320 * 5 - 345 * 2) / (4 * 5 - 3 * 2),
    12150 / 45 / 60, (3 + Math.sqrt(9 + 40)) / 2, Math.round(24000 * .88 ** 3), 22 * 10 - 20 * 9, 33 / (36 + 33), 12 * 15 / 9, 20 * 3 / 5, Math.sqrt(12 + 9 + 4),
    Math.floor((60 - 15) / 4), (12 ** 2 - 4 * 3 * 14 < 0 ? 0 : 2), "$2x-1$", "$8x^2+20x-12$", 5 - 2 * ((11 - 5) / (5 - 2)), 58 + 2 * 21, (41 + 39) / 8,
    /* 67 */ (14 + 6) / 2, greatest, 2 * Math.sqrt(9), 9 ** 2 + 3, parseFloat(inMargin[0]) + "%", (1 - 1 / 3) * 25 * 12, Math.min(4 * 19 - 6, 2 * 19 + 18),
    Math.round(5 * Math.log2(5000 / 400)), -6 / (3 / -1), (17 ** 2 + 6 ** 2) / (4 ** 2 + 3 ** 2), pairs, 2 - 1 / ((5 + 4) / 6), 4 * (12 / 3) + (18 - 4 * (12 / 3)) / 2,
    sum(valid80), 8 + (-8 + 11), (36 - 4 * 9 === 0 ? 1 : 0), Math.sqrt(4 * 2 * 18), sum([2, -2, 3, -3].map(x => x * x)), 2 * 5 * 7 / (12 * 11), 8 * .2 / .12 - 8, Math.sqrt(100 - 36),
    (4 / 3 * Math.PI * 6 ** 3) / (Math.PI * 3 ** 2 * 4 / 3),
    /* 89 */ (133 - 25) / 18, 20 - 1.5 * 8, 49 - 42 + 5, `${(14000 - 12500) / 12500 * 100}%`, Math.round(Math.PI * 49), onLine[0], (14 * 120 - 1330) / 5, Math.floor((900 - 180) / 36),
    "$x^2+7x-11$", sum(roots(1, -6, 8)), Math.round(150 * 3 ** 2.5), (5 + Math.sqrt(25 + 96)) / 4, Math.round(96000 / 5400 * 100) / 100, (6 + 9 + 9 + 12 + 14 + 18 + 20 + 24) / 8 - (12 + 14) / 2,
    `${(4 + 5) / 3}/${(4 + 6 + 5) / 3}`, 7 * Math.sqrt(625 - 49), Math.round(15 * Math.cos(rad(28)) * 10) / 10, 6 - 1 / 1.5, 3 * 2, 2 * 3 ** 4, 3 ** 2 + 4 ** 2, 27 / 81 * 360,
    "The supplement caused better sleep among these volunteers.", (355 - 235) / 2, Math.round(Math.log(.5) / Math.log(.9) * 10) / 10,
    "It is plausible that between 34% and 46% of all students prefer morning classes.", Math.round(Math.PI * 16 * 9 / 96 * 100) / 100, "$3(x-2)(x+2)$", (435 - 240) / 15, 5 * 80 - (72 + 85 + 90 + 78),
    /* 119 */ [0, 3].find(k => k > 0 && k * (2 * k - 6) - 6 === -6)!, 3 * y120 - y120, best, 12 / 6 + 12 / -4, roots(1, -11, 18).filter(x => x - 5 >= 0 && Math.abs(Math.sqrt(x + 7) - (x - 5)) < 1e-9)[0], (24 / 12) * (2 + 2) * (2 - 6), "$\\frac{x+3}{x-2}$", [-3, 1 / 3].filter(x => Math.abs(Math.abs(x - 2) - (2 * x + 1)) < 1e-9)[0], 12 / Math.cbrt(96 / 12) ** 2,
    Math.round(my + slope * (8 - mx)), choose(4, 2) * choose(6, 1) / choose(10, 3), 2 * heron / 14, Math.round(30 / (cot(40) - cot(55))), Math.sqrt(100 - 36),
  ];
  assert.equal(expected.length, 132);
  const mismatches = expected.flatMap((value, i) => {
    const q = DECEMBER_QUESTIONS[i];
    const entered = typeof value === "number" ? String(Math.round(value * 1e9) / 1e9) : value;
    return gradeBankAnswer(q, entered) ? [] : [q.id + " computed " + entered + " but the key is " + q.answer];
  });
  assert.deepEqual(mismatches, []);
});

test("scores run 100 to 400 per module and 200 to 800 for a section", () => {
  assert.equal(moduleScore(0, 22), MODULE_FLOOR);
  assert.equal(moduleScore(22, 22), MODULE_CEILING);
  assert.equal(moduleScore(11, 22), 250);
  assert.equal(moduleScore(15, 22), 300);
  assert.equal(moduleScore(30, 22), MODULE_CEILING);
  assert.equal(moduleScore(5, 0), MODULE_FLOOR);
  for (let correct = 0; correct <= 22; correct++) {
    const score = moduleScore(correct, 22);
    assert.equal(score % 10, 0);
    assert.ok(score >= MODULE_FLOOR && score <= MODULE_CEILING);
    if (correct > 0) assert.ok(score >= moduleScore(correct - 1, 22));
  }
  assert.equal(sectionScore(moduleScore(0, 22), moduleScore(0, 22)), 200);
  assert.equal(sectionScore(moduleScore(22, 22), moduleScore(22, 22)), 800);
});

test("the domain breakdown prices every question and the lines add up to the score", () => {
  const [first, second] = PREDICTION_SECTIONS["1"].modules.map(form => DECEMBER_FORMS[form]);
  const perfect = [first, second].map(questions => ({ questions, outcomes: questions.map(() => "correct" as const) }));
  const lines = domainBreakdown(perfect);
  assert.equal(lines.reduce((sum, line) => sum + line.total, 0), 44);
  assert.equal(lines.reduce((sum, line) => sum + line.correct, 0), 44);
  assert.ok(lines.every(line => line.missed === 0 && line.lean === "strength" && line.accuracy === 1));
  assert.ok(Math.abs(lines.reduce((sum, line) => sum + line.earned, 0) - 600) <= lines.length, "earned points add up to the 600 in play");

  // Miss every Algebra question and answer the rest.
  const mixed = [first, second].map(questions => ({ questions, outcomes: questions.map(q => (domainOf(q) === "Algebra" ? "incorrect" : "correct") as "incorrect" | "correct") }));
  const miss = domainBreakdown(mixed);
  const algebra = miss.find(line => line.domain === "Algebra")!;
  assert.equal(algebra.correct, 0);
  assert.equal(algebra.lean, "focus");
  assert.ok(algebra.missed > 0 && algebra.earned === 0);
  const { carried, heldBack } = leaning(miss);
  assert.equal(heldBack?.domain, "Algebra");
  assert.notEqual(carried?.domain, "Algebra");

  // Nothing answered: no domain carries the score.
  const blank = domainBreakdown([{ questions: first, outcomes: first.map(() => "unanswered" as const) }]);
  assert.equal(leaning(blank).carried, null);
  assert.equal(leanFor(.8), "strength");
  assert.equal(leanFor(.79), "steady");
  assert.equal(leanFor(.55), "steady");
  assert.equal(leanFor(.54), "focus");
});

test("time used is measured from the start and never exceeds the module", () => {
  const start = 1_000_000;
  const deadline = start + MODULE_MINUTES * 60_000;
  assert.equal(secondsUsed(deadline, start + 90_000, MODULE_MINUTES), 90);
  assert.equal(secondsUsed(deadline, deadline, MODULE_MINUTES), MODULE_MINUTES * 60);
  assert.equal(secondsUsed(deadline, deadline + 60_000, MODULE_MINUTES), MODULE_MINUTES * 60);
  assert.equal(secondsUsed(deadline, undefined, MODULE_MINUTES), null);
});

test("a refreshed or expired module retains its deadline and answers", () => {
  const attempt = { ...startModule(1000), answers: { "dec-01": "510" } };
  const ids = idsOf("mixed");
  assert.equal(attempt.deadline, 1000 + 35*60_000);
  assert.deepEqual(restoreModule(JSON.stringify(attempt), ids, 10_000), attempt);
  const expired = restoreModule(JSON.stringify(attempt), ids, attempt.deadline);
  assert.equal(expired?.finished, true);
  assert.equal(expired?.finishedAt, attempt.deadline);
  assert.equal(expired?.answers["dec-01"], "510");
  assert.equal(settleModule(attempt, attempt.deadline+10).finished, true);
  assert.equal(restoreModule("{", ids, 3000), null);
  assert.equal(restoreModule(JSON.stringify({ ...attempt, index: 100 }), ids, 3000), null);
});

test("submitting records when the module ended and cannot be undone by the clock", () => {
  const attempt = startModule(5000);
  const early = submitModule(attempt, 65_000);
  assert.equal(early.finished, true);
  assert.equal(early.finishedAt, 65_000);
  assert.equal(submitModule(early, 99_000).finishedAt, 65_000);
  assert.equal(submitModule(attempt, attempt.deadline + 500_000).finishedAt, attempt.deadline);
  assert.equal(restoreModule(JSON.stringify(early), idsOf("mixed"), 70_000)?.finishedAt, 65_000);
  const old = { ...early } as Partial<typeof early>;
  delete old.finishedAt;
  assert.equal(restoreModule(JSON.stringify(old), idsOf("mixed"), 70_000)?.finishedAt, undefined);
});

test("marked questions survive a refresh, ignore unknown ids, and older sessions restore without them", () => {
  const ids = idsOf("mixed");
  const marked = toggleMarked(toggleMarked(startModule(1000), "dec-03"), "dec-01");
  assert.deepEqual(marked.marked, ["dec-03", "dec-01"]);
  assert.deepEqual(toggleMarked(marked, "dec-03").marked, ["dec-01"]);
  assert.deepEqual(restoreModule(JSON.stringify(marked), ids, 2000)?.marked, ["dec-01", "dec-03"]);
  assert.deepEqual(restoreModule(JSON.stringify({ ...marked, marked: ["dec-01", "nope", 4] }), ids, 2000)?.marked, ["dec-01"]);
  const legacy: Partial<typeof marked> = { ...marked };
  delete legacy.marked;
  assert.deepEqual(restoreModule(JSON.stringify(legacy), ids, 2000)?.marked, []);
  assert.equal(moduleKey("user-1", "advanced"), "solveplot:dec-2026:v1:user-1:advanced");
  assert.equal(moduleKey("user-1", "drill-2"), "solveplot:dec-2026:v1:user-1:drill-2");
});

test("an answer saved for one module is dropped when restored against another", () => {
  const attempt = { ...startModule(0), answers: { "dec-01": "510", "dec-23": "128" } };
  const restored = restoreModule(JSON.stringify(attempt), idsOf("mixed"), 10);
  assert.deepEqual(restored?.answers, { "dec-01": "510" });
});

test("the catalog reads a stored attempt as new, live or finished", () => {
  const ids = idsOf("mixed");
  const live = { ...startModule(0), answers: { "dec-01": "510", "dec-02": "  " } };
  assert.deepEqual(snapshotModule(null, ids, 5), { phase: "new" });
  assert.deepEqual(snapshotModule("{", ids, 5), { phase: "new" });
  assert.deepEqual(snapshotModule(JSON.stringify(live), ids, 60_000), { phase: "live", answered: 1, secondsLeft: 35 * 60 - 60 });
  assert.deepEqual(snapshotModule(JSON.stringify(live), ids, live.deadline + 1), { phase: "finished", answered: 1 });
});

test("the test-day countdown counts New York calendar days", () => {
  assert.equal(daysUntilTestDay(new Date("2026-12-02T17:00:00Z")), 3);
  assert.equal(daysUntilTestDay(new Date("2026-12-05T04:59:00Z")), 1);
  assert.equal(daysUntilTestDay(new Date("2026-12-05T05:01:00Z")), 0);
  assert.equal(daysUntilTestDay(new Date("2026-12-06T12:00:00Z")), -1);
  assert.equal(new Date(Date.UTC(TEST_DAY.year, TEST_DAY.month - 1, TEST_DAY.day)).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }), TEST_DAY.weekday);
  assert.equal(countdownLabel(3), "3 days away");
  assert.equal(countdownLabel(1), "Tomorrow");
  assert.equal(countdownLabel(0), "Test day");
  assert.equal(countdownLabel(-1), "");
});

test("the catalog places every question in exactly one module and builds two full sections", () => {
  const { tiles, modules, sections } = buildPredictionCatalog(DECEMBER_FORMS);
  assert.equal(tiles.length, 132);
  assert.equal(new Set(tiles.map(t => t.id)).size, 132);
  assert.deepEqual(modules.map(m => m.form), [...forms]);
  for (const set of modules) {
    assert.equal(set.ids.length, 22);
    assert.equal(set.minutes, 35);
    assert.equal(set.mix.Easy + set.mix.Medium + set.mix.Hard, 22);
    assert.equal(set.domains.reduce((sum, d) => sum + d.count, 0), 22);
    assert.ok(set.ids.every(id => tiles.find(t => t.id === id)?.form === set.form));
  }
  assert.deepEqual(modules[0].mix, { Easy: 4, Medium: 12, Hard: 6 });
  assert.deepEqual(modules.map(m => [m.section, m.part]), [["1", 1], ["1", 2], ["2", 1], ["2", 2], [null, null], [null, null]]);
  assert.deepEqual(sections.map(s => [s.id, s.forms, s.minutes, s.questions]), [["1", ["mixed", "advanced"], 70, 44], ["2", ["mixed-2", "advanced-2"], 70, 44]]);
  assert.ok(!("answer" in tiles[0]) && !("solution" in tiles[0]) && !("hint" in tiles[0]));
});

test("form and section checks only accept the ids the app defines", () => {
  for (const form of forms) assert.ok(isPredictionForm(form));
  for (const bad of ["", "Mixed", "mixed-3", "drill", undefined, 4, null]) assert.equal(isPredictionForm(bad), false);
  assert.ok(isPredictionSection("1") && isPredictionSection("2"));
  for (const bad of ["0", "3", "", 1, undefined]) assert.equal(isPredictionSection(bad), false);
  assert.ok(forms.every(form => PREDICTION_FORMS[form].title.length > 0));
});

test("sign-in redirects accept every module, section and question link and nothing else", () => {
  for (const form of forms) assert.equal(safeAuthRedirect("/predictions?test=" + form), "/predictions?test=" + form);
  for (const section of ["1", "2"]) assert.equal(safeAuthRedirect("/predictions?section=" + section), "/predictions?section=" + section);
  for (const q of DECEMBER_QUESTIONS) assert.equal(safeAuthRedirect("/predictions?question=" + q.id), "/predictions?question=" + q.id);
  assert.equal(safeAuthRedirect("/predictions"), "/predictions");
  for (const bad of ["/predictions?test=mixed-3", "/predictions?section=3", "/predictions?question=dec-133", "/predictions?question=dec-00", "/predictions?test=advanced&next=//bad.example", "/predictions?question=dec-1"]) {
    assert.equal(safeAuthRedirect(bad), "/solve", bad);
  }
});

test("a finished module is graded into outcomes, tallies, difficulty accuracy, a score and the time used", () => {
  const questions = DECEMBER_FORMS.mixed;
  const start = 10_000;
  const deadline = start + MODULE_MINUTES * 60_000;
  // Answer the first ten correctly, the next five wrongly, and leave the rest blank.
  const answers: Record<string, string> = {};
  questions.slice(0, 10).forEach(q => { answers[q.id] = q.answer; });
  questions.slice(10, 15).forEach(q => { answers[q.id] = q.choices ? q.choices.find(choice => choice !== q.answer)! : "-999"; });
  const result = summarizeModule(questions, { answers, deadline, finishedAt: start + 20 * 60_000 }, MODULE_MINUTES);
  assert.deepEqual([result.correct, result.incorrect, result.unanswered, result.total], [10, 5, 7, 22]);
  assert.equal(result.score, moduleScore(10, 22));
  assert.equal(result.seconds, 20 * 60);
  assert.equal(result.outcomes.filter(outcome => outcome === "correct").length, 10);
  const tally = Object.values(result.byDifficulty).reduce((sum, level) => sum + level.total, 0);
  assert.equal(tally, 22);
  assert.equal(Object.values(result.byDifficulty).reduce((sum, level) => sum + level.correct, 0), 10);
  assert.equal(summarizeModule(questions, { answers, deadline }, MODULE_MINUTES).seconds, null);
});

test("a section adds its two modules into one 200 to 800 score with a domain breakdown", () => {
  const [one, two] = PREDICTION_SECTIONS["1"].modules.map(form => DECEMBER_FORMS[form]);
  const key = (questions: typeof one) => Object.fromEntries(questions.map(q => [q.id, q.answer]));
  const deadline = 1_000_000 + MODULE_MINUTES * 60_000;
  const finishedAt = deadline - 5 * 60_000;
  const perfect = summarizeSection([
    { questions: one, result: summarizeModule(one, { answers: key(one), deadline, finishedAt }, MODULE_MINUTES) },
    { questions: two, result: summarizeModule(two, { answers: key(two), deadline, finishedAt }, MODULE_MINUTES) },
  ]);
  assert.equal(perfect.score, 800);
  assert.equal(perfect.correct, 44);
  assert.equal(perfect.seconds, 2 * 30 * 60);
  assert.equal(perfect.lines.length, 4);
  assert.equal(perfect.lean.heldBack, null);
  const empty = summarizeSection([
    { questions: one, result: summarizeModule(one, { answers: {}, deadline }, MODULE_MINUTES) },
    { questions: two, result: summarizeModule(two, { answers: {}, deadline }, MODULE_MINUTES) },
  ]);
  assert.equal(empty.score, 200);
  assert.equal(empty.seconds, null);
  assert.equal(empty.lean.carried, null);
  assert.ok(empty.lean.heldBack);
});
