/** Free replay and real-engine input preparation. No model requests. */
import { writeFileSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { workflowCases, workflowPair } from '../tests/workflow-ranking-fixtures';
import { candidatesResponse } from '../tests/method-fixtures';
import { candidatesResponseSchema, selectMethods } from '../src/lib/strategy-selection';
import { repairDesmosNativePlans } from '../src/lib/desmos-native-plans';
import { calculatorPayload } from '../src/lib/desmos-preflight';
const fullResults: unknown[] = [];
const summary = [];
for (const item of workflowCases) {
  const {fit,slider}=workflowPair(item);
  let selected;
  for (let i=0;i<100;i++) {
    selected=selectMethods(repairDesmosNativePlans(candidatesResponseSchema.parse(candidatesResponse(i%2?[fit,slider]:[slider,fit],{question:item.question}))));
    assert.equal(selected.winnerId,'parameter-regression');
    assert.equal(selected.methods.filter(m=>!m.rejected).length,2);
  }
  summary.push({case:item.id,answer:item.answer,deterministicReplays:100,preferred:100,sliderRetained:100});
  for(const method of selected!.methods.filter(m=>!m.rejected)) {
    for (const mode of method.answerState?['discovery','answer'] as const:['answer'] as const) {
      const payload=calculatorPayload(method.rows,method.answerState,mode);
      fullResults.push({id:`${item.id}-${method.techniqueId}-${mode}`,result:{ok:true,techniqueId:method.techniqueId,solution:{expressions:payload.items.map(p=>({latex:p.latex,slider:p.sliderBounds??null})),answerState:null}}});
    }
  }
}
fullResults.push({id:'approved-original-subscript-fit',result:{ok:true,solution:{expressions:[{latex:'2x_1+y_1~20'},{latex:'8x_1^2+18x_1+8x_1y_1+9y_1+2y_1^2'}],answerState:null}}});
for(const label of ['workflow-discovery-final-tangent-20261025','workflow-reliability-guard-final-20261025','workflow-invariant-after-20261027','workflow-reliability-diagram-v11-20261025']) {
  const data=JSON.parse(readFileSync(`.solveplot-debug/${label}-plans.json`,'utf8'));
  fullResults.push(...data.fullResults);
}
writeFileSync('.solveplot-debug/workflow-audit-plans.json',JSON.stringify({label:'workflow-ranking-20261027',fullResults}));
writeFileSync('evals/reports/evidence/workflow-ranking-20261027-selection.json',JSON.stringify({note:'Authored paired candidates, deterministic replay, not repeated inference or model discovery. First case user approved, two changed-coefficient controls agent authored.',summary},null,2));
console.log(JSON.stringify({summary,enginePlans:fullResults.length}));

const captures=JSON.parse(readFileSync('evals/results/invariant-after-20261027.json','utf8'));
const trace=captures.records.map((record: {runIndex:number;candidateOutputs: {output:unknown}[]})=>({
  runIndex:record.runIndex,
  calls:record.candidateOutputs.map(call=>{
    const raw=candidatesResponseSchema.parse(call.output);
    const repaired=repairDesmosNativePlans(raw);
    const selected=selectMethods(repaired);
    for (const method of selected.methods.filter(m=>!m.rejected && m.answerState)) {
      for (const mode of ['discovery','answer'] as const) {
        const payload=calculatorPayload(method.rows,method.answerState,mode);
        fullResults.push({id:`captured-${record.runIndex}-${method.id}-${mode}`,result:{ok:true,solution:{expressions:payload.items.map(p=>({latex:p.latex,slider:p.sliderBounds??null})),answerState:null}}});
      }
    }
    return {rawTechniques:raw.candidates.map(c=>c.techniqueId),afterRepair:repaired.candidates.map(c=>c.techniqueId),winner:selected.winnerId,methods:selected.methods.map(m=>({id:m.id,rejected:m.rejected,rows:m.rows.map(r=>r.latex)}))};
  }),
}));
writeFileSync('evals/reports/evidence/workflow-ranking-20261027-discovery.json',JSON.stringify({note:'Replay of two historical calls, not new inference.',trace},null,2));

writeFileSync('.solveplot-debug/workflow-audit-plans.json',JSON.stringify({label:'workflow-ranking-20261027',fullResults}));
