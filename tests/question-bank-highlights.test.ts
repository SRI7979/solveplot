import assert from "node:assert/strict";
import test from "node:test";
import { bankPromptParts } from "../src/lib/question-bank-highlights";

test("highlighting prose never splits a formula or interprets notes as markup", () => {
  const prompt = "The maximum of $x^2+3x$ is not fixed. Select the maximum.";
  const parts = bankPromptParts(prompt, ["maximum", "x", "<script>"]);
  assert.deepEqual(parts.filter(p => p.type === "math"), [{ type: "math", value: "x^2+3x" }]);
  assert.deepEqual(parts.filter(p => p.type === "highlight").map(p => p.value), ["maximum", "maximum"]);
  assert.equal(bankPromptParts("Use $x$.", ["x"]).some(p => p.type === "highlight"), false);
});

test("overlapping highlights stay ordered and preserve the original text", () => {
  const prompt = "Select the original equation, then the original equation.";
  const parts = bankPromptParts(prompt, ["original", "original equation", "", "original equation"]);
  assert.equal(parts.map(p => p.value).join(""), prompt);
  assert.deepEqual(parts.filter(p => p.type === "highlight").map(p => p.value), ["original equation", "original equation"]);
});

test("a selected formula is highlighted as a whole without altering its LaTeX", () => {
  assert.deepEqual(bankPromptParts("Find $5x+8=43$ first.", ["$5x+8=43$"]), [
    { type: "text", value: "Find " },
    { type: "math", value: "5x+8=43", highlighted: true },
    { type: "text", value: " first." },
  ]);
  assert.deepEqual(bankPromptParts("Read $x^2$.", ["x"]), [
    { type: "text", value: "Read " }, { type: "math", value: "x^2" }, { type: "text", value: "." },
  ]);
});

test("selections that span prose and formulas keep separate safe annotations", () => {
  const parts = bankPromptParts("Use $x$ to find the missing value.", ["Use", "$x$", "to find"]);
  assert.equal(parts.filter(part => part.type === "highlight").length, 2);
  assert.equal(parts.find(part => part.type === "math")?.highlighted, true);
  assert.equal(parts.map(part => part.value).join(""), "Use x to find the missing value.");
});
