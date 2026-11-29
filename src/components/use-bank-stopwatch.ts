"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BankStopwatch } from "@/lib/question-bank-stopwatch";
import { updateBankAttempt } from "@/lib/question-bank-progress";

/** Repaints locally; saving is reserved for meaningful practice boundaries. */
export function useBankStopwatch({ scope, attemptId, savedElapsedMs, active }: {
  scope: string; attemptId: string; savedElapsedMs: number; active: boolean;
}) {
  const [clock] = useState(() => new BankStopwatch(savedElapsedMs));
  const [elapsedMs, setElapsedMs] = useState(savedElapsedMs);
  const lastSaved = useRef(savedElapsedMs);

  const flush = useCallback(() => {
    const elapsed = Math.round(clock.read(performance.now()));
    if (elapsed > lastSaved.current) {
      lastSaved.current = elapsed;
      updateBankAttempt(scope, attemptId, { elapsedMs: elapsed });
    }
    return elapsed;
  }, [clock, scope, attemptId]);

  useEffect(() => {
    lastSaved.current = Math.max(lastSaved.current, savedElapsedMs);
    clock.mergeSaved(savedElapsedMs, performance.now());
  }, [clock, savedElapsedMs]);

  useEffect(() => {
    clock.setRunning(active && !document.hidden, performance.now());
    const timer = window.setInterval(() => setElapsedMs(clock.read(performance.now())), 250);
    function visibility() {
      clock.setRunning(active && !document.hidden, performance.now());
      setElapsedMs(clock.read(performance.now()));
      if (document.hidden) flush();
    }
    function leave() { clock.setRunning(false, performance.now()); flush(); }
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", visibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", visibility);
      clock.setRunning(false, performance.now());
      flush();
    };
  }, [clock, active, flush]);

  return { elapsedMs, flush };
}
