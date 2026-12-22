import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';
import { readFileSync } from 'node:fs';
import OpenAI from 'openai';
import { fixedLineRelation, checkFixedGraphChoices } from '../src/lib/fixed-graph-comparison';
import { checkConditionCompleteness } from '../src/lib/solver-rules';
import { candidatesResponseSchema, selectMethods, assessDesmosCoverage, desmosRescueTarget, rescueReason, isRepresentationQuestion } from '../src/lib/strategy-selection';
import { buildRetrievalIndex, retrieveStrategies } from '../src/lib/strategy-retrieval';
import { createMemorySolveCache } from '../src/lib/solve-cache';
import { createTrace, solveProblem, type PipelineDeps } from '../src/lib/solve-pipeline';
import { candidatesResponse, graphCandidate, paperCandidate, mockModel, explanation } from './method-fixtures';

const question='y=7x+18. The system has no solution. Which equation could be the second equation?';
const choices=['-21x+y=54','-21x+y=18','-7x+y=21','-7x+y=18'].map((text,i)=>({label:String.fromCharCode(65+i),text}));
const graph=()=>graphCandidate({techniqueId:'count-intersections',strategy:8,rows:['y=7x+18',...choices.map(c=>c.text)].map(latex=>({latex,slider:null,copiesRow:null})),answer:'C) -7x+y=21',conditionType:'no-solution',distinguishes:'visual-parallel-vs-overlap',result:{type:'visual_choice',row:4,relatedRows:[1,2,3,5],value:null,listIndex:null,answerFrom:'reasoning',choiceLabel:'C',detail:'Choice C is parallel and distinct from the original graph.'}});
const paper=()=>paperCandidate({techniqueId:'elimination',answer:'C) -7x+y=21',conditionType:'no-solution',distinguishes:'constant-ratio-checked',result:{type:'written',row:null,relatedRows:[],value:null,listIndex:null,answerFrom:'reasoning',choiceLabel:'C',detail:'Equal coefficients with distinct constants.'}});
const input=(methods=[graph(),paper()])=>candidatesResponseSchema.parse(candidatesResponse(methods,{question,choices}));
afterEach(()=>mock.restoreAll());

test('reported fixed-choice method survives validation with no artificial parameter; paper remains an alternative',()=>{
 const selection=selectMethods(input());
 assert.equal(selection.winnerId,'count-intersections');
 assert.deepEqual(selection.methods.filter(m=>!m.rejected).map(m=>m.approach),['desmos','math']);
 assert.equal(assessDesmosCoverage(selection).recoveryRequired,false);
 assert.equal(desmosRescueTarget(selection),null);
 assert.deepEqual(choices.map(c=>fixedLineRelation('y=7x+18',c.text)),['intersecting','intersecting','parallel-distinct','coincident']);
});

test('exact affine relation handles changed numbers, vertical lines, fractions, and opposite scaling',()=>{
 for(const [a,b,result] of [
  ['y=-4x+9','4x+y=-6','parallel-distinct'],['x=3','y=2x-5','intersecting'],
  ['x=3','-2x=-6','coincident'],['x=3','x=7','parallel-distinct'],
  ['(1/2)x+(1/3)y=1/6','3x+2y=1','coincident'],
  ['2x+3y=12','-4x-6y=-25','parallel-distinct'],
  ['y=0.00000001x+1','y=0.00000002x+1','intersecting'],
 ] as const) assert.equal(fixedLineRelation(a,b),result);
 for(const invalid of ['a*x+y=3','y=x^2','0x+0y=0','y=x{0<x<1}','x+y=1=2']) assert.equal(fixedLineRelation('y=x',invalid),null);
});

test('the chosen fixed pair cannot pass with the opposite condition or an invented visual claim',()=>{
 const c=graph();
 for(const [other,condition] of [['-7x+y=18','no-solution'],['-7x+y=21','infinitely-many'],['-21x+y=18','no-solution']] as const){
  const result=checkConditionCompleteness({conditionType:condition,distinguishes:'constant-ratio-checked',result:{...c.result,type:'graph_overlap',row:1,relatedRows:[2]},answerState:null,expressions:[{latex:'y=7x+18'},{latex:other}]});
  assert.ok(result&&'error' in result);
 }
});

test('choice proof rejects wrong labels, misbound rows, changed signs, missing source, and seeded-only answer',()=>{
 const c=input().candidates[0];
 const bad=[
  {...c,result:{...c.result,choiceLabel:'D'}},
  {...c,result:{...c.result,row:2,relatedRows:[1]}},
  {...c,rows:c.rows.map((r,i)=>i===3?{...r,latex:'7x+y=21'}:r)},
  {...c,rows:c.rows.map((r,i)=>i===0?{...r,latex:'y=7x+19'}:r)},
  {...c,rows:[c.rows[0],c.rows[3]],result:{...c.result,row:2,relatedRows:[1]}},
 ];
 for(const candidate of bad){const check=checkFixedGraphChoices(question,choices,candidate);assert.ok(check&&'error' in check,JSON.stringify(candidate));}
});

test('duplicated matching choices are ambiguous, not a unique visual answer',()=>{
 const c=input().candidates[0];
 const duplicate=[...choices.slice(0,3),{label:'D',text:'-7x+y=21'}];
 const check=checkFixedGraphChoices(question,duplicate,c);
 assert.ok(check&&'error' in check);
});

test('a fixed-graph candidate mislabeled as a slider is accurately named without changing its rows',()=>{
 const c=graph();c.techniqueId='slider-condition';
 const selection=selectMethods(input([c,paper()]));
 assert.equal(selection.winnerId,'graph-each-choice');
 assert.deepEqual(selection.methods[0].rows.map(r=>r.latex),c.rows.map(r=>r.latex));
});

test('retrieval promotes original choice graphs and leaves pure interpretation exempt',()=>{
 const index=buildRetrievalIndex(readFileSync('src/content/desmos-tricks.md','utf8'));
 const focus=retrieveStrategies(index,question,choices);
 assert.ok(focus.structures.includes('compare-choice-graphs'));
 assert.ok(focus.strategyIds.includes(8));assert.ok(focus.strategyIds.includes(63));
 assert.match(focus.focusHint,/unchanged/);
 assert.equal(isRepresentationQuestion('Which equation represents the second equation of a system with no solution?'),false);
 assert.equal(isRepresentationQuestion('Which equation represents the total cost of a taxi ride?'),true);
 const target=desmosRescueTarget(selectMethods(input([paper()])));
 assert.ok(target);assert.match(rescueReason(target),/every answer choice unchanged/);
});

for(const recover of [false,true]) test(`pipeline ${recover?'recovers a missing graph once':'uses a valid graph without a recovery call'}`,async()=>{
 const {requests}=mockModel({candidates:(_body:Record<string,unknown>,call:number)=>recover&&call===1?input([paper()]):input(),explanation:explanation(5,{why:'Different parallel lines have no common point. Desmos graphs the original and each choice without rearranging.',readAnswer:'Compare row 4, choice C, with the original in row 1. Toggle row 5 to distinguish overlap.',purposes:graph().rows.map((r,i)=>`Copy ${i?'this answer choice':'the original equation'} as printed. Desmos graphs it; compare it with the original line.`)})});
 const deps:PipelineDeps={client:new OpenAI({apiKey:'unit-test',maxRetries:0}),cache:createMemorySolveCache(),context:{model:'gpt-5-mini',candidateInstructions:'test',version:'fixed-choice'},tier:{priorityUnavailable:false},diagnosticId:'fixed-choice',trace:createTrace()};
 const result=await solveProblem(deps,{kind:'text',problem:question,choices:choices.map(c=>c.text)});
 assert.equal(result.kind,'solved');if(result.kind!=='solved')return;
 assert.equal(result.method.techniqueId,'count-intersections');
 assert.equal(requests.candidates.length,recover?2:1);
 if(recover) assert.match(JSON.stringify(requests.candidates[1]),/every answer choice unchanged/);
});


test('a failed targeted recovery stays bounded and retains the honest math fallback',async()=>{
 const {requests}=mockModel({candidates:input([paper()]),explanation:explanation(0,{why:'Compare the two equations.',readAnswer:'The answer is C.',steps:['Rearrange each choice.','Compare the coefficients and constants.']})});
 const deps:PipelineDeps={client:new OpenAI({apiKey:'unit-test',maxRetries:0}),cache:createMemorySolveCache(),context:{model:'gpt-5-mini',candidateInstructions:'test',version:'fixed-choice-fallback'},tier:{priorityUnavailable:false},diagnosticId:'fixed-choice-fallback',trace:createTrace()};
 const result=await solveProblem(deps,{kind:'text',problem:question,choices:choices.map(c=>c.text)});
 assert.equal(result.kind,'solved');if(result.kind!=='solved')return;
 assert.equal(result.method.approach,'math');
 assert.equal(requests.candidates.length,2);
});
