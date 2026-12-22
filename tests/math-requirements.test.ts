import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMathRequirements } from "../src/lib/math-requirements";

test("splits standard math disclosures without losing math or sentence content", () => {
  const text = "Concepts: The slopes agree. Check the intercepts too. Manual algebra: Isolate $y$ in $ax+y=c$. Manual calculations: None. Student actions: Copy $x_1$ and $y_1$. Desmos: Fits $a$ and $c$.";
  assert.deepEqual(parseMathRequirements(text), [
    { kind: "concepts", text: "The slopes agree. Check the intercepts too." },
    { kind: "algebra", text: "Isolate $y$ in $ax+y=c$." },
    { kind: "calculations", text: "None." },
    { kind: "actions", text: "Copy $x_1$ and $y_1$." },
    { kind: "desmos", text: "Fits $a$ and $c$." },
  ]);
});

test("preserves legacy prose, unlabeled introductions, and repeated sections", () => {
  assert.deepEqual(parseMathRequirements("Recognize the formula, then enter the givens."), [{ kind: "notes", text: "Recognize the formula, then enter the givens." }]);
  assert.deepEqual(parseMathRequirements("Use exact values.\nConcepts: A line.\nConcepts: Two points. Desmos: Draws the line."), [
    { kind: "notes", text: "Use exact values." }, { kind: "concepts", text: "A line." },
    { kind: "concepts", text: "Two points." }, { kind: "desmos", text: "Draws the line." },
  ]);
  assert.deepEqual(parseMathRequirements("   "), []);
});

test("missing or empty fields never become a false None claim", () => {
  assert.deepEqual(parseMathRequirements("manual algebra: None, except interpreting the graph. Desmos:"), [
    { kind: "algebra", text: "None, except interpreting the graph." }, { kind: "desmos", text: "" },
  ]);
});
