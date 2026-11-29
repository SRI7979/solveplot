# Question bank: first review batch

Prepared November 7, 2026. **Local draft, awaiting user approval. Do not deploy this batch until reviewed.**

These 20 questions were written originally for SolvePlot. They are not copied College Board or Bedrock questions, altered-number versions of those questions, official SAT items, or official Desmos solutions. Changing a published question's numbers or wording would not by itself establish permission to republish it. The [College Board content-domain overview](https://satsuite.collegeboard.org/practice/content-domains) informed the topic taxonomy only; it did not supply question stems.

The catalog covers all 19 SAT Math skill categories: five Algebra questions, four Advanced Math questions, seven Problem-Solving and Data Analysis questions, and four Geometry and Trigonometry questions. Nonlinear equations has a second question. This is topic coverage, not comprehensive coverage of every problem variation. The provisional author-assigned difficulties are six Easy, eight Medium, and six Hard; they have not been calibrated against student performance or official SAT difficulty labels. Nine questions use four choices and eleven use numeric responses.

## Review list

| ID | Domain / skill | Difficulty | Answer | Preloaded method |
|---|---|---|---|---|
| qb-001 | Algebra: linear equation in one variable | Easy | 7 | Enter the original equation and read the vertical line's x-coordinate |
| qb-002 | Algebra: linear function | Easy | 66% | Define the given battery model and evaluate B(4) |
| qb-003 | Algebra: linear equation in two variables | Easy | 11 | Use the supplied x-coordinate and read the horizontal line's y-coordinate |
| qb-004 | Algebra: linear system | Medium | 9 adult tickets | Graph the ticket-count and price equations; read their intersection |
| qb-005 | Algebra: linear inequalities | Hard | (10, 10) | Test all four coordinate pairs in matching lists against both limits |
| qb-006 | Advanced Math: equivalent expressions | Hard | -12 | Fit the given quadratic forms at three inputs, then add their coefficients |
| qb-007 | Advanced Math: nonlinear equation | Hard | 5.16 | Graph both sides and round the greater intersection x-coordinate |
| qb-008 | Advanced Math: nonlinear function | Medium | 307.2 grams | Evaluate the supplied exponential function at six days |
| qb-009 | Data analysis: ratios, rates, and units | Easy | 150 milliliters | Calculate the concentrate's share of the whole mixture |
| qb-010 | Data analysis: percentages | Medium | 240 dollars | Fit the original price through the two successive percentage changes |
| qb-011 | Data analysis: one-variable data | Easy | 16 | Fit the missing list entry using the mean command |
| qb-012 | Data analysis: two-variable data | Hard | 76 | Fit the specified quadratic to the three data points, then evaluate it |
| qb-013 | Data analysis: conditional probability | Medium | 3/4 | Use the chess-player subgroup as the denominator and divide |
| qb-014 | Data analysis: sample statistics and margin of error | Medium | Plausible population interval of 44% to 52% | Conceptual interpretation; no meaningful Desmos shortcut |
| qb-015 | Data analysis: studies and experiments | Easy | Association does not establish causation | Conceptual interpretation; no useful calculator operation |
| qb-016 | Geometry: area and volume | Hard | 8 centimeters | Add the cylinder and cone volume formulas and fit the missing height |
| qb-017 | Geometry: lines, angles, and triangles | Medium | 15 | Fit the proportion formed from explicitly corresponding sides |
| qb-018 | Geometry: right triangles and trigonometry | Medium | 3/5 | Calculate opposite / hypotenuse with the Pythagorean theorem |
| qb-019 | Geometry: circles | Medium | 4 | Fit the multiplier of pi in the given arc-length form |
| qb-020 | Advanced Math: nonlinear equation | Hard | -34 | Fit the original polynomial to zero at both supplied roots, then add coefficients |

## Solution quality and behavior

All answers, hints, row explanations, and result explanations are stored in the catalog. Opening or checking a question does not generate a solution or require a model request. An Ask AI follow-up is a separate, explicitly chosen tutor action, with the existing account and request protections.

Each calculator row explains its source, purpose, operation, and next useful action. The Math Required text identifies setup that the learner still needs to understand, such as forming a probability denominator, matching triangle sides, recognizing a volume formula, or rounding a graph coordinate. Calculator arithmetic does not remove those reasoning requirements.

There are 18 calculator workflows and two conceptual statistics questions. The latter remain in the batch for complete skill coverage. They are not labeled calculator failures and do not contain invented or ceremonial Desmos rows. The displayed methods are authored and reviewed candidates for efficient learning workflows, not a proof that each is globally optimal among all possible methods.

The fixed guest preview is `qb-001`. Guest navigation metadata includes IDs, titles, skills, and difficulty, but not the other 19 prompts, answers, or solutions. The complete catalog is intended for server-side use; the authenticated content response supplies the additional questions. All items remain `pending-user-review` in their provenance until the batch is approved.

## Validation and review procedure

Nine offline content tests pass. They check all 20 answers independently against the original conditions, render the prompt math and calculator rows with KaTeX, verify complete skill/difficulty coverage, distinguish conceptual methods, check safe numeric/fraction grading, and keep navigation summaries free of answers and solution text. The touched TypeScript files pass ESLint.

The [real Desmos audit](../evals/reports/evidence/question-bank-batch-1-20261107-desmos.json) checks the unchanged authored rows with the application's preflight engine and Desmos API v1.11.4. All **18 calculator plans run without errors**, and the same 18 pass the static row checks. All **14 configured scalar/list readouts match** their reviewed values in the [readout comparison](../evals/reports/evidence/question-bank-batch-1-20261107-readouts.json). Question 5's first inequality list was also checked as `[119,91,122,110]`, matching its explanation. The audit script's separate historical regression fixtures are unrelated to this question batch.

The remaining four methods were additionally loaded in a visible standalone Desmos calculator with the authored graph windows. Selecting their graph features produced the [recorded coordinate labels](../evals/reports/evidence/question-bank-batch-1-20261107-graphs.json): `(7,0)` for question 1, `(0,11)` for question 3, `(9,7)` for question 4, and `(5.16228,17.32456)` at question 7's greater crossing. These labels match the Read the Result instructions, including the distinction between x and y and question 7's rounding to 5.16. Independently calculated coordinates directed the audit clicks; no answer point or diagnostic calculator row was inserted into the plans. This verifies the calculator interactions in a standalone browser harness, not the app's full authenticated practice flow.

The real-engine audit input is `.solveplot-debug/question-bank-batch-1-plans.json`, with 18 plans. Expected scalar/list outputs and graph windows are in `.solveplot-debug/question-bank-batch-1-expected.json`. Graph screenshots and the graph-click harness remain in the same ignored local debug directory. No AI request, new API spending, or deployment was used for this validation.

Free offline reproduction:

```sh
node --import tsx --test --import ./tests/no-network.ts tests/question-bank-content.test.ts
npx eslint src/content/question-bank.ts src/lib/question-bank-types.ts src/lib/question-bank-answer.ts tests/question-bank-content.test.ts --max-warnings=0
```

Review each question, its answer, its Math Required disclosure, its calculator rows, and its Read the Result explanation. The next content batch should begin only after the user has approved or corrected this batch. No production publication is authorized by these local checks.
