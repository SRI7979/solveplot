import { splitMathText } from "./math-text";

export type BankPromptPart = { type: "text" | "math" | "highlight"; value: string; highlighted?: true };

const wordCharacter = /[\p{L}\p{N}_]/u;

/** Keep formulas intact when a selected word also occurs inside their LaTeX. */
export function bankPromptParts(prompt: string, highlights: string[]): BankPromptPart[] {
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


/** Read only marked prompt segments, never KaTeX's duplicated accessible text. */
export function selectedBankPromptParts(root: HTMLElement, selection: Selection | null): string[] {
  if (!selection || selection.isCollapsed || !selection.rangeCount || !selection.anchorNode || !selection.focusNode
    || !root.contains(selection.anchorNode) || !root.contains(selection.focusNode)) return [];
  const selected = selection.getRangeAt(0);
  const marks: string[] = [];
  const compare = (leftNode: Node, leftOffset: number, rightNode: Node, rightOffset: number) => {
    const left = root.ownerDocument.createRange();
    const right = root.ownerDocument.createRange();
    left.setStart(leftNode, leftOffset); left.collapse(true);
    right.setStart(rightNode, rightOffset); right.collapse(true);
    return left.compareBoundaryPoints(0, right);
  };
  for (const element of root.querySelectorAll<HTMLElement>("[data-bank-selection-text], [data-bank-selection-math]")) {
    const content = root.ownerDocument.createRange();
    content.selectNodeContents(element);
    if (compare(selected.endContainer, selected.endOffset, content.startContainer, content.startOffset) <= 0
      || compare(selected.startContainer, selected.startOffset, content.endContainer, content.endOffset) >= 0) continue;
    const math = element.getAttribute("data-bank-selection-math");
    if (math !== null) { marks.push(`$${math}$`); continue; }
    const intersection = selected.cloneRange();
    if (compare(selected.startContainer, selected.startOffset, content.startContainer, content.startOffset) < 0)
      intersection.setStart(content.startContainer, content.startOffset);
    if (compare(selected.endContainer, selected.endOffset, content.endContainer, content.endOffset) > 0)
      intersection.setEnd(content.endContainer, content.endOffset);
    const text = intersection.toString().trim();
    if (text && text.length <= 1500) marks.push(text);
  }
  return [...new Set(marks)].slice(0, 50);
}
