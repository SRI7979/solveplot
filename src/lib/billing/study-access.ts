import { paidTestPath } from "../predictions";
import type { Feature } from "./preview-gates";

const documents: Record<string, Feature> = {
  "vocab-set": "vocabulary",
  "my-cards": "cards",
  "review-slots": "planner",
  "mistake-notes": "mistakes",
  "scores-rush": "rush",
  "scores-sets": "sets",
  "scores-challenge": "challenge",
  "scores-adaptive": "adaptive",
  "practice-log": "mistakes",
};

export function studyFeature(user: string, name: string): Feature | undefined {
  const prefix = "solveplot:user:" + user + ":study-v1:";
  if (name.startsWith(prefix)) {
    const key = name.slice(prefix.length);
    if (key.startsWith("final-v1-")) return "finals";
    if (key === "english-lessons") return "lessons";
    return Object.hasOwn(documents, key) ? documents[key] : undefined;
  }
  const test = name.replace(/^solveplot-annotations:/, "");
  const form = "solveplot:dec-2026:v1:" + user + ":";
  const question = "solveplot:practice:v1:" + user + ":";
  const notes = "prediction:" + user + ":";
  const query = new URLSearchParams();
  if (test.startsWith(form))
    query.set("test", test.slice(form.length).split(":")[0]);
  else if (test.startsWith(question))
    query.set("question", test.slice(question.length));
  else if (test.startsWith(notes))
    query.set("question", test.slice(notes.length).split(":")[0]);
  return paidTestPath(query) ? "tests" : undefined;
}

// A downgrade must still allow edits to the free lesson and existing notes.
export function sharedEditsAllowed(
  feature: Feature,
  previous: string | null,
  next: string | null,
) {
  const old = JSON.parse(previous ?? "{}") ?? {};
  const value = JSON.parse(next ?? "{}") ?? {};
  if (feature === "lessons")
    return Object.keys(value).every(
      (key) =>
        key === "central-ideas" ||
        JSON.stringify(value[key]) === JSON.stringify(old[key]),
    );
  if (feature === "retries")
    return Object.keys(value).every(
      (key) => !value[key]?.due || value[key].due === old[key]?.due,
    );
  return false;
}
