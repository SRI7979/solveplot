import assert from "node:assert/strict";
import test from "node:test";
import { BANK_QUESTION_SUMMARIES as catalog, BANK_SKILLS as skills } from "../src/content/question-bank";
import { EMPTY_BANK_PROGRESS, type BankAttempt, type QuestionBankProgress } from "../src/lib/question-bank-progress";
import { bankAnsweredCount, bankSelectionState, defaultBankFilters, filterBankCatalog, toggleBankDifficulty, toggleBankSkills } from "../src/lib/question-bank-filters";

const domainIds = (domain: string) => skills.filter(skill => skill.domain === domain).map(skill => skill.id);
const algebra = domainIds("Algebra");
const advanced = domainIds("Advanced Math");
const ids = (rows: typeof catalog) => rows.map(q => q.id);
const filter = (selectedSkills: string[]) => filterBankCatalog(catalog, skills, EMPTY_BANK_PROGRESS, { ...defaultBankFilters(), selectedSkills });

test("whole subjects form a union and toggling one preserves the other", () => {
  const one = toggleBankSkills([], algebra);
  const both = toggleBankSkills(one, advanced);
  assert.deepEqual(ids(filter(both)), ids(catalog.filter(q => [...algebra, ...advanced].includes(q.skillId))));
  assert.equal(bankSelectionState(both, algebra), true);
  assert.equal(bankSelectionState(both, advanced), true);
  assert.deepEqual(toggleBankSkills(both, algebra), advanced);
  assert.deepEqual(ids(filter(toggleBankSkills(both, algebra))), ids(catalog.filter(q => advanced.includes(q.skillId))));
});

test("subsections from different subjects combine, and removing one keeps the others", () => {
  const selected = toggleBankSkills(toggleBankSkills([], [algebra[0]]), [advanced[0]]);
  assert.deepEqual(ids(filter(selected)), ids(catalog.filter(q => selected.includes(q.skillId))));
  assert.equal(bankSelectionState(selected, algebra), "mixed");
  assert.equal(bankSelectionState(selected, advanced), "mixed");
  assert.deepEqual(toggleBankSkills(selected, [algebra[0]]), [advanced[0]]);
  const wholeAlgebra = toggleBankSkills(selected, algebra);
  assert.equal(bankSelectionState(wholeAlgebra, algebra), true);
  assert.equal(bankSelectionState(wholeAlgebra, advanced), "mixed");
  assert.equal(new Set(wholeAlgebra).size, wholeAlgebra.length);
});

test("removing a subsection from a whole subject leaves a partial selection and the other subject intact", () => {
  const selected = toggleBankSkills([...algebra, ...advanced], [algebra[0]]);
  assert.equal(bankSelectionState(selected, algebra), "mixed");
  assert.equal(bankSelectionState(selected, advanced), true);
  assert.ok(filter(selected).every(q => q.skillId !== algebra[0]));
  assert.deepEqual(toggleBankSkills(selected, [algebra[0]]).sort(), [...algebra, ...advanced].sort());
});

test("search and difficulty intersect the selected union without searching answers", () => {
  const target = catalog.find(q => q.skillId === algebra[0])!;
  const filters = { ...defaultBankFilters(), selectedSkills: [...algebra, ...advanced], difficulties: [target.difficulty], search: `  ${target.title.toUpperCase()}  ` };
  assert.deepEqual(ids(filterBankCatalog(catalog, skills, EMPTY_BANK_PROGRESS, filters)), [target.id]);
  assert.equal(filterBankCatalog(catalog, skills, EMPTY_BANK_PROGRESS, { ...filters, difficulties: [target.difficulty === "Hard" ? "Easy" : "Hard"] }).length, 0);
  assert.equal(filterBankCatalog(catalog, skills, EMPTY_BANK_PROGRESS, { ...filters, selectedSkills: domainIds("Geometry and Trigonometry") }).length, 0);
  assert.deepEqual(ids(filterBankCatalog(catalog, skills, EMPTY_BANK_PROGRESS, { ...defaultBankFilters(), search: "Algebra" })), ids(catalog.filter(q => algebra.includes(q.skillId))));
});

test("multiple difficulties form a union, including nonadjacent levels", () => {
  const difficulties = toggleBankDifficulty(toggleBankDifficulty([], "Hard"), "Easy");
  assert.deepEqual(difficulties, ["Easy", "Hard"]);
  const available = filterBankCatalog(catalog, skills, EMPTY_BANK_PROGRESS, { ...defaultBankFilters(), difficulties });
  assert.deepEqual(ids(available), ids(catalog.filter(q => q.difficulty === "Easy" || q.difficulty === "Hard")));
  assert.ok(available.some(q => q.difficulty === "Easy"));
  assert.ok(available.some(q => q.difficulty === "Hard"));
  assert.ok(available.every(q => q.difficulty !== "Medium"));
  assert.deepEqual(toggleBankDifficulty(difficulties, "Easy"), ["Hard"]);
  assert.deepEqual(difficulties, ["Easy", "Hard"], "toggling must not mutate the prior selection");
});

test("multiple levels combine with subjects, subsections, search, and status", () => {
  const target = catalog.find(q => q.skillId === algebra[0])!;
  const other = catalog.find(q => advanced.includes(q.skillId))!;
  const progress: QuestionBankProgress = { ...EMPTY_BANK_PROGRESS, attempts: { a: attempt("a", target.id, true) } };
  const filters = {
    ...defaultBankFilters(), selectedSkills: [target.skillId, other.skillId],
    difficulties: toggleBankDifficulty([target.difficulty], target.difficulty === "Hard" ? "Easy" : "Hard"),
    search: target.title, completion: "Previously answered",
  };
  assert.deepEqual(ids(filterBankCatalog(catalog, skills, progress, filters)), [target.id]);
  assert.deepEqual(filterBankCatalog(catalog, skills, progress, { ...filters, completion: "Unanswered" }), []);
  assert.deepEqual(filterBankCatalog(catalog, skills, progress, { ...filters, selectedSkills: domainIds("Geometry and Trigonometry") }), []);
});

test("removing the last difficulty and clearing filters both restore all levels", () => {
  const difficulties = toggleBankDifficulty(["Medium"], "Medium");
  assert.deepEqual(difficulties, []);
  assert.deepEqual(filterBankCatalog(catalog, skills, EMPTY_BANK_PROGRESS, { ...defaultBankFilters(), difficulties }), catalog);
  assert.deepEqual(filterBankCatalog(catalog, skills, EMPTY_BANK_PROGRESS, { ...defaultBankFilters(), difficulties: ["Easy", "Medium", "Hard"] }), catalog);
  assert.deepEqual(defaultBankFilters().difficulties, []);
  assert.notEqual(defaultBankFilters().difficulties, defaultBankFilters().difficulties);
});

function attempt(id: string, questionId: string, correct: boolean | null): BankAttempt {
  const at = "2026-11-09T12:00:00.000Z";
  const check = correct === null ? null : { at, answer: "fixture", correct };
  return { id, questionId, startedAt: at, updatedAt: at, answer: "fixture", elapsedMs: 1000, firstCheck: check, lastCheck: check, revealedAt: null };
}

test("answered counts use checked catalog questions once, including incorrect checks", () => {
  const progress: QuestionBankProgress = { ...EMPTY_BANK_PROGRESS, attempts: {
    a: attempt("a", catalog[0].id, false), b: attempt("b", catalog[0].id, true),
    c: attempt("c", catalog[1].id, true), d: attempt("d", catalog[2].id, null),
    retired: attempt("retired", "retired-question", true),
  } };
  assert.equal(bankAnsweredCount(catalog, progress), 2);
  assert.equal(bankAnsweredCount(catalog.filter(q => q.skillId === catalog[0].skillId), progress), 1);
  const counts = skills.map(skill => bankAnsweredCount(catalog.filter(q => q.skillId === skill.id), progress));
  assert.equal(counts.reduce((sum, count) => sum + count, 0), 2);
  const answered = filterBankCatalog(catalog, skills, progress, { ...defaultBankFilters(), selectedSkills: algebra, completion: "Previously answered" });
  assert.deepEqual(ids(answered), [catalog[0].id, catalog[1].id]);
  assert.deepEqual(ids(filterBankCatalog(catalog, skills, progress, { ...defaultBankFilters(), completion: "Previously incorrect" })), [catalog[0].id]);
  assert.equal(filterBankCatalog(catalog, skills, progress, { ...defaultBankFilters(), completion: "Unanswered" }).length, catalog.length - 2);
});

test("clear and reset restore all subjects, and an empty result remains a valid view", () => {
  assert.deepEqual(filter(toggleBankSkills(algebra, algebra)), catalog);
  assert.equal(bankSelectionState([], algebra), false);
  const filters = { ...defaultBankFilters(), selectedSkills: algebra, search: "no-such-question" };
  assert.deepEqual(filterBankCatalog(catalog, skills, EMPTY_BANK_PROGRESS, filters), []);
  assert.deepEqual(filterBankCatalog(catalog, skills, EMPTY_BANK_PROGRESS, defaultBankFilters()), catalog);
  assert.notEqual(defaultBankFilters().selectedSkills, defaultBankFilters().selectedSkills);
});
