import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { hasRepeatedPowerCue, reciprocalFactorConstruction } from "../src/lib/representation-discovery";
import { buildRetrievalIndex, retrieveStrategies } from "../src/lib/strategy-retrieval";
import { candidatesResponseSchema, selectMethods } from "../src/lib/strategy-selection";
import { desmosNativePlan, repairDesmosNativePlans } from "../src/lib/desmos-native-plans";
import { graphCandidate, candidatesResponse } from "./method-fixtures";

const index = buildRetrievalIndex(readFileSync("src/content/desmos-tricks.md", "utf8"));
const question = (a = 24, b = 60, c = 24, power = 2) =>
  `For positive integers k, a, b, c, and d, suppose ${a}x^${power * 2}+${b}x^${power}+${c}=k(ax^${power}+b)(cx^${power}+d). What is the minimum possible value of ab?`;

test("repeated-power retrieval suggests competing representations, including higher degrees and changed variables", () => {
  for (const input of [question(), question(18, 78, 24, 4), "Solve 7z^{12}-19z^{6}+4=0", "4x⁴-13x²+9=0"]) {
    assert.equal(hasRepeatedPowerCue(input), true, input);
    const found = retrieveStrategies(index, input);
    assert.ok(found.structures.includes("repeated-power-representation"));
    assert.ok(found.strategyIds.includes(9));
    assert.match(found.focusHint, /original.*domain|transformed domain/);
    assert.match(found.focusHint, /integer minimum/);
    assert.equal(index.strategies.length, 80);
  }
  for (const input of ["x^3+x^2+x+1", "x^2+2x+1", "x^8+z^4", "x^6+x^5", "f(x)=2x+1"]) {
    assert.equal(hasRepeatedPowerCue(input), false, input);
  }
});

test("the supplied factors-in-the-form wording retrieves the shared-zero alternatives", () => {
  const found = retrieveStrategies(index, "24x^4+60x^2+24 has factors in the form k(ax^2+b)(cx^2+d). Find the smallest possible ab.");
  assert.ok(found.structures.includes("factor-shared-zero"));
  assert.match(found.focusHint, /not.*number of candidates alone/);
});

test("only introduced reciprocal factor conditions incur construction cost, not long lists or supplied equations", () => {
  const rows = [{ latex: "\\min(A[24(P/Q+Q/P)=60])" }];
  assert.equal(reciprocalFactorConstruction(question(), rows), true);
  assert.equal(reciprocalFactorConstruction(question(18, 78, 24, 4), [{ latex: "T=18(\\frac{u}{v}+\\frac{v}{u})" }]), true);
  assert.equal(reciprocalFactorConstruction(question() + " Given P/Q+Q/P=5/2.", rows), false);
  assert.equal(reciprocalFactorConstruction("Evaluate the sum of two reciprocals", rows), false);
  assert.equal(reciprocalFactorConstruction(question(), [{ latex: "L=[1...1000]" }, { latex: "f(L)" }]), false);
  const candidate = graphCandidate({ techniqueId: "integer-list-filter", rows: [
    { latex: "P=[p\\operatorname{for}p=[1...24],q=[1...24]]", slider: null },
    { latex: "Q=[q\\operatorname{for}p=[1...24],q=[1...24]]", slider: null },
    { latex: "A=PQ", slider: null }, ...rows.map(row => ({ ...row, slider: null })),
  ], answer: "2", result: { type: "numeric", row: 4, relatedRows: [], value: 2, listIndex: null, answerFrom: "value", choiceLabel: null, detail: "minimum feasible ab" } });
  const method = selectMethods(candidatesResponseSchema.parse(candidatesResponse([candidate], { question: question() }))).methods[0];
  assert.equal(method.rejected, null);
  assert.ok(method.cost.derivationSteps >= 2);
  assert.ok(method.cost.oneOffFacts >= 1);
});

test("an uncompleted graph cannot win merely by reporting interpretation cost; no graph is manufactured", () => {
  for (const [a, b, c, power, answer] of [[24,60,24,2,2], [18,78,24,4,3], [6,13,6,3,6]]) {
    const q = question(a,b,c,power);
    const graph = graphCandidate({ rows: [{ latex: `y=${a}x^2+${b}x+${c}`, slider: null }], answer: String(answer),
      result: { type: "visual_choice", row: 1, relatedRows: [], value: null, listIndex: null, answerFrom: "reasoning", choiceLabel: null, detail: "Read both roots, reduce -b/a, and compare the primitive integer factor products. This is an interpreted result, not a plotted ab coordinate." },
      cost: { derivationSteps: 2, oneOffFacts: 1, newPrimitives: 0, setupConstructions: 0, manualIterations: 2 },
    });
    const selected = selectMethods(repairDesmosNativePlans(candidatesResponseSchema.parse(candidatesResponse([graph], { question: q }))));
    assert.equal(selected.winnerId, "shared-zero");
    assert.equal(selected.methods.find(method => method.techniqueId === "intercept-read")?.rejected?.rule, "incomplete-workflow");
    assert.equal(selected.methods.find(method => method.techniqueId === "shared-zero")?.rejected, null);
    const supplied = desmosNativePlan(q)!;
    assert.equal(supplied.candidate.techniqueId, "shared-zero", "the family fallback stays a search, not a forced graph shortcut");
    assert.ok(supplied.candidate.cost.derivationSteps >= 2);
  }
});

test("smallest/largest language cannot bypass the existing continuous-factor-fit extremum guard", () => {
  const candidate = graphCandidate({ techniqueId: "identity-regression", answer: "2", rows: [
    { latex: "L=[1,2,3]", slider: null },
    { latex: "24L^2+60L+24\\sim k(aL+b)(cL+d)", slider: null },
    { latex: "ab", slider: null },
  ], result: { type: "numeric", row: 3, relatedRows: [2], value: 2, listIndex: null, answerFrom: "value", choiceLabel: null, detail: "read ab" } });
  for (const word of ["smallest", "minimum", "least", "largest", "maximum", "greatest"]) {
    const parsed = candidatesResponseSchema.parse(candidatesResponse([candidate], { question: question().replace("minimum",word) }));
    assert.throws(() => selectMethods(parsed), /unproven-extremum/, word);
  }
});
