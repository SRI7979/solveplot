import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

test("AI cost review groups model calls, handles empty periods and keeps account IDs private", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql as $$ select null::uuid $$;
    create table public.problems(id uuid primary key, user_id uuid);
    set time zone 'America/Los_Angeles';
  `);
  for (const name of ["202609290001_usage_and_limits", "202610040001_tutor_and_saved_tricks"]) {
    await db.exec(await readFile(new URL("../supabase/migrations/" + name + ".sql", import.meta.url), "utf8"));
  }
  const sql = await readFile(new URL("../scripts/billing-cost-review.sql", import.meta.url), "utf8");
  type Row = {
    kind: string; samples: number; model_calls: number; estimated_calls: number;
    incomplete_calls: number; total_usd: string; p50_usd: string | null; p95_usd: string | null;
  };
  const empty = await db.query<Row>(sql);
  assert.equal(empty.rows.length, 4);
  assert.ok(empty.rows.every(row => row.samples === 0 && row.p95_usd === null));

  await db.exec(`
    insert into auth.users values (gen_random_uuid());
    insert into public.model_usage(created_at, solve_id, user_id, call, model, status, cost_usd, estimated)
    select (date_trunc('day', now() at time zone 'UTC') - age) at time zone 'UTC',
      request_id, case when known then id end, kind, 'fixture', status, cost, status = 'timeout'
    from auth.users cross join (values
      (interval '30 days', 's1', true, 'candidates', 'completed', 0.03),
      (interval '30 days', 's1', true, 'desmos_retry', 'timeout', 0.02),
      (interval '30 days', 's1', true, 'explanation', 'completed', 0.01),
      (interval '1 day', 's2', true, 'candidates', 'completed', 0.01),
      (interval '1 day', 's3', true, 'explanation', 'completed', 0.02),
      (interval '1 day', 't1', true, 'tutor', 'completed', 0.03),
      (interval '1 day', 't2', false, 'tutor', 'failed', 0.01),
      (interval '30 days 1 second', 'old', true, 'tutor', 'completed', 1),
      (interval '0 days', 'today', true, 'tutor', 'completed', 1)
    ) as fixtures(age, request_id, known, kind, status, cost);
  `);
  const { rows } = await db.query<Row>(sql);
  assert.deepEqual(rows.map(row => [
    row.kind, row.samples, row.model_calls, row.estimated_calls, row.incomplete_calls,
    Number(row.total_usd), Number(row.p50_usd), Number(row.p95_usd),
  ]), [
    ["active_account", 1, 6, 1, 1, 0.12, 0.12, 0.12],
    ["new_solve", 2, 4, 1, 1, 0.07, 0.01, 0.06],
    ["other_solver", 1, 1, 0, 0, 0.02, 0.02, 0.02],
    ["tutor", 2, 2, 0, 1, 0.04, 0.01, 0.03],
  ]);
  assert.ok(rows.every(row => !("user_id" in row || "solve_id" in row)));
});
