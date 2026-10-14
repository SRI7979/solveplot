import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_APPEARANCE, PALETTES, appearanceTokens, parseAppearance } from "../src/lib/appearance";

test("invalid or older session data recovers safely without discarding valid choices", () => {
  for (const value of [null, "not-json", "null", "[]", '{"palette":-1}', '{"palette":6}', '{"palette":2.5}']) {
    assert.deepEqual(parseAppearance(value), DEFAULT_APPEARANCE);
  }
  assert.deepEqual(parseAppearance('{"palette":99,"text":"Editorial","button":"Raised","corners":"Soft","oldField":true}'), {
    palette: 2, text: "Editorial", button: "Raised", corners: "Soft",
  });
});

test("workspace surfaces and legacy text tokens remain distinct in both modes", () => {
  for (const dark of [false, true]) {
    const tokens = appearanceTokens(DEFAULT_APPEARANCE, dark);
    assert.equal(tokens.muted, tokens["muted-foreground"]);
    assert.equal(tokens["ui-muted"], tokens["brand-soft"]);
    assert.notEqual(tokens.muted, tokens["ui-muted"]);
    assert.equal(tokens["surface-raised"], tokens.card);
    assert.equal(tokens["accent-ink"], tokens.brand);
    assert.equal(tokens["primary-foreground"], dark ? "#112d34" : "#ffffff");
  }
});

function luminance(hex: string): number {
  const channels = [1, 3, 5].map(offset => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

test("every palette has readable normal text, labels, and primary buttons in both modes", () => {
  for (let palette = 0; palette < PALETTES.length; palette++) {
    for (const dark of [false, true]) {
      const tokens = appearanceTokens({ ...DEFAULT_APPEARANCE, palette }, dark);
      for (const [foreground, background] of [
        [tokens.foreground, tokens.background],
        [tokens.foreground, tokens.card],
        [tokens.muted, tokens.card],
        [tokens.muted, tokens.background],
        [tokens["primary-foreground"], tokens.primary],
      ]) {
        const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
        const contrast = (values[0] + 0.05) / (values[1] + 0.05);
        assert.ok(contrast >= 4.5, `${PALETTES[palette].name} ${dark ? "dark" : "light"}: ${foreground} on ${background} has contrast ${contrast.toFixed(2)}`);
      }
    }
  }
});
