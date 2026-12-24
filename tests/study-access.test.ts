import { test } from "node:test";
import assert from "node:assert/strict";
import {
  studyFeature,
  sharedEditsAllowed,
} from "../src/lib/billing/study-access";
import { planAccess } from "../src/lib/billing/access";
import { routeFeature, tools } from "../src/lib/billing/preview-gates";
const user = "student",
  prefix = "solveplot:user:student:study-v1:";
for (const plan of [undefined, "plus", "monthly", "sat"] as const) {
  test(
    (plan ?? "free") +
      " checks study documents and routes against the same plan",
    () => {
      const access = planAccess({ plan, state: "complimentary", until: null });
      const expected = (level: string) =>
        !!plan && (plan !== "plus" || level === "plus");
      for (const [feature, [level]] of Object.entries(tools))
        assert.equal(
          access.features[feature as keyof typeof tools],
          expected(level),
          feature,
        );
      for (const key of [
        "final-v1-desmos",
        "final-v1-sat",
        "final-v1-english",
        "vocab-set",
        "review-slots",
        "mistake-notes",
        "scores-rush",
        "english-lessons",
      ])
        assert.equal(
          access.features[studyFeature(user, prefix + key)!],
          !!plan,
          key,
        );
      for (const key of [
        "my-cards",
        "scores-sets",
        "scores-challenge",
        "scores-adaptive",
      ])
        assert.equal(
          access.features[studyFeature(user, prefix + key)!],
          expected("monthly"),
          key,
        );
      for (const suffix of [
        "mixed",
        "advanced",
        "mixed-2",
        "advanced-3",
        "mixed-4",
      ])
        assert.equal(
          studyFeature(user, "solveplot:dec-2026:v1:student:" + suffix),
          suffix.includes("-") ? "tests" : undefined,
        );
    },
  );
}
test("single-question review and free edits after downgrade", () => {
  assert.equal(
    routeFeature("/study/sets", new URLSearchParams("question=a&question=b")),
    "sets",
  );
  assert.equal(
    sharedEditsAllowed("lessons", null, '{"central-ideas":{}}'),
    true,
  );
  assert.equal(sharedEditsAllowed("lessons", null, '{"evidence":{}}'), false);
  assert.equal(
    sharedEditsAllowed("retries", null, '{"a":{"due":"2027-01-01"}}'),
    false,
  );
  assert.equal(
    sharedEditsAllowed("retries", null, '{"a":{"note":"Remember"}}'),
    true,
  );
});
