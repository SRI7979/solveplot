import { BANK_QUESTION_IDS } from "./question-bank-types";
import { getLesson } from "./learn-catalog";
import { LEARNING_UNITS } from "./learning-path";

export const DEFAULT_AUTH_DESTINATION = "/tutor";

/** A timed module, a full two-module section, or one practice question (dec-01 to dec-220). */
const PRACTICE_TEST_TARGET = /^\/(?:practice-tests|predictions)\?(?:test=(?:(?:mixed|advanced)(?:-[234])?|drill-[12])|section=[1-4]|question=dec-(?:0[1-9]|[1-9][0-9]|1[0-9]{2}|2[01][0-9]|220))$/;

// Only public route names and stable question IDs belong in the callback.
// Keep the full practice catalogs and free-form Tutor drafts out of this client-side helper.
const STUDY_PAGES = new Set([
  "/learn/final/desmos", "/learn/final/sat", "/learn/final/english",
  "/plans", "/tutor", "/question-bank?subject=math", "/question-bank?subject=english",
  "/question-bank?subject=english&status=incorrect",
  "/study/rush", "/study/challenge", "/study/sets", "/study/adaptive",
  "/study/sheets", "/study/analysis", "/study/mistakes", "/study/cards",
]);
const READING_IDS = new Set(Array.from({ length: 208 }, (_, i) => "rw" + String(i + 1).padStart(2, "0")));
const STUDY_IDS = new Set([
  ...BANK_QUESTION_IDS,
  ...READING_IDS,
  ...["rush-m-", "challenge-m-", "rrw", "crw"].flatMap(prefix =>
    Array.from({ length: 100 }, (_, i) => prefix + String(i + 1).padStart(3, "0"))),
  ...Array.from({ length: 48 }, (_, i) => "variant-" + i),
  "study-map-scale", "study-print-run", "study-sheet-density", "study-rainfall-range",
  "study-clock-offset", "study-combined-mean", "study-habitat-survey", "study-chorus",
  "study-exhibit-overlap", "study-starting-population", "study-exponential-ratio", "study-transformed-minimum",
  "study-combine-lengths", "study-fourth-power", "study-coefficient", "study-trapezoid",
  "study-wax-casts", "study-open-box", "study-diagonal", "study-complement",
  "study-altitude", "study-wheel", "study-sector", "study-tangent",
]);

function isStudyDestination(path: string) {
  if (STUDY_PAGES.has(path)) return true;
  const setPrefix = "/study/sets?question=";
  if (path.startsWith(setPrefix)) return STUDY_IDS.has(path.slice(setPrefix.length));
  for (const prefix of [
    "/tutor?english=", "/question-bank?subject=english&english=",
    "/question-bank?subject=english&status=incorrect&english=",
  ]) {
    if (path.startsWith(prefix)) return READING_IDS.has(path.slice(prefix.length));
  }
  return false;
}

/** Keep untrusted form/query values from becoming open redirects. */
export function safeAuthRedirect(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_AUTH_DESTINATION;
  if (isStudyDestination(value)) return value;
  if (value === "/solve" || value === "/learn" || value === "/history" || value === "/tricks" || value === "/settings" || value === "/profile") return value;
  if (value === "/practice-tests" || value === "/predictions" || PRACTICE_TEST_TARGET.test(value)) return value;
  if (BANK_QUESTION_IDS.some(id => value === `/question-bank?question=${id}`)) return value;
  if (value === "/question-bank" || value === "/question-bank/analytics" || value === "/question-bank?review=1") return value;
  if (value.startsWith("/learn/") && getLesson(value.slice("/learn/".length))) return value;
  if (LEARNING_UNITS.some((unit) => value === `/learn/checkpoint/${unit.id}`)) return value;
  if (/^\/history\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
    return value;
  }
  return DEFAULT_AUTH_DESTINATION;
}
