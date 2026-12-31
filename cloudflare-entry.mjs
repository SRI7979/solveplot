import { pageAsset } from "./scripts/page-asset.mjs";

import hot from "./.open-next/hot.json";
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
    const bank = url.pathname === "/api/question-bank/progress" && ["GET","POST"].includes(request.method);
    if (url.origin === "https://solveplot.com" && (bank || request.method === "GET" &&
        ["/api/billing/entitlements", "/api/learn/progress", "/api/analytics/identity", "/api/tutor/chats", "/api/study"].includes(url.pathname))) {
      if (!/(?:^|;\s*)sb-/i.test(request.headers.get("cookie") || "")) {
        const headers = {"Cache-Control":"private, no-store", Vary:"Cookie"};
        if (url.pathname === "/api/analytics/identity") return Response.json({userId:null},{headers});
        if (url.pathname === "/api/billing/entitlements" || url.pathname === "/api/study") return new Response(null,{status:401,headers});
      }
      const { accountRead } = await import("./src/lib/worker-account.ts");
      const result = await accountRead(request, env, service);
      if (result) return result;
    }
    const path = missing ? "/_pages/missing.bin" : pageAsset(request, url);
    if (path && hot[path] && (url.pathname !== "/plans" ||
        (env.STRIPE_SECRET_KEY?.startsWith("sk_live_") && env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_") && env.SOLVEPLOT_LIVE_SALES === "enabled"))) {
      return new Response(request.method === "HEAD" ? null : hot[path],{
        headers:{
          "Content-Type":"text/html; charset=utf-8",
          "Cache-Control":"private, no-store",
          "Vary":"Cookie, RSC, Next-Router-State-Tree",
          // Only the guest HTML shortcut is eligible for this initial-read hint.
          "Server-Timing":"sp-guest",
        }
      });
    }
    if (path && url.pathname !== "/plans") {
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
