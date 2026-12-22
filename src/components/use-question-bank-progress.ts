"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { EMPTY_BANK_PROGRESS, getBankProgress, getBankSyncStatus, startBankSync, subscribeBankProgress } from "@/lib/question-bank-progress";

export function useQuestionBankProgress(scope: string) {
  const snapshot = useCallback(() => getBankProgress(scope), [scope]);
  const status = useCallback(() => getBankSyncStatus(scope), [scope]);
  useEffect(() => startBankSync(scope), [scope]);
  const progress = useSyncExternalStore(subscribeBankProgress, snapshot, () => EMPTY_BANK_PROGRESS);
  const syncStatus = useSyncExternalStore(subscribeBankProgress, status, () => "local" as const);
  return { progress, syncStatus };
}

export { startBankAttempt, resumeOrStartBankAttempt, updateBankAttempt, saveBankAnnotation, saveBankResume, getBankMetrics, questionAttempt } from "@/lib/question-bank-progress";
