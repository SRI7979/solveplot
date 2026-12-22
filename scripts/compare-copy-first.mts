/** Fresh discovery only, with one new cumulative $4 ledger. No automatic retry or deployment. */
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
const root = ".solveplot-debug/copy-first-20261113";
mkdirSync(root, { recursive: true });
const snapshot = `${root}/${suffix}-requests.json`;
const run = process.argv.find(a => a.startsWith("--run="))?.slice(6) ?? "";
if (run && !/^[a-z0-9-]+$/.test(run)) throw new Error("Invalid run label");
const journal = `${root}/${suffix}${run ? `-${run}` : ""}-journal.json`;
const ledger = `${root}/budget.json`;
const budget = createBenchmarkBudget(ledger, 4, `copy-first-20261113-${suffix}`);
type Body = OpenAI.Responses.ResponseCreateParamsNonStreaming;
type Frozen = { id: string; source: string; body: Body; hash: string };
if (process.argv.includes("--freeze")) {
  if (existsSync(snapshot)) throw new Error("Frozen requests already exist; do not overwrite.");
  process.env.OPENAI_MODEL = "gpt-6.1-terra";
  process.env.OPENAI_REASONING_EFFORT = "low";
  process.env.SOLVEPLOT_STRATEGY_RETRIEVAL = phase === "before" ? "hint" : "focused";
  process.env.OPENAI_SERVICE_TIER = "priority";
  const pipeline = { loadSolveContext, solveProblem };
  const context = await pipeline.loadSolveContext();
  const requests: Frozen[] = [];
  const items = bedrockCohort ? JSON.parse(readFileSync(`${root}/bedrock-cases.json`, "utf8")) as { id: string; source: string; problem: string }[] : imageCohort ? [{ id: "user-image", source: "User-supplied regression rendered as an image; not held out", problem: "" }] : generalization ? [
    { id: "cb6-m2-q17", source: "College Board public practice test 6, Math module 2 Q17 (PDF p49); official answer D. https://satsuite.collegeboard.org/media/pdf/sat-practice-test-6-digital.pdf", problem: "x^2=-841. How many distinct real solutions does the given equation have? A) Exactly one B) Exactly two C) Infinitely many D) Zero" },
    { id: "cb6-m2-q18", source: "College Board public practice test 6, Math module 2 Q18 (PDF p49); official answer B. https://satsuite.collegeboard.org/media/pdf/sat-practice-test-6-digital.pdf", problem: "Line k is defined by y=7x+1/8. Line j is perpendicular to line k in the xy-plane. What is the slope of line j? A) -8 B) -1/7 C) 1/8 D) 7" },
    ...["089-user-polynomial-identity-regression", "055-line-tangent-parabola-slider", "009-integer-list-coefficient-read", "001-quadratic-three-points", "090-user-radical-roots-regression"].map(id=>{
      const file=JSON.parse(readFileSync(`evals/problems/${id}.json`,"utf8"));
      return {id,source:`Existing regression corpus: ${id}; original/human supplied labels retained, method judgments separately reviewed`,problem:file.problem+(file.choices?.length ? "\n"+file.choices.map((text:string,i:number)=>`${String.fromCharCode(65+i)}) ${text}`).join(" ") : "")};
    }),
  ] : [
    { id: "approved-intercepts", source: "User-supplied human-approved example; training example, not held out", problem: "(1/2)x+(1/3)y=1/6\nax+y=c\nThe system has infinitely many solutions. Find a." },
    { id: "fraction-transfer", source: "Agent-authored changed-coefficient transfer control; not an external SAT item", problem: "(2/5)x+(3/7)y=6/35\nbx+y=d\nThe system has infinitely many solutions. What is b?" },
    { id: "parallel-control", source: "User-supplied prior regression; must check distinct intercepts", problem: "4x-6y=10y+2\nty=1/2+2x\nt is a constant. If the system has no solution, what is t?" },
    { id: "relative-control", source: "User-supplied prior relative-position regression", problem: "The graph of the linear function f passes through (a,15) and (a+4,27). What is the value of f(a+10)?" },
  ];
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
