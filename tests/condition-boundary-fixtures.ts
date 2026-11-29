import { graphCandidate } from "./method-fixtures";

/** User-provided problem and screenshot wording, not a model-generated case. */
export const boundaryQuestion = "The function f is defined by f(x)=(ax^2+bx+c)/(2x+d), where a, b, c, and d are constants. The graph of y=f(x) in the xy-plane has a vertical asymptote at x=5 and an x-intercept at (2,0). The parabola y=ax^2+bx+c opens downward, and f(0)>=0. What is the greatest possible value of b/a?";

/** Authored reconstruction from the saved-result screenshot. Its original
 * candidate payload, reported cost, and raw discovery trace are unavailable. */
export function boundaryScreenshotCandidate() {
  return graphCandidate({
    techniqueId:"intercept-read", rows:[{latex:"4+2x+y=0\\{y\\ge0\\}",slider:null,copiesRow:null}],
    answer:"-2", result:{type:"x_intercept",row:1,relatedRows:[],value:null,listIndex:null,answerFrom:"reasoning",choiceLabel:null,detail:"Let x represent b/a and y represent c/a. The rightmost allowed x is the intercept -2."},
    cost:{derivationSteps:0,oneOffFacts:0,newPrimitives:0,setupConstructions:0,manualIterations:0},
  });
}

/** Agent-authored transfer controls; these are not additional user golds. */
export const boundaryVariants = [
  {id:"changed-root-pole-denominator", question:boundaryQuestion.replace("2x+d","3x+d").replace("x=5","x=7").replace("(2,0)","(3,0)"), answer:-3},
  {id:"negative-root-minimum", question:boundaryQuestion.replace("(2,0)","(-4,0)").replace("greatest","least"), answer:4},
  {id:"upward-negative-value", question:boundaryQuestion.replace("downward","upward").replace(">=","<="), answer:-2},
  {id:"negative-pole-negative-value", question:boundaryQuestion.replace("x=5","x=-6").replace(">=","<="), answer:-2},
  {id:"renamed-parameters", question:boundaryQuestion.replaceAll("ax^2+bx+c","px^2+qx+r").replace("2x+d","2x+s").replace("a, b, c, and d", "p, q, r, and s").replace("b/a?", "q/p?"), answer:-2},
];
