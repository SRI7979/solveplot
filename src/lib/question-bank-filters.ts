import type { BankDifficulty, BankQuestionSummary, BankSkill } from "./question-bank-types";
import type { QuestionBankProgress } from "./question-bank-progress";
import { bankRecordedCheckHistory } from "./question-bank-session";

export type BankFilters = {
  selectedSkills: string[];
  difficulties: BankDifficulty[];
  completion: string;
  search: string;
};

export function defaultBankFilters(): BankFilters {
  return { selectedSkills: [], difficulties: [], completion: "All questions", search: "" };
}

/** A public study link selects a real catalog topic, never a question or answer payload. */
export function linkedBankFilters(skills: readonly BankSkill[], skillId?: string, reviewOnly = false): BankFilters {
  return { ...defaultBankFilters(), selectedSkills: skills.some(skill => skill.id === skillId) ? [skillId!] : [], completion: reviewOnly ? "Bookmarked" : "All questions" };
}

export const BANK_DIFFICULTIES: BankDifficulty[] = ["Easy", "Medium", "Hard"];

/** Empty means unrestricted. Each level can be added or removed independently. */
export function toggleBankDifficulty(selected: BankDifficulty[], difficulty: BankDifficulty): BankDifficulty[] {
  return selected.includes(difficulty)
    ? selected.filter(level => level !== difficulty)
    : BANK_DIFFICULTIES.filter(level => level === difficulty || selected.includes(level));
}

/** One union of skill IDs represents whole subjects and partial subjects alike.
 * An empty selection means all subjects; toggling a partial group selects it all. */
export function toggleBankSkills(selected: string[], ids: string[]): string[] {
  if (ids.every(id => selected.includes(id))) return selected.filter(id => !ids.includes(id));
  return [...new Set([...selected, ...ids])];
}

export function bankSelectionState(selected: string[], ids: string[]): boolean | "mixed" {
  const count = ids.filter(id => selected.includes(id)).length;
  return count === 0 ? false : count === ids.length ? true : "mixed";
}

export function filterBankCatalog(catalog: BankQuestionSummary[], skills: BankSkill[], progress: QuestionBankProgress, filters: BankFilters) {
  const query = filters.search.trim().toLowerCase();
  return catalog.filter(q => {
    if (filters.selectedSkills.length && !filters.selectedSkills.includes(q.skillId)) return false;
    if (filters.difficulties.length && !filters.difficulties.includes(q.difficulty)) return false;
    const history = bankRecordedCheckHistory(progress, q.id);
    if (filters.completion === "Unanswered" && history.answered) return false;
    if (filters.completion === "Previously answered" && !history.answered) return false;
    if (filters.completion === "Previously incorrect" && !history.previouslyIncorrect) return false;
    if (filters.completion === "Bookmarked" && !progress.annotations[q.id]?.review) return false;
    const skill = skills.find(skill => skill.id === q.skillId);
    return !query || `${q.title} ${skill?.title ?? ""} ${skill?.domain ?? ""}`.toLowerCase().includes(query);
  });
}

/** Match the catalog's existing answered count: a recorded check, regardless of correctness.
 * Count each current catalog question once, even after multiple attempts. */
export function bankAnsweredCount(catalog: BankQuestionSummary[], progress: QuestionBankProgress) {
  return catalog.filter(q => bankRecordedCheckHistory(progress, q.id).answered).length;
}
