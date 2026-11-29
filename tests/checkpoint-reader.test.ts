import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { CHECKPOINTS } from "../src/lib/learn-checkpoints";
import type { Checkpoint } from "../src/lib/learn-checkpoint-types";
import type { LessonJourney } from "../src/lib/lesson-journey-types";

type SessionProps = {
  sessionId: string;
  title: string;
  path: Checkpoint["path"];
  progressScope: string;
  checkpoint: boolean;
  next: null;
  journey: LessonJourney;
};
type Reader = (props: { checkpoint: Checkpoint; progressScope: string }) => {
  type: unknown;
  props: SessionProps;
};
let reader: Reader;
let legacySatReader: Reader;
let sharedSession: unknown;

// Exercise the real adapters. Only the interactive session boundary is mocked;
// content, progress identity, and path must reach that shared component intact.
before(async () => {
  const directory = await mkdtemp(join(tmpdir(), "solveplot-checkpoint-reader-"));
  after(() => rm(directory, { recursive: true, force: true }));
  const outfile = resolve(directory, "reader.mjs");
  await build({
    stdin: {
      contents: `export {default as reader} from './src/app/learn/checkpoint-reader';
export {default as legacySatReader} from './src/app/learn/sat-checkpoint-reader';
export {LearningSession as sharedSession} from 'test-learning-session';`,
      resolveDir: process.cwd(),
      loader: "ts",
    },
    bundle: true,
    platform: "node",
    format: "esm",
    jsx: "automatic",
    outfile,
    plugins: [{
      name: "learning-session-boundary",
      setup(builder) {
        builder.onResolve({ filter: /^(\.\/lesson-reader|test-learning-session)$/ }, () => ({ path: "session", namespace: "mock" }));
        builder.onLoad({ filter: /.*/, namespace: "mock" }, () => ({ contents: "export function LearningSession() { return null; }", loader: "js" }));
      },
    }],
  });
  ({ reader, legacySatReader, sharedSession } = await import(pathToFileURL(outfile).href));
});

test("SAT and Desmos checkpoints use the same session with their original checks and calculator givens", () => {
  for (const checkpoint of CHECKPOINTS) {
    const result = reader({ checkpoint, progressScope: "user:checkpoint-test" });
    assert.equal(result.type, sharedSession, checkpoint.id);
    const props = result.props;
    assert.equal(props.sessionId, checkpoint.id);
    assert.equal(props.title, checkpoint.title);
    assert.equal(props.path, checkpoint.path, "the session uses this for its path-specific return link");
    assert.equal(props.progressScope, "user:checkpoint-test");
    assert.equal(props.checkpoint, true, "completion must remain checkpoint progress, not lesson progress");
    assert.equal(props.next, null, "checkpoint completion returns to its own lesson catalog");
    assert.equal(props.journey.prerequisite, checkpoint.description);
    assert.deepEqual(props.journey.slides, checkpoint.questions.map(question => ({ ...question, phase: "Check" })));
  }
});

test("the legacy SAT checkpoint entry delegates to the shared adapter and preserves guest scope", () => {
  assert.equal(legacySatReader, reader);
  const checkpoint = CHECKPOINTS.find(item => item.path === "sat")!;
  const result = legacySatReader({ checkpoint, progressScope: "guest" });
  assert.equal(result.type, sharedSession);
  assert.equal(result.props.progressScope, "guest");
  assert.equal(result.props.path, "sat");
});
