import { liveStripe, site } from "@/lib/billing/live";
import { accountEntitlements } from "@/lib/billing/account";
import { origin } from "@/lib/billing/sandbox";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
  if (
    liveStripe() || process.env.SOLVEPLOT_WORKER === "1"
      ? new URL(request.url).origin !== site
      : process.env.NODE_ENV !== "development" ||
        new URL(request.url).origin !== origin ||
        request.headers.get("host") !== "localhost:4319"
  )
    return new Response(null, { status: 404, headers });
  try {
    const result = await accountEntitlements();
    return result
      ? Response.json(result, { headers })
      : new Response(null, { status: 401, headers });
  } catch {
    return Response.json(
      { error: "Unable to verify billing." },
      { status: 503, headers },
    );
  }
}
