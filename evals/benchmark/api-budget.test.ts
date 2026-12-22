import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import type OpenAI from "openai";

import { BenchmarkBudgetError, createBenchmarkBudget, reservationUsd } from "./api-budget";
import { rateFor } from "../../src/lib/model-pricing";

const request: OpenAI.Responses.ResponseCreateParamsNonStreaming = {
  model: "gpt-5-mini", max_output_tokens: 8_000, service_tier: "priority", input: "Check a short equation.",
};
const response = {
  model: "gpt-5-mini", service_tier: "priority",
  usage: { input_tokens: 100, input_tokens_details: { cached_tokens: 0 }, output_tokens: 100, output_tokens_details: { reasoning_tokens: 20 }, total_tokens: 200 },
} as OpenAI.Responses.Response;

test("reservation includes uncached text bytes, framing and all output; unknown pricing/modalities are refused", () => {
  assert.ok(reservationUsd(request) > 0.0288);
  assert.throws(() => reservationUsd({ ...request, model: "unpriced-model" }), BenchmarkBudgetError);
  assert.throws(() => reservationUsd({ ...request, model: undefined }), /explicit model/);
  assert.throws(() => reservationUsd({ ...request, max_output_tokens: null }), BenchmarkBudgetError);
  assert.throws(() => reservationUsd({ ...request, input: [{ role: "user", content: [{ type: "input_image", image_url: "https://example.test/image", detail: "auto" }] }] }), BenchmarkBudgetError);
});

test("separate budget instances atomically share reservations and settle only usage returned by the API", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "solveplot-budget-"));
  try {
    const file = path.join(dir, "ledger.json");
    const limit = reservationUsd(request) * 1.5;
    const first = createBenchmarkBudget(file, limit, "baseline");
    const second = createBenchmarkBudget(file, limit, "optimized");
    let release!: () => void;
    let started!: () => void;
    const ready = new Promise<void>((resolve) => { started = resolve; });
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const pending = first.call(request, async () => { started(); await gate; return response; });
    await ready;
    let sent = false;
    await assert.rejects(second.call(request, async () => { sent = true; return response; }), /budget exhausted/);
    assert.equal(sent, false);
    release();
    await pending;
    await second.call(request, async () => response);
    const state = await first.summary();
    assert.equal(state.calls, 2);
    assert.equal(state.unresolvedReservations, 0);
    assert.ok(state.accountedUsd < 0.001);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("timeout reservations persist across runs and cannot silently increase the limit", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "solveplot-budget-"));
  try {
    const file = path.join(dir, "ledger.json");
    const limit = reservationUsd(request) * 1.5;
    const budget = createBenchmarkBudget(file, limit, "baseline");
    await assert.rejects(budget.call(request, async () => { throw new Error("timeout"); }), /timeout/);
    const restarted = createBenchmarkBudget(file, limit, "optimized");
    assert.equal((await restarted.summary()).unresolvedReservations, 1);
    await assert.rejects(restarted.call(request, async () => response), /budget exhausted/);
    await assert.rejects(createBenchmarkBudget(file, limit + 1, "raised").summary(), /mismatch/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("counted requests still reserve worst-tier cache writes and the full output cap, retaining unknown usage", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "solveplot-count-budget-"));
  try {
    const file = path.join(dir, "ledger.json");
    const budget = createBenchmarkBudget(file, 1, "counted");
    const body = { ...request, instructions: "A".repeat(50_000) };
    const inputCount = 12_000;
    const ordinary = rateFor(body.model!, "default").rate;
    const fast = rateFor(body.model!, "priority").rate;
    const expected = Math.ceil(((Math.ceil(inputCount * 1.1) + 4096) * Math.max(ordinary.input, fast.input) * 2.5 + body.max_output_tokens! * Math.max(ordinary.output, fast.output))) / 1_000_000;
    await assert.rejects(budget.call(body, async () => ({ ...response, usage: undefined }), async counted => {
      assert.deepEqual(counted, body);
      return inputCount;
    }), /no usage/);
    const ledger = JSON.parse(await readFile(file, "utf8"));
    assert.equal(ledger.entries[0].reservedUsd, expected);
    assert.equal(ledger.entries[0].chargedUsd, expected);
    assert.equal(ledger.entries[0].countedInputTokens, inputCount);
    assert.equal(ledger.entries[0].status, "unknown");
    assert.equal((await budget.summary()).unresolvedReservations, 1);
    assert.ok(expected < reservationUsd(body), "counting replaces the byte bound, not the output or cache-write reservation");
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("invalid counts, changed requests, and exhausted budgets never start inference", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "solveplot-count-refusal-"));
  try {
    let sent = 0;
    const send = async () => { sent++; return response; };
    const budget = createBenchmarkBudget(path.join(dir, "ledger.json"), 1, "invalid");
    for (const count of [0, -1, 1.5, NaN, Infinity]) {
      await assert.rejects(budget.call(request, send, async () => count), /Invalid token count/);
    }
    await assert.rejects(budget.call({ ...request }, send, async body => {
      body.instructions = "Changed after the count";
      return 100;
    }), /request changed/);
    await assert.rejects(budget.call({ ...request, model: "unknown" }, send, async () => 100), /verified pricing/);
    await assert.rejects(createBenchmarkBudget(path.join(dir, "small.json"), 0.001, "too-small").call(request, send, async () => 100), /budget exhausted/);
    assert.equal(sent, 0);
    assert.equal((await budget.summary()).calls, 0);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("image inference requires an exact provider count and respects the shared cap", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "solveplot-image-budget-"));
  try {
    const image: typeof request = { ...request, input: [{ role: "user", content: [{ type: "input_image", image_url: "data:image/png;base64,fixture", detail: "high" }] }] };
    const budget = createBenchmarkBudget(path.join(dir, "ledger.json"), 1, "image");
    let sent = 0;
    const send = async () => { sent++; return response; };
    await assert.rejects(budget.call(image, send), /separate cost bound/);
    await assert.rejects(budget.call(image, send, async () => 0), /Invalid token count/);
    await assert.rejects(budget.call(image, send, async () => 1_000_000), /budget exhausted/);
    assert.equal(sent, 0);
    await budget.call(image, send, async counted => { assert.deepEqual(counted, image); return 2_000; });
    assert.equal(sent, 1);
    assert.equal((await budget.summary()).unresolvedReservations, 0);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
