import type { BankDomain } from "@/lib/question-bank-types";

export const domainDetails: Record<BankDomain, { title: string; description: string; tone: string }> = {
  "Algebra": { title: "Algebra", description: "Equations, lines, and systems", tone: "blue" },
  "Advanced Math": { title: "Advanced math", description: "Expressions, curves, and functions", tone: "violet" },
  "Problem-Solving and Data Analysis": { title: "Problem-solving & data", description: "Ratios, statistics, and probability", tone: "teal" },
  "Geometry and Trigonometry": { title: "Geometry & trigonometry", description: "Shapes, angles, and measurements", tone: "amber" },
};

export const skillDescriptions: Record<string, string> = {
  "linear-one": "Find the value that makes a linear equation true.",
  "linear-functions": "Connect a straight-line model to the quantities it describes.",
  "linear-two": "Use a relationship between two variables to find a missing value.",
  "linear-systems": "Find the values that satisfy two equations together.",
  "linear-inequalities": "Check which values meet all the stated limits.",
  "equivalent-expressions": "Compare different forms of the same expression.",
  "nonlinear-equations": "Find and compare solutions of nonlinear equations.",
  "nonlinear-functions": "Explore how a nonlinear model changes with its input.",
  "ratios-units": "Use ratios and units to compare quantities.",
  "percentages": "Work with percent changes and original amounts.",
  "one-variable-data": "Use a data set to reason about its center and spread.",
  "two-variable-data": "Connect paired data to a mathematical model.",
  "probability": "Find a probability using the relevant group of outcomes.",
  "inference": "Decide what sample results tell you about a population.",
  "statistical-claims": "Evaluate what a study can and cannot establish.",
  "area-volume": "Connect measurements to the area or volume of a shape.",
  "lines-triangles": "Use angle and side relationships in geometric figures.",
  "right-triangle-trig": "Relate the sides and angles of a right triangle.",
  "circles": "Connect a circle’s equation to its center and radius.",
};
