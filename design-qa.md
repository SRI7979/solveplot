# Question bank visual QA

Date: November 7, 2026

**final result: passed**

## Reference and scope

Source visual truth: the user's attached question-bank catalog, analytics, individual-question, checkpoint, and selected-equation screenshots in this conversation. The user requested their layout and hierarchy with SolvePlot's existing visual design, not pixel-identical reproduction. The source attachments remain in the conversation; no local source-image path is available.

The reference catalog groups skills beneath domain headings with filters, a practice action, counts, and progress. The reference exercise places a timer and tools above the question, with review marking and clearly separated choices. These structural features are present in the rendered implementation. SolvePlot typography, tokens, buttons, navigation, and real content are intentional differences. Reference question counts and statistics were not copied.

## Rendered evidence

Screenshots are under `/Users/srichalla/Documents/Desmo/.playwright-mcp/`:

- `bank-catalog-desktop.png`: 1440 × 1000; dark full-catalog local harness
- `bank-catalog-phone.png`: 320 × 740; same catalog at narrow width
- `bank-multiple-choice-phone.png`: 320 × 740; question 2 and answer controls
- `bank-multiple-choice-light-settled.png`: light multiple-choice screen after theme transition
- `bank-solution-desktop.png`: actual app with a loaded prewritten solution
- `bank-solution-mobile.png`: 390 × 844; actual app with Desmos loaded
- `bank-analytics-mobile.png`: 390 × 844; actual guest analytics
- `bank-mobile-fixed.png`: compact four-tool phone toolbar

Captures use CSS viewport pixels at device scale 1. No source-to-implementation density conversion or pixel-match score is asserted: the attached reference sizes, data, and authentication states differ. Full views establish hierarchy and responsive layout; phone toolbar, answer options, equation, and analytics captures provide focused evidence for readable controls. References were reviewed from the supplied conversation images and implementation screenshots were opened for visual inspection.

## Findings and fixes

- **P2, resolved: nested workspace padding cramped the phone screen.** The bank now owns its content spacing while the shared shell reserves only the mobile menu space. The final 390-pixel actual-app captures show readable content and no horizontal overflow.
- **P2, resolved: tool labels could overflow narrow screens.** The toolbar now has four equal-width icon-and-label controls at phone widths. Final 320- and 390-pixel captures keep Calculator, Reference, Notes, and Highlight inside the viewport.
- **P2, resolved: calculator placement consumed the narrow question layout.** Below the desktop breakpoint it stacks above the question with a bounded responsive height. The loaded mobile calculator capture shows its graph and expression panel without horizontal page overflow.
- **P2, resolved: a migration-specific error message exposed implementation jargon.** The analytics warning now explains unavailable sync and local preservation in user language.
- **Capture issue, resolved: initial light-theme screenshot was taken during transition.** The settled capture confirms the light background and legible choices. No extra theme implementation change was necessary.

## Required visual surfaces

- **Typography:** existing SolvePlot font and math renderer are retained. Headings, controls, question text, and answer choices have distinct readable sizes. Narrow-width heading wrapping is intentional.
- **Spacing:** catalog sections, toolbar, question header, choices, and feedback have consistent spacing. Individual choices remain separate tappable rows. No duplicate nested page scroll was observed in the actual guest flow.
- **Color:** existing dark/light tokens and semantic answer states are used. The checkpoint gradient/dots are explicitly requested and restrained. Theme colors remain separate from correct/incorrect semantics.
- **Images/assets:** no reference-site illustrations or proprietary assets were copied. Standard existing icons and real Desmos are used; no raster mock is substituted for the calculator.
- **Content:** section counts reflect the actual 20-question draft. Sources and solution labels identify original SolvePlot content. The removed introductory slogan and leading-zero decoration are absent from the bank.

## Interaction and accessibility checks

Verified actual guest practice, timer pause/hide, answer feedback, review marking, notes/highlight reload persistence, reference/hint dialogs and Escape, sign-in gating, analytics, and real calculator loading. Complete-catalog navigation, filters, multiple-choice checking/elimination, theme switching, and tutor error recovery were checked in the isolated account harness. Buttons and form controls have accessible labels; dialogs use native modal behavior. No horizontal overflow was measured at the reviewed widths.

No guest application exception was observed. A final localhost production-build visit logged the expected local-only 404 for Vercel's `/_vercel/insights/script.js`; Vercel analytics is not served by the local Next server. The harness produced the expected mocked tutor 503 during its explicit error-state test. Live AI and live account sync were not tested. Full assistive-technology and cross-browser audits remain future work, not claims of this visual pass.

## Follow-up

No unresolved P0/P1/P2 visual issue was found in the reviewed states. User review of the original batch and actual signed-in cross-device testing remain separate acceptance steps. Production was not changed.

## November 7 follow-up: OnePrep-close visual direction

The newest request supersedes the earlier instruction to retain SolvePlot styling inside the bank. Public OnePrep catalog/topic previews and the supplied screenshots now guide the neutral palette, flat filter controls, outlined practice banner, topic table, metric cells, and full-screen exercise hierarchy. Existing workspace navigation and real question data are preserved. The signed-in OnePrep practice interface was not accessed; its reference is the user's screenshot.

Reviewed follow-up captures in `.solveplot-debug/question-bank-ui-review/evidence/`:

- `bank-final-dark-desktop.png` and `bank-final-light-desktop.png`: settled 1440-pixel catalog views
- `bank-localhost-phone.png`: actual localhost guest catalog at 390 pixels
- `bank-final-light-small-phone.png`: 320-pixel full-catalog harness
- `bank-calculator-mobile-loaded.png`: actual Desmos component with two loaded rows and readout 66
- `bank-guest-auth-overlay.png`: actual guest sign-in handoff above the exercise
- `bank-final-analytics-desktop.png`: full-catalog harness with recorded sample activity

Resolved two interaction issues found during review: background page scrolling behind the full-screen exercise, and loading a calculator above the visible phone viewport. The exercise now locks/restores document scrolling, retains its own scroll area, and brings an offscreen calculator into view when opened or loaded. Keyboard focus stays inside the modal and returns to the catalog heading on exit. Native nested dialogs and the sign-in handoff were checked. No horizontal overflow was measured at 320, 390, or 1440 pixels. In the reviewed dark exercise, answer borders have approximately 3.17:1 contrast against their surface.

Validation: 825 tests, lint, typecheck, build, client-secret audit, local search audit, and diff checks passed. No paid AI requests or deployment. Cross-device sync and a full assistive-technology/browser matrix remain unverified. Final result for the reviewed local visual and interaction states: passed.

## Question bank controls and theme correction

The latest request replaces the independent black palette with the surrounding workspace theme. Updated the bank, exercise, and analytics surfaces and replaced native selects with custom accessible menus. Search now has one rounded focus border with an integrated clear action. Default filter labels fit small screens; longer selected labels truncate visually while retaining their full accessible names.

Reviewed `.solveplot-debug/bank-ui-fix-final-desktop.png`, `bank-ui-fix-menu.png`, `bank-ui-fix-mobile-menu.png`, `bank-ui-fix-mobile-light.png`, and `bank-ui-fix-exercise-light.png`. No horizontal overflow at 320/390/1440 pixels. Menus remain within phone bounds; keyboard selection, Escape, Tab, Home/End, typeahead, and outside dismissal work. Field outlines are no longer doubled. Full-catalog screenshots use the existing sample-account harness rather than a real signed-in session. No deployment.

## Question bank interaction follow-up

The editable search field replaces the extra Search toggle. The floating calculator supersedes earlier inline/stacked placement: rounded white chrome, bounded height, a drag handle with keyboard movement, minimize, and close. Retained calculator entries survive minimize and reopen. The final actual-app phone capture is `Documents/Desmo/bank-guest-localhost-final.png`; the loaded panel measures 366 by 540 pixels in a 390-pixel viewport, with no horizontal overflow.

Bank solutions now render through the actual solver explanation component. Reviewed the idea, requirements, row controls, and result at desktop and phone widths. Timer pause/hide and saved unfinished attempts were checked, including exiting, reloading, and continuing with the same answer and elapsed time. Real DOM selections verified prose and math highlights, persistence, individual removal, and clear-all. Touch hardware and a full assistive-technology matrix were not tested.

Fresh actual-app guest checks passed: editable search, practice launch, timer pause, highlight creation, shared solution display, calculator load/minimize, and next-question sign-in gating. No application exceptions occurred. Signed-in local progress currently returns 503 because the prepared database migration is unapplied. Complete-catalog checks used the sample-account harness; cross-device sync remains unverified. No paid AI request, commit, or deployment was made.

Validation: 836 full application tests, then 30 targeted tests after the resume refinement; lint, typecheck, final build, client-secret scan, local search audit, and whitespace checks passed.
