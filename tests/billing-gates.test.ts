import { test } from "node:test";
import assert from "node:assert/strict";
import { limit, locked, tools, routeFeature, type Feature } from "../src/lib/billing/preview-gates";
import { fresh, record } from "../src/lib/billing/simulation";
test("preview locks only the selected tier's excluded features", () => {
  for (const feature of Object.keys(tools) as Feature[]) {
    assert.equal(locked(null, feature), false);
    assert.equal(locked(fresh, feature), true);
    assert.equal(
      locked({ ...fresh, plan: "plus" }, feature),
      ![
        "analysis",
        "lessons",
        "advanced",
        "planner",
        "rush",
        "mistakes",
        "tests",
        "finals",
        "vocabulary",
      ].includes(feature),
    );
    for (const plan of ["monthly", "sat"] as const) assert.equal(locked({ ...fresh, plan }, feature), false);
  }
});
test("first lesson per subject and ordinary practice stay open", () => {
  for (const path of [
    "/learn",
    "/learn/linear-equations",
    "/learn/introduction-to-desmos",
    "/learn/english/central-ideas",
    "/study/sheets",
    "/cheat-sheets/modifiers.pdf",
    "/question-bank",
    "/practice-tests",
  ])
    assert.equal(routeFeature(path), undefined);
  assert.equal(routeFeature("/learn/english/inferences"), "lessons");
  assert.equal(routeFeature("/study/sheets/"), undefined);
  assert.equal(routeFeature("/cheat-sheets/solveplot-sat.pdf"), "sheets");
  assert.equal(routeFeature("/cheat-sheets/roots.pdf"), "sheets");
  assert.equal(routeFeature("/study/mistakes"), "mistakes");
  assert.equal(routeFeature("/study/sets"), "sets");
  assert.equal(routeFeature("/study/sets", new URLSearchParams("question=qb-003")), "mistakes");
  assert.equal(routeFeature("/study/rush"), "rush");
  for (const track of ["desmos", "sat", "english"])
    assert.equal(routeFeature("/learn/final/" + track), "finals");
  for (const section of ["1", "2", "3", "4"]) {
    const required = section === "1" ? undefined : "tests";
    assert.equal(routeFeature("/practice-tests", new URLSearchParams({ section })), required);
    assert.equal(
      routeFeature("/login", new URLSearchParams({ next: "/practice-tests?section=" + section })),
      required,
    );
  }
  assert.equal(routeFeature("/study/analysis"), "analysis");
});
test("quota windows release at the boundary and advanced counts toward total", () => {
  const now = 100000000;
  const free = record(fresh, "solves", now);
  assert.equal(limit(free, "solves", now)?.reset, now + 86400000);
  assert.equal(limit(free, "solves", now + 86400000), undefined);
  assert.equal(limit(free, "advanced", now)?.feature, "advanced");
  let state = { ...fresh, plan: "plus" as const } as typeof fresh;
  for (let i = 0; i < 10; i++) state = record(state, "advanced", now);
  assert.equal(limit(state, "advanced", now)?.metric, "advanced");
  assert.equal(limit(state, "replies", now), undefined);
  for (let i = 0; i < 90; i++) state = record(state, "replies", now);
  assert.equal(limit(state, "advanced", now)?.metric, "replies");
  for (const plan of ["monthly", "sat"] as const) {
    assert.equal(limit({ ...state, plan }, "replies", now)?.metric, "rate");
    assert.equal(limit({ ...state, plan }, "replies", now + 60000), undefined);
  }
});

test("module and question links respect the preview tier through sign-in", () => {
  for (const [query, paid] of [
    ["test=mixed", false],
    ["test=advanced", false],
    ["test=drill-1", false],
    ["test=mixed-2", true],
    ["test=advanced-3", true],
    ["test=mixed-4", true],
    ["question=dec-44", false],
    ["question=dec-45", true],
    ["question=dec-88", true],
    ["question=dec-89", false],
    ["question=dec-132", false],
    ["question=dec-133", true],
    ["question=dec-220", true],
  ] as const) {
    for (const path of ["/predictions", "/practice-tests"]) {
      const expected = paid ? "tests" : undefined;
      assert.equal(routeFeature(path, new URLSearchParams(query)), expected);
      assert.equal(routeFeature("/login", new URLSearchParams({ next: path + "?" + query })), expected);
    }
  }
  assert.equal(routeFeature("/study/challenge"), "challenge");
  assert.equal(routeFeature("/study/cards"), "cards");
  assert.equal(routeFeature("/study/adaptive"), "adaptive");
});
test("every preview plan enforces its displayed Solver, Tutor and advanced thresholds", () => {
  const now = 100000000;
  for (const [plan, solves, replies, advanced] of [
    ["free", 1, 3, 0],
    ["plus", 35, 100, 10],
    ["monthly", 100, null, 100],
    ["sat", 100, null, 100],
  ] as const) {
    let state: typeof fresh = { ...fresh, plan };
    for (const [kind, total] of [
      ["solves", solves],
      ["advanced", advanced],
      ["replies", (replies ?? 120) - advanced],
    ] as const) {
      for (let i = 0; i < total; i++) {
        assert.equal(limit(state, kind, now), undefined);
        state = record(state, kind, now - 61000);
      }
      const result = limit(state, kind, now);
      if (!total) assert.equal(result?.feature, "advanced");
      else if (kind === "replies" && replies === null) assert.equal(result, undefined);
      else assert.equal(result?.metric, kind);
    }
  }
});

test("a downgrade above quota waits for the last excess solve to roll off", () => {
  const state = { ...fresh, usage: [10, 20, 30].map((at) => ({ at, kind: "solves" as const })) };
  assert.equal(limit(state, "solves", 100)?.reset, 86400030);
});
