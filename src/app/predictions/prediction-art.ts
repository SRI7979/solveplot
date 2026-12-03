import type { BankDomain } from "@/lib/question-bank-types";

/** The question bank's four illustration tones, one per SAT Math domain. */
export type PredictionTone = "blue" | "violet" | "teal" | "amber";
export type PredictionArt = { domain: BankDomain; skill?: string; tone: PredictionTone };

const algebra = { domain: "Algebra", tone: "blue" } as const;
const advanced = { domain: "Advanced Math", tone: "violet" } as const;
const data = { domain: "Problem-Solving and Data Analysis", tone: "teal" } as const;
const geometry = { domain: "Geometry and Trigonometry", tone: "amber" } as const;

const TOPIC_ART: Record<string, PredictionArt> = {
  "Linear models": { ...algebra, skill: "linear-functions" },
  "Linear equations": { ...algebra, skill: "linear-one" },
  "Systems": { ...algebra, skill: "linear-systems" },
  "Exponential change": { ...advanced, skill: "nonlinear-functions" },
  "Function shifts": advanced,
  "Quadratic vertices": advanced,
  "Quadratics": { ...advanced, skill: "nonlinear-equations" },
  "Radical equations": { ...advanced, skill: "nonlinear-equations" },
  "Polynomials": { ...advanced, skill: "equivalent-expressions" },
  "Polynomial factors": { ...advanced, skill: "equivalent-expressions" },
  "Unit conversions": { ...data, skill: "ratios-units" },
  "Data analysis": { ...data, skill: "one-variable-data" },
  "Geometry": { ...geometry, skill: "lines-triangles" },
};

/** Illustration and tone for a topic, matching the question bank's cards. */
export function predictionArt(topic: string): PredictionArt {
  return TOPIC_ART[topic] ?? algebra;
}
