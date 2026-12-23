import assert from "node:assert/strict";
import test from "node:test";
import { studyMenuPlacement } from "../src/lib/study-menu-placement";
import { filterIcons } from "../src/components/cloud/study-icons";
import { BANK_SKILLS } from "../src/lib/question-bank-skills";
import { readingItems, variants } from "../src/lib/study-tools";
import { studyMath } from "../src/content/study-math";

const viewport = { width: 1080, height: 710 };
const main = { left: 212, right: 1070, top: 0, bottom: 710 };
const trigger = { left: 233, top: 118, bottom: 158, right: 382 };

test("the first filter opens inside the workspace when the sidebar is expanded or collapsed", () => {
  for (const left of [212, 64, 0]) {
    const pane = { ...main, left };
    const placement = studyMenuPlacement(
      { ...trigger, left: left + 7, right: left + 140 },
      pane,
      viewport,
      320,
      800,
    );
    assert.ok(placement);
    assert.equal(placement.left, left + 12);
    assert.equal(placement.width, 320);
    assert.equal(placement.maxHeight, 396);
    assert.equal(placement.edge, trigger.bottom + 6);
    assert.equal(placement.up, false);
  }
});
test("a right-edge trigger opens above when needed, with space on each side", () => {
  const anchor = { left: 894, right: 1034, top: 598, bottom: 638 };
  const menu = studyMenuPlacement(anchor, main, viewport, 320, 420);
  assert.ok(menu);
  assert.equal(menu.left + menu.width, anchor.right);
  assert.equal(menu.up, true);
  assert.equal(menu.edge, anchor.top - 6);
  assert.ok(menu.edge - menu.maxHeight >= 10);
});
test("the menu fits a phone, respects an inset pane and dismisses with its trigger", () => {
  const pane = { left: 0, right: 340, top: 56, bottom: 812 };
  const mobile = { width: 320, height: 568 };
  const placement = studyMenuPlacement(trigger, pane, mobile, 320, 1000);
  assert.ok(placement);
  assert.equal(placement.width, 296);
  assert.equal(placement.left, 12);
  assert.ok(placement.maxHeight + placement.edge <= 558);
  assert.equal(studyMenuPlacement({ ...trigger, top: 5, bottom: 45 }, pane, mobile, 320, 250), null);
  assert.equal(studyMenuPlacement({ ...trigger, top: 870, bottom: 910 }, pane, mobile, 320, 250), null);
});
test("all practice skills have distinct icons, including the signed-in question bank", () => {
  const labels = new Set([
    "All skills",
    ...BANK_SKILLS.map((s) => s.title),
    ...[...readingItems, ...variants(), ...studyMath].map((q) => q.skill),
  ]);
  const icons = new Set();
  for (const name of labels) {
    const icon = filterIcons[name];
    assert.ok(icon, name);
    assert.ok(!icons.has(icon), name + " repeats another skill icon");
    icons.add(icon);
  }
});
