import { test } from "node:test";
import assert from "node:assert/strict";
import {
  change,
  advance,
  record,
  counts,
  parseSample,
  fresh,
  nextMonth,
} from "../src/lib/billing/simulation";
import { offers } from "../src/lib/billing/offers";
const now = Date.parse("2026-12-22T12:00:00Z");
const list = offers(new Date(now));
test("parent renewal, downgrade and cancellation stay in the browser simulation", () => {
  const pro = change(fresh, list[1], now, true);
  assert.equal(pro.plan, "monthly");
  assert.equal(pro.history[0].cents, 499);
  const next = advance({ ...pro, next: "plus" }, list, pro.until);
  assert.equal(next.plan, "plus");
  assert.equal(next.parent, true);
  assert.equal(next.history[0].cents, 199);
  const ended = advance({ ...next, next: "free" }, list, next.until);
  assert.equal(ended.plan, "free");
  assert.equal(ended.history[0].cents, 0);
  assert.equal(fresh.history.length, 0);
});
test("passes never auto-renew and month ends clamp", () => {
  const pass = change(fresh, list[2], now);
  assert.equal(pass.until, list[2].expires! * 1000);
  assert.equal(advance(pass, list, pass.until).plan, "free");
  assert.equal(nextMonth(Date.UTC(2027, 0, 31)), Date.UTC(2027, 1, 28));
});
test("advanced messages consume both meters and fall off after 24 hours", () => {
  const p = change(fresh, list[0], now);
  const sample = record(p, "advanced", now);
  assert.deepEqual(counts(sample, now), { advanced: 1, replies: 1, solves: 0 });
  assert.deepEqual(counts(sample, now + 86400000), counts(fresh, now));
  assert.equal(record(fresh, "advanced", now), fresh);
  assert.equal(parseSample("bad"), fresh);
  assert.equal(parseSample('{"plan":"monthly"}'), fresh);
});
