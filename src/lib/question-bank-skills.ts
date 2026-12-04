import type { BankSkill } from "./question-bank-types";

/** The nineteen SAT Math skills, small enough for client code. The question content itself stays server-only. */
export const BANK_SKILLS: BankSkill[] = [
  { id: "linear-one", title: "Linear equations in one variable", domain: "Algebra" },
  { id: "linear-functions", title: "Linear functions", domain: "Algebra" },
  { id: "linear-two", title: "Linear equations in two variables", domain: "Algebra" },
  { id: "linear-systems", title: "Systems of two linear equations", domain: "Algebra" },
  { id: "linear-inequalities", title: "Linear inequalities", domain: "Algebra" },
  { id: "equivalent-expressions", title: "Equivalent expressions", domain: "Advanced Math" },
  { id: "nonlinear-equations", title: "Nonlinear equations and systems", domain: "Advanced Math" },
  { id: "nonlinear-functions", title: "Nonlinear functions", domain: "Advanced Math" },
  { id: "ratios-units", title: "Ratios, rates, proportions, and units", domain: "Problem-Solving and Data Analysis" },
  { id: "percentages", title: "Percentages", domain: "Problem-Solving and Data Analysis" },
  { id: "one-variable-data", title: "One-variable data: center and spread", domain: "Problem-Solving and Data Analysis" },
  { id: "two-variable-data", title: "Two-variable data: models and scatterplots", domain: "Problem-Solving and Data Analysis" },
  { id: "probability", title: "Probability and conditional probability", domain: "Problem-Solving and Data Analysis" },
  { id: "inference", title: "Sample statistics and margin of error", domain: "Problem-Solving and Data Analysis" },
  { id: "statistical-claims", title: "Observational studies and experiments", domain: "Problem-Solving and Data Analysis" },
  { id: "area-volume", title: "Area and volume", domain: "Geometry and Trigonometry" },
  { id: "lines-triangles", title: "Lines, angles, and triangles", domain: "Geometry and Trigonometry" },
  { id: "right-triangle-trig", title: "Right triangles and trigonometry", domain: "Geometry and Trigonometry" },
  { id: "circles", title: "Circles", domain: "Geometry and Trigonometry" },
];
