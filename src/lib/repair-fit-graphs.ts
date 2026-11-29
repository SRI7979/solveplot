import { createHash } from "node:crypto";
import { certifyGraphPointData } from "./graph-point-data";
import { candidateSchema, selectMethods, type Method } from "./strategy-selection";
import type { CacheEntry } from "./solve-cache";
import type { Solution } from "./solver-schema";

/** Recheck old native-table methods using the same proof as fresh discovery.
 * A new ID prevents old explanations/verdicts from attaching to changed rows. */
function shortened(question: string, choices: Solution["choices"], method: Pick<Method,
  "rows" | "result" | "answer" | "techniqueId" | "rung" | "cost" | "parameters" | "answerState" | "conditionType" | "distinguishes" | "graphBounds">) {
  if (!method.rows.some(row => row.table)) return null;
  const rowNumbers = new Map<number, number>();
  let expandedCount = 0;
  const rows = method.rows.flatMap((row, index) => {
    rowNumbers.set(index + 1, expandedCount + 1);
    expandedCount += row.table ? row.table.columns.length : 1;
    return row.table
      ? row.table.columns.map(column => ({ latex: `${column.latex}=[${column.values.join(",")}]`, slider: null, copiesRow: null }))
      : [{ latex: row.latex, slider: row.slider, copiesRow: null }];
  });
  const candidate = candidateSchema.parse({ ...method, rows,
    result: { ...method.result,
      row: method.result.row === null ? null : rowNumbers.get(method.result.row),
      relatedRows: method.result.relatedRows.map(n => rowNumbers.get(n)),
    },
    cost: { derivationSteps: method.cost.derivationSteps, newPrimitives: method.cost.newPrimitives,
      oneOffFacts: method.cost.oneOffFacts, setupConstructions: method.cost.setupConstructions, manualIterations: method.cost.manualIterations },
  });
  const proof = certifyGraphPointData(question, candidate);
  if (!proof.coincidentFitVerified || proof.candidate.rows.length >= rows.length) return null;
  const selection = selectMethods({ status: "solved", question, choices, structure: "", clarification: null,
    library: { matched: [], skipped: [] }, preferredTechniqueId: null, candidates: [candidate] });
  return selection.methods.find(m => !m.rejected) ?? null;
}

export function repairCachedFitGraphs(entry: CacheEntry): CacheEntry {
  const ids = new Map<string, string>();
  const methods = entry.methods.map(method => {
    if (method.rejected) return method;
    try {
      const { rows, result, answer, techniqueId, rung, cost, parameters, answerState, conditionType, distinguishes, graphBounds } = method;
      const repaired = shortened(entry.question, entry.choices, { rows, result, answer, techniqueId, rung, cost, parameters, answerState, conditionType, distinguishes, graphBounds });
      if (!repaired) return method;
      const id = `${method.techniqueId}-fit-${createHash("sha256").update(JSON.stringify(repaired.rows)).digest("hex").slice(0, 8)}`;
      ids.set(method.id, id);
      return { ...repaired, id };
    } catch { return method; } // Preserve unsupported saved methods.
  });
  return ids.size ? { ...entry, methods, winnerId: ids.get(entry.winnerId) ?? entry.winnerId } : entry;
}

/** Read-only history repair: keep original graph/table instructions, replace
 * the fit's obsolete "graph it again" instruction, and leave storage intact. */
export function repairSavedFitGraphs(solution: Solution): Solution {
  if (solution.status !== "solved" || !solution.result || !("type" in solution.result)) return solution;
  try {
    const method = shortened(solution.question, solution.choices, {
      rows: solution.expressions.map(row => ({ ...row, slider: row.slider ?? null })),
      result: solution.result, answer: solution.answer, techniqueId: "parameter-regression", rung: 4,
      cost: { rows: solution.expressions.length, derivationSteps: 0, newPrimitives: 0, oneOffFacts: 0, setupConstructions: 0, manualIterations: 0 },
      parameters: solution.parameters, answerState: solution.answerState, conditionType: solution.conditionType,
      distinguishes: solution.distinguishes, graphBounds: solution.graphBounds,
    });
    if (!method || method.rows.length >= solution.expressions.length) return solution;
    const fit = method.result.row!;
    // Do not keep old prose pointing to a removed step outside the fit itself.
    if (solution.expressions.slice(0, fit - 1).some(row =>
      [...row.purpose.matchAll(/\b(?:row|line)\s+(\d+)/gi)].some(m => Number(m[1]) > method.rows.length))) return solution;
    return { ...solution, result: method.result, distinguishes: method.distinguishes,
      readAnswer: `${method.result.detail} The requested value is ${method.answer}. Two distinct exact points determine the same straight line, so no second graph is needed.`,
      handMath: "Concepts: two distinct points determine a straight line. Manual algebra: None. Manual calculations: None. Student actions: copy the exact paired intercepts and read the requested fitted parameter. Desmos: graphs the original line and fits the copied second equation to those points.",
      expressions: method.rows.map((row, index) => ({ ...row,
        purpose: index + 1 === fit
          ? `Use the table columns in the copied second equation and enter ~ instead of =. Desmos fits its constants to both exact points. ${method.result.detail} This already establishes the same line; stop here.`
          : solution.expressions[index].purpose,
      })),
    };
  } catch { return solution; }
}
