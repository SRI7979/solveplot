import { graphCandidate, paperCandidate } from "./method-fixtures";

/** User screenshot transcription, not an API capture or an agent-authored question. */
export const rootProductScreenshotQuestion = "32x²+(8a+5b)x+(20a+12b)=0. In the given equation, a and b are positive constants. The product of the solutions to the given equation is k(5a+3b), where k is a constant. What is the value of k?";

/** Authored reconstruction of the screenshot rows, deliberately reporting zero burden. */
export function screenshotIdentityCandidate() {
  return graphCandidate({
    techniqueId: "identity-regression",
    rows: ["a=100", "b=100", "x_1=[1...5]", "32x_1^2+(8a+5b)x_1+(20a+12b)~32(x_1-u)(x_1-v)", "uv/(5a+3b)"].map(latex => ({ latex, slider: null, copiesRow: null })),
    answer: "1/8",
    result: { type: "numeric", row: 5, relatedRows: [4], value: 0.125, listIndex: null, answerFrom: "value", choiceLabel: null, detail: "The fitted roots' product divided by the stated factor" },
  });
}

export function rootProductPaperCandidate() {
  return paperCandidate({
    answer: "1/8",
    result: { type: "written", row: null, relatedRows: [], value: null, listIndex: null, answerFrom: "reasoning", choiceLabel: null, detail: "The root product is (20a+12b)/32=(5a+3b)/8, so k=1/8" },
  });
}

/** Changed coefficients and labels are agent-authored controls, not new user examples. */
export const rootProductVariants = [
  { id: "changed-leading-and-constant", question: rootProductScreenshotQuestion.replace("32x", "48x").replace("20a+12b", "30a+18b"), value: 0.125 },
  { id: "different-answer", question: rootProductScreenshotQuestion.replace("32x", "16x").replace("20a+12b", "24a+40b").replace("5a+3b", "3a+5b"), value: 0.5 },
  { id: "different-parameter-and-target-labels", question: rootProductScreenshotQuestion
    .replaceAll("8a+5b", "8c+5d").replaceAll("20a+12b", "20c+12d")
    .replaceAll("5a+3b", "5c+3d").replace("a and b", "c and d")
    .replace(/\bk\b/g, "r"), value: 0.125 },
];
