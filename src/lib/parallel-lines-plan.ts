import type { NativePlan } from "./desmos-native-plans";
import { rational, formatRational, toNumber, type Rational } from "./linear-forms";
import { polynomialTerms } from "./polynomial-invariants";
import { unwrapMathDelimiters } from "./math-delimiters";
import { normalizeDesmosExpressions } from "./desmos-latex";
import type { Candidate } from "./strategy-selection";
import type { Explanation } from "./solve-cache";

const zero = rational(BigInt(0));
const add = (a: Rational, b: Rational) => rational(a.n*b.d+b.n*a.d,a.d*b.d);
const neg = (a: Rational) => rational(-a.n,a.d);
const mul = (a: Rational, b: Rational) => rational(a.n*b.n,a.d*b.d);
const div = (a: Rational, b: Rational) => rational(a.n*b.d,a.d*b.n);
type Coefficient = [Rational, Rational]; // constant + parameter coefficient
type Line = { x: Coefficient; y: Coefficient; c: Coefficient };
const at = ([c,m]: Coefficient, p: Rational) => add(c,mul(m,p));
const product = (a: Coefficient,b: Coefficient) => [mul(a[0],b[0]),add(mul(a[0],b[1]),mul(a[1],b[0])),mul(a[1],b[1])];

/** Exact, full-statement proof for two affine lines with one scalar parameter.
 * Declines extra constraints, nonlinear/vertical/degenerate cases and a
 * quadratic determinant instead of pretending a slope fit proves them. */
function proveSingleParameterLines(question: string) {
  const text = unwrapMathDelimiters(question).replace(/[−–]/g,"-").trim();
  const single = /^([\s\S]*?)\.?\s*In the given equation,\s*([a-z]) is a constant\.\s*The equation has no solution\.\s*What is the value of \2\?$/i.exec(text);
  const system = /^([\s\S]*?)\s*In (?:the given|the|this) system of equations,\s*([a-z]) is a constant\.\s*If the system has no solution,\s*what is the value of \2\?$/i.exec(text);
  const match = single ?? system;
  if (!match) return null;
  const parameter = match[2];
  if (/[xyiefg]/.test(parameter)) return null;
  const source = match[1].trim().replace(/\.$/, "");
  const equations = single ? [source] : source.split(/\s+and\s+|[\r\n]+|\\\\/).map(s=>s.trim()).filter(Boolean);
  if (equations.length !== (single ? 1 : 2) || equations.some(s=>s.split("=").length!==2)) return null;
  const sides = single ? source.split("=") : null;
  const plotted = sides ? sides.map(rhs=>`y=${rhs.trim()}`) : equations;
  const lines: Line[] = [];
  for (const equation of plotted) {
    const [left,right] = equation.split("=");
    const terms = polynomialTerms(`(${left})-(${right})`,name=>["x","y",parameter].includes(name)?"variable":null);
    if (!terms) return null;
    const line: Line = { x:[zero,zero],y:[zero,zero],c:[zero,zero] };
    for (const [key,value] of terms) {
      const factors = key ? key.split("*") : [];
      const p = factors.filter(f=>f===parameter).length;
      const coordinates = factors.filter(f=>f!==parameter);
      if (p>1 || coordinates.length>1 || (coordinates.length && !["x","y"].includes(coordinates[0]))) return null;
      line[(coordinates[0] ?? "c") as keyof Line][p] = value;
    }
    lines.push(line);
  }
  const [l,r] = lines;
  const ab = product(l.x,r.y), ba = product(r.x,l.y);
  const determinant = ab.map((v,i)=>add(v,neg(ba[i])));
  if (determinant[2].n !== BigInt(0) || determinant[1].n === BigInt(0)) return null;
  const value = div(neg(determinant[0]),determinant[1]);
  if (!Number.isFinite(toNumber(value)) || Math.abs(toNumber(value))>10000) return null;
  const y = lines.map(line=>at(line.y,value));
  if (y.some(v=>v.n===BigInt(0))) return null;
  const intercepts = lines.map((line,i)=>div(neg(at(line.c,value)),y[i]));
  const distinct = add(intercepts[0],neg(intercepts[1])).n !== BigInt(0);
  return { parameter, value, answer:formatRational(value), distinct, lines, equations, sides, intercepts };
}

/** A second constant may shift a line without changing its slope. Prove that
 * restriction symbolically before choosing any display sample. Extra wording,
 * nonlinear terms and nuisance parameters in slopes are deliberately declined. */
export function proveParallelLines(question: string) {
  const ordinary = proveSingleParameterLines(question);
  if (ordinary) return { ...ordinary, nuisance: null };
  const text = unwrapMathDelimiters(question).replace(/[−–]/g, "-").trim();
  const match = /^([\s\S]*?)\.?\s*In the given equation,\s*([a-z]) and ([a-z]) are constants\.\s*The equation has no solution\.\s*What is the value of ([a-z])\?$/i.exec(text);
  if (!match) return null;
  const [, source, first, second, parameter] = match;
  if (first === second || ![first, second].includes(parameter)) return null;
  const nuisance = first === parameter ? second : first;
  if (/[xyiefga]/.test(nuisance)) return null; // a is the fitted alias
  const sides = source.trim().split("=").map(side => side.trim());
  if (sides.length !== 2) return null;
  const offsets = [];
  for (const side of sides) {
    const terms = polynomialTerms(side, name => ["x", parameter, nuisance].includes(name) ? "variable" : null);
    if (!terms) return null;
    if ([...terms.keys()].some(key => key.split("*").includes(nuisance) && key !== nuisance)) return null;
    offsets.push(terms.get(nuisance) ?? zero);
  }
  const shift = add(offsets[0], neg(offsets[1]));
  if (!shift.n) return null;
  const replace = (side: string, sample: number) => side.replace(/\\[A-Za-z]+|[a-z]/g, token => token === nuisance ? `(${sample})` : token);
  // At most one nuisance value makes the intercepts coincide. One of 0, 1
  // therefore gives a distinct pair, without guessing the requested answer.
  for (const sample of [0, 1]) {
    const equation = sides.map(side => replace(side, sample)).join("=");
    const proof = proveSingleParameterLines(`${equation}. In the given equation, ${parameter} is a constant. The equation has no solution. What is the value of ${parameter}?`);
    if (!proof?.distinct) continue;
    const gap = add(proof.intercepts[0], neg(proof.intercepts[1]));
    const excluded = add(rational(BigInt(sample)), div(neg(gap), shift));
    return { ...proof, sides, nuisance: { name: nuisance, sample, excluded: formatRational(excluded) } };
  }
  return null;
}

function coefficient([c,m]: Coefficient): string {
  if (!m.n) return formatRational(c);
  const variable = m.n===m.d ? "a" : m.n===-m.d ? "-a" : `(${formatRational(m)})a`;
  return c.n ? `${formatRational(c)}+(${variable})` : variable;
}
function isolatedY(line: Line): string {
  // Keep the quotient readable; its exact coefficients are source-proved.
  const flip = !line.y[1].n && line.y[0].n < BigInt(0);
  const scale = (c:Coefficient,negative:boolean):Coefficient => negative ? [neg(c[0]),neg(c[1])] : c;
  const x = coefficient(scale(line.x,!flip));
  const c = coefficient(scale(line.c,!flip));
  const numerator = `${x === "1" ? "" : x === "-1" ? "-" : `(${x})`}x${c==="0" ? "" : c.startsWith("-") ? c : `+${c}`}`;
  return `\\frac{${numerator}}{${coefficient(scale(line.y,flip))}}`;
}
const renamed = (s: string,p: string) => s.replace(new RegExp(`(?<![A-Za-z\\\\])${p}(?![A-Za-z])`,"g"),"a")
  // Implicit products such as ty are letters, not an identifier. Polynomial
  // parsing above has already excluded commands/unknown symbols here.
  .replace(new RegExp(`(?<![A-Za-z\\\\])${p}(?=[xy])`,"g"),"a");

export function parallelLinesPlan(question: string): NativePlan | null {
  const proof = proveParallelLines(question);
  if (!proof?.distinct) return null;
  if (proof.nuisance) return nuisanceParallelPlan(proof);
  const {parameter,answer,value,lines,sides,intercepts} = proof;
  const result = {type:"graph_overlap" as const,row:1,relatedRows:[2],value:toNumber(value),listIndex:null,answerFrom:"value" as const,choiceLabel:null,detail:`Read the fitted a (the question's ${parameter}) under the slope regression; the two existing function graphs are distinct and parallel.`};
  const rows = sides ? sides.map((rhs,i)=>`${i?"g":"f"}(x)=${renamed(rhs.trim(),parameter)}`) : lines.map((line,i)=>`${i?"g":"f"}(x)=${isolatedY(line)}`);
  rows.push("f'(0)\\sim g'(0)");
  const mapping = parameter === "a" ? "a is the constant from the question." : `Use a for the question's constant ${parameter}; this is only a rename.`;
  const candidate: Candidate = {
    techniqueId:"derivative-regression",strategy:null,rung:4,
    rows:normalizeDesmosExpressions(rows.map(latex=>({latex,purpose:""}))).map(({latex})=>({latex,slider:null,copiesRow:null})),
    answer,result,answerState:null,parameters:[],conditionType:"no-solution",distinguishes:"visual-parallel-vs-overlap",graphBounds:{left:-10,right:10,bottom:Math.min(...intercepts.map(toNumber))-5,top:Math.max(...intercepts.map(toNumber))+5},
    cost:{derivationSteps:sides?0:2,newPrimitives:1,oneOffFacts:1,setupConstructions:0,manualIterations:0},
  };
  const expressionNotes = sides ? [
    `Copy the left side of the given equation into f(x). ${mapping} Desmos graphs this function directly; there is no need to add a separate y= row.`,
    "Copy the right side into g(x). Solving the original equation means finding an intersection of these two function graphs. Leave a undefined so the regression can fit it next.",
  ] : lines.map((line,i)=> {
    const raw = `(${coefficient(line.x)})x+(${coefficient(line.y)})y+(${coefficient(line.c)})=0`;
    return `Subtract the ${i?"second":"first"} equation's right side from its left side and combine the x, y, and constant terms to get $${raw}$. Isolating y gives this function: negate the x and constant terms, then divide by the y coefficient. ${i?"Desmos draws this function itself, so do not graph it again.":mapping}`;
  });
  const explanation: Explanation = {
    why:"For straight lines, the derivative is their constant slope. Fit equal slopes, then check that the graphs have different intercepts; only distinct parallel lines give no solution.",
    handMath:`Concepts: a derivative gives a line's slope, and distinct parallel lines never meet. Manual algebra: ${sides?"None":"Collect each original equation's terms and isolate y to define the two functions"}. Manual calculations: ${[...(!sides?["Combine numerical coefficients when collecting terms"]:[]),...(answer.includes("/")?[`interpret the fitted decimal as the exact fraction ${answer}`]:[])].join("; ") || "None"}. Desmos: graph both functions, fit a by matching slopes, and show their different intercepts.`,
    purposes:[...expressionNotes,"The prime mark means derivative; for a line this is its slope at every input, so 0 is a convenient input rather than a value from the question. The ~ asks Desmos to adjust the undefined a until the two slopes match. Read a under this regression and compare the two graphs already drawn by the function rows."],
    readAnswer:`Read a=${answer} beneath line 3, so ${parameter}=${answer}. The existing function graphs have intercepts ${formatRational(intercepts[0])} and ${formatRational(intercepts[1])}; they are different, so the parallel lines never meet.`,steps:[],
  };
  // For a system, keep a direct copy-and-slide option as the primary; the
  // derivative alternative explicitly discloses the required rearrangement.
  // A slider with hundredth-sized steps cannot discover a nonterminating
  // fraction exactly. Use the fitted method directly in that case.
  if (sides || (value.n*BigInt(100))%value.d !== BigInt(0)) return {candidate,explanation,structure:explanation.why,supportsChoices:true,refreshSaved:true,repairRetriedEntries:true,discardCalculatorAlternatives:true};
  const start = toNumber(value) === 1 ? 2 : 1;
  const slider: Candidate = {...candidate,techniqueId:"slider-parallel",rung:3,
    rows:[{latex:`a=${start}`,slider:{min:Math.min(-20,Math.floor(toNumber(value))-5),max:Math.max(20,Math.ceil(toNumber(value))+5),step:0.01},copiesRow:null},...proof.equations.map(latex=>({latex:renamed(latex,parameter),slider:null,copiesRow:null}))],
    answerState:{param:"a",value:toNumber(value)},result:{...result,type:"slider_condition",row:1,relatedRows:[2,3],detail:"Move a until the original lines are distinct and parallel."},
    cost:{derivationSteps:0,newPrimitives:0,oneOffFacts:1,setupConstructions:0,manualIterations:1},
  };
  const sliderExplanation: Explanation = {
    why:"A system has no solution when its two lines are parallel but distinct. Graph the original equations and adjust their shared parameter to find that condition.",
    handMath:"Concepts: parallel lines with different intercepts never meet; overlapping lines have infinitely many solutions. Manual algebra: None. Manual calculations: None. Desmos: adjust a slider and compare the two original lines.",
    purposes:[`${mapping} Start at ${start}, a trial value rather than the answer. This slider changes the equation containing a; drag it while comparing the two lines.`,...lines.map((line,i)=>`Copy the ${i?"second":"first"} original equation${[line.x,line.y,line.c].some(c=>c[1].n)?`, using a for ${parameter}`:" exactly"}. Adjacent letters mean multiplication, so ay means a times y, not a subscripted variable. Desmos graphs this equation without rearrangement; compare the two lines as you move the slider.`)],
    readAnswer:`Move a to ${answer}. Both lines then have the same slope but different intercepts (${formatRational(intercepts[0])} and ${formatRational(intercepts[1])}), so they never intersect and ${parameter}=${answer}.`,steps:[],
  };
  return {candidate:slider,explanation:sliderExplanation,alternatives:[{candidate,explanation}],structure:sliderExplanation.why,supportsChoices:true,refreshSaved:true,repairRetriedEntries:true,discardCalculatorAlternatives:true};
}

function nuisanceParallelPlan(proof: NonNullable<ReturnType<typeof proveParallelLines>>) {
  const { name, sample, excluded } = proof.nuisance!;
  const { parameter, answer, value, sides, intercepts } = proof;
  const rows = [`${name}=${sample}`, ...sides!.map((side, i) => `${i ? "g" : "f"}(x)=${side}`), "f'(0)\\sim g'(0)"];
  const candidate: Candidate = {
    techniqueId: "derivative-regression", strategy: null, rung: 4,
    rows: normalizeDesmosExpressions(rows.map(latex => ({ latex, purpose: "" }))).map(({ latex }) => ({ latex, slider: null, copiesRow: null })),
    answer, result: { type: "graph_overlap", row: 2, relatedRows: [3], value: toNumber(value), listIndex: null, answerFrom: "value", choiceLabel: null, detail: `Read ${parameter} under line 4. The displayed sample has distinct parallel graphs; ${name} is not determined.` },
    answerState: null, parameters: [], conditionType: "no-solution", distinguishes: "visual-parallel-vs-overlap",
    graphBounds: { left: -10, right: 10, bottom: Math.min(...intercepts.map(toNumber)) - 5, top: Math.max(...intercepts.map(toNumber)) + 5 },
    cost: { derivationSteps: 0, newPrimitives: 1, oneOffFacts: 1, setupConstructions: 0, manualIterations: 0 },
  };
  const explanation: Explanation = {
    why: `No solution means the two straight lines are parallel and distinct. Derivatives let Desmos match their slopes automatically. ${name} only shifts a line vertically, so it cannot affect the fitted ${parameter}; the no-solution condition excludes ${name}=${excluded}, which would make the lines identical.`,
    handMath: "Concepts: distinct parallel lines never meet; a line's derivative is its slope. Manual algebra: None. Manual calculations: None. Student actions: copy the two sides as functions, enter the derivative regression, and read the fitted parameter. Desmos: matches slopes automatically.",
    purposes: [
      `Use ${name}=${sample} only to display the graphs. This is a convenient example, not a value determined by the question: ${name} changes only the vertical offset and does not change the slope regression.`,
      `Copy the left side into f(x), keeping ${parameter} as printed. Leave ${parameter} undefined so Desmos can fit it. The function definition already draws the line.`,
      "Copy the right side into g(x) without rearranging it. Desmos draws this line too; there is no need to enter a second y= copy of either function.",
      "The prime mark asks Desmos for a derivative, which is a straight line's constant slope. The input 0 is convenient because the slope is the same everywhere; ~ fits the undefined slope parameter until the slopes agree. Read it under this row's Regression Parameters.",
    ],
    readAnswer: `Read ${parameter}=${answer} under line 4. ${answer.includes("/") ? `The fitted decimal is approximately ${Number(toNumber(value).toPrecision(6))}; SolvePlot supplies the exact fraction ${answer}. ` : ""}The graphs are distinct for the displayed ${name}=${sample}. The question does not determine ${name}, but its no-solution condition rules out ${name}=${excluded}.`, steps: [],
  };
  return { candidate, explanation, structure: explanation.why, supportsChoices: true, refreshSaved: true, repairRetriedEntries: true, discardCalculatorAlternatives: true };
}
