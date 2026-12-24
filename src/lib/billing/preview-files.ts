// Local simulation only. Never use this browser-controlled cookie for live billing.
export const previewCookie = "solveplot-preview-4319";
export function restrictFile(value: string | undefined, now: number) {
  if (!value) return false;
  const [plan, until, next] = value.split(".");
  if (plan === "sat") return Number(until) <= now;
  if (plan === "monthly") return !!next && Number(until) <= now;
  return true;
}
export function sheetPath(path: string, imageSource?: string | null) {
  try {
    const input = path === "/_next/image" ? imageSource || "" : path;
    const file = new URL(decodeURIComponent(input), "http://localhost:4319").pathname.toLowerCase();
    if (!file.startsWith("/cheat-sheets/")) return;
    return /^\/cheat-sheets\/modifiers(?:\.pdf|-(preview|view)\.png)$/.test(file) ? "sample" : "paid";
  } catch {
    return "paid";
  }
}
