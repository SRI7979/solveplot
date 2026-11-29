import { test } from "node:test";
import assert from "node:assert/strict";
import { calculatorDockTarget, calculatorDockWidth } from "../src/lib/calculator-layout";

test("calculator docking is available only at the right desktop edge", () => {
  assert.equal(calculatorDockTarget(1430, 1440), "right");
  assert.equal(calculatorDockTarget(1380, 1440), null);
  assert.equal(calculatorDockTarget(0, 1440), null);
  assert.equal(calculatorDockTarget(390, 390), null);
  assert.equal(calculatorDockTarget(900, 900), null);
});

test("the calculator split retains space for both practice and calculator", () => {
  assert.equal(calculatorDockWidth(200, 1440), 320);
  assert.equal(calculatorDockWidth(1200, 1440), 900);
  assert.equal(calculatorDockWidth(800, 1024), 604);
  assert.equal(calculatorDockWidth(500.4, 1200), 500);
});
