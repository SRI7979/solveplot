import type { SupabaseClient } from "@supabase/supabase-js";

const headers = { "Cache-Control": "private, no-store", Vary: "Cookie, X-SolvePlot-Account" };

// Both the Worker fast path and Next fallback must scope rows to the verified user.
export async function readStudy(request: Request, user: { id: string }, db: SupabaseClient) {
  const origin = request.headers.get("origin");
  if ((origin && origin !== new URL(request.url).origin) || request.headers.get("sec-fetch-site") === "cross-site")
    return new Response(null, { status: 403, headers });
  if (request.method === "GET" && request.headers.get("x-solveplot-account") !== user.id)
    return new Response(null, { status: 401, headers });

  const docs = [];
  for (let start = 0; ; start += 100) {
    const { data, error } = await db.from("study_documents")
      .select("name,body,revision")
      .eq("user_id", user.id)
      .order("name")
      .range(start, start + 99);
    if (error) return new Response(null, { status: 503, headers });
    docs.push(...data);
    if (data.length < 100) return Response.json(docs, { headers });
  }
}
