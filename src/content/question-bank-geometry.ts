import type { QuestionBankQuestion } from "../lib/question-bank-types";
import { parseBankNumber } from "../lib/question-bank-answer";

type GeometryQuestion = Pick<
  QuestionBankQuestion,
  "title" | "difficulty" | "prompt" | "answer" | "choices" | "hint"
> & {
  id: number;
  skillId: "area-volume" | "lines-triangles" | "right-triangle-trig" | "circles";
  idea: string;
  mathRequired: string;
  mathSolution: string;
  rows: [latex: string, explanation: string][];
  readResult: string;
};

function geometry({
  id,
  idea,
  mathRequired,
  mathSolution,
  rows,
  readResult,
  ...q
}: GeometryQuestion): QuestionBankQuestion {
  const value = parseBankNumber(q.answer);
  if (value === null) throw new Error("Missing numerical answer for geometry item " + id);
  return {
    ...q,
    id: "qb-" + id,
    provenance: {
      kind: "original",
      author: "SolvePlot",
      batch: "batch-4",
      reviewStatus: "pending-user-review",
    },
    solution: {
      kind: "desmos",
      idea,
      mathRequired,
      mathSolution,
      rows: rows.map(([latex, explanation]) => ({ latex, explanation })),
      readResult,
      audit: { row: rows.length, value },
    },
  };
}

export const BANK_GEOMETRY: QuestionBankQuestion[] = [
  geometry({
    id: 153,
    skillId: "area-volume",
    difficulty: "Easy",
    title: "Fabric for a sail",
    prompt:
      "A triangular sail has an area of 84 square feet. The length of its base is 12 feet. What is the height of the sail, in feet, measured perpendicular to this base?",
    answer: "14",
    choices: ["7", "12", "14", "21"],
    hint: "A triangle takes up half of a rectangle with the same base and height.",
    idea: "Double the sail’s area to get the area of a matching rectangle, then find its missing side.",
    mathRequired:
      "The area of a triangle equals one half of the product of its base and perpendicular height.",
    mathSolution:
      "Two copies of the sail have a combined area of 168 square feet. Dividing 168 by the base length of 12 gives a height of 14 feet.",
    rows: [
      [
        "\\frac{2(84)}{12}",
        "Multiply the given area by 2 to undo the factor of one half, then divide by the 12-foot base.",
      ],
    ],
    readResult: "The displayed 14 is the perpendicular height in feet.",
  }),
  geometry({
    id: 154,
    skillId: "area-volume",
    difficulty: "Easy",
    title: "Water in a planter",
    prompt:
      "The inside of a planter is a rectangular prism 32 centimeters long, 15 centimeters wide, and 20 centimeters high. Water fills the planter to a level 4 centimeters below the rim. What is the volume of the water, in cubic centimeters?",
    answer: "7680",
    choices: ["1920", "6400", "7680", "9600"],
    hint: "Measure the water depth from the bottom of the planter.",
    idea: "Keep the planter’s footprint and use the actual water depth as the height.",
    mathRequired: "A rectangular prism has volume equal to its length times its width times its height.",
    mathSolution:
      "The depth of the water is 20 − 4 = 16 centimeters. The base has area 32 × 15 = 480 square centimeters, so the water occupies 480 × 16 = 7,680 cubic centimeters.",
    rows: [
      [
        "32\\cdot15(20-4)",
        "Use the two horizontal dimensions to get the base area. The 4 centimeters of air above the water reduce the depth to 16 centimeters.",
      ],
    ],
    readResult: "The expression gives 7,680 cubic centimeters. Choose 7680.",
  }),
  geometry({
    id: 155,
    skillId: "area-volume",
    difficulty: "Medium",
    title: "A wedge of foam",
    prompt:
      "A block of foam is a right triangular prism. Its two triangular faces are right triangles with legs of lengths 5 and 12 centimeters. The distance between the triangular faces is 18 centimeters. What is the volume of the block, in cubic centimeters?",
    answer: "540",
    hint: "Find the area of one triangular face before using the distance between the faces.",
    idea: "Each cross section parallel to a triangular face has the same area.",
    mathRequired: "The legs of a right triangle are perpendicular, so they can serve as its base and height.",
    mathSolution:
      "The triangular face has area (5 × 12)/2 = 30 square centimeters. Multiply by the 18-centimeter length of the prism to obtain 540 cubic centimeters.",
    rows: [
      [
        "\\frac{5\\cdot12}{2}\\cdot18",
        "Use the two perpendicular legs for the triangular area, then extend that area along the full length of the prism.",
      ],
    ],
    readResult: "The product is 540, the volume in cubic centimeters.",
  }),
  geometry({
    id: 156,
    skillId: "area-volume",
    difficulty: "Medium",
    title: "An open display case",
    prompt:
      "A display case in the shape of a rectangular prism has no top. Its base measures 24 inches by 15 inches, and it is 9 inches tall. What is the combined area, in square inches, of the base and the four vertical faces?",
    choices: ["702", "1062", "1278", "1422"],
    answer: "1062",
    hint: "Unfold the four walls into one strip as long as the perimeter of the base.",
    idea: "Add the base area once to the area of the strip of vertical faces.",
    mathRequired: "Opposite walls are congruent. All four walls share the same height.",
    mathSolution:
      "The four vertical faces have total area 2(24 + 15)(9) = 702 square inches. The base contributes another 24 × 15 = 360 square inches, for a total of 1,062.",
    rows: [
      [
        "24\\cdot15+2(24+15)\\cdot9",
        "Add the base rectangle to two long walls and two short walls. Leave out the missing top.",
      ],
    ],
    readResult: "The display gives 1,062. Select 1062.",
  }),
  geometry({
    id: 157,
    skillId: "area-volume",
    difficulty: "Medium",
    title: "Casting small pyramids",
    prompt:
      "A solid cube of wax with edge length 12 centimeters is melted to make identical solid right square pyramids. Each pyramid has a base with edge length 6 centimeters and a perpendicular height of 8 centimeters. If no wax is lost, how many pyramids can be made?",
    choices: ["6", "9", "12", "18"],
    answer: "18",
    hint: "Compare the volume of the cube with the volume of one pyramid.",
    idea: "Use conservation of volume to count how many molds can be completely filled.",
    mathRequired: "A pyramid occupies one third of a prism with the same base and height.",
    mathSolution:
      "The cube contains 1,728 cubic centimeters of wax. Each pyramid needs 6² × 8 / 3 = 96 cubic centimeters. Dividing the total by 96 yields 18 pyramids.",
    rows: [
      [
        "v=\\frac{6^2\\cdot8}{3}",
        "Save the volume of one pyramid. The square base has area 36 and the perpendicular height is 8.",
      ],
      ["\\frac{12^3}{v}", "Divide all the wax in the cube by the amount needed for one mold."],
    ],
    readResult: "Row 2 gives 18 complete pyramids.",
  }),
  geometry({
    id: 158,
    skillId: "area-volume",
    difficulty: "Hard",
    title: "Two scale models",
    prompt:
      "Two solid scale models of the same building are geometrically similar. The larger model has 64 times the volume of the smaller model. If the surface area of the smaller model is 75 square centimeters, what is the surface area of the larger model, in square centimeters?",
    choices: ["300", "600", "1200", "4800"],
    answer: "1200",
    hint: "Find the scale factor for a length before scaling an area.",
    idea: "Volume and surface area use different powers of the same linear scale factor.",
    mathRequired: "A length factor of k multiplies volume by k³ and surface area by k².",
    mathSolution:
      "Since 4³ = 64, each length is multiplied by 4. The surface area is multiplied by 4² = 16. The larger surface area is 75 × 16 = 1,200 square centimeters.",
    rows: [
      ["k=64^{\\frac{1}{3}}", "Take the cube root of the volume ratio to recover the length ratio."],
      ["75k^2", "Multiply the smaller surface area by the square of the length ratio."],
    ],
    readResult: "The second row gives 1,200 square centimeters. Select 1200.",
  }),
  geometry({
    id: 159,
    skillId: "area-volume",
    difficulty: "Hard",
    title: "Equal volumes of sand",
    prompt:
      "A sphere with radius 6 inches has the same volume as a right circular cone with base radius 8 inches. What is the perpendicular height of the cone, in inches?",
    answer: "13.5",
    hint: "Write both volumes and cancel the factor of $\\pi/3$ that they have in common.",
    idea: "Compare only the factors left over after removing the same constant from each volume.",
    mathRequired: "The sphere’s volume is $4\\pi r^3/3$. The cone’s volume is $\\pi r^2h/3$.",
    mathSolution:
      "Canceling the common factor of $\\pi/3$ gives $4(6^3)=8^2h$. Divide 864 by 64 to obtain $h=13.5$ inches.",
    rows: [
      [
        "\\frac{4(6^3)}{8^2}",
        "After canceling the common factor, divide four times the cube of the sphere’s radius by the square of the cone’s radius.",
      ],
    ],
    readResult: "The quotient is 13.5 inches, the required height.",
  }),
  geometry({
    id: 160,
    skillId: "area-volume",
    difficulty: "Hard",
    title: "A border of uniform width",
    prompt:
      "A rectangular pond measures 16 meters by 10 meters. A path of uniform width surrounds the pond, and the outside edge of the path is a rectangle. If the path alone has an area of 192 square meters, what is the width of the path, in meters?",
    choices: ["2", "3", "4", "6"],
    answer: "3",
    hint: "Both the length and the width increase by twice the path’s width.",
    idea: "Test the four proposed widths simultaneously and compare the resulting path areas.",
    mathRequired: "To isolate the path, subtract the pond’s area from the area inside the outer rectangle.",
    mathSolution:
      "For width $w$, the path area is $(16+2w)(10+2w)-160$. A width of 3 gives outer dimensions 22 by 16, and $352-160=192$. The area increases with every positive increase in width.",
    rows: [
      ["w=[2,3,4,6]", "Enter the four proposed path widths as a list in the order shown in the choices."],
      [
        "(16+2w)(10+2w)-160",
        "Read the four path areas in order. The target area of 192 occurs in the second position.",
      ],
      ["w[2]", "Retrieve the width in the second position of the original list."],
    ],
    readResult: "The last row shows 3 meters.",
  }),

  geometry({
    id: 161,
    skillId: "lines-triangles",
    difficulty: "Easy",
    title: "A straight path",
    prompt:
      "Points A, B, and C lie on a straight line in that order. Ray BD forms an angle of 118 degrees with ray BA. What is the measure, in degrees, of angle DBC?",
    choices: ["28", "62", "118", "152"],
    answer: "62",
    hint: "The two angles fit together along a straight line.",
    idea: "Find the part of a straight angle left after removing the known angle.",
    mathRequired: "A linear pair of angles has a sum of 180 degrees.",
    mathSolution:
      "The opposite rays BA and BC form a straight angle. Subtracting 118 from 180 gives 62 degrees.",
    rows: [["180-118", "Subtract the angle between BD and BA from the straight angle ABC."]],
    readResult: "The remaining angle measures 62 degrees.",
  }),
  geometry({
    id: 162,
    skillId: "lines-triangles",
    difficulty: "Easy",
    title: "An isosceles roof truss",
    prompt:
      "In triangle PQR, the lengths of PQ and PR are equal. If angle QPR measures 46 degrees, what is the measure, in degrees, of angle PQR?",
    answer: "67",
    hint: "The angles opposite the two equal sides have equal measures.",
    idea: "Share the remaining angle measure equally between the two base angles.",
    mathRequired: "The three interior angles of a triangle sum to 180 degrees.",
    mathSolution:
      "The vertex angle at P uses 46 degrees. The angles at Q and R each measure half of the remaining 134 degrees, or 67 degrees.",
    rows: [["\\frac{180-46}{2}", "Remove the vertex angle before dividing the remainder between Q and R."]],
    readResult: "The result is 67 degrees for each base angle.",
  }),
  geometry({
    id: 163,
    skillId: "lines-triangles",
    difficulty: "Medium",
    title: "A transversal across two lines",
    prompt:
      "Two parallel lines are intersected by a transversal. Two interior angles on the same side of the transversal measure $(3x+12)$ degrees and $(5x-8)$ degrees. What is the measure, in degrees, of the smaller angle?",
    choices: ["22", "66", "78", "102"],
    answer: "78",
    hint: "Same-side interior angles are supplementary.",
    idea: "Use the sum of the two expressions to find x, then compare both angles.",
    mathRequired: "The variable x is a parameter. The question asks for an angle measure.",
    mathSolution:
      "The two angles add to 180 degrees, so $8x+4=180$ and $x=22$. The angle measures are 78 and 102 degrees. The smaller is 78 degrees.",
    rows: [
      [
        "a=\\frac{180-4}{8}",
        "The constants add to 4 and the coefficients add to 8. Save the resulting value of x as a.",
      ],
      ["\\min(3a+12,5a-8)", "Evaluate both angle expressions at that value and take the smaller one."],
    ],
    readResult: "The minimum in row 2 is 78 degrees.",
  }),
  geometry({
    id: 164,
    skillId: "lines-triangles",
    difficulty: "Medium",
    title: "Two afternoon shadows",
    prompt:
      "On level ground a vertical post 1.8 meters tall casts a shadow 2.4 meters long. At the same time a nearby vertical tree casts a shadow 14 meters long. What is the height of the tree, in meters?",
    choices: ["10.5", "12.2", "15.8", "18.7"],
    answer: "10.5",
    hint: "The same sunlight angle creates similar right triangles.",
    idea: "Transfer the post’s height per meter of shadow to the tree.",
    mathRequired: "Corresponding side lengths of similar triangles have equal ratios.",
    mathSolution:
      "The post’s height divided by its shadow length is $1.8/2.4=0.75$. Use this same ratio for the tree to find its height, $0.75(14)=10.5$ meters.",
    rows: [
      ["14\\cdot\\frac{1.8}{2.4}", "Multiply the tree’s shadow length by the known height-to-shadow ratio."],
    ],
    readResult: "The product gives a tree height of 10.5 meters.",
  }),
  geometry({
    id: 165,
    skillId: "lines-triangles",
    difficulty: "Medium",
    title: "The shorter part of a side",
    prompt:
      "In triangle ABC, D lies between A and B, E lies between A and C, and DE is parallel to BC. If AD is 6, DB is 4, and AC is 20, what is the length of EC?",
    answer: "8",
    hint: "First compare AD with the entire length of AB.",
    idea: "DE cuts off a smaller triangle similar to the original one.",
    mathRequired: "Matching sides AD and AE occupy the same fraction of AB and AC, respectively.",
    mathSolution:
      "The full length of AB is 10. Triangle ADE is scaled by 6/10 from triangle ABC, so AE has length 12. The rest of AC is $20-12=8$.",
    rows: [
      [
        "20-20\\cdot\\frac{6}{6+4}",
        "Subtract the scaled length AE from the entire length AC. The denominator is the sum of both parts of AB.",
      ],
    ],
    readResult: "The difference is 8, the length of EC.",
  }),
  geometry({
    id: 166,
    skillId: "lines-triangles",
    difficulty: "Hard",
    title: "An exterior angle",
    prompt:
      "Side BC of triangle ABC is extended beyond C to D. Angle ACD measures $(7x-5)$ degrees, angle CAB measures $(3x+9)$ degrees, and angle ABC measures $(2x+16)$ degrees. What is the measure of angle ACB, in degrees?",
    choices: ["15", "54", "80", "100"],
    answer: "80",
    hint: "The exterior angle at C equals the sum of the two remote interior angles.",
    idea: "Use the exterior angle to solve for x before finding the adjacent interior angle.",
    mathRequired: "Angles ACB and ACD share one side and form a straight angle.",
    mathSolution:
      "The exterior angle gives $7x-5=5x+25$, so $2x=30$ and $x=15$. The exterior angle is 100 degrees, leaving 80 degrees inside the triangle at C.",
    rows: [
      [
        "a=\\frac{9+16+5}{7-3-2}",
        "Collect the constants and divide by the difference of the x-coefficients. Save x as a.",
      ],
      ["180-(7a-5)", "Use a in the exterior angle formula and subtract the result from 180 to get the adjacent interior angle."],
    ],
    readResult: "Row 2 shows 80 degrees for the interior angle.",
  }),
  geometry({
    id: 167,
    skillId: "lines-triangles",
    difficulty: "Hard",
    title: "Scaling the sides of similar triangles",
    prompt:
      "Triangles ABC and DEF are similar, with vertices A, B, and C corresponding to D, E, and F, respectively. The area of ABC is 63 square centimeters and the area of DEF is 175 square centimeters. If BC is 12 centimeters long, what is the length of EF, in centimeters?",
    choices: ["16", "18", "20", "24"],
    answer: "20",
    hint: "An area ratio is the square of a corresponding side ratio.",
    idea: "Undo the squaring in the area ratio to scale the side length.",
    mathRequired: "The larger triangle must have the longer corresponding side.",
    mathSolution:
      "The ratio of larger area to smaller area is $175/63=25/9$. Taking the positive square root gives a side ratio of $5/3$. Thus EF has length $12(5/3)=20$ centimeters.",
    rows: [
      [
        "12\\sqrt{\\frac{175}{63}}",
        "Use the larger area in the numerator so that the scale factor takes you from BC to EF.",
      ],
    ],
    readResult: "The display reads 20 centimeters.",
  }),
  geometry({
    id: 168,
    skillId: "lines-triangles",
    difficulty: "Hard",
    title: "Possible integer lengths",
    prompt:
      "Two sides of a triangle have lengths 7 and 12. If the length of the third side is an integer, how many different values are possible for that length?",
    answer: "13",
    hint: "Use both the sum and the positive difference of the two known sides as strict bounds.",
    idea: "Count only integers strictly between the two limiting lengths.",
    mathRequired: "In a nondegenerate triangle the longest side is shorter than the sum of the other two.",
    mathSolution:
      "The third side must be greater than $12-7=5$ and less than $12+7=19$. The integers from 6 through 18 inclusive give $18-6+1=13$ possibilities.",
    rows: [
      [
        "(12+7)-(12-7)-1",
        "Subtract the lower endpoint from the upper endpoint, then remove one because neither endpoint is allowed.",
      ],
    ],
    readResult: "The 13 is the number of possible lengths.",
  }),
  geometry({
    id: 169,
    skillId: "right-triangle-trig",
    difficulty: "Easy",
    title: "A guy wire",
    prompt:
      "A taut wire runs in a straight line from the top of a vertical pole to an anchor on level ground. The wire is 26 feet long and the anchor is 10 feet from the base of the pole. How tall is the pole, in feet?",
    choices: ["16", "20", "24", "28"],
    answer: "24",
    hint: "The longest side is the wire.",
    idea: "Find the missing leg using the wire and the horizontal ground distance.",
    mathRequired: "The square of the hypotenuse equals the sum of the squares of the two legs.",
    mathSolution: "The square of the height is $26^2-10^2=576$. The positive square root is 24 feet.",
    rows: [
      [
        "\\sqrt{26^2-10^2}",
        "Subtract the squared horizontal distance from the squared wire length, then take the positive root.",
      ],
    ],
    readResult: "The height displayed is 24 feet.",
  }),
  geometry({
    id: 170,
    skillId: "right-triangle-trig",
    difficulty: "Easy",
    title: "Sine of a marked angle",
    prompt:
      "In right triangle JKL, angle K is the right angle. The lengths of JK, KL, and JL are 8, 15, and 17, respectively. What is the value of $\\sin J$?",
    choices: ["8/17", "8/15", "15/17", "15/8"],
    answer: "15/17",
    hint: "Find the leg opposite J and the side opposite the right angle.",
    idea: "Use KL for the opposite leg and JL for the hypotenuse.",
    mathRequired: "Sine is the ratio of the opposite side to the hypotenuse.",
    mathSolution:
      "KL lies across from J and has length 15. The hypotenuse JL has length 17. Their ratio is $15/17$.",
    rows: [
      [
        "\\frac{15}{17}",
        "Divide the length of KL by the length of JL. Use the fraction display for an exact match.",
      ],
    ],
    readResult: "The quotient is approximately 0.88235, which is 15/17.",
  }),
  geometry({
    id: 171,
    skillId: "right-triangle-trig",
    difficulty: "Medium",
    title: "A ramp’s horizontal run",
    prompt:
      "A straight ramp rises 2.5 feet above level ground. If the tangent of the angle the ramp makes with the ground is $1/12$, what is the horizontal distance, in feet, between its two ends?",
    answer: "30",
    hint: "Tangent compares the rise with the horizontal run.",
    idea: "Each foot of rise corresponds to 12 feet of horizontal distance.",
    mathRequired: "For an angle measured from the ground, the adjacent side measures horizontal distance.",
    mathSolution: "Let the horizontal distance be $d$. Then $2.5/d=1/12$, so $d=2.5(12)=30$ feet.",
    rows: [
      [
        "\\frac{2.5}{\\frac{1}{12}}",
        "Divide the vertical rise by the given tangent to find the adjacent leg.",
      ],
    ],
    readResult: "The horizontal run is 30 feet.",
  }),
  geometry({
    id: 172,
    skillId: "right-triangle-trig",
    difficulty: "Medium",
    title: "An altitude in an equilateral triangle",
    prompt:
      "Each side of an equilateral triangle is 14 units long. The altitude to a side has length $k\\sqrt{3}$ units. What is the value of $k$?",
    choices: ["7", "14", "21", "28"],
    answer: "7",
    hint: "An altitude divides the base into two equal segments.",
    idea: "Use one of the two congruent right triangles formed by the altitude.",
    mathRequired: "The altitude is a leg of a right triangle with hypotenuse 14 and other leg 7.",
    mathSolution: "The altitude is $\\sqrt{14^2-7^2}=\\sqrt{147}=7\\sqrt{3}$. The coefficient is 7.",
    rows: [
      [
        "\\frac{\\sqrt{14^2-7^2}}{\\sqrt{3}}",
        "Find the altitude with the Pythagorean theorem and divide by the factor multiplying k.",
      ],
    ],
    readResult: "The quotient gives the coefficient 7.",
  }),
  geometry({
    id: 173,
    skillId: "right-triangle-trig",
    difficulty: "Medium",
    title: "Complementary acute angles",
    prompt:
      "Angles A and B are the acute angles of a right triangle. If $\\sin A=5/13$, what is the value of $\\cos B+\\sin A$?",
    choices: ["0", "10/13", "17/13", "24/13"],
    answer: "10/13",
    hint: "The side opposite A is the leg adjacent to B.",
    idea: "Rewrite both terms as the same side ratio.",
    mathRequired: "The sine of an acute angle equals the cosine of its complement.",
    mathSolution:
      "The two acute angles add to 90 degrees. Therefore $\\cos B=\\sin A=5/13$, and the sum is $10/13$.",
    rows: [["2\\cdot\\frac{5}{13}", "Double the known sine because the cosine of the complementary angle has that same value."]],
    readResult: "The display is approximately 0.76923. The exact choice is 10/13.",
  }),
  geometry({
    id: 174,
    skillId: "right-triangle-trig",
    difficulty: "Hard",
    title: "Opposite corners of a storage box",
    prompt:
      "The inside of a rectangular box measures 9 inches by 12 inches at its base. A 17-inch rod fits exactly along the straight segment from a lower corner to the opposite upper corner. What is the inside height of the box, in inches?",
    answer: "8",
    hint: "First find the diagonal across the base of the box.",
    idea: "Use the base diagonal and the vertical height as the two legs of a second right triangle.",
    mathRequired: "The rod is the hypotenuse of the vertical triangle across the box.",
    mathSolution:
      "The diagonal of the base is $\\sqrt{9^2+12^2}=15$. With hypotenuse 17, the height is $\\sqrt{17^2-15^2}=8$ inches.",
    rows: [
      ["d=\\sqrt{9^2+12^2}", "Use the two base lengths to calculate and store the diagonal across the floor of the box."],
      ["\\sqrt{17^2-d^2}", "Use the stored diagonal as a leg and the rod as the hypotenuse."],
    ],
    readResult: "Row 2 gives a height of 8 inches.",
  }),
  geometry({
    id: 175,
    skillId: "right-triangle-trig",
    difficulty: "Hard",
    title: "Two observation points",
    prompt:
      "A surveyor sights the top of a vertical tower from two points on level ground along the same straight line toward its base. The second point is 45 meters closer to the tower. The tangents of the angles of elevation from the ground at the first and second points are $2/5$ and $1$, respectively. What is the height of the tower, in meters?",
    choices: ["18", "30", "45", "75"],
    answer: "30",
    hint: "Express each horizontal distance as the tower’s height divided by the corresponding tangent.",
    idea: "Both sight lines reach the same height. The two horizontal distances differ by 45 meters.",
    mathRequired: "Tangent equals height divided by horizontal distance when viewed from ground level.",
    mathSolution:
      "For a tower of height $h$, the two horizontal distances are $5h/2$ and $h$. Their difference is $3h/2=45$, so $h=30$ meters.",
    rows: [
      [
        "\\frac{45}{5/2-1}",
        "Use the reciprocal tangents to get the horizontal distance per meter of height at each point. Divide 45 by their difference.",
      ],
    ],
    readResult: "The tower is 30 meters tall. The longer horizontal distance is 75 meters.",
  }),

  geometry({
    id: 176,
    skillId: "circles",
    difficulty: "Easy",
    title: "Reading a circle’s equation",
    prompt: "A circle in the xy-plane has equation $(x-3)^2+(y+8)^2=49$. What is the radius of the circle?",
    choices: ["3", "7", "8", "49"],
    answer: "7",
    hint: "The constant on the right is the square of a length.",
    idea: "Read the equation in center-radius form and take the square root of the right side.",
    mathRequired: "A circle with center $(h,k)$ and radius $r$ has equation $(x-h)^2+(y-k)^2=r^2$.",
    mathSolution: "The squared radius equals 49. Taking the positive square root gives a radius of 7.",
    rows: [
      [
        "\\sqrt{49}",
        "Evaluate the positive square root of the constant on the right side of the circle equation.",
      ],
    ],
    readResult: "The displayed 7 is the radius.",
  }),
  geometry({
    id: 177,
    skillId: "circles",
    difficulty: "Easy",
    title: "Center of a diameter",
    prompt:
      "The endpoints of a diameter of a circle are $(-11,4)$ and $(7,12)$. What is the x-coordinate of the center of the circle?",
    answer: "-2",
    hint: "The center lies halfway between the endpoints of every diameter.",
    idea: "Average only the two horizontal coordinates.",
    mathRequired: "Each coordinate of a midpoint is the mean of the corresponding endpoint coordinates.",
    mathSolution: "The midpoint’s x-coordinate is $(-11+7)/2=-4/2=-2$.",
    rows: [
      ["\\frac{-11+7}{2}", "Use the signed x-coordinates of the two endpoints in the midpoint formula."],
    ],
    readResult: "The center lies 2 units left of the y-axis. Enter −2.",
  }),
  geometry({
    id: 178,
    skillId: "circles",
    difficulty: "Medium",
    title: "An arc of a circular track",
    prompt:
      "A circular track has radius 18 meters. A runner follows an arc of length $11\\pi$ meters on the track. What is the measure, in degrees, of the central angle corresponding to the arc?",
    choices: ["55", "90", "110", "220"],
    answer: "110",
    hint: "Compare the arc length with one full lap.",
    idea: "The fraction of the circumference traveled is also the fraction of a full turn.",
    mathRequired: "A full turn measures 360 degrees and the circumference is twice the radius times $\\pi$.",
    mathSolution:
      "The circumference is $36\\pi$ meters. The runner travels $11/36$ of the circle, so the angle measures $360(11/36)=110$ degrees.",
    rows: [
      [
        "360\\cdot\\frac{11}{2(18)}",
        "Cancel the common factor of pi in the arc-to-circumference ratio and scale a full turn by that ratio.",
      ],
    ],
    readResult: "The corresponding central angle measures 110 degrees.",
  }),
  geometry({
    id: 179,
    skillId: "circles",
    difficulty: "Medium",
    title: "An angle on the circumference",
    prompt:
      "Points A, B, and C lie on a circle. The minor arc from A to B measures 124 degrees, and C lies on the major arc from A to B. What is the measure, in degrees, of angle ACB?",
    choices: ["62", "118", "124", "236"],
    answer: "62",
    hint: "The intercepted arc is the arc from A to B that excludes C.",
    idea: "The inscribed angle at C intercepts the minor arc.",
    mathRequired: "An inscribed angle measures half its intercepted arc.",
    mathSolution:
      "Since C lies on the major arc, the intercepted arc measures 124 degrees. Half of that measure is 62 degrees.",
    rows: [["\\frac{124}{2}", "Divide the measure of the minor arc by 2 to obtain the inscribed angle."]],
    readResult: "Angle ACB measures 62 degrees.",
  }),
  geometry({
    id: 180,
    skillId: "circles",
    difficulty: "Medium",
    title: "Slope of a tangent",
    prompt:
      "A circle has center $(2,-1)$. A line is tangent to the circle at $(8,3)$. What is the slope of this line?",
    choices: ["-3/2", "-2/3", "2/3", "3/2"],
    answer: "-3/2",
    hint: "The radius to the point of tangency is perpendicular to the tangent.",
    idea: "Calculate the slope of the radius, then use its negative reciprocal.",
    mathRequired: "The slopes of two perpendicular nonvertical lines multiply to −1.",
    mathSolution:
      "The radius rises 4 units over a horizontal distance of 6, so its slope is $4/6=2/3$. The negative reciprocal is $-3/2$.",
    rows: [
      ["m=\\frac{3-(-1)}{8-2}", "Store the rise over run from the center to the point of tangency."],
      ["-\\frac{1}{m}", "Take the negative reciprocal of the radius slope to get the perpendicular tangent slope."],
    ],
    readResult: "The second line gives −1.5, which equals −3/2.",
  }),
  geometry({
    id: 181,
    skillId: "circles",
    difficulty: "Hard",
    title: "Reconstructing the radius",
    prompt: "The equation $x^2+y^2-14x+6y=23$ represents a circle. What is its diameter?",
    answer: "18",
    hint: "Complete a square for x and another for y.",
    idea: "Add the square of half of each linear coefficient to the right side to recover the squared radius.",
    mathRequired: "Completing a square keeps both sides equal only if the same amount is added to each side.",
    mathSolution:
      "Add 49 and 9 to both sides. This gives $(x-7)^2+(y+3)^2=81$. The radius is 9 and the diameter is twice the radius, or 18.",
    rows: [
      [
        "2\\sqrt{23+\\left(\\frac{-14}{2}\\right)^2+\\left(\\frac{6}{2}\\right)^2}",
        "Include both square-completion terms under the radical. Multiply the positive radius by 2 to find the diameter.",
      ],
    ],
    readResult: "The result is 18 units across the circle.",
  }),
  geometry({
    id: 182,
    skillId: "circles",
    difficulty: "Hard",
    title: "Area between concentric circles",
    prompt:
      "Two circles have the same center. A chord of the larger circle is tangent to the smaller circle and has length 24. The area inside the larger circle and outside the smaller circle is $k\\pi$. What is the value of $k$?",
    choices: ["12", "72", "144", "576"],
    answer: "144",
    hint: "Draw the radius to the point where the chord touches the smaller circle.",
    idea: "The perpendicular from the common center splits the chord in half. Use the resulting right triangle to find the difference of the squared radii.",
    mathRequired: "With outer radius R and inner radius r, the area between the circles is $\\pi(R^2-r^2)$.",
    mathSolution:
      "The triangle has hypotenuse R and legs r and 12. Thus $R^2=r^2+12^2$. Subtracting $r^2$ leaves $144$, so the area is $144\\pi$.",
    rows: [
      [
        "\\left(\\frac{24}{2}\\right)^2",
        "Square the half-chord length. By the Pythagorean theorem it equals the squared outer radius minus the squared inner radius.",
      ],
    ],
    readResult: "The coefficient of pi is 144.",
  }),
];
