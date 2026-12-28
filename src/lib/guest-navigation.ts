// Only skip redundant startup reads for the guest document delivered by the Worker.
// Auth cookies remain HttpOnly. Never use this hint to grant access to anything.
export function guestNavigation() {
  const entry = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
  return !!entry?.serverTiming?.some(item => item.name === "sp-guest") &&
    performance.now() < 30_000 && new URL(entry.name).pathname === location.pathname;
}
