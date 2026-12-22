/** Remove only balanced presentation delimiters, never mathematical grouping.
 * Keep malformed/nested delimiters and currency intact so exact parsers can
 * decline the input instead of silently changing its meaning. */
export function unwrapMathDelimiters(text: string): string {
  const pairs: Readonly<Record<string, string>> = { "\\(": "\\)", "\\[": "\\]", "$": "$", "$$": "$$" };
  let closing: string | null = null;
  let cursor = 0;
  let result = "";
  for (const match of text.matchAll(/\\[()[\]]|(?<!\\)\$\$?/g)) {
    const delimiter = match[0];
    const end = match.index + delimiter.length;
    if (closing === null) {
      if (!pairs[delimiter]) return text;
      closing = pairs[delimiter];
    } else {
      if (delimiter !== closing) return text;
      // "$5 and $10" is currency, not a math span. Match the renderer's
      // rule that a closing single dollar cannot be followed by a digit.
      if (delimiter === "$" && /\d/.test(text[end] ?? "")) return text;
      closing = null;
    }
    result += text.slice(cursor, match.index);
    cursor = end;
  }
  return closing === null ? result + text.slice(cursor) : text;
}
