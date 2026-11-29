# Desmos discovery and student effort — November 12, 2026

Implemented locally in `Developer/SolvePlot-landing`. No deployment, model change, database migration, or change to inference routing. The existing 80-strategy library, family planners, mathematical validators, bounded retries, and lazy explanations remain in place.

## Why the easier method was missed

The candidate prompt explicitly said to **always consider direct bracket regression before coefficient lists** for small systems. It did not sufficiently distinguish copying equations from constructing coordinate substitutions. The execution and presentation contracts also treated every entry as an expression, so an actual table was not available as a first-class teaching step.

Ranking already considered mathematical effort, but repeated coordinate substitutions could escape its observable construction cost. Ranking cannot recommend a representation absent from the candidates. In the two fresh baseline target cases, discovery instead produced rearranged identity fits and coefficient brackets; it never proposed the approved graph-to-table workflow.

## Changes

- **Discovery:** ask whether copying the givens, reusing graph points, fitting the unchanged model, or using a graph/slider/list removes student construction. Removed the blanket bracket-first wording. Added the approved example to the human-approved gold set and extended strategy 61 without removing other strategies, including relative positions (80).
- **Ranking:** repeated coordinate substitution inside a bracket carries an observable construction cost. Ordinary brackets that copy supplied equations, and function evaluations such as `f(1)`, do not receive that penalty. No universal preference for tables was added.
- **Exactness:** independently certify two distinct axis intercepts of a copied affine equation with rational arithmetic. Sufficiently precise matching decimals can then become proved fractions. For an eligible infinitely-many-solutions system, the copied second model can independently establish the requested exact coefficient. Wrong points, unsupported nonlinear cases, and approximate measurements do not receive that certificate.
- **Native tables:** after ordinary validation, certified paired intercept columns become one native Desmos table. Both columns survive rendering, copying, saved methods, tutor grounding, calculator verification keys, and method switching while explanations load. Other list workflows remain intact.
- **Explanation:** explicitly require the source, purpose, calculator operation, and next action for each row; explain graph clicks, paired coordinates, subscripts, and `~`. Math Required names concepts, manual algebra, manual calculations, student actions, and Desmos operations. A checked fraction is distinguished from a rounded graph label or fitted decimal.
- **Evidence guard:** fresh generated explanations cannot attribute an exact check to SolvePlot without an attached independent certificate. The audit exposed this failure in three unrelated explanations; the new guard rejects those claims. Existing authored planner explanations keep their existing verification path.
- **Table validation:** the real Desmos API can report a clean parent table even when a cell is invalid. A strict paired-literal-data check now rejects malformed cells and mismatched columns before that result can be trusted.

The exactness code certifies an already-generated workflow; it does not inject the supplied problem's method or hardcode its coefficients. Native table packing is currently deliberately limited to certified affine-intercept data. This is not a general exactness prover for arbitrary graph points or nonlinear fits.

## Fresh generation, replay, and independent checks

All live calls used the existing GPT-6.1 Terra / Low / priority configuration. The new example is in the prompt, so its success is **not held-out accuracy**. The changed-fraction variant is a transfer check within the same family. The runs are small, not a statistical guarantee.

| Check | Result |
| --- | --- |
| Fresh baseline: approved example + fraction variant | Table workflow proposed in 0/2 runs |
| Fresh updated discovery: both cases, twice each | Table workflow proposed and preferred in 4/4 runs |
| Approved example alternative | Coordinate-substitution bracket retained in both updated runs that generated it |
| Native family-plan insertion for the two target cases | None; raw model output already supplied the graph, paired data, and fit |
| Real Desmos, fresh retained calculator candidates across all cohorts | 24/24 expression batches clean; available numeric readouts passed the existing tolerance checks |
| Existing gold calculator-row replay | 95/95 expression batches clean; replay is not fresh discovery or proof of all methods |
| Existing native-planner outputs checked separately | 3/3 calculator batches clean, including the radical-root and integer-list corrections |
| Malformed native-table negative control | Rejected after the table-validation fix |

Real Desmos fitted `a = 1.5` for the approved example and `b = 14/15` numerically for the changed coefficients. Independent rational checks justify the exact displayed answers `3/2` and `14/15`; those are not claims that Desmos's graph labels display fractions.

### Unrelated families

| Case | Fresh discovery and limitations |
| --- | --- |
| Three points on a quadratic | A bracket using function evaluations won; a table/list alternative remained available. No blanket table preference. |
| Polynomial identity | Original-side identity regression won; expected sum `-8` was observed. |
| Tangency | A slider won with a graph-each-choice alternative; the student still must recognize a single touching point. |
| Parallel lines | Slider method remained preferred. A derivative alternative was not freshly generated in the updated comparison; no claim of consistent derivative discovery. |
| Relative positions | Shifted-position regression remained usable; the explanation disclosed recognizing the translation and entering shifted data. |
| Radical root form | Fresh graph/root regression reached approximately `248.0005`, requiring integer rounding. The existing native planner instead supplies its checked bracket workflow with an explicit rounded readout of `248`. These are distinct results. Fresh prose still needs better root-click instructions. |
| Integer coefficient/list case | Fresh discovery produced a slider plus bracket, **not** the expected list filter. The existing planner supplied the integer-list method, which worked in real Desmos. One raw explanation failed the existing manual-work disclosure validator; that failure was retained in the report. |
| Official SAT perpendicular slope | Fresh derivative regression returned approximately `-0.142857`; mapping to `-1/7` requires understanding perpendicular slopes. A direct mathematical alternative was also generated. |
| Official SAT `x² = -841` | Fresh graphs correctly had no intersections. This is executable but offers little benefit over knowing a real square cannot be negative. |

Seven additional fresh generalization cases produced the expected answer labels/values. That does not establish seven perfectly taught, exact, independently proved workflows: the root precision, list-discovery miss, and disclosure failure above remain meaningful limitations.

The initial generalization explanation audit passed existing checks in 6/7 cases. Manual inspection additionally caught unsupported exact-check claims in three of those six. After adding the evidence guard, fresh reruns of those three passed without those claims. The three refined target/relative-position explanations also passed and were inspected for concrete student actions. No failed output was silently discarded or retried by the evaluation scripts.

Public Bedrock problem pages were attempted first, but the selected pages redirected to sign-in. The approved fallback used official [SAT Practice Test 6](https://satsuite.collegeboard.org/media/pdf/sat-practice-test-6-digital.pdf), Math Module 2 questions 17 and 18, with its [official answer explanations](https://satsuite.collegeboard.org/media/pdf/sat-practice-test-6-answers-digital.pdf). Other cases are existing human-approved regressions, the supplied example, or an explicitly authored coefficient variant. Journals retain source IDs/URLs separately from reviewed method judgments.

## Latency and cost

| Cohort | Calls | Median discovery latency | Total API cost |
| --- | ---: | ---: | ---: |
| Before, four matched cases | 4 | 10.98 s | $0.266566 |
| After, same four cases | 4 | 11.69 s | $0.278876 |
| Target repeat | 2 | 11.38 s | $0.033296 |
| Additional generalization | 7 | 8.52 s | $0.318116 |

The matched discovery prompt grew by about 1,000 input tokens. The measured median increased 0.71 seconds in this very small sample; there is no evidence of a latency improvement. No extra unconditional inference call was introduced. Cohort costs include different cache behavior and must not be treated as a stable per-solve quote.

**Total recorded API spend: $1.049703 of the newly authorized $4 cap**, across 17 discovery calls and 16 explanation calls. No unsettled charges are recorded. Token-counting time is excluded from discovery latency. No alternative production model was selected.

## Verification and local evidence

- `npm test`: 887 passed, zero failures; tests run with the repository's network-blocking import.
- `npm run lint`, `npm run typecheck`, and `npm run build`: passed.
- Real component/browser review at desktop and phone widths, light and dark: native table display, exact-fraction cells, copy output, method switching, no horizontal overflow or browser errors. This used recorded outputs and mock authentication, not authenticated production E2E.
- Local app remains available at `http://localhost:3000/solve`.

Local audit artifacts are under `.solveplot-debug/student-effort-20261112/`: frozen before/after requests and journals, `budget.json`, raw-only `selection.json`, separate `pipeline-selection.json`, `engine.json`, `engine-fresh-final.json`, `engine-native.json`, `readout.json`, explanation audits, browser screenshots, and check logs. `before-source.tar.gz` preserves the inspected pre-task source. The audit scripts are `scripts/compare-student-effort.mts` and `scripts/check-student-effort-explanations.mts`; they use a shared spending ledger and do not automatically retry failed evaluations.

This improves discovery and blocks specific observed failures. It does not guarantee the easiest method on every future question. Exactness certification is conservative, fresh list discovery still missed one case, and some graph-driven explanations still need stronger click/read instructions. Those limits are separate from the successful target workflow and existing planner corrections.
