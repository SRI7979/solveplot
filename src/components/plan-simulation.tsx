"use client";
import { useSyncExternalStore, useMemo, useState, useEffect } from "react";
import {
  fresh,
  caps,
  counts,
  parseSample,
  record,
  names,
  type Metric,
  type Sample,
} from "@/lib/billing/simulation";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import s from "@/app/settings/subscription/subscription.module.css";
import { previewCookie } from "@/lib/billing/preview-files";
const key = "solveplot:dev:billing:v1";
export function localPreview() {
  return (
    process.env.NODE_ENV === "development" &&
    typeof window !== "undefined" &&
    window.location.origin === "http://localhost:4319"
  );
}
const production = process.env.NEXT_PUBLIC_PAID_PLANS === "1" && process.env.NODE_ENV === "production";
let verified = JSON.stringify(fresh);
let requestNumber = 0;
let pendingAccess: Promise<void> | undefined;
let checkedAt = 0;
// Only coalesce navigation reads. Account changes, checkout, quota and
// expiry events always start their own authoritative refresh.
export function navigationAccess() {
  if (pendingAccess) return pendingAccess;
  return performance.now() - checkedAt < 15000 && checkedAt > 0 ? Promise.resolve() : refreshAccess();
}
export function refreshAccess() {
  checkedAt = 0;
  const run = fetchAccess().finally(() => {
    if (pendingAccess === run) pendingAccess = undefined;
  });
  pendingAccess = run;
  return run;
}
async function fetchAccess() {
  if (!production) return;
  const seq = ++requestNumber;
  let value = fresh;
  try {
    const response = await fetch("/api/billing/entitlements", { cache: "no-store" });
    if (!response.ok && response.status !== 401) throw new Error("Usage unavailable");
    if (response.ok) {
      const result = await response.json();
      if (result.environment === "live" && result.enforced) {
        const skew = Date.now() - (result.serverTime ?? Date.now());
        const slots = Object.fromEntries(Object.entries(result.slots ?? {}).flatMap(([key, at]) =>
          typeof at === "number" ? [[key,at+skew]] : []));
        value = { ...fresh, slots, used: result.used, date: result.date ?? undefined, plan: result.plan, unlockId: result.unlockId, gifted: result.gifted, giftNote: result.giftNote, until: (result.through ?? 0) * 1000, parent: result.parent };
      }
    }
  } catch {
    // Preserve the last verified clock and locks while offline.
    return;
  }
  if (seq === requestNumber) {
    checkedAt = performance.now();
    verified = JSON.stringify(value);
    window.dispatchEvent(new Event(key));
  }
}
function read() {
  if (production) return verified;
  if (!localPreview()) return null;
  try {
    const raw = localStorage.getItem(key);
    return raw && parseSample(raw) !== fresh ? raw : null;
  } catch {
    return null;
  }
}
function watch(fn: () => void) {
  window.addEventListener("storage", fn);
  window.addEventListener(key, fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener(key, fn);
  };
}
export function syncFilePreview() {
  if (!localPreview()) return;
  const state = activePreview();
  const value = state ? [state.plan, state.until, state.next ?? ""].join(".") : "";
  document.cookie = previewCookie + "=" + value + "; Path=/; SameSite=Lax; Max-Age=" + (value ? 31536000 : 0);
}
export function saveSample(value: Sample | null) {
  if (!localPreview()) return false;
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
    syncFilePreview();
    window.dispatchEvent(new Event(key));
    return true;
  } catch {
    return false;
  }
}
export function activePreview() {
  const raw = read();
  return raw ? parseSample(raw) : null;
}
export function usePreview() {
  const raw = useSyncExternalStore(watch, read, () => null);
  return useMemo(() => (raw ? parseSample(raw) : null), [raw]);
}
export function countSample(kind: Metric) {
  if (process.env.NODE_ENV !== "development") return;
  const raw = read();
  if (raw) saveSample(record(parseSample(raw), kind, Date.now()));
}
export function useSample(live = true) {
  const raw = useSyncExternalStore(watch, read, () => null);
  const state = useMemo(() => parseSample(raw), [raw]);
  const [now, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), live ? 1000 : 60000);
    const start = setTimeout(() => tick(Date.now()), 0);
    return () => {
      clearTimeout(start);
      clearInterval(id);
    };
  }, [live]);
  return { state, enabled: !!raw, cap: caps(state.plan), used: counts(state, now), now };
}
export function PreviewLink({ collapsed = false, close }: { collapsed?: boolean; close?: () => void }) {
  const { state, enabled, cap, used } = useSample(false);
  return (
    <Link prefetch={false}
      href="/settings/subscription"
      className={s.shortcut}
      onClick={close}
      title="Developer plan switcher"
      aria-label="Developer plan switcher"
    >
      <SlidersHorizontal size={16} />
      {!collapsed && (
        <span>
          {enabled ? names[state.plan] + " preview" : "Plan switcher"}
          {enabled && (
            <small>
              Solver {used.solves}/{cap.solves} · Tutor {used.replies}/{cap.replies ?? "∞"}
            </small>
          )}
        </span>
      )}
    </Link>
  );
}
