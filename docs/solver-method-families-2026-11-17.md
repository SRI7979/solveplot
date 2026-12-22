# Targeted method-family repairs — November 17, 2026

User-provided screenshot regressions; no new question sourcing or model calls.

## Findings and implementation

The prior deterministic no-solution recognizer required exactly one declared constant. The reported equation declares r and s, so it missed that repair. This explains the coverage gap; the original raw model trace was not recovered, so the exact model/rejection sequence is not known.

Extended the exact rational proof to two declared constants when the second appears only as an affine vertical offset. It checks the entire supported statement, rejects extra constraints/nonlinear/slope-changing nuisance terms, and computes the excluded coincident-line offset. The authored method copies both sides as functions, gives the offset a clearly labeled display sample, and fits derivatives. It preserves the requested parameter's name and does not append duplicate graphs. For the supplied equation, r=7/6 and s must differ from 112. Sample s=0 displays distinct lines without claiming s is determined. Desmos itself fits r; no slope formula or coefficient division is assigned to the student.

Added the explicitly requested AC+1 exception for A z^(2n)+b z^n+C with positive integer A,C,b and an unrestricted positive-integer binomial factor q z^n+r. A single calculator arithmetic row multiplies the original leading coefficient by the constant and adds 1. For 34 and 70, the answer is 2381. The global bound follows from positive integer cross products U,V with UV=AC and (U-1)(V-1)>=0; (A u+1)(u+C) attains it. Additional restrictions, minimums, noninteger or negative coefficients and mismatched powers decline the shortcut. This does not change the general Desmos-first preference.

Both plans integrate with fresh candidate selection and cached/saved-method repair. Existing owner/access rules and storage are unchanged. Prompt instructions cover the same families for discovery; unsupported wording retains the regular validated discovery path rather than forcing an unsafe template.

## Verification

- 939 offline tests passed, including selection against elimination, cached/saved repairs, exact rational controls, LaTeX input, changed signs/powers/variables, zero-intercept sample handling, rejection cases, and enumeration of 400 positive-integer coefficient pairs.
- Typecheck, ESLint and production build passed. Additional final targeted cases passed after the full suite.
- Real Desmos v1.11.4: six authored plans passed, including the supplied examples and coefficient/offset controls. Fitted parameter, equal slopes, distinct intercepts and arithmetic outputs checked. Original expressions captured before diagnostic readout rows were appended. Evidence: evals/reports/evidence/method-families-20261117.json.
- No paid model calls, real user solves, database changes, Git push or deployment.

These are bounded, source-proved repairs plus discovery guidance, not a guarantee that every possible future no-solution problem or OCR wording is recognized. An arbitrary nonlinear no-solution problem cannot be solved by matching derivatives at one point.

Desmos references: https://help.desmos.com/hc/en-us/articles/4406809433613-Derivatives and https://help.desmos.com/hc/en-us/articles/4406972958733-Regressions.
