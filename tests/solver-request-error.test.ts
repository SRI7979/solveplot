import assert from "node:assert/strict";
import { test } from "node:test";
import { SOLVER_OFFLINE_MESSAGE, solverRequestError } from "../src/lib/solver-request-error";

test("offline solve failures retain a useful manual retry instruction", () => {
  assert.equal(solverRequestError(new TypeError("Failed to fetch"), false), SOLVER_OFFLINE_MESSAGE);
});

test("connection failures across browsers do not expose cryptic fetch errors", () => {
  for (const message of ["Failed to fetch", "Load failed", "NetworkError when attempting to fetch resource.", "terminated"]) {
    const displayed = solverRequestError(new TypeError(message), true);
    assert.match(displayed, /connection was interrupted/);
    assert.match(displayed, /question is still here/);
    assert.match(displayed, /Try again/);
  }
});

test("server validation and rate-limit messages remain actionable", () => {
  for (const message of ["Choose a smaller screenshot.", "Please wait before trying again."]) {
    assert.equal(solverRequestError(new Error(message), true), message);
  }
});
