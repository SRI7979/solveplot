/** Free captured-output replay. No model/network requests. Calculator auditing
 * is a separate command; authored controls are never counted as discovery. */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { encode } from "gpt-tokenizer";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { repairDesmosNativePlans } from "../src/lib/desmos-native-plans";
import { repairIntegerFactorExtremum, repairQuadraticRationalIntercept } from "../src/lib/semantic-repairs";
import { normalizeDesmosExpressions } from "../src/lib/desmos-latex";
import { CANDIDATE_INSTRUCTIONS } from "../src/lib/solver-instructions";
import { SHORTCUT_CHALLENGE_INSTRUCTIONS } from "../src/lib/strategy-retrieval";
import { verifyFactorMinimum } from "../src/lib/factor-minimum-verification";
import { graphCandidate, candidatesResponse } from "../tests/method-fixtures";

const root=".solveplot-debug/method-completeness-20261106";
const evidence="evals/reports/evidence/workflow-completion-20261106";
mkdirSync(root,{recursive:true});
const old=(file:string)=>import(pathToFileURL(path.resolve(root,"before-source/src/lib",file)).href);
const current={candidatesResponseSchema,selectMethods,repairDesmosNativePlans,repairIntegerFactorExtremum,repairQuadraticRationalIntercept};
const baseline:typeof current={...await old("strategy-selection.ts"),...await old("desmos-native-plans.ts"),...await old("semantic-repairs.ts")};
function replay(output:unknown, modules:typeof current, repair=true) {
  try {
    // The old strict schema predates this field. Compare old behavior on the
    // same rows/result, not a rejection of an unknown new metadata key.
    if (modules === baseline && output && typeof output === "object" && "candidates" in output) {
      const copy = structuredClone(output) as { candidates: { completion?: unknown }[] };
      for (const candidate of copy.candidates) delete candidate.completion;
      output = copy;
    }
    let parsed=modules.candidatesResponseSchema.parse(output);
    if(parsed.status!=="solved") return {status:parsed.status};
    if(repair) parsed=modules.repairDesmosNativePlans(modules.repairIntegerFactorExtremum(modules.repairQuadraticRationalIntercept(parsed)));
    const result=modules.selectMethods(parsed);
    return {winner:result.winnerId, methods:result.methods.map(m=>({id:m.id,rows:m.rows.map(r=>r.latex),answer:m.answer,rejected:m.rejected,cost:m.cost,completion:m.completion??null,verifiedCompletion:m.verifiedCompletion??null}))};
  } catch(error) {return {error:error instanceof Error?error.message:String(error)};}
}
function winner(output:unknown, modules:typeof current) {
  const r=replay(output,modules);
  if(!r.methods) return r;
  const m=r.methods.find(m=>m.id===r.winner);
  return m?{id:m.id,answer:m.answer,rows:m.rows}:null;
}
const captureRoot="/Users/srichalla/Documents/Desmo/evals/results";
const historical=["discovery-final-tangent-20261025.json","reliability-guard-final-20261025.json","reliability-diagram-v11-20261025.json"].map(file=>{
  const capture=JSON.parse(readFileSync(path.join(captureRoot,file),"utf8")) as {records:{caseId:string;candidateOutputs?:{output:unknown;rejection?:unknown}[]}[]};
  return {file,attempts:capture.records.length,previouslyRejectedCalls:capture.records.flatMap(r=>r.candidateOutputs??[]).filter(c=>c.rejection).length,
    calls:capture.records.flatMap(r=>(r.candidateOutputs??[]).filter(c=>!c.rejection).map(c=>{
      const before=winner(c.output,baseline),after=winner(c.output,current);
      return {caseId:r.caseId,before,after,unchanged:JSON.stringify(before)===JSON.stringify(after)};
    }))};
});
type Plan={id:string;result:{ok:true;methods:{techniqueId:string;rows:{latex:string;slider?:{min:number;max:number;step:number}|null;purpose?:string}[];answerState:{param:string;value:number}|null}[]}};
const plans:Plan[]=[];
const recorded=["before","after","transfer-before","transfer-after"].flatMap(phase=>{
  const journal=JSON.parse(readFileSync(`evals/results/discovery-workflow-20261106-${phase}.json`,"utf8")) as {records:{id:string;parsed?:unknown;status?:string;msIncludingCount?:number;costUsd?:number;usage?:unknown}[]};
  return journal.records.map(r=>{
    const raw=candidatesResponseSchema.safeParse(r.parsed);
    if(raw.success) plans.push({id:`historical/${phase}/${r.id}`,result:{ok:true,methods:raw.data.candidates.filter(c=>c.rows.length).map(c=>({techniqueId:c.techniqueId,rows:normalizeDesmosExpressions(c.rows.map(row=>({...row,purpose:""}))),answerState:c.answerState}))}});
    return {phase,id:r.id,status:r.status,msIncludingCount:r.msIncludingCount,historicalCostUsd:r.costUsd,usage:r.usage,
      rawTechniques:raw.success?raw.data.candidates.map(c=>c.techniqueId):[],completionReported:raw.success?raw.data.candidates.filter(c=>c.completion).length:0,
      before:replay(r.parsed,baseline),after:replay(r.parsed,current),afterWithoutRepair:replay(r.parsed,current,false)};
  });
});
const question=(A=24,B=60,C=24,p=2,v="x")=>`For positive integers k, a, b, c, and d, suppose ${A}${v}^${2*p}+${B}${v}^${p}+${C}=k(a${v}^${p}+b)(c${v}^${p}+d). What is the minimum possible value of ab?`;
const examples=[[24,60,24,2,"x",2,24,12],[12,30,12,2,"z",2,12,6],[6,25,4,3,"z",4,6,1]] as const;
const controls=examples.map(([A,B,C,p,v,b,c,d])=>{
  const q=question(A,B,C,p,v);
  const completion={answerBridge:`Try whole-number b values starting at 1. At b=${b}, the original fit returns positive integers c=${c},d=${d} with an exact match. With a=k=1, read b as ab.`,verification:"An exact internal integer witness and exclusion of every smaller positive product establish the minimum; the graph or one fitted assignment alone does not.",witness:Object.entries({a:1,b,c,d,k:1}).map(([symbol,value])=>({symbol,value})),unresolved:[]};
  const candidate=graphCandidate({techniqueId:"identity-regression",strategy:19,rung:4,rows:[{latex:"b=1",slider:{min:1,max:10,step:1}},{latex:"x_1=[0,1,2]",slider:null},{latex:`${A}x_1^${2*p}+${B}x_1^${p}+${C}\\sim(x_1^${p}+b)(cx_1^${p}+d)`,slider:null},{latex:"b",slider:null}],answer:String(b),answerState:{param:"b",value:b},completion,studentWork:{algebraSteps:[],factsRequired:[]},result:{type:"numeric",row:4,relatedRows:[3],value:b,listIndex:null,answerFrom:"value",choiceLabel:null,detail:"Read b at the first exact positive-integer factor fit; a=k=1. Global exclusion was verified internally."},cost:{derivationSteps:0,oneOffFacts:0,newPrimitives:0,setupConstructions:0,manualIterations:b-1}});
  const raw=candidatesResponseSchema.parse(candidatesResponse([candidate],{question:q}));
  for(const state of [null,candidate.answerState]) plans.push({id:`silver/${A}-${B}-${C}-${v}${p}/${state?"answer":"start"}`,result:{ok:true,methods:[{techniqueId:candidate.techniqueId,rows:normalizeDesmosExpressions(raw.candidates[0].rows.map(row=>({...row,purpose:""}))),answerState:state??null}]}});
  // Audit-only appended readouts; not model-generated or original student rows.
  plans.push({id:`diagnostic-only/${A}-${B}-${C}-${v}${p}`,result:{ok:true,methods:[{
    techniqueId:candidate.techniqueId,answerState:candidate.answerState??null,
    rows:normalizeDesmosExpressions([...raw.candidates[0].rows,
      {latex:"c",slider:null},{latex:"d",slider:null},
      {latex:`\\max(\\left|${A}x_1^${2*p}+${B}x_1^${p}+${C}-(x_1^${p}+b)(cx_1^${p}+d)\\right|)`,slider:null},
    ].map(row=>({...row,purpose:""}))),
  }]}});
  return {question:q,provenance:"Agent-authored proposed/silver; not human-approved gold, not model-generated",candidate:raw.candidates[0],proof:verifyFactorMinimum(q,completion,b),beforeWithoutRepair:replay(raw,baseline,false),beforeWithRepair:replay(raw,baseline),after:replay(raw,current)};
});
const investigation=JSON.parse(readFileSync(`${root}/investigation-plans.json`,"utf8")) as {fullResults:{id:string;result:{techniqueId:string;solution:{expressions:Plan["result"]["methods"][number]["rows"];answerState:Plan["result"]["methods"][number]["answerState"]}}}[]};
plans.push(...investigation.fullResults.map(({id,result})=>({id,result:{ok:true as const,methods:[{techniqueId:result.techniqueId,rows:result.solution.expressions,answerState:result.solution.answerState}]}})));
const references=["005","016","017","020","030","031","072","079","089","090","100","102","105","106","107"].map(prefix=>{
  const file=readdirSync("evals/problems").find(f=>f.startsWith(`${prefix}-`))!;
  const fixture=JSON.parse(readFileSync(`evals/problems/${file}`,"utf8"));
  plans.push({id:`existing-reference/${file}`,result:{ok:true,methods:[{techniqueId:"reference",rows:normalizeDesmosExpressions(fixture.goldRows.map((latex:string)=>({latex,purpose:"",slider:null}))),answerState:null}]}});
  return {file,source:fixture.source,answer:fixture.correctAnswer,provenance:"Existing authored reference with source provenance retained in fixture; not a fresh model answer"};
});
const hashes=JSON.parse(readFileSync(`${root}/before-hashes.json`,"utf8")) as Record<string,string>;
const sha=(text:string|Buffer)=>createHash("sha256").update(text).digest("hex");
const protectedFiles=Object.keys(hashes).filter(f=>/relative-positions|gold-solutions\/solveplot_gold_solutions|evals\/problems\/(105|106|107)/.test(f));
const preserved=protectedFiles.map(file=>({file,unchanged:existsSync(file)&&sha(readFileSync(file))===hashes[file]}));
const strategy80=(text:string)=>text.match(/^80\. [\s\S]*?(?=^##|$(?![\s\S]))/m)?.[0];
const oldLibrary=readFileSync(`${root}/before-source/src/content/desmos-tricks.md`,"utf8");
const newLibrary=readFileSync("src/content/desmos-tricks.md","utf8");
const oldPrompt=await old("solver-instructions.ts"),oldRetrieval=await old("strategy-retrieval.ts");
const promptTokens={note:"Offline gpt-tokenizer estimate for candidate instructions + unchanged library + challenge only. Not billed usage or the entire request/schema.",before:encode(oldPrompt.CANDIDATE_INSTRUCTIONS+oldLibrary+oldRetrieval.SHORTCUT_CHALLENGE_INSTRUCTIONS).length,after:encode(CANDIDATE_INSTRUCTIONS+newLibrary+SHORTCUT_CHALLENGE_INSTRUCTIONS).length};
const report={scope:"Free replays and authored experiments only; zero new inference. No new discovery rate, accuracy rate, latency or cost improvement measured. Original full response for the user screenshot is unavailable. Unreported legacy completion is not certified.",historical,recorded,controls,references,preserved,libraryEntirelyUnchanged:oldLibrary===newLibrary,strategy80Unchanged:strategy80(oldLibrary)===strategy80(newLibrary),promptTokens,paidRequests:0,newUsageCostUsd:0};
writeFileSync(`${evidence}-selection.json`,JSON.stringify(report,null,2));
writeFileSync(`${root}/all-plans.json`,JSON.stringify({label:"Workflow completion: original historical rows, explicitly authored silver controls and existing references",fullResults:plans},null,2));
console.log(JSON.stringify({historical:historical.map(r=>({file:r.file,attempts:r.attempts,calls:r.calls.length,changed:r.calls.filter(c=>!c.unchanged).length})),recorded:recorded.length,controls:controls.map(c=>({answer:c.candidate.answer,before:c.beforeWithoutRepair,after:c.after.winner})),plans:plans.reduce((n,p)=>n+p.result.methods.length,0),preserved,promptTokens},null,2));
