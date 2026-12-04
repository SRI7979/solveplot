import { DOMAIN_SHORT, DOMAINS, domainOf } from "./prediction-score";
import {
  MODULE_MINUTES, PREDICTION_FORMS, PREDICTION_FORM_ORDER, PREDICTION_SECTIONS,
  type PredictionForm, type PredictionQuestion, type PredictionSectionId, type PredictionSummary,
} from "./predictions";
import type { BankDifficulty, BankDomain } from "./question-bank-types";

export type PredictionTile = PredictionSummary & { form: PredictionForm };
export type PredictionModule = {
  form: PredictionForm;
  title: string;
  description: string;
  minutes: number;
  ids: string[];
  mix: Record<BankDifficulty, number>;
  /** How many questions come from each of the four SAT Math domains, in the order the real test lists them. */
  domains: { domain: BankDomain; label: string; count: number }[];
  /** 1 or 2 inside a full Math section, null for a stand-alone drill. */
  part: 1 | 2 | null;
  section: PredictionSectionId | null;
};
export type PredictionSectionCard = {
  id: PredictionSectionId;
  title: string;
  description: string;
  forms: [PredictionForm, PredictionForm];
  minutes: number;
  questions: number;
};

/**
 * What the catalog needs, without answer keys or solutions: one tile per practice question
 * (tagged with its timed module), one summary per module, and one card per full section.
 */
export function buildPredictionCatalog(forms: Record<PredictionForm, PredictionQuestion[]>) {
  const tiles: PredictionTile[] = [];
  const modules: PredictionModule[] = [];
  for (const form of PREDICTION_FORM_ORDER) {
    const mix: Record<BankDifficulty, number> = { Easy: 0, Medium: 0, Hard: 0 };
    const byDomain = new Map<BankDomain, number>();
    for (const question of forms[form]) {
      const { id, title, topic, difficulty, skillId } = question;
      tiles.push({ id, title, topic, difficulty, skillId, form });
      mix[difficulty] += 1;
      const domain = domainOf(question);
      byDomain.set(domain, (byDomain.get(domain) ?? 0) + 1);
    }
    modules.push({
      form, ...PREDICTION_FORMS[form], minutes: MODULE_MINUTES, ids: forms[form].map(question => question.id), mix,
      domains: DOMAINS.map(domain => ({ domain, label: DOMAIN_SHORT[domain], count: byDomain.get(domain) ?? 0 })),
    });
  }
  const sections: PredictionSectionCard[] = (Object.keys(PREDICTION_SECTIONS) as PredictionSectionId[]).map(id => {
    const { title, description, modules: pair } = PREDICTION_SECTIONS[id];
    return { id, title, description, forms: [...pair] as [PredictionForm, PredictionForm], minutes: MODULE_MINUTES * 2, questions: pair.reduce((sum, form) => sum + forms[form].length, 0) };
  });
  return { tiles, modules, sections };
}
