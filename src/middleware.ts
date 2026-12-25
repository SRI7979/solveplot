import { routeFeature } from "./lib/billing/preview-gates";
import { previewCookie, restrictFile, sheetPath } from "./lib/billing/preview-files";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSiteOrigin, getSupabaseConfig } from "@/lib/supabase/config";

async function permitted(request: NextRequest, feature: import("./lib/billing/preview-gates").Feature) {
  const settings = getSupabaseConfig();
  if (!settings) return false;
  try {
    const client = createServerClient(settings.url, settings.key, {
      cookies: { getAll: () => request.cookies.getAll(), setAll: () => {} },
    });
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) return false;
    const { liveAccess } = await import("./lib/billing/live");
    const { planAccess } = await import("./lib/billing/access");
    return planAccess(await liveAccess(data.user.id)).features[feature];
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  response.headers.set("Cache-Control", "private, no-store");
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === "/_next/image" || pathname.toLowerCase().startsWith("/cheat-sheets/")) {
    if (
      process.env.VERCEL_ENV === "production" &&
      process.env.SOLVEPLOT_LIVE_SALES === "enabled" &&
      sheetPath(pathname, searchParams.get("url")) === "paid"
    ) {
      if (await permitted(request, "sheets")) return response;
      return new NextResponse(null, { status: 403, headers: { "Cache-Control": "private, no-store" } });
    }
    if (process.env.NODE_ENV !== "development" || request.headers.get("host") !== "localhost:4319")
      return NextResponse.next();
    const asset = sheetPath(pathname, searchParams.get("url"));
    if (!asset) return NextResponse.next();
    if (asset === "paid" && restrictFile(request.cookies.get(previewCookie)?.value, Date.now())) {
      const headers = { "Cache-Control": "private, no-store" };
      if (request.headers.get("sec-fetch-dest") === "document")
        return NextResponse.redirect(new URL("/study/sheets?upgrade=sheets", request.url), {
          status: 307,
          headers,
        });
      return new NextResponse(null, { status: 403, headers });
    }
    return response;
  }
  if (
    process.env.VERCEL_ENV === "production" &&
    process.env.SOLVEPLOT_LIVE_SALES === "enabled" &&
    pathname !== "/login"
  ) {
    const feature = routeFeature(pathname, searchParams);
    if (feature && !(await permitted(request, feature))) {
      const redirect = NextResponse.redirect(new URL("/plans", request.url));
      redirect.headers.set("Cache-Control", "private, no-store");
      return redirect;
    }
  }
  const settings = getSupabaseConfig();
  if (!settings || !request.cookies.getAll().some(c => c.name.startsWith("sb-"))) return response;

  const client = createServerClient(settings.url, settings.key, {
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax",
      secure: getSiteOrigin()?.startsWith("https://") ?? false,
      path: "/",
    },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
        response.headers.set("Cache-Control", "private, no-store");
      },
    },
  });

  try {
    await client.auth.getClaims();
  } catch {
    // Protected pages and APIs perform their own authoritative user check.
  }
  return response;
}

export const config = {
  matcher: [
    "/cheat-sheets/:path*",
    "/_next/image",
    "/",
    "/plans",
    "/api/billing/checkout",
    "/api/billing/entitlements",
    "/tutor",
    "/vocab",
    "/study-planner",
    "/study/:path*",
    "/login",
    "/auth/:path*",
    "/solve/:path*",
    "/learn/:path*",
    "/question-bank/:path*",
    "/predictions/:path*",
    "/practice-tests/:path*",
    "/history/:path*",
    "/tricks/:path*",
    "/settings/:path*",
    "/api/solve",
    "/api/history/:path*",
    "/api/question-bank/:path*",
    "/api/tutor",
    "/api/tricks",
    "/api/practice",
  ],
};
