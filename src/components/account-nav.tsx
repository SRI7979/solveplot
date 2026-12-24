"use client";

import { ChevronDown } from "lucide-react";
import { routeFeature } from "@/lib/billing/preview-gates";
import { PlanBadge } from "./plan-badge";
import { PreviewLink } from "./plan-simulation";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  CircleArrowUp,
  Zap,
  Swords,
  NotebookText,
  ChartNoAxesColumn,
  Bookmark,
  BookOpenText,
  CalendarDays,
  MessagesSquare,
  ClipboardList,
  Menu,
  Plus,
  UserRound,
  X,
} from "lucide-react";
import {
  LearnIcon,
  QuestionBankIcon,
  SavedIcon,
  HistoryIcon,
  SolverIcon,
  SettingsIcon,
} from "@/components/product-icons";
import { DEFAULT_AUTH_DESTINATION } from "@/lib/auth-redirect";
import { NEW_PROBLEM_EVENT } from "@/lib/workspace-events";
import SolvePlotLogo from "./solveplot-logo";
import WorkspacePlaceholder from "./workspace-placeholder";
import styles from "./account-nav.module.css";
import { useWorkspaceAccount } from "./workspace-account-provider";
import { useGuestAuth } from "./guest-auth-provider";

type View =
  | "plans"
  | "rush"
  | "challenge"
  | "analysis"
  | "mistakes"
  | "sheets"
  | "vocab"
  | "study-planner"
  | "tutor"
  | "practice-tests"
  | "question-bank"
  | "solve"
  | "learn"
  | "history"
  | "tricks"
  | "settings"
  | "profile";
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
const sections = [
  {
    name: "Study",
    items: [
      { href: "/tutor", label: "SolvePlot Tutor", view: "tutor", icon: MessagesSquare },
      { href: "/solve", label: "Solver", view: "solve", icon: SolverIcon },
      { href: "/study-planner", label: "Study planner", view: "study-planner", icon: CalendarDays },
    ],
  },
  {
    name: "Practice",
    items: [
      { href: "/question-bank", label: "Question bank", view: "question-bank", icon: QuestionBankIcon },
      { href: "/practice-tests", label: "Practice tests", view: "practice-tests", icon: ClipboardList },
      { href: "/study/rush", label: "Question rush", view: "rush", icon: Zap },
      { href: "/study/challenge", label: "Challenge bank", view: "challenge", icon: Swords },
    ],
  },
  {
    name: "Learn",
    items: [
      { href: "/learn", label: "Lessons", view: "learn", icon: LearnIcon },
      { href: "/vocab", label: "Vocab", view: "vocab", icon: BookOpenText },
      { href: "/study/sheets", label: "Cheat sheets", view: "sheets", icon: NotebookText },
    ],
  },
  {
    name: "Review",
    items: [
      { href: "/study/analysis", label: "Practice analysis", view: "analysis", icon: ChartNoAxesColumn },
      { href: "/study/mistakes", label: "Mistake notebook", view: "mistakes", icon: Bookmark },
      { href: "/history", label: "History", view: "history", icon: HistoryIcon },
      { href: "/tricks", label: "Saved tricks", view: "tricks", icon: SavedIcon },
    ],
  },
  { name: "", items: [{ href: "/settings", label: "Settings", view: "settings", icon: SettingsIcon }] },
] as const;
const links = sections.flatMap(({ items }) => [...items]);
const FOLDED = "solveplot-sidebar-folded-v1";
let fallback = 0;
function foldedGroups() {
  try {
    return Number(localStorage.getItem(FOLDED)) || 0;
  } catch {
    return fallback;
  }
}
function toggleGroup(index: number) {
  fallback = foldedGroups() ^ (1 << index);
  try {
    localStorage.setItem(FOLDED, String(fallback));
  } catch {
    /* use memory */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function NavigationPending({ onSettled }: { onSettled: () => void }) {
  const { pending } = useLinkStatus();
  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending) onSettled();
    wasPending.current = pending;
  }, [pending, onSettled]);
  return <span hidden data-pending={pending || undefined} aria-hidden="true" />;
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
  const folded = useSyncExternalStore(subscribe, foldedGroups, () => 0);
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
  const mainNav = useRef<HTMLElement>(null);
  const mobileNav = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const displayName = displayAccount?.name || displayEmail?.split("@")[0] || "Your profile";
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    else if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);
  useEffect(() => {
    if (dialog.current?.open) dialog.current.close();
  }, [pathname]);
  useEffect(() => {
    const nav = open ? mobileNav.current : mainNav.current;
    const link = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !link) return;
    const bottom = link.getBoundingClientRect().bottom - nav.getBoundingClientRect().bottom;
    if (bottom > 0) nav.scrollTop += bottom + 12;
  }, [active, open]);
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
                <path className={styles.collapseArrow} d={collapsed ? "m14 9 3 3-3 3" : "m16 15-3-3 3-3"} />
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
          ref={mobile ? mobileNav : mainNav}
          className={styles.links}
          aria-label={mobile ? "Mobile workspace" : "Main navigation"}
        >
          {sections.map(({ name: group, items }, index) => {
            const compact = collapsed && !mobile;
            const expanded = compact || !group || !(folded & (1 << index));
            return (
              <Fragment key={group}>
                {group && !compact && (
                  <button
                    type="button"
                    className={styles.category}
                    aria-expanded={expanded}
                    onClick={() => toggleGroup(index)}
                  >
                    {group}
                    <ChevronDown size={14} aria-hidden="true" />
                  </button>
                )}
                {expanded &&
                  items.map(({ href, label, view, icon: Icon }) => (
                    <Link
                      key={href}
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
                      {!compact && <PlanBadge feature={routeFeature(href)} />}
                      <NavigationPending
                        onSettled={() => setDestination((current) => (current?.href === href ? null : current))}
                      />
                    </Link>
                  ))}
              </Fragment>
            );
          })}
        </nav>
        {process.env.NODE_ENV === "development" && (
          <PreviewLink collapsed={!mobile && collapsed} close={close} />
        )}
        {(process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_PAID_PLANS==="1") && (
          <div className={styles.offer}>
            <Link
              href="/plans"
              aria-current={active === "plans" ? "page" : undefined}
              onClick={close}
              className={styles.upgrade}
              title="Plans and billing"
              aria-label="Plans and billing"
            >
              <CircleArrowUp size={21} strokeWidth={2.5} />
              <span className={styles.navText}>Upgrade</span>
              {process.env.NODE_ENV==="development" && <strong className={styles.navText}>50% off</strong>}
            </Link>
          </div>
        )}
        {showGuest ? (
          <button
            type="button"
            className={`${styles.profile} appProfile`}
            title={collapsed && !mobile ? "Sign in" : undefined}
            onClick={() => {
              close();
              requestSignIn("account", DEFAULT_AUTH_DESTINATION);
            }}
          >
            <span className={styles.avatar}>
              <UserRound size={21} strokeWidth={1.6} />
            </span>
            <span className={styles.navText}>
              <strong>Sign in</strong>
              <small>Save your progress</small>
            </span>
          </button>
        ) : (
          <Link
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
          </Link>
        )}
      </>
    );
  }
  return (
    <div className={styles.root} data-sidebar-collapsed={collapsed}>
      {destination && (
        <div className={styles.destination}>
          <WorkspacePlaceholder
            title={destination.label}
            variant={links.find((item) => item.href === destination.href)?.view ?? "profile"}
          />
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
