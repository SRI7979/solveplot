"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export type Turn = { question: string; title: string; answer?: string; explanation: string };
export type Chat = { id: string; revision: string; english?: string; turns: Turn[] };
type Entry = Pick<Chat, "id" | "revision"> & { title: string };
export type Problem = { message: string; retry?: () => void; action?: string };

export async function transfer(scope: string, body?: object, id?: string, offset = 0, known?: string) {
  const response = await fetch(
    "/api/tutor/chats" +
      (id
        ? "?id=" + encodeURIComponent(id) + (known ? "&known=" + encodeURIComponent(known) : "")
        : offset
          ? "?offset=" + offset
          : ""),
    {
      method: body ? "POST" : "GET",
      cache: "no-store",
      headers: { "x-chat-scope": scope, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  if (!response.ok) throw response.status;
  return response.json();
}

export function useChats(scope: string, historyOpen: boolean, notify: (problem: Problem) => void) {
  const guest = scope === "guest";
  const [recent, setRecent] = useState<Entry[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(!guest);
  const memory = useRef(new Map<string, Chat>());
  const generation = useRef(0);
  const refresh = useCallback(
    async (silent: boolean | Event = false) => {
      if (guest) return;
      const version = ++generation.current;
      try {
        const entries: Entry[] = [];
        for (let offset = 0; ; offset += 100) {
          const page: Entry[] = await transfer(scope, undefined, undefined, offset);
          if (version !== generation.current) return;
          entries.push(...page);
          if (page.length < 100) break;
        }
        if (generation.current === version)
          setRecent([...new Map(entries.map((entry) => [entry.id, entry])).values()]);
      } catch {
        if (generation.current === version && silent !== true)
          notify({ message: "Couldn’t load chat history. Reopen History to try again." });
      } finally {
        if (generation.current === version) setLoading(false);
      }
    },
    [guest, scope, notify],
  );

  useEffect(() => {
    if (guest) return;
    let disposed = false;
    // Only import the old key belonging to this verified user. Never import guest data.
    async function migrate() {
      const key = "solveplot:" + scope + ":study-v1:tutor-chats";
      try {
        let original;
        try {
          original = localStorage.getItem(key);
        } catch {
          // A browser that blocks local storage can still use account history.
          return;
        }
        if (!original) return;
        const rows: Chat[] = JSON.parse(original);
        if (!Array.isArray(rows)) return;
        let complete = true;
        for (const row of rows.reverse()) {
          if (disposed) return;
          try {
            await transfer(scope, { ...row, action: "import", revision: crypto.randomUUID() });
          } catch (status) {
            // A malformed or oversized entry shouldn't block other conversations.
            if (status !== 400 && status !== 413) return;
            complete = false;
          }
        }
        if (complete && localStorage.getItem(key) === original) localStorage.removeItem(key);
        if (!disposed) await refresh(true);
      } catch {
        // Keep the original for a quiet retry the next time Tutor opens.
        return;
      }
    }
    void migrate();
    return () => {
      disposed = true;
    };
  }, [guest, scope, refresh]);

  useEffect(() => {
    if (!historyOpen || guest) return;
    const initial = window.setTimeout(refresh, 0);
    const timer = setInterval(() => refresh(true), 10000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      clearTimeout(initial);
    };
  }, [historyOpen, guest, refresh]);

  async function read(entry: Entry) {
    if (guest) return memory.current.get(entry.id);
    setSyncing(true);
    try {
      return (await transfer(scope, undefined, entry.id)) as Chat;
    } catch {
      notify({ message: "Couldn’t open this conversation. Refresh History and try again." });
      void refresh();
    } finally {
      setSyncing(false);
    }
  }

  async function save(chat: Chat, base: string | undefined, done: (saved: Chat) => void) {
    setSyncing(true);
    try {
      if (guest) {
        memory.current.delete(chat.id);
        memory.current.set(chat.id, chat);
        if (memory.current.size > 30) memory.current.delete([...memory.current.keys()][0]);
      } else await transfer(scope, { ...chat, base, action: "save" });
      generation.current++;
      setLoading(false);
      done(chat);
      setRecent((rows) =>
        [
          { id: chat.id, revision: chat.revision, title: chat.turns[0].question },
          ...rows.filter((r) => r.id !== chat.id),
        ].slice(0, guest ? 30 : undefined),
      );
    } catch (status) {
      if (status === 413) {
        notify({
          message: "This conversation is too long to sync. Start a new chat to keep saving replies.",
        });
        return;
      }
      notify(
        status === 409
          ? {
              message:
                "This chat changed on another device. Save this version separately or reopen History for the latest one.",
              action: "Save as new chat",
              retry: () =>
                save({ ...chat, id: crypto.randomUUID(), revision: crypto.randomUUID() }, undefined, done),
            }
          : {
              message:
                status === 401
                  ? "Your account changed. Sign back in to save this chat."
                  : "This reply hasn’t synced yet. Keep this page open and try again.",
              retry: () => save(chat, base, done),
            },
      );
    } finally {
      setSyncing(false);
    }
  }

  async function erase(entry: Entry) {
    setSyncing(true);
    try {
      if (guest) memory.current.delete(entry.id);
      else await transfer(scope, { action: "delete", id: entry.id, revision: entry.revision });
      generation.current++;
      setRecent((rows) => rows.filter((r) => r.id !== entry.id));
      return true;
    } catch {
      notify({ message: "Couldn’t delete this chat. Check the latest version in History and try again." });
      void refresh();
      return false;
    } finally {
      setSyncing(false);
    }
  }
  return { recent, read, save, erase, syncing, loading };
}
