/** Short prose heading plus a separate, line-preserving excerpt. No generated
 * topic or invented summary; old stored questions remain untouched. */
export function problemPreview(question: string) {
  const lines = question.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const prompt = question.match(/\b(?:what|which|find|how many|determine)\b[^?\n]*(?:\?|$)/i)?.[0];
  const title = prompt ?? "Saved math question";
  const excerpt = lines.map(line => prompt ? line.replace(prompt, "").trim() : line).filter(Boolean).slice(0, 3).join("\n");
  return { title: title.length > 100 ? title.slice(0, 97).trimEnd() + "…" : title, excerpt: excerpt.length > 320 ? excerpt.slice(0, 317).trimEnd() + "…" : excerpt };
}
