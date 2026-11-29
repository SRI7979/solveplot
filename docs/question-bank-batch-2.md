# Question bank: second review batch

Prepared November 9, 2026. **Local draft, pending user review; not approved for production.** The user explicitly requested this next batch. This does not change the first batch's review status or authorize deployment.

## Authorship and references

The 20 new items (`qb-021`–`qb-040`) are original SolvePlot questions, with original explanations. They use public skill references, not copied stems with substituted numbers. They are not official SAT questions, Bedrock questions, or provider-endorsed solutions.

Bedrock was checked first. Its [public topic index](https://www.bedrockprep.com/problems) was available, but inspected problem pages redirected to sign-in: `p_a4vo3fxo`, `p_y7ngd621`, `p_a55f8r2p`, `p_dqtvwbap`, `p_3o6nm74v`, and `p_2ybshqly`. Their stems and answer keys were not available and are not represented as reviewed evidence. No access restrictions were bypassed.

The public fallback references were College Board's [Student Question Bank Math skill descriptions](https://satsuite.collegeboard.org/practice/student-question-bank/math) and [Digital SAT Sample Questions and Explanations](https://satsuite.collegeboard.org/media/pdf/digital-sat-sample-questions.pdf). Each new item's provenance records its reference URL and the specific skill or sample used as a skill reference. The original scenarios, equations, requested quantities, answers, and Desmos instructions were authored separately. General math concepts from these references guide coverage; the reference is not a license claim or a source for our answer keys.

For clarity, these are the **source-supplied** sample labels associated with the referenced sample skills, not answers to our questions and not Desmos-method judgments:

| College Board sample | Supplied key | Used as a skill reference for |
|---|---|---|
| Math 2 | -32 | qb-023 |
| Math 3 | A | qb-022 |
| Math 7 | C | qb-028 |
| Math 10 | A | qb-026 |
| Math 11 | 3.44 or 86/25 | qb-040 |
| Math 13 | C | qb-032 |

All SolvePlot answers below were independently reviewed against their own prompts. The source's supplied keys do not establish our answers or the validity of our calculator methods.

## Review list

This batch covers all 19 Math skills: five Algebra, four Advanced Math, seven Problem-Solving and Data Analysis, and four Geometry and Trigonometry items. Nonlinear functions has two new variants. Difficulties are provisional author judgments: six Easy, eight Medium, six Hard. Nine items have four choices and eleven accept numeric responses. No difficulty or mastery claims are based on fabricated student data.

| ID | Title | Difficulty | Reviewed answer | Preloaded method |
|---|---|---|---|---|
| qb-021 | Compare workshop plans | Medium | 11 visits | Fit the shared visit count |
| qb-022 | Measure a steady drain | Easy | 6 liters per minute | Divide the decrease by elapsed time |
| qb-023 | Find where a line meets the axis | Easy | 18 | Read the graph's y-intercept |
| qb-024 | Make two lines miss | Hard | 15 | Match coefficient ratios; check distinct constants and parallel graphs |
| qb-025 | Stay within the delivery budget | Medium | 9 crates | Remove fixed fee, divide, take floor |
| qb-026 | Identify a simplified rule | Hard | 9 | Fit a guaranteed linear equivalent at two allowed inputs |
| qb-027 | Choose the larger rational root | Hard | 4 | Read the greater intersection x-coordinate |
| qb-028 | Read the peak of an arch | Medium | 57 feet | Read the vertex's height within the allowed interval |
| qb-029 | Convert a conveyor's speed | Easy | 25,200 centimeters per minute | Multiply unit-conversion factors |
| qb-030 | Compare festival attendance | Medium | 32.5% | Divide the increase by the original attendance |
| qb-031 | Update the middle reading | Easy | 19 | Median of the complete updated list |
| qb-032 | Compare an observation with a fit | Hard | 1.2 | Fit four points, then compute a new observation's residual |
| qb-033 | Draw two blue tokens | Medium | 2/9 | Multiply successive probabilities without replacement |
| qb-034 | Estimate the number of bike commuters | Easy | 360 members | Scale a random sample's proportion to the population |
| qb-035 | Separate assignment from sampling | Medium | Causal conclusion under tested conditions | Conceptual; no useful Desmos shortcut |
| qb-036 | Scale a solid from its surface | Hard | 750 cubic centimeters | Square-root area ratio, then cube the length ratio |
| qb-037 | Use a triangle's exterior angle | Medium | 67 degrees | Fit the exterior-angle relation, then evaluate the angle |
| qb-038 | Turn a tangent ratio into a side | Easy | 15 centimeters | Use ratio parts and Pythagoras to scale a side |
| qb-039 | Recover a circle's radius | Hard | 7 | Complete the square; calculate the positive radius |
| qb-040 | Find when a signal fades | Medium | 12 hours | Read the target output's intersection with an exponential model |

## Validation

The [real Desmos preflight report](../evals/reports/evidence/question-bank-batch-2-20261109-desmos.json) records **19 clean calculator methods**, no calculator errors or timeouts. The report also contains unrelated historical engine regression fixtures; their intentional error cases are not failures in this batch.

The [readout comparison](../evals/reports/evidence/question-bank-batch-2-20261109-readouts.json) verifies **15 scalar readouts**, including the nonexact least-squares regression and fractional probability. The preflight engine applies the application's normal LaTeX normalization (for example, adding braces to subscripts); the comparison checks those normalized rows against the authored rows.

The [graph evidence](../evals/reports/evidence/question-bank-batch-2-20261109-graphs.json) records actual displayed coordinate labels for all four graph-answer methods: `(0,18)`, `(4,3)`, `(5,57)`, and `(12,24)`. Independently calculated coordinates directed audit clicks; no answer-point expressions were inserted. These are standalone real Desmos checks, not authenticated end-to-end app checks.

The optional generic static last-row check flags qb-040 because `y=24` has a scalar evaluation of 24 while the requested answer is the intersection's **x-coordinate**, 12. This is not a calculator error or an answer mismatch: the visible crossing `(12,24)` verifies the stated instructions. The other 18 plans pass that generic static check. No solver rules were changed to suppress the warning.

Offline regression coverage independently checks algebraic conditions, nonlinear domains and extrema, least-squares calculations, enumerated token draws, scale factors, trigonometric ratios, and circle points. It also checks all 40 items' math rendering, reference metadata, unique IDs, grading, skill coverage, and the ability to preserve new IDs in sessions/progress. The guest gate still permits only qb-001; no new protected stem or answer is intended for a guest payload.

Solutions remain preloaded. No OpenAI request, paid model call, database migration, production configuration change, commit, push, or deployment is part of this batch. Source IDs qb-001–qb-020 and their existing answers and methods are unchanged.

Final local checks passed: `npm run typecheck`, `npm run lint`, all **863 tests**, and `npm run build`. The localhost search audit passed 46 routes, two resources, and 21 crawler probes. The mock-auth browser harness opened and correctly graded all 20 new items, then waited for every calculator solution's real preflight gate to display its rows. Long answers and conceptual explanations were checked at phone width in both appearances, with no horizontal overflow or runtime errors. On the actual localhost:3000 app, the guest catalog showed 40 entries, new-item practice required sign-in, protected prompt text was absent from the guest response, and the original sample still graded and displayed its solution. No live tutor or solve request was submitted. The mock-auth checks do not establish real account synchronization.

Local reproduction:

```sh
node --import tsx --test --import ./tests/no-network.ts tests/question-bank-content.test.ts tests/question-bank-batch-2.test.ts
npm run typecheck
npm run lint
npm test
npm run build
```

The local Desmos audit inputs and graph scripts are in `.solveplot-debug/question-bank-batch-2/` and `.solveplot-debug/audit-question-bank-batch-2-graphs.mts`. Review each question, distractor, Math Required disclosure, and calculator readout before any publishing decision.
