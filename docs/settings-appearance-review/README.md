# Settings and Tidal appearance review

October 13, 2026 · branch `feature/settings-tidal-polish`

Settings now groups appearance, account details, and password controls with
lighter typography and consistent Tidal surfaces. The profile menu uses compact
rows and subtler borders. Appearance retains all six palettes, typography,
button/corner choices, system mode, session preferences, and reset. Its preview
shows an example question and calculator line instead of promotional copy and
an inactive button.

The dark Tidal palette uses blue-gray surfaces and muted sea-glass accents. The
visible Desmos display maps its white paper and black text to the selected dark
palette through an SVG color transfer. This overrides the API's inversion filter
without changing graph data, calculations, or the hidden verification engine.
Theme updates also leave deleted calculator rows deleted.

This follows the clear preference sections and theme choices shown in
[Linear's settings documentation](https://linear.app/docs/account-preferences).
[Desmos's API](https://www.desmos.com/api/v1.11/docs/index.html) exposes
`invertedColors`, rather than a custom dark-paper color option.

## Browser checks

Real components were rendered through a temporary local review route, with a
fictional account label; that route was removed before the final build. These
checks did not sign out, change a real password, or bypass production auth.

- 1242×892, 836×892, and 390×844, light and dark
- Settings, profile menu, Appearance dialog, and real Desmos calculator
- Every palette, font, button treatment, corner style, reset, and system mode
- Dialog Escape/focus restoration and no horizontal overflow
- Student expressions, deleted rows, and viewport bounds survive theme changes
- Existing native two-root regression still evaluates to 248, without row errors
- No browser exceptions and no paid solve/tutor requests
- Contrast checks cover normal workspace text, muted labels, and primary buttons
  across every palette in both modes

Final checks: `npm run lint`, `npm run typecheck`, `npm run build`, and all 396
tests passed. The temporary review route is absent from the production route list.

Screenshots show the actual components with the fictional review account. The
solved view uses the existing native quadratic plan, with no model request.

| View | Light | Dark |
| --- | --- | --- |
| Appearance, desktop | [Light](appearance-1242-light.png) | [Dark](appearance-1242-dark.png) |
| Appearance, phone | [Light](appearance-390-light.png) | [Dark](appearance-390-dark.png) |
| Settings, desktop | [Light](settings-1242-light.png) | [Dark](settings-1242-dark.png) |
| Settings, phone | [Light](settings-390-light.png) | [Dark](settings-390-dark.png) |
| Solved quadratic, desktop | [Light](solved-1242-light.png) | [Dark](solved-1242-dark.png) |

Screenshots were checked in Chromium/Edge. Safari and Firefox were not separately
checked. Account server actions and auth guards retain their existing handlers.
