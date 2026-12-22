import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createBankProgressHandlers } from "@/lib/question-bank-progress-handler";
import { createSupabaseBankProgressStore } from "@/lib/question-bank-progress-store";

const handlers = createBankProgressHandlers({ getCurrentUser, getStore: async () => createSupabaseBankProgressStore(await createClient()) });
export const GET = handlers.GET;
export const POST = handlers.POST;
