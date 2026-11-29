# Learn review — 2026-10-26

This implementation was initially prepared in `/Users/srichalla/Documents/SolvePlot-learn-review`, on `review/learn-20261026`. It starts with the current main app's working files, including the existing Luna Low solver. The main checkout and the separate port-3001 prototype were not changed or restarted. Nothing was deployed. The user requested approval before putting this work on localhost.

## Review images

These are captures of the actual client components in an isolated headless browser, using the real Desmos calculator. Next navigation and authentication boundaries are shims. They show UI and local interactions, not a signed-in end-to-end session.

- [Course selection, light Candy](../.solveplot-debug/review-ui/catalog-light-candy.png)
- [Course selection, dark Cobalt](../.solveplot-debug/review-ui/catalog-dark-cobalt.png)
- [Mobile course cards](../.solveplot-debug/review-ui/catalog-cards-mobile-light-candy.png)
- [Lesson answer field, dark Candy](../.solveplot-debug/review-ui/lesson-number-dark-candy.png)
- [Mobile calculator and answer field](../.solveplot-debug/review-ui/lesson-input-mobile-dark-candy.png)
- [Correct-answer feedback](../.solveplot-debug/review-ui/lesson-correct-dark-candy.png)
- [Completed lesson, Lavender](../.solveplot-debug/review-ui/lesson-complete-light-lavender.png)
- [History](../.solveplot-debug/review-ui/history-light-lavender.png)
- [Saved tricks](../.solveplot-debug/review-ui/saved-tricks-light-lavender.png)

## What changed

The Desmos skills player uses the port-3001 Introduction lesson as its design reference: focused slides, teaching visuals, guided questions, and the actual calculator inside the exercise. Action buttons use pills; choices and calculator controls retain shapes suited to their purpose. The answer field has a bounded width, clearer label and placeholder hierarchy, and Geist by default while preserving workspace font customization.

Learn uses vivid green for the default Candy palette. The selected workspace palette changes progress, calls to action, feedback, illustrations, focus states, and calculator active controls in both light and dark mode. The Expressions control has a spaced, illuminated active state. Mobile calculator controls fit on one row with clearance from the graph.

Animations include directional slide transitions, graph traces, moving input/output visuals, arrow motion, answer confirmation, and completion marks. Reduced-motion preferences disable decorative motion. History and Saved tricks receive restrained typography, spacing, card, search, empty-state, and interaction improvements.

Course cards are grouped by level. All lessons remain open. The catalog suggests the next lesson, an unfinished lesson, or a section checkpoint. Completion badges and statistics use real stored activity; there are no invented XP claims. First-try accuracy is labeled as the best completed runs, and legacy records without that metric do not fabricate accuracy.

Exiting a Desmos lesson is immediate. The slide, selected choices, unsent answer text, attempts, hints, and completion state are saved. Finishing requires resolving every exercise, either correctly or through the explicitly tracked assisted explanation. Assisted work and hints are separated from first-try accuracy. Repeating a lesson starts a new current run without deleting its best completion.

## Authored skills lessons

| Lesson | Slides | Checks |
|---|---:|---:|
| Introduction to Desmos | 9 | 5 |
| Graphing equations | 10 | 4 |
| Tables | 10 | 4 |
| Intersections and intercepts | 10 | 4 |
| Sliders | 10 | 4 |
| Lists | 10 | 4 |
| Regression | 11 | 4 |
| Functions and transformations | 10 | 4 |
| Restrictions | 10 | 4 |
| Answer-choice testing | 10 | 4 |
| Advanced and bracket regression | 10 | 4 |
| Advanced Desmos shortcuts | 10 | 4 |
| **Total** | **120** | **49** |

Each sequence introduces one skill, demonstrates it, checks a common misconception, and asks for transfer to a changed example. There are 24 numeric and 25 choice checks. The three existing four-question Desmos checkpoints use the same teaching surface with feedback and retries. SAT lesson content and its prior lesson/checkpoint player are preserved for the later review requested by the user.

Final teaching review corrected hypothetical questions whose calculators still showed the preceding setup: an excluded endpoint, a filter with no matching values, and repeated regression constraints. Regression comparison now includes explicit point and model plots. These are engineering and pedagogy reviews, not measured learning-efficacy results.

## Progress sync

Signed-in sync is implemented through `/api/learn/progress` and the prepared migration [202610260001_learning_progress.sql](../supabase/migrations/202610260001_learning_progress.sql). Account identity comes from the authenticated cookie. Owner-only RLS, bounded payload validation, revision-based conflict handling, and merges protect separate accounts and concurrent device saves. Local progress remains available if sync fails, with an honest status label. Browser-storage failure is labeled as tab-only persistence.

**The migration has not been applied to a remote database.** Real signed-in cross-device testing must follow the approved database setup. Account sync was verified with handler, simulated-client, and local PGlite RLS/concurrency tests; it is not claimed as a live production test. Arbitrary calculator graph edits are not synchronized across devices.

## Validation and boundaries

- **656/656 application tests**, including independent calculations for all 24 numeric exercises, draft restoration, completion accounting, account isolation, cloud conflicts, and actual database policy tests.
- ESLint, TypeScript, production build, client-secret audit, and `git diff --check` pass.
- Production build used `npm run build -- --webpack`. Default Turbopack rejects the review worktree's shared `node_modules` symlink; no application configuration was changed to conceal that environment limitation.
- Real Desmos: **92/92 nonempty batches clean**. This covers 67 distinct nonempty seeded setups, 24 separately completed numeric-reference setups, and one separately completed regression-comparison diagnostic. The intentionally empty initial calculation setup needs no inserted rows.
- **19/19 scalar/list exercise readouts match**, plus independent slider constraints and five graph/point diagnostic checks. Completed-reference and diagnostic rows are explicitly separated from student-prefilled rows. Graph substitutions supplement independent mathematics; syntax cleanliness alone is not treated as proof.
- Browser interaction checks pass at **1240, 390, and 320 pixels**: no horizontal overflow; active-control clearance; palette changes; immediate exit; restoration of unsent `23/1`; completion and catalog statistics. No browser JavaScript errors or application API requests occurred in that fixture.
- Native table creation through Desmos's own menu still deserves hands-on review. Equivalent expression/list setups were checked in the engine, but that does not test every native menu interaction.
- No paid model inference, solver benchmark, remote migration, preview replacement, or deployment was performed.

## Evidence and next step

Local evidence is in `.solveplot-debug/review-ui/results.json`, `.solveplot-debug/desmos-skills-real-engine.json`, `.solveplot-debug/desmos-skills-readout-audit.json`, and `.solveplot-debug/desmos-skills-graph-point-readout-summary.json`. `.solveplot-debug/review-changes.json` identifies the review changes relative to the unchanged main working files. The worktree also contains preexisting uncommitted work copied for fidelity; do not reset or bulk-commit it as though it were all part of this UI task.

After the user's approval, put the approved review on localhost for hands-on testing. Production deployment remains a separate later instruction.

## Approved localhost review

The user subsequently approved port 3001. It now runs this review copy with `SOLVEPLOT_LEARN_REVIEW=1 npm run dev -- --port 3001 --hostname 127.0.0.1`; port 3000 still runs the unchanged main checkout. The prior prototype server was stopped, and its command is recorded in `.solveplot-debug/localhost-3001-previous.json` for restoration.

Open [the Learn catalog](http://localhost:3001/learn) or [Introduction to Desmos](http://localhost:3001/learn/introduction-to-desmos). A development-only flag permits local Learn navigation while retaining the guest identity and device-local progress. It does not change API authorization, enable cloud sync, or permit production guest lessons. No model or Supabase credentials were added to this review. The flag is disabled outside development even if accidentally set. No deployment or remote migration was made.


## Approved main-app integration and copy cleanup

The user approved integration into localhost:3000. The reviewed Learn player, content, themes, progress implementation, and restrained library styling now run from `Documents/Desmo`. The separate port 3001 preview remains available. No Vercel deployment or remote database migration was performed; main authentication and model credentials were preserved.

Visible ordinal badges and calculator line labels now use 1, 2, 3 instead of padded numbers. The requested Learn eyebrow and promotional sentences were removed. Catalog descriptions and workspace helper labels use concise functional phrases, while mathematical teaching prose remains intact.

Nine loading layouts now match Solver, Learn, lessons, checkpoints, History, saved-problem detail, Saved tricks, Settings, and Profile. Sidebar pending navigation uses the corresponding layout too. Lesson/checkpoint loading no longer references removed stylesheet classes. Desktop and 390px rendering checks confirm no horizontal overflow, one status announcement per loader, and reduced-motion support.

Integration validation: 657/657 tests, lint, normal production build, client-secret audit, and diff checks pass. Learn, Solver, History, Saved tricks, Settings, and the3001 review return HTTP 200. A visible-text check confirms the requested copy and padded catalog ordinals are absent. The recovery snapshot is `.solveplot-debug/recovery/20261026-122709-before-learn-integration/` in the main checkout. Validation evidence and the integration manifest are under its `.solveplot-debug/learn-main-*` and `.solveplot-debug/learn-integration.json`.
