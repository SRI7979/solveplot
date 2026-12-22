import type { SupabaseClient } from "@supabase/supabase-js";
import { validateBankProgress, type QuestionBankProgress } from "./question-bank-progress";
import type { BankProgressStore } from "./question-bank-progress-handler";

/** Uses the signed-in session client and RLS, never a service-role identity. */
export function createSupabaseBankProgressStore(client: SupabaseClient): BankProgressStore {
  return {
    async read(userId) {
      const { data, error } = await client.from("question_bank_progress").select("data, revision").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const progress = validateBankProgress(data.data);
      if (!progress || !Number.isSafeInteger(Number(data.revision)) || Number(data.revision) < 1) throw new Error("Stored question bank progress is invalid");
      return { progress, revision: Number(data.revision) };
    },
    async create(userId: string, progress: QuestionBankProgress) {
      const { data, error } = await client.from("question_bank_progress").insert({ user_id: userId, data: progress, revision: 1 }).select("revision").maybeSingle();
      if (error?.code === "23505") return false;
      if (error) throw error;
      return Boolean(data);
    },
    async replace(userId: string, revision: number, progress: QuestionBankProgress) {
      const { data, error } = await client.from("question_bank_progress").update({ data: progress, revision: revision + 1 }).eq("user_id", userId).eq("revision", revision).select("revision").maybeSingle();
      if (error) throw error;
      return Boolean(data);
    },
  };
}
