import assert from "node:assert/strict";
import { test } from "node:test";
import { buildCheckoutParams } from "../src/lib/billing/checkout";

const context = {
  customerId: "cus_fixture",
  siteOrigin: "http://localhost:4318",
  catalog: {
    monthlyPriceId: "price_monthly",
    satPriceByDate: new Map([["2030-05-04", "price_first"], ["2030-06-01", "price_second"]]),
  },
};
const now = new Date("2030-05-04T03:59:59Z");

test("monthly checkout uses one recurring price for the verified customer", () => {
  const params = buildCheckoutParams({ plan: "monthly" }, context, now);
  assert.equal(params.mode, "subscription");
  assert.equal(params.customer, context.customerId);
  assert.deepEqual(params.line_items, [{ price: "price_monthly", quantity: 1 }]);
  assert.deepEqual(params.subscription_data?.metadata, { plan: "monthly" });
  assert.equal(params.success_url, context.siteOrigin + "/settings?checkout=return&session_id={CHECKOUT_SESSION_ID}");
});

test("each listed SAT date maps to its own one-time price and payment metadata", () => {
  for (const [date, price] of context.catalog.satPriceByDate) {
    const params = buildCheckoutParams({ plan: "sat", date }, context, now);
    assert.equal(params.mode, "payment");
    assert.deepEqual(params.line_items, [{ price, quantity: 1 }]);
    assert.deepEqual(params.payment_intent_data?.metadata, { plan: "sat", sat_date: date });
    assert.equal(params.subscription_data, undefined);
  }
  const cutoff = new Date("2030-05-04T04:00:00Z");
  assert.throws(() => buildCheckoutParams({ plan: "sat", date: "2030-05-04" }, context, cutoff), /no longer/);
});

test("unconfigured offers, unlisted dates, invalid input and client overrides fail closed", () => {
  for (const value of [
    { plan: "monthly", price: "price_other" }, { plan: "monthly", customer: "cus_other" },
    { plan: "sat", date: "2030-05-05" }, { plan: "sat", date: "2030-02-30" }, { plan: "sat" },
  ]) assert.throws(() => buildCheckoutParams(value, context, now));
  const monthly = { plan: "monthly" };
  assert.throws(() => buildCheckoutParams(monthly, { ...context, catalog: { satPriceByDate: new Map() } }), /unavailable/);
  assert.throws(() => buildCheckoutParams(monthly, { ...context, siteOrigin: "http://example.com" }), /origin/);
  assert.throws(() => buildCheckoutParams(monthly, { ...context, customerId: "" }), /customer/);
});
