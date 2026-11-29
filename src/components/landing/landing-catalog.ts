import { LESSONS } from "@/lib/learn-catalog";
import { DESMOS_LESSONS } from "@/content/lessons/desmos";
import { SAT_LESSONS } from "@/content/lessons/sat";
import { CHECKPOINTS } from "@/content/lessons/checkpoints";
import { EDUCATIONAL_GUIDES } from "@/content/educational-guides";
import { BANK_QUESTIONS, BANK_SKILLS } from "@/content/question-bank";
import { domainDetails } from "@/app/question-bank/bank-catalog-content";
import type { BankDifficulty, BankDomain } from "@/lib/question-bank-types";

const available = LESSONS.filter(lesson => lesson.status === "available" &&
  [...DESMOS_LESSONS, ...SAT_LESSONS].some(content => content.slug === lesson.slug));
export const LANDING_COUNTS = {
  total: available.length,
  desmos: available.filter(lesson => lesson.path === "desmos").length,
  sat: available.filter(lesson => lesson.path === "sat").length,
  desmosCheckpoints: CHECKPOINTS.filter(checkpoint => checkpoint.path === "desmos").length,
  satCheckpoints: CHECKPOINTS.filter(checkpoint => checkpoint.path === "sat").length,
  guides: EDUCATIONAL_GUIDES.length,
  // Only totals leave this module: question text and answer keys stay on the server.
  bank: {
    questions: BANK_QUESTIONS.length,
    skills: BANK_SKILLS.length,
    desmosSolutions: BANK_QUESTIONS.filter(question => question.solution.kind === "desmos").length,
    domains: (Object.keys(domainDetails) as BankDomain[]).map(domain => ({
      label: domainDetails[domain].title,
      count: BANK_QUESTIONS.filter(question => BANK_SKILLS.find(skill => skill.id === question.skillId)?.domain === domain).length,
    })),
    difficulties: (["Easy", "Medium", "Hard"] as BankDifficulty[]).map(level => ({ label: level, count: BANK_QUESTIONS.filter(question => question.difficulty === level).length })),
  },
};
