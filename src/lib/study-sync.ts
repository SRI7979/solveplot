import { visibleSync } from "./visible-sync";
type Doc = { name: string; body: string | null; revision: string };
type Value = Record<string, unknown>;
function record(x: unknown): x is Value {
  return !!x && typeof x === "object" && !Array.isArray(x);
}
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

// Merge independent edits since this browser's last acknowledged snapshot.
export function reconcile(
  name: string,
  base: unknown,
  local: unknown,
  remote: unknown,
): unknown {
  if (same(local, base) || same(local, remote)) return remote;
  if (same(remote, base) || remote === undefined) return local;
  if (local === undefined) return remote;
  if (Array.isArray(local) && Array.isArray(remote)) {
    const key = (x: unknown) =>
      record(x) ? JSON.stringify([x.id, x.at, x.key]) : JSON.stringify(x);
    const index = (xs: unknown[]) => new Map(xs.map((x) => [key(x), x]));
    const old = index(Array.isArray(base) ? base : []),
      a = index(local),
      b = index(remote);
    const items = [...new Set([...a.keys(), ...b.keys()])]
      .filter((k) => !old.has(k) || (a.has(k) && b.has(k)))
      .map((k) =>
        a.has(k) && (!b.has(k) || (old.has(k) && !same(old.get(k), a.get(k))))
          ? a.get(k)
          : b.get(k),
      );
    if (name.endsWith("practice-log") || name.includes(":scores-"))
      items.sort((a, b) =>
        String((b as Value).at).localeCompare(String((a as Value).at)),
      );
    return items;
  }
  if (record(local) && record(remote)) {
    if (
      name.includes("dec-2026:v1:") &&
      !name.startsWith("solveplot-annotations")
    ) {
      if (local.deadline !== remote.deadline)
        return Number(local.deadline) > Number(remote.deadline)
          ? local
          : remote;
      if (remote.finished) return remote;
      if (!base && !local.finished) return remote;
      return {
        ...remote,
        ...local,
        answers: reconcile(
          "answers",
          record(base) ? base.answers : undefined,
          local.answers,
          remote.answers,
        ),
      };
    }
    if (
      name.endsWith(":plan") &&
      same(local.settings, remote.settings) &&
      local.start === remote.start
    )
      return {
        ...remote,
        done: reconcile(
          "done",
          record(base) ? base.done : undefined,
          local.done,
          remote.done,
        ),
      };
    if (
      name.endsWith(":plan") ||
      name.startsWith("solveplot-question-bank-session")
    )
      return base === undefined ? remote : local;
    const old = record(base) ? base : {};
    const result = { ...remote };
    for (const k of new Set([...Object.keys(old), ...Object.keys(local)])) {
      if (
        same(old[k], local[k]) ||
        (base === undefined && Object.hasOwn(remote, k))
      )
        continue;
      if (!Object.hasOwn(local, k)) delete result[k];
      else
        Object.defineProperty(result, k, {
          value: local[k],
          enumerable: true,
          configurable: true,
          writable: true,
        });
    }
    return result;
  }
  return base === undefined ? remote : local;
}

const jobs = new Map<string, Promise<void>>();
const pending = new Set<string>();
const cacheKey = (name: string) => "synced-v1:" + name;
export function allowed(user: string, name: string) {
  return (
    name.startsWith("solveplot:user:" + user + ":study-v1:") ||
    name === "solveplot-question-bank-session-v1:user:" + user ||
    [
      "solveplot:dec-2026:v1:",
      "solveplot:practice:v1:",
      "solveplot-annotations:solveplot:dec-2026:v1:",
      "solveplot-annotations:prediction:",
    ].some((p) => name.startsWith(p + user + ":"))
  );
}
async function request(user: string, params: object) {
  const body = JSON.stringify({ user, ...params });
  const res = await fetch("/api/study", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: body.length < 12000,
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error("Study sync " + res.status);
  return res.json();
}
async function transfer(user: string) {
  const response = await fetch("/api/study", {
    headers: { "X-SolvePlot-Account": user },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Study sync " + response.status);
  const docs: Doc[] = await response.json();
  const cloud = new Map(docs.map((d) => [d.name, d]));
  const names = new Set([...cloud.keys(), ...Object.keys(localStorage)]);
  for (const name of names) {
    if (!allowed(user, name)) continue;
    try {
      const remote = cloud.get(name);
      const raw = localStorage.getItem(name);
      const cached = localStorage.getItem(cacheKey(name));
      const base: Doc | null = cached ? JSON.parse(cached) : null;
      if (remote && base?.revision === remote.revision && raw === base.body)
        continue;
      const parse = (x?: string | null) =>
        x == null ? undefined : JSON.parse(x);
      const merged =
        remote && remote.revision !== base?.revision
          ? remote.body === null && raw === base?.body
            ? null
            : !base && remote.body === null
              ? null
              : base && raw === null && base.body !== null
                ? null
                : (JSON.stringify(
                    reconcile(
                      name,
                      parse(base?.body),
                      parse(raw),
                      parse(remote.body),
                    ),
                  ) ?? null)
          : raw;
      let revision = remote?.revision;
      if (merged !== (remote?.body ?? null)) {
        const saved = await request(user, {
          name,
          body: merged,
          revision: revision ?? null,
        });
        revision = saved.revision;
      }
      if (localStorage.getItem(cacheKey(name)) !== cached) continue;
      if (raw !== merged && localStorage.getItem(name) === raw) {
        if (merged === null) localStorage.removeItem(name);
        else localStorage.setItem(name, merged);
        window.dispatchEvent(new Event("study-data"));
      }
      localStorage.setItem(
        cacheKey(name),
        JSON.stringify({ body: merged, revision }),
      );
    } catch (error) {
      if (String(error).includes("409")) pending.add(user);
    }
  }
}
export function syncStudy(user: string) {
  if (!/^[a-f0-9-]{36}$/i.test(user)) return Promise.resolve();
  const existing = jobs.get(user);
  if (existing) {
    pending.add(user);
    return existing;
  }
  const job = transfer(user)
    .catch(() => {
      /* Retry from local storage on focus, reconnect or the next interval. */
    })
    .finally(() => {
      jobs.delete(user);
      if (pending.delete(user)) void syncStudy(user);
    });
  jobs.set(user, job);
  return job;
}
export function followStudy(scope: string, initialRead = true) {
  if (!scope.startsWith("user:")) return;
  const user = scope.slice(5);
  // Subscribers to the same account can share a pending read. Only writes and
  // revision conflicts need to enqueue another merge after the current one.
  const read = () => jobs.get(user) ?? syncStudy(user);
  if (initialRead && !document.hidden) void read();
  return visibleSync(read, 90_000);
}

// Send the changed document immediately, including on a navigation away.
// A concurrent edit triggers a fresh read and three-way merge.
export async function pushStudy(user: string, name: string) {
  if (!allowed(user, name) || !user.match(/^[a-f0-9-]{36}$/i)) return;
  try {
    const body = localStorage.getItem(name);
    const before = localStorage.getItem(cacheKey(name));
    const base: Doc | null = before ? JSON.parse(before) : null;
    if (base?.body === body) return;
    const saved = await request(user, {
      name,
      body,
      revision: base?.revision ?? null,
    });
    if (before === localStorage.getItem(cacheKey(name)))
      localStorage.setItem(
        cacheKey(name),
        JSON.stringify({ body, revision: saved.revision }),
      );
    if (body !== localStorage.getItem(name)) void syncStudy(user);
  } catch (error) {
    if (String(error).includes("409")) void syncStudy(user);
  }
}
export const examStorage = {
  getItem(name: string) {
    return localStorage.getItem(name);
  },
  setItem(name: string, value: string) {
    localStorage.setItem(name, value);
    this.push(name);
  },
  removeItem(name: string) {
    localStorage.removeItem(name);
    this.push(name);
  },
  push(name: string) {
    const user = name.match(/[a-f0-9-]{36}/i)?.[0];
    if (user) void pushStudy(user, name);
  },
};
export async function restoreTests(user: string) {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (
        allowed(user, key) &&
        !localStorage.getItem(key) &&
        !localStorage.getItem(cacheKey(key))
      ) {
        localStorage.setItem(key, sessionStorage.getItem(key)!);
      }
    }
  } catch {
    /* Storage may be disabled. */
  }
  await syncStudy(user);
}
