import type { BankDifficulty } from "./question-bank-types";
import { MODULE_MINUTES, PREDICTION_FORMS, type PredictionForm, type PredictionQuestion, type PredictionSummary } from "./predictions";

export type PredictionTile = PredictionSummary & { form: PredictionForm };
export type PredictionModule = {
  form: PredictionForm;
  title: string;
  description: string;
  minutes: number;
  ids: string[];
  mix: Record<BankDifficulty, number>;
};

const FORM_ORDER: PredictionForm[] = ["mixed", "advanced"];

/**
 * What the catalog needs, without answer keys or solutions: one tile per
 * practice question (tagged with its timed set) and one summary per test.
 */
export function buildPredictionCatalog(forms: Record<PredictionForm, PredictionQuestion[]>) {
  const tiles: PredictionTile[] = [];
  const modules: PredictionModule[] = [];
  for (const form of FORM_ORDER) {
    const mix: Record<BankDifficulty, number> = { Easy: 0, Medium: 0, Hard: 0 };
    for (const { id, title, topic, difficulty } of forms[form]) {
      tiles.push({ id, title, topic, difficulty, form });
      mix[difficulty] += 1;
    }
    modules.push({ form, ...PREDICTION_FORMS[form], minutes: MODULE_MINUTES, ids: forms[form].map(q => q.id), mix });
  }
  return { tiles, modules };
}
