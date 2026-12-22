/** Compare repeated runs without conflating answer labels with calculator execution. No model calls. */
import { readFileSync, writeFileSync } from "node:fs";
import type { RunRecord } from "../evals/benchmark/score";
const files = process.argv.slice(2);
if (files.length !== 2) throw new Error("Pass before.json after.json; no model calls are made.");
const percentile = (values: number[], p: number) => [...values].sort((a,b)=>a-b)[Math.max(0,Math.ceil(values.length*p)-1)] ?? null;
const summaries = files.map(file => {
  const data = JSON.parse(readFileSync(file,"utf8")) as {label:string;records:RunRecord[]};
  const records=data.records;
  const solved=records.filter(record=>record.ok&&!record.clarification&&record.winner);
  const fraction=(count:number,total=records.length)=>({count,total,percent:Number((100*count/total).toFixed(1))});
  const desmos=(record:RunRecord)=>record.methods?.some(method=>method.approach==="desmos"&&method.rows>0)??false;
  const calculator=(record:RunRecord)=>record.methods?.some(method=>method.rows>0)??false;
  const human=records.filter(record=>record.labelProvenance==="human_verified_gold");
  const cases=[...new Set(records.map(record=>record.caseId))].map(caseId=>{
    const runs=records.filter(record=>record.caseId===caseId);
    return {caseId,attempts:runs.length,answers:runs.filter(record=>record.answerCorrect).length,desmosOffered:runs.filter(desmos).length,calculatorOffered:runs.filter(calculator).length,winners:runs.map(record=>record.clarification?"clarification":record.winner?.techniqueId??"failed"),distinctMethods:[...new Set(runs.flatMap(record=>record.methods?.map(method=>method.techniqueId)??[]))]};
  });
  return {label:data.label,attempts:records.length,answerAccuracy:fraction(records.filter(record=>record.answerCorrect).length),desmosOffered:fraction(records.filter(desmos).length),desmosRecommended:fraction(records.filter(record=>record.winner?.approach==="desmos").length),calculatorOffered:fraction(records.filter(calculator).length),writtenOnly:fraction(solved.filter(record=>!calculator(record)).length),humanGoldRecommended:fraction(human.filter(record=>record.strategyClass==="gold").length,human.length),humanGoldOffered:fraction(human.filter(record=>record.goldListed).length,human.length),methodsMs:{p50:percentile(solved.map(record=>record.methodsMs!),.5),p95:percentile(solved.map(record=>record.methodsMs!),.95)},completionMs:{p50:percentile(records.map(record=>record.completeMs!),.5),p95:percentile(records.map(record=>record.completeMs!),.95)},reasoningTokensMean:records.reduce((sum,record)=>sum+(record.stages??[]).reduce((n,s)=>n+(s.usage?.reasoning??0),0),0)/records.length,costPerAttempt:records.reduce((sum,record)=>sum+(record.costUsd??0),0)/records.length,candidateCalls:records.reduce((sum,record)=>sum+(record.candidateCalls??record.candidateOutputs?.length??0),0),missingDesmos:cases.filter(item=>item.desmosOffered<item.attempts),cases};
});
const output={notes:["All rates use every attempt, including clarification/failure, unless identified otherwise.","Human gold is the explicit user-approved method label, not a new human evaluation of every explanation.","Desmos offered/recommended are server method classifications. Real-engine and semantic audits must be reported separately.","Completion includes terminal clarification/failure; method-readiness percentiles include only solved attempts.","Three repeats per case are directional; no statistical significance or broad Bedrock coverage is implied."],summaries};
const target="evals/reports/evidence/desmos-consistency-20261025-summary.json";
writeFileSync(target,JSON.stringify(output,null,2));
console.log(JSON.stringify(output,null,2));
