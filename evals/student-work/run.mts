/** Opt-in, metered five-case comparison. Generated answers are UNVERIFIED until
 * real Desmos readouts and source conditions have been checked separately.
 * Outputs stay under ignored .solveplot-debug; no production or DB writes.
 */
import OpenAI from 'openai';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {loadSolveContext,solveProblem,createTrace} from '../../src/lib/solve-pipeline';
import {createMemorySolveCache} from '../../src/lib/solve-cache';
import {createBenchmarkBudget} from '../../evals/benchmark/api-budget';
try{process.loadEnvFile('.env.local')}catch{}
// Explicit opt-in; use ONE persistent ledger for every arm of an approved run.
const arg=(name:string)=>process.argv.find(value=>value.startsWith(`--${name}=`))?.slice(name.length+3);
if(!process.argv.includes('--live')) throw new Error('Paid evaluation disabled. Pass --live, --cap=<approved dollars>, --label=<arm>, --dir=.solveplot-debug/<experiment>.');
const label=arg('label'); const dir=arg('dir'); const cap=Number(arg('cap'));
if(!label || !/^[a-z0-9-]+$/.test(label) || !dir || !/^\.solveplot-debug\/[a-z0-9-]+$/.test(dir) || !Number.isFinite(cap) || cap<=0) throw new Error('Invalid explicit experiment arguments.');
if(arg('model')) process.env.OPENAI_MODEL=arg('model');
if(arg('review')==='off') process.env.SOLVEPLOT_SIMPLICITY_REVIEW='off';
if(arg('effort')) process.env.SOLVEPLOT_SIMPLICITY_REASONING_EFFORT=arg('effort');
process.env.OPENAI_SERVICE_TIER='default';
await mkdir(dir,{recursive:true});
// Never overwrite a completed or interrupted arm and lose comparison evidence.
await writeFile(`${dir}/${label}.lock`,'running',{flag:'wx'});
const context=await loadSolveContext();
const budget=createBenchmarkBudget(`${dir}/budget.json`,cap,label);
const api=new OpenAI({maxRetries:0});
const cases=JSON.parse(await readFile('evals/student-work/cases.json','utf8'));
const records:unknown[]=[];
await writeFile(`${dir}/${label}-context.json`,JSON.stringify(context));
for(const item of cases){
 const trace=createTrace(),calls:unknown[]=[];
 const client={responses:{create:async(body:OpenAI.Responses.ResponseCreateParamsNonStreaming,options:Parameters<OpenAI["responses"]["create"]>[1])=>{
  const start=performance.now();
  const response=await budget.call(body,()=>api.responses.create(body,options),async b=>{
   const {input_tokens}=await api.responses.inputTokens.count({model:b.model,input:b.input,instructions:b.instructions,reasoning:b.reasoning,text:b.text});return input_tokens;
  });
  calls.push({body,response,ms:performance.now()-start});
  await writeFile(`${dir}/${label}-${item.id}-calls.json`,JSON.stringify(calls,null,2));return response;
 }}} as unknown as OpenAI;
 const start=performance.now();
 try{
 const result=await solveProblem({client,cache:createMemorySolveCache(),context,tier:{priorityUnavailable:false},diagnosticId:`${label}-${item.id}`,trace,deadline:Date.now()+240000},{kind:'text',problem:item.problem,choices:item.choices});
 records.push({id:item.id,result,trace,ms:performance.now()-start});
 console.log(JSON.stringify({label,id:item.id,kind:result.kind,unverifiedAnswer:result.solution.answer,method:result.kind==='solved'?result.method.techniqueId:null,ms:Math.round(performance.now()-start),budget:await budget.summary()}));
 }catch(error){records.push({id:item.id,error:error instanceof Error?error.message:String(error),trace,ms:performance.now()-start});console.log(JSON.stringify({label,id:item.id,error:error instanceof Error?error.message:String(error)}));}
 await writeFile(`${dir}/${label}.json`,JSON.stringify(records,null,2));
}
console.log(JSON.stringify(await budget.summary()));
