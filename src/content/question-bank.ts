import { BANK_BATCH_5 } from "./question-bank-batch-5";
import { BANK_BATCH_4 } from "./question-bank-batch-4";
import { BANK_GEOMETRY } from "./question-bank-geometry";
import { BANK_BATCH_3 } from "./question-bank-batch-3";
import { BANK_BATCH_2 } from "./question-bank-batch-2";
import { BANK_SKILLS } from "../lib/question-bank-skills";
import type { QuestionBankQuestion } from "../lib/question-bank-types";

// Original teaching questions. This is a local review batch, not licensed SAT test content.
// Import this catalog only from server components/handlers; guests receive one preview item.
export const BANK_PREVIEW_ID = "qb-001";
export { BANK_SKILLS };

const provenance = { kind: "original", author: "SolvePlot", batch: "batch-1", reviewStatus: "pending-user-review" } as const;

export const BANK_QUESTIONS: QuestionBankQuestion[] = [
  {
    id: "qb-001", title: "Find the missing input", skillId: "linear-one", difficulty: "Easy",
    prompt: "If $5x+8=43$, what is the value of $x$?", answer: "7",
    hint: "Desmos can graph an equation with only x. Look for the vertical line's x-coordinate.", provenance,
    solution: {
      mathSolution: "Subtract 8 from both sides to get 5x = 35. Divide by 5 to find x = 7.",
      kind: "desmos", idea: "Copy the equation without rearranging it. Desmos shows which x-value makes it true.",
      mathRequired: "Understand that a solution makes both sides equal and that x is the horizontal coordinate. Desmos handles the equation; you do not need to subtract or divide by hand.",
      rows: [{ latex: "5x+8=43", explanation: "This is the equation copied directly from the question. Desmos draws a vertical line at every x-value that makes it true. Select where the line crosses the horizontal axis and read the first coordinate." }],
      readResult: "The crossing is (7, 0), so its first coordinate is 7. Enter 7, the value of x; the 0 is the y-coordinate and is not the answer.",
      graphBounds: { left: -2, right: 12, bottom: -5, top: 5 },
    },
  },
  {
    id: "qb-002", title: "Read a linear model", skillId: "linear-functions", difficulty: "Easy",
    prompt: "The function $B(t)=90-6t$, where $0\\leq t\\leq15$, models the percentage of a sensor’s battery charge remaining $t$ hours after the sensor is turned on. According to the model, what percentage of the charge remains 4 hours after the sensor is turned on?",
    choices: ["24%", "66%", "84%", "96%"], answer: "66%",
    hint: "Define the given function, then ask Desmos for its value when the input is 4.", provenance,
    solution: {
      mathSolution: "In four hours the sensor loses 6 × 4 = 24 percentage points. Subtract from the starting charge: 90 − 24 = 66%.",
      kind: "desmos", idea: "Use the function exactly as given and let Desmos evaluate it at 4 hours.",
      mathRequired: "Recognize that time is the function input and battery percentage is the output. Desmos performs the multiplication and subtraction.",
      rows: [
        { latex: "B(t)=90-6t", explanation: "The 90 and 6 come directly from the battery model. B names the battery percentage, and t is time in hours. This row saves the rule so the next row can use it." },
        { latex: "B(4)", explanation: "The 4 is the number of hours asked about, and it is inside the given time interval. Desmos puts that input into the saved rule and calculates the remaining percentage. Read the number shown beside this row." },
      ],
      readResult: "Row 2 shows 66, which is the model's battery percentage after 4 hours. Select 66%; 24 is the amount lost, not the amount remaining.",
      audit: { row: 2, value: 66 },
    },
  },
  {
    id: "qb-003", title: "Use a given coordinate", skillId: "linear-two", difficulty: "Easy",
    prompt: "The point $(6,y)$ lies on the line $7x+4y=86$. What is the value of $y$?", answer: "11",
    hint: "The first coordinate gives x. Put 6 in its place and leave y for Desmos to find.", provenance,
    solution: {
      mathSolution: "Substitute 6 for x to get 42 + 4y = 86. Subtract 42 and divide by 4: y = 44/4 = 11.",
      kind: "desmos", idea: "Use the given x-coordinate in the original equation and read the remaining coordinate from its graph.",
      mathRequired: "Identify x as the first coordinate and replace x with the given 6. This is a substitution; Desmos performs the arithmetic and solves for y.",
      rows: [{ latex: "7(6)+4y=86", explanation: "The point's first coordinate tells us x is 6, so 7(6) replaces 7x in the original equation. Desmos draws a horizontal line where the remaining equation is true. Select its crossing with the vertical axis and read the second coordinate." }],
      readResult: "The crossing is (0, 11), so the horizontal line has y = 11. Enter 11; the original point is therefore (6, 11).",
      graphBounds: { left: -5, right: 10, bottom: -2, top: 16 },
    },
  },
  {
    id: "qb-004", title: "Two types of tickets", skillId: "linear-systems", difficulty: "Medium",
    prompt: "During the first hour a museum was open, it sold a total of 16 tickets and collected 41 dollars in ticket sales. Each ticket was either an adult ticket costing 3 dollars or a student ticket costing 2 dollars. How many of the tickets sold during this hour were adult tickets?",
    choices: ["7", "8", "9", "11"], answer: "9",
    hint: "Use one equation for the number of tickets and another for their total cost.", provenance,
    solution: {
      mathSolution: "Sixteen student tickets would bring in 32 dollars. Each adult ticket adds one dollar above that baseline, so 41 − 32 = 9 tickets were adult tickets.",
      kind: "desmos", idea: "Graph the ticket count and money total together. Their intersection satisfies both conditions.",
      mathRequired: "Translate the story into two equations: x counts adult tickets and y counts student tickets. You must read the intersection's x-coordinate; Desmos finds the intersection without hand elimination.",
      rows: [
        { latex: "x+y=16", explanation: "Let x count adult tickets and y count student tickets. Adding the two counts gives the stated total of 16. Desmos graphs every pair of counts that has that total." },
        { latex: "3x+2y=41", explanation: "Each adult ticket contributes 3 dollars and each student ticket contributes 2 dollars, so this row expresses the stated 41-dollar total. Desmos graphs that second condition. Select where the two lines meet to find counts that satisfy both." },
      ],
      readResult: "The lines meet at (9, 7). The first coordinate counts adult tickets, so select 9; the second coordinate counts student tickets.",
      graphBounds: { left: -1, right: 18, bottom: -1, top: 18 },
    },
  },
  {
    id: "qb-005", title: "Check two production limits", skillId: "linear-inequalities", difficulty: "Hard",
    prompt: "A print studio receives an order for $x$ small prints and $y$ large prints. To meet the studio’s production requirements, the order must satisfy both $4x+7y\\leq112$ and $3x+5y\\geq75$. Which of the following orders meets both requirements?",
    choices: ["(14, 9)", "(7, 9)", "(6, 14)", "(10, 10)"], answer: "(10, 10)",
    hint: "Test the coordinates in both expressions. A choice must pass both limits, not just one.", provenance,
    solution: {
      mathSolution: "Test (10, 10) in both constraints. The first total is 40 + 70 = 110 ≤ 112, and the second is 30 + 50 = 80 ≥ 75. The order satisfies both.",
      kind: "desmos", idea: "Store the choices as two matching lists, then calculate both quantities for every choice at once.",
      mathRequired: "Keep each choice's two coordinates paired in the same list position. Compare the first output with 112 and the second with 75, using the inequality directions. Desmos calculates the values; you do not substitute into eight separate expressions by hand.",
      rows: [
        { latex: "u=[14,7,6,10]", explanation: "These are the x-coordinates of choices A through D, in order. We use u to hold them as a list; square brackets group the four numbers. Keep this order so the result positions still match the choices." },
        { latex: "v=[9,9,14,10]", explanation: "These are the matching y-coordinates of choices A through D. Each position pairs with the same position in u. Desmos can now test all four coordinate pairs together." },
        { latex: "4u+7v", explanation: "This copies the expression from the first limit, with u and v representing the lists of choices. Desmos calculates one value per choice. A position passes this limit only if its value is at most 112." },
        { latex: "3u+5v", explanation: "This copies the expression from the second limit. Desmos again returns one value per choice in the same order. Look for a position that is at least 75 here and also passed the first limit." },
      ],
      readResult: "Row 3 gives [119, 91, 122, 110], and row 4 gives [87, 66, 88, 80]. Only position 4 has both a value at most 112 and a value at least 75. Select (10, 10), choice D.",
      audit: { row: 4, value: [87, 66, 88, 80] },
    },
  },
  {
    id: "qb-006", title: "Fit equivalent forms", skillId: "equivalent-expressions", difficulty: "Hard",
    prompt: "In the equation $(x+3)(2x-5)=ax^2+bx+c$, the numbers $a$, $b$, and $c$ are constants. If the equation is true for all real values of $x$, what is the value of $a+b+c$?", answer: "-12",
    hint: "Both sides are quadratics. A quadratic fit can find their coefficients without expanding the brackets by hand.", provenance,
    solution: {
      mathSolution: "Set x = 1 so the right side becomes a + b + c. The left side is (1 + 3)(2 − 5) = 4(−3) = −12.",
      kind: "desmos", idea: "Fit the two given forms at three different inputs, then have Desmos add the fitted coefficients.",
      mathRequired: "Recognize that each side is a quadratic and that agreement at three different inputs determines its three coefficients. The inputs 0, 1, and 2 are chosen test values, not information from the question. Desmos finds a, b, and c and adds them; you do not need to expand the factors by hand.",
      rows: [
        { latex: "x_1=[0,1,2]", explanation: "We choose three different inputs because the given quadratic has three unknown coefficients. The list name x_1 holds those inputs, and the square brackets group them. No one of these numbers is a proposed answer." },
        { latex: "(x_1+3)(2x_1-5)\\sim ax_1^2+bx_1+c", explanation: "Both expressions are copied from the identity, using the input list in place of x. The ~ sign asks Desmos to find a, b, and c so both sides match at those inputs. Read the fitted parameters below the row; do not create separate sliders for them." },
        { latex: "a+b+c", explanation: "This is exactly the combination the question asks for. Desmos adds the fitted coefficients automatically. Read this row's number rather than adding the parameters yourself." },
      ],
      readResult: "The fit gives a = 2, b = 1, and c = -15. Row 3 adds them and shows -12, so enter -12.",
      audit: { row: 3, value: -12 },
    },
  },
  {
    id: "qb-007", title: "Find the farther crossing", skillId: "nonlinear-equations", difficulty: "Hard",
    prompt: "What is the greater solution of $(x-1)^2=2x+7$, rounded to the nearest hundredth?", answer: "5.16", numericTolerance: 0.000001,
    hint: "Graph each side and compare the x-coordinates where the graphs meet.", provenance,
    solution: {
      mathSolution: "Expand and collect terms to get x² − 4x − 6 = 0. Completing the square gives (x − 2)² = 10. The larger root is 2 + √10 ≈ 5.16.",
      kind: "desmos", idea: "The equation is true where its left and right sides have the same height. Read the farther-right intersection.",
      mathRequired: "Understand that intersection x-coordinates solve the original equation, choose the greater x-value, and round to two decimal places. Desmos finds the intersections; no expansion or quadratic formula is needed.",
      rows: [
        { latex: "y=(x-1)^2", explanation: "This copies the equation's left side and uses y to graph its value. Desmos draws a parabola. Keep it visible while adding the right side in the next row." },
        { latex: "y=2x+7", explanation: "This copies the equation's right side. Desmos draws a line, and the two crossing points show where both sides have equal values. Select the farther-right crossing and read its x-coordinate." },
      ],
      readResult: "The farther-right intersection has x approximately 5.16228. Rounded to the nearest hundredth, that is 5.16. Enter 5.16, not the intersection's y-coordinate.",
      graphBounds: { left: -4, right: 8, bottom: -2, top: 26 },
    },
  },
  {
    id: "qb-008", title: "Evaluate an exponential model", skillId: "nonlinear-functions", difficulty: "Medium",
    prompt: "The function $M(t)=480(0.8)^{t/3}$ models the mass, in grams, of a sample $t$ days after the start of an experiment. According to the model, what is the mass of the sample, in grams, 6 days after the experiment begins?",
    choices: ["384 grams", "307.2 grams", "96 grams", "122.88 grams"], answer: "307.2 grams",
    hint: "Copy the function as written, including t/3 in the exponent, then evaluate M(6).", provenance,
    solution: {
      mathSolution: "Six days is 6/3 = 2 decay periods. Multiply the initial mass by 0.8 twice: 480 × 0.64 = 307.2 grams.",
      kind: "desmos", idea: "Evaluate the original model at the requested time. Keep the exponent unchanged.",
      mathRequired: "Use 6 as the time input and keep the entire fraction t/3 in the exponent. Desmos calculates the exponent and multiplication automatically.",
      rows: [
        { latex: "M(t)=480(0.8)^{t/3}", explanation: "All numbers in this row come from the given model. M names the mass in grams, and t is the time in days; the exponent t/3 counts three-day periods. This row saves the rule for Desmos to evaluate." },
        { latex: "M(6)", explanation: "The input 6 comes from the requested six days. Desmos uses that input throughout the saved rule and calculates the mass. Read the value displayed beside this row." },
      ],
      readResult: "Row 2 shows 307.2. The model measures grams, so select 307.2 grams; no unit conversion is needed.",
      audit: { row: 2, value: 307.2 },
    },
  },
  {
    id: "qb-009", title: "Mix by a ratio", skillId: "ratios-units", difficulty: "Easy",
    prompt: "A drink mixes concentrate and water in the ratio $3:8$ by volume. How many milliliters of concentrate are needed to make 550 milliliters of the drink?", answer: "150",
    hint: "The total drink has 3 + 8 parts, and 3 of those parts are concentrate.", provenance,
    solution: {
      mathSolution: "There are 3 + 8 = 11 equal parts, each containing 550/11 = 50 mL. Three parts contain 150 mL.",
      kind: "desmos", idea: "Find the concentrate's share of the full mixture and let Desmos multiply by the total volume.",
      mathRequired: "Interpret the ratio as 3 concentrate parts out of 3 + 8 total parts. This fraction is a setup you must understand; Desmos performs its arithmetic and multiplication by 550.",
      rows: [{ latex: "550\\cdot\\frac{3}{3+8}", explanation: "The 550 is the total volume, and 3 and 8 are the given ratio parts. The fraction 3/(3+8) is the share of the drink made of concentrate. Desmos calculates that share of 550; read the displayed amount." }],
      readResult: "The row returns 150. Because the total was measured in milliliters, enter 150 milliliters of concentrate.",
      audit: { row: 1, value: 150 },
    },
  },
  {
    id: "qb-010", title: "Undo two price changes", skillId: "percentages", difficulty: "Medium",
    prompt: "A shop increased a jacket's original price by 18%, then reduced the increased price by 25%. Its final price was 212.40 dollars. What was its original price in dollars?", answer: "240",
    hint: "An 18% increase multiplies by 1 + 18/100. A 25% decrease then multiplies that result by 1 - 25/100.", provenance,
    solution: {
      mathSolution: "Let p be the original price. The two changes give 1.18 × 0.75p = 212.40. Divide by 0.885 to recover p = 240 dollars.",
      kind: "desmos", idea: "Write the two price changes in their original order and fit the starting price to the final price.",
      mathRequired: "Translate each percentage change into a multiplier, remembering that the discount applies to the increased price. Desmos fits the starting price; no dividing or reversing the changes by hand is required.",
      rows: [
        { latex: "p(1+18/100)(1-25/100)\\sim212.4", explanation: "We introduce p for the unknown original price. The two multipliers represent the stated 18% increase and subsequent 25% decrease, and 212.4 is the given final price. The ~ sign tells Desmos to adjust p until the prices match; read the fitted p below the row." },
        { latex: "p", explanation: "This displays the original price that Desmos fitted in the first row. Entering p alone here is a readout of that existing fitted value, not a new slider. Read the displayed number in dollars." },
      ],
      readResult: "The fit and row 2 show p = 240. Enter 240 dollars as the original price; 212.40 dollars was the final price after both changes.",
      audit: { row: 2, value: 240 },
    },
  },
  {
    id: "qb-011", title: "Complete a data set", skillId: "one-variable-data", difficulty: "Easy",
    prompt: "A data set contains the six values $6,8,10,12,14,n$. If its mean is 11, what is the value of $n$?",
    choices: ["11", "14", "16", "20"], answer: "16",
    hint: "The mean command works on a list. Fit the missing list value so its mean is 11.", provenance,
    solution: {
      mathSolution: "Six numbers averaging 11 must total 66. The five known values total 50, so n = 66 − 50 = 16.",
      kind: "desmos", idea: "Use Desmos's mean command on the original data and fit the missing entry.",
      mathRequired: "Understand that the mean is the sum divided by the number of values. Desmos performs that calculation and finds the missing value; no manual total is needed.",
      rows: [
        { latex: "\\operatorname{mean}([6,8,10,12,14,n])\\sim11", explanation: "The list contains the five given values and the unknown n. The mean command averages all six entries, and ~ asks Desmos to adjust n until that average is the stated 11. Read the fitted n beneath this row." },
        { latex: "n", explanation: "This repeats the fitted missing value as a clear numeric readout. Desmos already found n in the previous row, so do not create a separate slider for it. Compare this number with the answer choices." },
      ],
      readResult: "Row 2 shows 16. Select 16, the missing sixth value; 11 is the mean of the entire data set.",
      audit: { row: 2, value: 16 },
    },
  },
  {
    id: "qb-012", title: "Use a quadratic data model", skillId: "two-variable-data", difficulty: "Hard",
    prompt: "A quadratic model $P(t)=at^2+bt+c$ passes through the data points $(0,4)$, $(2,16)$, and $(4,40)$. What value does this model predict for $P(6)$?", answer: "76",
    hint: "Fit the stated quadratic model to all three points, then evaluate it at 6.", provenance,
    solution: {
      mathSolution: "At equally spaced inputs the outputs increase by 12 and then 24. A quadratic has constant second differences, so the next increase is 24 + 12 = 36. Thus P(6) = 40 + 36 = 76.",
      kind: "desmos", idea: "Keep the data in two matching lists and use quadratic regression to find the model before evaluating it.",
      mathRequired: "Match each input to its output and recognize that the question specifically supplies a quadratic model. Desmos fits the three coefficients and evaluates the model; this prediction follows the model, not a guarantee about future real-world data.",
      rows: [
        { latex: "x_1=[0,2,4]", explanation: "These are the first coordinates of the three given data points. The list x_1 stores the inputs in their original order. Use the same order for the outputs in the next row." },
        { latex: "y_1=[4,16,40]", explanation: "These are the matching second coordinates, or model outputs. Each entry pairs with the input in the same position of x_1. Desmos now has all three points to fit." },
        { latex: "y_1\\sim ax_1^2+bx_1+c", explanation: "This copies the question's quadratic model using the two data lists. The ~ sign tells Desmos to find a, b, and c that make the model match the outputs; a controls the squared term, b the linear term, and c the value at input zero. Read the fitted coefficients below the row, then use them in the next row." },
        { latex: "a(6)^2+b(6)+c", explanation: "The 6 is the requested model input. This row uses the coefficients already fitted and lets Desmos calculate the quadratic's output at 6. Read the resulting value without substituting the coefficient values by hand." },
      ],
      readResult: "Desmos fits a = 1.5, b = 3, and c = 4. Row 4 evaluates the model and shows 76, so enter 76 for P(6).",
      audit: { row: 4, value: 76 },
    },
  },
  {
    id: "qb-013", title: "Choose the right probability group", skillId: "probability", difficulty: "Medium",
    prompt: "A club has 40 members. Of its 24 chess players, 18 also participate in robotics. If one chess player is chosen at random, what is the probability that this person also participates in robotics?",
    choices: ["9/20", "3/5", "7/10", "3/4"], answer: "3/4",
    hint: "The person is chosen from the chess players, not from all 40 members.", provenance,
    solution: {
      mathSolution: "The selection is restricted to the 24 chess players. Eighteen of those also do robotics, so the probability is 18/24 = 3/4.",
      kind: "desmos", idea: "Use only the group the question says is being sampled, then calculate its share who participate in robotics.",
      mathRequired: "Interpret the condition 'one chess player' to choose 24 as the denominator rather than 40. Desmos performs the division; recognizing the correct group is the essential mathematical step.",
      rows: [{ latex: "18/24", explanation: "The 18 counts chess players who also do robotics, and 24 counts all chess players who could be selected. Dividing favorable outcomes by possible outcomes gives the conditional probability. Desmos calculates that fraction; compare the resulting decimal with the choices." }],
      readResult: "The row shows 0.75, which is the same as 3/4. Select 3/4; dividing by all 40 members would answer a different question.",
      audit: { row: 1, value: 0.75 },
    },
  },
  {
    id: "qb-014", title: "Interpret a survey estimate", skillId: "inference", difficulty: "Medium",
    prompt: "A random sample of residents estimates that 48% of all residents support a new bike route, with a margin of error of 4 percentage points. Which statement correctly interprets the reported estimate?",
    choices: ["Exactly 48% of all residents support the route.", "The estimate gives a plausible interval of 44% to 52% for population support.", "At least 52% of all residents must support the route.", "The survey proves that adding the route changes residents' opinions."],
    answer: "The estimate gives a plausible interval of 44% to 52% for population support.",
    hint: "A margin of error describes uncertainty around an estimate. It is not a guarantee of the exact population percentage.", provenance,
    solution: {
      mathSolution: "Subtract and add the margin in percentage points: 48 − 4 = 44 and 48 + 4 = 52. Population support plausibly lies between 44% and 52%.",
      kind: "conceptual", idea: "The margin of error extends four percentage points on each side of the 48% estimate. Interpret that interval as uncertainty, not certainty.",
      mathRequired: "Subtract and add 4 percentage points to 48, and understand the difference between a sample estimate and a guaranteed population value. Desmos offers no meaningful shortcut for interpreting that uncertainty.",
      rows: [],
      readResult: "The reported interval runs from 44% to 52%. Select the statement calling it a plausible interval; neither an exact population percentage nor a causal effect is established by this survey.",
    },
  },
  {
    id: "qb-015", title: "Evaluate a study's claim", skillId: "statistical-claims", difficulty: "Easy",
    prompt: "Students at a school chose whether to join a voluntary morning running club. At the end of the term, club members reported less stress on average than nonmembers. The school did not randomly assign students to groups. Which conclusion is justified?",
    choices: ["Joining the club is guaranteed to reduce every student's stress.", "The study proves that running caused the lower stress.", "Club membership was associated with lower reported stress, but this study alone does not establish causation.", "Random assignment occurred because students chose their own groups."],
    answer: "Club membership was associated with lower reported stress, but this study alone does not establish causation.",
    hint: "Choosing one's own group is different from random assignment. Other differences between the groups could explain the result.", provenance,
    solution: {
      mathSolution: "Students chose their own groups, so the groups could already differ in ways related to stress. The lower average shows an association; it cannot establish that joining reduced stress.",
      kind: "conceptual", idea: "Distinguish an observed relationship from an effect demonstrated by a randomized experiment.",
      mathRequired: "Recognize voluntary participation as self-selection and understand that other group differences may influence stress. This is study-design reasoning; Desmos has no useful calculation to perform here.",
      rows: [],
      readResult: "Select the association statement. The groups differed in reported stress, but students chose their groups, so the observation alone cannot show that the club caused the difference.",
    },
  },
  {
    id: "qb-016", title: "Combine two volumes", skillId: "area-volume", difficulty: "Hard",
    prompt: "A solid consists of a cylinder and a cone joined along their circular bases. Both have radius 3 centimeters, the cone has height 4 centimeters, and the total volume is $84\\pi$ cubic centimeters. What is the cylinder's height in centimeters?",
    answer: "8",
    hint: "Add the cylinder's volume to the cone's volume. Use h for the unknown cylinder height.", provenance,
    solution: {
      mathSolution: "The cone occupies π × 3² × 4/3 = 12π cubic centimeters. The cylinder occupies 72π, so its height is 72π/(9π) = 8 cm.",
      kind: "desmos", idea: "Enter the volume formulas with the given dimensions and fit the one missing height.",
      mathRequired: "Recognize cylinder volume as pi times radius squared times height, cone volume as one third of that, and add the two volumes. These formulas are the setup; Desmos calculates the volumes and solves for h.",
      rows: [
        { latex: "\\pi(3)^2h+\\frac{1}{3}\\pi(3)^2(4)\\sim84\\pi", explanation: "The first term is cylinder volume with the given radius 3 and unknown height h. The second term is cone volume with radius 3 and height 4, using the formula's one-third factor; 84pi is the stated total. The ~ sign asks Desmos to find h so the two volumes add to that total." },
        { latex: "h", explanation: "This shows the cylinder height fitted in the first row. Desmos calculates its value using the total volume and the cone's given dimensions. Read the number beside this row as a height in centimeters." },
      ],
      readResult: "Row 2 shows h = 8. Enter 8 centimeters as the cylinder's height; the cone's height remains the given 4 centimeters.",
      audit: { row: 2, value: 8 },
    },
  },
  {
    id: "qb-017", title: "Match corresponding sides", skillId: "lines-triangles", difficulty: "Medium",
    prompt: "Triangles ABC and DEF are similar, with A corresponding to D, B to E, and C to F. Side AB has length 6, side BC has length 10, and side EF has length 25. What is the length of DE?", answer: "15",
    hint: "AB corresponds to DE, and BC corresponds to EF. Keep those pairings in the proportion.", provenance,
    solution: {
      mathSolution: "BC corresponds to EF, giving a scale factor of 25/10 = 2.5. Apply it to AB: DE = 6 × 2.5 = 15.",
      kind: "desmos", idea: "Use the stated correspondence to form a proportion, then let Desmos find the missing side.",
      mathRequired: "Recognize that corresponding sides of similar triangles share a scale factor and match AB with DE and BC with EF. Desmos solves the proportion; you do not need to cross-multiply by hand.",
      rows: [
        { latex: "6/10\\sim d/25", explanation: "The ratio 6/10 compares AB with BC in the first triangle. We introduce d for DE, so d/25 compares the matching sides DE and EF in the second triangle. The ~ sign tells Desmos to find d that makes the ratios equal." },
        { latex: "d", explanation: "This displays the side length found by the fit. The name d stands only for the unknown length DE, not a new vertex. Read the positive number beside this row." },
      ],
      readResult: "Row 2 shows d = 15. Enter 15 as the length of DE; it corresponds to the side of length 6, not the side of length 10.",
      audit: { row: 2, value: 15 },
    },
  },
  {
    id: "qb-018", title: "Find a trigonometric ratio", skillId: "right-triangle-trig", difficulty: "Medium",
    prompt: "Triangle ABC has a right angle at C, with AC = 9 and BC = 12. What is the value of $\\sin B$?",
    choices: ["3/5", "4/5", "3/4", "5/3"], answer: "3/5",
    hint: "For angle B, AC is the opposite side and AB is the hypotenuse. Find the hypotenuse with the Pythagorean theorem.", provenance,
    solution: {
      mathSolution: "The hypotenuse is √(9² + 12²) = 15. Across from B is AC, so sin B = 9/15 = 3/5.",
      kind: "desmos", idea: "Use the given legs to calculate the hypotenuse, then divide the side opposite angle B by it.",
      mathRequired: "Identify the opposite side relative to B, know sine means opposite divided by hypotenuse, and use the Pythagorean theorem for the missing hypotenuse. Desmos calculates the square root and division; these formula choices are still mathematical reasoning.",
      rows: [{ latex: "9/\\sqrt{9^2+12^2}", explanation: "The numerator 9 is AC, the side opposite angle B. The square root comes from the Pythagorean theorem and calculates hypotenuse AB using the two given legs. Desmos divides opposite by hypotenuse to calculate sin B; read the decimal result." }],
      readResult: "The row shows 0.6, equivalent to 3/5. Select 3/5; 4/5 would use the other leg and give cos B instead.",
      audit: { row: 1, value: 0.6 },
    },
  },
  {
    id: "qb-019", title: "Measure an arc", skillId: "circles", difficulty: "Medium",
    prompt: "A circle has radius 10. Its minor arc AB is intercepted by a central angle of 72 degrees. The length of this arc is $s\\pi$. What is the value of $s$?", answer: "4",
    hint: "The arc is 72/360 of a full circle. A full circumference is 2pi times the radius.", provenance,
    solution: {
      mathSolution: "A 72° arc spans 72/360 = 1/5 of the circle. Its length is (1/5)(2π × 10) = 4π, giving s = 4.",
      kind: "desmos", idea: "Make the arc the same fraction of the circumference as its angle is of a full turn.",
      mathRequired: "Know that a full turn is 360 degrees and circumference is 2pi times radius, and translate the stated arc length s*pi into that relationship. Desmos fits s; there is no need to cancel pi or rearrange the equation by hand.",
      rows: [
        { latex: "s\\pi\\sim(72/360)(2\\pi(10))", explanation: "The left side is the arc length form s*pi supplied in the question. On the right, 72/360 is the fraction of a full turn, and 2pi(10) is the circumference using radius 10. The ~ sign asks Desmos to find s so these arc lengths match." },
        { latex: "s", explanation: "This reads the fitted multiplier s from the first row. The question asks for that multiplier, not for the full arc length s*pi. Read the number beside this row." },
      ],
      readResult: "Row 2 shows s = 4. Enter 4; the arc itself has length 4pi, but pi is not part of the requested answer.",
      audit: { row: 2, value: 4 },
    },
  },
  {
    id: "qb-020", title: "Use both known roots", skillId: "nonlinear-equations", difficulty: "Hard",
    prompt: "The equation $2x^2+px+q=0$ has solutions $x=-3$ and $x=5$. What is the value of $p+q$?", answer: "-34",
    hint: "At each given root, the original polynomial must equal zero. Fit p and q to those two facts together.", provenance,
    solution: {
      mathSolution: "The roots and leading coefficient give 2(x + 3)(x − 5) = 2x² − 4x − 30. Read off p + q = −4 − 30 = −34.",
      kind: "desmos", idea: "Use the two known roots as a list of inputs and fit the original polynomial to zero at both.",
      mathRequired: "Understand that a root makes the polynomial equal zero, and that both given roots are needed to determine the two unknown coefficients. Desmos fits p and q and adds them; no factoring or coefficient-comparison formula is required.",
      rows: [
        { latex: "u=[-3,5]", explanation: "These are the two roots copied from the question. The list name u stores both inputs together. Keeping both roots gives Desmos two conditions for the two unknown coefficients." },
        { latex: "[0,0]\\sim2u^2+pu+q", explanation: "The right side is the original polynomial evaluated at the input list. The two zeros are the outputs required at its two roots, and ~ asks Desmos to fit p and q so both conditions hold. Read the fitted coefficients below the row, then use them in the last row." },
        { latex: "p+q", explanation: "This is the combination requested in the question. Desmos adds the fitted coefficients automatically. Read the result beside this row rather than adding them by hand." },
      ],
      readResult: "The fit gives p = -4 and q = -30. Row 3 adds them and shows -34, so enter -34.",
      audit: { row: 3, value: -34 },
    },
  },
  ...BANK_BATCH_2,
  ...BANK_BATCH_3,
  ...BANK_BATCH_4,
  ...BANK_GEOMETRY,
  ...BANK_BATCH_5,
];

export const BANK_QUESTION_SUMMARIES = BANK_QUESTIONS.map(({ id, title, skillId, difficulty }) => ({ id, title, skillId, difficulty }));
