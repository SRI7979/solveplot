import assert from "node:assert/strict";
import test from "node:test";
import { BankStopwatch } from "../src/lib/question-bank-stopwatch";

test("practice time advances locally and stops completely while paused", () => {
  const clock = new BankStopwatch(1200);
  clock.setRunning(true, 100);
  assert.equal(clock.read(900), 2000);
  assert.equal(clock.read(1900), 3000);
  clock.setRunning(false, 2000);
  assert.equal(clock.read(90000), 3100);
  clock.setRunning(true, 90000);
  assert.equal(clock.read(91000), 4100);
});

test("hidden time is excluded and repeated start/stop events do not reset time", () => {
  const clock = new BankStopwatch();
  clock.setRunning(true, 0);
  clock.setRunning(true, 800);
  clock.setRunning(false, 1000);
  clock.setRunning(false, 4000);
  clock.setRunning(true, 10000);
  assert.equal(clock.read(11000), 2000);
});

test("a synchronized saved total neither rolls back nor double-counts active time", () => {
  const clock = new BankStopwatch(1000);
  clock.setRunning(true, 0);
  clock.mergeSaved(500, 1000);
  assert.equal(clock.read(2000), 3000);
  clock.mergeSaved(6000, 2000);
  assert.equal(clock.read(3000), 7000);
  clock.setRunning(false, 3000);
  clock.mergeSaved(6500, 9000);
  assert.equal(clock.read(20000), 7000);
});
