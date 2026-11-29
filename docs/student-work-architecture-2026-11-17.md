# Student-work architecture — local implementation and evaluation

Date: November 17, 2026 (America/New_York). Evaluation timestamps cross into November 18 UTC.

## Outcome

**Implemented locally; not deployed.** This is a bounded independent simplification stage plus conservative representation simplification, not a guarantee of the best method on every problem. The live evidence is mixed. Do not promote a different production model from this five-case sample.

The latest Terra run produced four correct initial answers and one wrong claim (269 instead of 168). Real Desmos calculated 168 from that same plan. A newly closed fallback loophole prevents an unchecked math-only method from repeating the contradicted answer. The existing correction call then produced a three-row method returning 168, checked in real Desmos. That recovery is reported separately, not counted as first-pass success.

## Why the old architecture missed easier solutions

The existing pipeline retrieves technique guidance, generates candidates, validates/normalizes them, ranks student-work costs, optionally rescues missing practical Desmos coverage, caches the result, and generates its explanation. A browser Desmos gate checks expressions and available numeric readouts. It has extensive family-specific repairs and proof guards, but its candidate search is finite.

Three concrete weaknesses were found: a valid but awkward Desmos winner did not trigger an independent simplification challenge; the base instructions required DISTINCT technique IDs, suppressing alternative representations of the same technique; and the model could undercount the work needed to construct an expanded bracket expression. Correctness and ranking are separate problems: the numerical mismatch found in this evaluation also exposed a math-fallback bypass after a calculator contradiction.

## New local flow

1. Generate candidates from the original problem and retrieved guidance, allowing competing representations of the same technique.
2. Apply existing validity/condition checks and deterministic transformations. A conservative arithmetic-list compiler can replace repeated literal substitutions with one shared input list and a copied regression. It introduces no derived constants and retains the original as an engine-gated fallback.
3. Rank valid workflows by student prerequisites, derivation and setup burden. Repeated expanded constructions receive a measurable cost floor; row count alone cannot reward a difficult one-line expression.
4. On fresh solves, run one independent reviewer using the original question, choices and current methods. It records givens, target, conditions and observable avoidable work, then proposes up to three alternatives. It can challenge an already-valid Desmos result.
5. Revalidate every proposal, require answer agreement and a strictly cheaper valid winner, and preserve the previous executable form for engine failure. A timeout, malformed response, exhausted budget, disagreement or no improvement retains the existing result.
6. Cache the reviewed selection, generate the explanation, and run the browser calculator checks. A numerical contradiction blocks math-only fallback and triggers the existing bounded correction path. Calculator syntax acceptance alone never proves mathematical completeness.

The reviewer uses the currently configured model, Low effort by default, at most 6,000 output tokens and a 30-second timeout, leaving time for explanation. Cache hits do not repeat it. `SOLVEPLOT_SIMPLICITY_REVIEW=off` disables the additional model pass; `SOLVEPLOT_SIMPLICITY_REASONING_EFFORT=medium` is an explicit experimental override. Cache version includes these settings. Existing provider/model production settings were not changed.

The general compiler fixes the reported 403 case without an AI call:

```text
x_1=[0,8]
(12*x_1+28)/4-s/13 ~ r*(x_1-8)
```

The actual compiled expression has equivalent parenthesization. Real Desmos returns s=403 and r=3. This removes expanded copies, but choosing two samples and knowing that two affine expressions agree everywhere after matching at distinct inputs remain mathematical prerequisites. The implementation does not falsely relabel them as zero reasoning.

## Evaluation protocol

Five real released SAT questions, classified as hard by agent assessment—not official difficulty labels. Public Bedrock hard-question routes were attempted first and redirected to sign-in (IDs p_3oghdmws, p_vheazeoq, p_espssew9, p_hwd3c4vd, p_3h457p8p); the approved official College Board fallback was used. Source PDFs and answer keys were checked. Supplied answer labels and reviewed method-quality judgments are separate.

Each arm used the same five text inputs, fresh local result caches, the full solve/explanation pipeline and default service tier. Before used frozen pre-edit source. Final used the new instructions and Low reviewer. Sol used Sol Low for candidate generation/explanation and Low review; Medium used Terra Low generation/explanation and Medium review. Earlier exploratory arms preceded the final instruction conflict fix, so these are informative comparisons, not perfectly isolated causal experiments. Provider prompt caching, warm-up, shared runtime load and stochastic output affect cost and latency. One trial per case is not a statistically reliable model ranking.

All 25 winning plans (five arms) were loaded into real Desmos. No expression syntax errors occurred. Numeric/list readouts and graph screenshots were inspected separately. The final seal claim failed readout agreement. Correct answer counts below are compared with official keys before browser recovery; they do not certify the easiest possible workflow or every proof obligation.

## Cost and latency

| Arm | Correct initial claims | Median / mean full solve | Usage-reported cost | Conservative accounted cost | Model calls |
|---|---:|---:|---:|---:|---:|
| before | 5/5 | 27.11s / 28.27s | $0.247019 | $0.247019 | 11 |
| after | 5/5 | 40.94s / 46.49s | $0.184455 | $0.184455 | 18 |
| sol | 5/5 | 58.29s / 68.54s | $0.749215 | $0.749215 | 17 |
| medium | 5/5 | 55.81s / 54.53s | $0.094517 | $0.426952 | 15 |
| final | 4/5 | 37.49s / 36.61s | $0.281671 | $0.281671 | 15 |

`after` is the first exploratory new-pipeline run; `final` includes the resolved technique-ID conflict. Medium hit the 30-second reviewer timeout on two of five cases. Low is the local default because Medium added latency without consistent improvement. Sol produced useful simplifications but was slower and costlier; no production model switch is justified yet.

Total across all arms and the separate recovery: **$1.622825 usage-reported; $1.955260 conservatively accounted against the new $4 cap**. Two timed-out Medium calls have unknown actual usage; their full reservations remain charged to the cap. This is a token-usage estimate, not a reconciled provider invoice. No budget ledger was reset.

Standard token rates used: Terra $1 input / $0.05 cached input / $5 output per million tokens; Sol $2 / $0.10 / $10. Consult current provider pricing before rerunning. Experiments forced default tier; production tier was untouched.

## Five actual before/after solutions

These are generated winning calculator rows, not hand-polished replacements. Read x_1/y_1 as Desmos subscripts, `~` as regression, and the choice lists in A–D order. The per-case descriptions explain the readout and the remaining student burden.

### 1. cb8-m1-q21

Candle budget: maximize large candles with a minimum total. Official answer: **182**. [Question](https://satsuite.collegeboard.org/media/pdf/sat-practice-test-8-digital.pdf#page=38); [answer key](https://satsuite.collegeboard.org/media/pdf/scoring-sat-practice-test-8-digital.pdf).

**Before — integer-list-filter, 36.96s, claimed 182**

```text
L=[0...200]
\max\left(L[11.60L+4.90(200-L)\le2200]\right)
```

**Final — integer-list-filter, 29.78s, claimed 182**

```text
L=[0...200]
\max\left(L\left[11.60L+4.90(200-L)\le2200\right]\right)
```

Both return 182. The filter still requires forming 200−L, an integer range and a budget test. The final reviewer proposed no improvement; this is a simplicity miss, not evidence that enumeration is best. Independently, 182 large plus 18 small cost $2,199.40; 183 large plus 17 small cost $2,206.10, and buying extra candles cannot improve affordability.

### 2. cb8-m2-q25

A point satisfying two linear equations for every parameter value. Official answer: **B**. [Question](https://satsuite.collegeboard.org/media/pdf/sat-practice-test-8-digital.pdf#page=49); [answer key](https://satsuite.collegeboard.org/media/pdf/scoring-sat-practice-test-8-digital.pdf).

**Before — strategic-value-test, 27.11s, claimed B) (-3r/2+7/2,r)**

```text
r=2
X=[r/5+7,-3r/2+7/2,r,r]
Y=[-r/5+35,r,2r/3+7/3,-3r/2+7/2]
2X+3Y-7
10X+15Y-35
```

**Final — strategic-value-test, 44.38s, claimed B) (-3r/2+7/2,r)**

```text
r=1
x_{1}=[r/5+7,-3r/2+7/2,r,r]
y_{1}=[-r/5+35,r,2r/3+7/3,-3r/2+7/2]
2x_{1}+3y_{1}
10x_{1}+15y_{1}
```

Before: entry 2 is zero in both residual lists. After: entry 2 gives the original right-hand sides 7 and 35. Both identify B. A single test value eliminates the other supplied choices, but does not alone prove “every real r.” Independent symbolic substitution verifies B for both equations. List construction and the choice of test input remain student work.

### 3. cb8-m2-q26

A radical equation with a positive constant and symbolic choices. Official answer: **D**. [Question](https://satsuite.collegeboard.org/media/pdf/sat-practice-test-8-digital.pdf#page=50); [answer key](https://satsuite.collegeboard.org/media/pdf/scoring-sat-practice-test-8-digital.pdf).

**Before — graph-both-sides, 27.29s, claimed D) -sqrt(c^2+39^2)**

```text
c=1
y=\frac{x^2}{\sqrt{x^2-c^2}}
y=\frac{c^2}{\sqrt{x^2-c^2}}+39
[-c,-c^2-39^2,-\sqrt{39^2-c^2},-\sqrt{c^2+39^2}]
```

**Final — strategic-value-test, 37.71s, claimed D) -sqrt(c^2+39^2)**

```text
c=10
A=[-c,-c^{2}-39^{2},-\sqrt{39^{2}-c^{2}},-\sqrt{c^{2}+39^{2}}]
f(x)=\frac{x^{2}}{\sqrt{x^{2}-c^{2}}}
g(x)=\frac{c^{2}}{\sqrt{x^{2}-c^{2}}}+39
f(A)-g(A)
```

Before: inspect the negative intersection and match its coordinate to D. After: the fourth residual is zero; A is undefined and the other entries fail. Desmos preserves undefined positions, so do not renumber the list. The final method is longer and was not simplified successfully. Independently, the original equation implies √(x²−c²)=39 on its valid domain, verifying D for all c>0; the chosen c=10 is an elimination aid, not a universal proof.

### 4. cb8-m2-q27

Quadratic dive depth from maximum and surface timing. Official answer: **168**. [Question](https://satsuite.collegeboard.org/media/pdf/sat-practice-test-8-digital.pdf#page=50); [answer key](https://satsuite.collegeboard.org/media/pdf/scoring-sat-practice-test-8-digital.pdf).

**Before — three-point-regression, 23.82s, claimed 168**

```text
x_{1}=[0,6,12]
y_{1}=[0,302.4,0]
y_{1}\sim ax_{1}^{2}+bx_{1}+c
g(x)=ax^{2}+bx+c
g(10)
```

**Final — three-point-regression, 33.68s, claimed 269**

```text
x_{1}=[0,6,12]
y_{1}=[0,302.4,0]
y_{1}\sim ax_{1}^{2}+bx_{1}+c
g(x)=ax^{2}+bx+c
\operatorname{round}(g(10))
```

Before returns 168. The final model claimed 269, but the exact same rows calculate 168. Both numerical candidates and the unchecked math fallback carried the wrong claim. The added contradiction guard rejects that fallback; a separately timed correction then returned the valid three-row vertex regression below. It still requires recognizing vertex form, so recovery is a correctness success, not proof of minimal student work.

**Separate correction: 32.13s additional**

```text
g(x)=a(x-6)^{2}+302.4
g(12)\sim 0
g(10)
```

Real-engine readout: 168. Total initial attempt plus recovery was approximately 65.80 seconds, excluding browser orchestration overhead.

### 5. cb10-m2-q25

A positive-integer parameter making a stated linear expression a factor. Official answer: **D**. [Question](https://satsuite.collegeboard.org/media/pdf/sat-practice-test-10-digital.pdf#page=51); [answer key](https://satsuite.collegeboard.org/media/pdf/scoring-sat-practice-test-10-digital.pdf).

**Before — shared-zero, 26.15s, claimed D) 3x^2+49x+14b**

```text
x+2y=0
3x^{2}+7x+14y=0
3x^{2}+28x+14y=0
3x^{2}+42x+14y=0
3x^{2}+49x+14y=0
```

**Final — shared-zero, 37.49s, claimed D) 3x^2+49x+14b**

```text
x+2y=0
3x^{2}+7x+14y=0
3x^{2}+28x+14y=0
3x^{2}+42x+14y=0
3x^{2}+49x+14y=0
```

Both identify D through the intersection (−14,7), where y represents b. The reviewer improved the final run’s initial slider strategy to copied graphs, but did not beat the old run’s already-simple shared-zero method. Independent substitution gives b=0 or (n−7)/6; the positive candidates are 3.5, 35/6, and 7. Only D has positive integer b. The student needs the shared-zero idea and must read the positive intersection, not the common origin.

## Same five cases: model and reasoning comparisons

Sol columns below show actual candidate winner before its reviewer and the final winner after its reviewer, from the same request. This is a within-Sol stage comparison; it is **not** a separately measured old-architecture Sol baseline. The old-architecture Terra baseline above is the common external comparator. Medium results are shown against that same baseline; they do not change the candidate-generation effort.

### cb8-m1-q21

**Sol before review — integer-list-filter**

```text
L=[0...200]
\operatorname{max}\left(L\left[4.90(200-L)+11.60L\le2200\right]\right)
```

**Sol after review — parameter-regression**

```text
[s+l,4.90s+11.60l]\sim[200,2200]
\operatorname{floor}(l)
```

**Terra with Medium reviewer — integer-list-filter**

```text
N=[0...200]
\max\left(N[4.90(200-N)+11.60N\le2200]\right)
```

Sol: 108.29s; Medium: 54.26s. Medium review outcome: failed.

### cb8-m2-q25

**Sol before review — answer-choice-list**

```text
r=2
u_{1}=\left[\frac{r}{5}+7,-\frac{3r}{2}+\frac{7}{2},r,r\right]
v_{1}=\left[-\frac{r}{5}+35,r,\frac{2r}{3}+\frac{7}{3},-\frac{3r}{2}+\frac{7}{2}\right]
f(u,v)=2u+3v
g(u,v)=10u+15v
f(u_{1},v_{1})-7
g(u_{1},v_{1})-35
```

**Sol after review — answer-choice-list**

```text
r=2
u_{1}=\left[\frac{r}{5}+7,-\frac{3r}{2}+\frac{7}{2},r,r\right]
v_{1}=\left[-\frac{r}{5}+35,r,\frac{2r}{3}+\frac{7}{3},-\frac{3r}{2}+\frac{7}{2}\right]
2u_{1}+3v_{1}-7
10u_{1}+15v_{1}-35
```

**Terra with Medium reviewer — strategic-value-test**

```text
r=1
x_{1}=[r/5+7,-3r/2+7/2,r,r]
y_{1}=[-r/5+35,r,2r/3+7/3,-3r/2+7/2]
2x_{1}+3y_{1}
```

Sol: 54.91s; Medium: 56.01s. Medium review outcome: failed.

### cb8-m2-q26

**Sol before review — strategic-value-test**

```text
c=5
f(x)=\frac{x^2}{\sqrt{x^2-c^2}}
g(x)=\frac{c^2}{\sqrt{x^2-c^2}}+39
L=[-c,-c^2-39^2,-\sqrt{39^2-c^2},-\sqrt{c^2+39^2}]
f(L)-g(L)
```

**Sol after review — strategic-value-test**

```text
c=5
\frac{x^2}{\sqrt{x^2-c^2}}=\frac{c^2}{\sqrt{x^2-c^2}}+39
[-c,-c^2-39^2,-\sqrt{39^2-c^2},-\sqrt{c^2+39^2}]
```

**Terra with Medium reviewer — graph-both-sides**

```text
c=1
y=\frac{x^{2}}{\sqrt{x^{2}-c^{2}}}
y=\frac{c^{2}}{\sqrt{x^{2}-c^{2}}}+39
[-c,-c^{2}-39^{2},-\sqrt{39^{2}-c^{2}},-\sqrt{c^{2}+39^{2}}]
```

Sol: 73.73s; Medium: 57.24s. Medium review outcome: kept.

### cb8-m2-q27

**Sol before review — bracket-regression**

```text
g(x)=ax^2+bx+c
[g(6),g'(6),g(12)]\sim[302.4,0,0]
g(10)
```

**Sol after review — linear-regression**

```text
x_{1}=[0,6,12]
y_{1}=[0,302.4,0]
g(x)=ax^2+bx+c
y_{1}\sim g(x_{1})
g(10)
```

**Terra with Medium reviewer — parameter-regression**

```text
g(x)=a(x-6)^2+302.4
g(12)\sim 0
g(10)
```

Sol: 47.47s; Medium: 49.31s. Medium review outcome: kept.

### cb10-m2-q25

**Sol before review — shared-zero**

```text
f(x,b)=3x^2+7x+14b
g(x,b)=3x^2+28x+14b
h(x,b)=3x^2+42x+14b
j(x,b)=3x^2+49x+14b
y=f(-2x,x)
y=g(-2x,x)
y=h(-2x,x)
y=j(-2x,x)
```

**Sol after review — shared-zero**

```text
3x^2+7x+14y=0
3x^2+28x+14y=0
3x^2+42x+14y=0
3x^2+49x+14y=0
x+2y=0
```

**Terra with Medium reviewer — shared-zero**

```text
x+2y=0
3x^2+7x+14y=0
3x^2+28x+14y=0
3x^2+42x+14y=0
3x^2+49x+14y=0
```

Sol: 58.29s; Medium: 55.81s. Medium review outcome: applied.

Sol made meaningful reductions in the candle, linear-choice and factor-choice workflows; its regression/floor candle method still needs a justified continuous-boundary argument and integer feasibility check. Medium retained vertex-form recognition for the seal problem even while proposing a general quadratic fit. Different answers/methods across repeated Terra runs show why model effort alone cannot enforce the product philosophy.

## Remaining limits and rollout recommendation

- No architecture can promise the perfect method every time. Candidate coverage, self-reported effort and general mathematical proof remain imperfect.
- The added reviewer does not consistently find or accept the simplest available workflow. The original expanded-list regression is improved deterministically, but that compiler intentionally covers only a safe arithmetic subset.
- Answer agreement protects against a challenger changing an answer; it cannot prove the initial answer correct and can reject a genuinely corrective challenger. Corrections remain the separate validation/retry path.
- Numerical Desmos readouts are checked when exposed. Graphical, fitted-parameter and universal claims still need additional evidence; lack of an expression error is not proof.
- The reviewer increases fresh-solve latency and cost. It does not speed up generation; cached solves avoid the added call.
- Keep this on localhost. Before production rollout, expand the held-out benchmark, measure repeated runs and blinded student-work judgments, and cover failure/correction rates. Do not use the five correct answers from a favorable arm as a universal quality claim.

## Verification and files

Offline: 966 tests passed, typecheck, lint and production build passed. Real Desmos: five-case before/after/model/reasoning plans, the 403 compiler case, and the seal correction checked. Local browser smoke checks on `/solve` and `/question-bank` returned HTTP 200, with no page errors or horizontal overflow; the solver screenshot was visually inspected. These were isolated, unauthenticated checks: no live user account or paid solve was triggered through the UI. Production, authentication configuration, remote databases and deployment settings were not changed.

Implementation: `src/lib/workflow-simplification.ts`, `src/lib/simplicity-review.ts`, targeted edits in `src/lib/strategy-selection.ts`, `src/lib/solve-pipeline.ts`, `src/lib/solver-instructions.ts`, and `src/lib/desmos-preflight.ts`. Coverage: `tests/workflow-simplification.test.ts`, `tests/simplicity-review.test.ts`, `tests/fixtures/student-work-readout-conflict.json`, and targeted updates to `tests/solve.test.ts` and `tests/technique-vocabulary.test.ts`. Evaluation: `evals/student-work/cases.json` and opt-in `evals/student-work/run.mts`. Unrelated working-tree edits were preserved.

The runner refuses paid requests without `--live`, an explicit cap, an experiment directory and a unique arm label. All arms must share the same ledger directory. It stores raw outputs under ignored `.solveplot-debug`; source/version snapshots must be retained separately when comparing architecture versions. The runner labels model answers unverified; real-engine and source-condition review are mandatory before treating a result as correct.

Local evidence: `.solveplot-debug/student-work-architecture-20261117/` contains frozen baseline source, full request/response records, stage traces, the budget ledger, engine output and screenshots. Do not publish private raw traces from future evaluations.
