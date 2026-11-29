import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';
import OpenAI from 'openai';
import { createMemorySolveCache, type CacheEntry } from '../src/lib/solve-cache';
import { createTrace, solveProblem, resolveEntry, type PipelineDeps } from '../src/lib/solve-pipeline';
import { selectMethods, mergeSelections, type CandidatesResponse } from '../src/lib/strategy-selection';
import { agreesWithAnswer, acceptSimplicityMerge } from '../src/lib/simplicity-review';
import { candidatesResponse, graphCandidate, mockModel, zeroCost } from './method-fixtures';

function deps(): PipelineDeps {
 return {client:new OpenAI({apiKey:'unit-test-key',maxRetries:0}),cache:createMemorySolveCache(),
 context:{model:'gpt-5-mini',candidateInstructions:'test',version:'review-test',simplicityReview:true},
 tier:{priorityUnavailable:false},diagnosticId:'simplicity-test',trace:createTrace()};
}
const problem={kind:'text' as const,problem:'What is the positive solution to x² = 9?',choices:null};
const original=()=>candidatesResponse([graphCandidate({cost:{...zeroCost,setupConstructions:2}})]);
const audit=(candidates:unknown[]=[])=>({givens:['x² = 9'],target:'positive solution',conditions:['positive'],avoidableStudentWork:[],candidates});
const isReview=(body:Record<string,unknown>)=>(body.text as {format:{name:string}}).format.name==='solveplot_simplicity_review';
afterEach(()=>mock.restoreAll());

test('a valid Desmos result receives an independent review, then explanation; cache hits do not repeat it',async()=>{
 const {requests}=mockModel({candidates:(body:Record<string,unknown>)=>isReview(body)?audit([graphCandidate()]):original()});
 const d=deps(); const result=await solveProblem(d,problem);
 assert.equal(result.kind,'solved'); assert.equal(d.trace?.simplicity?.outcome,'applied');
 assert.equal(requests.candidates.length,2);
 assert.match(JSON.stringify(requests.candidates[1].input),/currentMethods/);
 const again=await solveProblem(d,problem); assert.equal(again.kind,'solved'); assert.equal(requests.candidates.length,2);
});
for(const [name,reply] of [
 ['no improvement',audit()],['invalid response',{unexpected:true}],
 ['answer disagreement',audit([graphCandidate({answer:'4',result:{...graphCandidate().result,value:4}})])],
 ['provider failure',Response.json({error:{message:'unavailable'}},{status:500})],
] as const) test(`review ${name} preserves the already usable result`,async()=>{
 mockModel({candidates:(body:Record<string,unknown>)=>isReview(body)?reply:original()});
 const d=deps();const result=await solveProblem(d,problem);
 assert.equal(result.kind,'solved'); if(result.kind!=='solved')return;
 assert.equal(result.method.answer,'3'); assert.notEqual(d.trace?.simplicity?.outcome,'applied');
});
test('review never starts when disabled or there is no time reserved for explanation',async()=>{
 for(const disabled of [true,false]){
 const {requests}=mockModel({candidates:original()}); const d=deps();
 if(disabled)d.context.simplicityReview=false;else d.deadline=Date.now()+45000;
 const result=await solveProblem(d,problem); assert.equal(result.kind,'solved');
 assert.equal(requests.candidates.length,1);
 assert.equal(d.trace?.simplicity?.outcome,disabled?'disabled':'deadline'); mock.restoreAll();
 }
});
test('budget authorization failure preserves the original without making a review request',async()=>{
 const {requests}=mockModel({candidates:original()});const d=deps();
 // Only the optional review reaches authorizeRetry on this valid first pass.
 d.meter={authorizeSolve:async()=>{},setCacheKey:()=>{},authorizeRetry:async()=>{throw new Error('Budget exhausted');},record:()=>{}} as unknown as PipelineDeps['meter'];
 // Test authorization at the boundary without bypassing normal metering.
 const result=await solveProblem(d,problem);
 assert.equal(result.kind,'solved');assert.equal(requests.candidates.length,1);assert.equal(d.trace?.simplicity?.outcome,'failed');
});
test('answer agreement handles numeric forms, rejects conflicting choices and values',()=>{
 const make=(answer:string,choiceLabel:string|null=null)=>({answer,result:{choiceLabel}});
 assert.equal(agreesWithAnswer(make('3/2'),make('1.5')),true);
 assert.equal(agreesWithAnswer(make('3'),make('4')),false);
 assert.equal(agreesWithAnswer(make('D) x','D'),make('x','C')),false);
});
test('changed same-technique rows retain an engine-gated fallback',async()=>{
 const old=selectMethods(original() as CandidatesResponse);
 const next=selectMethods(candidatesResponse([graphCandidate({rows:[{latex:'y=(x-3)(x+3)',slider:null,copiesRow:null}]})]) as CandidatesResponse);
 const merged=acceptSimplicityMerge(old,mergeSelections(old,next));
 const fallback=merged.methods.find(m=>m.fallbackFor); assert.ok(fallback);
 const cache=createMemorySolveCache();
 const entry={...merged,cacheKey:'fallback-test',retryOf:null} as unknown as CacheEntry;
 const clean=await resolveEntry(cache,entry);assert.equal(clean.status,'ready');
 if(clean.status==='ready')assert.ok(!clean.methods.some(m=>m.fallbackFor));
 await cache.putPreflight(entry.cacheKey,merged.winnerId,{status:'error',errors:[{row:1,message:'Engine error'}]});
 const recovered=await resolveEntry(cache,entry);assert.equal(recovered.status,'ready');
 if(recovered.status==='ready')assert.equal(recovered.winner.id,fallback.id);
});

test('an observed numeric contradiction cannot escape through a math-only fallback', async () => {
 const { readFileSync } = await import('node:fs');
 const { preflightInRankOrder, verdictFromAnalysis, checkMethodReadout } = await import('../src/lib/desmos-preflight');
 const fixture = JSON.parse(readFileSync('tests/fixtures/student-work-readout-conflict.json', 'utf8'));
 const methods = fixture.methods as CacheEntry['methods'];
 const actual = verdictFromAnalysis(fixture.analysis, ['row1','row2','row3','row4','row5']);
 assert.ok(actual?.status === 'clean');
 assert.deepEqual(actual.evaluations[5], {type:'Number',value:168});
 assert.equal(checkMethodReadout(methods[0].result,actual).status,'error');
 const promoted: string[] = [];
 const run = await preflightInRankOrder(methods, async payload => {
   // Both authored quadratic fits calculate 168; neither supports 269.
   return {status:'clean', rows:payload.items.length, evaluations:{[payload.items.length]:{type:'Number',value:168}}};
 }, {onPromote:method=>promoted.push(method.id)});
 assert.equal(run.promoted,null); assert.deepEqual(promoted,[]);
 assert.ok([...run.verdicts.values()].every(verdict=>verdict.status==='error'));
 const cache=createMemorySolveCache();
 const entry={...fixture,cacheKey:'readout-contradiction',retryOf:null} as unknown as CacheEntry;
 // The server must also block math promotion if only the calculator verdict
 // has arrived; it cannot depend on a subsequent client math verdict.
 const verdict=run.verdicts.get(methods[0].id)!;
 assert.ok(verdict.status==='error');
 await cache.putPreflight(entry.cacheKey,methods[0].id,verdict);
 await cache.putPreflight(entry.cacheKey,methods[1].id,verdict);
 assert.equal((await resolveEntry(cache,entry)).status,'needs-retry');
});
