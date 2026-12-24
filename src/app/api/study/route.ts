import { getCurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { randomUUID } from "node:crypto";
import { z } from "zod";

const change = z.object({
  name: z.string().min(1).max(220),
  body: z.string().max(2000000).nullable(),
  revision: z.string().uuid().nullable(),
});
export async function POST(request: Request) {
  if (
    request.headers.get("content-type") !== "application/json" ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return new Response(null, { status: 403 });
  const user = await getCurrentUser();
  const input = await request.json().catch(() => null);
  if (!user || input?.user !== user.id)
    return new Response(null, { status: 401 });
  const db = createAdminClient().from("study_documents");
  if (input.read === true) {
    const docs = [];
    for (let i = 0; ; i += 100) {
      const { data, error } = await db
        .select("name,body,revision")
        .eq("user_id", user.id)
        .order("name")
        .range(i, i + 99);
      if (error) return new Response(null, { status: 503 });
      docs.push(...data);
      if (data.length < 100) break;
    }
    return Response.json(docs);
  }
  const parsed = change.safeParse(input);
  if (!parsed.success) return new Response(null, { status: 400 });
  const { name, body, revision } = parsed.data;
  if (body !== null) {
    try {
      JSON.parse(body);
    } catch {
      return new Response(null, { status: 400 });
    }
  }
  const row = { name, body, revision: randomUUID(), user_id: user.id };
  const query = revision
    ? db
        .update(row)
        .eq("user_id", user.id)
        .eq("name", name)
        .eq("revision", revision)
    : db.insert(row);
  const { data, error } = await query.select("revision").maybeSingle();
  if (error && error.code !== "23505")
    return new Response(null, { status: 503 });
  return data ? Response.json(data) : new Response(null, { status: 409 });
}
