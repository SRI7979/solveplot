import { LESSONS } from "./learn-catalog";
import { LEARNING_UNITS } from "./learning-path";

type LessonCompletion = { answered: number; assisted: number; total: number; completedAt: string };
type CheckpointCompletion = { correct: number; total: number; completedAt: string };
export type LearningProgress = {
  lessons: Record<string, LessonCompletion>;
  checkpoints: Record<string, CheckpointCompletion>;
};
export const EMPTY_LEARNING_PROGRESS: LearningProgress = { lessons: {}, checkpoints: {} };
const lessonIds = new Set<string>(LESSONS.map((lesson) => lesson.slug));
const checkpointIds = new Set<string>(LEARNING_UNITS.map((unit) => unit.id));
const EVENT = "solveplot-learning-progress";
const cache = new Map<string, { raw: string | null; value: LearningProgress }>();
const memory = new Map<string, string>();
const unsaved = new Set<string>();

export function learningProgressKey(scope: string) {
  if (!/^(guest|user:[a-zA-Z0-9-]{1,80})$/.test(scope)) throw new Error("Invalid learning progress scope");
  return `solveplot-learning-progress-v1:${scope}`;
}

function count(value: unknown): value is number { return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 30; }
function object(value: unknown): value is Record<string, unknown> { return Boolean(value && typeof value === "object" && !Array.isArray(value)); }
function timestamp(value: unknown): value is string { return typeof value === "string" && Number.isFinite(Date.parse(value)); }

/** Only recognized completion records survive malformed or old device data. */
export function parseLearningProgress(raw: string | null): LearningProgress {
  try {
    const input: unknown = JSON.parse(raw ?? "null");
    if (!object(input)) return EMPTY_LEARNING_PROGRESS;
    const result: LearningProgress = { lessons: {}, checkpoints: {} };
    if (object(input.lessons)) for (const [id, entry] of Object.entries(input.lessons)) {
      if (lessonIds.has(id) && object(entry) && count(entry.answered) && count(entry.assisted) && count(entry.total) && entry.total > 0 && entry.answered + entry.assisted === entry.total && timestamp(entry.completedAt)) {
        result.lessons[id] = { answered: entry.answered, assisted: entry.assisted, total: entry.total, completedAt: entry.completedAt };
      }
    }
    if (object(input.checkpoints)) for (const [id, entry] of Object.entries(input.checkpoints)) {
      if (checkpointIds.has(id) && object(entry) && count(entry.correct) && entry.total === 4 && entry.correct <= entry.total && timestamp(entry.completedAt)) {
        result.checkpoints[id] = { correct: entry.correct, total: entry.total, completedAt: entry.completedAt };
      }
    }
    return result;
  } catch { return EMPTY_LEARNING_PROGRESS; }
}

export function getLearningProgress(scope: string): LearningProgress {
  if (typeof window === "undefined") return EMPTY_LEARNING_PROGRESS;
  const key = learningProgressKey(scope);
  let raw: string | null;
  try { raw = unsaved.has(key) ? memory.get(key) ?? null : window.localStorage.getItem(key); } catch { raw = memory.get(key) ?? null; }
  const known = cache.get(key);
  if (known && known.raw === raw) return known.value;
  const value = parseLearningProgress(raw);
  cache.set(key, { raw, value });
  return value;
}

function save(scope: string, value: LearningProgress) {
  if (typeof window === "undefined") return;
  const key = learningProgressKey(scope);
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try { window.localStorage.setItem(key, raw); unsaved.delete(key); } catch { unsaved.add(key); }
  cache.set(key, { raw, value });
  window.dispatchEvent(new Event(EVENT));
}

export function recordLessonCompletion(scope: string, id: string, result: Omit<LessonCompletion, "completedAt">) {
  if (!lessonIds.has(id) || !count(result.answered) || !count(result.assisted) || !count(result.total) || result.total < 1 || result.answered + result.assisted !== result.total) return;
  const previous = getLearningProgress(scope);
  const known = previous.lessons[id];
  if (known && known.answered >= result.answered && known.total === result.total) return;
  save(scope, { ...previous, lessons: { ...previous.lessons, [id]: { ...result, completedAt: new Date().toISOString() } } });
}

export function recordCheckpointCompletion(scope: string, id: string, result: Omit<CheckpointCompletion, "completedAt">) {
  if (!checkpointIds.has(id) || !count(result.correct) || result.total !== 4 || result.correct > result.total) return;
  const previous = getLearningProgress(scope);
  if (previous.checkpoints[id]?.correct >= result.correct) return;
  save(scope, { ...previous, checkpoints: { ...previous.checkpoints, [id]: { ...result, completedAt: new Date().toISOString() } } });
}

export function subscribeLearningProgress(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => { window.removeEventListener(EVENT, listener); window.removeEventListener("storage", listener); };
}
