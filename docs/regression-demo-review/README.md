# Continuous regression hero — October 14, 2026

Preview: http://localhost:3001. Branch: `feature/continuous-regression-demo`.
The previous six-picture recording has been removed from the public assets.

## Finished sequence

One continuous 12-second scene, sampled at 24fps:

1. The cursor picks up the question card and carries it into the upload area.
2. The drop area responds, the cursor selects Solve, and a brief processing state follows.
3. The same app frame expands to show the recommended quadratic regression.
4. The cursor enters the pairs `(1, 8)`, `(2, 15)`, `(4, 35)` into columns `x₁`, `y₁`.
5. It enters `y₁ ~ ax₁² + bx₁ + c`; the real Desmos engine fits `a=1`, `b=4`, `c=3`.
6. It points at the plotted data, enters `a(10)² + b(10) + c`, and reveals **143**.
7. The readable result holds for over two seconds. The frame then returns to the
   original upload state with a matching final/first frame, without a white flash.

The video uses the application's logo, Tidal tokens, upload styles, equation
renderer, and solution styling. The desktop recording includes the actual Desmos
table and expression UI. The phone recording uses a larger, focused presentation
of those same entries alongside the actual Desmos graph; it is independently
composed rather than a scaled desktop capture.

This is a guided demonstration, not a live solve or a solve-time claim. Inspection
confirmed that Desmo inserts expression rows but does not automatically create
native Desmos tables. The cursor therefore performs the table entry as student
work. The public hero runs no calculator, solve, or tutor requests. The graph,
fit parameters and numeric answer were verified using the real calculator during
recording. See [Desmos's table API](https://www.desmos.com/api/v1.11/docs/index.html#document-table-columns).

## Review artifacts

- [Desktop hero](hero-1363.png), [phone hero](hero-390.png), [tablet hero](hero-768.png)
- [Desktop drag](desktop-36.png), [table entry](desktop-108.png), [curve](desktop-156.png), [answer](desktop-230.png)
- [Phone drag](phone-36.png), [phone answer](phone-230.png)
- [Engine checks](recording-checks.json), [browser checks](browser-checks.json)
- Playable assets: `/demo/regression-desktop.webm` and `/demo/regression-phone.webm`

The player has pause/replay, optional captions, muted looping, offscreen pause,
reduced-motion behavior, reserved dimensions and separate static posters. The
existing coastline/lighthouse remains the surrounding hero artwork.

The appearance marketing section is removed, including its unused old export.
History and Saved tricks now have a small interactive sample, and Ask AI Tutor
remains demonstrated with a clearly identified prepared response. No unbuilt
features are advertised as available.

## Checks

Both recordings validate the fit and answer against Desmos, with zero expression
errors. The public browser review covers full playback and the loop on desktop
and phone; tablet layout; readable end states; History/Saved tricks tabs; Ask AI
sample; reduced motion; no-JavaScript poster/signup; failed-media fallback;
and zero initial calculator/model requests. Data and account examples are fictional.

`npm test`: 411 passing tests. Use `npm run lint`, `npm run typecheck`, `npm run build`,
and `npm run audit:secrets` for the normal repository checks.
All four checks passed for this change. The temporary recording/review routes are
absent from the production build. [Loop-frame measurements](loop-checks.json)
show identical desktop endpoints and a 0.02/255 mean channel difference on phone.
The desktop video is about 937 KB; phone is about 563 KB, with only one selected
for the viewport. Posters provide immediate content before playback.

To reproduce: install the temporary recording route with
`node scripts/coastal-review-routes.mjs install`, run the dev server, and run
`scripts/record-product-demo.mjs` with `PLAYWRIGHT_MODULE` and `FFMPEG` set.
Run `scripts/review-regression-demo.cjs` against that server for the browser review.
Stop the dev server, then remove the temporary routes with
`node scripts/coastal-review-routes.mjs remove` before building.

## Approved for a future update

The owner approved keeping a **Saved tricks review queue** for a future update:
resurface a saved technique, let the student retry the original question, and
reveal the saved method afterward. It is not part of this implementation or the
landing page's current feature claims.
