import postgres from "postgres";
import Stripe from "stripe";
import { readFileSync } from "node:fs";
const env = process.env;
let stage = "environment",
  sql;
try {
  if (env.VERCEL_ENV !== "production") throw Error();
  stage = "database identity";
  const url = env.POSTGRES_URL_NON_POOLING || env.POSTGRES_URL;
  if (!url || !decodeURIComponent(url).includes(new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname.split(".")[0]))
    throw Error();
  stage = "database connection";
  sql = postgres(url, {
    max: 1,
    prepare: false,
    connect_timeout: 10,
    ssl: "require",
  });
  const [row] = await sql`select to_regclass('public.live_orders') as orders`;
  stage = "migration";
  if (!row.orders)
    await sql.begin(async (tx) => {
      await tx.unsafe(readFileSync("supabase/migrations/202612230001_live_orders.sql", "utf8"));
    });
  stage = "tutor account storage";
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(43192302)`;
    stage = "study account storage";
    const [bank] = await tx`select to_regclass('public.question_bank_progress') as progress`;
    if (!bank.progress) {
      const migration = readFileSync("supabase/migrations/202611070001_question_bank_progress.sql", "utf8");
      // Already inside the advisory-locked transaction.
      await tx.unsafe(migration.replace(/^begin;\s*$/im, "").replace(/commit;\s*$/i, ""));
      await tx.unsafe("notify pgrst, 'reload schema'");
    }
    const [study] = await tx`select to_regclass('public.study_documents') as docs`;
    if (!study.docs)
      await tx.unsafe(readFileSync("supabase/migrations/202612240002_study_sync.sql", "utf8"));
    stage = "tutor account storage";
    const [table] = await tx`select to_regclass('public.tutor_threads') as threads`;
    if (!table.threads)
      await tx.unsafe(readFileSync("supabase/migrations/202612230002_tutor_threads.sql", "utf8"));
    const [usage] = await tx`select to_regprocedure('public.account_usage(uuid,integer,integer,integer)') as reader`;
    if (!usage.reader)
      await tx.unsafe(readFileSync("supabase/migrations/202612240003_account_usage.sql", "utf8"));
    const [retention] = await tx`select position('offset 30' in pg_get_functiondef(
      'public.save_tutor_thread(uuid,uuid,uuid,uuid,text,jsonb,boolean,jsonb)'::regprocedure)) as cutoff`;
    if (retention.cutoff)
      await tx.unsafe(readFileSync("supabase/migrations/202612240001_keep_tutor_threads.sql", "utf8"));
    const [checks] = await tx`select
      has_table_privilege('authenticated','public.tutor_threads','SELECT') or
      has_table_privilege('anon','public.tutor_threads','SELECT') as exposed,
      to_regprocedure('public.save_tutor_thread(uuid,uuid,uuid,uuid,text,jsonb,boolean,jsonb)') as writer,
      to_regprocedure('public.tutor_slots(uuid,integer,integer)') as slots`;
    if (checks.exposed || !checks.slots || !checks.writer) throw Error();
  });
  stage = "billing grants";
  const [permissions] =
    await sql`select has_table_privilege('authenticated','public.live_orders','UPDATE') as unsafe,has_table_privilege('service_role','public.live_orders','INSERT') as writer, to_regprocedure('public.reserve_plan_tutor(uuid,integer,integer,boolean)') as meter`;
  if (permissions.unsafe || !permissions.writer || !permissions.meter) throw Error();
  console.log("Verified database migration");
  stage = "Stripe keys";
  console.log(
    "Production:",
    env.VERCEL_ENV === "production",
    "secret:",
    env.STRIPE_SECRET_KEY?.trim().startsWith("sk_live_"),
    "publishable:",
    env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim().startsWith("pk_live_"),
    "signature:",
    env.STRIPE_WEBHOOK_SECRET?.trim().startsWith("whsec_"),
  );
  if (
    env.VERCEL_ENV !== "production" ||
    !env.STRIPE_SECRET_KEY?.trim().startsWith("sk_live_") ||
    !env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim().startsWith("pk_live_") ||
    !env.STRIPE_WEBHOOK_SECRET?.trim().startsWith("whsec_")
  )
    throw Error();
  const stripe = new Stripe(env.STRIPE_SECRET_KEY.trim());
  stage = "Stripe account";
  if ((await stripe.accounts.retrieve()).id !== "acct_1Upenm3Q6AFhjGjf") throw Error();
  stage = "webhook";
  const hook = await stripe.webhookEndpoints.retrieve("we_1Uq01H3Q6AFhjGjffRhcI1Bc");
  if (!hook.livemode || hook.status !== "enabled" || hook.url !== "https://solveplot.com/api/billing/webhook")
    throw Error();
  if (env.VERIFY_CHECKOUT === "1") {
    stage = "checkout";
    const { tsImport } = await import("tsx/esm/api");
    const mod = await tsImport("./check-sessions.ts", import.meta.url);
    await (mod.checkSessions ?? mod.default.checkSessions)(stripe);
  }
  console.log("Verified billing database, live account and webhook destination");
} catch (e) {
  console.error(
    "Billing check failed at",
    stage,
    String(e.code || "").slice(0, 20),
    stage === "checkout"
      ? [
          e.type,
          e.param,
          e.requestId,
          String(e.message)
            .replace(/(sk_|pk_|whsec_|cs_|rk_)\S+/g, "[hidden]")
            .slice(0, 180),
        ]
      : "",
  );
  process.exitCode = 1;
} finally {
  await sql?.end();
}
