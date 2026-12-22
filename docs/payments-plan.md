# SolvePlot Pro payment plan

## What students get

| Offer | Billing | Access |
| --- | --- | --- |
| Free | No payment | Keep every existing free feature and allowance |
| Monthly Pro | Renews monthly | Higher Solver and AI Tutor allowances while paid |
| SAT pass | One payment for a student-selected test date, priced separately for each date | The same Pro allowances through the selected test day, without renewal |

Prices and paid allowances are undecided. Keep sales disabled until the cost review, policies and sandbox tests are complete. Nothing in this checkpoint enables checkout or changes access.

## 1. Review costs before setting prices

The [read-only report](../scripts/billing-cost-review.sql) covers 30 complete UTC days. Run it against an approved usage snapshot or with authorized read-only access. It outputs aggregates only. Local tests use synthetic records.

- Review sample sizes, mean, median and 95th percentile costs. Each new solve includes all logged calls with the same request ID, including retries and explanations. Tutor requests and other solver work such as separate method changes have their own rows.
- The active account row totals all model work per identified account. Never add this row to the request totals. Deleted accounts still contribute to request totals. Cached work without a model call is absent, and requests spanning a window boundary include only calls inside the window.
- Compare estimated and incomplete calls with provider billing for the same dates. Check that the model rates in `src/lib/model-pricing.ts` still match billing. Current free quotas constrain observed demand.
- Estimate typical and heavy use for a paid month and for the maximum days on sale for each pass. Stress test a full allowance every day using cost per solve and per tutor request, plus other solver work. Include payment fees, refunds, operating costs and a margin for higher usage around exams. Check shared spending capacity before offering increased limits.

After the review, choose the two rolling allowances, monthly price, dates to offer, sale windows and price per date. Confirm the pass time zone, cancellation and refund rules before displaying them.

## 2. Build the sandbox checkout

The local [Checkout request builder](../src/lib/billing/checkout.ts) accepts only a monthly selection or an SAT selection with an ISO date. It prepares [Stripe hosted Checkout](https://docs.stripe.com/api/checkout/sessions/create) parameters. It makes no network calls. Remaining work follows.

1. Use an isolated test database, [Stripe sandbox](https://docs.stripe.com/testing), server secrets and local webhook forwarding. Keep the shared project environment untouched. Keep billing off by default.
2. Maintain a server catalog with a monthly recurring Price and a separate one-time Price for each [confirmed SAT date](https://satsuite.collegeboard.org/sat/dates-deadlines). Verify active status, currency, amount and interval against Stripe. Show the same prices in SolvePlot and Checkout.
3. For passes, the proposed rule is to stop new sales at midnight starting test day in US Eastern time. The builder implements this cutoff. Give access from confirmed payment through that day, ending at the following Eastern midnight. Show the exact date and zone before payment. Store the exclusive expiration timestamp with the purchase, so catalog edits cannot shorten a sold pass. Reject stale sessions or payments outside the valid window and flag them for review.
4. Require a same-origin authenticated POST. Verify the Supabase user with `getCurrentUser()` and resolve one Stripe customer per user. Use a configured return origin. Store an attempt with the chosen price and dates. Reuse its idempotency key for retries, prevent overlapping purchases and expire conflicting pending sessions. Redirect to the hosted URL only after server validation.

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
