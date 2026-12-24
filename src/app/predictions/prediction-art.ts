import type { PredictionForm } from "@/lib/predictions";
import { BANK_SKILLS } from "@/lib/question-bank-skills";
import type { BankDomain } from "@/lib/question-bank-types";

/** The question bank's four illustration tones, one per SAT Math domain. */
export type PredictionTone = "blue" | "violet" | "teal" | "amber";
export type PredictionArt = { domain: BankDomain; skill: string; tone: PredictionTone };

const TONE: Record<BankDomain, PredictionTone> = {
  Algebra: "blue",
  "Advanced Math": "violet",
  "Problem-Solving and Data Analysis": "teal",
  "Geometry and Trigonometry": "amber",
};
const BY_SKILL = new Map(BANK_SKILLS.map(skill => [skill.id, skill]));

/** Illustration and tone for a question's skill, matching the question bank's cards. */
export function predictionArt(skillId: string): PredictionArt {
  const skill = BY_SKILL.get(skillId) ?? BANK_SKILLS[0];
  return { domain: skill.domain, skill: skill.id, tone: TONE[skill.domain] };
}

export const DOMAIN_TONE = TONE;

/** One illustration per module, so each card and intro has its own look. */
export const FORM_ART: Record<PredictionForm, PredictionArt> = {
  mixed: predictionArt("linear-systems"),
  advanced: predictionArt("nonlinear-functions"),
  "mixed-2": predictionArt("percentages"),
  "advanced-2": predictionArt("circles"),
  "drill-1": predictionArt("linear-functions"),
  "mixed-3": predictionArt("linear-functions"),
  "advanced-3": predictionArt("circles"),
  "mixed-4": predictionArt("one-variable-data"),
  "advanced-4": predictionArt("nonlinear-equations"),
  "drill-2": predictionArt("equivalent-expressions"),
};
