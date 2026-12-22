/** Offline replay of the exact paid captures; no network or model calls. */
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {validateCandidatesResponse} from '../src/lib/solve-output';
import {selectMethods} from '../src/lib/strategy-selection';
import {repairDesmosNativePlans} from '../src/lib/desmos-native-plans';
const root='.solveplot-debug/copy-first-20261113';
const output=[];
for(const phase of ['before','after','before-generalization','after-generalization','before-image','after-image','after-bedrock']) {
 const file=`${root}/${phase}-journal.json`;if(!existsSync(file))continue;
 const {records}=JSON.parse(readFileSync(file,'utf8'));
 for(const record of records){
  try {
   const {parsed}=validateCandidatesResponse({status:record.status,output:[{type:"message",content:[{type:"output_text",text:record.raw}]}]});
   const selected=selectMethods(repairDesmosNativePlans(parsed));
   output.push({phase,id:record.id,source:record.source,...selected});
   console.log(phase,record.id,selected.winnerId,JSON.stringify(selected.methods.filter(m=>!m.rejected).map(m=>({id:m.id,answer:m.answer,rows:m.rows.map(r=>r.table??r.latex),cost:m.cost}))));
  }catch(error){output.push({phase,id:record.id,error:String(error)});console.log(phase,record.id,String(error));}
 }
}
writeFileSync(`${root}/selection.json`,JSON.stringify(output,null,2));
// A controlled removal of the generated table tests the new alternative
// constructor itself; keep it separate from fresh discovery quality counts.
const image=JSON.parse(readFileSync(`${root}/after-image-journal.json`,'utf8')).records[0];
const {parsed}=validateCandidatesResponse({status:image.status,output:[{type:'message',content:[{type:'output_text',text:image.raw}]}]});
const bracketOnly={...parsed,candidates:parsed.candidates.filter(c=>c.techniqueId==='bracket-regression'||c.rows.length===0)};
const lifted=selectMethods(repairDesmosNativePlans(bracketOnly));
writeFileSync(`${root}/lifted-selection.json`,JSON.stringify([{phase:'after',id:'approved-intercepts',source:'Controlled bracket-only replay of the fresh screenshot result, not a separate discovery observation',...lifted}],null,2));
