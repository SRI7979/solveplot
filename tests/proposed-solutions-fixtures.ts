import { graphCandidate } from "./method-fixtures";
export const proposedQuestion = "(x+a)(4x+28)=4x+28, where a>15. Which are solutions? I. 1-a II. -a III. -7";
export const proposedChoices = ["I and II only", "I and III only", "II and III only", "I, II, and III"].map((text, i) => ({ label: String.fromCharCode(65 + i), text }));
export const proposedVariants = [
  { id: "user-original", question: proposedQuestion, values: [0, 36, 0] },
  { id: "changed-coefficients", question: "(x+b)(3x+18)=2(3x+18), where b>12. Which are solutions? I. 2-b II. -b III. -6", values: [0, 42, 0] },
  { id: "upper-bound", question: "(x+c)(2x-8)=3(2x-8), where c<-5. Which are solutions? I. 3-c II. -c III. 4", values: [0, -12, 0] },
  { id: "different-polynomial", question: "x^2+2ax+a^2=1, where a>2. Which are solutions? I. 1-a II. -a III. -1-a", values: [0, -1, 0] },
];

// Authored reconstruction of the reported workflow, not captured model output.
export function separateGraphs() {
  return graphCandidate({ techniqueId: "graph-each-choice", rows: ["a=16", ...["1-a", "-a", "-7"].flatMap(value => [
    `y=((${value})+a)(4(${value})+28)`, `y=4(${value})+28`,
  ])].map(latex => ({ latex, slider: null, copiesRow: null })), answer: "B) I and III only",
  result: { type: "visual_choice", row: 2, relatedRows: [3, 4, 5, 6, 7], value: null, listIndex: null, answerFrom: "reasoning", choiceLabel: "B", detail: "The first and third pairs overlap; the second pair does not" } });
}
