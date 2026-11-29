import { z } from "zod";
import type { TypedResult } from "./solver-schema";

const cell = /^-?(?:\d+(?:\.\d+)?|\d+\/\d+|\\frac\{-?\d+\}\{\d+\})$/;
const finiteCell = (text: string) => {
  if (!cell.test(text)) return false;
  const numbers = text.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  return numbers.length > 0 && numbers.every(Number.isFinite) && (numbers.length === 1 || numbers[1] !== 0);
};
const column = z.object({
  latex: z.string().regex(/^[xy]_\{\d+\}$/),
  values: z.array(z.string().refine(finiteCell, "Table cells must be finite literal numbers or fractions")).min(2).max(64),
});

export const dataTableSchema = z.object({
  columns: z.tuple([
    column,
    column,
  ]),
}).refine(({ columns: [x, y] }) => x.latex.startsWith("x_") && y.latex === x.latex.replace(/^x/, "y") && x.values.length === y.values.length,
  "A table must have matching paired x/y columns");
export type DataTable = z.infer<typeof dataTableSchema>;
export type TableRow = { latex: string; slider?: unknown; table?: DataTable };
const compact = (s: string) => s.replace(/\\(?:left|right)|\s/g, "");

export function dataColumn(latex: string) {
  const match = /^([xy]_\{\d+\})=\[([^\[\]]+)\]$/.exec(compact(latex).replace(/_([0-9]+)/g, "_{$1}"));
  if (!match) return null;
  const values = match[2].split(",");
  return values.length >= 2 && values.length <= 64 && values.every(finiteCell)
    ? { latex: match[1], values } : null;
}

/** Presentation only, AFTER ordinary expression validation. No inferred cells,
 * equations, fits, or preferred technique. Nonliteral lists stay expressions.
 * A list used as the final numeric readout must retain its expression identity. */
export function packDataTables<T extends TableRow>(rows: readonly T[], result: TypedResult) {
  const packed: Array<T & { table?: DataTable }> = [];
  const numbers = new Map<number, number>();
  for (let i = 0; i < rows.length; i++) {
    const x = dataColumn(rows[i].latex);
    const y = rows[i + 1] && dataColumn(rows[i + 1].latex);
    const fit = x && y && rows.slice(i + 2).some(row => {
      const text = compact(row.latex);
      return /~|\\sim/.test(text) && text.includes(x.latex) && text.includes(y.latex);
    });
    if (x && y && fit && !rows[i].slider && !rows[i + 1].slider &&
        x.latex.startsWith("x_") && y.latex === x.latex.replace(/^x/, "y") &&
        x.values.length === y.values.length && result.row !== i + 1 && result.row !== i + 2) {
      packed.push({ ...rows[i], table: { columns: [x, y] } });
      numbers.set(i + 1, packed.length);
      numbers.set(i + 2, packed.length);
      i++;
    } else {
      packed.push(rows[i]);
      numbers.set(i + 1, packed.length);
    }
  }
  const remapText = (text: string) => text.replace(/\b(lines?|rows?)\s+(\d+(?:(?:\s*,\s*|\s+and\s+)\d+)*)/gi,
    (_match, label: string, list: string) => {
      const refs = [...new Set((list.match(/\d+/g) ?? []).map(n => numbers.get(Number(n)) ?? Number(n)))];
      return `${refs.length === 1 ? label.replace(/s$/i, "") : label} ${refs.join(", ")}`;
    });
  return { rows: packed, remapText, result: { ...result,
    row: result.row === null ? null : numbers.get(result.row) ?? result.row,
    relatedRows: [...new Set(result.relatedRows.map(n => numbers.get(n) ?? n))],
    detail: remapText(result.detail),
  } };
}

export function tableText(table: DataTable): string {
  return [table.columns.map(c => c.latex).join("\t"), ...table.columns[0].values.map((v, i) => `${v}\t${table.columns[1].values[i]}`)].join("\n");
}
