# Replay Vision is ready to watch SolvePlot

Scanners cost nothing until recordings arrive. Session replay is enabled, but this project has **0 recording sessions in the last 30 days** (and 0 scannable sessions in the last 7 days), so no scanner has anything to process yet. The scanners start automatically with the first eligible recording. If people already use the app, the version they are running may not yet include the PostHog SDK configuration.

## What is watching

All three scanners are enabled and currently apply to **all recordings** (`RecordingsQuery` with no URL or other filter). They are configured as **Free credits only**, so they pause rather than charge paid credits when the organization’s free-credit allowance is exhausted.

| Scanner | What it watches | Scope | Estimated monthly spend |
|---|---|---|---|
| **Desmo solver problems** | Visible failures in screenshot upload and solving; missing question, answer, or calculator content; stalled/failed explanations; invalid or inconsistent calculator results; method-switch failures; and history-restoration failures. | All recordings | **0 credits currently**. At the setup baseline of 250 recordings/month, its 82% sampling could use about **1,025 free credits/month** (5 credits per observation). |
| **Desmo SAT math solving outcome** | The solving journey from uploading or typing a question through receiving a verified solution and editable Desmos calculator entries. It classifies sessions as completed, abandoned, blocked-by-error, confused, or not-attempted. | All recordings | **0 credits currently**. At the 250-recording/month baseline, its 82% sampling could use about **1,025 free credits/month**. |
| **SolvePlot session summaries** | Concise summaries of sessions involving math problems, solutions, calculator graphs, expressions, lessons, practice sessions, and tutor interactions. | All recordings | **0 credits currently**. At the 250-recording/month baseline, its 41% sampling could use about **513 free credits/month**. |

The estimates are planning baselines, not current spend: each scanner’s live 7-day estimate matched 0 sessions. Revisit sampling after traffic produces recordings so it can be sized from real volume.

## What was skipped or deferred

Nothing was skipped. URL-level scoping and production-volume tuning are deferred until real recordings establish where traffic and product flows occur.

## Where to look

Results appear in [Replay Vision](https://us.posthog.com/project/737112/replay-vision) as new recordings complete. The first observations will arrive after eligible recordings are processed.

You can also open the individual scanners:

- [Desmo SAT math solving outcome](https://us.posthog.com/project/737112/replay-vision/01a1e137-00b0-717a-b268-5cb8376c00cb) — rate early classifications with thumbs up/down and an optional note to improve it.
- [SolvePlot session summaries](https://us.posthog.com/project/737112/replay-vision/01a1e137-1931-7e5e-87a1-195ab3e8ce08) — turn off **Free credits only** there only if you want scanning to continue on paid credits after free credits are exhausted.

No code or environment changes were made in this run’s replay-enablement step, so there is no deployment action from that step.
