"use client";
import { useEffect, useState, type ReactNode } from "react";
import { restoreTests, followStudy } from "@/lib/study-sync";

export function TestSync({
  user,
  children,
  catalog = false,
}: {
  user?: string;
  children: ReactNode;
  catalog?: boolean;
}) {
  const [ready, setReady] = useState("");
  useEffect(() => {
    if (!user) return;
    let current = true;
    let stop: (() => void) | undefined;
    void restoreTests(user).then(() => {
      if (current) {
        setReady(user);
        if (catalog) stop = followStudy("user:" + user, false);
      }
    });
    return () => {
      current = false;
      stop?.();
    };
  }, [user, catalog]);
  return !user || ready === user ? (
    children
  ) : (
    <div role="status">Loading practice tests…</div>
  );
}
