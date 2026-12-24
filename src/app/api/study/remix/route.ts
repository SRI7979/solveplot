import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { studyAccess } from "@/lib/billing/server-access";
import { remixQuestion } from "@/lib/study-remix";

const source = z.object({
  id: z.string().max(256),
  subject: z.enum(["Math", "English"]),
  skill: z.string().max(300),
  difficulty: z.string().max(50),
  prompt: z.string().max(20000),
  passage: z.string().max(30000).optional(),
  choices: z.array(z.string()).max(10).optional(),
});
const payload = z.object({
  item: source,
  start: z.number().int().min(0).max(1000000),
});
export async function POST(request: Request) {
  if (
    request.headers.get("content-type") !== "application/json" ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return new Response(null, { status: 403 });
  const user = await getCurrentUser();
  const access = await studyAccess(user?.id);
  if (access && !access.remix) return new Response(null, { status: 403 });
  const input = payload.safeParse(await request.json().catch(() => null));
  if (!input.success) return new Response(null, { status: 400 });
  const { item, start } = input.data;
  const questions = Array.from({ length: 6 }, (_, index) =>
    remixQuestion({ ...item, answer: "", why: "" }, start + index),
  );
  return Response.json(questions, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
