import type { QuestionBankQuestion } from "../lib/question-bank-types";

const provenance = { kind: "original", author: "SolvePlot", batch: "batch-3", reviewStatus: "pending-user-review" } as const;

export const BANK_BATCH_3: QuestionBankQuestion[] = [
  {
    id: "qb-041", title: "Trail markers", skillId: "linear-functions", difficulty: "Easy", provenance,
    prompt: "A hiker starts at mile marker 3.5 on a trail and walks at a constant speed of 2.4 miles per hour in the direction of increasing mile markers. What is the mile marker at the hiker’s position after 2.5 hours?",
    answer: "9.5",
    hint: "Add the distance traveled to the starting marker.",
    solution: {
      mathSolution: "The hiker travels 2.4 × 2.5 = 6 miles. Adding the starting marker gives 3.5 + 6 = 9.5.",
      kind: "desmos", idea: "Add the distance traveled to the starting marker.",
      mathRequired: "Distance equals speed multiplied by time when speed is constant.",
      rows: [
        { latex: "3.5+2.4(2.5)", explanation: "Multiply speed by elapsed time, then add the starting marker to locate the hiker on the trail." },
      ],
      readResult: "The display reads 9.5, so she reaches mile marker 9.5.", audit: { row: 1, value: 9.5 },
    },
  },
  {
    id: "qb-042", title: "The last payment", skillId: "linear-one", difficulty: "Medium", provenance,
    prompt: "A club paid a deposit of 36 dollars toward a total cost of 246 dollars. After the club made 5 additional payments of equal amounts, the unpaid balance was 60 dollars. What was the amount, in dollars, of each of the 5 payments?",
    answer: "30",
    hint: "Remove the deposit and unpaid balance before dividing.",
    solution: {
      mathSolution: "The club has paid 246 − 60 = 186 dollars. Remove the deposit and divide among five payments: (186 − 36)/5 = 30 dollars.",
      kind: "desmos", idea: "Remove the deposit and unpaid balance before dividing.",
      mathRequired: "The five payments account for the part already paid beyond the deposit.",
      rows: [
        { latex: "\\frac{246-60-36}{5}", explanation: "Subtract the unpaid balance and the deposit from the total. Divide the remaining amount among the five payments." },
      ],
      readResult: "Row 1 gives 30 dollars per payment.", audit: { row: 1, value: 30 },
    },
  },
  {
    id: "qb-043", title: "Two-stage sampling", skillId: "probability", difficulty: "Medium", provenance,
    prompt: "A tray contains 5 red beads, 3 blue beads, and 2 yellow beads. One bead is selected at random and set aside. A second bead is then selected at random from the remaining beads. What is the probability that both beads selected are blue?",
    choices: ["1/15","1/10","3/20","1/3"], answer: "1/15",
    hint: "Multiply the chance of blue on the first draw by the chance of blue after that draw.",
    solution: {
      mathSolution: "Multiply the successive probabilities: (3/10)(2/9) = 6/90 = 1/15.",
      kind: "desmos", idea: "Multiply the chance of blue on the first draw by the chance of blue after that draw.",
      mathRequired: "Without replacement, both the total bead count and the blue bead count decrease.",
      rows: [
        { latex: "\\frac{3}{10}\\cdot\\frac{2}{9}", explanation: "Use three blue beads among ten for the first draw. After a blue draw, two blue beads remain among nine." },
      ],
      readResult: "The result is one fifteenth. Enter 1/15.", audit: { row: 1, value: 0.06666666666666667 },
    },
  },
  {
    id: "qb-044", title: "A missing distribution value", skillId: "one-variable-data", difficulty: "Medium", provenance,
    prompt: "Five readings have mean 18. Four of the readings are 11, 15, 20, and 23. What is the median of the five readings?",
    answer: "20",
    hint: "Recover the missing reading from the total before finding the median.",
    solution: {
      mathSolution: "The total must be 5 × 18 = 90. The known readings sum to 69, so the fifth is 21. Sorting gives 11, 15, 20, 21, 23; the middle reading is 20.",
      kind: "desmos", idea: "Recover the missing reading from the total before finding the median.",
      mathRequired: "The mean times the count gives the total. The median is the middle value after sorting.",
      rows: [
        { latex: "a=5(18)-(11+15+20+23)", explanation: "Multiply the mean by five to find the target total. Remove the four known readings to find the fifth." },
        { latex: "\\operatorname{median}([11,15,20,23,a])", explanation: "Include the recovered reading in the list. Use the median function to return the middle value." },
      ],
      readResult: "The missing reading is 21. With all five present, row 2 gives the median of 20.", audit: { row: 2, value: 20 },
    },
  },
  {
    id: "qb-045", title: "A blend with two concentrations", skillId: "linear-systems", difficulty: "Hard", provenance,
    prompt: "A technician combines two salt solutions, one containing 12% salt by mass and the other containing 32% salt by mass. The resulting solution has a mass of 750 grams and contains 20% salt by mass. How many grams of the 32% solution did the technician use?",
    answer: "300",
    hint: "Imagine first filling all 750 grams with the weaker mixture, then replacing some with stronger mixture.",
    solution: {
      mathSolution: "Let x grams be the stronger solution. The salt balance is 0.32x + 0.12(750 − x) = 150. Hence 0.20x = 60 and x = 300 grams.",
      kind: "desmos", idea: "Imagine first filling all 750 grams with the weaker mixture, then replacing some with stronger mixture.",
      mathRequired: "Replacing one gram increases the salt mass by the difference between the concentrations.",
      rows: [
        { latex: "\\frac{750(0.20-0.12)}{0.32-0.12}", explanation: "The numerator is the extra salt required above the weaker mixture. Divide by the extra salt per gram replaced." },
      ],
      readResult: "The row gives 300 grams of stronger solution. The remaining 450 grams come from the weaker solution.", audit: { row: 1, value: 300 },
    },
  },
  {
    id: "qb-046", title: "Recover the leading coefficient", skillId: "nonlinear-functions", difficulty: "Hard", provenance,
    prompt: "A quadratic has zeros at $-4$ and $6$ and passes through $(2,-48)$. What is its value at $x=3$?",
    answer: "-42",
    hint: "Use the two zeros to write a factored model, then fit its scale with the given point.",
    solution: {
      mathSolution: "Write f(x) = a(x + 4)(x − 6). At x = 2, −48 = −24a, so a = 2. Then f(3) = 2(7)(−3) = −42.",
      kind: "desmos", idea: "Use the two zeros to write a factored model, then fit its scale with the given point.",
      mathRequired: "A quadratic with these zeros has the form a(x+4)(x−6).",
      rows: [
        { latex: "a=\\frac{-48}{(2+4)(2-6)}", explanation: "Use the given point to divide its output by the product of its two root factors. This determines the scale." },
        { latex: "a(3+4)(3-6)", explanation: "Substitute the requested input into the same two factors, retaining the scale registered in the first row." },
      ],
      readResult: "The scale is 2 and the requested output is −42.", audit: { row: 2, value: -42 },
    },
  },
  {
    id: "qb-047", title: "A line through two translated points", skillId: "linear-two", difficulty: "Hard", provenance,
    prompt: "The graph of $y=mx+b$ passes through $(2,11)$ and $(7,31)$. After the graph moves left 3 units and down 5 units, what is its new $y$-intercept?",
    answer: "10",
    hint: "A left shift brings the old height at x = 3 to the new vertical axis.",
    solution: {
      mathSolution: "The slope is (31 − 11)/(7 − 2) = 4 and the original intercept is 11 − 4(2) = 3. After both shifts the equation is y = 4(x + 3) + 3 − 5 = 4x + 10.",
      kind: "desmos", idea: "A left shift brings the old height at x = 3 to the new vertical axis.",
      mathRequired: "Horizontal shifts change the input used to read the old line; the downward shift then subtracts from its output.",
      rows: [
        { latex: "m=\\frac{31-11}{7-2}", explanation: "Calculate the change in output per unit input from the two points. Desmos stores the result as the slope." },
        { latex: "11+m(3-2)-5", explanation: "Start at height 11 for input 2, move along the original line to input 3, and subtract the downward shift." },
      ],
      readResult: "The original height at input 3 is 15. Its shifted height is 10.", audit: { row: 2, value: 10 },
    },
  },
  {
    id: "qb-048", title: "Surface area after joining cubes", skillId: "area-volume", difficulty: "Hard", provenance,
    prompt: "Two identical cubes are joined face to face to make a rectangular prism with surface area 250 square units. What is the prism's volume?",
    answer: "250",
    hint: "Count the exposed square faces and use their size to recover the cube edge.",
    solution: {
      mathSolution: "Ten square faces are exposed after the join, so each has area 250/10 = 25 and side length 5. The total volume is 2 × 5³ = 250.",
      kind: "desmos", idea: "Count the exposed square faces and use their size to recover the cube edge.",
      mathRequired: "Two cubes have twelve faces altogether. The two touching faces are internal.",
      rows: [
        { latex: "s=\\sqrt{250/10}", explanation: "Divide the surface area by ten exposed faces to find one face area. Its square root is the edge length." },
        { latex: "2s^3", explanation: "Cube the recovered edge length to find the volume of one cube. Double the result for the joined solid." },
      ],
      readResult: "Each edge measures 5. The two cubes enclose 250 cubic units.", audit: { row: 2, value: 250 },
    },
  },
  {
    id: "qb-049", title: "A product after shifting roots", skillId: "equivalent-expressions", difficulty: "Hard", provenance,
    prompt: "The roots of $x^2-9x+14$ are $r$ and $s$. What is $(r+3)(s+3)$?",
    answer: "50",
    hint: "Read the root sum and product from the quadratic coefficients.",
    solution: {
      mathSolution: "The polynomial factors as (x − 2)(x − 7), giving roots 2 and 7. Thus (r + 3)(s + 3) = 5 × 10 = 50.",
      kind: "desmos", idea: "Read the root sum and product from the quadratic coefficients.",
      mathRequired: "For a monic quadratic, the root sum is the negative linear coefficient and the root product is the constant term.",
      rows: [
        { latex: "14+3(9)+3^2", explanation: "Expand the requested product as the original product plus three times the sum plus nine. Use the given coefficients." },
      ],
      readResult: "The expression equals 50. The roots 2 and 7 also give 5 times 10.", audit: { row: 1, value: 50 },
    },
  },
  {
    id: "qb-050", title: "A ramp seen from above", skillId: "right-triangle-trig", difficulty: "Hard", provenance,
    prompt: "A ramp rises 7 meters over a horizontal distance of 24 meters. A second ramp has the same angle of elevation and is 40 meters long along its slope. How many meters does the second ramp rise?",
    answer: "11.2",
    hint: "Compare the rise to the sloped length using the first ramp.",
    solution: {
      mathSolution: "The first ramp has slope length √(7² + 24²) = 25. Similarity gives the same rise-to-length ratio, so the second rise is 40 × 7/25 = 11.2 meters.",
      kind: "desmos", idea: "Compare the rise to the sloped length using the first ramp.",
      mathRequired: "Equal angles produce similar right triangles. The sloped length is the hypotenuse.",
      rows: [
        { latex: "40\\cdot\\frac{7}{\\sqrt{7^2+24^2}}", explanation: "Find the first hypotenuse from its two legs. Multiply the shared rise-to-hypotenuse ratio by the second length." },
      ],
      readResult: "The first hypotenuse is 25 meters, so the second ramp rises 11.2 meters.", audit: { row: 1, value: 11.2 },
    },
  },
  {
    id: "qb-051", title: "Repeated percentage changes", skillId: "percentages", difficulty: "Hard", provenance,
    prompt: "A bicycle's price increases by 25% and then decreases by $p$ percent. The final price is 90% of its original price. What is $p$?",
    answer: "28",
    hint: "Choose 100 as the initial price and compare the final price to the increased price.",
    solution: {
      mathSolution: "Start at 100. After the increase the price is 125, and the final price is 90. The reduction is (125 − 90)/125 × 100% = 28%.",
      kind: "desmos", idea: "Choose 100 as the initial price and compare the final price to the increased price.",
      mathRequired: "The decrease is a percentage of the increased price.",
      rows: [
        { latex: "100\\left(1-\\frac{90}{125}\\right)", explanation: "Starting at 100 puts the increased price at 125 and final price at 90. Subtract the retained fraction from one and convert to percent." },
      ],
      readResult: "The decrease from 125 to 90 is 28%. Enter 28.", audit: { row: 1, value: 28 },
    },
  },
  {
    id: "qb-052", title: "A chord away from the center", skillId: "circles", difficulty: "Hard", provenance,
    prompt: "A circle has area $169\\pi$. A chord of length 10 lies $d$ units from its center. What is $d$?",
    answer: "12",
    hint: "Use half the chord as one leg of a right triangle.",
    solution: {
      mathSolution: "The area gives a radius of 13. The perpendicular from the center bisects the chord, forming a right triangle with legs d and 5. Thus d = √(13² − 5²) = 12.",
      kind: "desmos", idea: "Use half the chord as one leg of a right triangle.",
      mathRequired: "The perpendicular from the center bisects a chord. The radius is the hypotenuse.",
      rows: [
        { latex: "\\sqrt{169-(10/2)^2}", explanation: "The area gives the squared radius directly. Subtract the squared half-chord, then take the positive square root." },
      ],
      readResult: "The perpendicular distance from the center to the chord is 12 units.", audit: { row: 1, value: 12 },
    },
  },
];
