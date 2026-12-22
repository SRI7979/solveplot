"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import posthog from "posthog-js";

type WorkspaceAccount = { email?: string; name?: string; avatarUrl?: string; authenticated: boolean };
type IdentifiedUser = { id: string; email?: string; name?: string };
const posthogConfigured = Boolean(
  process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST,
);
const AccountContext = createContext<{
  account: WorkspaceAccount | null;
  rememberAccount: (account: WorkspaceAccount) => void;
}>({ account: null, rememberAccount: () => {} });

/** Keep verified display metadata visible while a workspace route streams. */
export default function WorkspaceAccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<WorkspaceAccount | null>(null);
  const pathname = usePathname();
  const rememberAccount = useCallback((next: WorkspaceAccount) => {
    setAccount((current) =>
      current?.email === next.email && current?.name === next.name && current?.avatarUrl === next.avatarUrl && current?.authenticated === next.authenticated
        ? current
        : next,
    );
  }, []);
  if (account && !/^\/(solve|learn|history|tricks|settings|profile)(\/|$)/.test(pathname)) {
    setAccount(null);
  }
  return <AccountContext.Provider value={{ account, rememberAccount }}>{children}</AccountContext.Provider>;
}

export const useWorkspaceAccount = () => useContext(AccountContext);

/** Keeps browser analytics associated with the server-verified Supabase user. */
export function PostHogUserIdentity({ user }: { user: IdentifiedUser | null }) {
  const previousUserId = useRef<string | null>(null);

  useEffect(() => {
    if (!posthogConfigured) return;

    if (!user) {
      if (previousUserId.current) posthog.reset();
      previousUserId.current = null;
      return;
    }

    if (previousUserId.current && previousUserId.current !== user.id) {
      posthog.reset();
    }

    posthog.identify(user.id, {
      ...(user.email ? { email: user.email } : {}),
      ...(user.name ? { name: user.name } : {}),
    });
    previousUserId.current = user.id;
  }, [user]);

  return null;
}

export function PostHogSignOutForm({ action }: { action: (formData: FormData) => void | Promise<void> }) {
  return (
    <form action={action} onSubmit={() => { if (posthogConfigured) posthog.reset(); }}>
      <button type="submit" className="secondaryButton">
        Sign out
      </button>
    </form>
  );
}
