/** Learner activity, not a certified exam score. Question text and answer keys never enter this store. */
import { BANK_QUESTION_IDS } from "./question-bank-types";

export type BankCheck = { at: string; answer: string; correct: boolean };
export type BankAttempt = {
  id: string; questionId: string; startedAt: string; updatedAt: string; answer: string; elapsedMs: number;
  firstCheck: BankCheck | null; lastCheck: BankCheck | null; revealedAt: string | null;
  /** Every checked UTC day, including retries between the first and last check.
   * Absent on older snapshots, whose first/last days remain usable. */
  checkedDays?: string[];
};
export type BankAnnotation = {
  note: string; highlights: string[]; review: boolean; updatedAt: string;
  fieldUpdatedAt: { note: string; highlights: string; review: string };
};
export type BankResume = { questionId: string; attemptId: string; updatedAt: string };
export type QuestionBankProgress = {
  version: 1; attempts: Record<string, BankAttempt>; annotations: Record<string, BankAnnotation>;
  resume: BankResume | null; resumeUpdatedAt: string | null;
};
export type BankSyncStatus = "local" | "syncing" | "synced" | "offline" | "setup-required" | "sign-in-required" | "session-only";
export const EMPTY_BANK_PROGRESS: QuestionBankProgress = { version: 1, attempts: {}, annotations: {}, resume: null, resumeUpdatedAt: null };
export const MAX_BANK_PROGRESS_BYTES = 2 * 1024 * 1024;
const MAX_CHECKED_DAYS = 3660;
const TIMER_SYNC_INTERVAL_MS = 15_000;
const questionIds = new Set<string>(BANK_QUESTION_IDS);
const EVENT = "solveplot-question-bank-progress";
const cache = new Map<string, { raw: string | null; value: QuestionBankProgress }>();
const memory = new Map<string, string>();
const unsaved = new Set<string>();
const statuses = new Map<string, BankSyncStatus>();
const active = new Map<string, number>();
const pending = new Map<string, Promise<void>>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const controllers = new Map<string, AbortController>();
const requestPhase = new Map<string, "read" | "write">();
const confirmed = new Set<string>();
const dirty = new Set<string>();

export function bankProgressKey(scope: string) {
  if (!/^(guest|user:[a-zA-Z0-9-]{1,80})$/.test(scope)) throw new Error("Invalid question bank progress scope");
  return `solveplot-question-bank-progress-v1:${scope}`;
}
function object(value: unknown): value is Record<string, unknown> { return Boolean(value && typeof value === "object" && !Array.isArray(value)); }
function date(value: unknown): value is string { return typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value) && value.length <= 35 && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value; }
function id(value: unknown): value is string { return typeof value === "string" && /^[a-zA-Z0-9-]{8,80}$/.test(value) && !["constructor", "prototype"].includes(value); }
function text(value: unknown, max: number): value is string { return typeof value === "string" && value.length <= max; }
function keys(value: Record<string, unknown>, allowed: string[]) { return Object.keys(value).every(key => allowed.includes(key)); }
function check(value: unknown): value is BankCheck {
  return object(value) && keys(value, ["at", "answer", "correct"]) && date(value.at) && text(value.answer, 500) && typeof value.correct === "boolean";
}
function checkedDays(attempt: BankAttempt): string[] {
  return [...new Set([...(attempt.checkedDays ?? []), attempt.firstCheck?.at.slice(0, 10), attempt.lastCheck?.at.slice(0, 10)]
    .filter((day): day is string => Boolean(day)))].sort();
}
// Validated snapshots are JSON trees. Compare directly, retaining canonical
// serialization only for deterministic tie breaking between conflicting edits.
export function sameBankData(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v,i)=>sameBankData(v,b[i]));
  if (!object(a) || !object(b)) return false;
  const fields = Object.keys(a);
  return fields.length === Object.keys(b).length && fields.every(k=>Object.hasOwn(b,k) && sameBankData(a[k],b[k]));
}
export function stableBankJSON(value: unknown): string {
  const canonical = (item: unknown): unknown => Array.isArray(item) ? item.map(canonical) : object(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key => [key, canonical(item[key])])) : item;
  return JSON.stringify(canonical(value));
}
function compareDate(a: string, b: string) { return Date.parse(a) - Date.parse(b) || a.localeCompare(b); }
function newest<T>(a: T, b: T, at: (item: T) => string): T { return compareDate(at(a), at(b)) > 0 ? a : compareDate(at(a), at(b)) < 0 ? b : stableBankJSON(a) >= stableBankJSON(b) ? a : b; }
function earliestCheck(a: BankCheck | null, b: BankCheck | null) { return !a ? b : !b ? a : compareDate(a.at, b.at) < 0 ? a : compareDate(a.at, b.at) > 0 ? b : stableBankJSON(a) <= stableBankJSON(b) ? a : b; }
function firstDate(a: string | null, b: string | null) { return !a ? b : !b ? a : compareDate(a, b) <= 0 ? a : b; }

/** Strict validation is shared by the browser cache and authenticated server boundary. */
export function validateBankProgress(value: unknown, now = Date.now()): QuestionBankProgress | null {
  if (!object(value) || !keys(value, ["version", "attempts", "annotations", "resume", "resumeUpdatedAt"]) || value.version !== 1 || !object(value.attempts) || !object(value.annotations) ||
      !(value.resumeUpdatedAt === null || date(value.resumeUpdatedAt))) return null;
  if (new TextEncoder().encode(JSON.stringify(value)).byteLength > MAX_BANK_PROGRESS_BYTES || Object.keys(value.attempts).length > 5000) return null;
  const dates: string[] = value.resumeUpdatedAt ? [value.resumeUpdatedAt] : [];
  for (const [key, attempt] of Object.entries(value.attempts)) {
    if (!id(key) || !object(attempt) || !keys(attempt, ["id", "questionId", "startedAt", "updatedAt", "answer", "elapsedMs", "firstCheck", "lastCheck", "revealedAt", "checkedDays"]) || attempt.id !== key || typeof attempt.questionId !== "string" || !questionIds.has(attempt.questionId) ||
        !date(attempt.startedAt) || !date(attempt.updatedAt) || Date.parse(attempt.updatedAt) < Date.parse(attempt.startedAt) || !text(attempt.answer, 500) || !Number.isSafeInteger(attempt.elapsedMs) || (attempt.elapsedMs as number) < 0 || (attempt.elapsedMs as number) > 30 * 86400_000 ||
        !(attempt.firstCheck === null || check(attempt.firstCheck)) || !(attempt.lastCheck === null || check(attempt.lastCheck)) || !(attempt.revealedAt === null || date(attempt.revealedAt))) return null;
    if (Boolean(attempt.firstCheck) !== Boolean(attempt.lastCheck)) return null;
    const events = [attempt.firstCheck?.at, attempt.lastCheck?.at, attempt.revealedAt].filter((item): item is string => Boolean(item));
    if (events.some(at => Date.parse(at) < Date.parse(attempt.startedAt as string) || Date.parse(at) > Date.parse(attempt.updatedAt as string)) || (attempt.firstCheck && attempt.lastCheck && Date.parse(attempt.firstCheck.at) > Date.parse(attempt.lastCheck.at))) return null;
    if (attempt.checkedDays !== undefined) {
      const days = attempt.checkedDays;
      if (!Array.isArray(days) || days.length > MAX_CHECKED_DAYS || new Set(days).size !== days.length ||
          days.some(day => typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
            !Number.isFinite(Date.parse(`${day}T00:00:00.000Z`)) || new Date(`${day}T00:00:00.000Z`).toISOString().slice(0, 10) !== day ||
            day < (attempt.startedAt as string).slice(0, 10) || day > (attempt.updatedAt as string).slice(0, 10)) ||
          (days.length > 0 && !attempt.firstCheck) ||
          (attempt.firstCheck && (!days.includes(attempt.firstCheck.at.slice(0, 10)) || !days.includes(attempt.lastCheck!.at.slice(0, 10))))) return null;
    }
    dates.push(attempt.startedAt, attempt.updatedAt, ...events);
  }
  for (const [questionId, annotation] of Object.entries(value.annotations)) {
    if (!questionIds.has(questionId) || !object(annotation) || !keys(annotation, ["note", "highlights", "review", "updatedAt", "fieldUpdatedAt"]) || !text(annotation.note, 10_000) || typeof annotation.review !== "boolean" || !date(annotation.updatedAt) ||
        !Array.isArray(annotation.highlights) || annotation.highlights.length > 50 || !annotation.highlights.every(item => text(item, 1500)) || new Set(annotation.highlights).size !== annotation.highlights.length ||
        !object(annotation.fieldUpdatedAt) || !keys(annotation.fieldUpdatedAt, ["note", "highlights", "review"]) || !["note", "highlights", "review"].every(field => date(annotation.fieldUpdatedAt && (annotation.fieldUpdatedAt as Record<string, unknown>)[field]))) return null;
    const fieldDates = Object.values(annotation.fieldUpdatedAt) as string[];
    if (fieldDates.some(at => Date.parse(at) > Date.parse(annotation.updatedAt as string))) return null;
    dates.push(annotation.updatedAt, ...fieldDates);
  }
  if (value.resume !== null) {
    if (!object(value.resume) || !keys(value.resume, ["questionId", "attemptId", "updatedAt"]) || typeof value.resume.questionId !== "string" || !questionIds.has(value.resume.questionId) || !id(value.resume.attemptId) || !date(value.resume.updatedAt) || value.resume.updatedAt !== value.resumeUpdatedAt) return null;
    const attempt = value.attempts[value.resume.attemptId];
    if (!object(attempt) || attempt.questionId !== value.resume.questionId) return null;
  }
  if (dates.some(at => Date.parse(at) > now + 5 * 60_000)) return null;
  return value as QuestionBankProgress;
}
export function parseBankProgress(raw: string | null): QuestionBankProgress {
  try { return raw && raw.length <= MAX_BANK_PROGRESS_BYTES ? validateBankProgress(JSON.parse(raw)) ?? EMPTY_BANK_PROGRESS : EMPTY_BANK_PROGRESS; }
  catch { return EMPTY_BANK_PROGRESS; }
}

/** Stable attempt IDs make replay idempotent. Independent fields and irreversible learning facts merge separately. */
export function mergeBankProgress(left: QuestionBankProgress, right: QuestionBankProgress): QuestionBankProgress {
  const result: QuestionBankProgress = { ...left, attempts: { ...left.attempts }, annotations: { ...left.annotations } };
  for (const [key, incoming] of Object.entries(right.attempts)) {
    const old = result.attempts[key];
    if (!old) { result.attempts[key] = incoming; continue; }
    if (sameBankData(old, incoming)) continue;
    if (old.questionId !== incoming.questionId || old.startedAt !== incoming.startedAt) {
      result.attempts[key] = stableBankJSON(old) <= stableBankJSON(incoming) ? old : incoming;
      continue;
    }
    result.attempts[key] = { ...newest(old, incoming, item => item.updatedAt), firstCheck: earliestCheck(old.firstCheck, incoming.firstCheck),
      lastCheck: !old.lastCheck ? incoming.lastCheck : !incoming.lastCheck ? old.lastCheck : newest(old.lastCheck, incoming.lastCheck, item => item.at),
      revealedAt: firstDate(old.revealedAt, incoming.revealedAt), elapsedMs: Math.max(old.elapsedMs, incoming.elapsedMs),
      ...((old.checkedDays || incoming.checkedDays) ? { checkedDays: [...new Set([...checkedDays(old), ...checkedDays(incoming)])].sort() } : {}) };
  }
  for (const [questionId, incoming] of Object.entries(right.annotations)) {
    const old = result.annotations[questionId];
    if (!old) { result.annotations[questionId] = incoming; continue; }
    if (sameBankData(old, incoming)) continue;
    const merged = { ...newest(old, incoming, item => item.updatedAt), fieldUpdatedAt: { ...old.fieldUpdatedAt } };
    for (const field of ["note", "highlights", "review"] as const) {
      const order = compareDate(old.fieldUpdatedAt[field], incoming.fieldUpdatedAt[field]);
      const chosen = order > 0 ? old : order < 0 ? incoming : stableBankJSON(old[field]) >= stableBankJSON(incoming[field]) ? old : incoming;
      Object.assign(merged, { [field]: chosen[field] }); merged.fieldUpdatedAt[field] = chosen.fieldUpdatedAt[field];
    }
    result.annotations[questionId] = merged;
  }
  if (right.resumeUpdatedAt && (!left.resumeUpdatedAt || compareDate(right.resumeUpdatedAt, left.resumeUpdatedAt) > 0 || (right.resumeUpdatedAt === left.resumeUpdatedAt && stableBankJSON(right.resume) > stableBankJSON(left.resume)))) {
    result.resume = right.resume; result.resumeUpdatedAt = right.resumeUpdatedAt;
  }
  return result;
}

export function questionAttempt(progress: QuestionBankProgress, questionId: string): BankAttempt | null {
  return Object.values(progress.attempts).filter(item => item.questionId === questionId).reduce<BankAttempt | null>((latest, item) => latest ? newest(latest, item, value => value.startedAt) : item, null);
}
export function studyStreak(days: Set<string>, now = new Date()) {
  let streak = 0;
  const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (!days.has(cursor.toISOString().slice(0, 10))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  while (days.has(cursor.toISOString().slice(0, 10))) { streak++; cursor.setUTCDate(cursor.getUTCDate() - 1); }
  return streak;
}
export function getBankMetrics(progress: QuestionBankProgress, now = new Date()) {
  const firstChecks = new Map<string, BankCheck>(); const reveals = new Map<string, string>(); const days = new Set<string>();
  let attempts = 0, timeMs = 0;
  for (const attempt of Object.values(progress.attempts)) {
    timeMs += attempt.elapsedMs;
    if (attempt.revealedAt) reveals.set(attempt.questionId, firstDate(reveals.get(attempt.questionId) ?? null, attempt.revealedAt)!);
    if (!attempt.firstCheck) continue;
    attempts++; firstChecks.set(attempt.questionId, earliestCheck(firstChecks.get(attempt.questionId) ?? null, attempt.firstCheck)!);
    for (const day of checkedDays(attempt)) days.add(day);
  }
  const correct = [...firstChecks].filter(([questionId, checked]) => checked.correct && (!reveals.has(questionId) || Date.parse(reveals.get(questionId)!) > Date.parse(checked.at))).length;
  const activityDays = [...days].sort();
  const streak = studyStreak(days, now);
  return { attempted: firstChecks.size, correct, accuracy: firstChecks.size ? correct / firstChecks.size * 100 : null,
    reviewCount: Object.values(progress.annotations).filter(item => item.review).length, revealed: reveals.size, attempts, timeMs, streak, activityDays };
}

export function getBankProgress(scope: string): QuestionBankProgress {
  if (typeof window === "undefined") return EMPTY_BANK_PROGRESS;
  const key = bankProgressKey(scope); let raw: string | null;
  try { raw = unsaved.has(key) ? memory.get(key) ?? null : window.localStorage.getItem(key); } catch { raw = memory.get(key) ?? null; }
  const known = cache.get(key); if (known && known.raw === raw) return known.value;
  const local = parseBankProgress(memory.get(key) ?? null), stored = parseBankProgress(raw);
  const value = mergeBankProgress(local, stored);
  if (!validateBankProgress(value)) {
    // Both snapshots may be valid on their own but exceed the shared cap
    // together. Keep this tab's valid work in memory and leave the valid
    // durable snapshot alone instead of writing a payload reload would erase.
    const retained = memory.has(key) ? local : stored, retainedRaw = JSON.stringify(retained);
    memory.set(key, retainedRaw); unsaved.add(key); statuses.set(scope, "local");
    cache.set(key, { raw: retainedRaw, value: retained });
    return retained;
  }
  cache.set(key, { raw, value }); return value;
}
function emit() { if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT)); }
function status(scope: string, value: BankSyncStatus) { if (statuses.get(scope) !== value) { statuses.set(scope, value); emit(); } }
export function getBankSyncStatus(scope: string): BankSyncStatus {
  const key = bankProgressKey(scope), state = statuses.get(scope) ?? "local";
  return unsaved.has(key) && state !== "synced" && state !== "syncing" ? "session-only" : state;
}
function clearScheduledSync(scope: string) {
  const old = timers.get(scope); if (old) clearTimeout(old);
  timers.delete(scope);
}
function schedule(scope: string, delay = 650, preserveExisting = false) {
  if (!scope.startsWith("user:") || !active.get(scope)) return;
  if (preserveExisting && timers.has(scope)) return;
  clearScheduledSync(scope);
  timers.set(scope, setTimeout(() => { timers.delete(scope); void syncBankProgress(scope); }, delay));
}
function save(scope: string, value: QuestionBankProgress, sync: boolean | "timer" = true) {
  if (typeof window === "undefined") return;
  const key = bankProgressKey(scope), previous = getBankProgress(scope);
  const merged = mergeBankProgress(previous, value), raw = JSON.stringify(merged);
  if (sameBankData(previous, merged)) return;
  if (!validateBankProgress(merged)) throw new Error("Question bank progress could not be saved.");
  memory.set(key, raw);
  try { window.localStorage.setItem(key, raw); unsaved.delete(key); } catch { unsaved.add(key); }
  cache.set(key, { raw, value: merged });
  if (sync && scope.startsWith("user:")) { dirty.add(scope); statuses.set(scope, active.get(scope) ? "syncing" : "local"); }
  emit(); if (sync) schedule(scope, sync === "timer" ? TIMER_SYNC_INTERVAL_MS : 650, sync === "timer");
}
function timestampAfter(...values: Array<string | null | undefined>) {
  return new Date(Math.max(Date.now(), ...values.filter((value): value is string => Boolean(value)).map(value => Date.parse(value) + 1))).toISOString();
}
function canWrite(scope: string, questionId: string) {
  bankProgressKey(scope); return questionIds.has(questionId) && (scope !== "guest" || questionId === BANK_QUESTION_IDS[0]);
}
export function startBankAttempt(scope: string, questionId: string): string {
  if (!canWrite(scope, questionId)) throw new Error("Sign in to practice this question.");
  const progress = getBankProgress(scope), at = timestampAfter(questionAttempt(progress, questionId)?.startedAt, progress.resumeUpdatedAt), attemptId = globalThis.crypto.randomUUID();
  const attempt: BankAttempt = { id: attemptId, questionId, startedAt: at, updatedAt: at, answer: "", elapsedMs: 0, firstCheck: null, lastCheck: null, revealedAt: null, checkedDays: [] };
  save(scope, { ...progress, attempts: { ...progress.attempts, [attemptId]: attempt }, resume: { questionId, attemptId, updatedAt: at }, resumeUpdatedAt: at });
  return attemptId;
}
/** Opening an unfinished question resumes its answer and timer, even after a reload.
 * A completed or revealed attempt stays in analytics; choosing practice again starts fresh. */
export function resumeOrStartBankAttempt(scope: string, questionId: string): string {
  if (!canWrite(scope, questionId)) throw new Error("Sign in to practice this question.");
  const latest = questionAttempt(getBankProgress(scope), questionId);
  if (latest && !latest.lastCheck?.correct && !latest.revealedAt) {
    saveBankResume(scope, { questionId, attemptId: latest.id });
    return latest.id;
  }
  return startBankAttempt(scope, questionId);
}
export function updateBankAttempt(scope: string, attemptId: string, patch: { answer?: string; checked?: boolean; correct?: boolean; revealed?: boolean; elapsedMs?: number }) {
  const progress = getBankProgress(scope), old = progress.attempts[attemptId];
  if (!old || !canWrite(scope, old.questionId)) return;
  const answer = patch.answer === undefined ? old.answer : patch.answer.slice(0, 500);
  const elapsedMs = patch.elapsedMs === undefined ? old.elapsedMs : Math.min(30 * 86400_000, Math.max(old.elapsedMs, Math.floor(patch.elapsedMs)));
  if (!Number.isFinite(elapsedMs)) return;
  if (answer === old.answer && elapsedMs === old.elapsedMs && !(patch.checked && typeof patch.correct === "boolean") && !(patch.revealed && !old.revealedAt)) return;
  const at = timestampAfter(old.updatedAt), checked = patch.checked && typeof patch.correct === "boolean" ? { at, answer, correct: patch.correct } : null;
  const days = checked ? [...new Set([...checkedDays(old), checked.at.slice(0, 10)])].sort() : old.checkedDays;
  const attempt: BankAttempt = { ...old, answer, elapsedMs, updatedAt: at, firstCheck: old.firstCheck ?? checked,
    lastCheck: checked ?? old.lastCheck, revealedAt: old.revealedAt ?? (patch.revealed ? at : null),
    ...(days ? { checkedDays: days } : {}) };
  const timerOnly = answer === old.answer && !checked && !(patch.revealed && !old.revealedAt);
  save(scope, { ...progress, attempts: { ...progress.attempts, [attemptId]: attempt } }, timerOnly ? "timer" : true);
}
export function saveBankAnnotation(scope: string, questionId: string, patch: { note?: string; highlights?: string[]; review?: boolean }) {
  if (!canWrite(scope, questionId)) return;
  const progress = getBankProgress(scope), previous = progress.annotations[questionId], at = timestampAfter(previous?.updatedAt);
  const baseline = "1970-01-01T00:00:00.000Z";
  const old: BankAnnotation = previous ?? { note: "", highlights: [], review: false, updatedAt: at, fieldUpdatedAt: { note: baseline, highlights: baseline, review: baseline } };
  const value = { ...old, updatedAt: at, fieldUpdatedAt: { ...old.fieldUpdatedAt } }; let changed = false;
  if (patch.note !== undefined && patch.note !== old.note) { value.note = patch.note.slice(0, 10_000); value.fieldUpdatedAt.note = at; changed = true; }
  if (patch.highlights !== undefined) { const highlights = [...new Set(patch.highlights.map(item => item.slice(0, 1500)))].slice(0, 50); if (stableBankJSON(highlights) !== stableBankJSON(old.highlights)) { value.highlights = highlights; value.fieldUpdatedAt.highlights = at; changed = true; } }
  if (patch.review !== undefined && patch.review !== old.review) { value.review = patch.review; value.fieldUpdatedAt.review = at; changed = true; }
  if (changed) save(scope, { ...progress, annotations: { ...progress.annotations, [questionId]: value } });
}
export function saveBankResume(scope: string, value: { questionId: string; attemptId: string } | null) {
  const progress = getBankProgress(scope), at = timestampAfter(progress.resumeUpdatedAt);
  if (value && (!canWrite(scope, value.questionId) || progress.attempts[value.attemptId]?.questionId !== value.questionId)) return;
  save(scope, { ...progress, resume: value ? { ...value, updatedAt: at } : null, resumeUpdatedAt: at });
}

async function failureStatus(response: Response): Promise<BankSyncStatus> {
  if (response.status === 401) return "sign-in-required";
  const detail = await response.json().catch(() => ({})) as { kind?: string };
  return detail.kind === "account_changed" ? "sign-in-required" : detail.kind === "setup_required" ? "setup-required" : "offline";
}

/** One shared sync per account. Always merge responses with the *current* local snapshot. */
export async function syncBankProgress(scope: string): Promise<void> {
  bankProgressKey(scope);
  if (scope === "guest" || typeof window === "undefined") return;
  const existing = pending.get(scope);
  if (existing) {
    if (controllers.get(scope)?.signal.aborted) { await existing; if (pending.get(scope) === existing) pending.delete(scope); return syncBankProgress(scope); }
    return existing;
  }
  const controller = new AbortController(); controllers.set(scope, controller); requestPhase.set(scope, "read");
  const expectedUser = scope.slice(5);
  const headers = { "Content-Type": "application/json", "X-SolvePlot-Account": expectedUser };
  const work = (async () => {
    status(scope, "syncing");
    try {
      // POST already merges against the latest revision and returns the combined snapshot.
      if (!dirty.has(scope) || !confirmed.has(scope)) {
        const response = await fetch("/api/question-bank/progress", { credentials: "same-origin", cache: "no-store", headers, signal: controller.signal });
        if (!response.ok) { status(scope, await failureStatus(response)); return; }
        const payload = await response.json() as { userId?: unknown; progress?: unknown };
        if (controller.signal.aborted) return;
        if (payload.userId !== expectedUser) { status(scope, "sign-in-required"); return; }
        const remote = validateBankProgress(payload.progress);
        if (!remote) { status(scope, "offline"); return; }
        confirmed.add(scope);
        save(scope, remote, false);
        const sent = getBankProgress(scope);
        if (sameBankData(sent, remote)) { dirty.delete(scope); clearScheduledSync(scope); status(scope, "synced"); return; }
      }
      const sent = getBankProgress(scope);
      const body = JSON.stringify({ progress: sent });
      requestPhase.set(scope, "write");
      const posted = await fetch("/api/question-bank/progress", { method: "POST", credentials: "same-origin", cache: "no-store", headers, body,
        keepalive: new TextEncoder().encode(body).byteLength < 60_000, signal: controller.signal });
      if (!posted.ok) { status(scope, await failureStatus(posted)); return; }
      const stored = await posted.json() as { userId?: unknown; progress?: unknown };
      if (controller.signal.aborted) return;
      if (stored.userId !== expectedUser) { status(scope, "sign-in-required"); return; }
      const accepted = validateBankProgress(stored.progress);
      if (!accepted) { status(scope, "offline"); return; }
      save(scope, accepted, false);
      const merged = getBankProgress(scope);
      const caughtUp = sameBankData(merged, accepted);
      if (caughtUp) { dirty.delete(scope); clearScheduledSync(scope); status(scope, "synced"); }
      else if (dirty.has(scope)) { status(scope, "syncing"); schedule(scope, TIMER_SYNC_INTERVAL_MS, true); }
    } catch { if (!controller.signal.aborted) status(scope, "offline"); }
    finally { if (controllers.get(scope) === controller) { controllers.delete(scope); requestPhase.delete(scope); } }
  })();
  pending.set(scope, work);
  try { await work; } finally { if (pending.get(scope) === work) pending.delete(scope); }
}

/** Best-effort final write. Server-side merge makes this safe without another GET.
 * Used on navigation/pagehide; never calls an AI service or reports success before acknowledgment.
 */
export async function flushBankProgress(scope: string): Promise<void> {
  bankProgressKey(scope);
  if (typeof window === "undefined" || scope === "guest" || !dirty.has(scope)) return;
  const expectedUser = scope.slice(5);
  const body = JSON.stringify({ progress: getBankProgress(scope) });
  // The browser caps keepalive bodies at 64 KiB. Larger drafts stay safely local
  // and use ordinary sync next time the learner opens the question bank.
  if (new TextEncoder().encode(body).byteLength >= 60_000) { status(scope, "local"); return; }
  try {
    const response = await fetch("/api/question-bank/progress", { method: "POST", credentials: "same-origin", cache: "no-store", keepalive: true,
      headers: { "Content-Type": "application/json", "X-SolvePlot-Account": expectedUser }, body });
    if (!response.ok) { status(scope, await failureStatus(response)); return; }
    const stored = await response.json() as { userId?: unknown; progress?: unknown };
    if (stored.userId !== expectedUser) { status(scope, "sign-in-required"); return; }
    const accepted = validateBankProgress(stored.progress);
    if (!accepted) { status(scope, "offline"); return; }
    save(scope, accepted, false);
    const merged = getBankProgress(scope);
    if (sameBankData(merged, accepted)) { dirty.delete(scope); clearScheduledSync(scope); status(scope, "synced"); }
    else if (dirty.has(scope)) { status(scope, "syncing"); schedule(scope, TIMER_SYNC_INTERVAL_MS, true); }
  } catch { status(scope, "offline"); }
}

/** Mounting a signed-in question bank view enables sync; no guest or background model requests occur. */
export function startBankSync(scope: string) {
  bankProgressKey(scope);
  if (typeof window === "undefined" || scope === "guest") return () => {};
  active.set(scope, (active.get(scope) ?? 0) + 1);
  if (active.get(scope) === 1) void syncBankProgress(scope);
  const refresh = () => schedule(scope, 0);
  const storage = (event: StorageEvent) => { if (!event.key || event.key === bankProgressKey(scope)) schedule(scope); };
  const flush = () => queueMicrotask(() => { void flushBankProgress(scope); });
  window.addEventListener("online", refresh); window.addEventListener("focus", refresh); window.addEventListener("storage", storage); window.addEventListener("pagehide", flush);
  return () => {
    window.removeEventListener("online", refresh); window.removeEventListener("focus", refresh); window.removeEventListener("storage", storage); window.removeEventListener("pagehide", flush);
    const count = Math.max(0, (active.get(scope) ?? 1) - 1); active.set(scope, count);
    if (!count) {
      clearScheduledSync(scope);
      if (requestPhase.get(scope) === "read") controllers.get(scope)?.abort();
      // Run after the player's own cleanup has persisted its final slide/answer.
      flush();
    }
  };
}

export function subscribeBankProgress(listener: () => void) {
  // Merge the previous tab snapshot before notifying React. Two tabs may each
  // write a different question before either receives the other's storage event.
  const storage = (event: StorageEvent) => {
    if (!event.key?.startsWith("solveplot-question-bank-progress-v1:")) return;
    const scope = event.key.slice("solveplot-question-bank-progress-v1:".length);
    if (!/^(guest|user:[a-zA-Z0-9-]{1,80})$/.test(scope)) return;
    const key = bankProgressKey(scope), previous = mergeBankProgress(cache.get(key)?.value ?? EMPTY_BANK_PROGRESS, parseBankProgress(memory.get(key) ?? null));
    let raw: string | null;
    try { raw = window.localStorage.getItem(key); } catch { raw = event.newValue; }
    const incoming = parseBankProgress(raw), merged = mergeBankProgress(previous, incoming), serialized = JSON.stringify(merged);
    if (!validateBankProgress(merged)) {
      const retained = validateBankProgress(previous) ? previous : incoming;
      const retainedRaw = JSON.stringify(retained);
      memory.set(key, retainedRaw); unsaved.add(key); statuses.set(scope, "local");
      cache.set(key, { raw: retainedRaw, value: retained });
      listener();
      return;
    }
    memory.set(key, serialized);
    if (!sameBankData(merged, incoming)) {
      try { window.localStorage.setItem(key, serialized); unsaved.delete(key); raw = serialized; } catch { unsaved.add(key); }
    }
    if (scope.startsWith("user:") && (!sameBankData(merged, previous) || !sameBankData(merged, incoming))) {
      dirty.add(scope); statuses.set(scope, active.get(scope) ? "syncing" : "local"); schedule(scope);
    }
    cache.set(key, { raw: unsaved.has(key) ? serialized : raw, value: merged });
    listener();
  };
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", storage);
  return () => { window.removeEventListener(EVENT, listener); window.removeEventListener("storage", storage); };
}
