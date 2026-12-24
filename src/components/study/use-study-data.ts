"use client";

import {followStudy,pushStudy} from "@/lib/study-sync";
import { useEffect, useSyncExternalStore } from "react";
import { dateKey } from "@/lib/study-plan";

function subscribeToDay(notify: () => void) {
  const timer = window.setInterval(notify, 60_000);
  return () => window.clearInterval(timer);
}

export function useStudyDay(initialDay: string) {
  return useSyncExternalStore(
    subscribeToDay,
    () => dateKey(new Date()),
    () => initialDay,
  );
}

const drafts = new Map<string, string>();
function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener("study-data", update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener("study-data", update);
  };
}
function read(key: string) {
  if (drafts.has(key)) return drafts.get(key);
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// Use the same server snapshot on the first render. Never copy one student's data into another key.
export function useStudyData<T>(scope: string, name: string, initial: T) {
  const key = "solveplot:" + scope + ":study-v1:" + name;
  useEffect(()=>followStudy(scope),[scope]);
  const snapshot = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  function decode(raw: string | null | undefined): T {
    try {
      return raw ? (JSON.parse(raw) ?? initial) : initial;
    } catch {
      return initial;
    }
  }
  function update(next: T | ((current: T) => T)) {
    const data = JSON.stringify(next instanceof Function ? next(decode(read(key))) : next);
    try {
      localStorage.setItem(key, data);
      drafts.delete(key);
    } catch {
      drafts.set(key, data);
    }
    if(scope.startsWith("user:")) void pushStudy(scope.slice(5),key);
    window.dispatchEvent(new Event("study-data"));
  }
  return [decode(snapshot), update] as const;
}
