import { candidatesResponse, graphCandidate, paperCandidate } from "./method-fixtures";

// Reconstructed from the user's screenshot, not a captured model response.
export const invariantTarget = "8x^2+18x+8xy+9y+2y^2";
export const invariantCondition = "2x+y=20";
export const mathWrappers = [
  (math: string) => math,
  (math: string) => `$${math}$`,
  (math: string) => `$$${math}$$`,
  (math: string) => `\\(${math}\\)`,
  (math: string) => `\\[${math}\\]`,
];
export const screenshotVariants = mathWrappers.map(wrap =>
  `What is the value of the expression ${wrap(invariantTarget)} when ${wrap(invariantCondition)}?`);
export const expectedInvariantRows = ["2p+q\\sim20", "8p^2+18p+8pq+9q+2q^2"];
export const screenshotDerivative = graphCandidate({
  techniqueId: "derivative-slope", answer: "980", graphBounds: null,
  rows: ["g(x)=8x^2+18x+8x(20-2x)+9(20-2x)+2(20-2x)^2", "g'(x)", "g(0)"].map(latex => ({ latex, slider: null, copiesRow: null })),
  result: { type: "numeric", row: 3, relatedRows: [1, 2], value: 980, listIndex: null, answerFrom: "value", choiceLabel: null, detail: "Read g(0) after checking the derivative is zero" },
});
export const screenshotCandidates = (question: string) => candidatesResponse([
  screenshotDerivative,
  paperCandidate({ techniqueId: "substitution", answer: "980" }),
], { question, preferredTechniqueId: "derivative-slope" });
