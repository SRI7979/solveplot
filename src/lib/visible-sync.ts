// Only background reads use this scheduler. Writes and quota enforcement stay immediate.
export function visibleSync(read: () => Promise<unknown>, period: number) {
  let lastActivity = Date.now();
  let lastRead = lastActivity;
  let busy = false;
  const idle = 180_000;
  function check() {
    const now = Date.now();
    if (busy || document.hidden || navigator.onLine === false || now - lastRead < Math.min(10_000, period)) return;
    lastRead = now;
    busy = true;
    void read().catch(() => { /* Retry on the next visible check. */ }).finally(() => { busy = false; });
  }
  function resume(event: Event) {
    if (document.hidden) return;
    lastActivity = Date.now();
    if (event.type === "online") lastRead = -Infinity;
    check();
  }
  function activity() {
    lastActivity = Date.now();
    if (lastActivity - lastRead >= period) check();
  }
  const timer = setInterval(() => {
    if (Date.now() - lastActivity < idle && Date.now() - lastRead >= period) check();
  }, period);
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true };
  for (const event of ["focus", "online", "pageshow"]) window.addEventListener(event, resume, options);
  document.addEventListener("visibilitychange", resume, options);
  for (const event of ["pointerdown", "keydown", "scroll"])
    document.addEventListener(event, activity, { ...options, capture: true });
  return () => {
    clearInterval(timer);
    controller.abort();
  };
}
