/** Frozen, one-shot compact comparison. No retrieval hints or production repairs.
 * Default is a free preview; --availability makes only read-only model lookups.
 * --live never resumes/repeats an existing journal, including failed calls.
 */
import OpenAI from "openai";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createBenchmarkBudget, reservationUsd, BenchmarkBudgetError } from "../evals/benchmark/api-budget";
import { costUsd, rateFor, usageFrom } from "../src/lib/model-pricing";

const ledger = "/Users/srichalla/Documents/Desmo/evals/results/solver-discovery-20261025-budget.json";
if (!existsSync(ledger)) throw new Error("Original shared ledger is missing; do not create a replacement.");
const label = "weaponized-regression-20261105";
const output = `evals/results/${label}.json`;
const availabilityFile = "evals/reports/evidence/weaponized-regression-20261105-availability.json";
const instructions = 'Find one complete, practical Desmos calculator method for this SAT question. Minimize student algebra, substitutions, repeated calculations, and manual interactions. Use valid Desmos LaTeX and the original givens. A sample or graph alone does not prove a claim for every allowed parameter; supply a short mathematical justification for that scope. Prefer the easiest reproducible workflow, regardless of technique. Return JSON only: {"answer":string,"technique":string,"rows":string[],"studentSteps":string[],"justification":string,"readoutRow":number|null,"readoutValue":number|number[]|null,"limitation":string|null}. Rows contain only calculator entries. readoutRow is 1-based. Do not claim live testing. If no complete calculator method is found, state the limitation. Give a concise justification, not private chain of thought.';
const input = "Return the requested JSON object.\nProblem: The function f is defined by f(x)=(ax^2+bx+c)/(2x+d), where a, b, c, and d are constants. The graph of y=f(x) in the xy-plane has a vertical asymptote at x=5 and an x-intercept at (2,0). The parabola y=ax^2+bx+c opens downward, and f(0)>=0. What is the greatest possible value of b/a?";
// User-approved priority, fixed before results. No adaptive prompts or token caps.
const configurations = [
  { model: "gpt-6.1-terra", effort: "low" as const },
  { model: "gpt-6.1-terra", effort: "medium" as const },
  { model: "gpt-6-luna", effort: "low" as const },
  { model: "gpt-6-luna", effort: "medium" as const },
  { model: "gpt-6.1-sol", effort: "low" as const },
];
const bodyFor = (config: typeof configurations[number]) => ({
  model: config.model, reasoning: { effort: config.effort }, instructions, input,
  text: { format: { type: "json_object" as const }, verbosity: "low" as const },
  max_output_tokens: 4096, service_tier: "priority" as const, store: false,
});
const budget = createBenchmarkBudget(ledger, 5, label);
const initialBudget = await budget.summary();
const promptHash = createHash("sha256").update(JSON.stringify([instructions, input])).digest("hex");
const preview = {
  label, promptHash, instructions, input, outputCap: 4096, initialBudget,
  configurations: configurations.map(config => ({ ...config,
    reservationUsd: rateFor(config.model, "priority").known ? reservationUsd(bodyFor(config)) : null })),
};
if (!process.argv.includes("--live") && !process.argv.includes("--availability")) {
  console.log(JSON.stringify(preview, null, 2));
} else {
  const env = readFileSync(".env.local", "utf8");
  const apiKey = process.env.OPENAI_API_KEY || /^OPENAI_API_KEY=(.+)$/m.exec(env)?.[1]?.trim().replace(/^["']|["']$/g, "");
  if (!apiKey) throw new Error("OPENAI_API_KEY unavailable.");
  const client = new OpenAI({ apiKey, maxRetries: 0, timeout: 120_000 });
  mkdirSync("evals/reports/evidence", { recursive: true });
  if (process.argv.includes("--availability")) {
    const models = [];
    for (const model of new Set(configurations.map(config => config.model))) {
      try {
        const response = await client.models.retrieve(model);
        models.push({ model, available: true, id: response.id, ownedBy: response.owned_by });
      } catch (error) {
        models.push({ model, available: false, status: error instanceof OpenAI.APIError ? error.status : null });
      }
    }
    const result = { checkedAt: new Date().toISOString(), models };
    writeFileSync(availabilityFile, JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result, null, 2));
  } else {
    if (existsSync(output)) throw new Error("Journal exists. Do not repeat or rename this experiment.");
    const availability = JSON.parse(readFileSync(availabilityFile, "utf8")) as { checkedAt: string; models: { model: string; available: boolean }[] };
    if (Date.now() - Date.parse(availability.checkedAt) > 24 * 3600_000) throw new Error("Refresh free availability checks first.");
    const records: unknown[] = [];
    mkdirSync("evals/results", { recursive: true });
    const save = async (state: string) => writeFileSync(output, JSON.stringify({ ...preview, state, availability, records, budget: await budget.summary() }, null, 2));
    writeFileSync(output, JSON.stringify({ ...preview, state: "starting", records }, null, 2), { flag: "wx" });
    for (const config of configurations) {
      const body = bodyFor(config);
      const available = availability.models.find(model => model.model === config.model)?.available;
      const balance = await budget.summary();
      const reserve = rateFor(config.model, "priority").known ? reservationUsd(body) : null;
      if (!available || reserve === null || balance.accountedUsd + reserve > 5) {
        records.push({ ...config, skipped: !available ? "Model unavailable" : reserve === null ? "No verified exact-model pricing" : "Full reservation exceeds remaining original budget", reservationUsd: reserve, budgetBefore: balance });
        await save("running");
        continue;
      }
      const started = performance.now();
      try {
        const response = await budget.call(body, () => client.responses.create(body));
        const usage = usageFrom(response.usage);
        let parsed: unknown = null;
        try { parsed = JSON.parse(response.output_text); } catch { /* Retain incomplete output. */ }
        const record = { ...config, actualModel: response.model, appliedTier: response.service_tier,
          status: response.status, incomplete: response.incomplete_details, ms: performance.now() - started,
          usage, rawUsage: response.usage, visibleOutputTokens: usage.outputTokens - usage.reasoningTokens,
          costUsd: costUsd(usage, rateFor(response.model, response.service_tier).rate), promptHash, parsed, raw: response.output_text };
        records.push(record);
        console.log(JSON.stringify({ ...config, status: record.status, ms: record.ms, usage, costUsd: record.costUsd }));
      } catch (error) {
        records.push({ ...config, ms: performance.now() - started,
          error: error instanceof BenchmarkBudgetError ? error.message : "Request failed; reservation retained",
          status: error instanceof OpenAI.APIError ? error.status : null });
      }
      await save("running");
    }
    await save("finished");
    console.log(JSON.stringify(await budget.summary()));
  }
}
