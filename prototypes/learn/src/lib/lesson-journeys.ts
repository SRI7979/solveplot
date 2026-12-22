import { DESMOS_JOURNEYS } from "../content/lessons/desmos-journeys";
import { SAT_JOURNEYS } from "../content/lessons/sat-journeys";
import { INTRO_JOURNEY } from "../content/lessons/intro-journey";
import type { LessonJourney } from "./lesson-journey-types";

// Server-side registry. Only the requested lesson crosses the client boundary.
const journeys: Record<string, LessonJourney> = { ...DESMOS_JOURNEYS, ...SAT_JOURNEYS, "introduction-to-desmos": INTRO_JOURNEY };

export function getLessonJourney(slug: string): LessonJourney | null {
  return Object.hasOwn(journeys, slug) ? journeys[slug] : null;
}
