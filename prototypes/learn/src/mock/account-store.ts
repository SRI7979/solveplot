"use client";

import { useMemo, useSyncExternalStore } from "react";

export type MockAccount = { name: string; email: string; signedIn: boolean };
const KEY = "solveplot-preview-account";
const EVENT = "solveplot-preview-account-change";
const DEFAULT_ACCOUNT: MockAccount = { name: "Alex Morgan", email: "alex@example.com", signedIn: true };
const DEFAULT_VALUE = JSON.stringify(DEFAULT_ACCOUNT);
let memory = DEFAULT_VALUE;

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(EVENT, callback); window.removeEventListener("storage", callback); };
}
function snapshot() {
  try { return window.localStorage.getItem(KEY) ?? memory; } catch { return memory; }
}
export function useMockAccount(): MockAccount {
  const value = useSyncExternalStore(subscribe, snapshot, () => DEFAULT_VALUE);
  return useMemo(() => {
    try {
      const parsed = JSON.parse(value);
      if (typeof parsed.name === "string" && typeof parsed.email === "string" && typeof parsed.signedIn === "boolean") return parsed as MockAccount;
    } catch { /* Use the sample profile if the local value is incomplete. */ }
    return DEFAULT_ACCOUNT;
  }, [value]);
}
export function updateMockAccount(account: MockAccount) {
  memory = JSON.stringify(account);
  try { window.localStorage.setItem(KEY, memory); } catch { /* Keep this preview session working without storage. */ }
  window.dispatchEvent(new Event(EVENT));
}
