import assert from "node:assert/strict";
import { mock, test, type TestContext } from "node:test";
import { EMPTY_BANK_PROGRESS, bankProgressKey, flushBankProgress, getBankMetrics, getBankProgress, getBankSyncStatus, mergeBankProgress, parseBankProgress,
  questionAttempt, resumeOrStartBankAttempt, saveBankAnnotation, saveBankResume, stableBankJSON, startBankAttempt, startBankSync, subscribeBankProgress, syncBankProgress, updateBankAttempt, validateBankProgress,
  type BankAttempt, type QuestionBankProgress } from "../src/lib/question-bank-progress";

const time = (day: number, second = 0) => new Date(Date.UTC(2026, 9, day, 12, 0, second)).toISOString();
const empty = (): QuestionBankProgress => ({ ...EMPTY_BANK_PROGRESS, attempts: {}, annotations: {} });
function attempt(id = "attempt-one", questionId = "qb-001", changes: Partial<BankAttempt> = {}): BankAttempt {
  return { id, questionId, startedAt: time(1), updatedAt: time(1, 1), answer: "7", elapsedMs: 1000, firstCheck: null, lastCheck: null, revealedAt: null, ...changes };
}
function progress(item = attempt()): QuestionBankProgress { return { ...empty(), attempts: { [item.id]: item } }; }
function browser(t: TestContext) {
  const old = Object.getOwnPropertyDescriptor(globalThis, "window"), storage = new Map<string, string>();
  Object.defineProperty(globalThis, "window", { configurable: true, value: Object.assign(new EventTarget(), { localStorage: {
    getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value),
  } }) });
  t.after(() => { mock.restoreAll(); if (old) Object.defineProperty(globalThis, "window", old); else Reflect.deleteProperty(globalThis, "window"); });
  return storage;
}

test("bank storage isolates accounts and guests; preview writes cannot access the rest of the bank", t => {
  browser(t);
  const id = startBankAttempt("user:bank-alice", "qb-002");
  updateBankAttempt("user:bank-alice", id, { answer: "A", elapsedMs: 12_345 });
  saveBankAnnotation("user:bank-alice", "qb-002", { note: "Read the coordinate", highlights: ["larger root"], review: true });
  assert.equal(getBankProgress("user:bank-alice").attempts[id].answer, "A");
  assert.equal(getBankProgress("user:bank-alice").resume?.attemptId, id);
  assert.equal(getBankProgress("user:bank-bob").attempts[id], undefined);
  assert.equal(getBankProgress("guest").attempts[id], undefined);
  assert.throws(() => startBankAttempt("guest", "qb-002"), /Sign in/);
  const preview = startBankAttempt("guest", "qb-001");
  assert.ok(getBankProgress("guest").attempts[preview]);
  assert.throws(() => bankProgressKey("user:../alice"));
});

test("first-check accuracy is separate from retries and previously revealed solutions; replays do not duplicate analytics", () => {
  const make = (id: string, questionId: string, day: number, correct: boolean, revealedAt: string | null = null) => attempt(id, questionId, {
    startedAt: time(day), updatedAt: time(day, 3), firstCheck: { at: time(day, 2), answer: "7", correct }, lastCheck: { at: time(day, 2), answer: "7", correct }, revealedAt,
  });
  const items = [make("attempt-wrong", "qb-001", 1, false), make("attempt-retry", "qb-001", 2, true), make("attempt-clean", "qb-002", 3, true),
    make("attempt-assisted", "qb-003", 3, true, time(3, 1)), attempt("attempt-opened", "qb-004"),
    attempt("attempt-reveal", "qb-005", { revealedAt: time(1, 1) }), make("attempt-later", "qb-005", 3, true)];
  const data = { ...empty(), attempts: Object.fromEntries(items.map(item => [item.id, item])) };
  const result = getBankMetrics(data, new Date(time(3)));
  assert.equal(result.attempted, 4); assert.equal(result.correct, 1); assert.equal(result.accuracy, 25);
  assert.equal(result.revealed, 2); assert.equal(result.attempts, 5); assert.equal(result.streak, 3);
  assert.deepEqual(result, getBankMetrics(mergeBankProgress(data, data), new Date(time(3))));
  assert.equal(getBankMetrics(empty()).accuracy, null);
});

test("checking a resumed question on three UTC days preserves every study day and the original first try", t => {
  browser(t);
  let clock = Date.parse(time(1));
  mock.method(Date, "now", () => clock);
  const scope = "user:bank-daily-retry", id = startBankAttempt(scope, "qb-001");
  for (let day = 1; day <= 3; day++) {
    clock = Date.parse(time(day, 1));
    updateBankAttempt(scope, id, { answer: day === 3 ? "7" : "1", checked: true, correct: day === 3 });
  }
  const saved = getBankProgress(scope), item = saved.attempts[id];
  assert.deepEqual(item.checkedDays, ["2026-10-01", "2026-10-02", "2026-10-03"]);
  assert.equal(item.firstCheck?.correct, false);
  const metrics = getBankMetrics(saved, new Date(time(3)));
  assert.equal(metrics.streak, 3);
  assert.equal(metrics.attempted, 1);
  assert.equal(metrics.accuracy, 0);
  assert.deepEqual(metrics.activityDays, item.checkedDays);
  assert.deepEqual(getBankMetrics(mergeBankProgress(saved, saved), new Date(time(3))), metrics);
});

test("activity and streaks use UTC days consistently across a timezone change and daylight saving", () => {
  const checks = ["2026-10-31T23:30:00.000Z", "2026-11-01T05:30:00.000Z", "2026-11-01T06:30:00.000Z"];
  const data = progress(attempt("attempt-dst", "qb-001", {
    startedAt: checks[0], updatedAt: checks[2],
    firstCheck: { at: checks[0], answer: "1", correct: false },
    lastCheck: { at: checks[2], answer: "7", correct: true },
    checkedDays: ["2026-10-31", "2026-11-01"],
  }));
  const beforeTravel = getBankMetrics(data, new Date("2026-11-01T01:30:00-05:00"));
  const afterTravel = getBankMetrics(data, new Date("2026-11-01T15:30:00+09:00"));
  assert.deepEqual(beforeTravel, afterTravel);
  assert.equal(beforeTravel.streak, 2);
  assert.deepEqual(beforeTravel.activityDays, ["2026-10-31", "2026-11-01"]);
  assert.equal(beforeTravel.attempted, 1, "repeated local 1:30 AM does not duplicate a question or day");
});

test("checked-day history merges across devices and older snapshots without dropping intermediate days", () => {
  const first = { at: time(1, 1), answer: "1", correct: false };
  const make = (day: number, days?: string[]) => progress(attempt("attempt-days", "qb-001", {
    updatedAt: time(day, 1), firstCheck: first, lastCheck: { at: time(day, 1), answer: "1", correct: false },
    ...(days ? { checkedDays: days } : {}),
  }));
  const legacy = make(1), left = make(2, ["2026-10-01", "2026-10-02"]), right = make(3, ["2026-10-01", "2026-10-03"]);
  assert.ok(validateBankProgress(legacy), "older snapshots need no migration");
  const merged = mergeBankProgress(mergeBankProgress(legacy, left), right);
  assert.ok(validateBankProgress(merged));
  assert.deepEqual(merged.attempts["attempt-days"].checkedDays, ["2026-10-01", "2026-10-02", "2026-10-03"]);
  assert.equal(stableBankJSON(merged), stableBankJSON(mergeBankProgress(right, mergeBankProgress(left, legacy))));
  assert.equal(getBankMetrics(merged, new Date(time(3))).streak, 3);
  for (const days of [["2026-09-30"], ["2026-10-04"], ["2026-02-30"], ["2026-10-01", "2026-10-01"], Array(3661).fill("2026-10-01")]) {
    assert.equal(validateBankProgress(make(3, days)), null);
  }
});

test("attempt facts and independent annotation fields converge across devices without restoring cleared notes or resume", t => {
  browser(t);
  saveBankAnnotation("user:note-device", "qb-001", { note: "Keep units" });
  saveBankAnnotation("user:review-device", "qb-001", { review: true, highlights: ["minutes"] });
  const left = getBankProgress("user:note-device"), right = getBankProgress("user:review-device");
  const merged = mergeBankProgress(left, right);
  assert.equal(merged.annotations["qb-001"].note, "Keep units"); assert.equal(merged.annotations["qb-001"].review, true);
  assert.deepEqual(merged.annotations["qb-001"].highlights, ["minutes"]);
  assert.equal(stableBankJSON(merged), stableBankJSON(mergeBankProgress(right, left)));
  saveBankAnnotation("user:note-device", "qb-001", { note: "" });
  assert.equal(mergeBankProgress(merged, getBankProgress("user:note-device")).annotations["qb-001"].note, "");
  const id = startBankAttempt("user:resume-device", "qb-002"), before = getBankProgress("user:resume-device");
  saveBankResume("user:resume-device", null);
  assert.equal(mergeBankProgress(getBankProgress("user:resume-device"), before).resume, null);
  const old = attempt(id, "qb-002", { firstCheck: { at: time(1, 1), answer: "3", correct: false }, lastCheck: { at: time(1, 1), answer: "3", correct: false } });
  const newer = { ...old, updatedAt: time(1, 3), answer: "7", revealedAt: time(1, 2), elapsedMs: 5000, lastCheck: { at: time(1, 3), answer: "7", correct: true } };
  const both = mergeBankProgress(progress(old), progress(newer));
  assert.equal(both.attempts[id].firstCheck?.correct, false); assert.equal(both.attempts[id].lastCheck?.correct, true);
  assert.equal(both.attempts[id].revealedAt, time(1, 2)); assert.equal(both.attempts[id].elapsedMs, 5000);
  assert.equal(stableBankJSON(both), stableBankJSON(mergeBankProgress(progress(newer), progress(old))));
  assert.equal(stableBankJSON(both), stableBankJSON(mergeBankProgress(both, progress(old))));
});

test("bank validation rejects unknown IDs, impossible chronology, excessive notes, future dates, and injected fields", () => {
  assert.ok(validateBankProgress(progress()));
  for (const bad of [null, [], { ...empty(), userId: "another" }, progress(attempt("attempt-one", "qb-999")),
    progress(attempt("attempt-one", "qb-001", { elapsedMs: -1 })), progress(attempt("attempt-one", "qb-001", { firstCheck: { at: time(1), answer: "7", correct: true } })),
    progress(attempt("attempt-one", "qb-001", { updatedAt: new Date(Date.now() + 600_000).toISOString() })),
    { ...progress(), resume: { questionId: "qb-002", attemptId: "attempt-one", updatedAt: time(1) }, resumeUpdatedAt: time(1) },
    { ...progress(), attempts: { "attempt-one": { ...attempt(), admin: true } } }]) assert.equal(validateBankProgress(bad), null);
  assert.deepEqual(parseBankProgress("broken-json"), EMPTY_BANK_PROGRESS);
});

test("equal-time field merges are associative and an unrelated edit cannot change the note winner", () => {
  const at = time(1), later = time(2), baseline = "1970-01-01T00:00:00.000Z";
  const make = (note: string, highlights: string[], highlightTime: string): QuestionBankProgress => ({ ...empty(), annotations: { "qb-001": {
    note, highlights, review: false, updatedAt: highlightTime === later ? later : at,
    fieldUpdatedAt: { note: at, highlights: highlightTime, review: baseline },
  } } });
  const a = make("alpha", ["z"], at), b = make("beta", [], baseline), c = make("alpha", ["a"], later);
  const left = mergeBankProgress(mergeBankProgress(a, b), c), right = mergeBankProgress(a, mergeBankProgress(b, c));
  assert.equal(stableBankJSON(left), stableBankJSON(right));
  assert.equal(left.annotations["qb-001"].note, "beta");
  assert.deepEqual(left.annotations["qb-001"].highlights, ["a"]);
  assert.equal(stableBankJSON(left), stableBankJSON(mergeBankProgress(left, a)));
});

test("repeated updates keep first check immutable, reveal sticky, timer monotonic, and latest attempt resumable", t => {
  browser(t);
  const scope = "user:bank-facts", id = startBankAttempt(scope, "qb-001");
  updateBankAttempt(scope, id, { answer: "3", checked: true, correct: false, elapsedMs: 5000 });
  updateBankAttempt(scope, id, { revealed: true });
  updateBankAttempt(scope, id, { answer: "7", checked: true, correct: true, revealed: false, elapsedMs: 1000 });
  const item = getBankProgress(scope).attempts[id];
  assert.equal(item.firstCheck?.answer, "3"); assert.equal(item.lastCheck?.answer, "7");
  assert.ok(item.revealedAt); assert.equal(item.elapsedMs, 5000);
  const retry = startBankAttempt(scope, "qb-001");
  assert.equal(questionAttempt(getBankProgress(scope), "qb-001")?.id, retry);
  assert.equal(getBankMetrics(getBankProgress(scope)).correct, 0);
});

test("reopening unfinished practice restores the same saved timer and answer without another analytics attempt", t => {
  const storage = browser(t), scope = "user:bank-resume-after-reload";
  // Begin from a durable snapshot, as a fresh page does after navigation/reload.
  const saved = attempt("unfinished-reload", "qb-001", { answer: "3", elapsedMs: 57_000 });
  storage.set(bankProgressKey(scope), JSON.stringify(progress(saved)));
  assert.equal(resumeOrStartBankAttempt(scope, "qb-001"), saved.id);
  assert.equal(getBankProgress(scope).attempts[saved.id].elapsedMs, 57_000);
  assert.equal(getBankProgress(scope).attempts[saved.id].answer, "3");
  updateBankAttempt(scope, saved.id, { answer: "3", checked: true, correct: false, elapsedMs: 60_000 });
  assert.equal(resumeOrStartBankAttempt(scope, "qb-001"), saved.id, "an incorrect check remains unfinished");
  assert.equal(Object.keys(getBankProgress(scope).attempts).length, 1);
  assert.equal(getBankMetrics(getBankProgress(scope)).attempts, 1);
  assert.equal(getBankProgress(scope).resume?.attemptId, saved.id);
});

test("fresh practice after a correct check or reveal retains the old attempt; explicit resume can still review it", t => {
  browser(t);
  for (const finish of ["correct", "reveal"] as const) {
    const scope = `user:bank-finish-${finish}`, oldId = resumeOrStartBankAttempt(scope, "qb-001");
    updateBankAttempt(scope, oldId, { answer: "7", elapsedMs: 57_000, ...(finish === "correct" ? { checked: true, correct: true } : { revealed: true }) });
    const newId = resumeOrStartBankAttempt(scope, "qb-001");
    assert.notEqual(newId, oldId);
    const saved = getBankProgress(scope);
    assert.equal(saved.attempts[oldId].elapsedMs, 57_000);
    assert.equal(saved.attempts[newId].elapsedMs, 0);
    assert.equal(saved.attempts[newId].answer, "");
    saveBankResume(scope, { questionId: "qb-001", attemptId: oldId });
    assert.equal(getBankProgress(scope).resume?.attemptId, oldId, "Continue can reopen a revealed/finished attempt without replacing it");
    assert.equal(getBankProgress(scope).attempts[oldId].elapsedMs, 57_000);
  }
});

test("resume uses only the latest attempt for that question and preserves guest/account boundaries", t => {
  browser(t);
  const scope = "user:bank-latest-retry", older = startBankAttempt(scope, "qb-001");
  updateBankAttempt(scope, older, { elapsedMs: 6000 });
  const latest = startBankAttempt(scope, "qb-001");
  updateBankAttempt(scope, latest, { answer: "7", checked: true, correct: true, elapsedMs: 4000 });
  const next = resumeOrStartBankAttempt(scope, "qb-001");
  assert.notEqual(next, older, "never resume an abandoned older attempt ahead of the latest practice");
  assert.notEqual(next, latest);
  assert.equal(resumeOrStartBankAttempt(scope, "qb-001"), next);
  assert.throws(() => resumeOrStartBankAttempt("guest", "qb-002"), /Sign in/);
  const other = resumeOrStartBankAttempt("user:bank-resume-other", "qb-001");
  assert.notEqual(other, next);
});

test("storage events merge independent tab writes and notify subscribers", t => {
  const storage = browser(t), scope = "user:bank-tabs";
  const localId = startBankAttempt(scope, "qb-001"); let updates = 0;
  const unsubscribe = subscribeBankProgress(() => updates++);
  const other = progress(attempt("attempt-other", "qb-002")), key = bankProgressKey(scope);
  storage.set(key, JSON.stringify(other));
  const event = new Event("storage"); Object.assign(event, { key, newValue: JSON.stringify(other) }); window.dispatchEvent(event);
  assert.ok(getBankProgress(scope).attempts[localId]); assert.ok(getBankProgress(scope).attempts["attempt-other"]);
  assert.ok(parseBankProgress(storage.get(key)!).attempts[localId], "merged history is durable, not just in memory");
  assert.equal(updates, 1); unsubscribe();
});

test("two valid tab histories that exceed the combined cap never persist an unreadable snapshot", t => {
  const storage = browser(t), scope = "user:bank-capacity", key = bankProgressKey(scope);
  const many = (prefix: string): QuestionBankProgress => ({ ...empty(), attempts: Object.fromEntries(Array.from({ length: 2600 }, (_, i) => {
    const item = attempt(`${prefix}-${i.toString().padStart(4, "0")}`);
    return [item.id, item];
  })) });
  const local = many("local-attempt"), incoming = many("remote-attempt");
  assert.ok(validateBankProgress(local)); assert.ok(validateBankProgress(incoming));
  storage.set(key, JSON.stringify(local));
  assert.equal(Object.keys(getBankProgress(scope).attempts).length, 2600);
  const unsubscribe = subscribeBankProgress(() => {});
  const incomingRaw = JSON.stringify(incoming);
  storage.set(key, incomingRaw);
  const event = new Event("storage"); Object.assign(event, { key, newValue: incomingRaw }); window.dispatchEvent(event);
  assert.equal(storage.get(key), incomingRaw, "leave the last valid durable snapshot intact");
  assert.equal(Object.keys(parseBankProgress(storage.get(key)!).attempts).length, 2600, "a reload must not discard every attempt");
  assert.ok(getBankProgress(scope).attempts["local-attempt-0000"], "this tab retains its unsynced work in memory");
  assert.equal(getBankSyncStatus(scope), "session-only");
  unsubscribe();
});

test("guests never sync; an account change prevents uploading old account data", async t => {
  browser(t); let calls = 0;
  mock.method(globalThis, "fetch", async () => { calls++; return Response.json({ userId: "different", progress: empty() }); });
  await syncBankProgress("guest"); assert.equal(calls, 0);
  startBankAttempt("user:bank-old", "qb-001"); await syncBankProgress("user:bank-old");
  assert.equal(calls, 1); assert.equal(getBankSyncStatus("user:bank-old"), "sign-in-required");
});

test("slow sync responses preserve in-flight typing and distinguish missing setup, offline, and session-only saves", async t => {
  browser(t); const scope = "user:bank-sync-race", id = startBankAttempt(scope, "qb-001");
  let releaseRead!: (response: Response) => void, releaseWrite!: (response: Response) => void;
  let sent: QuestionBankProgress | null = null; const posting = Promise.withResolvers<void>();
  mock.method(globalThis, "fetch", async (_url: unknown, init?: RequestInit) => {
    assert.equal((init?.headers as Record<string, string>)["X-SolvePlot-Account"], "bank-sync-race");
    if (init?.method !== "POST") return new Promise<Response>(resolve => { releaseRead = resolve; });
    sent = JSON.parse(String(init.body)).progress; posting.resolve(); return new Promise<Response>(resolve => { releaseWrite = resolve; });
  });
  const work = syncBankProgress(scope); updateBankAttempt(scope, id, { answer: "3" });
  releaseRead(Response.json({ userId: "bank-sync-race", progress: empty() })); await posting.promise;
  updateBankAttempt(scope, id, { answer: "7" }); releaseWrite(Response.json({ userId: "bank-sync-race", progress: sent })); await work;
  assert.equal(getBankProgress(scope).attempts[id].answer, "7"); assert.equal(getBankSyncStatus(scope), "syncing");
  mock.restoreAll(); mock.method(globalThis, "fetch", async () => Response.json({ kind: "setup_required" }, { status: 503 }));
  await syncBankProgress(scope); assert.equal(getBankSyncStatus(scope), "setup-required");
  mock.restoreAll(); mock.method(globalThis, "fetch", async () => { throw new Error("offline"); });
  await syncBankProgress(scope); assert.equal(getBankSyncStatus(scope), "offline");
  mock.method(window.localStorage, "setItem", () => { throw new Error("blocked"); });
  const preview = startBankAttempt("guest", "qb-001"); updateBankAttempt("guest", preview, { answer: "7" });
  assert.equal(getBankProgress("guest").attempts[preview].answer, "7"); assert.equal(getBankSyncStatus("guest"), "session-only");
});

test("leaving the bank flushes the latest timer/answer after player cleanup", async t => {
  browser(t); const scope = "user:bank-exit", posted = Promise.withResolvers<QuestionBankProgress>();
  mock.method(globalThis, "fetch", async (_url: unknown, init?: RequestInit) => {
    if (init?.method !== "POST") return Response.json({ userId: "bank-exit", progress: empty() });
    const data = JSON.parse(String(init.body)).progress; assert.equal(init.keepalive, true); posted.resolve(data);
    return Response.json({ userId: "bank-exit", progress: data });
  });
  const stop = startBankSync(scope); await syncBankProgress(scope);
  const id = startBankAttempt(scope, "qb-001"); stop(); updateBankAttempt(scope, id, { answer: "7", elapsedMs: 12000 });
  assert.equal((await posted.promise).attempts[id].elapsedMs, 12000);
  await flushBankProgress(scope); await new Promise(resolve => setTimeout(resolve, 0));
});

test("active timer updates sync in batches, while answers and the final exit still save promptly", async t => {
  browser(t); const scope = "user:bank-timer-batch";
  let remote = empty(), requests = 0;
  mock.method(globalThis, "fetch", async (_url: unknown, init?: RequestInit) => {
    requests++;
    if (init?.method === "POST") remote = JSON.parse(String(init.body)).progress;
    return Response.json({ userId: "bank-timer-batch", progress: remote });
  });
  const stop = startBankSync(scope); await syncBankProgress(scope);
  const id = startBankAttempt(scope, "qb-001"); await syncBankProgress(scope);
  requests = 0;
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: Date.now() });
  t.after(() => t.mock.timers.reset());
  for (let second = 1; second <= 14; second++) {
    updateBankAttempt(scope, id, { elapsedMs: second * 1000 });
    t.mock.timers.tick(1000);
  }
  assert.equal(requests, 0, "one-second stopwatch ticks must not issue cloud requests");
  updateBankAttempt(scope, id, { elapsedMs: 15_000 });
  t.mock.timers.tick(1000); await syncBankProgress(scope);
  assert.equal(requests, 2, "one read/write batch carries fifteen seconds of local timer updates");
  assert.equal(remote.attempts[id].elapsedMs, 15_000);

  requests = 0;
  updateBankAttempt(scope, id, { elapsedMs: 16_000 });
  updateBankAttempt(scope, id, { answer: "7" });
  t.mock.timers.tick(650); await syncBankProgress(scope);
  assert.equal(requests, 2, "an answer preempts the slower timer-only batch");
  assert.equal(remote.attempts[id].answer, "7");

  updateBankAttempt(scope, id, { elapsedMs: 17_000 });
  stop();
  await flushBankProgress(scope);
  assert.equal(remote.attempts[id].elapsedMs, 17_000, "leaving flushes the last tick without waiting fifteen seconds");
});
