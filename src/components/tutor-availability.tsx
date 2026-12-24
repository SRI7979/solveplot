"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Brain, Check, LockKeyhole, TimerReset, X, CloudOff } from "lucide-react";
import { caps } from "@/lib/billing/simulation";
import { limit } from "@/lib/billing/preview-gates";
import { usePreview, refreshAccess } from "./plan-simulation";
import { blockFeature } from "./preview-actions";
import styles from "./tutor-availability.module.css";

export function useTutorAvailability() {
  const state = usePreview();
  const [now, setNow] = useState(() => Date.now());
  const basic = state && !state.slots ? limit(state, "replies", now) : undefined;
  const premium = state && !state.slots ? limit(state, "advanced", now) : undefined;
  const daily = state?.slots?.daily ?? (basic?.metric === "replies" ? basic.reset : 0);
  const rate = state?.slots?.rate ?? (basic?.metric === "rate" ? basic.reset : 0);
  const advanced = state?.slots?.advanced ?? (premium?.metric === "advanced" ? premium.reset : 0);
  const reset = Math.max(daily, rate);
  const next = Math.min(reset > now ? reset : Infinity, advanced > now ? advanced : Infinity);
  useEffect(() => {
    if (!Number.isFinite(next)) return;
    const timer = setTimeout(
      () => {
        setNow(Date.now());
        void refreshAccess().catch(() => {});
      },
      Math.max(0, next - Date.now() + 50),
    );
    return () => clearTimeout(timer);
  }, [next]);
  return {
    lock:
      reset > now ? { reset, short: rate > daily, allowance: state ? caps(state.plan).replies : null } : null,
    advancedAllowance: state ? caps(state.plan).advanced : 0,
    advancedReset: advanced > now ? advanced : 0,
    enabled: !!state,
    eligible: !!state && state.plan !== "free",
  };
}

export function useSolverAvailability() {
  const state = usePreview();
  const [now, tick] = useState(() => Date.now());
  const [fallback, setFallback] = useState(0);
  const local = state && !state.slots ? limit(state, "solves", now) : undefined;
  const reset = state?.slots?.solves ?? (state?.slots ? 0 : local?.metric === "solves" ? local.reset : fallback);
  useEffect(() => {
    if (reset <= now) return;
    const timer = setTimeout(
      () => {
        tick(Date.now());
        void refreshAccess().catch(() => {});
      },
      Math.max(0, reset - Date.now() + 50),
    );
    return () => clearTimeout(timer);
  }, [reset, now]);
  return {
    solveLock:
      reset > now ? { reset, solver: true, allowance: state ? caps(state.plan).solves : null } : null,
    setFallback,
  };
}

type WindowInfo = { solver?: boolean; reset: number; short?: boolean; allowance: number | null };

// Preserve the real draft and take obscured controls out of the keyboard and accessibility trees.
export function TutorInput({ lock, children }: { lock: WindowInfo | null; children: ReactNode }) {
  return (
    <div className={lock ? styles.frost : styles.clear}>
      <div inert={!!lock} className={styles.under}>
        {children}
      </div>
      {lock && <TutorLock {...lock} />}
    </div>
  );
}

export function TutorLock({
  reset,
  short,
  solver,
  allowance,
  advanced = false,
}: WindowInfo & { advanced?: boolean }) {
  const [now, tick] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = Math.max(0, reset - now);
  const seconds = Math.ceil(left / 1000);
  const time = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
  const percent = Math.max(0, 100 - left / (short ? 600 : 864000));
  const label = solver ? "Next solve in" : advanced ? "Available in" : "Next message in";
  const usage = solver
    ? allowance
      ? allowance + " of " + allowance + (allowance === 1 ? " daily solve used" : " daily solves used")
      : "Solver"
    : short || !allowance
      ? "Quick pause"
      : allowance + " of " + allowance + (advanced ? " Advanced messages used" : " daily messages used");
  return (
    <div className={styles.lock} data-advanced={advanced}>
      <span className={styles.seal}>
        <LockKeyhole size={21} />
      </span>
      <div className={styles.meter}>
        <div className={styles.caption}>
          <strong>{usage}</strong>
          <span role="timer" aria-label={label + " " + time}>
            <TimerReset size={15} /> <span>{label}</span> <time>{time}</time>
          </span>
        </div>
        <div
          className={styles.track}
          role="progressbar"
          aria-label={
            solver
              ? "Time until next solve"
              : advanced
                ? "Time until Advanced returns"
                : "Time until next message"
          }
          aria-valuenow={Math.floor(percent)}
        >
          <div style={{ width: percent + "%" }} />
        </div>
      </div>
    </div>
  );
}

export function BrainButton({
  active,
  disabled,
  reset,
  allowance,
  onChange,
}: {
  active: boolean;
  disabled: boolean;
  reset: number;
  allowance: number;
  onChange: (value: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!group.current?.contains(e.target as Node)) setOpen(false);
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <div className={styles.group} ref={group}>
      {!!reset && open && (
        <div className={styles.pop} id="advanced-timer" role="region" aria-label="Advanced availability">
          <TutorLock reset={reset} allowance={allowance} advanced />
          <span>Standard Tutor is still available.</span>
        </div>
      )}
      <button
        type="button"
        className={styles.brain}
        ref={button}
        disabled={disabled}
        aria-pressed={reset ? undefined : active}
        aria-expanded={reset ? open : undefined}
        aria-controls={reset && open ? "advanced-timer" : undefined}
        aria-label={reset ? "Advanced locked, show countdown" : "Advanced"}
        onClick={() => {
          if (reset) {
            setOpen(!open);
            return;
          }
          if (active || !blockFeature("advanced")) onChange(!active);
        }}
      >
        <span>
          <Brain size={20} />
          {!!reset && <LockKeyhole size={14} />}
        </span>
        Advanced {active && <Check size={15} />}
      </button>
    </div>
  );
}

export function TutorNotice({
  children,
  close,
  retry,
  action = "Try again",
}: {
  children: ReactNode;
  close: () => void;
  action?: string;
  retry?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog className={styles.notice} ref={ref} onCancel={close} aria-label="Tutor notice">
      <button type="button" aria-label="Close" onClick={close}>
        <X size={18} />
      </button>
      <CloudOff size={25} />
      <p role="alert">{children}</p>
      {retry && (
        <button
          type="button"
          onClick={() => {
            close();
            retry();
          }}
        >
          {action}
        </button>
      )}
    </dialog>
  );
}
