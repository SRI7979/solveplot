import assert from "node:assert/strict";
import { test } from "node:test";
import type Stripe from "stripe";
import { buildCheckoutParams } from "../src/lib/billing/checkout";
import { priceFor } from "../src/lib/billing/verification";

const context = {
  customerId: "cus_fixture",
  siteOrigin: "http://localhost:4318",
  catalog: {
    monthlyPriceId: "price_monthly",
    satPriceByDate: new Map([["2030-05-04", "price_first"], ["2030-06-01", "price_second"]]),
  },
};
const now = new Date("2030-05-04T03:59:59Z");

test("validate the expanded product before using an existing Managed Payments price", async () => {
  const offer = { plan: "plus", name: "Plus", cents: 199 } as const;
  const code = "txcd_10103000";
  const product = { id: "prod_fixture", name: "SolvePlot Plus", active: true, livemode: true, tax_code: code as string | null };
  let updates = 0;
  const client = {
    prices: {
      list: async (params: Stripe.PriceListParams) => {
        assert.deepEqual(params.expand, ["data.product"]);
        assert.deepEqual(params.lookup_keys, ["solveplot_plus_199"]);
        return { data: [{
          id: "price_fixture", livemode: product.livemode, active: true, unit_amount: 199,
          currency: "usd", recurring: { interval: "month", interval_count: 1, usage_type: "licensed" },
          product,
        }] };
      },
    },
    products: {
      update: async (id: string, patch: Stripe.ProductUpdateParams) => {
        updates++;
        assert.equal(id, product.id);
        assert.deepEqual(patch, { tax_code: code });
        return { ...product, ...patch };
      },
    },
  } as unknown as Stripe;
  assert.equal(await priceFor(client, offer, true), "price_fixture");
  product.tax_code = null;
  await assert.rejects(priceFor(client, offer, true), /tax code/);
  product.tax_code = "txcd_other";
  await assert.rejects(priceFor(client, offer, true), /tax code/);
  product.livemode = false;
  await assert.rejects(priceFor(client, offer), /tax code/);
  product.tax_code = null;
  product.active = false;
  await assert.rejects(priceFor(client, offer), /product/);
  product.active = true;
  product.name = "Different product";
  await assert.rejects(priceFor(client, offer), /product/);
  assert.equal(updates, 0);
  product.name = "SolvePlot Plus";
  assert.equal(await priceFor(client, offer), "price_fixture");
  assert.equal(updates, 1);
});

test("monthly checkout uses one recurring price for the verified customer", () => {
  const params = buildCheckoutParams({ plan: "monthly" }, context, now);
  assert.equal(params.mode, "subscription");
  assert.equal(params.customer, context.customerId);
  assert.deepEqual(params.line_items, [{ price: "price_monthly", quantity: 1 }]);
  assert.deepEqual(params.subscription_data?.metadata, { plan: "monthly" });
  assert.equal(params.success_url, context.siteOrigin + "/plans?checkout=return");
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
