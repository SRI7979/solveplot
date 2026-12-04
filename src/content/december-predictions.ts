import { PREDICTION_FORM_ORDER, type PredictionForm, type PredictionQuestion } from "../lib/predictions";
import { ADVANCED } from "./december-advanced";
import { ADVANCED_2 } from "./december-advanced-2";
import { DRILL_1 } from "./december-drill-1";
import { DRILL_2 } from "./december-drill-2";
import { MIXED } from "./december-mixed";
import { MIXED_2 } from "./december-mixed-2";

/**
 * Original SolvePlot questions, written the way the question bank writes them. Each module
 * holds 22 questions in the proportions of a real Math module: 7 Algebra, 7 Advanced Math,
 * 4 Problem-Solving and Data Analysis, and 4 Geometry and Trigonometry.
 */
export const DECEMBER_FORMS: Record<PredictionForm, PredictionQuestion[]> = {
  mixed: MIXED,
  advanced: ADVANCED,
  "mixed-2": MIXED_2,
  "advanced-2": ADVANCED_2,
  "drill-1": DRILL_1,
  "drill-2": DRILL_2,
};

export const DECEMBER_QUESTIONS: PredictionQuestion[] = PREDICTION_FORM_ORDER.flatMap(form => DECEMBER_FORMS[form]);
