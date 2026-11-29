import assert from "node:assert/strict";
import test from "node:test";
import katex from "katex";
import { EDUCATIONAL_GUIDES, getGuide, guideHref } from "../src/content/educational-guides";
import { STUDY_LINKS, guidesForLesson, guidesForSkills } from "../src/lib/study-links";
import { getLesson, getLessonHref } from "../src/lib/learn-catalog";
import { BANK_SKILLS, BANK_QUESTION_SUMMARIES } from "../src/content/question-bank";
import { EMPTY_BANK_PROGRESS } from "../src/lib/question-bank-progress";
import { linkedBankFilters, defaultBankFilters, filterBankCatalog } from "../src/lib/question-bank-filters";
import sitemap from "../src/app/sitemap";
import { splitMathText } from "../src/lib/math-text";

test("public guide catalog has complete relationships and safe canonical slugs", () => {
  const slugs = new Set(EDUCATIONAL_GUIDES.map(guide => guide.slug));
  assert.equal(slugs.size, EDUCATIONAL_GUIDES.length);
  for (const guide of EDUCATIONAL_GUIDES) {
    assert.match(guide.slug, /^[a-z]+(?:-[a-z]+)*$/);
    assert.equal(guideHref(guide), `/guides/${guide.slug}`);
    assert.ok(guide.related.every(slug => slugs.has(slug as typeof guide.slug) && slug !== guide.slug));
    assert.ok(guide.example.rows.length > 0);
    assert.ok(guide.practice.rows.length > 0);
    assert.ok(guide.sources.every(source => new URL(source.url).protocol === "https:"));
  }
  assert.equal(getGuide("private-user-problem"), undefined);
});

test("all authored guide formulas render without a KaTeX parse error", () => {
  function strings(value: unknown): string[] {
    return typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(strings) : value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];
  }
  for (const value of strings(EDUCATIONAL_GUIDES)) {
    for (const part of splitMathText(value)) {
      if (part.type === "math") assert.doesNotThrow(() => katex.renderToString(part.value, { throwOnError: true, strict: "ignore" }), part.value);
    }
  }
});

test("original equation and system examples satisfy every original condition", () => {
  assert.equal(3 * 5 + 4, 19);
  assert.equal(4 * 6 - 7, 17);
  assert.equal(5 + 7, 12);
  assert.equal(2 * 5 - 7, 3);
  assert.equal(5 + 4, 9);
  assert.equal(5 - 4, 1);
  // Nonzero determinant means each two-line example has exactly one intersection.
  assert.notEqual(1 * -1 - 1 * 2, 0);
  assert.notEqual(1 * -1 - 1 * 1, 0);
});

test("quadratic table examples determine the published coefficients and predictions", () => {
  const f = (x: number) => x ** 2 + 2 * x + 3;
  const g = (x: number) => x ** 2 + 2 * x + 2;
  assert.deepEqual([0, 1, 2].map(f), [3, 6, 11]);
  assert.equal(f(4), 27);
  assert.deepEqual([0, 1, 2].map(g), [2, 5, 10]);
  assert.equal(g(3), 17);
  // The quadratic basis at 0, 1, 2 has determinant -2, so the fit is unique.
  const determinant = 0 * (1 * 1 - 1 * 2) - 0 * (1 * 1 - 1 * 4) + 1 * (1 * 2 - 1 * 4);
  assert.equal(determinant, -2);
});

test("quadratic minimum, roots, and restricted-domain warning agree", () => {
  const f = (x: number) => x ** 2 - 8 * x + 12;
  for (const x of [-100, -3, 0, 2, 4, 5, 6, 12, 100]) assert.equal(f(x), (x - 4) ** 2 - 4);
  assert.equal(f(4), -4);
  assert.equal(f(2), 0);
  assert.equal(f(6), 0);
  assert.equal(f(5), -3);
  // For x >= 5 the squared distance from 4 is at least 1; the boundary is minimal.
  for (const x of [5, 5.01, 6, 10, 100]) assert.ok(f(x) >= -3);
});


test("guide reading, lesson and practice links resolve to existing content", () => {
  assert.equal(STUDY_LINKS.length, EDUCATIONAL_GUIDES.length);
  for (const item of STUDY_LINKS) {
    assert.ok(getGuide(item.guide));
    for (const slug of item.lessons) {
      const lesson = getLesson(slug);
      assert.ok(lesson, slug);
      assert.equal(getLessonHref(lesson), `/learn/${slug}`);
      assert.ok(guidesForLesson(slug).includes(item));
    }
    for (const skill of item.skills) {
      assert.ok(BANK_SKILLS.some(item => item.id === skill));
      const filters = linkedBankFilters(BANK_SKILLS, skill);
      const matches = filterBankCatalog(BANK_QUESTION_SUMMARIES, BANK_SKILLS, EMPTY_BANK_PROGRESS, filters);
      assert.ok(matches.length > 0, skill);
      assert.ok(matches.every(question => question.skillId === skill));
      assert.ok(guidesForSkills([skill]).includes(item));
    }
  }
  assert.deepEqual(guidesForLesson("not-a-lesson"), []);
  assert.deepEqual(guidesForSkills([]), []);
});

test("topic links default safely and preserve review filtering without changing access", () => {
  assert.deepEqual(linkedBankFilters(BANK_SKILLS, "private-id"), defaultBankFilters());
  assert.deepEqual(linkedBankFilters(BANK_SKILLS), defaultBankFilters());
  const filters = linkedBankFilters(BANK_SKILLS, "linear-systems", true);
  assert.deepEqual(filters.selectedSkills, ["linear-systems"]);
  assert.equal(filters.completion, "Bookmarked");
  assert.equal(filterBankCatalog(BANK_QUESTION_SUMMARIES, BANK_SKILLS, EMPTY_BANK_PROGRESS, filters).length, 0);
});

test("guide metadata, authored dates and accessible sections stay consistent", () => {
  for (const guide of EDUCATIONAL_GUIDES) {
    assert.ok(guide.seoTitle.length <= 65, guide.seoTitle);
    assert.match(guide.updated, /^\d{4}-\d{2}-\d{2}$/);
    const ids = [...guide.sections.map(section => section.id), "worked-example", "desmos-steps", "algebra", "methods", "mistakes", "questions", "practice", "keep-learning"];
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(guide.questions.length > 0);
    const entry = sitemap().find(entry => entry.url.endsWith(guideHref(guide)));
    if (process.env.VERCEL_ENV !== "preview" && process.env.VERCEL_ENV !== "development") assert.equal(entry?.lastModified, guide.updated);
  }
  const regression = getGuide("regression")!;
  assert.deepEqual(regression.example.table?.values, [["0", "3"], ["1", "6"], ["2", "11"]]);
  assert.equal(regression.example.rows[0].entry, "y_1~ax_1^2+bx_1+c");
  assert.ok(regression.example.rows.every(row => !row.entry.startsWith("x_1=") && !row.entry.startsWith("y_1=")), "do not redefine table columns");
});

test("additional guide examples agree with their stated results", () => {
  assert.equal(5 * (-22 + 3) - 7 * (-22 + 3), 38);
  assert.deepEqual([0, 2, 4].map(x => 3 * x + 4), [4, 10, 16]);
  assert.deepEqual([-2, 2].map(x => x ** 2), [4, 4]);
  assert.deepEqual([1, 7].map(x => x ** 2 - 8 * x + 12), [5, 5]);
});
