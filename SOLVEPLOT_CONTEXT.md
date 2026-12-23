# SolvePlot product and design context

SolvePlot helps SAT students recognize practical ways to solve Math problems in Desmos. It is growing into a single preparation platform for Math and Reading and Writing. Keep the editable calculator central and make every section feel like part of the same product. Older references to Desmo describe this project.

## Working agreement

- Refine the UI before payments. Preserve the existing work and ask before substantial product decisions. Handle routine implementation and testing independently. Treat the preferences below as design direction, not a claim of feature completeness or permission to start a redesign.
- Keep the two Windows worktrees independent. Use $HOME\sp\4319 on localhost:4319 as the latest design candidate and $HOME\sp\4318 on localhost:4318 for comparison. Neither is a final selection. Never automatically copy changes between them. Desmo is the original development workspace and december holds SAT predictions.
- Inspect the actual working tree, including untracked files. Read AGENTS.md, README.md, PHILOSOPHY.md, package.json, docs/payments-plan.md and docs/releasing.md. Consult the installed Next.js guides under node_modules/next/dist/docs/ before writing code. Check implementation against documentation.
- Before UI work, inspect the running site and supplied screenshots. Reuse existing components and tokens. Avoid unnecessary dependencies. Verify real interactions, desktop and phone layouts, both themes, keyboard focus, reduced motion, hover, pressed, selected and disabled states. Check contrast, clipping, horizontal overflow, alignment, console errors and assets. Report unverified flows honestly.
- Preserve unfinished work, local histories and worktrees. Never automatically push, deploy, merge, force-push, reset, discard changes or delete worktrees. A GitHub backup is separate from deployment. Pushes can trigger Vercel. For explicitly authorized production releases follow AGENTS.md and docs/releasing.md, including dated public notes, release checks, source backup to SRI7979/solveplot and live verification.
- Protect private datasets, environment files, credentials, recovery material, accounts and debug traces. Use original or redistribution-approved content in the student product.

## Visual language

Use the cloud landing page as the brand reference. Study OnePrep for practice workflow, OpenAI and ChatGPT for hierarchy and spacing, Brilliant for interactive teaching and illustration, and Duolingo for tactile feedback and progress. Keep SolvePlot recognizable.

- Use DM Sans for compact headings, Inter for body text, question prompts, passages and answer choices. Preserve KaTeX for equations. Control tracking, weight and reading width. Use screen space deliberately.
- Write simple conversational English describing the action. Use “Step by step”, preserve mathematical notation and avoid em dashes, filler, marketing clichés and final periods on headings or short descriptions.
- Favor restrained neutral surfaces, purposeful whitespace, rounded actions, clear contrast and subtle motion. Use lighter charcoal or blue-gray in dark mode with distinct page, navigation and raised surfaces. Use blue for Math, violet for English and green for Learn. Keep established accents elsewhere.
- Avoid generic dashboard templates, nested cards, tiny centered layouts, oversized gaps, decorative grids, glowing blobs, excessive blur, gradients, shadows, badges, icons and colored borders.
- Preserve illustrated section headers and give their copy and actions enough horizontal padding. Omit background grids. Follow Learn cards for mostly grayscale artwork with small section accents. Keep art clear of text. Use WorkspaceBanner or StudyIntro with a matching StudySky and StudyBuddy for each section.
- Weighted buttons need a visible bottom layer. Press the top face into it and smoothly release. Flat buttons compress subtly in place. Secondary, outlined and dark controls retain their fill on hover with a gentle outer glow, brighter border and slight accent shift in text and icons. Avoid large transforms. Preserve keyboard focus.
- Match the landing Resources menu. Reuse StudyMenu for choices, with translucent rounded surfaces, backdrop blur, small icons, subtle borders, soft elevation, selected states and keyboard navigation. See src/components/cloud/flyouts.css, StudyMenu.tsx and study-menu.module.css. Avoid legacy opaque purple menus.

## Landing and navigation

Show signed-out visitors the cloud landing page at the site root. Open SolvePlot Tutor for signed-in visitors, after general sign-in, and from Try SolvePlot free. Preserve explicit return destinations for students signing in during an activity. The cloud landing page is available at `/welcome`. Tutor’s cloud gradient slides up on the first question and returns for a new chat. Question Bank and Rush share the same illustrated subject cards.

Preserve cloud animation, blue and violet atmosphere, navy transitions, translucent readable header, mathematical illustrations, interactive demos and natural media proportions. In src/components/cloud/sky-settings.js keep hero speed 0.65 and density 0.45, compact demo speed 0.58 and density 0.40. Respect reduced motion, preserve pause controls, omit fullscreen on landing demos and prevent sideways scrolling. Retain Sign in, Open solver, Instagram and YouTube. Leave TikTok out. Use real SolvePlot screenshots and graphs.

Keep the preferred original compact sidebar with subtle dividers and logical Practice, Learn and Review groups. Keep newer destinations. Choose subjects inside relevant tools, especially Question Bank. Avoid a global subject switch.

## Solver

Read PHILOSOPHY.md before touching src/lib/solver-instructions.ts, src/content/desmos-tricks.md or src/lib/strategy-selection.ts. Leave solver architecture alone during visual work.

1. Recognize structure and search the trick library before deriving a solution. Consider graphs, intersections, regressions, tables, sliders, functions, coordinate geometry, lists and filtering, restrictions, extrema, integer searches, systems and testing choices.
2. Compare plausible methods by what a student can reproduce under exam conditions. Prefer transferable techniques and simple graphs when practical. Minimize manual algebra, arithmetic, memorization and hidden derivation, even if it takes more calculator rows.
3. Verify correctness internally and validate the actual calculator steps. Rank valid Desmos methods first. Include useful distinct alternatives and an honest math fallback where appropriate.
4. Show exactly what to enter, where to click, what to read, which value answers the question and why it works. Distinguish student actions, calculator actions, manual algebra and manual calculation. Keep “Math required” collapsible directly below “Why this works”.

Keep upload, drop, paste, typed input and samples. Match image and text panel dimensions without layout jumps. Use responsive clouds with a gradual hue cycle after input. Preserve image proportions with a meaningful preview size. Remove should turn red on hover without a black box.

For evaluations retain regression and user cases. Use public Bedrock Prep questions first, then public official College Board questions as needed. Preserve URLs and IDs, verify with the real Desmos engine when available and measure student effort. Report every failure separately from cases with no useful Desmos advantage. Never invent instructions or omit failed examples.

## Study experiences

- Question Bank opens with Math and Reading & Writing cards. Keep filters above questions, clear status, bookmarks, review, explanations and focused navigation. Math needs numeric and choice answers, Desmos and reference tools. English uses a left passage and right question on desktop, stacking on small screens. Keep the removed external practice promotion out.
- Practice tests share question typography, answer controls and tools with the bank. Keep timed testing focused and distinct from learning and practice.
- Learn builds Desmos and SAT skills through short explanations, visual examples, progressive interactions, quizzes, checkpoints and meaningful progress.
- Vocabulary supports flashcards, definitions, contextual sentences, quizzes, matching, spaced review and progress.
- Keep both Solver assistance and standalone Tutor. Give hints first with full explanations on request for both subjects. Maintain math formatting and text contrast during and after streaming in both themes.
- Study Planner uses manual Math, Reading and Writing, total and target scores, available days, minutes per day and official or custom SAT dates. Keep editing simple. Avoid report uploads and bicycle-lock inputs. Long-term scheduling should adapt to demonstrated weaknesses, goals and time.

## Payments remain planned

Keep new features free to try locally and preserve free allowances. No paywalls, live checkout or production billing changes without explicit approval. Start with Stripe hosted Checkout in sandbox. Monthly Pro would raise Solver and Tutor allowances. A one-time SAT pass would provide Pro through the chosen test day with date-specific pricing and no renewal. Prices and limits remain open pending measured Solver, Tutor and image costs, usage variation, exam spikes, Stripe fees, operating costs and margins.
