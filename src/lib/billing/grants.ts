import { z } from "zod";
import { easternDate } from "./checkout";
import { endOfExam, type Offer } from "./offers";
import { planAccess } from "./access";

export const grantSchema = z.strictObject({
  plan: z.enum(["plus", "monthly", "sat"]),
  date: z.iso.date().nullable(),
  note: z.string().max(160).optional(),
  unlockId: z.uuid().optional(),
});
export type Grant = z.infer<typeof grantSchema>;
export function activeGrant(value: unknown, now = new Date()) {
  const parsed = grantSchema.safeParse(value);
  if (!parsed.success || (parsed.data.date && parsed.data.date < easternDate.format(now))) return null;
  return parsed.data;
}
export function effectivePlan(
  purchase: Parameters<typeof planAccess>[0],
  grant: Grant | null,
  now = new Date(),
) {
  const paid = planAccess(purchase, now.getTime() / 1000).plan;
  const g = activeGrant(grant, now);
  const rank: Record<Offer["plan"] | "free", number> = { free: 0, plus: 1, monthly: 2, sat: 2 };
  if (!g || rank[paid] >= rank[g.plan]) return purchase;
  return { plan: g.plan, state: "complimentary", until: g.date ? endOfExam(g.date) : null };
}
