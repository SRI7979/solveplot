# Question bank frontend redesign

November 8, 2026. Local work in `Developer/SolvePlot-landing`. This update refines the question bank catalog and practice experience. **No deployment or paid inference was performed.** The existing content batch still requires user approval before release.

## Catalog and practice

The catalog uses a compact subject selector, filters, and a domain/skill hierarchy. Students can select whole domains or individual skills, see the matching question count, choose a difficulty and completion filter, and start an ordered or randomized set. Search is a visible text field. Styled menus support keyboard navigation and dismissal, and filters have explicit selected states and a clear reset action.

The current catalog contains **20 original SolvePlot Math questions across 19 skills and four domains**. Reading and Writing is removed. The catalog includes only available Math questions and real progress counts.

Practice opens in a focused workspace with the question, answer controls, and navigation kept together. It includes review marks, answer elimination, notes, highlighting, a formula reference, an optional stopwatch, and a question navigator. Untimed practice is the default. The calculator is a rounded floating panel that can be moved, resized, minimized, and closed while retaining its entries. Mobile layouts keep the tools reachable without requiring a desktop-width page.

Answer checking is individual. Editing a checked answer removes stale correctness feedback until the new answer is checked. The navigator distinguishes unanswered, drafted, correct, incorrect, marked, and unavailable questions. The prewritten solution uses SolvePlot's existing `SolutionExplanation` component, with calculator rows, copy actions, Ask AI, and result instructions. Opening a solution does not generate an AI response. Catalog, practice, calculator, and solution loading states use layouts suited to the content being loaded.

## State and access preserved

The question content, answer checking, server authentication, progress API, account ownership checks, and solver behavior remain in place. Guests receive the first practice question and safe catalog summaries; the other question prompts, answers, and solutions are withheld by the server until sign-in. Ask AI continues to use the existing authenticated tutor action. Private question-bank routes remain excluded from indexing.

Practice sets now save their question order, current position, per-question attempt references, and stopwatch preference in account-scoped local storage. Reloading offers **Resume practice** rather than automatically opening a question. Restoration validates IDs against the current catalog, removes retired or duplicate IDs, and checks an attempt belongs to the requested question before reusing it. The session record contains no question text or answer keys. Storage failures do not prevent practice.

This session record is local to the browser and is not cross-device session synchronization. Answers, notes, marks, highlights, and elapsed time continue through the existing progress mechanism. Live account sync and two-device convergence were not established by this redesign. Previously incorrect filtering uses the existing first and latest recorded checks; it cannot reconstruct intermediate checks that were never stored. Finishing a set keeps it available for resume/review. The stopwatch's enabled preference persists; its temporary hidden/paused state resets between questions.

## Main implementation files

- Catalog and selection: [question-bank.tsx](../src/app/question-bank/question-bank.tsx), [question-bank.module.css](../src/app/question-bank/question-bank.module.css), [page.tsx](../src/app/question-bank/page.tsx), and the existing `bank-menu` component
- Practice and tools: [bank-exercise.tsx](../src/app/question-bank/bank-exercise.tsx), [bank-exercise.module.css](../src/app/question-bank/bank-exercise.module.css), and [bank-calculator-panel.tsx](../src/app/question-bank/bank-calculator-panel.tsx)
- Session validation and question state: [question-bank-session.ts](../src/lib/question-bank-session.ts), [question-bank-practice-state.ts](../src/lib/question-bank-practice-state.ts), and their matching tests
- Loading states: [question-bank-loading.tsx](../src/components/question-bank-loading.tsx) and [bank-practice-loading.tsx](../src/app/question-bank/bank-practice-loading.tsx)

## References

[OnePrep's publicly accessible question bank](https://www.oneprep.com/question-bank) informed the subject/domain/skill hierarchy, filter placement, and practice navigation. SolvePlot retains its own palette, typography, controls, content, and authentication behavior.

The official [Bluebook tools overview](https://bluebook.collegeboard.org/students/tools) and [new and updated features](https://bluebook.collegeboard.org/test-admin/new-updated-features) informed the calculator, reference, highlighting, review, elimination, and navigation affordances. These are interface references, not an affiliation or a claim that SolvePlot reproduces the official testing environment.

## Validation and review evidence

Recorded checks: **848 application tests passed**, with lint, typecheck, production build, search audit, and client-secret audit passing. Focused tests cover session normalization, account separation, malformed storage, removed questions, recorded-check filtering, and practice status after editing an answer.

Browser review uses an isolated local harness built from the actual components and styles, with auth/navigation/progress-boundary shims and an artificial local account. It loads real Desmos. This checks rendered layout and interactions without paid inference or production writes; it is not an authenticated end-to-end solve, a live cross-device sync test, or proof of production deployment.

A separate fresh-browser check of the finished production build on `localhost:3000` confirms HTTP 200, the first guest question opening, and the sign-in gate on Next. At a 390px phone width it reports no page errors or horizontal overflow. The search audit passes against that running build. The requested 21st.dev MCP was unavailable in this session; existing components and dependencies were reused instead.

Local screenshot evidence:

- [Desktop catalog](../.solveplot-debug/question-bank-ui-review/final-desktop-catalog.png)
- [Desktop practice](../.solveplot-debug/question-bank-ui-review/final-practice-desktop.png)
- [Phone practice](../.solveplot-debug/question-bank-ui-review/final-practice-mobile.png)
- [Question navigator](../.solveplot-debug/question-bank-ui-review/final-navigator.png)
- [Answer feedback](../.solveplot-debug/question-bank-ui-review/final-feedback.png)
- [Prewritten solution](../.solveplot-debug/question-bank-ui-review/final-solution.png)
- [Tablet layout](../.solveplot-debug/question-bank-ui-review/final-tablet.png)
- [Loading state](../.solveplot-debug/question-bank-ui-review/final-skeleton.png)
- [Actual localhost guest gate](../.solveplot-debug/question-bank-ui-review/final-guest-gate.png)

The capture directory is ignored local evidence. See the [earlier implementation review](question-bank-local-review-2026-11-07.md) for the prepared progress migration and [batch review](question-bank-batch-1.md) for question provenance and mathematical checks. This frontend update does not change those content-review or account-sync limitations.


## Illustrated catalog refinement

The local catalog now has four illustrated SAT Math domain cards, searchable question rows with skill descriptions and diagrams, and rounded pill controls. Counts and completion reflect the existing question bank and saved progress. No zero-padded numbering or invented mastery scores are shown. Practice behavior and guest access are preserved.

Validation: 848 application tests, lint, typecheck, and production build passed. Local browser checks covered desktop and phone layouts, filtering, and the localhost question-bank route. No production deployment.
