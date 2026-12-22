# SolvePlot UI mock

Open **http://localhost:3001**. This is an editable UI copy of the app on port 3000, with local sample content in place of backend actions. Every internal destination stays on port 3001.

The first lesson’s design experiment is at **http://localhost:3001/learn/introduction-to-desmos**. All 24 lessons and seven checkpoints are available. Pill actions and compact tabs sit alongside rounded tool buttons, navigation rows, answer choices, and option cards. The native Desmos interface keeps its own controls.

Run from the repository root:

```sh
npm run dev:lesson-preview
```

Changes here update the preview only. To hand the design back for integration, provide the changed `prototypes/learn` folder. The main app runs separately on port 3000.

## Editable files

| Area | Files in this folder |
| --- | --- |
| Buttons, default type weights, spacing | `src/styles/preview-ui.css` |
| Landing page and product showcases | `src/components/landing/` |
| Solver layout and input | `app/solve/solver-workspace.tsx`, `page.module.css`, `preview-workspace.module.css` |
| Solution steps and Tutor | `src/components/solution-explanation.*`, `tutor-panel.*` |
| Learn catalog / path design | `src/learn/learn-catalog.tsx`, `learn.module.css` |
| Introduction lesson UI | `src/learn/intro-lesson.tsx`, `intro-lesson.module.css` |
| Introduction teaching and checks | `src/content/lessons/intro-journey.ts` |
| Other lessons / checkpoints | `src/learn/lesson-reader.*`, `checkpoint-reader.*` |
| Calculator and active Expressions control | `src/components/desmos-calculator.tsx`, `desmos-calculator.module.css` |
| Lesson exit confirmation | `src/components/lesson-exit.tsx`, `lesson-exit.module.css` |
| History and Saved tricks | `app/history/`, `app/tricks/` |
| Settings and appearance preview | `app/settings/`, `src/components/appearance-studio.tsx`, `appearance-settings.css` |
| Profile / sign-in / password screens | `app/profile/`, `app/login/`, `app/auth/reset-password/` |
| Sidebar and workspace shell | `src/components/preview-nav.*`, `preview-shell.*` |
| Sample problems, saved state, profile | `src/mock/` |
| Artwork and videos | `public/` |

Imports beginning with `@learn/` stay inside this preview. Imports beginning with `@/` reuse shared pure UI utilities, math rendering, fonts, theme/appearance providers, and the Desmos engine. Copy shared files into this folder before modifying them for the mock.

## Local behavior

- The landing page, Solver, Learn, History, Saved tricks, Settings, Profile, sign-in, password, FAQ, Terms, and Privacy screens are copied here.
- Solver uses three authored sample solutions. Uploaded images and typed questions stay on this device; pressing Solve displays a clearly labeled sample.
- Saving tricks, deleting entries, profile edits, sign-in/out display state, and lesson progress persist in this preview’s browser storage. Tutor replies and practice exercises are authored examples.
- There are no API route handlers, Supabase/OpenAI connections, server actions, account emails, or real problem solving. Native Desmos loads its public script and remains interactive.
- Lessons use their own content, feedback, calculator setups, and resizable divider. The Introduction uses the newer framed layout with an inline expandable calculator.
- Leaving an unfinished lesson/checkpoint opens Keep learning / Quit. Keep learning preserves the current exercise; Quit returns to Learn.

Use Settings to switch light/dark mode and customize appearance. Browser storage on port 3001 is separate from port 3000.

## Validation

Run the build before typechecking if generated route types have been removed; avoid running those two commands simultaneously.

```sh
npm run build:lesson-preview
npm run typecheck:lesson-preview
npx eslint prototypes/learn --max-warnings=0
npx tsx --test --import ./tests/no-network.ts prototypes/learn/tests/intro-journey.test.ts
```
