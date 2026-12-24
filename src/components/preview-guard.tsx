"use client";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import GrantUnlock from "@/app/plans/grant-unlock";
import { X, ArrowUpCircle } from "lucide-react";
import { StudyBuddy } from "./study/study-buddy";
import { gateEvent, type RequestGate } from "./preview-actions";
import {
  refreshAccess,
  activePreview,
  syncFilePreview,
  usePreview,
  saveSample,
  localPreview,
} from "./plan-simulation";
import { tools, routeFeature, limit, locked } from "@/lib/billing/preview-gates";
import { offers } from "@/lib/billing/offers";
import { advance, names, nextMonth, type Sample } from "@/lib/billing/simulation";
import s from "@/app/plans/limits.module.css";

function remaining(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  if (seconds < 60) return seconds + "s";
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return minutes + " min";
  return Math.floor(minutes / 60) + "h" + (minutes % 60 ? " " + (minutes % 60) + "m" : "");
}
function Popup({
  state,
  request,
  close,
}: {
  state: Sample;
  request: RequestGate;
  close: (upgraded?: boolean) => void;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [now, tick] = useState(() => Date.now());
  const reason =
    "kind" in request
      ? limit(state, request.kind, now)
      : locked(state, request.feature)
        ? request
        : undefined;
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => {
      clearInterval(timer);
      el.close();
    };
  }, []);
  useEffect(() => {
    if (!reason) close();
  }, [reason, close]);
  if (!reason) return <dialog ref={ref} />;
  const feature = reason.feature;
  const metric = "metric" in reason ? reason.metric : null;
  const target = feature
    ? tools[feature][0]
    : state.plan === "free"
      ? "plus"
      : state.plan === "plus"
        ? "monthly"
        : null;
  const title = feature
    ? tools[feature][1]
    : metric === "rate"
      ? "Give Tutor a moment"
      : metric === "solves"
        ? "Daily solve limit reached"
        : metric === "advanced"
          ? "Advanced messages used up"
          : "Your next Tutor message";
  const detail = feature
    ? tools[feature][2]
    : metric === "rate"
      ? "Please wait a moment before sending your next message."
      : metric === "advanced"
        ? "Switch to standard Tutor to keep chatting."
        : target === "plus"
          ? "Plus includes 35 solves and 100 Tutor messages per day."
          : target === "monthly"
            ? "Pro includes 100 daily solves and unlimited Tutor messages."
            : "You can still practice in the question bank.";
  function upgrade() {
    if (!localPreview()) {
      router.push("/plans");
      return;
    }
    if (
      target &&
      saveSample({ ...state, plan: target, next: undefined, parent: false, until: nextMonth(Date.now()) })
    )
      close(true);
  }
  return (
    <div className={s.demo}>
      <dialog
        ref={ref}
        className={s.dialog}
        aria-labelledby="preview-title"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        data-mode={target === "monthly" ? "advanced" : "solver"}
      >
        <div className={s.sky}>
          <StudyBuddy className={s.buddy} pose={metric === "solves" ? "solve" : "tip"} />
          <button aria-label="Close" className={s.close} onClick={() => close()}>
            <X />
          </button>
        </div>
        <div className={s.body}>
          <strong className={s.label}>
            {names[state.plan]}{localPreview() ? " preview" : ""},{" "}
            {target ? (feature ? "Included in " : "Higher limits with ") + names[target] : "Usage limit"}
          </strong>
          <h2
            id="preview-title"
            style={{ fontSize: "clamp(22px, 5vw, 28px)", fontWeight: 750, lineHeight: 1.2 }}
          >
            {title}
          </h2>
          <p>{detail}</p>
          <div className={s.meter}>
            {"reset" in reason && reason.reset && (
              <div>Next available in {remaining(reason.reset - now)}</div>
            )}
            {localPreview()
              ? "Developer preview only. No charge."
              : "Compare plans before choosing an upgrade."}
          </div>
          {target && (
            <button className={s.primary} onClick={upgrade}>
              <ArrowUpCircle />
              Upgrade to {names[target]} for {target === "plus" ? "$1.99" : "$4.99"}/mo
            </button>
          )}
          {localPreview() && (
            <footer style={{ marginTop: 20 }}>
              <button
                onClick={() => {
                  if (saveSample(null)) close(true);
                }}
              >
                End preview
              </button>
            </footer>
          )}
        </div>
      </dialog>
    </div>
  );
}
// Local storage is unavailable during SSR. Hold gated screens until the
// client can mount their controls with the correct preview permissions.
const subscribeOnce = () => () => {};
export default function PreviewGuard({ children }: { children: ReactNode }) {
  const state = usePreview(),
    path = usePathname(),
    query = useSearchParams(),
    router = useRouter();
  const [pending, set] = useState<{ path: string; request: RequestGate; destination?: string }>();
  const [loaded, loadedSet] = useState(process.env.NODE_ENV !== "production");
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    function refreshLive() {
      void refreshAccess()
        .catch(() => {})
        .finally(() => loadedSet(true));
    }
    refreshLive();
    window.addEventListener("focus", refreshLive);
    function refreshVisible() {
      if (!document.hidden) refreshLive();
    }
    window.addEventListener("online", refreshVisible);
    window.addEventListener("pageshow", refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    const timer = setInterval(refreshVisible, path === "/solve" || path === "/tutor" ? 15000 : 60000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refreshLive);
      window.removeEventListener("online", refreshVisible);
      window.removeEventListener("pageshow", refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [path]);
  // Apply scheduled downgrades and pass expiry even if Settings isn't open.
  useEffect(() => {
    if (!state?.until) return;
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      const current = activePreview();
      if (!current?.until) return;
      const remaining = current.until - Date.now();
      if (remaining <= 0) {
        if (localPreview()) saveSample(advance(current, offers(), current.until));
        else void refreshAccess().catch(() => {});
        return;
      }
      timer = setTimeout(refresh, Math.min(remaining, 86400000));
    }
    refresh();
    window.addEventListener("pageshow", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [state?.until]);
  useEffect(() => {
    syncFilePreview();
    if (!state) return;
    function handle(e: Event) {
      set({ path, request: (e as CustomEvent<RequestGate>).detail });
    }
    function click(e: MouseEvent) {
      const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!link) return;
      const url = new URL(link.getAttribute("href")!, location.href);
      const feature = url.origin === location.origin && routeFeature(url.pathname, url.searchParams);
      if (feature && locked(state, feature)) {
        set({ path, request: { feature }, destination: url.pathname + url.search + url.hash });
        e.preventDefault();
        e.stopPropagation();
      }
    }
    window.addEventListener(gateEvent, handle);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener(gateEvent, handle);
      document.removeEventListener("click", click, true);
    };
  }, [path, state]);
  const feature = routeFeature(path, query);
  const ready = useSyncExternalStore(
    subscribeOnce,
    () => true,
    () => false,
  );
  if (
    (!ready || !loaded) &&
    (feature ||
      path.startsWith("/study/") ||
      ["/learn", "/vocab", "/study-planner", "/practice-tests", "/settings/subscription"].includes(path))
  ) {
    return <main aria-busy="true" aria-label="Loading study tools" />;
  }
  const denied = feature && locked(state, feature);
  const request = denied ? { feature } : pending?.path === path ? pending.request : null;
  return (
    <>
      {state?.unlockId && state.plan !== "free" && !path.startsWith("/plans/checkout") && (
        <GrantUnlock date={state.date} until={state.until} key={state.unlockId} id={state.unlockId} plan={state.plan} note={state.giftNote} gifted={state.gifted ?? true} />
      )}
      {denied ? (
        <main style={{ padding: "10vh 6vw" }}>
          <h1>{tools[feature][1]}</h1>
          <a href="/plans">Compare plans</a>
        </main>
      ) : (
        children
      )}
      {state && request && (
        <Popup
          key={path + state.plan}
          state={state}
          request={request}
          close={(upgraded) => {
            set(undefined);
            if (upgraded && !denied && pending?.destination) router.push(pending.destination);
            if (denied && feature === "sheets") router.replace("/study/sheets");
            else if (denied && !upgraded)
              router.replace(
                feature === "lessons" || feature === "finals"
                  ? "/learn"
                  : feature === "tests"
                    ? "/practice-tests"
                    : localPreview()
                      ? "/settings/subscription"
                      : "/tutor",
              );
          }}
        />
      )}
    </>
  );
}
