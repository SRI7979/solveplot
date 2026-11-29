import assert from "node:assert/strict";
import { test } from "node:test";
import { createBankProgressHandlers, type BankProgressStore, type StoredBankProgress } from "../src/lib/question-bank-progress-handler";
import { EMPTY_BANK_PROGRESS, type QuestionBankProgress } from "../src/lib/question-bank-progress";

const now = new Date().toISOString();
const progress = (questionId = "qb-001"): QuestionBankProgress => {
  const id = `attempt-${questionId}`;
  return { ...EMPTY_BANK_PROGRESS, attempts: { [id]: { id, questionId, startedAt: now, updatedAt: now, answer: "7", elapsedMs: 1000,
    firstCheck: { at: now, answer: "7", correct: true }, lastCheck: { at: now, answer: "7", correct: true }, revealedAt: null } } };
};
function store(): BankProgressStore & { data: Map<string, StoredBankProgress>; writes: number } {
  return { data: new Map(), writes: 0,
    async read(userId) { return this.data.get(userId) ?? null; },
    async create(userId, value) { if (this.data.has(userId)) return false; this.data.set(userId, { progress: value, revision: 1 }); this.writes++; return true; },
    async replace(userId, revision, value) { if (this.data.get(userId)?.revision !== revision) return false; this.data.set(userId, { progress: value, revision: revision + 1 }); this.writes++; return true; },
  };
}
const request = (body: unknown, headers: Record<string, string> = {}) => new Request("https://solveplot.test/api/question-bank/progress", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });

test("bank API derives ownership from auth, rejects cross-site writes and body-selected accounts", async () => {
  const storage = store(); let user: { id: string } | null = null;
  const route = createBankProgressHandlers({ getCurrentUser: async () => user, getStore: () => storage });
  assert.equal((await route.GET(new Request("https://solveplot.test/api/question-bank/progress"))).status, 401);
  assert.equal((await route.POST(request({ progress: progress() }))).status, 401);
  user = { id: "alice" };
  assert.equal((await route.POST(request({ progress: progress(), userId: "bob" }))).status, 400);
  assert.equal((await route.POST(request({ progress: progress() }, { "X-SolvePlot-Account": "bob" }))).status, 409);
  assert.equal((await route.POST(request({ progress: progress() }, { Origin: "https://other.test" }))).status, 403);
  assert.equal(storage.writes, 0);
  const saved = await route.POST(request({ progress: progress() }, { "X-SolvePlot-Account": "alice" }));
  assert.equal(saved.status, 200); assert.equal((await saved.json()).userId, "alice");
  assert.ok(storage.data.has("alice")); assert.ok(!storage.data.has("bob"));
  user = { id: "bob" };
  const other = await route.GET(new Request("https://solveplot.test/api/question-bank/progress"));
  assert.deepEqual((await other.json()).progress, EMPTY_BANK_PROGRESS);
});

test("bank API bounds actual streamed payloads and rejects malformed progress", async () => {
  const storage = store(), route = createBankProgressHandlers({ getCurrentUser: async () => ({ id: "alice" }), getStore: () => storage });
  for (const invalid of [null, [], { arbitrary: true }, progress("qb-999"), { ...progress(), version: 2 },
    { ...progress(), attempts: { "attempt-qb-001": { ...progress().attempts["attempt-qb-001"], updatedAt: new Date(Date.now() + 600_000).toISOString() } } }]) {
    assert.equal((await route.POST(request({ progress: invalid }))).status, 400);
  }
  assert.equal((await route.POST(new Request("https://solveplot.test/api/question-bank/progress", { method: "POST", body: "{}" }))).status, 415);
  assert.equal((await route.POST(request({ progress: progress() }, { "Content-Length": "3000000" }))).status, 413);
  assert.equal((await route.POST(request({ progress: "x".repeat(2_100_000) }))).status, 413);
  assert.equal(storage.writes, 0);
});

test("concurrent bank saves preserve independent attempts and duplicate replay does not increment counts or revisions", async () => {
  const storage = store(), route = createBankProgressHandlers({ getCurrentUser: async () => ({ id: "alice" }), getStore: () => storage });
  const [first, second] = await Promise.all([route.POST(request({ progress: progress("qb-001") })), route.POST(request({ progress: progress("qb-002") }))]);
  assert.equal(first.status, 200); assert.equal(second.status, 200);
  const read = await route.GET(new Request("https://solveplot.test/api/question-bank/progress")), saved = await read.json();
  assert.deepEqual(Object.keys(saved.progress.attempts).sort(), ["attempt-qb-001", "attempt-qb-002"]);
  assert.equal(saved.revision, 2); assert.match(read.headers.get("cache-control")!, /no-store/);
  assert.equal((await route.POST(request({ progress: progress("qb-001") }))).status, 200);
  assert.equal(storage.writes, 2);
});

test("missing bank migration, database outages, and exhausted revision retries never claim a cloud save", async () => {
  const route = createBankProgressHandlers({ getCurrentUser: async () => ({ id: "alice" }), getStore: () => { throw { code: "42P01", message: "relation question_bank_progress does not exist" }; } });
  const missing = await route.POST(request({ progress: progress() }));
  assert.equal(missing.status, 503); assert.equal((await missing.json()).kind, "setup_required");
  const conflictStore = store(); conflictStore.create = async () => false;
  const conflict = createBankProgressHandlers({ getCurrentUser: async () => ({ id: "alice" }), getStore: () => conflictStore });
  const exhausted = await conflict.POST(request({ progress: progress() }));
  assert.equal(exhausted.status, 409); assert.equal((await exhausted.json()).kind, "conflict");
  const unavailable = createBankProgressHandlers({ getCurrentUser: async () => ({ id: "alice" }), getStore: () => { throw new Error("offline"); } });
  const outage = await unavailable.POST(request({ progress: progress() }));
  assert.equal(outage.status, 503); assert.equal((await outage.json()).kind, "unavailable");
});
