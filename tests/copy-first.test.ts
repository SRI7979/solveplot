import test from 'node:test';
import assert from 'node:assert/strict';
import { copiedEquation, copiedTableAlternative, certifyGraphPointData } from '../src/lib/graph-point-data';
import { candidateSchema, candidatesResponseSchema, selectMethods } from '../src/lib/strategy-selection';
import { graphCandidate, candidatesResponse } from './method-fixtures';

const question = String.raw`In the system below, a and c are constants. \((1/2)x+(1/3)y=1/6\) \(ax+y=c\). If the system has an infinite number of solutions, what is the value of \(a\)?`;
const bracket = candidateSchema.parse(graphCandidate({techniqueId:'bracket-regression',strategy:73,rung:4,
 rows:['(1/2)x+(1/3)y=1/6','[a(0)+1/2,a(1/3)+0]~[c,c]'].map(latex=>({latex,slider:null})),
 answer:'1.5',result:{type:'numeric',row:2,relatedRows:[],value:1.5,listIndex:null,answerFrom:'value',choiceLabel:null,detail:'Read a under the fit.'},
 studentWork:{algebraSteps:[],factsRequired:[]}}));

test('whole copied equations survive inline math/prose without accepting arithmetic substrings',()=>{
 for(const text of [question, 'Given (1/2)x+(1/3)y=1/6. Find its intercepts.', '(1/2)x+(1/3)y=1/6\nax+y=c']) assert.equal(copiedEquation(text,bracket.rows[0].latex),true,text);
 for(const text of ['2(1/2)x+(1/3)y=1/6','(1/2)x+(1/3)y=1/60','(1/2)x+(1/3)y=1/6 + 2','2 (1/2)x+(1/3)y=1/6']) assert.equal(copiedEquation(text,bracket.rows[0].latex),false,text);
 assert.equal(copiedEquation('x+y=1.5','x+y=1'),false);
 assert.equal(copiedEquation('x+y=1. Find x.','x+y=1'),true);
});
test('the copied-table alternative transfers to signed coefficients and different parameter names',()=>{
 const q='-3x+2y=7\nbx+y=d\nThe system has infinitely many solutions. What is b?';
 const c=candidateSchema.parse({...bracket,answer:'-1.5',rows:[{latex:'-3x+2y=7',slider:null},{latex:'[b(0)+7/2,b(-7/3)+0]~[d,d]',slider:null}]});
 const alternative=copiedTableAlternative(q,c)!;
 assert.ok(alternative);
 assert.equal(alternative.answer,'-3/2');
 assert.equal(alternative.rows[3].latex,'bx_{1}+y_{1}~[d,d]');
});
test('a bracket-only discovery gains a certified table alternative, even with inline transcription',()=>{
 const alternative=copiedTableAlternative(question,bracket)!;
 assert.ok(alternative);
 assert.equal(alternative.rows[3].latex,'ax_{1}+y_{1}~[c,c]');
 assert.equal(alternative.answer,'3/2');
 assert.equal(certifyGraphPointData(question,alternative).coincidentFitVerified,true);
 const selected=selectMethods(candidatesResponseSchema.parse(candidatesResponse([bracket],{question})));
 const winner=selected.methods.find(m=>m.id===selected.winnerId)!;
 assert.equal(winner.techniqueId,'parameter-regression');
 assert.equal(winner.rows.length,3);
 assert.ok(winner.rows[1].table);
 assert.equal(winner.result.row,3);
 assert.equal(winner.cost.derivationSteps,0);
 assert.ok(selected.methods.some(m=>m.techniqueId==='bracket-regression'&&!m.rejected));
});
test('lifting declines wrong points, missing copied model, wrong answer, and nonlinear models',()=>{
 for(const [q,c] of [
 [question.replace('ax+y=c','ax^2+y=c'),bracket],
 [question,{...bracket,answer:'2'}],
 [question,{...bracket,rows:[bracket.rows[0],{...bracket.rows[1],latex:'[a(0)+1/2,a(2/3)+0]~[c,c]'}]}],
 [question.replace('an infinite number of solutions','two solutions'),bracket],
 ] as const) assert.equal(copiedTableAlternative(q,candidateSchema.parse(c)),null);
});
