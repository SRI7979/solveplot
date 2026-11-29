import { normalizeDesmosExpressions } from "./desmos-latex";
import { polynomialTerms } from "./polynomial-invariants";
import { toNumber } from "./linear-forms";
import { unwrapMathDelimiters } from "./math-delimiters";
import type { Explanation } from "./solve-cache";
import type { Candidate } from "./strategy-selection";

const clean = (text: string) => unwrapMathDelimiters(text)
  .replace(/²/g, "^2").replace(/\^\{2\}/g, "^2").replace(/[−–]/g, "-")
  .replace(/\\(?:left|right)(?![a-z])/g, "")
  .replace(/\\(?:geq|ge)(?![a-z])|≥/g, ">=").replace(/\\(?:leq|le)(?![a-z])|≤/g, "<=")
  .replace(/\\(?:cdot|times)(?![a-z])/g, "*").replace(/\\[,!;]/g, "")
  .replace(/\\(?:dfrac|frac)\{([^{}]+)\}\{([^{}]+)\}/g, "($1)/($2)")
  .replace(/\s+/g, "");

/** Complete, bounded quadratic/linear family. No prefix matching: additional
 * restrictions or a different requested quantity must use ordinary solving.
 * Integer givens are bounded so the proof below uses exact integer arithmetic. */
export function proveConditionBoundary(question: string) {
  const text = clean(question);
  const definition = /^Thefunction([a-z])isdefinedby\1\(x\)=(.+?),where([a-z]),([a-z]),([a-z]),(?:and)?([a-z])areconstants\.(.+)$/i.exec(text);
  if (!definition) return null;
  const [, fn, fraction, a, b, c, d, rest] = definition;
  if (![fn,a,b,c,d].every(name => /^[a-z]$/.test(name)) || new Set([fn,a,b,c,d,"x","y","e","i"]).size !== 9) return null;
  const form = /^\((.+)\)\/\((.+)\)$/.exec(fraction);
  if (!form) return null;
  const facts = new RegExp(`^Thegraphofy=${fn}\\(x\\)inthexy-planehasaverticalasymptoteatx=(-?\\d+)andanx-interceptat\\((-?\\d+),0\\)\\.Theparabolay=(.+)opens(downward|upward),and${fn}\\(0\\)(>=|<=|>|<)0\\.Whatisthe(greatest|least)possiblevalueof(.+)\\?$`, "i").exec(rest);
  if (!facts) return null;
  const [, poleText, rootText, parabola, opening, inequality, extremum, target] = facts;
  if (![`${b}/${a}`,`(${b})/(${a})`].includes(target)) return null;
  const terms = (value: string) => polynomialTerms(value, name => [a,b,c,d,"x"].includes(name) ? "variable" : null);
  const numerator = terms(form[1]), repeated = terms(parabola), denominator = terms(form[2]);
  const expected = [[a,"x","x"].sort().join("*"),[b,"x"].sort().join("*"),c];
  const isNumerator = (value: ReturnType<typeof terms>) => value?.size === 3 && expected.every(key => value.has(key) && value.get(key)!.n === value.get(key)!.d);
  if (!isNumerator(numerator) || !isNumerator(repeated) || denominator?.size !== 2 || !denominator.has(d) || !denominator.has("x")) return null;
  if (denominator.get(d)!.n !== denominator.get(d)!.d || denominator.get("x")!.d !== BigInt(1)) return null;
  const m = toNumber(denominator.get("x")!), pole = Number(poleText), root = Number(rootText);
  if (![m,pole,root].every(n => Number.isSafeInteger(n) && n !== 0 && Math.abs(n) <= 1000) || pole === root) return null;
  // A strict inequality excludes c=0, so there is no attained endpoint.
  if (![">=","<="].includes(inequality)) return null;
  const scale = opening.toLowerCase() === "downward" ? -1 : 1;
  const denominatorAtZero = -m * pole;
  const constantSign = Math.sign(denominatorAtZero) * (inequality === ">=" ? 1 : -1);
  // b/a = -r - (c/a)/r. The sign of the last term decides whether
  // the allowed half-line has a maximum or a minimum; do not guess a boundary.
  const movement = -constantSign * scale * Math.sign(root);
  const maximum = extremum.toLowerCase() === "greatest";
  if (movement !== (maximum ? -1 : 1)) return null;
  const fittedB = -scale * root;
  const numeratorAtPole = scale * pole * (pole - root);
  const denominatorAtRoot = m * (root - pole);
  if (!numeratorAtPole || !denominatorAtRoot) return null;
  return { a,b,c,d,fn,m,pole,root,scale,maximum,inequality,constantSign,
    answer: -root, fittedB, fittedC: 0, fittedD: denominatorAtZero,
    numeratorAtPole, denominatorAtRoot };
}

/** Charge eliminating the original coefficients to construct a ratio graph.
 * This floor applies only to a recognized source and rows that replace those
 * coefficients entirely with graph coordinates. Original-function graphs and
 * original-condition fits keep their normal costs, regardless of technique ID. */
export function conditionGraphBurden(question: string, rows: readonly {latex: string}[]) {
  const proof = proveConditionBoundary(question);
  if (!proof) return 0;
  const transformed = rows.some(({latex}) => {
    const row = clean(latex).replace(/\\[a-z]+/g, "");
    if (/[a-z]\(/.test(row)) return false; // e.g. y=f(x) keeps the original function.
    return /[xy]/.test(row) && /[=<>]/.test(row) && !/~/.test(row) &&
      ![proof.a,proof.b,proof.c,proof.d].some(name => row.includes(name));
  });
  return transformed ? 3 : 0;
}

export function conditionBoundaryPlan(question: string): {
  candidate: Candidate; explanation: Explanation; structure: string;
  supportsChoices: true; refreshSaved: true; repairRetriedEntries: true;
} | null {
  const proof = proveConditionBoundary(question);
  if (!proof) return null;
  const {a,b,c,d,m,pole,root,scale,maximum,answer,constantSign} = proof;
  const rows = [`${a}=${scale}`,`[${m}(${pole})+${d},${a}(${root})^2+${b}(${root})+${c},${c}]~[0,0,0]`,`${b}/${a}`];
  const purposes = [
    `The parabola opens ${scale < 0 ? "downward" : "upward"}, so ${a} is ${scale < 0 ? "negative" : "positive"}. Use ${scale}, a convenient allowed value: scaling all three numerator coefficients together preserves the intercept, the sign of the function at zero, and ${b}/${a}. This fixes the scale so Desmos can find the other coefficients.`,
    `The denominator must be zero at ${pole}, and the numerator must be zero at the given intercept ${root}; the first two entries copy those conditions without simplifying. The last entry uses ${c}=0, the allowed boundary where ${b}/${a} is ${maximum ? "greatest" : "least"}; moving ${c} into its allowed ${constantSign < 0 ? "negative" : "positive"} range makes the ratio ${maximum ? "smaller" : "larger"}. The ~ asks Desmos to find ${b}, ${c}, and ${d} that make all three entries zero.`,
    `Enter ${b}/${a}, the exact ratio asked for. Desmos divides the fitted coefficients for you; read ${answer} beside this row.`,
  ];
  return {
    supportsChoices: true, refreshSaved: true, repairRetriedEntries: true,
    structure: "Fit the original intercept and asymptote conditions together with an exactly justified, attainable optimization boundary.",
    candidate: {
      techniqueId:"bracket-regression", strategy:null, rung:4,
      rows:normalizeDesmosExpressions(rows.map(latex=>({latex,purpose:""}))).map(({latex})=>({latex,slider:null,copiesRow:null})),
      answer:String(answer), result:{type:"numeric",row:3,relatedRows:[1,2],value:answer,listIndex:null,answerFrom:"value",choiceLabel:null,detail:"The requested coefficient ratio at the verified attainable boundary"},
      answerState:null,parameters:[],conditionType:null,distinguishes:null,graphBounds:null,
      cost:{derivationSteps:0,oneOffFacts:0,newPrimitives:0,setupConstructions:0,manualIterations:0},
    },
    explanation: {
      why:`Fit the given conditions together instead of rearranging them. The sign restrictions make ${c}=0 the allowed endpoint giving the ${maximum ? "greatest" : "least"} ratio; other allowed ${c} values move it the other way. At this endpoint the numerator is nonzero at ${pole}, so the vertical asymptote still exists.`,
      handMath:"Concepts: opening direction, intercepts, asymptotes, scaling coefficients without changing their ratio, and why the boundary is allowed. Manual algebra: None. Manual arithmetic: None. Desmos: solving the coefficients together and calculating the ratio.",
      purposes, steps:[], readAnswer:`Read row 3: ${b}/${a}=${answer}. This boundary is attainable and gives the ${maximum ? "greatest" : "least"} allowed value, not just a sample value.`,
    },
  };
}
