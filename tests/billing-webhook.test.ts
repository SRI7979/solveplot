import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";
import Stripe from "stripe";

const secret = "whsec_local_fixture";

// Exercise the live handler with real signature verification but no credentials,
// external requests or production database. Simulate another delivery winning
// the revision check between the read and the conditional write.
test("signed webhooks acknowledge identical concurrent writes and retry unresolved failures", async (t) => {
  const { outputFiles } = await build({
    stdin: {
      contents: "export { liveWebhook } from './src/lib/billing/live'; export { db } from 'fixture';",
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    platform: "node",
    format: "esm",
    define: { "process.env.STRIPE_WEBHOOK_SECRET": JSON.stringify(secret) },
    plugins: [{
      name: "local-billing",
      setup(builder) {
        builder.onResolve({ filter: /^(fixture|stripe|server-only|\.\/admin|@\/lib\/supabase\/admin)$/ },
          () => ({ path: "fixture", namespace: "mock" }));
        builder.onLoad({ filter: /.*/, namespace: "mock" }, () => ({
          contents: `
            export default class Stripe {}
            export const accountGrant = () => null;
            export const db = {};
            export const createAdminClient = () => db;
          `,
        }));
      },
    }],
  });
  const { liveWebhook, db } = await import(
    "data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64")
  );
  const row = {
    id: "order", session: "cs_fixture", customer: "cus_fixture", price: "price_fixture",
    state: "pending", until: null, revision: 3, offer: JSON.stringify({ plan: "plus", cents: 199 }),
  };
  const session = {
    id: row.session, object: "checkout.session", status: "expired", livemode: true,
    customer: row.customer, client_reference_id: row.id, mode: "subscription", metadata: { plan: "plus" },
    amount_total: 199, currency: "usd", line_items: { data: [{ price: { id: row.price }, quantity: 1 }] },
  };
  const webhooks = new Stripe("local-fixture").webhooks;
  const stripe = { webhooks, checkout: { sessions: { retrieve: async () => session } } };
  const deliver = async (valid = true) => {
    const payload = JSON.stringify({ type: "checkout.session.expired", livemode: true, data: { object: session } });
    const signature = webhooks.generateTestHeaderString({ secret, payload });
    return (await liveWebhook(new Request("http://localhost:4319/api/billing/webhook", {
      method: "POST", body: payload, headers: { "stripe-signature": valid ? signature : "invalid" },
    }), stripe)).status;
  };
  let latest = { ...row, revision: 4, state: "closed" };
  let failed = false;
  let attempts = 0;
  db.from = () => {
    const filters = new Map();
    let writing = false;
    return {
      select() { return this; },
      eq(key: string, value: unknown) { filters.set(key, value); return this; },
      neq() { return this; },
      update(patch: unknown) {
        attempts++;
        assert.deepEqual(patch, { state: "closed", until: null, revision: 4 });
        writing = true;
        return this;
      },
      maybeSingle() {
        if (!writing) return { data: row };
        assert.equal(filters.get("revision"), row.revision);
        return { data: null, error: failed ? Error("write failed") : null };
      },
      single() {
        assert.equal(filters.get("id"), row.id);
        return { data: latest };
      },
    };
  };
  const log = t.mock.method(console, "error", () => {});
  assert.equal(await deliver(false), 400);
  assert.equal(attempts, 0);
  assert.equal(await deliver(), 200);
  assert.equal(attempts, 1);
  latest = { ...latest, state: "paid" };
  assert.equal(await deliver(), 503);
  latest = { ...latest, state: "closed" };
  failed = true;
  assert.equal(await deliver(), 503);
  assert.equal(log.mock.callCount(), 2);
  assert.ok(!JSON.stringify(log.mock.calls.map(c => c.arguments)).includes(row.customer));
});
