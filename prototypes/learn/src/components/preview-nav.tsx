"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BookOpen, Bookmark, History, Menu, PanelLeftClose, PanelLeftOpen, Plus, ScanLine, Settings, UserRound, X } from "lucide-react";
import SolvePlotLogo from "@/components/solveplot-logo";
import { useMockAccount } from "@learn/mock/account-store";
import styles from "./preview-nav.module.css";

const STORAGE_KEY = "solveplot-preview-sidebar-collapsed";
const CHANGE_EVENT = "solveplot-preview-sidebar-change";
let memoryCollapsed = false;
function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(CHANGE_EVENT, callback); window.removeEventListener("storage", callback); };
}
function snapshot() {
  try { return localStorage.getItem(STORAGE_KEY) === "true"; } catch { return memoryCollapsed; }
}

const links = [
  { href: "/solve", label: "Solver", view: "solve", icon: ScanLine },
  { href: "/learn", label: "Learn", view: "learn", icon: BookOpen },
  { href: "/history", label: "History", view: "history", icon: History },
  { href: "/tricks", label: "Saved tricks", view: "tricks", icon: Bookmark },
  { href: "/settings", label: "Settings", view: "settings", icon: Settings },
];

/** Every workspace destination stays in this local mock. */
export default function PreviewNav() {
  const pathname = usePathname();
  const account = useMockAccount();
  const collapsed = useSyncExternalStore(subscribe, snapshot, () => false);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    else if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);

  function toggleSidebar() {
    memoryCollapsed = !collapsed;
    try { localStorage.setItem(STORAGE_KEY, String(memoryCollapsed)); } catch { /* Keep the in-memory preference. */ }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
  function sidebar(mobile = false) {
    return <>
      <div className={styles.brandRow}>
        <SolvePlotLogo variant="workspace" />
        <button type="button" className={`${mobile ? styles.iconButton : styles.collapse} iconControl`} aria-label={mobile ? "Close navigation" : collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={mobile ? () => setOpen(false) : toggleSidebar}>
          {mobile ? <X size={20} /> : collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>
      <Link href="/solve?new=1" className={`${styles.newProblem} wsNewProblem`} aria-label="New problem"><Plus size={19} /><span className={styles.navText}>New problem</span></Link>
      <nav className={styles.links} aria-label={mobile ? "Mobile workspace" : "Main navigation"}>
        {links.map(({ href, label, view, icon: Icon }) => <Link key={view} href={href} prefetch={false} data-section={view} aria-label={label} title={collapsed && !mobile ? label : undefined} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined} onClick={() => setOpen(false)}><Icon size={20} strokeWidth={1.8} /><span className={styles.navText}>{label}</span></Link>)}
      </nav>
      <Link href={account.signedIn ? "/profile" : "/login"} className={`${styles.profile} appProfile`} title={collapsed && !mobile ? account.signedIn ? "Your profile" : "Sign in" : undefined}>
        <span className={styles.avatar}><UserRound size={21} strokeWidth={1.6} /></span>
        <span className={styles.navText}><strong>{account.signedIn ? account.name : "Sign in"}</strong><small>{account.signedIn ? account.email : "Save your progress"}</small></span>
      </Link>
    </>;
  }
  return <div className={styles.root} data-sidebar-collapsed={collapsed}>
    <aside className={`${styles.sidebar}${collapsed ? ` ${styles.collapsed}` : ""}`} aria-label="Workspace sidebar">{sidebar()}</aside>
    <button ref={opener} type="button" className={`${styles.mobileMenu} wsMobileMenu`} aria-label="Open navigation" aria-expanded={open} aria-controls="preview-workspace-navigation" onClick={() => setOpen(true)}><Menu size={21} /></button>
    <dialog ref={dialog} id="preview-workspace-navigation" className={styles.mobileNavigation} aria-label="Workspace navigation" onClose={() => { setOpen(false); opener.current?.focus(); }} onClick={(event) => { if (event.target === event.currentTarget) setOpen(false); }}><div className={styles.mobileSidebar}>{sidebar(true)}</div></dialog>
  </div>;
}
