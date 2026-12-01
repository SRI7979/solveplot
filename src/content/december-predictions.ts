import type { PredictionForm, PredictionQuestion, PredictionSource } from "../lib/predictions";

// Original SolvePlot items. Sources identify the forecasted skill or practice example.
const strategic = { title: "Strategic Test Prep · December forecast", url: "https://www.strategictestprep.com/post/december-sat-predictions-2026-10-question-types-to-review-before-test-day" };
const testAdvantage = { title: "The Test Advantage · December math forecast", url: "https://thetestadvantage.com/blog/december-2026-sat-math-prediction" };
const prepGenix = { title: "PrepGenix · December domain coverage", url: "https://prepgenix.com/blog/december-2026-sat-predictions/" };

function regressify(id: string): PredictionSource {
  return { title: "Regressify · " + id, url: "https://regressify.lol/question-bank/?question=" + id };
}

const mixed: PredictionQuestion[] = [
  {
    id: "dec-01", title: "A reservoir at noon", topic: "Linear models", difficulty: "Easy", source: testAdvantage,
    prompt: "A reservoir held 780 liters at noon. A pump removes 18 liters per minute at a constant rate. How many liters remain at 12:15 p.m.?",
    choices: ["270","510","762","1,050"], answer: "510",
    solution: "In Desmos enter $780-18(15)$. Fifteen minutes of pumping removes 270 liters, leaving 510.",
  },
  {
    id: "dec-02", title: "A two-week change", topic: "Exponential change", difficulty: "Easy", source: strategic,
    prompt: "The mass of a sample after $w$ weeks is $M(w)=640(0.85)^w$. What percentage of its mass does the sample lose each week?",
    choices: ["0.85%","85%","1.5%","15%"], answer: "15%",
    solution: "The base gives the fraction remaining after one week. Enter $100(1-0.85)$ to get a 15% loss.",
  },
  {
    id: "dec-03", title: "Moving a minimum", topic: "Function shifts", difficulty: "Easy", source: strategic,
    prompt: "The graph of $y=(x-3)^2+8$ moves 4 units left and 2 units up. What is the new minimum value of $y$?",
    choices: ["6", "8", "10", "12"], answer: "10",
    solution: "The original vertex is $(3,8)$. A left shift keeps its height, and the upward shift adds 2. Graph $y=(x+1)^2+10$ to see the new minimum at $(-1,10)$.",
  },
  {
    id: "dec-04", title: "The printing invoice", topic: "Linear equations", difficulty: "Easy", source: testAdvantage,
    prompt: "A printer charges a fixed setup fee plus 7 cents per label. An order of 300 labels costs 34 dollars. What is the setup fee in dollars?",
    answer: "13",
    solution: "Use dollars throughout. Enter $34-300(0.07)$ in Desmos. The per-label charges total 21 dollars, leaving 13 dollars for setup.",
  },
  {
    id: "dec-05", title: "Speed on the conveyor", topic: "Unit conversions", difficulty: "Medium", source: strategic,
    prompt: "A conveyor moves 42 centimeters in 0.8 seconds. At this rate, how many meters does it move in one minute?",
    choices: ["0.315","3.15","31.5","315"], answer: "31.5",
    solution: "Enter $(42/0.8)(60/100)$. Dividing by 0.8 gives centimeters per second. Multiply by 60 for a minute and divide by 100 for meters.",
  },
  {
    id: "dec-06", title: "Workshop seats", topic: "Systems", difficulty: "Medium", source: strategic,
    prompt: "A workshop sells 38 tickets. Adult tickets cost 12 dollars and student tickets cost 7 dollars. Ticket sales total 346 dollars. How many adult tickets were sold?",
    answer: "16",
    solution: "Graph $x+y=38$ and $12x+7y=346$. Here $x$ counts adult tickets. Tap the intersection $(16,22)$ and read the first coordinate.",
  },
  {
    id: "dec-07", title: "From roots to midpoint", topic: "Quadratic vertices", difficulty: "Medium", source: strategic,
    prompt: "A quadratic function has zeros at $-5$ and $11$. At what input does the function reach its turning point?",
    choices: ["-8","3","6","8"], answer: "3",
    solution: "The zeros are equally far from the axis of symmetry. Enter $(-5+11)/2$ in Desmos to locate the vertex at $x=3$.",
  },
  {
    id: "dec-08", title: "Comparing two samples", topic: "Data analysis", difficulty: "Medium", source: regressify("OWNER-20261125-GROUPED-MEDIAN-01"),
    prompt: "A display groups 17 measurements into intervals. Four are below 10, eight are from 10 through 19, and five are above 19. Which interval must contain the median?",
    choices: ["Below 10","10 through 19","Above 19","It cannot be determined"], answer: "10 through 19",
    solution: "The median is the ninth observation in order. The middle group occupies positions 5 through 12, so it contains the ninth observation.",
  },
  {
    id: "dec-09", title: "A line from two readings", topic: "Linear models", difficulty: "Medium", source: testAdvantage,
    prompt: "A linear temperature model gives 62 degrees at minute 4 and 44 degrees at minute 10. According to the model, what was the temperature at minute 0?",
    answer: "74",
    solution: "Enter $m=(44-62)/(10-4)$ and then $62-4m$. Each minute subtracts 3 degrees, so four minutes before the first reading the temperature was 74 degrees.",
  },
  {
    id: "dec-10", title: "A half-life in days", topic: "Exponential change", difficulty: "Medium", source: testAdvantage,
    prompt: "A dye's concentration halves every 3 days. If its initial concentration is 96 units per liter, what concentration remains after 12 days?",
    choices: ["3","6","12","24"], answer: "6",
    solution: "There are four three-day intervals. Enter $96(0.5)^{12/3}$ to read 6 units per liter.",
  },
  {
    id: "dec-11", title: "The widest arch", topic: "Quadratic vertices", difficulty: "Medium", source: strategic,
    prompt: "The height of an arch at horizontal position $x$ is $h(x)=-2x^2+12x+5$ for $0\\le x\\le6$. What is the greatest height?",
    choices: ["3", "5", "18", "23"], answer: "23",
    solution: "Graph $y=-2x^2+12x+5$ and tap its highest point. The vertex is $(3,23)$, inside the stated interval. Read its second coordinate.",
  },
  {
    id: "dec-12", title: "A stretched rectangle", topic: "Geometry", difficulty: "Medium", source: prepGenix,
    prompt: "A rectangular tank measures 5 by 8 by 12 centimeters. A second tank has the same height, twice the length, and 1.5 times the width. How many cubic centimeters larger is the second tank?",
    choices: ["480", "720", "960", "1440"], answer: "960",
    solution: "The volume multiplier is $2(1.5)=3$. Enter $(3-1)(5)(8)(12)$ to find the additional volume.",
  },
  {
    id: "dec-13", title: "Pricing by the hour", topic: "Linear equations", difficulty: "Medium", source: strategic,
    prompt: "A rental costs 30 dollars for the first 2 hours and 9 dollars for each additional hour. Which expression gives the total in dollars for $h$ hours when $h\\ge 2$?",
    choices: ["$9h+30$","$9h+48$","$9h+12$","$30h+9$"], answer: "$9h+12$",
    solution: "The first two hours are already included. Write $30+9(h-2)$ and distribute to get $9h+12$. To check the choices in Desmos, evaluate each at 2 and 3 hours. Only this line gives both 30 and 39.",
  },
  {
    id: "dec-14", title: "A parabola in translation", topic: "Function shifts", difficulty: "Medium", source: strategic,
    prompt: "The point $(2,9)$ lies on $y=f(x)$. Which point must lie on $y=f(x+5)-4$?",
    choices: ["$(7,5)$","$(-3,5)$","$(7,13)$","$(-3,13)$"], answer: "$(-3,5)$",
    solution: "To use the known output, set the inside input $x+5$ equal to 2. This gives $x=-3$. The new output is $9-4=5$.",
  },
  {
    id: "dec-15", title: "When two plans tie", topic: "Systems", difficulty: "Medium", source: testAdvantage,
    prompt: "A courier's standard plan costs 28 dollars plus 3 dollars per parcel. Its business plan costs 52 dollars plus 1.50 dollars per parcel. At how many parcels do the plans cost the same?",
    choices: ["8", "16", "24", "76"], answer: "16",
    solution: "Graph $y=28+3x$ and $y=52+1.5x$. Tap their intersection $(16,76)$. The first coordinate counts parcels.",
  },
  {
    id: "dec-16", title: "A right triangle inside a circle", topic: "Geometry", difficulty: "Hard", source: regressify("OWNER-20261128-CIRCLE-RIGHT-ANGLE-CHORD-01"),
    prompt: "A right triangle is inscribed in a circle and its legs measure 10 and 24. What is the circle's radius?",
    choices: ["13", "17", "24", "26"], answer: "13",
    solution: "The hypotenuse is a diameter because it subtends an inscribed right angle. Enter $\\sqrt{10^2+24^2}/2$. The diameter is 26, so the radius is 13.",
  },
  {
    id: "dec-17", title: "The parallel exception", topic: "Systems", difficulty: "Hard", source: strategic,
    prompt: "The equations $6x-9y=15$ and $kx+12y=4$ have no solution. What is $k$?",
    choices: ["-12", "-8", "6", "8"], answer: "-8",
    solution: "Parallel lines have proportional coefficients. Enter $6(12/(-9))$ to get $-8$. Multiplying the first equation by $-4/3$ gives a right side of $-20$, different from 4, so the lines are indeed distinct.",
  },
  {
    id: "dec-18", title: "Two time scales", topic: "Exponential change", difficulty: "Hard", source: testAdvantage,
    prompt: "A machine retains 64% of its calibration accuracy after each 2-year interval. Assuming a constant annual percent decrease, by what percent does accuracy decrease per year?",
    choices: ["18%","20%","32%","36%"], answer: "20%",
    solution: "The square of the one-year multiplier is 0.64. Enter $100(1-\\sqrt{0.64})$. A multiplier of 0.8 means a 20% annual decrease.",
  },
  {
    id: "dec-19", title: "Area with a border", topic: "Quadratics", difficulty: "Hard", source: strategic,
    prompt: "A photograph is 7 inches wide and 11 inches tall. A frame of uniform width surrounds it. The photo and frame together cover 165 square inches. What is the width of the frame in inches?",
    choices: ["1", "2", "4", "8"], answer: "2",
    solution: "Graph $y=(7+2x)(11+2x)$ and $y=165$. The positive intersection has $x=2$. The extra width appears on both sides of each dimension.",
  },
  {
    id: "dec-20", title: "A hidden linear factor", topic: "Polynomial factors", difficulty: "Hard", source: regressify("HB2-ADV-164"),
    prompt: "For the polynomial $(u+2)v^2-25(u+2)^3$, which expression must be a factor?",
    choices: ["$v+5u+2$","$v-25u-50$","$v+5u+10$","$v+u+2$"], answer: "$v+5u+10$",
    solution: "Set $u=1$ and graph $y=3x^2-675$ in Desmos, using $x$ for $v$. The zeros are $-15$ and $15$. At this input only the third candidate, $v+15$, can divide the polynomial. To check the general case, factor out $u+2$ and use the difference of squares. The positive factor is $v+5(u+2)$.",
  },
  {
    id: "dec-21", title: "A squared time conversion", topic: "Unit conversions", difficulty: "Hard", source: strategic,
    prompt: "A cart accelerates at 1.5 meters per second squared. What is its acceleration in kilometers per minute squared?",
    answer: "5.4",
    solution: "Enter $1.5(60^2)/1000$. A minute contributes a factor of 60 twice because time is squared. Dividing meters by 1,000 converts to kilometers.",
  },
  {
    id: "dec-22", title: "A root fixes the vertex", topic: "Quadratic vertices", difficulty: "Hard", source: strategic,
    prompt: "A parabola has vertex $(4,-18)$ and passes through $(1,0)$. What is the $y$-intercept's $y$-coordinate?",
    answer: "14",
    solution: "Use vertex form $y=a(x-4)^2-18$. In Desmos enter $a=18/(1-4)^2$ followed by $a(0-4)^2-18$. The first row gives 2 and the second gives 14.",
  },
];

const advanced: PredictionQuestion[] = [
  {
    id: "dec-23", title: "An equipment lease", topic: "Linear models", difficulty: "Easy", source: testAdvantage,
    prompt: "A lease has a one-time activation cost of 48 dollars and a monthly payment of 16 dollars. How much will the first 5 months cost altogether, in dollars?",
    choices: ["64", "80", "112", "128"], answer: "128",
    solution: "Enter $48+5(16)$ in Desmos. The five payments total 80 dollars, and the activation fee brings the total to 128.",
  },
  {
    id: "dec-24", title: "The point after a reflection", topic: "Function shifts", difficulty: "Medium", source: strategic,
    prompt: "The graph of $f$ contains $(6,-2)$. The function $g$ is defined by $g(x)=-f(x-3)+1$. Which point must lie on the graph of $g$?",
    choices: ["$(3,3)$","$(9,-1)$","$(3,-1)$","$(9,3)$"], answer: "$(9,3)$",
    solution: "For the input of $f$ to be 6, the input of $g$ must be 9. Negating the original output and adding 1 gives $-(-2)+1=3$.",
  },
  {
    id: "dec-25", title: "Reading a growth interval", topic: "Exponential change", difficulty: "Medium", source: testAdvantage,
    prompt: "A culture's size is modeled by $P(t)=150(1.21)^{t/2}$, where $t$ is measured in hours. What is the percent increase per hour?",
    choices: ["10%","10.5%","21%","42%"], answer: "10%",
    solution: "One hour uses half the two-hour exponent. Enter $100(\\sqrt{1.21}-1)$. The hourly factor is 1.1, so the increase is 10%.",
  },
  {
    id: "dec-26", title: "Intersection on an axis", topic: "Systems", difficulty: "Medium", source: testAdvantage,
    prompt: "The lines $3x+2y=18$ and $kx-y=12$ intersect on the $x$-axis. What is the value of $k$?",
    choices: ["1/2", "2", "3", "6"], answer: "2",
    solution: "At the intersection, $y=0$. The first equation then gives $x=18/3=6$. Enter $12/6$ to get the coefficient that makes the second equation true.",
  },
  {
    id: "dec-27", title: "Rebuilding a polynomial", topic: "Polynomials", difficulty: "Medium", source: testAdvantage,
    prompt: "A monic quadratic has roots $-3$ and $8$. What is the value of the quadratic at $x=2$?",
    choices: ["-30","-10","10","30"], answer: "-30",
    solution: "Monic means the leading coefficient is 1. Enter $(2+3)(2-8)$ using the two factors determined by the roots. The output is $-30$.",
  },
  {
    id: "dec-28", title: "The common mean", topic: "Data analysis", difficulty: "Medium", source: prepGenix,
    prompt: "Nine samples have a mean mass of 14 grams. A different group of six samples has a mean mass of 19 grams. What is the mean mass, in grams, of all 15 samples?",
    choices: ["15", "16", "16.5", "17.5"], answer: "16",
    solution: "Multiply each mean by the number in its group to recover the totals. Enter $(9(14)+6(19))/15$ in Desmos to get 16 grams.",
  },
  {
    id: "dec-29", title: "Painting a floor plan", topic: "Unit conversions", difficulty: "Medium", source: strategic,
    prompt: "On a scale drawing, 1 centimeter represents 2.5 meters. A region on the drawing has area 18 square centimeters. What real area, in square meters, does it represent?",
    choices: ["45","72","112.5","281.25"], answer: "112.5",
    solution: "The scale factor applies in both dimensions. Enter $18(2.5)^2$. Each square centimeter represents 6.25 square meters.",
  },
  {
    id: "dec-30", title: "Depth at two times", topic: "Quadratic vertices", difficulty: "Hard", source: regressify("OWNER-20261128-DIVE-QUADRATIC-DEPTH-01"),
    prompt: "A diver's depth is modeled by a quadratic function of time. She is 6 meters deep at seconds 2 and 8 and reaches a maximum depth of 15 meters. What is her depth at second 4, in meters?",
    choices: ["9", "12", "14", "15"], answer: "14",
    solution: "The equal-depth times put the axis at $t=(2+8)/2=5$. Write the model as $15+a(t-5)^2$. Enter $a=(6-15)/(2-5)^2$ and then $15+a(4-5)^2$ to read 14.",
  },
  {
    id: "dec-31", title: "The missing constant", topic: "Systems", difficulty: "Hard", source: regressify("OWNER-20261123-INFINITE-SYSTEM-RATIO-01"),
    prompt: "For every real $x$, the equations $8x-12y=20$ and $(a+2)x+18y=b$ describe the same line. What is $a+b$?",
    answer: "-44",
    solution: "Scale the first equation by $18/(-12)=-1.5$. Then $a+2=-12$ and $b=-30$. Enter $(-12-2)+(-30)$ to get $-44$.",
  },
  {
    id: "dec-32", title: "A tangent parameter", topic: "Quadratics", difficulty: "Hard", source: strategic,
    prompt: "The line $y=4x+k$ intersects the parabola $y=x^2-6x+18$ at exactly one point. What is $k$?",
    choices: ["-7", "-5", "7", "18"], answer: "-7",
    solution: "Graph $y=x^2-6x+18-4x$. Intersections with the original line correspond to intersections with the horizontal line $y=k$ on this graph. Its minimum is $(5,-7)$, so exactly one intersection occurs when $k=-7$.",
  },
  {
    id: "dec-33", title: "Undoing a shrink", topic: "Geometry", difficulty: "Hard", source: regressify("OWNER-20261128-GROWN-TRIANGLE-ANGLE-01"),
    prompt: "Two similar triangles have areas 54 and 150. The larger triangle's perimeter is 45. What is the perimeter of the smaller triangle?",
    choices: ["16.2","25","27","30"], answer: "27",
    solution: "Perimeters scale with side length. Enter $45\\sqrt{54/150}$ to convert the area ratio to a length ratio and scale the known perimeter.",
  },
  {
    id: "dec-34", title: "A remainder at a shifted input", topic: "Polynomials", difficulty: "Hard", source: testAdvantage,
    prompt: "The polynomial $P(x)=2x^3+ax-5$ leaves a remainder of 19 when divided by $x-2$. What is the remainder when $P(x)$ is divided by $x+1$?",
    choices: ["-11", "-7", "-3", "11"], answer: "-11",
    solution: "By the remainder theorem $P(2)=19$. In Desmos enter $a=(19+5-2(2)^3)/2$ and then $2(-1)^3+a(-1)-5$. Evaluating at $-1$ gives the second remainder, $-11$.",
  },
  {
    id: "dec-35", title: "Only one radical solution", topic: "Radical equations", difficulty: "Hard", source: regressify("OWNER-20261128-RADICAL-ONE-SOLUTION-MIN-K-01"),
    prompt: "For which value of $k$ does $\\sqrt{x+5}=x-k$ have exactly one real solution?",
    choices: ["-8","-7","-6","-4"], answer: "-4",
    solution: "Graph $y=\\sqrt{x+5}$. Compare each line $y=x-k$ on the domain $x\\ge-5$. For $k=-4$ the line starts below the radical at $x=-5$ and crosses once. For $k=-8,-7,-6$ the lines lie above the curve everywhere: the smallest value of $x-\\sqrt{x+5}$ is $-5.25$.",
  },
  {
    id: "dec-36", title: "A volume from a rate", topic: "Unit conversions", difficulty: "Hard", source: strategic,
    prompt: "A pipe carries 0.48 cubic meters of water per minute. Water has a mass of 1 gram per cubic centimeter. How many kilograms pass through the pipe in 15 seconds?",
    answer: "120",
    solution: "Fifteen seconds is a quarter minute. Enter $0.48(15/60)(100^3)/1000$. Cubic meters become cubic centimeters, then grams become kilograms.",
  },
  {
    id: "dec-37", title: "Two integer coefficients", topic: "Polynomial factors", difficulty: "Hard", source: regressify("OWNER-20261123-FACTOR-MUST-INTEGER-01"),
    prompt: "The polynomial $12x^2+bx+15$ equals $(3x+m)(4x+n)$, where $m$ and $n$ are positive integers. What is the smallest possible value of $b$?",
    answer: "27",
    solution: "The constant term gives $mn=15$. In Desmos enter $m=[1,3,5,15]$, then $3(15/m)+4m$. The middle coefficients are 49, 27, 29, and 63. The smallest is 27.",
  },
  {
    id: "dec-38", title: "A line through a shared input", topic: "Linear models", difficulty: "Hard", source: regressify("OWNER-20261126-SHARED-INPUT-SLOPE-01"),
    prompt: "Linear functions $f$ and $g$ satisfy $f(2)=13$, $g(2)=1$, $f(8)=19$, and $g(8)=25$. For which $x$ is $f(x)=g(x)$?",
    choices: ["4", "5", "6", "8"], answer: "6",
    solution: "The difference $f-g$ is linear. At 2 it is 12, and at 8 it is $-6$. Graph $y=12+((-6-12)/(8-2))(x-2)$ and tap its $x$-intercept, $(6,0)$.",
  },
  {
    id: "dec-39", title: "The area of a ring", topic: "Geometry", difficulty: "Hard", source: regressify("GEO-CHALLENGE-CONCENTRIC-01"),
    prompt: "A chord of an outer circle is tangent to a smaller concentric circle. The chord is 18 units long. The area between the circles equals $k\\pi$ square units. What is $k$?",
    choices: ["9", "18", "81", "162"], answer: "81",
    solution: "Draw the radius to the tangency point. It bisects the chord, making a right triangle with legs 9 and the inner radius and hypotenuse the outer radius. Thus $R^2-r^2=9^2$. Enter $9^2$ to get 81.",
  },
  {
    id: "dec-40", title: "Vertex after changing units", topic: "Quadratic vertices", difficulty: "Hard", source: strategic,
    prompt: "A rocket's height in meters is $h(t)=-5t^2+30t+11$ at $t$ seconds. A display instead uses centimeters and tenths of a second. At the peak, what ordered pair does the display show, with time first?",
    choices: ["$(3,5600)$","$(30,560)$","$(30,5600)$","$(300,5600)$"], answer: "$(30,5600)$",
    solution: "Graph $y=-5x^2+30x+11$ and tap the vertex $(3,56)$. Three seconds is 30 tenths of a second, and 56 meters is 5,600 centimeters.",
  },
  {
    id: "dec-41", title: "A repeated root with integers", topic: "Quadratics", difficulty: "Hard", source: regressify("ADV-CHALLENGE-INTEGER-DISCRIMINANT-01"),
    prompt: "The quadratic $9x^2+bx+16$ has exactly one real root, and $b$ is negative. What is that root?",
    answer: "4/3", numericTolerance: 0.0005,
    solution: "A repeated root makes the discriminant zero. Enter $b=-\\sqrt{4(9)(16)}$, then $-b/(2(9))$. The root is $4/3$.",
  },
  {
    id: "dec-42", title: "Moving a tangent line", topic: "Geometry", difficulty: "Hard", source: regressify("OWNER-20261128-TANGENT-LINE-POINT-01"),
    prompt: "A circle has center $(2,-1)$ and passes through $(5,3)$. Its tangent at $(5,3)$ crosses the $y$-axis at $(0,b)$. What is $b$?",
    answer: "27/4",
    solution: "The radius has slope $(3+1)/(5-2)=4/3$. The tangent has slope $-3/4$. Enter $3+(-3/4)(0-5)$ for its height at $x=0$. This gives $27/4$.",
  },
  {
    id: "dec-43", title: "Two prices, one growth rate", topic: "Exponential change", difficulty: "Hard", source: testAdvantage,
    prompt: "The value of an instrument follows $V(t)=ab^t$ with $a,b>0$. Its value is 720 dollars at year 2 and 1,215 dollars at year 5. What was its value at year 0, to the nearest dollar?",
    answer: "508",
    solution: "From year 2 to year 5, the growth factor is $1215/720=b^3$. Enter $720/(1215/720)^{2/3}$ to reverse two years of growth. Round the result to the nearest dollar.",
  },
  {
    id: "dec-44", title: "A factor across two variables", topic: "Polynomial factors", difficulty: "Hard", source: regressify("HB2-ADV-164"),
    prompt: "The polynomial $4rs^2-r(3r-1)^2$ can be written as $r(2s-3r+1)(2s+ar+b)$. What is $a-b$?",
    choices: ["-4", "-2", "2", "4"], answer: "4",
    solution: "After dividing out $r$, the expression is a difference of squares. The missing factor is $2s+(3r-1)$, so $a=3$ and $b=-1$. Their difference is 4.",
  },
];

export const DECEMBER_FORMS: Record<PredictionForm, PredictionQuestion[]> = { mixed, advanced };
export const DECEMBER_QUESTIONS = [...mixed, ...advanced];
