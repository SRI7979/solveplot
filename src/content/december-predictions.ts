import { PREDICTION_FORM_ORDER, type PredictionForm, type PredictionQuestion } from "../lib/predictions";
import { MIXED_3, ADVANCED_3, MIXED_4, ADVANCED_4 } from "./practice-modules";
import { ADVANCED } from "./december-advanced";
import { ADVANCED_2 } from "./december-advanced-2";
import { DRILL_1 } from "./december-drill-1";
import { DRILL_2 } from "./december-drill-2";
import { MIXED } from "./december-mixed";
import { MIXED_2 } from "./december-mixed-2";

/**
 * Original SolvePlot questions, written the way the question bank writes them. Each module
 * holds 22 questions across the four Math domains. Keep the original order for saved attempts.
 */
export const DECEMBER_FORMS: Record<PredictionForm, PredictionQuestion[]> = {
  mixed: MIXED,
  advanced: ADVANCED,
  "mixed-2": MIXED_2,
  "advanced-2": ADVANCED_2,
  "drill-1": DRILL_1,
  "drill-2": DRILL_2,
  "mixed-3": MIXED_3,
  "advanced-3": ADVANCED_3,
  "mixed-4": MIXED_4,
  "advanced-4": ADVANCED_4,
};

export const DECEMBER_QUESTIONS: PredictionQuestion[] = PREDICTION_FORM_ORDER.flatMap(form => DECEMBER_FORMS[form]);
