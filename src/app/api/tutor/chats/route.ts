import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const turn = z.strictObject({
  question: z.string().min(1).max(8000),
  title: z.string().max(2000),
  answer: z.string().max(50000).nullable().optional(),
  explanation: z.string().max(50000),
});
const change = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("delete"), id: z.uuid(), revision: z.uuid() }),
  z.strictObject({
    action: z.enum(["save", "import"]),
    id: z.uuid(),
    revision: z.uuid(),
    base: z.uuid().optional(),
    english: z.string().max(200).optional(),
    turns: z.array(turn).min(1).max(1000),
  }),
]);

function reply(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
}

async function chats(request: Request) {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if ((origin && origin !== url.origin) || request.headers.get("sec-fetch-site") === "cross-site")
    return reply(null, 403);
  const user = await getCurrentUser();
  // Do not move a pending turn from an old tab to a different signed-in account.
  if (!user || request.headers.get("x-chat-scope") !== "user:" + user.id) return reply(null, 401);
  try {
    const db = createAdminClient();
    if (request.method === "GET") {
      const id = url.searchParams.get("id");
      if (id !== null) {
        if (!z.uuid().safeParse(id).success) return reply(null, 400);
        const known = url.searchParams.get("known");
        if (known && !z.uuid().safeParse(known).success) return reply(null, 400);
        const query = db
          .from("tutor_threads")
          .select("id,revision,english,turns")
          .eq("student", user.id)
          .eq("id", id);
        const { data, error } = await (known ? query.neq("revision", known) : query).maybeSingle();
        if (!error && known && !data) return reply(null);
        if (error) throw error;
        return data ? reply({ ...data, english: data.english ?? undefined }) : reply(null, 404);
      }
      const offset = Number(url.searchParams.get("offset") ?? 0);
      if (!Number.isSafeInteger(offset) || offset < 0) return reply(null, 400);
      const { data, error } = await db
        .from("tutor_threads")
        .select("id,title,revision")
        .eq("student", user.id)
        .order("updated_at", { ascending: false })
        .order("id")
        .range(offset, offset + 99);
      if (error) throw error;
      return reply(data);
    }
    if (!request.headers.get("content-type")?.startsWith("application/json")) return reply(null, 415);
    const text = await request.text();
    if (text.length > 950000) return reply(null, 413);
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return reply(null, 400);
    }
    const parsed = change.safeParse(body);
    if (!parsed.success) return reply(null, 400);
    const item = parsed.data;
    if (item.action === "delete") {
      const { data, error } = await db
        .from("tutor_threads")
        .delete()
        .eq("student", user.id)
        .eq("id", item.id)
        .eq("revision", item.revision)
        .select("id");
      if (error) throw error;
      return reply(null, data.length ? 200 : 409);
    }
    if (item.action === "import" && item.base) return reply(null, 400);
    const { data, error } = await db.rpc("save_tutor_thread", {
      p_student: user.id,
      p_id: item.id,
      p_base: item.base ?? null,
      p_revision: item.revision,
      p_english: item.english ?? null,
      p_turns: item.turns,
      p_import: item.action === "import",
    });
    if (error) throw error;
    return reply(null, data ? 200 : 409);
  } catch {
    return reply(null, 503);
  }
}

export { chats as GET, chats as POST };
