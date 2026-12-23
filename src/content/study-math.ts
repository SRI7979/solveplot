import type { Item } from "../lib/study-tools";

// Original practice items for guests. Keep IDs stable for saved attempts and notes.
const rates = "Ratios, rates, proportions, and units";
const data = "One-variable data: center and spread";
const probability = "Probability and conditional probability";
const functions = "Nonlinear functions";
const expressions = "Equivalent expressions";
const solids = "Area and volume";
const triangles = "Right triangles and trigonometry";
const circles = "Circles";

export const studyMath: Item[] = [
  {
    id: "study-map-scale",
    subject: "Math",
    skill: rates,
    difficulty: "Easy",
    prompt:
      "On a trail map, 1 centimeter represents 320 meters. A path on the map is 7.5 centimeters long. What is the actual length of the path, in kilometers? (1 kilometer = 1,000 meters)",
    choices: ["0.24", "2.4", "24", "240"],
    answer: "2.4",
    why: "The path is 7.5 × 320 = 2,400 meters long. Dividing by 1,000 converts this length to 2.4 kilometers.",
  },
  {
    id: "study-print-run",
    subject: "Math",
    skill: rates,
    difficulty: "Medium",
    prompt:
      "One press prints 90 posters every 5 minutes, and a second press prints 72 posters every 6 minutes. Both presses run at their respective constant rates. If the first press runs alone for 10 minutes, how many additional minutes must both presses run together to produce a total of 900 posters?",
    answer: "24",
    why: "The presses print 18 and 12 posters per minute. The first press prints 180 posters in the first 10 minutes. At the combined rate of 30 per minute, the remaining 720 posters take 24 minutes.",
  },
  {
    id: "study-sheet-density",
    subject: "Math",
    skill: rates,
    difficulty: "Hard",
    prompt:
      "A solid rectangular sheet measures 4 meters long, 50 centimeters wide, and 2 millimeters thick. The material has a density of 1.8 grams per cubic centimeter. What is the mass of the sheet, in kilograms? (1 meter = 100 centimeters, 1 centimeter = 10 millimeters, and 1 kilogram = 1,000 grams)",
    choices: ["0.72", "7.2", "72", "720"],
    answer: "7.2",
    why: "In centimeters the dimensions are 400, 50, and 0.2. The volume is 4,000 cubic centimeters. The mass is 4,000 × 1.8 = 7,200 grams, or 7.2 kilograms.",
  },
  {
    id: "study-rainfall-range",
    subject: "Math",
    skill: data,
    difficulty: "Easy",
    prompt:
      "A rain gauge recorded 11, 6, 17, 6, 14, and 9 millimeters of rain on six days. What is the range, in millimeters, of these measurements?",
    answer: "11",
    why: "The greatest measurement is 17 and the least is 6. The range is their difference, 11.",
  },
  {
    id: "study-clock-offset",
    subject: "Math",
    skill: data,
    difficulty: "Medium",
    prompt:
      "A timing device recorded the duration of each of 40 trials as exactly 3 seconds longer than the actual duration. When the measurements are corrected, how do their mean and standard deviation change?",
    choices: [
      "Both decrease by 3 seconds.",
      "Only the standard deviation decreases.",
      "The mean increases by 3 seconds and the standard deviation stays the same.",
      "The mean decreases by 3 seconds and the standard deviation stays the same.",
    ],
    answer:
      "The mean decreases by 3 seconds and the standard deviation stays the same.",
    why: "Subtracting 3 from every duration lowers the mean by 3. Each value stays the same distance from the mean, so the standard deviation stays the same.",
  },
  {
    id: "study-combined-mean",
    subject: "Math",
    skill: data,
    difficulty: "Hard",
    prompt:
      "The mean mass of 12 samples was 35 grams. These samples were combined with 8 other samples, and one sample with a mass of 28 grams was then removed. The mean mass of the remaining 19 samples was 40 grams. What was the mean mass, in grams, of the 8 added samples?",
    choices: ["41", "44", "46", "49"],
    answer: "46",
    why: "The 19 remaining samples had a total mass of 760 grams. Restoring the removed sample gives 788 grams. The original 12 samples weighed 420 grams in total, so the added samples averaged (788 − 420) ÷ 8 = 46 grams.",
  },
  {
    id: "study-habitat-survey",
    subject: "Math",
    skill: probability,
    difficulty: "Easy",
    prompt:
      "A biologist labeled 50 recorded bird calls by habitat. Of these, 18 were from wetlands, 12 were from grasslands, and the rest were from forests. If one recording is selected at random, what is the probability that it was from a forest?",
    choices: ["0.24", "0.4", "0.6", "0.76"],
    answer: "0.4",
    why: "There are 50 − 18 − 12 = 20 forest recordings. The probability is 20 out of 50, or 0.4.",
  },
  {
    id: "study-chorus",
    subject: "Math",
    skill: probability,
    difficulty: "Medium",
    prompt:
      "Of 96 students in a music program, 40 sing in the chorus. Of the students who sing in the chorus, 16 also play in the orchestra. If a student is selected at random from those who sing in the chorus, what is the probability that the student does not play in the orchestra?",
    answer: "0.6",
    why: "Only the 40 chorus members are eligible. Of those, 40 − 16 = 24 do not play in the orchestra, so the probability is 24/40, or 0.6.",
  },
  {
    id: "study-exhibit-overlap",
    subject: "Math",
    skill: probability,
    difficulty: "Hard",
    prompt:
      "Every visitor in a group toured the sculpture exhibit, the photography exhibit, or both. For a visitor selected at random from the group, the probability of having toured the sculpture exhibit is 0.70 and the probability of having toured the photography exhibit is 0.55. Given that the visitor toured the photography exhibit, what is the probability that the visitor also toured the sculpture exhibit?",
    choices: ["$5/11$", "$5/14$", "$1/4$", "$7/10$"],
    answer: "$5/11$",
    why: "Since all visitors saw at least one exhibit, the fraction who saw both is 0.70 + 0.55 − 1 = 0.25. Among photography visitors, the fraction who saw both is 0.25/0.55 = 5/11.",
  },
  {
    id: "study-starting-population",
    subject: "Math",
    skill: functions,
    difficulty: "Easy",
    prompt:
      "The function $P(t)=450(1.08)^t$ models the number of plants in a greenhouse $t$ months after a project began. Which value represents the number of plants at the start of the project?",
    choices: ["450", "486", "530", "810"],
    answer: "450",
    why: "The project started at $t=0$. Since $1.08^0=1$, the model gives $P(0)=450$ plants.",
    method:
      "Enter P(t) = 450(1.08)^t in Desmos, then evaluate P(0) on the next line.",
  },
  {
    id: "study-exponential-ratio",
    subject: "Math",
    skill: functions,
    difficulty: "Medium",
    prompt:
      "For the function $f(x)=ab^x$, where $a$ and $b$ are positive constants, $f(2)=18$ and $f(5)=486$. What is the value of $b$?",
    answer: "3",
    why: "Dividing $f(5)$ by $f(2)$ cancels $a$ and gives $b^3=486/18=27$. The positive cube root of 27 is 3.",
    method:
      "Graph y = 18x³ and y = 486. Read the x-coordinate of their intersection to find the growth factor for one interval.",
  },
  {
    id: "study-transformed-minimum",
    subject: "Math",
    skill: functions,
    difficulty: "Hard",
    prompt:
      "A function $f$ has a minimum value of $-4$ that occurs only at $x=7$. The function $g$ is defined by $g(x)=3-2f(2x+1)$. At which point does the graph of $y=g(x)$ attain its maximum?",
    choices: ["$(3,-5)$", "$(3,11)$", "$(4,11)$", "$(7,11)$"],
    answer: "$(3,11)$",
    why: "Multiplication by −2 makes the minimum of $f$ the maximum of $g$. Its input must satisfy $2x+1=7$, giving $x=3$. The output is $3-2(-4)=11$.",
  },
  {
    id: "study-combine-lengths",
    subject: "Math",
    skill: expressions,
    difficulty: "Easy",
    prompt: "Which expression is equivalent to $4(2x-3)+5(x+1)$?",
    choices: ["$13x-7$", "$13x+2$", "$13x-17$", "$18x-7$"],
    answer: "$13x-7$",
    why: "Distribute both factors to get $8x-12+5x+5$. Combining the terms gives $13x-7$.",
  },
  {
    id: "study-fourth-power",
    subject: "Math",
    skill: expressions,
    difficulty: "Medium",
    prompt:
      "For $x>2$, which expression is equivalent to $\\frac{x^4-16}{x-2}$?",
    choices: [
      "$(x-2)(x^2+4)$",
      "$(x+2)(x^2-4)$",
      "$(x+2)^3$",
      "$(x+2)(x^2+4)$",
    ],
    answer: "$(x+2)(x^2+4)$",
    why: "Factor the numerator twice as a difference of squares to get $(x-2)(x+2)(x^2+4)$. Since $x>2$, cancel the nonzero factor $x-2$.",
  },
  {
    id: "study-coefficient",
    subject: "Math",
    skill: expressions,
    difficulty: "Hard",
    prompt:
      "For all values of $x$, the expression $(2x-3)(x^2+ax+b)$ is equivalent to $2x^3+7x^2+cx-12$, where $a$, $b$, and $c$ are constants. What is the value of $c$?",
    answer: "-7",
    why: "The constant term gives $-3b=-12$, so $b=4$. The coefficient of $x^2$ gives $2a-3=7$, so $a=5$. The coefficient of $x$ is $2b-3a=8-15=-7$.",
  },
  {
    id: "study-trapezoid",
    subject: "Math",
    skill: solids,
    difficulty: "Easy",
    prompt:
      "Two parallel sides of a trapezoid measure 8 centimeters and 14 centimeters. The perpendicular distance between these sides is 5 centimeters. What is the area, in square centimeters, of the trapezoid?",
    choices: ["15", "30", "40", "55"],
    answer: "55",
    why: "Multiply the average length of the parallel sides by the height. The area is $(8+14)\\times5/2=55$ square centimeters.",
  },
  {
    id: "study-wax-casts",
    subject: "Math",
    skill: solids,
    difficulty: "Medium",
    prompt:
      "A solid cylinder of wax has radius 4 centimeters and height 12 centimeters. It is melted and recast as solid spheres, each with radius 2 centimeters. If no wax is lost and the volume is unchanged, how many spheres are made?",
    answer: "18",
    why: "The cylinder has volume $\\pi(4)^2(12)=192\\pi$. Each sphere has volume $4\\pi(2)^3/3=32\\pi/3$. Dividing the two volumes gives 18.",
  },
  {
    id: "study-open-box",
    subject: "Math",
    skill: solids,
    difficulty: "Hard",
    prompt:
      "An open rectangular box has a square base and no lid. Its height is 3 times the side length of the base. If the total area of the base and four side faces is 325 square inches, what is the volume of the box, in cubic inches?",
    choices: ["125", "225", "375", "625"],
    answer: "375",
    why: "Let $s$ be the base side length. The total area is $s^2+4s(3s)=13s^2$, so $s^2=25$ and $s=5$. The height is 15, and the volume is $25(15)=375$.",
  },
  {
    id: "study-diagonal",
    subject: "Math",
    skill: triangles,
    difficulty: "Easy",
    prompt:
      "A rectangular display has a diagonal of 41 inches and a height of 9 inches. What is the width of the display, in inches?",
    answer: "40",
    why: "The diagonal is the hypotenuse. By the Pythagorean theorem the width is $\\sqrt{41^2-9^2}=\\sqrt{1600}=40$.",
  },
  {
    id: "study-complement",
    subject: "Math",
    skill: triangles,
    difficulty: "Medium",
    prompt:
      "In triangle $ABC$, angle $C$ is a right angle. If $\\sin A=5/13$, what is the value of $\\cos B$?",
    choices: ["$5/13$", "$5/12$", "$12/13$", "$13/5$"],
    answer: "$5/13$",
    why: "Angles A and B are complementary. The side opposite A is adjacent to B, and both ratios use the same hypotenuse. Thus $\\cos B=\\sin A=5/13$.",
  },
  {
    id: "study-altitude",
    subject: "Math",
    skill: triangles,
    difficulty: "Hard",
    prompt:
      "In right triangle $ABC$, the right angle is at $C$. Point $D$ lies on hypotenuse $AB$, and $CD$ is perpendicular to $AB$. If $AD=9$ and $DB=16$, what is the area of triangle $ABC$?",
    choices: ["60", "72", "120", "150"],
    answer: "150",
    why: "The two smaller right triangles are similar, so $9/CD=CD/16$. This gives $CD=12$. With base $AB=25$ and height 12, the area is $25(12)/2=150$.",
  },
  {
    id: "study-wheel",
    subject: "Math",
    skill: circles,
    difficulty: "Easy",
    prompt:
      "A wheel has a diameter of 32 centimeters. What distance, in centimeters, does the wheel travel as it rolls through 3 complete rotations without slipping?",
    choices: ["$32\\pi$", "$48\\pi$", "$96\\pi$", "$192\\pi$"],
    answer: "$96\\pi$",
    why: "One complete rotation covers a distance equal to the circumference, $32\\pi$. Three rotations cover $96\\pi$ centimeters.",
  },
  {
    id: "study-sector",
    subject: "Math",
    skill: circles,
    difficulty: "Medium",
    prompt:
      "A sector of a circle with radius 12 has area $30\\pi$. What is the measure, in degrees, of the central angle of this sector?",
    answer: "75",
    why: "The full circle has area $144\\pi$. The sector covers $30/144$ of the circle, so the central angle measures $360(30/144)=75$ degrees.",
  },
  {
    id: "study-tangent",
    subject: "Math",
    skill: circles,
    difficulty: "Hard",
    prompt:
      "A line is tangent to the circle $(x-2)^2+(y+1)^2=25$ at the point $(5,3)$. At which point does the tangent line intersect the $y$-axis?",
    choices: ["$(0,-11/3)$", "$(0,-3/4)$", "$(0,27/4)$", "$(0,29/3)$"],
    answer: "$(0,27/4)$",
    why: "The slope of the radius from $(2,-1)$ to $(5,3)$ is $4/3$, so the tangent has slope $-3/4$. Substituting the point into $y=-3x/4+b$ gives $b=3+15/4=27/4$.",
    method:
      "Graph the circle and the line y = 3 − (3/4)(x − 5) in Desmos. Select the line’s crossing with the y-axis to read 6.75.",
  },
];
