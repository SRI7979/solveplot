import { DESMOS_LESSONS } from "../content/lessons/desmos";
import { SAT_LESSONS } from "../content/lessons/sat";
import type { LessonContent } from "./lesson-types";

// Imported by server pages and the practice handler. Catalog navigation only
// imports the much smaller learn-catalog metadata.
export const LESSON_CONTENT: readonly LessonContent[] = [...DESMOS_LESSONS, ...SAT_LESSONS];

export function getLessonContent(slug: string): LessonContent | null {
  return LESSON_CONTENT.find((lesson) => lesson.slug === slug) ?? null;
}

