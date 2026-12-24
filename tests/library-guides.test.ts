import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import sharp from "sharp";
import guides from "../src/components/study/library-guides.json";

test("The printable SAT packet contains a bookmarked page for each topic", async () => {
  const packet = await readFile("public/cheat-sheets/solveplot-sat.pdf", "latin1");
  assert.ok(packet.startsWith("%PDF-") && packet.trimEnd().endsWith("%%EOF"));
  assert.equal(packet.match(/\/Type\s+\/Page\b/g)?.length, guides.length);
  assert.match(packet, /\/Outlines\b/);
  assert.equal(packet.match(/\/Title\s*\(/g)?.length, guides.length + 1);
});

test("Every study guide provides four distinct review cards and an original worked example", () => {
  assert.equal(new Set(guides.map((guide) => guide.id)).size, guides.length);
  assert.ok(guides.filter((guide) => guide.subject === "English").length >= 4);
  assert.ok(guides.filter((guide) => guide.subject !== "English").length >= 4);
  for (const guide of guides) {
    assert.equal(guide.rules.length, 4);
    assert.equal(new Set(guide.rules.map(([term]) => term)).size, 4);
    assert.ok(guide.rules.every(([front, back]) => front && back));
    assert.ok(guide.exercise && guide.answer && guide.trap && guide.alt);
    assert.equal(guide.choices.length, 4);
    assert.equal(new Set(guide.choices).size, 4);
    assert.ok(guide.choices[guide.correct]);
    assert.equal(guide.steps.length, 3);
    assert.ok(guide.steps.every(([title, instruction]) => title && instruction));
    assert.equal(guide.check.length, 2);
  }
});

test("Each gallery result has a one-page Letter PDF and both portrait renders", async () => {
  for (const guide of guides) {
    const base = "public/cheat-sheets/" + guide.id;
    const pdf = await readFile(base + ".pdf", "latin1");
    assert.ok(pdf.startsWith("%PDF-") && pdf.trimEnd().endsWith("%%EOF"), base);
    assert.ok(pdf.includes("/Title (" + guide.title + " | SolvePlot)"), base);
    if (guide.subject !== "English") {
      assert.match(guide.steps.flat().join(" "), /Desmos/);
      assert.match(pdf, /\/Subtype\s+\/Image\b/, "Calculator capture missing from " + base);
      assert.match(pdf, /\/BaseFont\s+\/\w+\+STIX/, "Typeset equations missing from " + base);
    }
    assert.equal(pdf.match(/\/Type\s+\/Page\b/g)?.length, 1, base);
    assert.match(pdf, /\/MediaBox\s*\[\s*0\s+0\s+612\s+792\s*\]/);
    for (const [variant, width] of [
      ["preview", 408],
      ["view", 1632],
    ] as const) {
      const info = await sharp(base + "-" + variant + ".png").metadata();
      assert.equal(info.width, width);
      assert.equal(info.height, (width * 22) / 17);
    }
  }
});
