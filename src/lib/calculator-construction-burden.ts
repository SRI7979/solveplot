/** Observable calculator setup, independent of the model's self-assessment.
 * This is NOT a validity test or an algebra score. Lists and advanced tools
 * remain eligible; a short program just cannot claim zero construction work.
 * Copied source expressions, literal data, and ordinary table fits are free.
 */
const normalize = (text: string) => text
  .replace(/\\(?:left|right)(?![A-Za-z])|\s+/g, "")
  .replace(/\\operatorname\{([^{}]+)\}/g, "$1")
  .replace(/\\(?:min|max|ln|log|sin|cos|tan)(?![A-Za-z])/g, name => name.slice(1))
  .replace(/_\{([^{}]+)\}/g, "_$1")
  .replace(/\\(?:leq?|geq?)(?![A-Za-z])/g, "=");

const extraTools = new Set(["mod", "gcd", "lcm", "floor", "ceil", "repeat"]);
const operations = /(?:mod|gcd|lcm|floor|ceil|repeat|min|max|count|length|total|mean|median)\(/g;

function closing(text: string, start: number, open: string, close: string): number {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === open) depth++;
    if (text[i] === close && --depth === 0) return i;
  }
  return -1;
}

export function calculatorConstructionBurden(question: string, rows: readonly { latex: string }[]) {
  const given = normalize(question);
  const primitives = new Set<string>();
  let setupConstructions = 0;
  for (const row of rows) {
    const text = normalize(row.latex);
    if (text && given.includes(text)) continue;
    const selectors: Array<{ start: number; end: number }> = [];
    for (let i = 1; i < text.length; i++) {
      // A[1] is a direct read; A[A>0], A[mod(N,B)], and A[I] are
      // constructed filters/indices. A literal [a,b] is not a selector.
      if (text[i] !== "[" || !/[A-Za-z0-9\]}]/.test(text[i - 1])) continue;
      const end = closing(text, i, "[", "]");
      if (end < 0) continue;
      const content = text.slice(i + 1, end);
      const expression = text.slice(i - 1, end + 1);
      if (!/^\d+$/.test(content) && !given.includes(expression)) {
        selectors.push({ start: i, end });
        setupConstructions++;
      }
    }
    for (const match of text.matchAll(operations)) {
      // Do not interpret an operation name inside another identifier.
      if (match.index > 0 && /[A-Za-z]/.test(text[match.index - 1])) continue;
      const start = match.index + match[0].length - 1;
      const end = closing(text, start, "(", ")");
      if (end < 0 || given.includes(text.slice(match.index, end + 1))) continue;
      const name = match[0].slice(0, -1);
      if (extraTools.has(name)) primitives.add(name);
      const argument = text.slice(start + 1, end);
      // Each composed operation is another construction even when compressed
      // into one row. A plain min(A), mean(A), or mod(a,b) isn't charged here.
      if (selectors.some(selector => match.index > selector.start && end < selector.end) ||
          /[A-Za-z][A-Za-z0-9_]*\(|[A-Za-z\]][[]|[+*/^]|\\frac/.test(argument)) {
        setupConstructions++;
      }
    }
  }
  return { setupConstructions, newPrimitives: primitives.size };
}
