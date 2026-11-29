import test from 'node:test';
import assert from 'node:assert/strict';
import { candidateSchema, candidatesResponseSchema, selectMethods } from '../src/lib/strategy-selection';
import { certifyGraphPointData } from '../src/lib/graph-point-data';
import { repairCachedFitGraphs, repairSavedFitGraphs } from '../src/lib/repair-fit-graphs';
import { solutionSchema } from '../src/lib/solver-schema';
import { cacheEntrySchema, CACHE_ENTRY_VERSION } from '../src/lib/solve-cache';
import { candidatesResponse, graphCandidate } from './method-fixtures';
const question='(1/2)x+(1/3)y=1/6\nax+y=c\nThe system has infinitely many solutions. Find a.';
const candidate=candidateSchema.parse(graphCandidate({techniqueId:'parameter-regression',rung:4,
 rows:['(1/2)x+(1/3)y=1/6','x_{1}=[0,1/3]','y_{1}=[1/2,0]','ax_{1}+y_{1}~c','ax+y=c'].map(latex=>({latex,slider:null})),
 answer:'1.5',conditionType:'infinitely-many',distinguishes:'visual-parallel-vs-overlap',
 result:{type:'graph_overlap',row:1,relatedRows:[5],value:1.5,listIndex:null,answerFrom:'value',choiceLabel:null,detail:'Compare rows 1 and 5; read a in row 4.'}}));
const select=(c=candidate)=>selectMethods(candidatesResponseSchema.parse(candidatesResponse([c],{question}))).methods[0];
test('exact two-point fit stops at the regression, with packed row numbers and answer preserved',()=>{
 const m=select();assert.equal(m.rejected,null);assert.equal(m.rows.length,3);assert.equal(m.result.row,3);assert.equal(m.result.type,'numeric');assert.equal(m.answer,'3/2');assert.equal(m.result.value,1.5);assert.equal(m.distinguishes,'two-point-fit-checked');assert.match(m.result.detail!,/row 3/);
});
test('different graphs and downstream numeric readouts are retained',()=>{
 for(const latex of ['y=x','a','ax+y=c+1']) {const c=structuredClone(candidate);c.rows[4].latex=latex;assert.equal(certifyGraphPointData(question,c).candidate.rows.length,5);}
});
test('incorrect data, nonlinear models, degenerate models and no-solution tasks cannot authorize removal',()=>{
 for(const [from,to] of [['1/3]','1/4]'],['ax','ax^2'],['ax+y','ax+ay']]) {
 const c=structuredClone(candidate);c.rows=c.rows.map(r=>({...r,latex:r.latex.replace(from,to)}));
 const proof=certifyGraphPointData(question.replace(from,to),c);assert.notEqual(proof.coincidentFitVerified,true);assert.equal(proof.candidate.rows.length,5);
 }
 assert.equal(certifyGraphPointData(question.replace('infinitely many','no'),candidate).candidate.rows.length,5);
});
test('a model-supplied two-point certificate alone does not bypass condition validation',()=>{
 const c=structuredClone(candidate);c.distinguishes='two-point-fit-checked';c.rows=[{latex:'a=1.5',slider:null,copiesRow:null}];c.result={...c.result,type:'numeric',row:1,relatedRows:[]};assert.throws(()=>select(c),/condition-incomplete/);
});
const old=()=>{const m=select();return {...m,id:'old-fit',rows:[...m.rows,{latex:'ax+y=c',slider:null,copiesRow:null}],result:{...candidate.result,row:1,relatedRows:[4]},distinguishes:candidate.distinguishes};};
test('cached native methods are repaired once and get a new explanation identity',()=>{
 const entry=cacheEntrySchema.parse({version:CACHE_ENTRY_VERSION,cacheKey:'test',promptConfigVersion:'test',question,choices:null,structure:null,methods:[old()],winnerId:'old-fit',modelPreference:null,createdAt:new Date().toISOString()});
 const repaired=repairCachedFitGraphs(entry);assert.equal(repaired.methods[0].rows.length,3);assert.notEqual(repaired.winnerId,'old-fit');assert.equal(repairCachedFitGraphs(repaired),repaired);
});
test('saved native method loses the redundant graph and obsolete prose without rewriting storage',()=>{
 const m=old();const solution=solutionSchema.parse({status:'solved',question,choices:null,structure:null,trick:'Parameter regression',answer:'3/2',method:'desmos',why:'Two distinct points determine a line.',handMath:null,steps:[],readAnswer:'Graph row 4.',expressions:m.rows.map(r=>({...r,purpose:'Use the given data.'})),result:m.result,conditionType:'infinitely-many',distinguishes:m.distinguishes,answerState:null,graphBounds:null,clarification:null});
 const fixed=repairSavedFitGraphs(solution);assert.equal(fixed.expressions.length,3);assert.match(fixed.expressions[2].purpose,/stop here/);assert.doesNotMatch(fixed.readAnswer!,/row 4/);assert.equal(solution.expressions.length,4);
});

test('a constant coefficient mixed with a fitted coefficient cannot certify a nondegenerate line',()=>{
 const c=structuredClone(candidate);c.answer='-1';c.rows[3].latex='ax_{1}+x_{1}+by_{1}~c';c.rows[4].latex='ax+x+by=c';
 const proof=certifyGraphPointData(question.replace('ax+y=c','ax+x+by=c'),c);assert.notEqual(proof.coincidentFitVerified,true);assert.equal(proof.candidate.rows.length,5);
});
