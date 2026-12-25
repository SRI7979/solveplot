import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import nextConfig from "../next.config";
import { config, middleware as proxy } from "../src/middleware";

test("question-bank pages and progress API receive the workspace session boundary", () => {
  for (const url of ["/practice-tests", "/practice-tests?section=2", "/predictions", "/predictions?test=mixed", "/predictions?question=dec-20", "/question-bank", "/question-bank?review=1", "/question-bank/analytics", "/api/question-bank/progress"]) {
    assert.equal(unstable_doesMiddlewareMatch({ config, nextConfig, url }), true, url);
  }
  for (const url of ["/guides", "/guides/regression", "/question-bank-assets/icon.png"]) {
    assert.equal(unstable_doesMiddlewareMatch({ config, nextConfig, url }), false, url);
  }
});

test("question-bank responses remain privately cached when auth configuration is absent", async () => {
  const priorUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const priorKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  try {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    for (const path of ["/practice-tests", "/practice-tests?section=2", "/predictions", "/predictions?test=advanced", "/question-bank", "/question-bank/analytics", "/api/question-bank/progress"]) {
      const response = await proxy(new NextRequest(`https://solveplot.test${path}`));
      assert.equal(response.headers.get("cache-control"), "private, no-store");
    }
  } finally {
    if (priorUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = priorUrl;
    if (priorKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = priorKey;
  }
});
