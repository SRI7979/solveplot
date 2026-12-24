import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { activeGrant } from "./grants";

const ownerId = "a51723f8-a849-4d15-b75d-ac2ba9657325";
const ownerEmail = "srigod007@gmail.com";

export async function owner() {
  try {
    const client = await createClient();
    const {
      data: { user },
      error,
    } = await client.auth.getUser();
    return !error &&
      user?.id === ownerId &&
      user.email_confirmed_at &&
      user.email?.toLowerCase() === ownerEmail
      ? ownerEmail
      : null;
  } catch {
    return null;
  }
}

export async function accountGrant(id: string) {
  const { data, error } = await createAdminClient().auth.admin.getUserById(id);
  if (error || !data.user.email_confirmed_at) return null;
  return activeGrant(data.user.app_metadata.solveplot_grant);
}

// Only return matching, verified account details to the server action.
export async function findRecipient(email: string) {
  const admin = createAdminClient().auth.admin;
  for (let page = 1; ; page++) {
    const { data, error } = await admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const user = data.users.find((u) => u.email?.toLowerCase() === email && u.email_confirmed_at);
    if (user) return { id: user.id, grant: activeGrant(user.app_metadata.solveplot_grant) };
    if (!data.nextPage) return null;
  }
}
