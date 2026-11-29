import { writeFileSync } from "node:fs";
import { identityCases, identityCandidate, specialInputCandidate } from "../tests/weaponized-fixtures";
import { candidatesResponse } from "../tests/method-fixtures";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { polynomialIdentity } from "../src/lib/polynomial-identity";
const summary = [];
const fullResults = [];
for (const item of identityCases) {
  const native = identityCandidate(item), short = specialInputCandidate(item);
  const times = [];
  let preferred = 0;
  for (let repeat = 0; repeat < 50; repeat++) {
    const start = performance.now();
    const selection = selectMethods(candidatesResponseSchema.parse(candidatesResponse(repeat % 2 ? [native,short] : [short,native], {question:item.question})));
    times.push(performance.now()-start);
    preferred += Number(selection.winnerId==='identity-regression');
  }
  times.sort((a,b)=>a-b);
  const proof = polynomialIdentity(item.question)!;
  summary.push({id:item.id,label:item.id==='approved'?'user-approved':'agent-authored variant',answer:item.answer, shortestMath:'Recognize x=1 reveals the sum, then evaluate the right side times its denominator',leastStudentMath:'Fit original identity and read a+b+c',preferred,total:50,selectionMs:{median:times[25],max:times[49]}, degree:proof.degree,coefficients:Object.fromEntries(proof.parameters.map(p=>[p,Number(proof.space.get(p)!.constant.n)/Number(proof.space.get(p)!.constant.d)]))});
  const random = {...native, rows:[native.rows[1],{...native.rows[0],latex:'x_{1}=\\operatorname{random}(10)'},native.rows[2]]};
  for (const [kind,candidate] of [['deterministic',native],['random',random],['strategic',short]] as const) {
    for (let run=0;run<3;run++) fullResults.push({id:`${item.id}-${kind}-${run}`,result:{ok:true,techniqueId:candidate.techniqueId,solution:{expressions:candidate.rows.map(r=>({latex:r.latex})),answerState:null}},expected:item.answer});
  }
}
writeFileSync('evals/reports/evidence/weaponized-selection-20261027.json',JSON.stringify({summary,paidCalls:0},null,2)+'\n');
writeFileSync('.solveplot-debug/weaponized-identity-plans.json',JSON.stringify({label:'weaponized-identity-20261027',fullResults}));
console.log(summary);
