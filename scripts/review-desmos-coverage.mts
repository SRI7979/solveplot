/** Offline stage audit: raw discovery is separate from deterministic repairs. */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { validateCandidatesResponse } from '../src/lib/solve-output';
import { selectMethods, candidatesResponseSchema, assessDesmosCoverage } from '../src/lib/strategy-selection';
import { repairDesmosNativePlans } from '../src/lib/desmos-native-plans';
const root='.solveplot-debug/coverage-20261114';
const phases=process.argv.includes('--baseline')?['before']:['before','after'];
const output=[];
for(const phase of phases){
 const path=`${root}/${phase}-journal.json`;if(!existsSync(path))continue;
 for(const record of JSON.parse(readFileSync(path,'utf8')).records){
  try {
   const {parsed}=validateCandidatesResponse({status:record.status,output:[{type:'message',content:[{type:'output_text',text:record.raw}]}]});
   const raw=selectMethods(parsed);
   const selected=selectMethods(repairDesmosNativePlans(parsed));
   const entry={phase,id:record.id,source:record.source,rawCandidates:parsed.candidates.map(c=>({technique:c.techniqueId,rows:c.rows,result:c.result,answer:c.answer})),rawSelection:raw,...selected,coverage:assessDesmosCoverage(selected)};
   output.push(entry);
   console.log(phase,record.id,JSON.stringify({raw:entry.rawCandidates.map(c=>c.technique),winner:selected.winnerId,methods:selected.methods.map(m=>({id:m.id,rejected:m.rejected,answer:m.answer}))}));
  }catch(error){output.push({phase,id:record.id,error:String(error)});console.log(phase,record.id,String(error));}
 }
}
// The persisted method is production evidence, not a fresh model generation.
const saved=JSON.parse(readFileSync(`${root}/matching-cache.json`,'utf8'))[0]?.entry;
if(saved){
 const keys=['techniqueId','rung','rows','answer','result','answerState','parameters','conditionType','distinguishes','graphBounds','cost','studentWork','completion'];
 const candidates=saved.methods.map((m:Record<string,unknown>)=>{ const c=Object.fromEntries(keys.map(k=>[k,m[k]])); const {rows: _rows,...cost}=c.cost as Record<string,unknown>; void _rows; return {...c,cost}; });
 try {const selected=selectMethods(candidatesResponseSchema.parse({status:'solved',question:saved.question,choices:saved.choices,clarification:null,structure:saved.structure,preferredTechniqueId:saved.modelPreference,candidates}));output.push({phase:'recorded-production',id:'reported-choice',...selected});console.log('production',selected.winnerId,selected.methods.map(m=>[m.id,m.rejected]));}catch(error){console.log('production',String(error));}
}
writeFileSync(`${root}/${process.argv.includes('--baseline')?'baseline-selection':'selection'}.json`,JSON.stringify(output,null,2));

// Older captures exercise other structures without spending another API dollar.
// Keep these separate from fresh discovery measurements.
if (!process.argv.includes('--baseline')) {
 const replays=[];
 for (const phase of ['after','after-generalization','after-bedrock']) {
  const path=`.solveplot-debug/copy-first-20261113/${phase}-journal.json`;
  if(!existsSync(path)) continue;
  for(const record of JSON.parse(readFileSync(path,'utf8')).records) {
   try {
    const {parsed}=validateCandidatesResponse({status:record.status,output:[{type:'message',content:[{type:'output_text',text:record.raw}]}]});
    const raw=selectMethods(parsed);
    const selected=selectMethods(repairDesmosNativePlans(parsed));
    replays.push({phase:'existing-replay',id:record.id,source:record.source,rawSelection:raw,...selected,coverage:assessDesmosCoverage(selected)});
    console.log('replay',record.id,selected.winnerId);
   }catch(error){replays.push({phase:'existing-replay',id:record.id,error:String(error)});}
  }
 }
 writeFileSync(`${root}/broad-replays.json`,JSON.stringify(replays,null,2));
}
