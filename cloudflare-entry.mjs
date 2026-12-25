import app from "./.open-next/worker.js";

const worker = {
  fetch(request, env, ctx) {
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
    return app.fetch(request, env, ctx);
  }
};

export default worker;
