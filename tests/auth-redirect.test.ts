import assert from "node:assert/strict";
import { test } from "node:test";
import { safeAuthRedirect } from "../src/lib/auth-redirect";
import { LESSONS } from "../src/lib/learn-catalog";
import { LEARNING_UNITS } from "../src/lib/learning-path";
import { getSiteOrigin, getSupabaseConfig } from "../src/lib/supabase/config";
import { authCallbackDestination, googleAuthorizationUrl } from "../src/lib/google-oauth";

test("auth redirects allow only known local destinations", () => {
  const history = "/history/11111111-1111-4111-8111-111111111111";
  for (const path of ["/solve", "/history", "/tricks", "/settings", "/profile", history]) assert.equal(safeAuthRedirect(path), path);
  for (const path of [null, ["/history"], "https://evil.test", "//evil.test", "/\\evil.test", "/history/../auth/reset-password", "/history?next=https://evil.test", "/api/solve", "/auth/reset-password", "%2F%2Fevil.test"]) {
    assert.equal(safeAuthRedirect(path), "/tutor");
  }
});

test("sign-in returns to a known lesson or checkpoint without accepting arbitrary Learn URLs", () => {
  assert.equal(safeAuthRedirect("/learn"), "/learn");
  for (const lesson of LESSONS) {
    const href = `/learn/${lesson.slug}`;
    assert.equal(safeAuthRedirect(href), href);
  }
  for (const unit of LEARNING_UNITS) {
    const href = `/learn/checkpoint/${unit.id}`;
    assert.equal(safeAuthRedirect(href), href);
  }
  for (const path of [
    "/learn/not-a-lesson", "/learn/checkpoint/not-a-checkpoint", "/learn/checkpoint/desmos-beginner/extra",
    "/learn/regression?next=https://evil.test", "/learn/../api/solve", "/learn/%2f%2fevil.test",
    "/learn/checkpoint/desmos-beginner#https://evil.test", "/learn?open=https://evil.test",
  ]) assert.equal(safeAuthRedirect(path), "/tutor");
});

test("question bank sign-in preserves exact practice, review, and analytics destinations", async () => {
  for (const path of ["/question-bank", "/question-bank/analytics", "/question-bank?review=1"]) {
    assert.equal(safeAuthRedirect(path), path);
    assert.equal(authCallbackDestination(new URLSearchParams({ provider: "google", next: path }), true), path);
    assert.equal(authCallbackDestination(new URLSearchParams({ next: path }), true), path);
    let callback: URL | undefined;
    await googleAuthorizationUrl({
      signInWithOAuth: async ({ options }) => {
        callback = new URL(options.redirectTo);
        return { data: { url: "https://example.supabase.co/auth/v1/authorize?provider=google" }, error: null };
      },
    }, "https://solveplot.com", "https://example.supabase.co", path);
    assert.equal(callback?.searchParams.get("next"), path);
  }
  for (const path of [
    "/question-bank/qb-002", "/question-bank/analytics/extra", "/question-bank/../api/solve",
    "/question-bank?next=https://evil.test", "/question-bank?review=1&next=//evil.test",
    "/question-bank?review=0", "/question-bank?review=1&review=0", "/question-bank#//evil.test",
    "/question-bank/%2f%2fevil.test", "/question-bank/analytics?next=//evil.test",
  ]) assert.equal(safeAuthRedirect(path), "/tutor");
});

test("study and Tutor links survive sign-in with only supported question IDs", async () => {
  const { readingItems, variants, tools } = await import("../src/lib/study-tools");
  const { studyMath } = await import("../src/content/study-math");
  const { BANK_QUESTION_IDS } = await import("../src/lib/question-bank-types");
  const ids = [...BANK_QUESTION_IDS, ...[...readingItems, ...studyMath, ...variants()].map(q => q.id)];
  const paths = [
    "/tutor", "/question-bank?subject=math", "/question-bank?subject=english",
    "/question-bank?subject=english&status=incorrect",
    ...Object.keys(tools).map(tool => "/study/" + tool),
    ...readingItems.flatMap(({ id }) => [
      "/tutor?english=" + id, "/question-bank?subject=english&english=" + id,
      "/question-bank?subject=english&status=incorrect&english=" + id,
    ]),
    ...ids.map(id => "/study/sets?question=" + id),
  ];
  for (const path of paths) {
    assert.equal(safeAuthRedirect(path), path);
    const params = new URLSearchParams({ next: path });
    assert.equal(authCallbackDestination(params, true), path);
    params.set("provider", "google");
    assert.equal(authCallbackDestination(params, true), path);
  }
});

test("study callbacks reject free text, unknown pages, mixed contexts and extra parameters", () => {
  for (const path of [
    "/tutor?prompt=student+text", "/tutor?english=rw01&prompt=study", "/tutor?english=rw209",
    "/tutor?english=rrw001", "/study/sets?question=challenge-m-101", "/study/sets?question=rrw000",
    "/tutor?english=rw01&english=rw02", "/tutor?english=qb-001", "/tutor?english=rw01#other",
    "/study/not-a-tool", "/study/rush?question=rw01", "/study/coach?question=variant-1",
    "/study/classes", "/study/coach", "/study/sets?question=variant-48",
    "/study/sets?question=study-unknown", "/study/sets?question=rw01&next=https://example.test",
    "/study/sets?question=qb-001%26next%3D", "/study/../api/solve", "/study/cards#fragment",
    "/question-bank?subject=english&status=other", "/question-bank?subject=math&english=rw01",
    "/question-bank?subject=english&english=rw00", "/question-bank?subject=english&english=rw01&extra=1",
  ]) {
    assert.equal(safeAuthRedirect(path), "/tutor", path);
    assert.equal(authCallbackDestination(new URLSearchParams({ provider: "google", next: path }), true), "/tutor");
  }
});

test("email callback origins reject credential-bearing and insecure remote URLs", () => {
  const original = process.env.NEXT_PUBLIC_SITE_URL;
  const originalVercelEnv = process.env.VERCEL_ENV;
  try {
    delete process.env.VERCEL_ENV;
    for (const url of ["http://evil.test", "javascript:alert(1)", "https://user:pass@example.com", ""]) {
      process.env.NEXT_PUBLIC_SITE_URL = url;
      assert.equal(getSiteOrigin(), null);
    }
    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000/path";
    assert.equal(getSiteOrigin(), "http://localhost:3000");
    process.env.NEXT_PUBLIC_SITE_URL = "https://solveplot.example.com/path";
    assert.equal(getSiteOrigin(), "https://solveplot.example.com");
  } finally {
    if (original === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = original;
    if (originalVercelEnv === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = originalVercelEnv;
  }
});

test("Vercel production auth callbacks use the public origin when configured for localhost", () => {
  const original = process.env.NEXT_PUBLIC_SITE_URL;
  const originalVercelEnv = process.env.VERCEL_ENV;
  try {
    process.env.VERCEL_ENV = "production";
    for (const url of ["http://localhost:3000", "http://127.0.0.1:3000", "http://[::1]:3000"]) {
      process.env.NEXT_PUBLIC_SITE_URL = url;
      assert.equal(getSiteOrigin(), "https://solveplot.com");
    }

    process.env.NEXT_PUBLIC_SITE_URL = "https://custom.example.com/path";
    assert.equal(getSiteOrigin(), "https://custom.example.com");

    process.env.NEXT_PUBLIC_SITE_URL = "http://evil.test";
    assert.equal(getSiteOrigin(), null);
    process.env.NEXT_PUBLIC_SITE_URL = "";
    assert.equal(getSiteOrigin(), null);

    process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
    process.env.VERCEL_ENV = "preview";
    assert.equal(getSiteOrigin(), "http://localhost:3000");
  } finally {
    if (original === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = original;
    if (originalVercelEnv === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = originalVercelEnv;
  }
});

test("public Supabase configuration rejects accidental service secrets", () => {
  const oldUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const oldKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  try {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    for (const key of ["", "sb_secret_do-not-expose", `header.${Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url")}.signature`]) {
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = key;
      assert.equal(getSupabaseConfig(), null);
    }
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_public-test-key";
    assert.equal(getSupabaseConfig()?.url, "https://example.supabase.co");
  } finally {
    if (oldUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = oldUrl;
    if (oldKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = oldKey;
  }
});
