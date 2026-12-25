import { pageAsset } from "./scripts/page-asset.mjs";

import service from "./.open-next/service.json";
import patterns from "./.open-next/paths.json";
const known = new RegExp(patterns.join("|"));
const worker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.hostname === "www.solveplot.com") {
      url.host = "solveplot.com";
      url.protocol = "https:";
      return Response.redirect(url.href, 308);
    }
    if (url.pathname.startsWith("/cdn-cgi/image/") ||
        (url.pathname === "/_next/image" &&
         !/^\/(?!\/)(?!cheat-sheets\/)[a-zA-Z0-9_./-]+\.(png|webp|jpg|jpeg|avif|gif)$/i.test(url.searchParams.get("url") ?? ""))) {
      return new Response(null, { status: 400 });
    }
    if (url.pathname === "/_vercel/insights/script.js") return new Response(null,{status:204});
    // Existing static files are served before this handler. Never shortcut APIs or protected files.
    const missing = ["GET","HEAD"].includes(request.method) &&
      !/^\/(?:api|auth|_next|cheat-sheets|cdn-cgi|\.well-known)(?:\/|$)/i.test(url.pathname) &&
      !url.pathname.includes("%") && !known.test(url.pathname);
    if (request.method === "GET" && url.origin === "https://solveplot.com" &&
        ["/api/billing/entitlements", "/api/learn/progress"].includes(url.pathname)) {
      const { accountRead } = await import("./src/lib/worker-account.ts");
      const result = await accountRead(request, env, service);
      if (result) return result;
    }
    const path = missing ? "/_pages/missing.bin" : pageAsset(request, url);
    if (path) {
      const file = await env.ASSETS.fetch(new URL(path, url).href);
      if (file.status === 200) {
        return new Response(request.method === "HEAD" ? null : file.body, {
          status: missing ? 404 : 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "private, no-store",
            "Vary": "Cookie, RSC, Next-Router-State-Tree",
          }
        });
      }
    }
    const { default: app } = await import("./.open-next/worker.js");
    return app.fetch(request, env, ctx);
  }
};

export default worker;
