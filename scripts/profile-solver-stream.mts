/**
 * Profile one benchmark problem with the production solveProblem pipeline while
 * timing the Responses stream. This makes a real, billable API call.
 *
 *   npx tsx scripts/profile-solver-stream.mts <exact-case-id> --effort=low
 *       --budget-usd=5 --budget-ledger=<shared-benchmark-ledger> --output=<profile.json>
 *
 * The time before the first output_text delta includes request transit, queueing,
 * prompt processing, and hidden reasoning. It is NOT a pure reasoning timer.
 * Inputs and model text are never printed. Streaming changes the transport, so
 * compare this profile with nonstreaming benchmarks as a diagnostic, not an A/B.
 */
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import nextEnv from "@next/env";
import OpenAI from "openai";

import { loadCases } from "../evals/benchmark/load-cases";
import { createBenchmarkBudget } from "../evals/benchmark/api-budget";
import { costUsd, rateFor, usageFrom } from "../src/lib/model-pricing";
import { createMemorySolveCache } from "../src/lib/solve-cache";
import { configuredReasoningEffort, createTrace, loadSolveContext, solveProblem } from "../src/lib/solve-pipeline";

type CallProfile = {
  call: "candidates" | "explanation";
  attempt: number;
  status: string;
  /** Queueing, prompt processing, network transit, and hidden reasoning together. */
  beforeFirstTextMs: number | null;
  /** First output_text delta through the terminal response event. */
  firstTextToCompleteMs: number | null;
  totalMs: number;
  usage: { input: number; cached: number; output: number; reasoning: number; visibleOutput: number } | null;
  /** Preserve complete returned usage, including cache-write fields. */
  rawUsage: OpenAI.Responses.ResponseUsage | null;
  costUsd: number | null;
  serviceTier: string | null;
  errorName?: string;
};

function parseArgs() {
  const args = process.argv.slice(2);
  const caseId = args.find((arg) => !arg.startsWith("--"));
  const flag = (name: string) => args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
  if (!caseId || args.filter((arg) => !arg.startsWith("--")).length !== 1) {
    throw new Error("Pass exactly one benchmark case ID and optionally --effort=low|medium|high and --tier=priority|default.");
  }
  const effort = flag("effort");
  const tier = flag("tier");
  const budgetUsd = Number(flag("budget-usd") ?? "0");
  const budgetLedger = flag("budget-ledger");
  const output = flag("output");
  if (effort && !["minimal", "low", "medium", "high"].includes(effort)) throw new Error("Invalid --effort value.");
  if (tier && !["priority", "default"].includes(tier)) throw new Error("Invalid --tier value.");
  if (!Number.isFinite(budgetUsd) || budgetUsd <= 0 || !budgetLedger) {
    throw new Error("Pass --budget-usd=<cap> and --budget-ledger=<shared-file> so streamed diagnostics share the benchmark spending limit.");
  }
  return { caseId, effort, tier, budgetUsd, budgetLedger, output };
}

async function main() {
  const args = parseArgs();
  // Standalone scripts do not get Next's env loading automatically.
  nextEnv.loadEnvConfig(process.cwd());
  // Keep the existing diagnostic logger from writing raw rejected responses.
  // This also matches the production candidate timeout floor.
  Object.assign(process.env, { NODE_ENV: "production" });
  process.env.SOLVEPLOT_DIAGNOSTICS = "0";
  if (args.effort) process.env.OPENAI_REASONING_EFFORT = args.effort;
  if (args.tier) process.env.OPENAI_SERVICE_TIER = args.tier;
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new Error("OPENAI_API_KEY is unavailable.");

  const cases = await loadCases({ only: [args.caseId] });
  const item = cases.find((candidate) => candidate.id === args.caseId);
  if (!item) throw new Error("No benchmark case has that exact ID.");

  const client = new OpenAI({ apiKey, timeout: 170_000, maxRetries: 0 });
  const budget = createBenchmarkBudget(args.budgetLedger, args.budgetUsd, `stream-profile:${item.id}`);
  const profiles: CallProfile[] = [];
  const attempts = { candidates: 0, explanation: 0 };
  // The pipeline still builds, validates, repairs, scores, caches, and explains
  // exactly as the app does. Only this client's transport becomes streamed.
  const instrumentedClient = {
    responses: {
      async create(body: OpenAI.Responses.ResponseCreateParamsNonStreaming, options?: OpenAI.RequestOptions) {
        // Reserve against the production non-streaming request before the
        // transport opens its stream. Resolve only at the terminal event so
        // actual returned usage settles the same shared ledger; interrupted
        // streams retain their reservation. No unguarded API path exists here.
        return budget.call(body, async () => {
          const textFormat = body.text?.format;
          const format = textFormat && "name" in textFormat ? textFormat.name : null;
          const call = format === "solveplot_explanation" ? "explanation" : "candidates";
          const attempt = ++attempts[call];
          const started = performance.now();
          let firstTextAt: number | null = null;
          let completedAt: number | null = null;
          let response: OpenAI.Responses.Response | null = null;
          let errorName: string | undefined;
          try {
            const stream = await client.responses.create({ ...body, stream: true }, options);
            for await (const event of stream) {
              if (event.type === "response.output_text.delta" && event.delta && firstTextAt === null) {
                firstTextAt = performance.now();
              }
              if (event.type === "response.completed" || event.type === "response.incomplete" || event.type === "response.failed") {
                response = event.response;
                completedAt = performance.now();
              }
            }
            if (!response) throw new Error("Response stream ended without a terminal response.");
            return response;
          } catch (error) {
            errorName = error instanceof Error ? error.name : "UnknownError";
            throw error;
          } finally {
            const finished = completedAt ?? performance.now();
            const usage = response?.usage ? usageFrom(response.usage) : null;
            const serviceTier = response?.service_tier ?? body.service_tier ?? null;
            const rate = response ? rateFor(response.model, serviceTier).rate : null;
            profiles.push({
              call,
              attempt,
              status: response?.status ?? (errorName ? "error" : "unknown"),
              beforeFirstTextMs: firstTextAt === null ? null : Math.round(firstTextAt - started),
              firstTextToCompleteMs: firstTextAt === null ? null : Math.round(finished - firstTextAt),
              totalMs: Math.round(finished - started),
              usage: usage ? {
                input: usage.inputTokens,
                cached: usage.cachedTokens,
                output: usage.outputTokens,
                reasoning: usage.reasoningTokens,
                visibleOutput: usage.outputTokens - usage.reasoningTokens,
              } : null,
              rawUsage: response?.usage ?? null,
              costUsd: usage && rate ? costUsd(usage, rate) : null,
              serviceTier,
              ...(errorName ? { errorName } : {}),
            });
          }
        });
      },
    },
  } as unknown as OpenAI;

  const context = await loadSolveContext();
  const trace = createTrace();
  const started = performance.now();
  let outcome: Record<string, unknown>;
  try {
    const result = await solveProblem({
      client: instrumentedClient,
      cache: createMemorySolveCache(),
      context,
      tier: { priorityUnavailable: false },
      diagnosticId: randomUUID(),
      trace,
    }, { kind: "text", problem: item.problem, choices: item.choices });
    outcome = result.kind === "solved"
      ? { kind: "solved", techniqueId: result.method.techniqueId, methodsMs: Math.round(result.timings.methodsMs), completeMs: Math.round(result.timings.completeMs), calls: result.calls, rescue: result.rescue }
      : { kind: "clarification", methodsMs: Math.round(result.timings.methodsMs), calls: result.calls };
  } catch (error) {
    outcome = { kind: "error", errorName: error instanceof Error ? error.name : "UnknownError" };
  }

  const profile = {
    caseId: item.id,
    model: context.model,
    effort: configuredReasoningEffort(),
    explanationEffort: process.env.OPENAI_EXPLANATION_REASONING_EFFORT?.trim() || "low",
    strategyRetrieval: context.discovery?.mode ?? "off",
    promptConfigVersion: context.version,
    requestedTier: process.env.OPENAI_SERVICE_TIER?.trim() || "priority",
    note: "Before-first-text time includes network, queue, prompt processing, and hidden reasoning; first-text-to-complete includes remaining output, network, and finalization.",
    calls: profiles,
    totalRecordedCostUsd: Math.round(profiles.reduce((sum, call) => sum + (call.costUsd ?? 0), 0) * 1_000_000) / 1_000_000,
    pipelineStages: trace.stages.map(({ stage, ms }) => ({ stage, ms })),
    elapsedMs: Math.round(performance.now() - started),
    outcome,
    budget: await budget.summary(),
  };
  if (args.output) {
    await mkdir(path.dirname(path.resolve(args.output)), { recursive: true });
    await writeFile(args.output, `${JSON.stringify(profile, null, 2)}\n`);
  }
  console.log(JSON.stringify(profile, null, 2));
  if (outcome.kind === "error") process.exitCode = 1;
}

main().catch((error) => {
  // API errors may contain request details, so print only the exception class.
  console.error(error instanceof Error ? error.name : "UnknownError");
  process.exitCode = 1;
});
