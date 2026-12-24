"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { owner, findRecipient } from "@/lib/billing/admin";
import { activeGrant } from "@/lib/billing/grants";
import { createAdminClient } from "@/lib/supabase/admin";

export async function manageAccess(input: unknown) {
  if (!(await owner())) return { error: "Access denied." } as const;
  const request = z
    .strictObject({
      email: z.string().trim().toLowerCase().email().max(254),
      action: z.enum(["lookup", "plus", "monthly", "sat", "remove"]),
      note: z.string().trim().max(160).optional(),
      date: z.string().max(10),
    })
    .safeParse(input);
  if (!request.success) return { error: "Check the email address and plan." } as const;
  const { email, action, date } = request.data;
  try {
    const recipient = await findRecipient(email);
    if (!recipient) return { error: "No verified SolvePlot account found for that email." } as const;
    if (action === "lookup") return { grant: recipient.grant, email } as const;
    const note = request.data.note || undefined;
    const grant = action === "remove" ? null : activeGrant({
      plan: action, date: date || null,
      ...(note && { note }),
      unlockId: recipient.grant?.plan === action && (!note || recipient.grant.note === note) ? recipient.grant.unlockId : crypto.randomUUID(),
    });
    if (!grant && action !== "remove") return { error: "Choose today or a future date." } as const;
    const admin = createAdminClient().auth.admin;
    const current = await admin.getUserById(recipient.id);
    if (
      current.error ||
      !current.data.user.email_confirmed_at ||
      current.data.user.email?.toLowerCase() !== email
    )
      return { error: "Account changed. Look it up again." } as const;
    const { error } = await admin.updateUserById(recipient.id, { app_metadata: { solveplot_grant: grant } });
    if (error) throw error;
    revalidatePath("/plans");
    return { grant, email } as const;
  } catch {
    return { error: "Couldn’t verify the change. Check the account again." } as const;
  }
}
