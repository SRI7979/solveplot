/** One additional Mini Low attempt using the frozen prompt of the three-model comparison.
 * Default is a free preview. Never reruns the existing models or overwrites a paid attempt.
 */
import OpenAI from "openai";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createBenchmarkBudget, reservationUsd } from "../evals/benchmark/api-budget";
import { costUsd, rateFor, usageFrom } from "../src/lib/model-pricing";

const sourcePath = "evals/results/reliability-luna-single-20261026.json";
const source = JSON.parse(readFileSync(sourcePath, "utf8")) as {
  state: string; instructions: string; input: string; commonPromptHash: string;
  caseId: string; outputCap: number; expectedAnswer: string;
};
const label = "reliability-mini-single-20261026";
const output = `evals/results/${label}.json`;
const hash = createHash("sha256").update(JSON.stringify([source.instructions, source.input])).digest("hex");
if (source.state !== "finished" || hash !== source.commonPromptHash || source.outputCap !== 4096) throw new Error("Original comparison is incomplete or its frozen prompt changed.");
const body = { model: "gpt-5-mini", instructions: source.instructions, input: source.input,
  reasoning: { effort: "low" as const }, text: { format: { type: "json_object" as const }, verbosity: "low" as const },
  max_output_tokens: source.outputCap, service_tier: "priority" as const, store: false };
const budget = createBenchmarkBudget("evals/results/solver-discovery-20261025-budget.json", 5, label);
const preview = { label, sourcePath, caseId: source.caseId, expectedAnswer: source.expectedAnswer,
  commonPromptHash: hash, outputCap: source.outputCap, reservationUsd: reservationUsd(body), budget: await budget.summary(),
  scope: "One compact Mini Low request appended later to the three existing observations, using identical frozen prompt, question, output cap, priority, verbosity and JSON mode. No retries or full production-pipeline claim." };
if (!process.argv.includes("--live")) {
  console.log(JSON.stringify(preview, null, 2));
} else {
  if (existsSync(output)) throw new Error("The requested single Mini attempt already has a journal. Do not repeat it.");
  const env = readFileSync(".env.local", "utf8");
  const apiKey = process.env.OPENAI_API_KEY || /^OPENAI_API_KEY=(.+)$/m.exec(env)?.[1]?.trim().replace(/^["']|["']$/g, "");
  if (!apiKey) throw new Error("OPENAI_API_KEY unavailable.");
  const client = new OpenAI({ apiKey, maxRetries: 0, timeout: 55_000 });
  await client.models.retrieve(body.model);
  writeFileSync(output, JSON.stringify({ ...preview, state: "running", records: [] }, null, 2), { flag: "wx" });
  const started = performance.now();
  let record: unknown;
  try {
    const response = await budget.call(body, () => client.responses.create(body));
    const usage = usageFrom(response.usage);
    let parsed: unknown = null;
    try { parsed = JSON.parse(response.output_text); } catch { /* invalid/incomplete output is retained */ }
    record = { model: body.model, effort: "low", actualModel: response.model, appliedTier: response.service_tier,
      status: response.status, incomplete: response.incomplete_details, ms: performance.now() - started,
      usage, visibleOutputTokens: usage.outputTokens - usage.reasoningTokens,
      costUsd: costUsd(usage, rateFor(response.model, response.service_tier).rate), commonPromptHash: hash, parsed, raw: response.output_text };
    console.log(JSON.stringify({ model: body.model, status: response.status, usage, costUsd: costUsd(usage, rateFor(response.model, response.service_tier).rate) }));
  } catch (error) {
    record = { model: body.model, effort: "low", ms: performance.now() - started, error: error instanceof Error ? error.message : String(error) };
    console.log(JSON.stringify({ model: body.model, failed: true }));
  } finally {
    writeFileSync(output, JSON.stringify({ ...preview, state: "finished", records: [record], budget: await budget.summary() }, null, 2));
  }
}
