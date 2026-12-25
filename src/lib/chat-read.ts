import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";

function reply(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
}

export async function readChats(request: Request, user: {id:string}, db: SupabaseClient) {
  const url = new URL(request.url);
  try {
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
  } catch { return reply(null,503); }
}
