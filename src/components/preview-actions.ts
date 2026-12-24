"use client";
import { activePreview } from "./plan-simulation";
import { limit, locked, type Feature } from "@/lib/billing/preview-gates";
import type { Metric } from "@/lib/billing/simulation";
export const gateEvent = "solveplot:preview-gate";
export type RequestGate = { feature: Feature } | { kind: Metric };
function notify(detail: RequestGate) {
  window.dispatchEvent(new CustomEvent(gateEvent, { detail }));
  return true;
}
export function blockFeature(feature: Feature) {
  return locked(activePreview(), feature) && notify({ feature });
}
export function blockUsage(kind: Metric) {
  const state = activePreview();
  return !!state && !!limit(state, kind, Date.now()) && notify({ kind });
}
