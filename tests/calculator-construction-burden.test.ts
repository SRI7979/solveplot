import assert from "node:assert/strict";
import test from "node:test";
import { calculatorConstructionBurden } from "../src/lib/calculator-construction-burden";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { candidatesResponse, graphCandidate, paperCandidate } from "./method-fixtures";

const measure = (expressions: string[], question = "") =>
  calculatorConstructionBurden(question, expressions.map(latex => ({ latex })));

test("nested selector programs cannot report free setup, regardless of LaTeX presentation", () => {
  const plain = measure(["a[mod(N,B),min(a,b)]"]);
  assert.deepEqual(plain, { setupConstructions: 3, newPrimitives: 1 });
  assert.deepEqual(measure([String.raw`a\left[\operatorname{mod}\left(N,B\right),\min\left(a,b\right)\right]`]), plain);
  assert.ok(measure(["min(A[A>0])"]).setupConstructions >= 2);
  assert.ok(measure(["I=floor(N/B)", "J=mod(N,B)", "K=A[I]", "K[K>0]"]).setupConstructions >= 3);
});

test("copied expressions, data, ordinary regression, and simple readouts stay inexpensive", () => {
  for (const rows of [
    ["x_1=[0,1/3]", "y_1=[1/2,0]", "ax_1+y_1~[c,c]"],
    ["5(t+3)-7(t+3)~38"],
    ["f(x)=3(ax+13)", "g(x)=48x/17+36", "f'(0)~g'(0)"],
    ["A=[1,2,3]", "min(A)", "A[1]", "mean(A)"],
  ]) assert.deepEqual(measure(rows), { setupConstructions: 0, newPrimitives: 0 });
  assert.deepEqual(measure(["F=a[mod(N,B),min(a,b)]"], "Use F=a[mod(N,B),min(a,b)] as given."),
    { setupConstructions: 0, newPrimitives: 0 });
  assert.deepEqual(measure(["mod(7,3)", "mod(8,3)"]), { setupConstructions: 0, newPrimitives: 1 });
});

test("ordinary integer filtering is measured, not banned; malformed delimiters do not certify anything", () => {
  assert.deepEqual(measure(["L=[1...10]", "K=L[L^2>50]", "length(K)"]),
    { setupConstructions: 1, newPrimitives: 0 });
  assert.doesNotThrow(() => measure(["A[mod(N,B)", "floor(N/B"]));
});

const question = "Let A=[-3,3]. What is the positive solution to x^2=9?";
const filtered = graphCandidate({
  techniqueId: "integer-list-filter", rung: 4,
  rows: ["A=[-3,3]", "B=A[A>0]", "min(B)"].map(latex => ({ latex, slider: null })),
  result: { ...graphCandidate().result, type: "numeric", row: 3, relatedRows: [1, 2], detail: "Read the minimum of the positive entries." },
});
const select = (candidates: Parameters<typeof candidatesResponse>[0]) => selectMethods(
  candidatesResponseSchema.parse(candidatesResponse(candidates, { question })),
);

test("selection measures actual setup and keeps the simpler validated graph as the recommendation", () => {
  for (const candidates of [[filtered, graphCandidate()], [graphCandidate(), filtered]]) {
    const selection = select(candidates);
    assert.equal(selection.winnerId, "intercept-read");
    const method = selection.methods.find(item => item.techniqueId === "integer-list-filter")!;
    assert.equal(method.rejected, null);
    assert.equal(method.cost.setupConstructions, 1);
    assert.match(method.repairs.join(" "), /constructed list selectors/);
  }
});

test("compressing a filter into one row does not beat two easy graph rows", () => {
  const compressed = { ...filtered,
    rows: [{ latex: "min([-3,3][[-3,3]>0])", slider: null }],
    result: { ...filtered.result, row: 1, relatedRows: [] },
  };
  const graph = graphCandidate({ techniqueId: "graph-both-sides",
    rows: [{ latex: "y=x^2", slider: null }, { latex: "y=9", slider: null }],
    result: { ...graphCandidate().result, type: "intersection", row: 1, relatedRows: [2] },
  });
  const selection = select([compressed, graph]);
  assert.equal(selection.methods.filter(method => !method.rejected).length, 2);
  assert.equal(selection.winnerId, "graph-both-sides");
  assert.ok(selection.methods.find(method => method.techniqueId === "integer-list-filter")!.cost.setupConstructions >= 2);
});

test("complexity never silently removes the only working Desmos option or lowers reported costs", () => {
  const selection = select([filtered, paperCandidate()]);
  assert.equal(selection.winnerId, "integer-list-filter");
  const honest = select([{ ...filtered, cost: { ...filtered.cost, setupConstructions: 7, newPrimitives: 3 } }]);
  assert.equal(honest.methods[0].cost.setupConstructions, 7);
  assert.equal(honest.methods[0].cost.newPrimitives, 3);
});
