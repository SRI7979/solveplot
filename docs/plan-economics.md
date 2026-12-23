# SolvePlot sandbox pricing review

These are proposed allowances. No plan gates, model switches or daily enforcement were added. Existing service safety ceilings still apply.

| Plan | Daily solves | Daily Tutor replies | Of those, advanced | 31-day AI cost | Remaining after Stripe and AI |
|---|---:|---:|---:|---:|---:|
| Free | 1 | 3 | 0 | $0.295 | −$0.295 |
| Plus at $1.99 | 35 | 100 | 10 | $11.625 | −$10.007 |
| Pro at $4.99 | 100 | Unlimited standard | 100 | $41.85 | −$37.34 |

This stress scenario assumes 31 days of using every capped allowance, with 100 additional standard messages per day for Pro. Pro and SAT Pass have a proposed rolling 10-message-per-minute throttle, no daily standard cap. The throttle is only illustrated during the preview. Plus counts advanced replies toward its total. At the modeled mix, break-even is 13.9% utilization on Plus and 10.8% on Pro before overhead or Free accounts. At 10% utilization, roughly $0.46 and $0.33 remain, respectively. A minute throttle cannot guarantee a positive margin.

## Inputs

The 30-day usage sample ending Dec 22, 2026 contained 1,008 Terra requests with a candidates call and 438 Tutor requests grouped by solve ID. Their recorded mean costs were $0.05896 and $0.00403. Another 168 other solver requests averaged $0.00588. Repricing the first two groups at Luna Fast using input, cached and output counts gives $0.00541 and $0.000346 per request. This replay excludes cache-write surcharges and assumes unchanged output lengths. Luna had only one actual sample of each at $0.017679 and $0.000399. Budget $0.008, $0.0005 and $0.005 per solve, ordinary reply and advanced reply respectively. These are scenarios, not upper bounds. If $0.017679 becomes the mean solve, both subscriptions lose money at full use.

Use [OpenAI short-context Fast rates](https://developers.openai.com/api/docs/pricing) and [Stripe US domestic card fees and Billing](https://stripe.com/pricing) of 2.9% plus $0.30 and 0.7% recurring. The pass replaces Billing with [0.4% for post-payment invoices](https://support.stripe.com/questions/pricing-for-post-payment-invoices-for-one-time-purchases-via-checkout-and-payment-links). Actual transaction rounding can vary by a cent.

## Before charging

Run node_modules/.bin/tsx scripts/plan-costs.ts from the project root. Override COST_SOLVE, COST_REPLY, COST_ADVANCED, PASS_DAYS, FREE_PER_PAID or UTILIZATION (fraction). Use PRO_STANDARD_PER_DAY to vary the unlimited message scenario. Pass days include purchase and exam day. At the same usage as Pro, a $1.99 pass bought 30 days ahead nets about $1.62 before $41.85 in AI costs. Collect actual usage distributions before launch. Keep the existing safety ceilings, measure costs of free accounts, and revisit pricing if observed use leaves too little room for refunds and overhead.
