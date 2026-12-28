import { getCurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { randomUUID } from "node:crypto";
import { studyAccess } from "@/lib/billing/server-access";
import { studyFeature, sharedEditsAllowed } from "@/lib/billing/study-access";
import { allowed } from "@/lib/study-sync";
import { readStudy } from "@/lib/study-read";
import { z } from "zod";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  return readStudy(request, user, createAdminClient());
}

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
  // Older tabs still send their read request via POST.
  if (input.read === true) return readStudy(request, user, createAdminClient());
  const db = createAdminClient().from("study_documents");
  const parsed = change.safeParse(input);
  if (!parsed.success) return new Response(null, { status: 400 });
  const { name, body, revision } = parsed.data;
  if (!allowed(user.id, name)) return new Response(null, { status: 403 });
  if (body !== null) {
    try {
      JSON.parse(body);
    } catch {
      return new Response(null, { status: 400 });
    }
  }
  const feature = studyFeature(user.id, name);
  if (feature && body !== null) {
    const access = await studyAccess(user.id);
    if (access) {
      const restricted = !access[feature]
        ? feature
        : feature === "mistakes" &&
            name.endsWith(":mistake-notes") &&
            !access.retries
          ? "retries"
          : null;
      if (restricted) {
        if (restricted !== "lessons" && restricted !== "retries")
          return new Response(null, { status: 403 });
        const prior = await db
          .select("body")
          .eq("user_id", user.id)
          .eq("name", name)
          .maybeSingle();
        if (
          prior.error ||
          !sharedEditsAllowed(restricted, prior.data?.body ?? null, body)
        )
          return new Response(null, { status: 403 });
      }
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
