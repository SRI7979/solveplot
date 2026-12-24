// Server-side catalog selection. Only send the current activity's questions to the browser.
import { BANK_PREVIEW_ID, BANK_QUESTIONS } from "../content/question-bank";
import { BANK_BATCH_5, challengeMath, rushMath } from "../content/question-bank-batch-5";
import { bankEnglish, challengeEnglish, rushEnglish } from "../content/english-extra";
import { studyMath } from "../content/study-math";
import { mathItem, readingItem, readingItems, variants, type Item, type Tool } from "./study-tools";

const bankOnly = new Set([...BANK_BATCH_5, ...bankEnglish].map((q) => q.id));
const rush = [...rushMath.map(mathItem), ...rushEnglish.map(readingItem)];
const challenge = [...challengeMath.map(mathItem), ...challengeEnglish.map(readingItem)];
const shared = [...studyMath, ...variants()];

export function studyPool(tool: Tool, signedIn: boolean, retryId?: string): Item[] {
  if (tool === "sheets" || tool === "cards") return [];
  // A retry link should reopen just that item, including mode-specific misses.
  if (tool === "sets" && retryId) {
    const retry = rush.find((q) => q.id === retryId) ?? challenge.find((q) => q.id === retryId);
    if (retry) return [retry];
  }
  const special = tool === "challenge" || tool === "rush";
  // Retain older shared items and their attempt history. The three new sets are disjoint.
  const regular = [
    ...BANK_QUESTIONS.filter(
      (q) => (signedIn || q.id === BANK_PREVIEW_ID) && !(special && bankOnly.has(q.id)),
    ).map(mathItem),
    ...readingItems.filter((q) => !special || !bankOnly.has(q.id)),
    ...shared,
  ];
  if (tool === "rush") return [...regular, ...rush];
  if (tool === "challenge") return [...regular.filter((q) => q.difficulty === "Hard"), ...challenge];

  // Reviews must resolve IDs from every mode without adding those items to custom sets.
  if (tool === "analysis" || tool === "mistakes") return [...regular, ...rush, ...challenge];
  return tool === "sets" && retryId ? regular.filter((q) => q.id === retryId) : regular;
}
