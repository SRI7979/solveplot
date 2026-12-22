import type { Candidate } from "./strategy-selection";

const compact = (s: string) => s.replace(/\s+/g, "").replace(/\\(?:left|right)(?![A-Za-z])/g, "");

/** A function definition already draws its graph in Desmos. Remove only exact
 * copies, never an approximately/symbolically similar curve or a restriction.
 * All structured row references are remapped before validation and scoring. */
export function compactGraphRows(candidate: Candidate): Candidate {
  const functions = candidate.rows.flatMap((row, i) => {
    const match = /^([a-z](?:_\{[A-Za-z0-9]+\})?)\(x\)=(.+)$/.exec(compact(row.latex));
    return match && !row.slider && !/[=~]|\\sim/.test(match[2]) ? [{ name: match[1], rhs: match[2], index: i }] : [];
  }).filter(fn => candidate.rows.filter(row => compact(row.latex).startsWith(`${fn.name}(x)=`)).length === 1);
  const aliases = new Map<number, number>();
  candidate.rows.forEach((row, i) => {
    if (row.slider) return;
    const graph = /^y=(.+)$/.exec(compact(row.latex));
    const fn = graph && functions.find(fn => graph[1] === fn.rhs || graph[1] === `${fn.name}(x)`);
    if (fn) aliases.set(i, fn.index);
  });
  if (!aliases.size) return candidate;
  const retained = candidate.rows.map((_, i) => i).filter(i => !aliases.has(i));
  const rowNumber = (n: number) => retained.indexOf(aliases.get(n - 1) ?? n - 1) + 1;
  // Decline invalid references; ordinary validation will report those errors.
  if ([candidate.result.row, ...candidate.result.relatedRows, ...candidate.rows.map(row => row.copiesRow)]
    .some(n => n !== null && (n < 1 || n > candidate.rows.length))) return candidate;
  const remapText = (text: string) => text.replace(/\b(lines?|rows?)\s+(\d+(?:(?:\s*,\s*|\s+and\s+)\d+)*)/gi,
    (_match,label:string,list:string) => `${label} ${list.replace(/\d+/g,n=>Number(n)<=candidate.rows.length ? String(rowNumber(Number(n))) : n)}`);
  return {
    ...candidate,
    rows: retained.map(i => ({ ...candidate.rows[i], copiesRow: candidate.rows[i].copiesRow === null ? null : rowNumber(candidate.rows[i].copiesRow!) })),
    result: { ...candidate.result, detail:remapText(candidate.result.detail), row: candidate.result.row === null ? null : rowNumber(candidate.result.row), relatedRows: [...new Set(candidate.result.relatedRows.map(rowNumber))] },
    ...(candidate.completion ? {completion:{...candidate.completion,answerBridge:remapText(candidate.completion.answerBridge),verification:remapText(candidate.completion.verification),unresolved:candidate.completion.unresolved.map(remapText)}} : {}),
    ...(candidate.studentWork ? {studentWork:{algebraSteps:candidate.studentWork.algebraSteps.map(remapText),factsRequired:candidate.studentWork.factsRequired.map(remapText)}} : {}),
  };
}
