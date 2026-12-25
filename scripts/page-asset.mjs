export const guests = ["/", "/plans", "/login", "/tutor", "/solve", "/learn", "/question-bank", "/practice-tests"];
export function pageAsset(request, {pathname, search}) {
  const h = request.headers;
  const prefill = pathname === "/tutor" && /^\?prompt=[^&]*$/.test(search);
  if (!["GET","HEAD"].includes(request.method) || (search && !prefill && pathname !== "/") || h.has("authorization") ||
      h.has("rsc") || h.has("next-action") || h.has("next-router-state-tree") ||
      !/(text\/html|\*\/\*)/.test(h.get("accept") || "*/*")) return null;
  if (guests.includes(pathname)) {
    if (/(?:^|;\s*)(?:sb-|__|solveplot-preview-4319)/i.test(h.get("cookie") || "")) return null;
  } else if (!/^\/(?:faq|privacy|terms|welcome|(?:guides|updates)(?:\/[a-z0-9-]+)?)$/.test(pathname)) return null;
  return "/_pages" + (pathname === "/" ? "/index" : pathname) + ".bin";
}
