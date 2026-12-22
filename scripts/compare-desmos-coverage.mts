/** Fresh coverage discovery, sharing the existing cumulative $4 ledger. No automatic retry or deployment. */
import OpenAI from "openai";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { loadSolveContext, solveProblem } from "../src/lib/solve-pipeline";
import { createMemorySolveCache } from "../src/lib/solve-cache";
import { createBenchmarkBudget, reservationUsd } from "../evals/benchmark/api-budget";
import { costUsd, rateFor, usageFrom } from "../src/lib/model-pricing";

const phase = process.argv.find(a => a.startsWith("--phase="))?.split("=")[1];
if (phase !== "before" && phase !== "after") throw new Error("Use --phase=before or --phase=after; --freeze captures requests without network.");
const imageCohort = process.argv.includes("--cohort=image");
const bedrockCohort = process.argv.includes("--cohort=bedrock");
const generalization = process.argv.includes("--cohort=generalization");
const cohort = bedrockCohort ? "public-bedrock" : generalization ? "generalization" : "graph-points-student-effort";
const suffix = bedrockCohort ? `${phase}-bedrock` : imageCohort ? `${phase}-image` : generalization ? `${phase}-generalization` : phase;
const root = ".solveplot-debug/coverage-20261114";
mkdirSync(root, { recursive: true });
const snapshot = `${root}/${suffix}-requests.json`;
const run = process.argv.find(a => a.startsWith("--run="))?.slice(6) ?? "";
if (run && !/^[a-z0-9-]+$/.test(run)) throw new Error("Invalid run label");
const journal = `${root}/${suffix}${run ? `-${run}` : ""}-journal.json`;
const ledger = ".solveplot-debug/copy-first-20261113/budget.json";
const budget = createBenchmarkBudget(ledger, 4, `copy-first-20261113-${suffix}`);
type Body = OpenAI.Responses.ResponseCreateParamsNonStreaming;
type Frozen = { id: string; source: string; body: Body; hash: string };
if (process.argv.includes("--freeze")) {
  if (existsSync(snapshot)) throw new Error("Frozen requests already exist; do not overwrite.");
  process.env.OPENAI_MODEL = "gpt-6.1-terra";
  process.env.OPENAI_REASONING_EFFORT = "low";
  process.env.SOLVEPLOT_STRATEGY_RETRIEVAL = "focused";
  process.env.OPENAI_SERVICE_TIER = "priority";
  const pipeline = { loadSolveContext, solveProblem };
  const context = await pipeline.loadSolveContext();
  const requests: Frozen[] = [];
  const items = JSON.parse(readFileSync(`${root}/cases.json`, "utf8")) as { id: string; source: string; problem: string }[];
  for (const item of items) {
    let body: Body | undefined;
    const stopped = new Error("Request captured without inference");
    const client = { responses: { create: async (request: Body) => { body = request; throw stopped; } } } as unknown as OpenAI;
    try {
      await pipeline.solveProblem({ client, context, cache: createMemorySolveCache(), tier: { priorityUnavailable: false }, diagnosticId: `freeze-${item.id}` }, imageCohort ? { kind: "image", bytes: readFileSync(`${root}/user-regression.png`), mime: "image/png" } : { kind: "text", problem: item.problem });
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
  const client = new OpenAI({ apiKey, maxRetries: 0, timeout: 120_000 });
  const records: unknown[] = [];
  const save = async (state: string) => writeFileSync(journal, JSON.stringify({ phase, state, snapshot, records, budget: await budget.summary() }, null, 2));
  writeFileSync(journal, JSON.stringify({ phase, state: "starting", records }), { flag: "wx" });
  // Reverse the second phase to avoid making every new-prompt call the second
  // question in a pair. This remains a tiny diagnostic, not a controlled trial.
  const only = process.argv.find(a => a.startsWith("--ids="))?.slice(6).split(",");
  const requested = frozen.requests.filter(r => !only || only.includes(r.id));
  for (const request of phase === "before" ? requested : [...requested].reverse()) {
    const started = performance.now();
    let inferenceMs: number | null = null;
    try {
      let countedInputTokens = 0;
      const response = await budget.call(request.body, async () => { const began = performance.now(); try { return await client.responses.create(request.body); } finally { inferenceMs = performance.now() - began; } }, async body => {
        const count = await client.responses.inputTokens.count({ model: body.model, input: body.input, instructions: body.instructions, reasoning: body.reasoning, text: body.text });
        countedInputTokens = count.input_tokens;
        return countedInputTokens;
      });
      const usage = usageFrom(response.usage);
      let parsed: unknown = null;
      try { parsed = JSON.parse(response.output_text); } catch { /* Keep incomplete outputs. */ }
      const record = { id: request.id, source: request.source, hash: request.hash, countedInputTokens, status: response.status, incomplete: response.incomplete_details, model: response.model, tier: response.service_tier, inferenceMs, msIncludingCount: performance.now() - started, usage, rawUsage: response.usage, costUsd: costUsd(usage, rateFor(response.model, response.service_tier).rate), parsed, raw: response.output_text };
      records.push(record);
      console.log(JSON.stringify({ id: record.id, status: record.status, inferenceMs: record.inferenceMs, msIncludingCount: record.msIncludingCount, usage, costUsd: record.costUsd }));
    } catch (error) {
      records.push({ id: request.id, hash: request.hash, error: error instanceof Error ? error.message : String(error), ms: performance.now() - started });
    }
    await save("running");
  }
  await save("finished");
}
