import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { DEFAULT_THEME, parseTheme, THEME_INIT_SCRIPT } from "../src/lib/theme";

function initialTheme({ saved, legacy, systemDark = false, localBlocked = false, sessionBlocked = false }: {
  saved?: string;
  legacy?: string;
  systemDark?: boolean;
  localBlocked?: boolean;
  sessionBlocked?: boolean;
} = {}) {
  const values = new Map<string, string>();
  if (saved !== undefined) values.set("solveplot-theme", saved);
  if (legacy !== undefined) values.set("desmo-theme", legacy);
  const document = { documentElement: { dataset: { theme: DEFAULT_THEME } } };
  const storage = (blocked: boolean) => ({
    getItem(key: string) { if (blocked) throw new Error("Storage disabled"); return values.get(key) ?? null; },
    setItem(key: string, value: string) { if (blocked) throw new Error("Storage disabled"); values.set(key, value); },
  });
  runInNewContext(THEME_INIT_SCRIPT, {
    document,
    localStorage: storage(localBlocked),
    sessionStorage: storage(sessionBlocked),
    matchMedia: () => ({ matches: systemDark }),
  });
  return { theme: document.documentElement.dataset.theme, saved: values.get("solveplot-theme") };
}

test("new sessions default to dark even on a light system or unavailable storage", () => {
  for (const systemDark of [false, true]) {
    assert.equal(initialTheme({ systemDark }).theme, "dark");
    assert.equal(initialTheme({ systemDark, localBlocked: true, sessionBlocked: true }).theme, "dark");
  }
  for (const value of [null, "", "unknown"]) assert.equal(parseTheme(value), "dark");
  assert.equal(initialTheme({ saved: "unknown" }).theme, "dark");
});

test("first paint retains saved light, dark and explicit system preferences", () => {
  for (const saved of ["light", "dark"] as const) {
    assert.equal(initialTheme({ saved, systemDark: saved === "light" }).theme, saved);
    assert.equal(initialTheme({ saved, sessionBlocked: true }).theme, saved);
    assert.equal(parseTheme(saved), saved);
  }
  assert.equal(initialTheme({ saved: "system", systemDark: false }).theme, "light");
  assert.equal(initialTheme({ saved: "system", systemDark: true }).theme, "dark");
  assert.equal(parseTheme("system"), "system");
});

test("legacy preferences migrate without overwriting a newer explicit choice", () => {
  assert.deepEqual(initialTheme({ legacy: "light" }), { theme: "light", saved: "light" });
  assert.deepEqual(initialTheme({ legacy: "dark", saved: "light" }), { theme: "light", saved: "light" });
  assert.deepEqual(initialTheme({ legacy: "system", systemDark: true }), { theme: "dark", saved: "system" });
});
