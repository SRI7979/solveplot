# SolvePlot payment preview

## Local setup

Run development on Node 24 at http://localhost:4319 and open Settings → Plans & billing. Add STRIPE_SECRET_KEY to .env.local using a sandbox sk_test_ key. Restart development if needed. Checkout requires a signed-in user. Live keys and production builds are disabled. No preview purchase changes access, usage limits or models.

Plus costs $1.99/month for all lessons, practice analysis and advanced planning. Pro costs $4.99/month and adds the top Tutor model and higher limits. The one-time pass previews Pro through the selected SAT day. Days remaining use US Eastern calendar dates. The price schedule is in [offers.ts](../src/lib/billing/offers.ts) and displayed on /plans. Sales close at the start of the exam date and access would end at the following Eastern midnight.

## Verified sandbox access on 4319

A signed-in student can open /settings/subscription to see the plan verified against Stripe. The preview button copies that tier into the developer switcher. Reset preview clears only the local simulation. Checkout and parent purchases never activate restrictions by themselves.

GET /api/billing/entitlements returns the signed-in student's plan, renewal or expiry timestamp, feature flags and proposed allowances. The endpoint ignores browser plan selections. It uses the server-verified Supabase user and the local ledger, verifies the Stripe session, price, payer and captured charge, and rejects refunded or disputed payments. It returns 401 for guests and 503 on verification failure. Do not treat the switcher or its cookie as authorization.

The local Stripe portal configuration uses metadata app=solveplot-4319. It allows invoice history, payment method updates and cancellation at the period end. Parent-paid subscriptions have a separate payer. Students can stop renewal without access to the parent’s portal.

Forward sandbox Checkout, invoice, subscription, refund and dispute events to /api/billing/webhook. The server verifies signatures, reads the current Stripe objects and records processed IDs in the local SQLite ledger. Account visits refresh purchase state even after missed webhook deliveries. The listener needs to be running for background updates.

The local database, local redirect URLs, development routes and test keys are for sandbox use only. Production storage, event delivery, real usage enforcement and live billing remain separate release tasks.

## Stripe planner review

Use hosted Checkout for self-service web sales, flat monthly prices, a separate free tier without card collection, the customer portal and automated recovery. Keep existing customer IDs. Use subscription invoices for Plus and Pro. For SAT passes, create a paid invoice with the exam date in metadata after one-time Checkout. Avoid sending a second payment request.

### Launch checklist

- Configure and test portal cancellation and payment-method updates, failed renewal recovery and invoice delivery in the sandbox.
- Verify signed checkout.session.completed and checkout.session.async_payment_succeeded events, asynchronous failure, invoice.paid, invoice.payment_failed, subscription updates and deletions, refunds and disputes. Exercise retries and out-of-order delivery.
- Replace local SQLite with durable account and purchase records before deployment. Add an event inbox with deduplication, retry handling and a reconciliation job. Confirm users retain paid time through scheduled cancellation.
- Test duplicate clicks, interrupted session creation, pass cutoff, payment failure and refunds. Confirm live processing costs, invoice fees and tax setup before activating live keys. Keep paid access enforcement disabled during preview.

## 1. Review costs before setting prices

The [read-only report](../scripts/billing-cost-review.sql) covers 30 complete UTC days. Run it against an approved usage snapshot or with authorized read-only access. It outputs aggregates only. Local tests use synthetic records.

- Review sample sizes, mean, median and 95th percentile costs. Each new solve includes all logged calls with the same request ID, including retries and explanations. Tutor requests and other solver work such as separate method changes have their own rows.
- The active account row totals all model work per identified account. Never add this row to the request totals. Deleted accounts still contribute to request totals. Cached work without a model call is absent, and requests spanning a window boundary include only calls inside the window.
- Compare estimated and incomplete calls with provider billing for the same dates. Check that the model rates in `src/lib/model-pricing.ts` still match billing. Current free quotas constrain observed demand.
- Estimate typical and heavy use for a paid month and for the maximum days on sale for each pass. Stress test a full allowance every day using cost per solve and per tutor request, plus other solver work. Include payment fees, refunds, operating costs and a margin for higher usage around exams. Check shared spending capacity before offering increased limits.

After the review, choose the two rolling allowances, monthly price, dates to offer, sale windows and price per date. Confirm the pass time zone, cancellation and refund rules before displaying them.

## 2. Test the sandbox

Choose a plan and use [Stripe test cards](https://docs.stripe.com/testing) in hosted Checkout. Try canceling, resuming, and completing checkout. Refresh /plans to reconcile status directly with Stripe. Configure the sandbox customer portal for subscription management. Customer IDs and purchase history stay in the local .solveplot-debug/stripe-test.sqlite file. Use the same sandbox for that ledger.

Webhook testing requires a signed event listener. Use `stripe listen --forward-to http://localhost:4319/api/billing/webhook` in the same sandbox. Save its signing secret as STRIPE_WEBHOOK_SECRET in .env.local. Visits to /plans also refresh status without a listener.

## 3. Grant access from verified payments

- Keep customer mappings, purchases, subscription periods and processed events in server-managed Supabase tables. Restrict writes to the server and expose only the current user's plan summary through an authenticated route.
- Verify the [Stripe webhook signature](https://docs.stripe.com/webhooks) against the raw body. Check test/live mode, customer, stored purchase, Price and payment state. Process events transactionally, deduplicate event IDs and enforce unique payment and invoice IDs. Reconcile current Stripe state for delayed or out-of-order events. Retry transient failures.
- For [one-time payments](https://docs.stripe.com/checkout/fulfillment), grant the pass once payment is confirmed, including delayed payment success. A return URL alone grants nothing. Show pending status while confirmation is in flight.
- For [subscriptions](https://docs.stripe.com/billing/subscriptions/webhooks), record paid periods from verified paid invoices for the correct subscription. Retrying a failed renewal adds no time. Keep access through the paid period for cancellation at period end. Reconcile refunds, disputes and early terminations under the approved policy.
- Resolve Pro from the stored paid interval on every metered request. Expiration works even without a webhook at midnight. Monitor failed events and reconcile missed changes before they affect students.

## 4. Apply allowances and expose controls

Keep the rolling 24-hour counters in `reserve_daily_solve` and `reserve_daily_tutor`. Resolve allowances on the server in the solve and tutor handlers. Preserve usage across upgrades and expiration. If a downgrade leaves usage above the limit, compute the next opening from the event at position `used - limit + 1` in chronological order, plus 24 hours. Preserve the per-minute and shared spend safeguards. A system-wide cap or outage should never trigger an upgrade prompt.

Add a pricing comparison, date selector and Settings billing panel with usage, renewal or expiration date and access to the [Stripe customer portal](https://docs.stripe.com/customer-management). Preserve the student's current question during checkout. Update free-only copy, FAQ, terms and privacy information before launch.

## 5. Validate before release

- Run offline checks with `npm run typecheck` and `node_modules/.bin/tsx --test --import ./tests/no-network.ts tests/billing*.test.ts tests/usage-database.test.ts tests/spend.test.ts tests/tutor.test.ts`.
- In the sandbox, test both purchases, date pricing, wrong-account access, cancel and retry, duplicate clicks, bad signatures, replay, delayed payment, renewal failure and recovery, cancellation, refunds, pass expiration across time zones, downgrade above quota and unchanged free behavior.
- Reconcile a full test purchase with its account and metering records. Confirm rollback can stop new sales while preserving paid access. Live configuration and deployment are separate release steps under the project release checklist.
