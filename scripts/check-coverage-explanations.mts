/** Small fresh explanation audit, sharing the task's new $4 ledger. No retries. */
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createBenchmarkBudget } from "../evals/benchmark/api-budget";
import { costUsd, rateFor, usageFrom } from "../src/lib/model-pricing";
import { explanationSchema, cacheEntrySchema } from "../src/lib/solve-cache";
import { explanationInput, validateExplanationQuality, presentMethod } from "../src/lib/method-presentation";
import { EXPLANATION_INSTRUCTIONS } from "../src/lib/solver-instructions";
const root = ".solveplot-debug/coverage-20261114";
const run = process.argv.find(a=>a.startsWith("--run="))?.slice(6) ?? "";
if(run && !/^[a-z0-9-]+$/.test(run)) throw new Error("Invalid run label");
const output = `${root}/explanations${run ? `-${run}` : ""}.json`;
if(existsSync(output)) throw new Error("Single-use journal already exists");
const budget = createBenchmarkBudget(".solveplot-debug/copy-first-20261113/budget.json",4,"coverage-explanations");
const apiKey = process.env.OPENAI_API_KEY || /^OPENAI_API_KEY=(.+)$/m.exec(readFileSync(".env.local","utf8"))?.[1]?.trim().replace(/^["']|["']$/g, "");
const client = new OpenAI({apiKey,maxRetries:0,timeout:90_000});
const selections = JSON.parse(readFileSync(`${root}/${process.argv.includes("--lifted") ? "lifted-selection" : "selection"}.json`,"utf8"));
const ids = process.argv.find(a=>a.startsWith("--ids="))?.slice(6).split(",");
const records: unknown[] = [];
writeFileSync(output,JSON.stringify({records}),{flag:"wx"});
for(const selected of selections.filter((s:{phase:string;id:string})=>process.argv.includes("--generalization") ? s.phase==="after-generalization" : s.phase==="after" && ["reported-choice","coincident-choice","unique-choice"].includes(s.id))) {
 if (ids && !ids.includes(selected.id)) continue;
 const entry=cacheEntrySchema.parse({...selected,version:1,cacheKey:"offline-review",promptConfigVersion:"20261113",createdAt:new Date().toISOString()});
 const method=entry.methods.find(m=>m.id===entry.winnerId)!;
 const body:OpenAI.Responses.ResponseCreateParamsNonStreaming={model:"gpt-6.1-terra",service_tier:"priority",reasoning:{effort:"low"},instructions:EXPLANATION_INSTRUCTIONS,input:[{role:"user",content:[{type:"input_text",text:explanationInput(entry,method)}]}],text:{format:zodTextFormat(explanationSchema,"solveplot_explanation"),verbosity:"low"},max_output_tokens:4000,store:false};
 const began=performance.now();
 try {
 const response=await budget.call(body,()=>client.responses.create(body),async request=>(await client.responses.inputTokens.count({model:request.model,input:request.input,instructions:request.instructions,text:request.text,reasoning:request.reasoning})).input_tokens);
 const usage=usageFrom(response.usage);
 let explanation,solution,qualityError;
 try {explanation=explanationSchema.parse(JSON.parse(response.output_text));validateExplanationQuality(method,explanation,true);solution=presentMethod(entry,method,explanation);}catch(e){qualityError=String(e);}
 records.push({id:selected.id,ms:performance.now()-began,usage,costUsd:costUsd(usage,rateFor(response.model,response.service_tier).rate),explanation,solution,qualityError,raw:response.output_text});
 console.log(selected.id,qualityError??"quality checks passed");
 }catch(e){records.push({id:selected.id,error:String(e)});}
 writeFileSync(output,JSON.stringify({records,budget:await budget.summary()},null,2));
}
