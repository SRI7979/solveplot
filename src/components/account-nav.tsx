"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BookOpenText, CalendarDays, MessagesSquare, ClipboardList, Menu, Plus, UserRound, X } from "lucide-react";
import { LearnIcon, QuestionBankIcon, SavedIcon, HistoryIcon, SolverIcon, SettingsIcon } from "@/components/product-icons";
import { NEW_PROBLEM_EVENT } from "@/lib/workspace-events";
import SolvePlotLogo from "./solveplot-logo";
import WorkspacePlaceholder from "./workspace-placeholder";
import styles from "./account-nav.module.css";
import { useWorkspaceAccount } from "./workspace-account-provider";
import { useGuestAuth } from "./guest-auth-provider";

type View = "vocab" | "study-planner" | "tutor" | "practice-tests" | "question-bank" | "solve" | "learn" | "history" | "tricks" | "settings" | "profile";
const STORAGE_KEY = "solveplot-sidebar-collapsed";
const CHANGE_EVENT = "solveplot-sidebar-change";
let memoryCollapsed = false;
function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
function snapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return memoryCollapsed;
  }
}
const links = [
  { href: "/solve", label: "Solver", view: "solve", icon: SolverIcon },
  { href: "/tutor", label: "SolvePlot Tutor", view: "tutor", icon: MessagesSquare },
  { href: "/study-planner", label: "Study planner", view: "study-planner", icon: CalendarDays },
  { href: "/question-bank", label: "Question bank", view: "question-bank", icon: QuestionBankIcon },
  { href: "/practice-tests", label: "Practice tests", view: "practice-tests", icon: ClipboardList },
  { href: "/learn", label: "Lessons", view: "learn", icon: LearnIcon },
  { href: "/vocab", label: "Vocab", view: "vocab", icon: BookOpenText },
  { href: "/history", label: "History", view: "history", icon: HistoryIcon },
  { href: "/tricks", label: "Saved tricks", view: "tricks", icon: SavedIcon },
  { href: "/settings", label: "Settings", view: "settings", icon: SettingsIcon },
] as const;

const sectionLabels: Partial<Record<View, string>> = {
  "question-bank": "Practice",
  learn: "Learn",
  history: "Review",
};

function NavigationPending({ onSettled }: { onSettled: () => void }) {
  const { pending } = useLinkStatus();
  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending) onSettled();
    wasPending.current = pending;
  }, [pending, onSettled]);
  return (
    <span
      hidden
      data-pending={pending || undefined}
      aria-hidden="true"
    />
  );
}

export default function AccountNav({
  email,
  avatarUrl,
  name,
  active,
  loading = false,
}: {
  email?: string;
  avatarUrl?: string;
  name?: string;
  active: View;
  loading?: boolean;
}) {
  const { account, rememberAccount } = useWorkspaceAccount();
  const { isGuest, requestSignIn } = useGuestAuth();
  useEffect(() => {
    if (!loading) rememberAccount({ email, name, avatarUrl, authenticated: !isGuest });
  }, [loading, email, name, avatarUrl, rememberAccount, isGuest]);
  const showGuest = loading ? account?.authenticated === false : isGuest;
  const displayAccount = loading ? account : { email, name, avatarUrl };
  const displayEmail = displayAccount?.email;
  const displayAvatar = displayAccount?.avatarUrl;
  const collapsed = useSyncExternalStore(subscribe, snapshot, () => false);
  const [open, setOpen] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [destination, setDestination] = useState<{
    href: string;
    label: string;
  } | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const displayName = displayAccount?.name || displayEmail?.split("@")[0] || "Your profile";
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    else if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);
  useEffect(() => {
    if (dialog.current?.open) dialog.current.close();
  }, [pathname]);
  function toggleSidebar() {
    memoryCollapsed = !collapsed;
    try {
      window.localStorage.setItem(STORAGE_KEY, String(memoryCollapsed));
    } catch {
      /* In-memory preference remains usable. */
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
  function close() {
    setOpen(false);
  }
  function sidebar(mobile = false) {
    return (
      <>
        <div className={styles.brandRow}>
          <SolvePlotLogo variant="workspace" />
          {mobile ? (
            <button
              type="button"
              className={`${styles.iconButton} iconControl`}
              aria-label="Close navigation"
              onClick={close}
            >
              <X size={20} />
            </button>
          ) : (
            <button
              type="button"
              className={`${styles.collapse} iconControl`}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              data-direction={collapsed ? "expand" : "collapse"}
              onClick={toggleSidebar}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect width="18" height="18" x="3" y="3" rx="2" />
                <path d="M9 3v18" />
                <path
                  className={styles.collapseArrow}
                  d={collapsed ? "m14 9 3 3-3 3" : "m16 15-3-3 3-3"}
                />
              </svg>
            </button>
          )}
        </div>
        <Link
          href="/solve?new=1"
          prefetch={null}
          className={`${styles.newProblem} wsNewProblem`}
          aria-label="New problem"
          title="New problem (N)"
          onClick={(event) => {
            close();
            if (active === "solve") {
              event.preventDefault();
              window.dispatchEvent(new Event(NEW_PROBLEM_EVENT));
            }
          }}
        >
          <Plus size={19} />
          <span className={styles.navText}>New problem</span>
        </Link>
        <nav
          className={styles.links}
          aria-label={mobile ? "Mobile workspace" : "Main navigation"}
        >
          {links.map(({ href, label, view, icon: Icon }) => (
            <Fragment key={href}>
              {sectionLabels[view] && <span className={styles.category}>{sectionLabels[view]}</span>}
              <Link
                href={href}
                prefetch={null}
                onNavigate={() => {
                  if (pathname !== href) setDestination({ href, label });
                }}
                onMouseEnter={() => router.prefetch(href)}
                onFocus={() => router.prefetch(href)}
                onTouchStart={() => router.prefetch(href)}
                data-section={view}
                aria-label={label}
                title={collapsed && !mobile ? label : undefined}
                aria-current={active === view ? "page" : undefined}
                onClick={close}
              >
                <Icon size={20} strokeWidth={1.8} />
                <span className={styles.navText}>{label}</span>
                <NavigationPending
                  onSettled={() =>
                    setDestination((current) =>
                      current?.href === href ? null : current,
                    )
                  }
                />
              </Link>
            </Fragment>
          ))}
        </nav>
        {showGuest ? <button
          type="button"
          className={`${styles.profile} appProfile`}
          title={collapsed && !mobile ? "Sign in" : undefined}
          onClick={() => { close(); requestSignIn("account", "/profile"); }}
        >
          <span className={styles.avatar}><UserRound size={21} strokeWidth={1.6} /></span>
          <span className={styles.navText}><strong>Sign in</strong><small>Save your progress</small></span>
        </button> : <Link
          href="/profile"
          prefetch={null}
          className={`${styles.profile} appProfile`}
          aria-label="Your profile"
          aria-current={active === "profile" ? "page" : undefined}
          onClick={close}
          title={collapsed && !mobile ? displayName : undefined}
        >
          <span className={styles.avatar}>
            {displayAvatar && !photoFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={displayAvatar}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setPhotoFailed(true)}
              />
            ) : (
              <UserRound size={21} strokeWidth={1.6} />
            )}
          </span>
          <span className={`${styles.navText}${loading && !account ? ` ${styles.profileSkeleton}` : ""}`}>
            <strong>{loading && !account ? "\u00a0" : displayName}</strong>
            <small>{loading && !account ? "\u00a0" : displayEmail || "Account settings"}</small>
          </span>
        </Link>}
      </>
    );
  }
  return (
    <div className={styles.root} data-sidebar-collapsed={collapsed}>
      {destination && (
        <div
          className={styles.destination}
        >
          <WorkspacePlaceholder title={destination.label} variant={links.find((item) => item.href === destination.href)?.view ?? "profile"} />
        </div>
      )}
      <aside
        className={`${styles.sidebar}${collapsed ? ` ${styles.collapsed}` : ""}`}
        aria-label="Workspace sidebar"
      >
        {sidebar()}
      </aside>
      <button
        type="button"
        className={`${styles.mobileMenu} wsMobileMenu`}
        ref={opener}
        aria-label="Open navigation"
        aria-expanded={open}
        aria-controls="mobile-workspace-navigation"
        onClick={() => setOpen(true)}
      >
        <Menu size={21} />
      </button>
      <dialog
        id="mobile-workspace-navigation"
        ref={dialog}
        className={styles.mobileNavigation}
        aria-label="Workspace navigation"
        onClose={() => {
          setOpen(false);
          opener.current?.focus();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        <div className={styles.mobileSidebar}>{sidebar(true)}</div>
      </dialog>
    </div>
  );
}
