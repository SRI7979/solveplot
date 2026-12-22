import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { build } from "esbuild";
import { LESSONS, type Lesson } from "../src/lib/learn-catalog";
import { getLessonContent } from "../src/lib/lesson-content";
import { getLessonJourney } from "../src/lib/lesson-journeys";
import type { LessonContent } from "../src/lib/lesson-types";
import type { LessonJourney } from "../src/lib/lesson-journey-types";

type ReaderProps = {
  lesson: Lesson;
  content: LessonContent;
  journey: LessonJourney;
  related: Lesson[];
  progressScope: string;
};
type Page = (props: { lesson: Lesson; progressScope: string }) => {
  key: string;
  type: unknown;
  props: ReaderProps;
};
let lessonPage: Page;
let sharedReader: unknown;

// Run the real page and content registries. Only the interactive reader is
// replaced; Next's notFound behavior remains real.
before(async () => {
  const directory = await mkdtemp(join(tmpdir(), "solveplot-lesson-page-"));
  after(() => rm(directory, { recursive: true, force: true }));
  const outfile = resolve(directory, "lesson-page.cjs");
  await build({
    stdin: {
      contents: `export {default as lessonPage} from './src/app/learn/lesson-page';
export {default as sharedReader} from 'test-lesson-reader';`,
      resolveDir: process.cwd(),
      loader: "ts",
    },
    bundle: true,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    outfile,
    plugins: [{
      name: "lesson-reader-boundary",
      setup(builder) {
        builder.onResolve({ filter: /^(\.\/lesson-reader|test-lesson-reader)$/ }, () => ({ path: "reader", namespace: "mock" }));
        builder.onResolve({ filter: /^\.\/sat-lesson-reader$/ }, () => ({ path: "legacy-reader", namespace: "mock" }));
        builder.onLoad({ filter: /.*/, namespace: "mock" }, ({ path }) => ({ contents: `export default function ${path === "reader" ? "LessonReader" : "LegacySatReader"}() { return null; }`, loader: "js" }));
      },
    }],
  });
  ({ lessonPage, sharedReader } = createRequire(import.meta.url)(outfile));
});

for (const path of ["sat", "desmos"] as const) {
  test(`all ${path} lessons use the shared reader with their authored content and scoped identity`, () => {
    const lessons = LESSONS.filter(lesson => lesson.path === path);
    assert.equal(lessons.length, 12);
    for (const lesson of lessons) {
      for (const progressScope of ["guest", "user:lesson-page-test"]) {
        const result = lessonPage({ lesson, progressScope });
        assert.equal(result.type, sharedReader, lesson.slug);
        assert.equal(result.key, lesson.slug, "the reader resets only when the lesson changes");
        assert.equal(result.props.lesson, lesson, "the original lesson includes its ID, path, and metadata");
        assert.equal(result.props.progressScope, progressScope);
        const content = getLessonContent(lesson.slug);
        assert.ok(content);
        assert.deepEqual(result.props.content, content, lesson.slug);
        assert.deepEqual(result.props.journey, getLessonJourney(lesson.slug), "teaching order, answers, and calculator givens are preserved");
        const relatedSlugs = lesson.slug === "circles" ? ["geometry", "graphing-equations"] : content.related;
        assert.deepEqual(result.props.related.map(item => item.slug), relatedSlugs);
      }
    }
  });
}

test("a lesson without authored content still resolves to Next's not-found response", () => {
  const missing: Lesson = { ...LESSONS[0], slug: "not-an-authored-lesson" };
  assert.throws(() => lessonPage({ lesson: missing, progressScope: "guest" }), error =>
    error instanceof Error && "digest" in error && error.digest === "NEXT_HTTP_ERROR_FALLBACK;404");
});
