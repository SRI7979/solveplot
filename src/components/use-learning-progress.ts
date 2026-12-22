"use client";

import { useCallback, useSyncExternalStore } from "react";
import { EMPTY_LEARNING_PROGRESS, getLearningProgress, subscribeLearningProgress } from "@/lib/learning-progress";

export function useLearningProgress(scope: string) {
  const snapshot = useCallback(() => getLearningProgress(scope), [scope]);
  return useSyncExternalStore(subscribeLearningProgress, snapshot, () => EMPTY_LEARNING_PROGRESS);
}
