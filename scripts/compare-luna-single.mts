/** Exactly one compact request per requested configuration; default is a free reservation preview.
 * Full production Sol requests cannot be conservatively reserved under the remaining shared cap.
 * No retries, explanation calls, prompt tuning, or production-result claims.
 */
import OpenAI from "openai";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createBenchmarkBudget, reservationUsd } from "../evals/benchmark/api-budget";
import { costUsd, rateFor, usageFrom } from "../src/lib/model-pricing";
import { buildRetrievalIndex, retrieveStrategies } from "../src/lib/strategy-retrieval";

const label = "reliability-luna-single-20261026";
const output = `evals/results/${label}.json`;
const problemPath = "evals/private/bedrock-homepage-77m-explicit.json";
const problem = JSON.parse(readFileSync(problemPath, "utf8")) as { problem: string; choices: string[]; correctAnswer: string };
const index = buildRetrievalIndex(readFileSync("src/content/desmos-tricks.md", "utf8"));
const retrieval = retrieveStrategies(index, problem.problem);
// Same compact instructions as the previous diagnostic; the larger shared
// output cap avoids repeating its 1800-token truncation constraint.
const instructions = `Find one complete, practical Desmos calculator method for this SAT question. Minimize hand algebra, but never replace a proof with a fitted example. Use original givens and valid Desmos LaTeX. Unknown parameters must be non-coordinate letters (not x/y). Do not invent geometry conditions, points, numeric constants, or readouts. Return JSON only: {"answer":string,"technique":string,"rows":string[],"givenFacts":string[],"justification":string,"readoutRow":number|null,"readoutValue":number|null,"limitation":string|null}. For geometry justify correspondence from actual givens before fitting. For an identity ensure enough independent inputs; for a parameter ensure uniqueness or target invariance. Explain any non-given numeric constant used. If a complete shortcut cannot be found, state the limitation honestly. Do not include hidden chain of thought; justification is a concise student-facing mathematical explanation.`;
const guidance = retrieval.focusHint.split("\n").filter(line => line.startsWith("Search hypothesis:")).join("\n");
const input = `Return the requested JSON object.\nQuestion: ${problem.problem}\nChoices: ${JSON.stringify(problem.choices)}\nSearch suggestions (not facts): ${retrieval.structures.join(", ")}.\n${guidance}\nRelated curated techniques: ${retrieval.techniques.join(", ")}.`;
const configurations = [
  { model: "gpt-6.1-sol", effort: "low" as const },
  { model: "gpt-6-luna", effort: "low" as const },
  { model: "gpt-6-luna", effort: "medium" as const },
];
const requests = configurations.map(configuration => ({ configuration, body: {
  model: configuration.model, instructions, input, reasoning: { effort: configuration.effort },
  text: { format: { type: "json_object" as const }, verbosity: "low" as const },
  max_output_tokens: 4096, service_tier: "priority" as const, store: false,
} }));
const budget = createBenchmarkBudget("evals/results/solver-discovery-20261025-budget.json", 5, label);
const initialBudget = await budget.summary();
const reservations = requests.map(({ configuration, body }) => ({ ...configuration, reservationUsd: reservationUsd(body) }));
const commonPromptHash = createHash("sha256").update(JSON.stringify([instructions, input])).digest("hex");
const preview = { label, caseId: problemPath, commonPromptHash, outputCap: 4096, initialBudget, reservations,
  totalWorstCaseReservationUsd: reservations.reduce((sum, item) => sum + item.reservationUsd, 0),
  scope: "Three serial compact text requests, one per configuration. Same prompt/JSON mode/output cap/priority. No full library, production selection, explanation call, image input, or repeated latency statistics.",
};
if (!process.argv.includes("--live")) {
  console.log(JSON.stringify(preview, null, 2));
} else {
  if (existsSync(output)) throw new Error("This comparison already has a journal. Do not repeat the requested single attempts.");
  if (initialBudget.accountedUsd + preview.totalWorstCaseReservationUsd > initialBudget.limitUsd) {
    throw new Error("All three worst-case reservations must fit the existing cap before any inference is sent.");
  }
  const env = readFileSync(".env.local", "utf8");
  const apiKey = process.env.OPENAI_API_KEY || /^OPENAI_API_KEY=(.+)$/m.exec(env)?.[1]?.trim().replace(/^["']|["']$/g, "");
  if (!apiKey) throw new Error("OPENAI_API_KEY unavailable.");
  const client = new OpenAI({ apiKey, maxRetries: 0, timeout: 55_000 });
  // Account access checks are read-only; no billed inference or extra model test.
  for (const model of new Set(configurations.map(item => item.model))) await client.models.retrieve(model);
  const records: unknown[] = [];
  writeFileSync(output, JSON.stringify({ ...preview, state: "running", instructions, input, records }, null, 2), { flag: "wx" });
  for (const { configuration, body } of requests) {
    const started = performance.now();
    try {
      const response = await budget.call(body, () => client.responses.create(body));
      const usage = usageFrom(response.usage);
      let parsed: unknown = null;
      try { parsed = JSON.parse(response.output_text); } catch { /* incomplete or invalid output remains a failure */ }
      const record = { ...configuration, actualModel: response.model, appliedTier: response.service_tier,
        status: response.status, incomplete: response.incomplete_details, ms: performance.now() - started,
        usage, visibleOutputTokens: usage.outputTokens - usage.reasoningTokens,
        costUsd: costUsd(usage, rateFor(response.model, response.service_tier).rate),
        commonPromptHash, parsed, raw: response.output_text };
      records.push(record);
      console.log(JSON.stringify({ ...configuration, status: record.status, ms: Math.round(record.ms), usage, costUsd: record.costUsd }));
    } catch (error) {
      records.push({ ...configuration, ms: performance.now() - started, error: error instanceof Error ? error.message : String(error) });
      // No retry or replacement call. Preserve unknown reservations and test the other configurations once.
      console.log(JSON.stringify({ ...configuration, failed: true }));
    } finally {
      writeFileSync(output, JSON.stringify({ ...preview, state: records.length === requests.length ? "finished" : "running", instructions, input, expectedAnswer: problem.correctAnswer, records, budget: await budget.summary() }, null, 2));
    }
  }
}
