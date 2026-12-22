import { normalizeDesmosExpressions } from "./desmos-latex";
import { parseDecimal, toNumber } from "./linear-forms";
import { polynomialTerms } from "./polynomial-invariants";
import { parseRootRelationship, proveRootRelationship } from "./root-relationship-proof";
import type { Explanation } from "./solve-cache";
import type { Candidate } from "./strategy-selection";

/** Supply a proved graph -> root coordinates -> original relationship fit
 * when generation omits it. Numbers are derived from the parsed source; this
 * is a bounded recipe, not an answer lookup or a new inference request. */
export function rootProductPlan(question: string): {
  candidate: Candidate; explanation: Explanation; structure: string;
  supportsChoices: true; refreshSaved: true; repairRetriedEntries: true;
} | null {
  const source = parseRootRelationship(question);
  if (!source) return null;
  const { polynomial, a, b, k, relationship, exact } = source;
  const available = ["f", "g", "h", "p", "q", "r", "s", "u", "v"].filter(name => ![a, b, k, "x"].includes(name));
  const [fn, p, q] = [available[0], ...available.slice(1).filter(name => ["p","q","r","s","u","v"].includes(name))];
  if (!fn || !p || !q || !Number.isFinite(toNumber(exact))) return null;
  // Try a small bounded set of ordinary allowed values. Samples do not prove
  // invariance: the exact coefficient identity above must already hold.
  for (const sample of [100, 10, 1, 1000]) {
    const numeric = polynomialTerms(polynomial, name => name === "x" ? "variable" : [a,b].includes(name) ? parseDecimal(String(sample)) : null);
    if (!numeric) continue;
    const A = toNumber(numeric.get("x*x")!), B = numeric.has("x") ? toNumber(numeric.get("x")!) : 0, C = numeric.has("") ? toNumber(numeric.get("")!) : 0;
    const discriminant = B*B-4*A*C;
    if (![A,B,C,discriminant].every(Number.isFinite) || discriminant <= 0) continue;
    const stable = -0.5*(B+(B < 0 ? -1 : 1)*Math.sqrt(discriminant));
    const roots = [stable/A,C/stable].sort((l,r) => l-r);
    if (roots.some(value => !Number.isFinite(value) || Math.abs(value) > 1e6)) continue;
    const [left,right] = roots.map(value => value.toFixed(9));
    const rawRows = [`${a}=${sample}`,`${b}=${sample}`,`${fn}(x)=${polynomial}`,`${p}=${left}`,`${q}=${right}`,`${p}*${q}~${k}(${relationship})`,k];
    const rows = normalizeDesmosExpressions(rawRows.map(latex => ({latex,purpose:""}))).map(({latex})=>({latex,slider:null,copiesRow:null}));
    const proof = proveRootRelationship(question,rows);
    if (!proof) continue;
    const answer = exact.d === BigInt(1) ? String(exact.n) : `${exact.n}/${exact.d}`;
    return {
      supportsChoices: true, refreshSaved: true, repairRetriedEntries: true,
      structure: "Graph the original equation, use its two root coordinates, and fit the requested constant in the original relationship.",
      candidate: {
        techniqueId:"parameter-regression", strategy:null, rung:4, rows, answer,
        result:{type:"numeric",row:7,relatedRows:[3,4,5,6],value:toNumber(exact),listIndex:null,answerFrom:"value",choiceLabel:null,detail:`The fitted ${k} is approximately ${toNumber(exact)}; the exact original relationship gives ${answer}`},
        answerState:null,parameters:[],conditionType:null,distinguishes:null,graphBounds:proof.graphBounds,
        cost:{derivationSteps:0,oneOffFacts:0,newPrimitives:0,setupConstructions:0,manualIterations:0},
      },
      explanation: {
        why:`The requested ${k} stays the same as the allowed positive constants change, so use convenient positive values. Graph the original quadratic, identify its two x-intercepts, and let Desmos fit ${k} in the root-product relationship from the question. There is no need to build factors or rearrange that relationship.`,
        handMath:`Concepts: a root makes the equation zero; the product multiplies both roots. Positive ${a}=${b}=${sample} is allowed because ${k} is constant. A regression finds a number that makes both sides match. Manual algebra: None. Manual calculations: None. Desmos: root finding, arithmetic, and parameter fitting.`,
        purposes:[
          `The question allows any positive ${a}; ${sample} is a convenient choice, not a calculated answer. Desmos uses it in the original equation, and the requested ${k} is unchanged by this choice.`,
          `Choose ${sample} for the other positive constant, ${b}. Desmos now has a value for each supplied constant so it can draw the quadratic without you simplifying its coefficients.`,
          `Copy the original left side as ${fn}(x). A root is an x-value where this graph equals zero; click the two x-axis crossings to locate the numbers whose product the question uses.`,
          `Name the left root ${p}. The supplied ${left} is a checked approximation of that root; compare it with the left x-intercept and keep these decimal places so the later fit stays accurate.`,
          `Name the right root ${q}, using the checked approximation ${right}. Compare it with the other x-intercept; this is a different root, and the next row uses both.`,
          `The question says the product of the roots equals ${k} times ${relationship}. Multiplying ${p} and ${q} writes that product, and ~ asks Desmos to adjust ${k} until the two sides match, without you dividing or rearranging anything.`,
          `Type the fitted letter ${k} to display the answer on its own line. It should be close to ${toNumber(exact)} because the two root coordinates were rounded.`,
        ],
        steps:[],
        readAnswer:`Read ${k} in the last row: approximately ${toNumber(exact)}. The exact original relationship independently gives ${answer}; the rounded graph coordinates alone do not prove that exact value.`,
      },
    };
  }
  return null;
}
