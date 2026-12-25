import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config } from "../src/middleware";
import nextConfig from "../next.config";
import { restrictFile, sheetPath } from "../src/lib/billing/preview-files";
import { routeFeature } from "../src/lib/billing/preview-gates";
test("all sheet files go through the preview check, including the combined PDF", () => {
  const files = readdirSync("public/cheat-sheets");
  assert.ok(files.includes("solveplot-sat.pdf"));
  for (const file of files) {
    const path = "/cheat-sheets/" + file;
    const sample = file.startsWith("modifiers");
    assert.ok(unstable_doesMiddlewareMatch({ config, nextConfig, url: path }), path);
    assert.equal(sheetPath(path), sample ? "sample" : "paid");
    assert.equal(routeFeature(path), sample ? undefined : "sheets");
    assert.equal(sheetPath("/_next/image", path), sample ? "sample" : "paid");
  }
  assert.equal(routeFeature("/question-bank/analytics/"), "analysis");
  assert.equal(routeFeature("/study/sheets", new URLSearchParams("upgrade=sheets")), "sheets");
  assert.equal(sheetPath("/_next/image", "/images/cloud/logo.svg"), undefined);
});
test("file preview follows tier, cancellation, downgrade and pass expiration", () => {
  const now = 100;
  for (const cookie of [undefined, "monthly.99.", "monthly.101.plus", "sat.101."])
    assert.equal(restrictFile(cookie, now), false);
  for (const cookie of ["free.0.", "plus.101.", "monthly.100.free", "monthly.99.plus", "sat.100."])
    assert.equal(restrictFile(cookie, now), true);
});
