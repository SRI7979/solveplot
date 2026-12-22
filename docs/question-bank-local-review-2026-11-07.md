# Question bank and explanation update: local review

November 7, 2026. Implemented in `Developer/SolvePlot-landing`. **Not committed or deployed.** The first content batch is awaiting user review. No paid inference was used for this update.

## What is ready

- `/question-bank` groups questions into the four SAT Math domains and 19 skills, with difficulty, progress, order, and topic filters. Counts come from the catalog, so adding approved questions updates their sections.
- The first batch contains 20 original SolvePlot questions: six Easy, eight Medium, and six Hard. These are skill-aligned originals, not republished College Board or Bedrock items. See [the batch review](question-bank-batch-1.md) for every answer, method, and source limitation.
- Practice checks each answer individually. Solutions and hints are prewritten; opening a question, checking an answer, or viewing a solution does not call AI. Ask AI is an explicit, authenticated tutor action.
- Practice includes a pauseable/hideable stopwatch, review marks, notes, prose highlighting, choice elimination, editable Desmos, and a reference dialog linking to the official SAT test directions and formula reference.
- Guests can practise `qb-001`. Other question content is supplied only after server-side authentication. Public navigation summaries do not contain the remaining prompts, answers, or solutions.
- `/question-bank/analytics` shows attempted questions, first-try accuracy, review marks, practice time, study days, and recent activity. Viewing a solution is recorded separately from unaided first-try success.
- Learn checkpoint links have the requested restrained gradient/dot treatment. Selecting a solver line highlights its equation rather than its “Type / Enter line” heading.

## Explanation behavior

The shared instructions now ask every row to explain its source, purpose, actual calculator operation, and next action in short beginner-friendly prose. Math Required distinguishes student setup and interpretation from calculator computation. Read the Result explains the actual output, how it answers the question, and necessary rounding or choice mapping.

Native explanation helpers were updated where applicable, and offline rubric/tests cover regressions, lists, sliders, intersections, and derived expressions. No solver method, calculator row, ranking preference, or unconditional model request was added by this explanation work. The changed prompt prefix can incur a cold provider cache. Existing bounded retries remain.

These are reusable prompt and authored-content improvements, not proof that every future AI sentence will satisfy the teaching rubric. Older saved explanations are not regenerated. No paid before/after explanation benchmark was run.

## Account sync: prepared, not applied

The migration is [202611070001_question_bank_progress.sql](../supabase/migrations/202611070001_question_bank_progress.sql). It creates an owner-scoped progress table, revision handling, and row-level security. The API and client handle local persistence, authenticated ownership, stale revisions, and bounded payloads.

The migration has **not** been applied to Supabase. Live account sync and two-device convergence therefore remain unverified. Until the table exists, local activity remains available and the UI reports unavailable sync. Independent concurrent offline time uses the greater elapsed total rather than summing separate device sessions; it is not a precise cross-device time ledger. Historical snapshots cannot recover activity dates that were never recorded.

## Verification

| Check | Result |
|---|---|
| Application tests | 825 passed, 0 failed |
| ESLint and TypeScript | Passed |
| Production build | Passed |
| Client-secret audit | Passed |
| Local production search audit | 46 routes, 2 resources, 21 crawler-user-agent probes; passed |
| Diff whitespace check | Passed |
| Original authored Desmos plans | 18/18 run cleanly |
| Numeric/list readouts | 14/14 match reviewed values |
| Graph-feature interactions | Four required coordinate labels confirmed |

Two conceptual statistics questions intentionally have no calculator method. They remain part of the batch and are not counted as Desmos failures.

Playwright checked the actual localhost app at desktop and phone sizes: wrong/correct numeric attempts, first-try statistics, timer pause/hide, saved notes/highlights/review marks, reload persistence, hints/reference dialogs, guest sign-in gating, analytics, and a loaded real Desmos solution. No application exception was observed in that guest flow. The final `localhost` production-build check logged a 404 for `/_vercel/insights/script.js`, which is served by Vercel rather than the local Next server; this does not establish production analytics availability.

A separate ignored local harness on port 3004 rendered the actual bank components with a fake account and in-memory progress endpoint to check the complete catalog and multiple-choice UI without altering authentication or the database. It covered question navigation, choice elimination, filters, light/dark themes, and 320-pixel layouts. Its Ask AI request deliberately returns 503; the recoverable error state was checked without contacting an AI service. This harness does not establish real authenticated or cross-device behavior.

The production build is running locally on [localhost:3000/question-bank](http://localhost:3000/question-bank). Port 3001 and solveplot.com were not changed. Browser captures are in `Documents/Desmo/.playwright-mcp/`; validation logs are in `.solveplot-debug/question-bank-*-final.*`.

## Next review

1. Review the first question and practice tools locally, then review the [20-question batch](question-bank-batch-1.md).
2. Approve or correct this batch before another batch is prepared or any content is published.
3. Apply the prepared migration when ready to test real account sync, then verify it with signed-in accounts on two devices.
4. Deployment remains a separate user-approved action.

## Follow-up: closer OnePrep layout and styling

The later request asked for a much closer visual match to OnePrep. The question bank now uses a restrained black/white palette, simpler sans-serif controls, compact filters, an outlined practice banner, and spacious domain/skill rows. Practice opens as a full-screen modal with serif question text, outlined answer choices, a compact tools header, and fixed bottom actions. Analytics uses four bordered metric cells and a seven-day activity chart. Existing SolvePlot navigation, question content, progress storage, and calculator behavior remain.

Reference inspection used OnePrep's public `/question-bank`, `/question-bank/math`, and linear-equations preview, plus the user's supplied signed-in screenshots. The complete OnePrep practice view requires sign-in; no claim of inspecting it behind authentication is made. No proprietary question text, illustration, or brand asset was copied.

The new modal contains keyboard focus and locks background scrolling. Notes, hints, reference, and sign-in dialogs remain reachable above it. Opening or loading the calculator brings it into view on phones without moving a desktop calculator already in view. The real loaded sample evaluates `B(4)` to 66.

Final checks pass: 825 application tests, ESLint, TypeScript, production build, client-secret audit, diff checks, and the local production search audit (46 routes, 2 resources, 21 crawler-user-agent probes). Playwright checked desktop and 320/390-pixel layouts, light/dark colors, answer selection/elimination, filters, timer controls, modal focus/exit, notes/reference/highlights, solution loading, and analytics. The actual localhost guest can practise the preview and sees a usable sign-in dialog when requesting the next question. The only final actual-app console error was the localhost-only Vercel analytics-script 404.

The full-catalog checks still use the isolated local account harness, not a real authenticated database session. The prepared sync migration remains unapplied and cross-device sync unverified. No paid inference, production deployment, or commit was made. The final build is available at `http://localhost:3000/question-bank`; port 3001 was preserved. Follow-up captures are in `.solveplot-debug/question-bank-ui-review/evidence/`, and check logs use the `question-bank-oneprep-` prefix.

## Follow-up: theme, dropdowns, and search

The bank, practice screen, and analytics now inherit SolvePlot's workspace palette instead of forcing independent black/white colors. The topic hierarchy remains, with clearer surface separation and quieter focus states. Difficulty, progress, ordering, and More options use styled menus with selected checks, keyboard navigation, outside/Escape dismissal, and viewport-aware placement. Search is explicitly labeled and has a clear button and one focus border, removing the nested square outline.

Local checks cover menu selection, arrow/Home/End navigation, typeahead, Escape/Tab focus handling, reset filters, empty search results, clear-search focus, and light/dark rendering at 320, 390, and 1440 pixels. Full-catalog checks use the existing sample-account harness; they do not verify cross-device sync. Validation: 825 tests, lint, typecheck, production build, client-secret audit, local search audit, and diff checks. Captures and logs use `.solveplot-debug/bank-ui-fix-*`. No paid inference or deployment.

## Follow-up: search, floating calculator, and practice tools

Search is now an always-visible editable field. The calculator opens in a rounded floating panel with a drag handle, keyboard movement, minimize, and close controls. It stays within the viewport and retains its entries when minimized or closed. This replaces the earlier inline calculator and scroll-to-calculator behavior described above.

The stopwatch updates while practice is active, pauses explicitly or when the page is hidden, and keeps running when only its display is hidden. Exiting and reopening an unfinished question retains the answer and elapsed time. Highlighting supports selected prose and rendered equations, an explicit selection action for touch/keyboard use, removing individual marks, and clearing them all.

Prewritten solutions now use the real solver's `SolutionExplanation` component, including the idea, mathematical requirements, calculator rows, Ask AI, copying, and result instructions. The adapter preserves authored content and only supplies a scalar verification contract when the reviewed scalar readout supports it. Opening a solution does not generate an AI response.

Validation: 836 application tests passed before the narrow resume update; all 30 targeted progress, stopwatch, highlight, and solution tests passed afterward. Lint, typecheck, the final production build, client-secret scan, and whitespace checks passed. The local search audit passed with 46 routes, two resources, and 21 crawler probes. No paid inference or deployment.

Playwright checked desktop and 320/390-pixel layouts, light/dark rendering, dragging, keyboard movement, minimize/reopen with retained entries, pause/hide behavior, saved answers/time, prose/math highlights, shared solution rendering, search, and filter focus handling. A fresh guest session on the actual port-3000 build confirmed working search, pause, highlighting, solution display, the loaded real Desmos calculator, and sign-in gating for the next question, without an application exception. Full-catalog tests still use the isolated sample-account harness. A signed-in local visit returned the expected progress endpoint 503 while the migration is unapplied; account sync remains unverified. The localhost-only Vercel analytics script also returns 404.

The final build is running at `http://localhost:3000/question-bank`. Browser captures include `Documents/Desmo/bank-calculator-desktop.png`, `bank-mobile-solution.png`, `bank-mobile-search.png`, and `bank-guest-localhost-final.png`. Production and port 3001 are unchanged. The first batch still needs user approval.
