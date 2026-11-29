/** Freeze the real production candidate request before/after editing. No
 * explanations, retries, family repairs, or live solve endpoint are called.
 * The $1 ledger is the explicit November 6 supplement, not a reset of the
 * original $5 ledger. Journals are single-use, including failed requests.
 */
import OpenAI from "openai";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadSolveContext, solveProblem } from "../src/lib/solve-pipeline";
import { createMemorySolveCache } from "../src/lib/solve-cache";
import { createBenchmarkBudget, reservationUsd } from "../evals/benchmark/api-budget";
import { costUsd, rateFor, usageFrom } from "../src/lib/model-pricing";

const phase = process.argv.find(a => a.startsWith("--phase="))?.split("=")[1];
if (phase !== "before" && phase !== "after") throw new Error("Use --phase=before or --phase=after; --freeze captures requests without network.");
const cohort = process.argv.find(a => a.startsWith("--cohort="))?.split("=")[1] ?? "core";
if (!["core", "transfer"].includes(cohort)) throw new Error("Only the fixed core and transfer cohorts are allowed.");
const suffix = cohort === "core" ? phase : `${cohort}-${phase}`;
const root = ".solveplot-debug/discovery-workflow-20261106";
mkdirSync(root, { recursive: true });
const snapshot = `${root}/${suffix}-requests.json`;
const journal = `evals/results/discovery-workflow-20261106-${suffix}.json`;
const ledger = "/Users/srichalla/Documents/Desmo/evals/results/discovery-verification-20261106-budget.json";
const budget = createBenchmarkBudget(ledger, 1, `discovery-workflow-20261106-${suffix}`);
type Body = OpenAI.Responses.ResponseCreateParamsNonStreaming;
type Frozen = { id: string; source: string; body: Body; hash: string };
if (process.argv.includes("--freeze")) {
  if (existsSync(snapshot)) throw new Error("Frozen requests already exist; do not overwrite.");
  process.env.OPENAI_MODEL = "gpt-6.1-terra";
  process.env.OPENAI_REASONING_EFFORT = "low";
  process.env.SOLVEPLOT_STRATEGY_RETRIEVAL = "hint";
  process.env.OPENAI_SERVICE_TIER = "priority";
  const user = JSON.parse(readFileSync("evals/problems/104-user-condition-boundary.json", "utf8"));
  const bedrock = JSON.parse(readFileSync("/Users/srichalla/Documents/Desmo/evals/results/reliability-grounding-bedrock-20261026.json", "utf8"));
  const publicQuestion = bedrock.records[0].candidateOutputs[0].output.question;
  // Transfer cases use the preserved pre-edit source for their baseline;
  // rebuilding a "before" prompt from today's code would invalidate the comparison.
  const pipeline = cohort === "transfer" && phase === "before"
    ? await import(pathToFileURL(path.resolve(root, "before-source/src/lib/solve-pipeline.ts")).href) as { loadSolveContext: typeof loadSolveContext; solveProblem: typeof solveProblem }
    : { loadSolveContext, solveProblem };
  const context = await pipeline.loadSolveContext();
  const requests: Frozen[] = [];
  const items = cohort === "core" ? [
    { id: "user-boundary", source: "User-supplied regression case 104", problem: user.problem },
    { id: "bedrock-similarity", source: "https://www.bedrockprep.com/; public Similarity 77m, diagram https://www.bedrockprep.com/diagrams/p_ah7bc5e7.png; existing explicit text transcription", problem: publicQuestion },
  ] : ["102-user-proposed-solutions", "103-user-root-product-fit"].map(id => {
    const question = JSON.parse(readFileSync(`evals/problems/${id}.json`, "utf8")) as { problem: string; choices?: string[] | null };
    return { id, source: `User-supplied regression case ${id.slice(0, 3)}; transfer cohort chosen before its calls, not unseen-model questions`, problem: question.problem + (question.choices?.length ? `\nAnswer choices: ${question.choices.map((choice, i) => `${String.fromCharCode(65 + i)}) ${choice}`).join("; ")}` : "") };
  });
  for (const item of items) {
    let body: Body | undefined;
    const stopped = new Error("Request captured without inference");
    const client = { responses: { create: async (request: Body) => { body = request; throw stopped; } } } as unknown as OpenAI;
    try {
      await pipeline.solveProblem({ client, context, cache: createMemorySolveCache(), tier: { priorityUnavailable: false }, diagnosticId: `freeze-${item.id}` }, { kind: "text", problem: item.problem });
    } catch (error) { if (error !== stopped) throw error; }
    if (!body) throw new Error("No candidate request captured.");
    requests.push({ id: item.id, source: item.source, body, hash: createHash("sha256").update(JSON.stringify(body)).digest("hex") });
  }
  writeFileSync(snapshot, JSON.stringify({ phase, contextVersion: context.version, requests }, null, 2), { flag: "wx" });
}
const frozen = JSON.parse(readFileSync(snapshot, "utf8")) as { requests: Frozen[] };
if (!process.argv.includes("--live")) {
  console.log(JSON.stringify({ phase, cohort, note: "Free byte-bound preview. Live mode uses the provider input-token counter, retaining framing, cache-write and full-output reserves.", budget: await budget.summary(), requests: frozen.requests.map(r => ({ id: r.id, hash: r.hash, bytes: Buffer.byteLength(JSON.stringify(r.body)), byteBoundUsd: reservationUsd(r.body) })) }, null, 2));
} else {
  if (existsSync(journal)) throw new Error("Journal already exists. No repeat or automatic retry.");
  const env = readFileSync(".env.local", "utf8");
  const apiKey = process.env.OPENAI_API_KEY || /^OPENAI_API_KEY=(.+)$/m.exec(env)?.[1]?.trim().replace(/^["']|["']$/g, "");
  if (!apiKey) throw new Error("No API key available.");
  const client = new OpenAI({ apiKey, maxRetries: 0, timeout: 60_000 });
  const records: unknown[] = [];
  const save = async (state: string) => writeFileSync(journal, JSON.stringify({ phase, state, snapshot, records, budget: await budget.summary() }, null, 2));
  writeFileSync(journal, JSON.stringify({ phase, state: "starting", records }), { flag: "wx" });
  // Reverse the second phase to avoid making every new-prompt call the second
  // question in a pair. This remains a tiny diagnostic, not a controlled trial.
  for (const request of phase === "before" ? frozen.requests : [...frozen.requests].reverse()) {
    const started = performance.now();
    try {
      let countedInputTokens = 0;
      const response = await budget.call(request.body, () => client.responses.create(request.body), async body => {
        const count = await client.responses.inputTokens.count({ model: body.model, input: body.input, instructions: body.instructions, reasoning: body.reasoning, text: body.text });
        countedInputTokens = count.input_tokens;
        return countedInputTokens;
      });
      const usage = usageFrom(response.usage);
      let parsed: unknown = null;
      try { parsed = JSON.parse(response.output_text); } catch { /* Keep incomplete outputs. */ }
      const record = { id: request.id, source: request.source, hash: request.hash, countedInputTokens, status: response.status, incomplete: response.incomplete_details, model: response.model, tier: response.service_tier, msIncludingCount: performance.now() - started, usage, rawUsage: response.usage, costUsd: costUsd(usage, rateFor(response.model, response.service_tier).rate), parsed, raw: response.output_text };
      records.push(record);
      console.log(JSON.stringify({ id: record.id, status: record.status, msIncludingCount: record.msIncludingCount, usage, costUsd: record.costUsd }));
    } catch (error) {
      records.push({ id: request.id, hash: request.hash, error: error instanceof Error ? error.message : String(error), ms: performance.now() - started });
    }
    await save("running");
  }
  await save("finished");
}
