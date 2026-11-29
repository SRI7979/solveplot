# Relative positions: a simpler table method for offset lines

Local change in `Developer/SolvePlot-landing`, November 6, 2026. Terra 6.1 Low, the full library, bounded recovery, lazy explanations and the existing mathematical checks remain. No model switch, deployment, commit, UI change or new unconditional model call was added. No paid request was made, so **nothing here is a measured improvement in fresh model discovery**.

## The question

`(k, 13)` and `(k + 7, −15)` are on a line, and the line's y-intercept is `(k − 5, b)`. Find `b` (33).

The packed bracket regression `[mk+b,m(k+7)+b,k-5]~[13,-15,0]` is correct and stays available as an alternative. The human-approved method is a table anchored at the first point (`x=0` and `x=7`), a fit, and the vertical line `x=-5` clicked against the fitted line. The student never solves for `k`, computes a slope, or writes the line formula over symbolic coordinates.

## Why the packed regression won

Evidence is the saved solve for this exact question in the local cache, which holds two generations 34 seconds apart (prompt versions `d66f…` and `288e…`). The cache keeps only the methods that survived, not rejected candidates, so a candidate that was generated and then dropped cannot be seen. Both generations show the same shape:

| | Generation `d66f…` | Generation `288e…` |
|---|---|---|
| Methods listed | packed bracket regression, a six-row table that first solves `k-5~0; k=5`, substitution | packed bracket regression, a table `x_{1}=[5,5+7]` that hides `k=5`, direct arithmetic |
| Packed regression charge | 1 fact, 1 derivation (total 9) | **0 fact, 0 derivation ("no algebra", total 2)** |
| Table charge | 1 fact, 1 derivation | 1 derivation |
| Winner | packed regression | packed regression |

Findings, by the handoff's letters:

- **A (never generated): confirmed in both generations.** The only table the model proposed was anchored at the solved value of `k`. The table anchored at 0 never appeared among survivors.
- **B (retrieved but unused): no.** Retrieval matched no recipe (`structures: []`, low-confidence fallback), so the model received the complete library but no hypothesis. Library strategies 14 and 30 assume numeric coordinates, and nothing taught re-anchoring a shared unknown offset.
- **D (ranked lower): yes, partly.** The packed row builds the line formula over unknown coordinates and reads "y-intercept" as `x=0`. One generation charged that; the other reported zero, and nothing on the server enforced it. With the charge at zero, two rows beat a four-row table on typing.
- **C and F: not observable** from the cache. No deterministic plan covered this structure, so F did not apply.

## What changed

- **Library strategy 80** (`desmos-tricks.md`): positions given from one unknown offset, re-anchor at 0, fit, read a vertical line. It uses different numbers from the supplied question, names the fitted intercept `h` so it does not reuse the question's `b`, shows the hidden-derivation versions as BAD, and lists when not to re-anchor: the offset is requested or appears in another condition, the shape is not unchanged by sliding sideways, the position is absolute, or the fit is approximate. Strategy 14 points to it. The library now has 80 strategies.
- **Retrieval and trace** (`strategy-retrieval.ts`, `library-trace.ts`): a loose `symbolic-offset-points` cue (two or more positions sharing one letter, with an offset) retrieves strategy 80 as a search hypothesis carrying the same limits. The development trace flags a missed `linear-regression` for the same wording. The cue is deliberately looser than the exact plan.
- **General discovery wording:** the existing challenge now also asks whether unknown offsets can be removed by re-anchoring at 0 and whether a fitted letter reuses a question letter for a different quantity. Explanation instructions now ask, for every row, where its information came from, what Desmos does with it and what to look for next, and for naming any built expression or convenient choice in Math required. No new call, no new model round.
- **Cost floor** (`strategy-selection.ts`): a bracket regression that writes a line over symbolic positions is charged one derivation, and one fact when an intercept clause becomes "this position equals 0". The model's own report cannot lower it. The charge applies only when the question prints positions from a shared offset. No technique family is ranked above another.
- **Backstop plan** (`relative-positions.ts`, chained in `desmos-native-plans.ts`): for the complete structure only, exact fraction arithmetic produces the four rows, the answer and an explanation with Math required filled in as Concepts, Manual algebra: None, Manual calculations: None, Desmos. It declines unless every condition holds: two known points and one unknown height on a line, all offset from one letter that appears nowhere else, and the question asks for that height. It reads inline coordinates and a printed `k | 13` table. It does not replace model discovery for anything else.
- **Gold 017 and cases 105–107.** The supplied question and method are human-approved gold (the approval is pinned by hash in the existing guard test). Case 106 changes the numbers and puts the second point to the left. Case 107 asks for the offset itself, where the dedicated plan must decline. Cases 106 and 107 are agent-authored silver.

The app enters the table as two lists, `x_{1}=[0,7]` and `y_{1}=[13,-15]`, as strategy 14 does, because calculator rows are expressions, not Desmos table objects.

## Results

**Offline deterministic replay** (not model discovery):

- The two saved generations, replayed through the new code, now both select the relative-position table, with the packed regression kept (1 fact, 1 derivation, total 9) and the math way kept.
- A/B replay of recorded benchmark runs, one copy without this change and one with it: **identical output for both replayable runs** (94 and 47 recorded records; 10 and 8 defaults differ from the *recorded* defaults, equally in both copies, from earlier changes). Two other recorded runs were not replayable and one printed nothing.
- A scan of all 103 evaluation problems fires the retrieval cue only on the three new cases and the exact plan only on 105 and 106, with correct answers. No false positive.

**Real calculator verification** (Desmos v1.11.4, headless Chrome):

- All four checked row sets, the plan for 105, 106, the case 107 gold and the original packed alternative, ran with 0 engine errors and 0 server-rule failures.
- Fitted values: `m=-4, h=13` for 105 (and the fitted line is drawn, so `x=-5` meets it at `(-5, 33)`), `m=3, h=8` for 106 (`(4, 20)`), and `m=-4` for 107.
- This verifies the rows and fitted values. It does not verify a student's explanation reading.

**Fresh model discovery: not measured.** No new generation was requested, so there is no new discovery rate, answer-quality, latency or cost figure. The two outputs above are the only real model outputs examined. The plan guarantees the preferred method for this structure whatever the model proposes, which is a backstop and not proof of better discovery on other questions. The prompt gained one short sentence and the library one strategy (about 2655 characters of library text), so the provider prompt cache must warm again and end-to-end impact is unmeasured. The ledger is untouched.

**Validation:** 771 application tests, lint, typecheck, 103 valid evaluation cases plus 17 gold solutions, the budget tests (5) and diff checks pass. A webpack production build and the client-secret audit pass in a temporary copy; the copy avoids disturbing the running development server, and the default Turbopack build was not usable there because of its symlinked `node_modules`.

## Limits

- The plan covers three points on one line with one shared offset. Other structures with a shared offset, such as exponentials or two lines, depend on the model finding strategy 80.
- The packed-regression charge is observable only for that row shape. A differently written symbolic fit is not charged by this rule.
- A future call can still propose only the packed regression; the plan then replaces the default for the recognized structure only.
- Whether students find the explanation clear is untested. There was no learner study.
- A release note is required before any production deployment (`docs/releasing.md`); none was added because nothing is deployed.

Reproduce the free checks:

```sh
node --import tsx --test tests/relative-positions.test.ts
npm test
npm run lint
npm run typecheck
npm run eval:validate
node --import tsx --test evals/benchmark/api-budget.test.ts
git diff --check
```
