import type { Solution } from "@/lib/solver-schema";
import type { TutorAnswer } from "@/lib/tutor";
export const LANDING_SOLUTION: Solution = {
  status: "solved",
  question: "3x^2 − 16x + 2 = 0. One solution can be written as (a + sqrt(b))/6, where a and b are integers. What is a + b?",
  choices: [{ label: "A", text: "66" }, { label: "B", text: "132" }, { label: "C", text: "248" }, { label: "D", text: "296" }],
  structure: "A root is given in terms of two unknown integers.",
  trick: "Bracket regression",
  answer: "C) 248",
  method: "desmos",
  why: "Use the graph’s two x-intercepts to fit a and b in the given root form.",
  handMath: null,
  steps: [],
  readAnswer: "Desmos fits a ≈ 16 and b ≈ 232. The question says both are integers, so round the fitted values. Line 3 gives 248, choice C.",
  expressions: [
    { latex: "y=3x^2-16x+2", purpose: "Graph the equation. Click both x-intercepts: (0.128073, 0) and (5.20526, 0)." },
    { latex: "[(a+\\sqrt{b})/6,(a-\\sqrt{b})/6]\\sim[5.20526,0.128073]", purpose: "Match the plus form to the larger root and the minus form to the smaller root. The ~ sign asks Desmos to fit a and b to those two values." },
    { latex: "\\operatorname{round}(a)+\\operatorname{round}(b)", purpose: "Add the two fitted integers. Rounding removes the small error from clicking the intercepts to a limited number of decimal places." },
  ],
  result: { type: "numeric", row: 3, value: 248, listIndex: null, answerFrom: "value", choiceLabel: "C", detail: "Read the sum in line 3.", relatedRows: [2] },
  answerState: null,
  parameters: [],
  conditionType: null,
  distinguishes: null,
  graphBounds: { left: -1, right: 6.4, bottom: -23, top: 10 },
  clarification: null,
};

export const REPLIES: Record<number, TutorAnswer> = {
  1: {
    title: "Reading the x-intercepts",
    meaning: "An x-intercept is a point where the graph crosses the x-axis. At that point y is zero, so its x-coordinate solves the original equation.",
    whyHere: "Line 1 gives the two roots needed in line 2. Click each crossing and copy its x-coordinate.",
    example: null,
    practice: null,
  },
  2: {
    title: "Fitting both unknowns",
    meaning: "The ~ sign tells Desmos to find values of a and b that make the two lists match. There are two unknowns, so both roots are needed.",
    whyHere: "Line 2 matches the plus form to 5.20526 and the minus form to 0.128073. Desmos fits a ≈ 16 and b ≈ 232 together.",
    example: { description: "The fitted values shown by Desmos are:", rows: ["a\\approx16,\\quad b\\approx232"] },
    practice: null,
  },
  3: {
    title: "Rounding the fitted values",
    meaning: "The clicked intercepts have a limited number of decimal places, so the fitted values can be slightly off. The question says a and b are integers.",
    whyHere: "Line 3 rounds each fitted value before adding them. That gives 16 + 232 = 248.",
    example: null,
    practice: null,
  },
};

