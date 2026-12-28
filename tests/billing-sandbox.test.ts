import { test } from "node:test";
import assert from "node:assert/strict";
import type Stripe from "stripe";
import { accents, formResponse } from "../src/lib/billing/checkout-style";
import { offers, resolveOffer, endOfExam } from "../src/lib/billing/offers";
import {
  verifyPurchase,
  webhookOrder,
  openLedger,
  current,
  reconcile,
  ensureCustomer,
  startSession,
} from "../src/lib/billing/sandbox";

test("SAT pass uses the lower price at inclusive boundaries", () => {
  for (const [days, price] of [
    [1, 129],
    [7, 129],
    [8, 179],
    [14, 179],
    [15, 199],
    [30, 199],
    [31, 499],
    [45, 499],
    [46, 549],
    [59, 549],
    [60, 749],
    [75, 749],
    [76, 999],
  ]) {
    const now = new Date(Date.parse("2027-03-06T12:00:00Z") - days * 86400000);
    assert.equal(resolveOffer({ plan: "sat", date: "2027-03-06" }, now)?.cents, price, days + " days");
  }
});

test("only published dates are sold and Eastern midnight controls cutoff and expiry", () => {
  const input = { plan: "sat", date: "2027-03-06" };
  const before = new Date("2027-03-06T04:59:59Z");
  assert.equal(resolveOffer(input, before)?.cents, 129);
  assert.equal(resolveOffer(input, new Date("2027-03-06T05:00:00Z")), undefined);
  assert.equal(resolveOffer({ ...input, cents: 1 }, before), undefined);
  assert.equal(resolveOffer({ ...input, date: "2027-03-07" }, before), undefined);
  assert.equal(endOfExam(input.date), Date.parse("2027-03-07T05:00:00Z") / 1000);
  assert.equal(endOfExam("2027-05-01"), Date.parse("2027-05-02T04:00:00Z") / 1000);
});
for (const offer of offers(new Date("2026-12-22T18:00:00Z")).slice(0, 3)) {
  for (const [parent, embed] of [
    [false, false],
    [false, true],
    [true, true],
  ] as const)
    test(
      (parent ? "Parent " : embed ? "Embedded " : "") +
        offer.name +
        " checkout is bound to the customer, price and verified Stripe state",
      async () => {
        const db = openLedger(true);
        try {
          let session: Record<string, unknown> = {};
          let attempt = "";
          const client = {
            invoicePayments: {
              list: async () => ({
                data: [
                  {
                    livemode: session.livemode,
                    invoice: "in_fixture",
                    amount_paid: charge.amount_captured,
                    currency: "usd",
                    payment: {
                      payment_intent: {
                        livemode: session.livemode,
                        status: "succeeded",
                        customer: payer,
                        latest_charge: charge,
                      },
                    },
                  },
                ],
              }),
            },
            customers: {
              create: async (p: { metadata: { request?: string } }) => ({
                id: p.metadata.request ? "cus_parent" : "cus_test",
              }),
            },
            prices: {
              list: async () => ({ data: [] }),
              create: async ({ product_data, expand }: Stripe.PriceCreateParams) => {
                assert.equal(product_data?.tax_code, "txcd_10103000");
                assert.deepEqual(expand, ["product"]);
                return {
                  id: "price_fixture",
                  product: { ...product_data, active: true, livemode: false },
                  livemode: false,
                  active: true,
                  unit_amount: offer.cents,
                  currency: "usd",
                  type: offer.date ? "one_time" : "recurring",
                  recurring: offer.date ? null : {
                    interval: "month",
                    interval_count: 1,
                    usage_type: "licensed",
                  },
                };
              },
            },
            checkout: {
              sessions: {
                create: async (
                  params: Stripe.Checkout.SessionCreateParams,
                  options: Stripe.RequestOptions,
                ) => {
                  assert.equal(params.branding_settings?.display_name, "SolvePlot");
                  assert.equal(params.branding_settings.button_color, accents[offer.plan]);
                  assert.equal(params.branding_settings.border_style, "pill");
                  if (embed && !parent) {
                    assert.equal(params.ui_mode, "embedded_page");
                    assert.equal(params.return_url, "http://localhost:4319/plans?checkout=return");
                    assert.equal(params.success_url, undefined);
                    assert.equal(params.cancel_url, undefined);
                  } else assert.equal(params.ui_mode, undefined);
                  assert.equal(params.mode, offer.date ? "payment" : "subscription");
                  assert.equal(params.customer, parent ? "cus_parent" : "cus_test");
                  for (const key of ["custom_text", "allowed_payment_method_types", "payment_method_types",
                    "invoice_creation", "managed_payments"]) assert.ok(!(key in params), key);
                  if (parent) {
                    assert.equal(params.success_url, "https://solveplot.com/");
                    assert.equal(params.cancel_url, undefined);
                  }
                  if (offer.date) assert.deepEqual(params.payment_intent_data?.metadata, params.metadata);
                  assert.equal(options.idempotencyKey, params.client_reference_id);
                  if (attempt) assert.equal(attempt, params.client_reference_id);
                  attempt = options.idempotencyKey!;
                  session = {
                    ...params,
                    id: "cs_test",
                    livemode: false,
                    client_secret: params.ui_mode ? "test" : null,
                    url: params.ui_mode ? null : "https://checkout.stripe.com/test",
                    currency: "usd",
                    status: "open",
                    amount_total: offer.cents,
                    amount_subtotal: offer.cents,
                    line_items: {
                      data: [{ price: { id: "price_fixture" }, quantity: 1 }],
                    },
                  };
                  return session;
                },
                retrieve: async () => session,
              },
            },
          } as unknown as Stripe;
          const customer = await ensureCustomer(client, db, "student");
          const product = offer.date
            ? { ...offer, date: "2099-01-01", expires: endOfExam("2099-01-01") }
            : offer;
          for (let i = 0; i < 2; i++)
            assert.equal(
              await startSession(client, db, customer, product, parent, embed),
              embed && !parent ? "/plans/checkout" : "https://checkout.stripe.com/test",
            );
          const payer = parent ? "cus_parent" : customer;
          assert.equal(webhookOrder(db, payer)?.customer, customer);
          if (parent) assert.equal(webhookOrder(db, customer), undefined);
          const refresh = () => reconcile(client, db, current(db, customer)!);
          assert.equal((await refresh())?.state, "pending");
          const response = () => formResponse(session as unknown as Stripe.Checkout.Session);
          if (embed && !parent) {
            assert.match(response().headers.get("Cache-Control")!, /no-store/);
            assert.equal((await response().json()).discount, 0);
          } else assert.throws(response, /Inactive/);
          session.customer = "cus_other";
          await assert.rejects(refresh(), /mismatch/);
          session.customer = payer;
          session.amount_total = 1;
          await assert.rejects(refresh(), /mismatch/);
          session.amount_total = offer.cents;
          if (product.date) {
            session.metadata = { plan: "sat", sat_date: "2099-01-02" };
            await assert.rejects(refresh(), /mismatch/);
            session.metadata = { plan: "sat", sat_date: product.date };
          }
          session.status = "complete";
          session.payment_status = "paid";
          const until = product.expires ?? Date.now() / 1000 + 200000;
          const charge = {
            livemode: false,
            customer: payer,
            amount_refunded: 0,
            paid: true,
            captured: true,
            amount_captured: offer.cents,
            currency: "usd",
            amount: offer.cents,
            created: Date.now() / 1000,
            refunded: false,
          };
          const invoice = {
            livemode: false,
            id: "in_fixture",
            customer: payer,
            currency: "usd",
            amount_paid: offer.cents,
            status: "paid",
          };
          session.payment_intent = {
            livemode: false,
            status: "succeeded",
            latest_charge: charge,
          };
          session.subscription = {
            livemode: false,
            customer: payer,
            status: "active",
            latest_invoice: invoice,
            items: {
              data: [{ price: { id: "price_fixture" }, current_period_end: until }],
            },
          };
          for (let i = 0; i < 2; i++) assert.equal((await refresh())?.until, until);
          const order = current(db, customer)!;
          const liveCheck = () => verifyPurchase(client, order, Date.now() / 1000, true);
          await assert.rejects(liveCheck(), /mismatch/);
          session.livemode = true;
          (session.subscription as Stripe.Subscription).livemode = true;
          (session.payment_intent as Stripe.PaymentIntent).livemode = true;
          invoice.livemode = true;
          charge.livemode = true;
          const reference = session.client_reference_id;
          session.client_reference_id = "another-student-order";
          await assert.rejects(liveCheck(), /mismatch/);
          session.client_reference_id = reference;
          session.customer = "cus_wrong";
          await assert.rejects(liveCheck(), /mismatch/);
          session.customer = payer;
          await assert.rejects(refresh(), /mismatch/);
          assert.equal((await liveCheck()).state, "paid");
          assert.equal((await liveCheck()).until, until);
          if (product.date) {
            session.amount_subtotal = offer.cents;
            session.amount_total = offer.cents + 15;
            session.total_details = { amount_tax: 15 };
            charge.amount = charge.amount_captured = offer.cents + 15;
            assert.equal((await liveCheck()).state, "paid");
            session.total_details = { amount_tax: 14 };
            await assert.rejects(liveCheck(), /mismatch/);
            session.amount_total = charge.amount = charge.amount_captured = offer.cents;
          }
          if (embed && !parent) {
            session.status = "open";
            const reduced = offer.cents - 50;
            session.total_details = { amount_discount: 50, amount_tax: 0 };
            session.amount_total = reduced;
            if (product.date) {
              assert.equal((await response().json()).discount, 0);
              await assert.rejects(liveCheck(), /mismatch/);
            } else {
              assert.equal((await response().json()).discount, 50);
              assert.equal((await liveCheck()).state, "pending");
              session.amount_total = reduced - 1;
              await assert.rejects(liveCheck(), /mismatch/);
              session.amount_total = reduced;
              session.status = "complete";
              assert.throws(response, /Inactive/);
              Object.assign(invoice, {
                subtotal: offer.cents,
                total: reduced,
                amount_paid: reduced,
                total_discount_amounts: [{ amount: 50 }],
              });
              assert.equal((await liveCheck()).state, "attention");
              charge.amount = charge.amount_captured = reduced;
              assert.equal((await liveCheck()).state, "paid");
              Object.assign(invoice, { total_discount_amounts: [{ amount: 51 }] });
              assert.equal((await liveCheck()).state, "attention");
              Object.assign(invoice, {
                total: offer.cents,
                amount_paid: offer.cents,
                total_discount_amounts: [],
              });
              charge.amount = charge.amount_captured = offer.cents;
              assert.equal((await liveCheck()).state, "paid");
            }
            session.status = "complete";
            session.total_details = {};
            session.amount_total = offer.cents;
          }
          charge.refunded = true;
          assert.equal((await liveCheck()).until, null);
          charge.refunded = false;
          session.livemode = false;
          (session.subscription as Stripe.Subscription).livemode = false;
          (session.payment_intent as Stripe.PaymentIntent).livemode = false;
          invoice.livemode = false;
          charge.livemode = false;
          if (!product.date) {
            charge.amount_refunded = 1;
            assert.equal((await refresh())?.state, "attention");
            charge.amount_refunded = 0;
            assert.equal((await refresh())?.state, "paid");
          }
          charge.refunded = true;
          invoice.status = "open";
          assert.equal((await refresh())?.state, offer.date ? undefined : "attention");
        } finally {
          db.close();
        }
      },
    );
}
