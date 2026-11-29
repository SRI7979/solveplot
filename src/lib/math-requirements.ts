export const MATH_REQUIREMENT_LABELS = {
  concepts: "Concepts",
  algebra: "Manual algebra",
  calculations: "Manual calculations",
  actions: "Student actions",
  desmos: "Desmos",
  notes: "Details",
} as const;

export type MathRequirement = {
  kind: keyof typeof MATH_REQUIREMENT_LABELS;
  text: string;
};

/** Presentation only: preserve all disclosure text, including legacy prose
 * and repeated sections. Never infer that an omitted category means None. */
export function parseMathRequirements(text: string): MathRequirement[] {
  const labels = /(?:^|\s)(Concepts|Manual algebra|Manual calculations|Student actions|Desmos):\s*/gi;
  const matches = [...text.matchAll(labels)];
  if (!matches.length) return text.trim() ? [{ kind: "notes", text: text.trim() }] : [];
  const items: MathRequirement[] = [];
  const prefix = text.slice(0, matches[0].index).trim();
  if (prefix) items.push({ kind: "notes", text: prefix });
  for (const [index, match] of matches.entries()) {
    const content = text.slice(match.index! + match[0].length, matches[index + 1]?.index ?? text.length).trim();
    const kind = (Object.keys(MATH_REQUIREMENT_LABELS) as MathRequirement["kind"][])
      .find(key => MATH_REQUIREMENT_LABELS[key].toLowerCase() === match[1].toLowerCase())!;
    // Keep an empty label visible rather than making a claim about its value.
    items.push({ kind, text: content });
  }
  return items;
}
