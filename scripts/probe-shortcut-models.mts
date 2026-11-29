/** Small representation diagnostic, NOT the production solver benchmark.
 * The full production prompt does not fit the remaining conservative spend reservation.
 * Uses the existing retrieval and shared persistent budget. No model defaults are changed.
 * First run without --live to review exact requests and reservations.
 */
import OpenAI from "openai";
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { createBenchmarkBudget, reservationUsd } from "../evals/benchmark/api-budget";
import { buildRetrievalIndex, retrieveStrategies } from "../src/lib/strategy-retrieval";
import { costUsd, rateFor, usageFrom } from "../src/lib/model-pricing";

const label = "reliability-shortcut-probe-v2-20261026";
const output = `evals/results/${label}.json`;
const live = process.argv.includes("--live");
const index = buildRetrievalIndex(readFileSync("src/content/desmos-tricks.md", "utf8"));
const paths = [
  "evals/private/bedrock-homepage-77m-explicit.json",
  ...["089", "090", "079"].map(id => `evals/problems/${readdirSync("evals/problems").find(name => name.startsWith(id))}`),
  "evals/private/college-board-sample-12.json", "evals/private/college-board-sample-16.json",
];
const cases = paths.map(path => ({ path, ...JSON.parse(readFileSync(path, "utf8")) }));
const instructions = `Find one complete, practical Desmos calculator method for this SAT question. Minimize hand algebra, but never replace a proof with a fitted example. Use original givens and valid Desmos LaTeX. Unknown parameters must be non-coordinate letters (not x/y). Do not invent geometry conditions, points, numeric constants, or readouts. Return JSON only: {"answer":string,"technique":string,"rows":string[],"givenFacts":string[],"justification":string,"readoutRow":number|null,"readoutValue":number|null,"limitation":string|null}. For geometry justify correspondence from actual givens before fitting. For an identity ensure enough independent inputs; for a parameter ensure uniqueness or target invariance. Explain any non-given numeric constant used. If a complete shortcut cannot be found, state the limitation honestly. Do not include hidden chain of thought; justification is a concise student-facing mathematical explanation.`;
const budget = createBenchmarkBudget("evals/results/solver-discovery-20261025-budget.json", 5, label);
const models = ["gpt-5-mini", "gpt-6.1-sol"];
const requests = cases.flatMap((item, caseIndex) => {
  const retrieval = retrieveStrategies(index, item.problem);
  // Same compact search aid for both models, with no reference answer/rows or prior winning method.
  const guidance = retrieval.focusHint.split("\n").filter(line => line.startsWith("Search hypothesis:")).join("\n");
  const input = `Return the requested JSON object.\nQuestion: ${item.problem}\nChoices: ${JSON.stringify(item.choices)}\nSearch suggestions (not facts): ${retrieval.structures.join(", ")}.\n${guidance}\nRelated curated techniques: ${retrieval.techniques.join(", ")}.`;
  return Array.from({ length: caseIndex === 0 ? 3 : 1 }, (_, run) => (run % 2 ? [...models].reverse() : models).map(model => ({
    caseId: item.path, expected: item.correctAnswer, run, model,
    body: { model, instructions, input, reasoning: { effort: "low" as const }, text: { format: { type: "json_object" as const }, verbosity: "low" as const }, max_output_tokens: 1800, service_tier: "priority" as const, store: false },
  }))).flat();
});
if (!live) {
  console.log(JSON.stringify({ budget: await budget.summary(), requests: requests.map(({ caseId, model, run, body }) => ({ caseId, model, run, reservationUsd: reservationUsd(body), promptHash: createHash("sha256").update(JSON.stringify([body.instructions, body.input])).digest("hex") })) }, null, 2));
} else {
  if (existsSync(output)) throw new Error("Diagnostic output already exists; do not silently repeat paid work.");
  const env = readFileSync(".env.local", "utf8");
  const apiKey = process.env.OPENAI_API_KEY || /^OPENAI_API_KEY=(.+)$/m.exec(env)?.[1]?.trim().replace(/^["']|["']$/g, "");
  const client = new OpenAI({ apiKey, maxRetries: 0, timeout: 55_000 });
  // Read-only availability check before reserving/spending.
  for (const model of models) await client.models.retrieve(model);
  const records: unknown[] = [];
  for (const { caseId, expected, run, model, body } of requests) {
    const started = performance.now();
    try {
      const response = await budget.call(body, () => client.responses.create(body));
      const usage = usageFrom(response.usage);
      let parsed: unknown;
      try { parsed = JSON.parse(response.output_text); } catch { parsed = null; }
      records.push({ caseId, expected, run, model, ms: performance.now() - started, status: response.status, incomplete: response.incomplete_details,
        usage, costUsd: costUsd(usage, rateFor(response.model, response.service_tier).rate), appliedTier: response.service_tier,
        promptHash: createHash("sha256").update(JSON.stringify([body.instructions, body.input])).digest("hex"), parsed, raw: response.output_text });
      console.log(JSON.stringify({ caseId, run, model, status: response.status, ms: Math.round(performance.now() - started), usage, budget: await budget.summary() }));
    } catch (error) {
      records.push({ caseId, run, model, error: error instanceof Error ? error.message : String(error) });
      console.log(JSON.stringify({ caseId, model, stopped: true, budget: await budget.summary() }));
      break; // No hidden retries; preserve unknown reservations.
    } finally {
      writeFileSync(output, JSON.stringify({ label, scope: "Text-only compact representation diagnostic, no production selection/explanation. Fixed 1800 output cap. Not end-to-end or image latency.", records, budget: await budget.summary() }, null, 2));
    }
  }
}
