import assert from "node:assert/strict";
import test from "node:test";
import { bankPromptParts, bankHighlightRanges, updateBankHighlights, mergeBankHighlightRects } from "../src/lib/question-bank-highlights";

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

test("new highlights belong to the selected occurrence, including partial words", () => {
  const prompt = "first word, second word";
  const marks = updateBankHighlights(prompt, [], [{ start: 20, end: 23 }], true);
  assert.deepEqual(bankPromptParts(prompt, marks).filter(part => part.type === "highlight").map(part => part.value), ["ord"]);
  assert.deepEqual(bankHighlightRanges(prompt, marks), [{ start: 20, end: 23 }]);
});

test("erase removes only the selected middle of a highlight and preserves both ends", () => {
  const prompt = "A long highlighted sentence";
  const marked = updateBankHighlights(prompt, [], [{ start: 0, end: 27 }], true);
  const erased = updateBankHighlights(prompt, marked, [{ start: 7, end: 18 }], false);
  assert.deepEqual(bankHighlightRanges(prompt, erased), [{ start: 0, end: 7 }, { start: 18, end: 27 }]);
  assert.deepEqual(bankHighlightRanges(prompt, updateBankHighlights(prompt, erased, [{ start: 7, end: 18 }], true)), [{ start: 0, end: 27 }]);
});

test("editing legacy annotations preserves notes while allowing position-specific erasing", () => {
  const prompt = "Use the value, then check the value.";
  const marks = updateBankHighlights(prompt, ["value"], [{ start: 8, end: 13 }], false);
  assert.deepEqual(bankHighlightRanges(prompt, marks), [{ start: 30, end: 35 }]);
});

test("prose and math share one selection while formulas remain intact", () => {
  const prompt = "Find $x^2+2x$ now";
  const marks = updateBankHighlights(prompt, [], [{ start: 2, end: 8 }], true);
  assert.equal(bankPromptParts(prompt, marks).find(part => part.type === "math")?.highlighted, true);
  const erased = updateBankHighlights(prompt, marks, [{ start: 5, end: 6 }], false);
  assert.equal(bankPromptParts(prompt, erased).find(part => part.type === "math")?.highlighted, undefined);
  assert.deepEqual(bankHighlightRanges(prompt, erased), [{ start: 2, end: 5 }, { start: 6, end: 8 }]);
});

test("invalid saved offsets are ignored and out-of-bounds selections are clamped", () => {
  assert.deepEqual(bankHighlightRanges("hello", ["@solveplot-highlight:1:x:4", "@solveplot-highlight:1:4:2"]), []);
  assert.deepEqual(bankHighlightRanges("hello", updateBankHighlights("hello", [], [{ start: -4, end: 99 }], true)), [{ start: 0, end: 5 }]);
});

test("highlight rectangles join text and taller formulas without connecting separate lines", () => {
  assert.deepEqual(mergeBankHighlightRects([
    { left: 0, right: 40, top: 5, bottom: 25 },
    { left: 42, right: 80, top: 0, bottom: 30 },
    { left: 80, right: 140, top: 5, bottom: 25 },
    { left: 0, right: 60, top: 38, bottom: 58 },
  ]), [
    { left: 0, right: 140, top: 0, bottom: 30 },
    { left: 0, right: 60, top: 38, bottom: 58 },
  ]);
});
