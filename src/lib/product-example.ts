import type { Solution } from "./solver-schema";

/** Fictional sample, checked by substitution: (-1, 6) and (7, 22).
 * Shared by the recording and interactive example; never a live model result. */
export const INTERSECTION_EXAMPLE: Solution = {
  status: "solved", question: "y = x² − 4x + 1\ny = 2x + 8\nWhat is the positive x-coordinate of an intersection?",
  choices: null, answer: "7", method: "desmos", trick: "Graph both equations", structure: "Two equations sharing the same x- and y-coordinates",
  why: "Graph both equations as given. An intersection lies on both graphs, so its coordinates satisfy both equations.",
  handMath: null, steps: [], clarification: null, parameters: [], conditionType: null, distinguishes: null,
  expressions: [
    { latex: "y=x^2-4x+1", purpose: "Enter the first equation as written to graph the parabola." },
    { latex: "y=2x+8", purpose: "Enter the second equation, then click the intersection to the right of the y-axis." },
  ],
  graphBounds: { left: -3, right: 9, bottom: -6, top: 32 },
  readAnswer: "The point is (7, 22). The question asks for the x-coordinate, so the answer is 7.",
  answerState: null, result: { type: "intersection", row: 1, relatedRows: [2], value: 7, listIndex: null, answerFrom: "value", choiceLabel: null, detail: "the positive intersection's x-coordinate" },
};
