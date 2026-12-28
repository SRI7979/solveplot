import { test } from "node:test";
import assert from "node:assert/strict";
import { guestNavigation } from "../src/lib/guest-navigation";

test("only the initial Worker guest page can skip startup account reads", t => {
  const page = { pathname: "/learn" };
  Object.assign(globalThis, { location: page });
  t.after(() => { Reflect.deleteProperty(globalThis, "location"); });
  let elapsed = 1000;
  t.mock.method(performance, "now", () => elapsed);
  const entry = { name: "https://example.org/learn", serverTiming: [{name: "other"}] };
  t.mock.method(performance, "getEntriesByType", () => [entry]);
  assert.equal(guestNavigation(), false);
  entry.serverTiming[0].name = "sp-guest";
  assert.equal(guestNavigation(), true);
  page.pathname = "/tutor";
  assert.equal(guestNavigation(), false);
  page.pathname = "/learn";
  elapsed = 40_000;
  assert.equal(guestNavigation(), false);
});
