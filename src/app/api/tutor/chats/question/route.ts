import { getCurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { tutorSourceSchema } from "@/lib/tutor";

// Use a request body so selection and problem identifiers stay out of URLs.
export async function POST(request: Request) {
  const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
  if (
    request.headers.get("origin") !== new URL(request.url).origin ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response(null, { status: 403, headers });
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401, headers });
  const source = tutorSourceSchema.safeParse(await request.json().catch(() => null));
  if (!source.success) return new Response(null, { status: 400, headers });
  const { data, error } = await createAdminClient()
    .from("tutor_threads")
    .select("practice")
    .eq("student", user.id)
    .contains("practice", { source: source.data })
    .order("updated_at", { ascending: false })
    .limit(20);
  if (error) return new Response(null, { status: 503, headers });
  return Response.json(
    data.map(({ practice }) => ({
      ask: { question: practice.question, selection: practice.selection, label: practice.answer.title },
      answer: practice.answer,
      status: "ready",
      practice: { status: "idle" },
    })),
    { headers },
  );
}
