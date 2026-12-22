import assert from 'node:assert/strict';
import { test } from 'node:test';
import { vectorizeFit, repeatedConstructionBurden, sharedInputAlternative } from '../src/lib/workflow-simplification';
import { candidateSchema } from '../src/lib/strategy-selection';
import { graphCandidate, zeroCost } from './method-fixtures';

const expanded = String.raw`[\frac{12(0)+28}{4}-\frac{s}{13},\frac{12(8)+28}{4}-\frac{s}{13}]~[r(0-8),r(8-8)]`;
test('repeated copies become a shared input list without derived constants', () => {
  const result = vectorizeFit(expanded)!;
  assert.deepEqual(result.inputs, ['0', '8']);
  assert.equal(result.substitutions, 4);
  assert.equal(result.regression, String.raw`\frac{12((x_{1}))+28}{4}-\frac{s}{13}~r((x_{1})-8)`);
  assert.equal(repeatedConstructionBurden([{latex:expanded}]), 4);
});
test('different coefficients and samples use the same general transformation', () => {
  const result = vectorizeFit('[7(2)+b,7(9)+b]~[r(2-5),r(9-5)]')!;
  assert.deepEqual(result.inputs, ['2','9']);
  assert.equal(result.regression, '7((x_{1}))+b~r((x_{1})-5)');
});
test('constant vectors are preserved, never silently broadcast', () => {
  const result = vectorizeFit('[a(0)+2(0),a(3)+2(3)]~[c,c]')!;
  assert.equal(result.regression, 'a((x_{1}))+2((x_{1}))~[c,c]');
});
test('unsafe or non-repeated constructions are left alone', () => {
  for (const input of [
    '[a(0),a(1)]~[b(2),b(3)]', '[a^0,a^1]~[b(0),b(1)]',
    '[a^{0},a^{1}]~[b(0),b(1)]', '[x_0,x_1]~[b(0),b(1)]',
    '[sin(0),sin(1)]~[b(0),b(1)]', '[a[0],a[1]]~[b(0),b(1)]',
    '[a(0),a(1)]~[c,c]', '[1,2,3]~[4,5,6]',
  ]) assert.equal(vectorizeFit(input),null,input);
  assert.equal(repeatedConstructionBurden([{latex:'(12x+28)/4-s/13=r(x-8)'}]),0);
});
test('competitor preserves answer, mathematical burden and row references', () => {
  const candidate = candidateSchema.parse(graphCandidate({techniqueId:'bracket-regression',rung:4,
    rows:[{latex:expanded,slider:null,copiesRow:null}],answer:'403',
    result:{type:'numeric',row:1,relatedRows:[],value:403,listIndex:null,answerFrom:'value',choiceLabel:null,detail:'Read s under row 1'},
    studentWork:{algebraSteps:['Choose samples in line 1'],factsRequired:['Both sides are affine.']},
    completion:{answerBridge:'Read row 1',verification:'Check line 1',witness:[],unresolved:[]},cost:{...zeroCost,derivationSteps:1},
  }));
  const next = sharedInputAlternative(candidate)!;
  assert.equal(next.answer,'403'); assert.equal(next.result.row,2);
  assert.equal(next.completion?.answerBridge,'Read row 2');
  assert.equal(next.cost.derivationSteps,1);
  assert.deepEqual(candidate.rows.map(r=>r.latex),[expanded]);
  assert.equal(sharedInputAlternative({...candidate,rows:[...candidate.rows,{latex:'s+1',slider:null,copiesRow:null}]}),null);
  assert.equal(sharedInputAlternative({...candidate,result:{...candidate.result,relatedRows:[1]}}),null);
});

test('selection favors the shared inputs over a single expanded regression', async () => {
  const { selectMethods, candidatesResponseSchema } = await import('../src/lib/strategy-selection');
  const { candidatesResponse } = await import('./method-fixtures');
  const candidate = graphCandidate({techniqueId:'bracket-regression',rung:4,
    rows:[{latex:expanded,slider:null,copiesRow:null}],answer:'403',
    result:{type:'numeric',row:1,relatedRows:[],value:403,listIndex:null,answerFrom:'value',choiceLabel:null,detail:'Read fitted s under row 1'},
    conditionType:'infinitely-many',distinguishes:'constant-ratio-checked',
    cost:{...zeroCost},
  });
  const selected=selectMethods(candidatesResponseSchema.parse(candidatesResponse([candidate],{
    question:'(12x+28)/4-s/13=r(x-8). Here s and r are constants and s>0. The equation has infinitely many solutions. What is s?',
  })));
  const winner=selected.methods.find(m=>m.id===selected.winnerId)!;
  assert.equal(winner.rows.length,2);
  assert.match(winner.rows[0].latex,/x_\{1\}/);
  assert.ok(selected.methods.some(m=>m.fallbackFor===winner.id));
});
