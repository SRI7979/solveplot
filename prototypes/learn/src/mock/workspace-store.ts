"use client";

import { useSyncExternalStore } from "react";
import type { Solution } from "@/lib/solver-schema";
import { solutionSchema } from "@/lib/solver-schema";
import { LANDING_SOLUTION } from "./fixtures";

export type MockProblem = { id: string; solution: Solution; created_at: string };
export type MockTrick = { id: string; techniqueName: string; structure: string | null; question: string; answer: string; selection: string | null; problemId: string; expressions: Solution["expressions"] };

export const REGRESSION_SOLUTION: Solution = {
  ...LANDING_SOLUTION,
  question: "A quadratic function f has values f(1) = 8, f(2) = 15, and f(4) = 35. What is f(10)?",
  choices: [{ label: "A", text: "123" }, { label: "B", text: "133" }, { label: "C", text: "143" }, { label: "D", text: "153" }],
  structure: "Three points determine a quadratic function.", trick: "Three-point regression", answer: "C) 143",
  why: "Fit a quadratic to the three given points, then evaluate the fitted function at 10.",
  expressions: [
    { latex: "x_1=[1,2,4]", purpose: "Enter the three inputs in their original order." },
    { latex: "y_1=[8,15,35]", purpose: "Enter the matching outputs in the same order." },
    { latex: "y_1\\sim ax_1^2+bx_1+c", purpose: "Use ~ to fit the quadratic. Desmos finds a = 1, b = 4, and c = 3." },
    { latex: "f(x)=ax^2+bx+c", purpose: "Give the fitted quadratic the name f so you can use any input." },
    { latex: "f(10)", purpose: "Evaluate the fitted function at 10. Desmos gives 143." },
  ],
  readAnswer: "The fitted function is f(x) = x² + 4x + 3. The last line gives f(10) = 143, choice C.",
  result: { ...LANDING_SOLUTION.result!, row: 5, value: 143, relatedRows: [3] },
  graphBounds: { left: -1, right: 11, bottom: -5, top: 155 },
};

export const INTERSECTION_SOLUTION: Solution = {
  ...LANDING_SOLUTION,
  question: "The graphs of y = x² − 4x + 1 and y = 2x + 8 intersect. What is the positive x-coordinate of their intersection?",
  choices: null, structure: "The same x and y satisfy both equations.", trick: "Graph both sides", answer: "7",
  why: "Graph both equations and click the intersection to the right of the y-axis.",
  expressions: [
    { latex: "y=x^2-4x+1", purpose: "Graph the quadratic exactly as given." },
    { latex: "y=2x+8", purpose: "Graph the line in the same calculator." },
    { latex: "(7,22)", purpose: "Click the intersection on the right. Its x-coordinate is 7." },
  ],
  readAnswer: "The positive intersection is (7, 22). The question asks for its x-coordinate, so the answer is 7.",
  result: { type: "intersection", row: 1, value: 7, listIndex: null, answerFrom: "value", choiceLabel: null, detail: "Read the x-coordinate.", relatedRows: [1,2] },
  graphBounds: { left: -3, right: 9, bottom: -8, top: 30 },
};

export const SAMPLE_PROBLEMS: MockProblem[] = [
  { id: "sample-regression", solution: REGRESSION_SOLUTION, created_at: "2026-10-24T14:00:00.000Z" },
  { id: "sample-bracket", solution: LANDING_SOLUTION, created_at: "2026-10-23T14:00:00.000Z" },
  { id: "sample-intersections", solution: INTERSECTION_SOLUTION, created_at: "2026-10-22T14:00:00.000Z" },
];

function trickFor(problem: MockProblem): MockTrick {
  return { id: `trick-${problem.id}`, techniqueName: problem.solution.trick || "Desmos method", structure: problem.solution.structure, question: problem.solution.question, answer: problem.solution.answer, selection: null, problemId: problem.id, expressions: problem.solution.expressions };
}

type WorkspaceState = { problems: MockProblem[]; tricks: MockTrick[] };
const INITIAL: WorkspaceState = { problems: SAMPLE_PROBLEMS, tricks: SAMPLE_PROBLEMS.slice(0,2).map(trickFor) };
const KEY = "solveplot-preview-workspace-v1";
const EVENT = "solveplot-preview-workspace-change";
let memory = INITIAL;
let lastRaw: string | null | undefined;

function read(): WorkspaceState {
  if (typeof window === "undefined") return INITIAL;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === lastRaw) return memory;
    lastRaw = raw;
    if (!raw) return memory;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.problems) || !Array.isArray(parsed.tricks)) return memory;
    const problems = parsed.problems.filter((item: unknown): item is MockProblem => {
      if (!item || typeof item !== "object") return false;
      const p = item as Partial<MockProblem>;
      return typeof p.id === "string" && typeof p.created_at === "string" && solutionSchema.safeParse(p.solution).success;
    });
    const tricks = parsed.tricks.filter((item: unknown): item is MockTrick => {
      if (!item || typeof item !== "object") return false;
      const t = item as Partial<MockTrick>;
      return typeof t.id === "string" && typeof t.techniqueName === "string" && typeof t.problemId === "string" && typeof t.question === "string" && typeof t.answer === "string" && Array.isArray(t.expressions) && t.expressions.every(e => typeof e?.latex === "string");
    });
    memory = { problems, tricks };
  } catch { /* Local interactions still work if storage is unavailable. */ }
  return memory;
}
function write(state: WorkspaceState) {
  memory = state;
  try { lastRaw = JSON.stringify(state); localStorage.setItem(KEY, lastRaw); } catch { /* Keep the in-memory preview. */ }
  window.dispatchEvent(new Event(EVENT));
}
function subscribe(callback: () => void) {
  const onStorage = (event: StorageEvent) => { if (event.key === KEY || event.key === null) callback(); };
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(EVENT, callback); window.removeEventListener("storage", onStorage); };
}

export function useMockWorkspace() {
  const state = useSyncExternalStore(subscribe, read, () => INITIAL);
  return {
    ...state,
    saveProblem(problem: MockProblem) { const old = read(); write({ ...old, problems: [problem, ...old.problems.filter(item => item.id !== problem.id)] }); },
    removeProblem(id: string) { const old = read(); write({ ...old, problems: old.problems.filter(item => item.id !== id) }); },
    toggleTrick(problem: MockProblem) { const old = read(); const id = `trick-${problem.id}`; write({ ...old, tricks: old.tricks.some(item => item.id === id) ? old.tricks.filter(item => item.id !== id) : [trickFor(problem), ...old.tricks] }); },
    removeTrick(id: string) { const old = read(); write({ ...old, tricks: old.tricks.filter(item => item.id !== id) }); },
    restoreSamples() { write(INITIAL); },
  };
}
