import type { LessonCalculatorSetup, LessonJourney } from "@learn/lib/lesson-journey-types";
import type { DesmosExpression, GraphBounds } from "@/lib/solver-schema";

const bounds: GraphBounds = { left: -2, right: 9, bottom: -5, top: 30 };
const row = (latex: string, purpose: string): DesmosExpression => ({ latex, purpose });
const setup = (expressions: DesmosExpression[]): LessonCalculatorSetup => ({
  expressions,
  bounds,
  caption: "",
});

const empty = setup([]);
const functionOnly = setup([row("f(x)=3x+2", "Define the function given in the lesson.")]);
const workedOutput = setup([
  ...functionOnly.expressions,
  row("f(4)", "Evaluate the worked example at input 4."),
]);
const workedPoint = setup([
  ...workedOutput.expressions,
  row("(4,f(4))", "Plot the worked example as input and output."),
]);

// Each independent check receives only the function named in its question.
// Its evaluation and answer are intentionally absent from the calculator.
const firstIndependentCheck = setup([
  row("f(x)=3x+2", "The given function. Add the requested evaluation on a new row."),
]);
const secondIndependentCheck = setup([
  row("g(x)=4x-3", "The new given function. Add the requested evaluation on a new row."),
]);

export const INTRO_JOURNEY = {
  prerequisite: "You can read positive and negative numbers. Desmos experience is not needed.",
  summary: [
    "Enter a calculation on its own row.",
    "Define a function once, then evaluate it with a new input.",
    "Read a point as (input, output).",
  ],
  slides: [
    {
      id: "explore-rule",
      phase: "Explore",
      title: "Change the input",
      body: [
        "This rule multiplies the input by 3, then adds 2.",
        "Move the input. Watch the output and the point change.",
      ],
      visual: {
        kind: "flow",
        items: [
          { label: "Input", math: "4" },
          { label: "Rule", math: "3x+2", text: "Multiply by 3, then add 2" },
          { label: "Output", math: "14" },
        ],
      },
      calculator: functionOnly,
    },
    {
      id: "enter-a-calculation",
      phase: "Try it",
      title: "Try a calculation",
      body: [
        "Use an input of 4. Which entry tells Desmos to multiply 4 by 3, then add 2?",
        "Click an empty row to try an entry. Desmos shows the result beside it.",
      ],
      calculator: empty,
      check: {
        kind: "choice",
        choices: [
          {
            id: "multiply-then-add",
            text: "$3(4)+2$",
            feedback: "The parentheses mean multiply: 3 times 4, then add 2.",
          },
          {
            id: "add-everything",
            text: "$3+4+2$",
            feedback: "This adds all three numbers. The rule says to multiply the input by 3 first.",
          },
          {
            id: "add-before-multiplying",
            text: "$3(4+2)$",
            feedback: "This adds 2 before multiplying. In this rule, add 2 after multiplying.",
          },
        ],
        correctId: "multiply-then-add",
        hint: "A number next to parentheses means multiplication. Keep the +2 outside those parentheses.",
        explanation: "Desmos returns 14 for 3(4)+2.",
      },
    },
    {
      id: "define-a-function",
      phase: "Watch",
      title: "Give the rule a name",
      body: [
        "Save the rule as $f(x)=3x+2$. It is already entered below.",
        "$f$ is the rule’s name. $x$ marks where the input goes.",
      ],
      entries: [{ latex: "f(x)=3x+2", label: "Define the function" }],
      calculator: functionOnly,
    },
    {
      id: "read-an-output",
      phase: "Watch",
      title: "Ask for an output",
      body: [
        "Enter $f(4)$ on a new row. Desmos uses the rule you saved and shows 14.",
        "The number inside the parentheses is the input. The result is the output.",
      ],
      entries: [{ latex: "f(4)", label: "Evaluate at input 4" }],
      visual: {
        kind: "comparison",
        items: [
          { label: "Input", math: "4" },
          { label: "Output", math: "14" },
        ],
      },
      calculator: workedOutput,
    },
    {
      id: "choose-an-evaluation",
      phase: "Check",
      title: "Use a different input",
      body: [
        "Keep $f(x)=3x+2$. Which entry asks for the output when the input is 6?",
      ],
      calculator: functionOnly,
      check: {
        kind: "choice",
        choices: [
          {
            id: "evaluate-at-six",
            text: "$f(6)$",
            feedback: "The 6 inside the parentheses supplies the new input.",
          },
          {
            id: "set-output-six",
            text: "$f(x)=6$",
            feedback: "Here 6 is the output you want the function to equal. To supply an input, put 6 inside the parentheses.",
          },
          {
            id: "multiply-old-output",
            text: "$6f(4)$",
            feedback: "This multiplies the old output by 6. Change the number inside f’s parentheses to use a new input.",
          },
        ],
        correctId: "evaluate-at-six",
        hint: "Keep the function’s name, then put the requested input in parentheses.",
        explanation: "f(6) asks Desmos to evaluate the saved rule at input 6. You do not need to rewrite the rule.",
      },
    },
    {
      id: "connect-a-point",
      phase: "Check",
      title: "Put the result on the graph",
      body: [
        "We found $f(4)=14$. A graph point keeps the input first and the output second.",
        "Which point shows this result?",
      ],
      entries: [{ latex: "(4,f(4))", label: "Plot input 4 with its output" }],
      calculator: workedPoint,
      check: {
        kind: "choice",
        choices: [
          {
            id: "input-output",
            text: "$(4,14)$",
            feedback: "The input is first; the output is second.",
          },
          {
            id: "output-input",
            text: "$(14,4)$",
            feedback: "The numbers are reversed. A point uses (input, output), so put 4 first.",
          },
          {
            id: "rule-numbers",
            text: "$(3,2)$",
            feedback: "3 and 2 are numbers in the rule. The point needs the input we used and the output Desmos returned.",
          },
        ],
        correctId: "input-output",
        hint: "Read an ordered pair as (x, y): input first, output second.",
        explanation: "The point is (4, 14). In Desmos, (4, f(4)) plots that same point without retyping the output.",
      },
    },
    {
      id: "evaluate-a-new-input",
      phase: "Try it",
      title: "Find the next output",
      body: [
        "The calculator has $f(x)=3x+2$. Find $f(7)$.",
        "Add the evaluation on a new row, then enter the output here.",
      ],
      calculator: firstIndependentCheck,
      check: {
        kind: "number",
        answer: 23,
        hint: "The function is already defined. On the next row, type f with 7 inside the parentheses.",
        explanation: "f(7) returns 23. The input is 7, and its output is 23.",
        wrongFeedback: "Check that you entered f(7) on a new row. Report the result Desmos shows, rather than the input or a number from the rule.",
        commonMistakes: [
          { answer: 7, feedback: "7 is the input. Enter f(7) and report the output Desmos returns." },
          { answer: 14, feedback: "14 was the output for input 4. This time, put 7 inside the parentheses." },
          { answer: 21, feedback: "21 includes the multiplication but leaves out +2. Evaluating f(7) uses the whole saved rule." },
          { answer: 9, feedback: "9 is 7+2, which leaves out the multiplication. Let f(7) use the whole saved rule." },
        ],
        solution: [
          "Keep f(x)=3x+2 on the first row.",
          "Enter f(7) on a new row.",
          "Read the output: 23.",
        ],
      },
    },
    {
      id: "use-a-new-function",
      phase: "Try it",
      title: "Try a new function",
      body: [
        "This function is named $g$: $g(x)=4x-3$.",
        "Find $g(6)$. Use the calculator and enter only the output.",
      ],
      calculator: secondIndependentCheck,
      check: {
        kind: "number",
        answer: 21,
        hint: "Use the name g this time. Put the requested input inside its parentheses on a new row.",
        explanation: "g(6) returns 21. The same evaluation steps work with a different function name and rule.",
        wrongFeedback: "Use g(6) on a new row. Make sure the definition is g(x)=4x−3 and report the returned output.",
        commonMistakes: [
          { answer: 6, feedback: "6 is the input. The question asks for the output returned by g(6)." },
          { answer: 20, feedback: "20 is f(6) from the earlier rule. This function is named g and uses 4x−3." },
          { answer: 24, feedback: "24 leaves out the −3. Entering g(6) uses the complete rule." },
          { answer: 27, feedback: "This rule subtracts 3. Check that the first row says g(x)=4x−3, then evaluate g(6)." },
          { answer: 3, feedback: "3 is 6−3, which leaves out multiplication by 4. Let g(6) apply the complete rule." },
        ],
        solution: [
          "Keep g(x)=4x−3 on the first row.",
          "Enter g(6) on a new row.",
          "Read the output: 21.",
        ],
      },
    },
    {
      id: "recap",
      phase: "Understand",
      title: "You can evaluate a function",
      body: [
        "Define the rule once. Put each new input inside its function’s parentheses.",
        "To plot a result, use (input, output). Desmos can calculate the output inside the point for you.",
      ],
      visual: {
        kind: "comparison",
        items: [
          { label: "Define", math: "f(x)=3x+2", text: "Save the rule" },
          { label: "Evaluate", math: "f(7)=23", text: "Read an output" },
          { label: "Plot", math: "(7,f(7))", text: "Input first, output second" },
        ],
      },
      calculator: firstIndependentCheck,
    },
  ],
} satisfies LessonJourney;
