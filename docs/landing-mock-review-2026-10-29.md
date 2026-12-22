# Landing mock review

The landing prototype is available at **http://localhost:3000/** from branch `feature/landing-from-mock`, in `/Users/srichalla/Developer/SolvePlot-landing`. It starts from commit `2c56ac4`. The uncommitted main checkout was not copied or edited. The owner approved replacing its port-3000 preview. Port 3001 remains untouched.

## Implementation

The static mock is now server-rendered React sections with scoped CSS, locally served DM Sans and Newsreader through `next/font`, and server-rendered KaTeX. The light-only landing preserves the supplied layout, wording, images, hover curves, arrow animations, glow, and button press depths. It does not change the app's stored theme.

Small client components manage the Learn tabs, keyboard navigation, responsive recordings, and media guards. Only the selected recording loads, within 250 pixels of the viewport. Videos pause offscreen; reduced motion uses still posters without video downloads or CSS animations. Screenshots and recordings cannot be dragged, expanded, or interacted with. All internal route links use Next Link with prefetch disabled, avoiding background workspace requests.

Only 27 referenced assets were copied to `public/landing/` (approximately 20 MiB, mostly video). Ten obsolete landing-only component/CSS files were removed after checking imports. Shared legal/footer, FAQ, guide, and solver sample components remain. Homepage metadata and JSON-LD are unchanged. The original attribution notice is retained below the new footer links.

## Link map

| Placement / label | Destination |
|---|---|
| Header and footer SolvePlot logo | `/` |
| Header Solver | `#solver` |
| Header Learn | `#learn` |
| Header AI Tutor | `#tutor` |
| Header Saved tricks | `#history` |
| Header Guides | `#guides` |
| Header FAQ | `#faq` |
| Header Updates | `/updates` |
| Header Log in | `/login` |
| Header Open solver, hero Open SolvePlot, solver-section Open solver, closing Open solver | `/solve` |
| Hero New / lesson-count chip | `/learn` |
| See the tutor on a sample | `/solve` |
| Start learning, Desmos skills selected | `/learn` |
| Start learning, SAT math selected | `/learn?path=sat` |
| How to use Desmos on the SAT | `/guides/desmos-sat` |
| Systems of equations | `/guides/systems-of-equations` |
| Regression | `/guides/regression` |
| Quadratic equations | `/guides/quadratics` |
| FAQ support and footer Support | `BRAND.contact.href` (configured support mailto, default `support@solveplot.com`) |
| Footer Solver / Learn / History / Saved tricks | `/solve` / `/learn` / `/history` / `/tricks` |
| Footer Guides / Updates / FAQ | `/guides` / `/updates` / `/faq` |
| Footer Desmos calculator | `https://www.desmos.com/calculator` (new tab, noopener noreferrer) |
| Footer Privacy Policy / Terms of Use | `/privacy` / `/terms` |
| Footer Attribution | `#project-notices` |
| Instagram | `https://www.instagram.com/solveplot/` |
| YouTube | `https://www.youtube.com/channel/UCoKUGCYBftdoaTkxzgyPK_Q` |
| TikTok | `https://www.tiktok.com/@solveplot` |
| Existing attribution license links | React, Next.js, KaTeX, and Lucide license URLs, unchanged from the original footer |

Social destinations come from `BRAND.socialProfiles`, have accessible labels, and open with `noopener noreferrer`.

## Copy and behavior notes

All 24 lesson titles match the catalog. Counts match and are derived from available content: 12 Desmos lessons / 3 checkpoints, 12 SAT lessons / 4 checkpoints, and 4 guides.

The supplied guide-card labels intentionally differ from full page titles. They remain exactly as supplied:

| Mock label | Existing guide title |
|---|---|
| How to use Desmos on the SAT | How to use Desmos on SAT Math |
| Systems of equations | Solve SAT systems of equations with Desmos |
| Regression | When to use regression on SAT Math in Desmos |
| Quadratic equations | Solve SAT quadratic questions with Desmos |

There is no sample-opening URL in the existing solver. The tutor CTA opens `/solve`; use its **Use sample** button. No new solver behavior was introduced. The old homepage had no personalized account menu; its auth-independent rendering is preserved. The existing `/login` route still redirects authenticated visitors to the solver. No live sign-in or paid inference was performed.

The required attribution adds a footer disclosure absent from the visual mock. Otherwise the measured section bounds match the mock at all four requested widths. The mock's sample completion ticks are illustrative, not the visitor's personal lesson progress.

## Verification

- `npm run typecheck`: pass
- `npm run lint`: pass, no warnings
- `npm test`: 696 / 696 pass; network-disabled test harness
- `npm run build`: pass
- `npm run audit:search -- --base=http://localhost:3004 --verify`: pass, 38 routes, 2 resources, and 21 crawler-user-agent checks against the local app
- `npm run audit:secrets`: pass
- `git diff --check`: pass
- Browser checks: 1440, 1024, 820, and 390 pixels, each with light and dark app preferences; no horizontal overflow or theme-induced layout/color changes
- Interaction checks: both tab paths, keyboard tab selection, all six desktop/phone video variants, active playback, deferred video downloads, link targets and anchor targets, hover glow without movement, 3-pixel button press, arrow animation, media guards, and reduced-motion stillness
- Unrelated routes: `/solve`, `/learn`, `/guides`, and `/history` produce pixel-identical before/after desktop screenshots in an isolated guest browser with external requests blocked

The port-3000 smoke check returns HTTP 200, includes the new landing and attribution, and emits no console errors. The browser reports four nonblocking unused font-preload warnings from the shared font setup; that global setup was left unchanged to preserve other pages.

Evidence is local under `.solveplot-debug/landing-port/`. Signed-in data and live AI requests were not used. No commits, pushes, release publication, or production deployment were made. A dated release note and fresh checks are still required after approval to deploy.

## Review adjustment

At the owner’s request, both decorative video headers (URL label and three dots) were removed. The solver and Learn recordings now fill their rounded frames directly. Learn tabs still switch the topics, recording, and Start learning destination. This supersedes the mock’s window-bar presentation; production remains unchanged.

## Mobile layout follow-up, October 30

The phone Learn section now uses one recording without the duplicated first-lesson card below it. Topics and the recording have separate surfaces instead of nested borders. Level labels and subtitles stack, with distinct level dividers; the SAT topic panel uses less padding and smaller chips. Phone tabs have equal widths and comfortable tap targets.

The landing page also has a mobile navigation disclosure, shorter section spacing, roomier Tutor content, and compact guide cards. Escape, outside clicks, leaving focus, and choosing a link dismiss the menu. The desktop header retains its existing navigation. All styles remain scoped to this landing page.

Validation: build, lint, typecheck, nine metadata/brand regression tests, and diff checks pass. Browser checks cover 320, 375, 390, 430, 600, 820, and 1440px layouts with no page horizontal overflow. Both learning tabs, their destination links, keyboard selection, phone recordings, and reduced-motion posters work. The 1440px Hero, Tutor, and Learn captures are byte-identical before and after. Evidence is in `.solveplot-debug/mobile-refinement/`. This follow-up is local on port 3000 and has not been deployed.
