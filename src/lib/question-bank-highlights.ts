import { splitMathText } from "./math-text";

export type BankPromptPart = { type: "text" | "math" | "highlight"; value: string; highlighted?: true };

const wordCharacter = /[\p{L}\p{N}_]/u;

/** Keep formulas intact when a selected word also occurs inside their LaTeX. */
function legacyPromptParts(prompt: string, highlights: string[]): BankPromptPart[] {
  const marks = [...new Set(highlights.filter(value => value.trim()))].sort((a, b) => b.length - a.length);
  return splitMathText(prompt).flatMap<BankPromptPart>(part => {
    if (part.type === "math") return marks.includes(`$${part.value}$`) ? [{ ...part, highlighted: true as const }] : [part];
    if (!marks.length) return [part];
    const result: BankPromptPart[] = [];
    let offset = 0;
    while (offset < part.value.length) {
      let at = part.value.length;
      let found = "";
      for (const mark of marks) {
        let index = part.value.indexOf(mark, offset);
        while (index !== -1) {
          const splitsStart = wordCharacter.test(mark[0]) && index > 0 && wordCharacter.test(part.value[index - 1]);
          const end = index + mark.length;
          const splitsEnd = wordCharacter.test(mark[mark.length - 1]) && end < part.value.length && wordCharacter.test(part.value[end]);
          if (!splitsStart && !splitsEnd) break;
          index = part.value.indexOf(mark, index + 1);
        }
        if (index !== -1 && index < at) { at = index; found = mark; }
      }
      if (at > offset) result.push({ type: "text", value: part.value.slice(offset, at) });
      if (!found) break;
      result.push({ type: "highlight", value: found });
      offset = at + found.length;
    }
    return result;
  });
}


export type BankHighlightRange = { start: number; end: number };
export type BankPromptSegment = BankPromptPart & BankHighlightRange;
const rangePrefix = "@solveplot-highlight:1:";

/** Text uses character offsets; a complete formula occupies one atomic position. */
function promptLength(prompt: string) {
  return splitMathText(prompt).reduce((length, part) => length + (part.type === "math" ? 1 : part.value.length), 0);
}

function mergeRanges(ranges: BankHighlightRange[], length: number): BankHighlightRange[] {
  const result: BankHighlightRange[] = [];
  for (const range of ranges.map(({ start, end }) => ({ start: Math.max(0, start), end: Math.min(length, end) }))
    .filter(({ start, end }) => Number.isInteger(start) && Number.isInteger(end) && end > start)
    .sort((a, b) => a.start - b.start)) {
    const previous = result.at(-1);
    if (previous && range.start <= previous.end) previous.end = Math.max(previous.end, range.end);
    else result.push({ ...range });
  }
  return result;
}

/** Old saved text annotations remain visible and migrate on the next edit. */
export function bankHighlightRanges(prompt: string, marks: string[]): BankHighlightRange[] {
  const ranges: BankHighlightRange[] = [];
  const legacy: string[] = [];
  for (const mark of marks) {
    if (!mark.startsWith(rangePrefix)) { legacy.push(mark); continue; }
    const match = mark.slice(rangePrefix.length).match(/^(\d+):(\d+)$/);
    if (match) ranges.push({ start: Number(match[1]), end: Number(match[2]) });
  }
  let offset = 0;
  for (const part of legacyPromptParts(prompt, legacy)) {
    const end = offset + (part.type === "math" ? 1 : part.value.length);
    if (part.type === "highlight" || part.highlighted) ranges.push({ start: offset, end });
    offset = end;
  }
  return mergeRanges(ranges, promptLength(prompt));
}

export function bankPromptSegments(prompt: string, marks: string[]): BankPromptSegment[] {
  const ranges = bankHighlightRanges(prompt, marks);
  let offset = 0;
  return splitMathText(prompt).flatMap<BankPromptSegment>(part => {
    const start = offset;
    const end = start + (part.type === "math" ? 1 : part.value.length);
    offset = end;
    if (part.type === "math") return [{ ...part, start, end, ...(ranges.some(range => range.start <= start && range.end >= end) ? { highlighted: true as const } : {}) }];
    const cuts = [...new Set([start, end, ...ranges.flatMap(range => [range.start, range.end]).filter(at => at > start && at < end)])].sort((a, b) => a - b);
    return cuts.slice(0, -1).map((at, index) => ({
      start: at, end: cuts[index + 1], value: part.value.slice(at - start, cuts[index + 1] - start),
      type: ranges.some(range => range.start <= at && range.end >= cuts[index + 1]) ? "highlight" : "text",
    }));
  });
}

export function bankPromptParts(prompt: string, marks: string[]): BankPromptPart[] {
  return bankPromptSegments(prompt, marks).map(({ type, value, highlighted }) => ({ type, value, ...(highlighted ? { highlighted } : {}) }));
}

export function updateBankHighlights(prompt: string, marks: string[], selection: BankHighlightRange[], adding: boolean): string[] {
  const length = promptLength(prompt);
  const current = bankHighlightRanges(prompt, marks);
  const selected = mergeRanges(selection, length);
  if (!selected.length || (!adding && !selected.some(cut => current.some(range => cut.start < range.end && cut.end > range.start)))) return marks;
  let next = current;
  if (adding) next = mergeRanges([...current, ...selected], length);
  else for (const cut of selected) next = next.flatMap(range => {
    if (cut.end <= range.start || cut.start >= range.end) return [range];
    return [
      ...(cut.start > range.start ? [{ start: range.start, end: cut.start }] : []),
      ...(cut.end < range.end ? [{ start: cut.end, end: range.end }] : []),
    ];
  });
  return next.slice(0, 50).map(({ start, end }) => `${rangePrefix}${start}:${end}`);
}

/** Read source segments, never KaTeX's duplicated accessible text. */
export function selectedBankPromptRanges(root: HTMLElement, selection: Selection | null): BankHighlightRange[] {
  if (!selection || selection.isCollapsed || !selection.rangeCount || !selection.anchorNode || !selection.focusNode
    || !root.contains(selection.anchorNode) || !root.contains(selection.focusNode)) return [];
  const selected = selection.getRangeAt(0);
  const ranges: BankHighlightRange[] = [];
  const compare = (leftNode: Node, leftOffset: number, rightNode: Node, rightOffset: number) => {
    const left = root.ownerDocument.createRange();
    const right = root.ownerDocument.createRange();
    left.setStart(leftNode, leftOffset); left.collapse(true);
    right.setStart(rightNode, rightOffset); right.collapse(true);
    return left.compareBoundaryPoints(0, right);
  };
  for (const element of root.querySelectorAll<HTMLElement>("[data-bank-start]")) {
    const content = root.ownerDocument.createRange();
    content.selectNodeContents(element);
    if (compare(selected.endContainer, selected.endOffset, content.startContainer, content.startOffset) <= 0
      || compare(selected.startContainer, selected.startOffset, content.endContainer, content.endOffset) >= 0) continue;
    const start = Number(element.dataset.bankStart);
    const end = Number(element.dataset.bankEnd);
    if (element.dataset.bankMath !== undefined) { ranges.push({ start, end }); continue; }
    const intersection = selected.cloneRange();
    if (compare(selected.startContainer, selected.startOffset, content.startContainer, content.startOffset) < 0)
      intersection.setStart(content.startContainer, content.startOffset);
    if (compare(selected.endContainer, selected.endOffset, content.endContainer, content.endOffset) > 0)
      intersection.setEnd(content.endContainer, content.endOffset);
    const before = content.cloneRange();
    before.setEnd(intersection.startContainer, intersection.startOffset);
    const at = start + before.toString().length;
    if (intersection.toString().length) ranges.push({ start: at, end: at + intersection.toString().length });
  }
  return ranges;
}

export type BankHighlightRect = { left: number; top: number; right: number; bottom: number };

/** Join adjacent glyphs and math into a single rounded swash on each text line. */
export function mergeBankHighlightRects(rects: BankHighlightRect[]): BankHighlightRect[] {
  const result: BankHighlightRect[] = [];
  for (const rect of rects.filter(rect => rect.right > rect.left && rect.bottom > rect.top).sort((a, b) => a.top - b.top || a.left - b.left)) {
    const line = result.find(row => Math.min(row.bottom, rect.bottom) - Math.max(row.top, rect.top) > Math.min(row.bottom - row.top, rect.bottom - rect.top) * .45
      && rect.left <= row.right + 5 && rect.right >= row.left - 5);
    if (line) {
      line.left = Math.min(line.left, rect.left); line.right = Math.max(line.right, rect.right);
      line.top = Math.min(line.top, rect.top); line.bottom = Math.max(line.bottom, rect.bottom);
    } else result.push({ ...rect });
  }
  return result;
}
