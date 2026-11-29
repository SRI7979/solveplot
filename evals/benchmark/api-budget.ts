import type OpenAI from "openai";
import { randomUUID } from "node:crypto";
import { mkdir, open, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import { costUsd, rateFor, usageFrom } from "../../src/lib/model-pricing";

type Request = OpenAI.Responses.ResponseCreateParamsNonStreaming;
type Entry = { id: string; label: string; model: string; reservedUsd: number; chargedUsd: number; status: "pending" | "reported" | "unknown"; createdAt: string; countedInputTokens?: number };
type Ledger = { version: 1; limitUsd: number; entries: Entry[] };
export class BenchmarkBudgetError extends Error { override readonly name = "BenchmarkBudgetError"; }
const roundUp = (usd: number) => Math.ceil(usd * 1_000_000) / 1_000_000;
function requestModel(body: Request): string {
  if (typeof body.model !== "string" || !body.model.trim()) throw new BenchmarkBudgetError("An explicit model is required for budgeted calls.");
  return body.model;
}

/**
 * Text-only calls: byte count is deliberately much larger than token count.
 * Reserve the whole serialized request, 4096 framing tokens, the full output
 * cap, and the most expensive known service tier. No cache discount assumed;
 * 2.5x input covers even a 12-hour cache write. Reject modalities/tools whose
 * billing cannot be bounded by text bytes. This is a local experiment guard,
 * not a replacement for the provider's billing records.
 */
function requestReservation(body: Request, countedImages: boolean): number {
  const model = requestModel(body);
  if (!Number.isSafeInteger(body.max_output_tokens) || !body.max_output_tokens || body.max_output_tokens < 1) {
    throw new BenchmarkBudgetError("A positive max_output_tokens is required for budgeted calls.");
  }
  if (body.tools?.length || body.previous_response_id || body.conversation || body.background || body.stream) {
    throw new BenchmarkBudgetError("Budgeted benchmarks support standalone, non-streaming text calls only.");
  }
  const json = JSON.stringify(body);
  if (/"type"\s*:\s*"input_(?:file|audio)"/.test(json) ||
      (!countedImages && /"type"\s*:\s*"input_image"/.test(json))) {
    throw new BenchmarkBudgetError("Image, file, and audio calls require a separate cost bound.");
  }
  const standard = rateFor(model, "default");
  const priority = rateFor(model, "priority");
  if (!standard.known || !priority.known) throw new BenchmarkBudgetError(`No verified pricing for ${model}.`);
  const input = Math.max(standard.rate.input, priority.rate.input) * 2.5;
  const output = Math.max(standard.rate.output, priority.rate.output);
  return roundUp(((Buffer.byteLength(json, "utf8") + 4096) * input + body.max_output_tokens * output) / 1_000_000);
}

export const reservationUsd = (body: Request) => requestReservation(body, false);

export function createBenchmarkBudget(file: string, limitUsd: number, label: string) {
  if (!Number.isFinite(limitUsd) || limitUsd <= 0) throw new BenchmarkBudgetError("Budget must be positive.");
  const ledgerPath = path.resolve(file);
  const lockPath = `${ledgerPath}.lock`;

  async function update<T>(fn: (ledger: Ledger) => T): Promise<T> {
    await mkdir(path.dirname(ledgerPath), { recursive: true });
    let lock;
    for (let attempt = 0; attempt < 250; attempt += 1) {
      try { lock = await open(lockPath, "wx"); break; }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
    }
    if (!lock) throw new BenchmarkBudgetError(`Budget ledger locked: ${lockPath}. Inspect any interrupted run before removing its lock.`);
    try {
      const contents = await readFile(ledgerPath, "utf8").catch((error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return null;
        throw error;
      });
      const ledger: Ledger = contents ? JSON.parse(contents) : { version: 1, limitUsd, entries: [] };
      if (ledger.version !== 1 || ledger.limitUsd !== limitUsd || !Array.isArray(ledger.entries)) {
        throw new BenchmarkBudgetError("Budget ledger version/limit mismatch; do not reset a shared experiment ledger.");
      }
      const result = fn(ledger);
      const temp = `${ledgerPath}.${randomUUID()}.tmp`;
      await writeFile(temp, JSON.stringify(ledger, null, 2));
      await rename(temp, ledgerPath);
      return result;
    } finally {
      await lock.close();
      await unlink(lockPath);
    }
  }

  const summary = () => update((ledger) => ({
    limitUsd: ledger.limitUsd,
    accountedUsd: roundUp(ledger.entries.reduce((sum, entry) => sum + entry.chargedUsd, 0)),
    reportedUsd: roundUp(ledger.entries.filter((entry) => entry.status === "reported").reduce((sum, entry) => sum + entry.chargedUsd, 0)),
    unresolvedReservations: ledger.entries.filter((entry) => entry.status !== "reported").length,
    calls: ledger.entries.length,
    ledgerPath,
  }));

  return {
    summary,
    async call(body: Request, send: () => Promise<OpenAI.Responses.Response>, countInput?: (body: Request) => Promise<number>) {
      const model = requestModel(body);
      // Image input is allowed only with the provider's exact input counter.
      // The byte estimate is never used as an image cost bound.
      let reservedUsd = requestReservation(body, Boolean(countInput));
      const serialized = JSON.stringify(body);
      let countedInputTokens: number | undefined;
      if (countInput) {
        // Opt-in benchmark-only path: the caller must use OpenAI's input-token
        // count endpoint on this exact request, including its output schema.
        // Retain framing slack, 10% count slack, worst tier, 2.5x cache-write
        // input premium and the COMPLETE output cap. Never assume a cache hit.
        countedInputTokens = await countInput(body);
        if (!Number.isSafeInteger(countedInputTokens) || countedInputTokens < 1 || JSON.stringify(body) !== serialized) {
          throw new BenchmarkBudgetError("Invalid token count or request changed during counting.");
        }
        const standard = rateFor(model, "default").rate;
        const fast = rateFor(model, "priority").rate;
        reservedUsd = roundUp(((Math.ceil(countedInputTokens * 1.1) + 4096) * Math.max(standard.input, fast.input) * 2.5 + body.max_output_tokens! * Math.max(standard.output, fast.output)) / 1_000_000);
      }
      const id = randomUUID();
      await update((ledger) => {
        const used = ledger.entries.reduce((sum, entry) => sum + entry.chargedUsd, 0);
        if (used + reservedUsd > ledger.limitUsd + 1e-9) {
          throw new BenchmarkBudgetError(`Benchmark budget exhausted: $${used.toFixed(4)} accounted + $${reservedUsd.toFixed(4)} reservation exceeds $${ledger.limitUsd.toFixed(2)}.`);
        }
        ledger.entries.push({ id, label, model, reservedUsd, chargedUsd: reservedUsd, status: "pending", createdAt: new Date().toISOString(), ...(countedInputTokens ? { countedInputTokens } : {}) });
      });
      try {
        if (JSON.stringify(body) !== serialized) throw new BenchmarkBudgetError("Request changed after reservation; refusing inference.");
        const response = await send();
        const usage = usageFrom(response.usage);
        if (!response.usage || usage.totalTokens === 0) throw new BenchmarkBudgetError("API returned no usage; retaining the full reservation.");
        const { rate, known } = rateFor(response.model || model, response.service_tier ?? body.service_tier);
        if (!known) throw new BenchmarkBudgetError("API returned an unpriced model; retaining the full reservation.");
        const chargedUsd = costUsd(usage, rate);
        await update((ledger) => {
          const entry = ledger.entries.find((item) => item.id === id)!;
          entry.chargedUsd = chargedUsd;
          entry.status = "reported";
        });
        return response;
      } catch (error) {
        await update((ledger) => {
          const entry = ledger.entries.find((item) => item.id === id)!;
          if (entry.status === "pending") entry.status = "unknown";
        });
        throw error;
      }
    },
  };
}
