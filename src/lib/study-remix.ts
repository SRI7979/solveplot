import { studyMath } from "../content/study-math";
import { readingRemixes } from "../content/study-remix";
import { BANK_SKILLS } from "./question-bank-skills";
import { readingItems, type Item } from "./study-tools";

// Keep the client independent from signed-in question banks and test forms.
// Generate the givens and the key together, without modifying a source prompt.
type Exercise = Pick<Item, "prompt" | "choices" | "answer" | "why">;
function seedFor(id: string) {
  let seed = 0;
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) % 997;
  return seed;
}

function skillId(q: Item) {
  const known = BANK_SKILLS.find((s) => s.title === q.skill || s.id === q.skill);
  if (known) return known.id;
  if (/system/i.test(q.skill)) return "linear-systems";
  if (/quadratic/i.test(q.skill))
    return /maximum|minimum|vertex|height/i.test(q.prompt) ? "nonlinear-functions" : "nonlinear-equations";
  if (/percent|mixture/i.test(q.skill)) return "percentages";
  if (/linear model|composition/i.test(q.skill)) return "linear-functions";
  if (/parallel|perpendicular|slope/i.test(q.skill)) return "linear-two";
  if (/inequalit/i.test(q.skill)) return "linear-inequalities";
  if (/radical|absolute value/i.test(q.skill)) return "nonlinear-equations";
  if (/polynomial|factor|equivalent/i.test(q.skill)) return "equivalent-expressions";
  if (/exponential|function/i.test(q.skill)) return "nonlinear-functions";
  if (/unit|scale|rate|ratio/i.test(q.skill)) return "ratios-units";
  if (/regression|scatter/i.test(q.skill)) return "two-variable-data";
  if (/data|mean|median/i.test(q.skill)) return "one-variable-data";
  if (/probability/i.test(q.skill)) return "probability";
  if (/margin|sample/i.test(q.skill)) return "inference";
  if (/study design|experiments/i.test(q.skill)) return "statistical-claims";
  if (/area|volume/i.test(q.skill)) return "area-volume";
  if (/circle|arc|inscribed/i.test(q.skill)) return "circles";
  if (/trigonometry|right triangle/i.test(q.skill)) return "right-triangle-trig";
  if (/angle|similar/i.test(q.skill)) return "lines-triangles";
  return "linear-one";
}

function buildMath(original: Item, skill: string, seed: number, second: boolean): Exercise {
  const n = 4 + (seed % 16);
  const m = 2 + (seed % 5);
  const easy = original.difficulty === "Easy",
    hard = original.difficulty === "Hard";
  const context = original.prompt;
  function numeric(prompt: string, key: number, why: string, wrong: number[] = []): Exercise {
    const answer = String(key);
    if (!original.choices) return { prompt, answer, why };
    const distractors = [...new Set([...wrong, key - 1, key + 1, key + 2, key + 3])]
      .filter((v) => v !== key && Number.isFinite(v))
      .slice(0, 3)
      .map(String);
    distractors.splice(seed % 4, 0, answer);
    return { prompt, answer, why, choices: distractors };
  }
  switch (skill) {
    case "linear-one": {
      if (second)
        return numeric(
          `Two printing shops charge a flat setup fee plus a price per poster. The first charges ${8 + 2 * n} dollars plus ${m} dollars per poster. The second charges 8 dollars plus ${m + 2} dollars per poster. For how many posters are the prices the same?`,
          n,
          `The first setup fee is ${2 * n} dollars higher, but each poster costs 2 dollars less. The difference disappears at ${2 * n} ÷ 2 = ${n} posters.`,
          [2 * n, 8 + n, n + m],
        );

      const cost = n * m + 9;
      if (easy && /cost|total|hour/i.test(context))
        return numeric(
          `A rehearsal studio charges a 9-dollar booking fee plus ${m} dollars per hour. A band paid ${cost} dollars in all. For how many hours did it book the studio?`,
          n,
          `The hourly charges total ${cost} − 9 = ${m * n} dollars. Divide by ${m} to get ${n} hours.`,
          [n * m, n + 9, cost],
        );
      if (easy)
        return numeric(
          `If $${m}x-7=${m * n - 7}$, what is $x$?`,
          n,
          `Add 7 to get ${m}x = ${m * n}. Dividing by ${m} gives ${n}.`,
          [n * m, n - 2, n + 2],
        );
      return numeric(
        `If $${m + 2}(x-3)=${m}x${2 * n >= 3 * m ? "+" : ""}${2 * n - 3 * m}$, what is the value of $x-3$?`,
        n,
        `Subtract ${m}x and add ${3 * (m + 2)} to both sides. Then 2x = ${2 * n + 6}. Therefore x = ${n + 3}, and x − 3 = ${n}.`,
      );
    }
    case "linear-functions": {
      if (second && !/compos|g\(/i.test(context))
        return numeric(
          `A reservoir held ${200 + 4 * n} liters after 4 minutes and ${200 + 9 * n} liters after 9 minutes. Water entered at a constant rate. ${easy ? "How many liters entered each minute?" : "How many minutes after filling began did the reservoir contain " + (200 + 15 * n) + " liters?"}`,
          easy ? n : 15,
          `The amount increased by ${5 * n} liters in 5 minutes. The rate is ${n} liters per minute.${easy ? "" : " Another " + 6 * n + " liters take 6 more minutes beyond minute 9, so 15 minutes have elapsed."}`,
          [5 * n, 9, 6, 4],
        );

      if (/compos|g\(/i.test(context))
        return numeric(
          `The functions $f$ and $g$ are defined by $f(x)=${m}x-3$ and $g(x)=2x+${n}$. What is $f(g(4))$?`,
          m * (8 + n) - 3,
          `Start with g(4) = ${8 + n}. Substituting this input into f gives ${m} × ${8 + n} − 3 = ${m * (8 + n) - 3}.`,
          [2 * (4 * m - 3) + n, 8 + n, m * (8 + n)],
        );
      if (easy)
        return numeric(
          `The model $V(t)=${100 + n}-${m}t$ gives the amount of liquid in a tank, in liters, $t$ minutes after a valve opens. How many liters remain after 6 minutes?`,
          100 + n - 6 * m,
          `In 6 minutes, ${6 * m} liters leave the tank. Subtract that amount from ${100 + n} liters.`,
          [100 + n, 6 * m, 100 + n + 6 * m],
        );
      const slope = n + 2,
        base = 10 + m;
      return numeric(
        `A linear function $f$ satisfies $f(3)=${3 * slope + base}$ and $f(7)=${7 * slope + base}$. What is the value of $f(${hard ? -2 : 0})$?`,
        base - (hard ? 2 * slope : 0),
        `The change in output is ${4 * slope} over 4 units, so the slope is ${slope}. Moving ${hard ? 5 : 3} units left from 3 gives ${3 * slope + base} − ${(hard ? 5 : 3) * slope} = ${base - (hard ? 2 * slope : 0)}.`,
        [slope, base, base + 2 * slope],
      );
    }
    case "linear-two": {
      if (second)
        return numeric(
          `The graph of $${m}x+y=${m * n}$ crosses the coordinate axes at $(a,0)$ and $(0,b)$. What is $a+b$?`,
          n * (m + 1),
          `Setting y to 0 gives a = ${n}. Setting x to 0 gives b = ${m * n}. The sum is ${n * (m + 1)}.`,
          [m * n, n, m * n - n],
        );

      if (easy)
        return numeric(
          `The point $(${n},k)$ lies on the line $3x+2y=${3 * n + 2 * m}$. What is $k$?`,
          m,
          `Substitute ${n} for x. Subtracting ${3 * n} leaves 2k = ${2 * m}, so k = ${m}.`,
          [2 * m, n + m, 3 * n],
        );
      const parallel = /parallel/i.test(context);
      const line = parallel ? `y=${m}x+${n + 2}` : `x+${m}y=${n}`;
      return numeric(
        `A line passing through $(3,${n + 3 * m})$ is ${parallel ? "parallel" : "perpendicular"} to the line $${line}$. What is the $y$-coordinate of its $y$-intercept?`,
        n,
        `${parallel ? "Parallel lines have the same slope." : "The given slope is −1/" + m + ", so its negative reciprocal is " + m + "."} The new slope is ${m}. Moving left 3 units subtracts ${3 * m} from ${n + 3 * m}, giving ${n}.`,
        [m, n + 3 * m, n + 6 * m],
      );
    }
    case "linear-systems": {
      if (second)
        return numeric(
          `A florist sold ${n + m} bouquets, some for 12 dollars each and the others for 18 dollars each. Total sales were ${12 * n + 18 * m} dollars. How many bouquets sold for 18 dollars?`,
          m,
          `Selling every bouquet at 12 dollars would bring in ${12 * (n + m)} dollars. Each higher price adds 6 dollars, so the extra ${6 * m} dollars came from ${m} bouquets.`,
          [n, n + m, 6 * m],
        );

      if (hard && /solution|parallel|constant/i.test(context))
        return numeric(
          `The system $${n}x+3y=7$ and $kx+${3 * m}y=${7 * m + 1}$ has no solution. What is $k$?`,
          n * m,
          `For parallel lines the variable coefficients must be proportional. Multiply the first equation by ${m}. The new left side matches when k = ${n * m}, but the constants ${7 * m} and ${7 * m + 1} disagree.`,
          [n, m, 3 * m],
        );
      return numeric(
        `If $2x+y=${2 * n + m}$ and $x-2y=${n - 2 * m}$, what is the value of $x+y$?`,
        n + m,
        `Double the first equation and add the second to obtain 5x = ${5 * n}. Then x = ${n} and y = ${m}, giving a sum of ${n + m}.`,
        [n, m, n - m],
      );
    }
    case "linear-inequalities": {
      if (second)
        return numeric(
          `A school needs at least ${n * m + 16} chairs for a recital. It has 17 chairs available. Additional chairs are rented in sets of ${m}. What is the minimum number of sets the school must rent?`,
          n,
          `The school needs ${n * m - 1} more chairs. Since ${n - 1} sets provide only ${(n - 1) * m} chairs, it needs ${n} complete sets.`,
          [n - 1, n + 1, n * m - 1],
        );

      const budget = m * n + 13;
      return numeric(
        `A club pays 12 dollars to reserve a room and ${m} dollars for each participant. ${hard ? "The club must also set aside 15 dollars for supplies. " : ""}If it can spend at most ${budget + (hard ? 15 : 0)} dollars, what is the greatest possible number of participants?`,
        n,
        `After fixed expenses, ${budget - 12} dollars remain. Dividing by ${m} leaves enough for ${n} participants with 1 dollar left over.`,
        [n + 1, n - 1, n + 3],
      );
    }
    case "equivalent-expressions": {
      if (second)
        return numeric(
          `For $x>${n}$, the expression $\\frac{x^2-${n * n}}{x-${n}}-${m + 1}$ is equivalent to $x+b$. What is $b$?`,
          n - m - 1,
          `Factor the numerator as $(x-${n})(x+${n})$. The common factor cancels, leaving x + ${n} − ${m + 1}, so b = ${n - m - 1}.`,
          [n, n + m + 1, -n],
        );

      if (hard)
        return numeric(
          `The polynomial $x^3+${m}x^2+kx-${n * (n * n + m * n - m)}$ has $x-${n}$ as a factor. What is the value of $k$?`,
          -m,
          `At x = ${n} the polynomial is zero. The cubic, squared and constant terms sum to ${m * n}, so ${n}k must equal −${m * n}. Divide by ${n} to obtain −${m}.`,
          [m, -m * n, m * n],
        );
      return numeric(
        `The expression $(x+${n})(${m}x-4)$ is equivalent to $${m}x^2+bx-${4 * n}$ for all real values of $x$. What is $b$?`,
        n * m - 4,
        `The two linear terms are ${m * n}x and −4x. Adding their coefficients gives ${n * m - 4}.`,
        [n * m, n * m + 4, n + m],
      );
    }
    case "nonlinear-equations": {
      if (second && !/sqrt|radical|√|absolute|vert|\||intersect|tangent/i.test(context))
        return numeric(
          `The equation $x^2-bx+${(n + 5) * m}=0$ has two positive solutions that differ by ${n + 5 - m}. What is $b$?`,
          n + 5 + m,
          `The positive factors ${n + 5} and ${m} multiply to ${(n + 5) * m} and differ by ${n + 5 - m}. Their sum is b, or ${n + 5 + m}.`,
          [m, n + 5, n + 5 - m],
        );

      if (/sqrt|radical|√/i.test(context))
        return numeric(
          `What is the solution to $\\sqrt{x+${n * n - n - 1}}=x-1$?`,
          n + 1,
          `The right side requires x ≥ 1. Squaring and factoring gives $(x-${n + 1})(x+${n - 2})=0$. Only ${n + 1} is at least 1. Substitution gives ${n} on both sides.`,
          [n, n * n, 2 - n],
        );
      if (context.includes("|") || /absolute|vert/i.test(context))
        return numeric(
          `What is the greater solution to $|2x-${2 * m}|=${2 * n}$?`,
          m + n,
          `The two solutions are ${m} plus or minus ${n}. The greater one is ${m + n}.`,
          [m - n, 2 * n, 2 * (m + n)],
        );
      if (hard || /intersect/i.test(context))
        return numeric(
          `The graphs of $y=x^2-${2 * n - m}x+${n + m}$ and $y=${m}x+b$ intersect at exactly one point. What is $b$?`,
          n + m - n * n,
          `After equating the expressions, complete the square to get $(x-${n})^2=b+${n * n - n - m}$. One solution requires the right side to be zero. Thus b = ${n + m - n * n}.`,
          [n, n + m, n * n + n + m],
        );
      return numeric(
        `If $x^2-${n + m + 5}x+${(n + 5) * m}=0$, what is the sum of the solutions?`,
        n + m + 5,
        `For a monic quadratic the sum is the opposite of the linear coefficient. Here it is ${n + m + 5}.`,
        [n + 5, m, (n + 5) * m],
      );
    }
    case "nonlinear-functions": {
      if (second && !/maxim|minimum|vertex|height|parabola|shift|translat/i.test(context))
        return numeric(
          `A model predicts that a signal loses half its strength every ${m} meters. At the source the signal has a strength of ${8 * n} units. After how many meters will it first reach ${n} units?`,
          3 * m,
          `Three halvings take the strength from ${8 * n} to ${4 * n}, then ${2 * n}, then ${n}. Each takes ${m} meters, for a total of ${3 * m} meters.`,
          [m, 2 * m, 8 * m],
        );

      if (/maxim|minimum|vertex|height|parabola/i.test(context)) {
        const low = /minim/i.test(context);
        return numeric(
          `The function $g$ is defined by $g(x)=${low ? "" : "-"}x^2${low ? "-" : "+"}${2 * n}x+${m}$. What is the ${low ? "minimum" : "maximum"} value of $g$?`,
          m + (low ? -1 : 1) * n * n,
          `Complete the square to write $g(x)=${low ? "" : "-"}(x-${n})^2${low ? "-" : "+"}${low ? n * n - m : n * n + m}$. The squared term is zero at x = ${n}, giving ${low ? m - n * n : m + n * n}.`,
          [n, m, n * n],
        );
      }
      if (/shift|translat|transform/i.test(context))
        return numeric(
          `The graph of $y=f(x)$ has its only minimum at $(${n},-3)$. The function $g$ is defined by $g(x)=f(x-${m})+5$. What is the $x$-coordinate of the minimum of $g$?`,
          n + m,
          `The input of f must still be ${n}. Solving x − ${m} = ${n} gives x = ${n + m}. Adding 5 changes only the height.`,
          [n - m, n, 2],
        );
      if (easy)
        return numeric(
          `A population doubles every 3 hours. It starts with ${n * 10} cells. How many cells does the model predict after 9 hours?`,
          n * 80,
          `There are 3 doubling periods, so multiply ${n * 10} by 2³ to get ${n * 80}.`,
          [n * 20, n * 30, n * 40],
        );
      return numeric(
        `An exponential function has the form $f(x)=ab^x$ for positive constants $a$ and $b$. If $f(1)=${n * m}$ and $f(3)=${n * m ** 3}$, what is $${hard ? "a" : "b"}$?`,
        hard ? n : m,
        `The ratio f(3)/f(1) is ${m * m}, so the positive value of b is ${m}.${hard ? " Divide f(1) by " + m + " to obtain a = " + n + "." : ""}`,
        [n, m, n * m, m * m],
      );
    }

    case "ratios-units": {
      if (second)
        return numeric(
          `The ratio of blue beads to yellow beads in a jar is ${m} to ${m + 3}. The jar contains ${(2 * m + 3) * n} beads in these two colors. How many are yellow?`,
          (m + 3) * n,
          `There are ${2 * m + 3} ratio parts, each worth ${n} beads. The yellow group has ${m + 3} parts, or ${(m + 3) * n} beads.`,
          [m * n, n, 3 * n],
        );

      if (hard)
        return numeric(
          `A map uses a scale of 1 centimeter to ${m} kilometers. A rectangular region has an area of ${n} square centimeters on the map. What is its actual area, in square kilometers?`,
          n * m * m,
          `Each length is multiplied by ${m}. The area scale factor is therefore ${m}² = ${m * m}, giving an area of ${n * m * m} square kilometers.`,
          [n * m, 2 * m * n, n * n],
        );
      return numeric(
        `A pump delivers ${n * m} liters in ${m} minutes at a constant rate. How many liters will it deliver in ${easy ? 10 : 120} ${easy ? "minutes" : "seconds"}?`,
        n * (easy ? 10 : 2),
        `The pump delivers ${n} liters per minute. The requested time is ${easy ? 10 : 2} minutes, so the volume is ${n * (easy ? 10 : 2)} liters.`,
        [n, n * m, 60 * n],
      );
    }
    case "percentages": {
      if (second)
        return numeric(
          `A mixture contains ${4 * n} grams of copper and ${6 * n} grams of zinc. How many grams of pure copper should be added to make copper 60% of the total mass?`,
          5 * n,
          `The ${6 * n} grams of zinc will be 40% of the final mass. Divide by 0.4 to get ${15 * n} grams, then subtract the original ${10 * n} grams to get ${5 * n} grams.`,
          [2 * n, 6 * n, 15 * n],
        );

      if (hard || /then|successive/i.test(context))
        return numeric(
          `A value increased by 20% and then decreased by 25%. The resulting value was ${9 * n}. What was the original value?`,
          10 * n,
          `The overall multiplier is 1.20 × 0.75 = 0.90. Dividing ${9 * n} by 0.90 gives ${10 * n}.`,
          [9 * n, 11 * n, 12 * n],
        );
      if (easy)
        return numeric(
          `A school has ${n * 40} students. If 15% participate in choir, how many students participate in choir?`,
          n * 6,
          `Multiply ${40 * n} by 0.15 to get ${n * 6}.`,
          [n * 4, n * 8, n * 34],
        );
      return numeric(
        `A workshop now receives ${n * 13} orders per month, a 30% increase over last year. How many orders per month did it receive last year?`,
        n * 10,
        `The current number is 1.30 times the earlier one. Divide ${n * 13} by 1.30 to find ${n * 10}.`,
        [13 * n, 3 * n, 16 * n],
      );
    }
    case "one-variable-data": {
      if (second)
        return numeric(
          `A set of ${n} values has mean ${m + 10}. When one value is removed, the mean of the remaining values is ${m + 9}. What value was removed?`,
          n + m + 9,
          `The original sum is ${n * (m + 10)}. The remaining sum is ${(n - 1) * (m + 9)}. The difference is ${n + m + 9}.`,
          [m + 10, n, m + 9],
        );

      const k = 10 + n;
      if (easy)
        return numeric(
          `A team scored ${k + 5}, ${k - 2}, ${k + 1}, ${k - 4}, and ${k + 1} points in five games. What was the median score?`,
          k + 1,
          `The ordered data are ${k - 4}, ${k - 2}, ${k + 1}, ${k + 1}, ${k + 5}. The third value is the median.`,
          [k - 2, k, k + 5],
        );
      if (hard)
        return numeric(
          `A group of 12 samples has mean mass ${k} grams. After 8 more samples are included, the mean rises by ${2 * m} grams. What was the mean mass of the 8 added samples?`,
          k + 5 * m,
          `The combined mass is 20 × ${k + 2 * m} = ${20 * (k + 2 * m)} grams. Subtract the original ${12 * k} grams and divide by 8 to get ${k + 5 * m}.`,
          [k, k + 2 * m, k + 4 * m],
        );
      return numeric(
        `Five values have a mean of ${k}. Four values are ${k + 3}, ${k - 2}, ${k - m}, and ${k - 1}. What is the fifth?`,
        k + m,
        `The five values sum to ${k * 5}. The four known values sum to ${4 * k - m}. Their difference is ${k + m}.`,
        [k, k - m, k + 2 * m],
      );
    }
    case "two-variable-data": {
      if (second)
        return numeric(
          `A model $h=${m}t+${n}$ predicts the height $h$, in centimeters, of a plant $t$ weeks after planting. By how many centimeters does the model predict that its height will increase from week 3 to week 8?`,
          5 * m,
          `The slope is ${m} centimeters per week. Over the 5 weeks, the height increases by ${5 * m} centimeters.`,
          [m, 8 * m, 8 * m + n],
        );

      if (hard)
        return numeric(
          `A line of best fit for a data set is $y=${m}x+${n}$. For the observed point $(a,${5 * m + n + 3})$, the observed value of $y$ exceeds the predicted value by 3. What is $a+${n}$?`,
          5 + n,
          `The predicted value is ${5 * m + n}. Subtract the intercept ${n} and divide by the slope ${m} to get a = 5. Adding ${n} gives ${5 + n}.`,
          [5, 5 * m + n, n],
        );
      return numeric(
        `A line of best fit predicts $y=${m}x+7$. For the observed point $(${n},${n * m + 7 + m})$, what is the observed value of $y$ minus the predicted value?`,
        m,
        `At x = ${n} the prediction is ${n * m + 7}. The difference is ${n * m + 7 + m} − ${n * m + 7} = ${m}.`,
        [n * m + 7, n * m + 7 + m, -m],
      );
    }
    case "probability": {
      if (second)
        return numeric(
          `One bag holds 10 tiles, of which ${m} are marked. A second bag holds 20 tiles, of which ${n} are marked. If one tile is selected at random from each bag independently, what is the probability that both are marked?`,
          (m * n) / 200,
          `Multiply the independent probabilities, ${m}/10 and ${n}/20, to obtain ${m * n}/200, or ${(m * n) / 200}.`,
          [m / 10, n / 20, 0.5, 0.1, 0.05],
        );

      const a = n + 10;
      if (hard)
        return numeric(
          `All ${a * 10} students in a program study French, Spanish, or both. Exactly ${a * 8} study Spanish and ${a * (m + 2)} study French. A student is selected at random from those who study Spanish. What is the probability that this student also studies French?`,
          m / 8,
          `The two counts together exceed the total by ${m * a}, the number studying both. Of the ${8 * a} studying Spanish, ${m * a} study both, so the probability is ${m}/8.`,
          [m / 10, (m + 2) / 10, 0.8, 0.9],
        );
      const p = 10 + n;
      return numeric(
        `Of 100 survey participants, 50 commute by train. Of those who commute by train, ${p} also ride a bus. ${easy ? "One survey participant" : "One train commuter"} is selected at random. What is the probability that this person ${easy ? "commutes by train and also rides" : "also rides"} a bus?`,
        p / (easy ? 100 : 50),
        `There are ${p} eligible people who do both, among ${easy ? 100 : 50} possible selections. The probability is ${p / (easy ? 100 : 50)}.`,
        [p / (easy ? 50 : 100), 0.5, 0.8],
      );
    }
    case "inference": {
      if (second)
        return numeric(
          `A poll reports a range from ${43 + n - m}% to ${43 + n + m}% of residents in favor of a new park. The range was formed by adding and subtracting the same margin of error from a sample estimate. What was the margin of error, in percentage points?`,
          m,
          `The total width of ${2 * m} percentage points includes the margin on each side. Divide by 2 to obtain ${m} percentage points.`,
          [2 * m, 43 + n, 43 + n - m],
        );

      const percent = 38 + n;
      return numeric(
        `A random sample of residents indicates that ${percent}% support a proposed change, with a margin of error of ${m} percentage points. ${easy ? "What is the upper endpoint of the resulting interval, expressed as a percentage?" : "The town has 2,000 residents. What number of residents corresponds to the lower endpoint of the resulting interval?"}`,
        easy ? percent + m : 20 * (percent - m),
        `${easy ? "Add" : "Subtract"} the margin of error to find ${easy ? percent + m : percent - m}%.${easy ? "" : " Multiply this percentage by 2,000 to get " + 20 * (percent - m) + " residents."}`,
        easy ? [percent - m, percent, m] : [20 * percent, 20 * (percent + m), 20 * m],
      );
    }
    case "statistical-claims": {
      if (second) {
        const answer = "Select residents at random from a complete list of town residents.";
        const choices = [
          "Survey people leaving a park on Saturday.",
          "Ask residents who signed a petition for a new park.",
          "Invite members of a local running club to respond.",
        ];
        choices.splice(seed % 4, 0, answer);
        return {
          prompt: `A town council plans to survey ${n * 10} residents to estimate the share of all residents who visit a town park at least once a month. Which sampling method best supports this goal?`,
          answer,
          choices,
          why: "Random selection from the full population gives residents an equal chance of inclusion. The other methods could overrepresent frequent park users.",
        };
      }

      const setting = [
        "instrumental music",
        "recorded rain sounds",
        "a ticking clock",
        "ocean sounds",
        "birdsong",
      ][seed % 5];
      const claim = easy
        ? "The study shows an association, but students chose their own conditions."
        : "Random assignment supports a causal conclusion for the volunteers.";
      const wrong = easy
        ? [
            "The sound caused students to score higher.",
            "Every student would benefit from the sound.",
            "The study was a randomized experiment.",
          ]
        : [
            "The results apply to every student in the country.",
            "The volunteers are a random sample of all students.",
            "The sound had no effect because students volunteered.",
          ];
      wrong.splice(seed % 4, 0, claim);
      return {
        prompt: `A researcher recruited ${n * 10} volunteers. ${easy ? "Each student chose whether to work in silence or listen to " + setting + "." : "The researcher randomly assigned each student to work in silence or listen to " + setting + "."} All took the same test under otherwise identical conditions. The sound group scored significantly higher on average. Which statement is best supported?`,
        choices: wrong,
        answer: claim,
        why: easy
          ? "Self-selection leaves open other explanations for the difference, such as earlier study habits."
          : "Random assignment allows a comparison of the treatment conditions. Volunteer recruitment limits how widely the finding can be generalized.",
      };
    }
    case "area-volume": {
      if (second)
        return numeric(
          `Two identical cubes with edge length ${n} centimeters are glued together along one entire face of each cube. What is the surface area of the resulting rectangular prism, in square centimeters?`,
          10 * n * n,
          `The two cubes have 12 faces in total. The two glued faces are hidden, leaving 10 squares of area ${n * n} each. Their area totals ${10 * n * n}.`,
          [6 * n * n, 12 * n * n, 2 * n ** 3],
        );

      if (hard)
        return numeric(
          `Two similar solids have surface areas in the ratio $1:${m * m}$. If the smaller solid has volume ${n} cubic units, what is the volume of the larger solid, in cubic units?`,
          n * m ** 3,
          `A surface-area ratio of 1 to ${m * m} gives a length ratio of 1 to ${m}. Cube ${m} and multiply by ${n} to find the larger volume, ${n * m ** 3}.`,
          [n * m, n * m * m, n * (m ** 3 + 1)],
        );
      if (easy)
        return numeric(
          `A triangle has base ${2 * n} and perpendicular height ${m}. What is its area?`,
          n * m,
          `Multiply the base and height and divide by 2. The area is ${n * m}.`,
          [2 * n * m, n + m, 2 * n + m],
        );
      return numeric(
        `A right circular cylinder has volume $${m * m * n}\\pi$ cubic centimeters and radius ${m} centimeters. What is its height, in centimeters?`,
        n,
        `Divide the volume by the base area $${m * m}\\pi$ to get a height of ${n} centimeters.`,
        [m, n * m, n * m * m],
      );
    }
    case "lines-triangles": {
      if (second)
        return numeric(
          `A vertical post ${m} feet tall casts a shadow ${m * 3} feet long. At the same time, a nearby tree casts a shadow ${3 * (n + m)} feet long on the same level ground. How tall is the tree, in feet?`,
          n + m,
          `The sun forms similar triangles. The post is one third as tall as its shadow is long, so the tree is ${3 * (n + m)} ÷ 3 = ${n + m} feet tall.`,
          [3 * (n + m), 9 * (n + m), m],
        );

      if (/similar|correspond/i.test(context) || hard)
        return numeric(
          `Two triangles are similar. A side of length 6 on the smaller triangle corresponds to a side of length ${6 * m} on the larger triangle. The perimeters differ by ${(m - 1) * (n + 12)} units. What is the smaller perimeter?`,
          n + 12,
          `The scale factor is ${m}, so the difference in perimeters is ${m - 1} times the smaller perimeter. Divide ${(m - 1) * (n + 12)} by ${m - 1} to get ${n + 12}.`,
          [m * (n + 12), 6 * m, n + 6],
        );
      return numeric(
        `An exterior angle of a triangle measures ${110 + n} degrees. The two nonadjacent interior angles measure $2x$ and $x+${20 + n - 3 * m}$ degrees. What is the value of $x+${n}$?`,
        30 + m + n,
        `The two nonadjacent angles add to ${110 + n}, so 3x = ${90 + 3 * m}. This gives x = ${30 + m}, and x + ${n} = ${30 + m + n}.`,
        [30 + m, 60 + 2 * m, 110 + n],
      );
    }
    case "right-triangle-trig": {
      if (second)
        return numeric(
          `A wire ${13 * n} meters long runs from the top of a vertical mast to an anchor on level ground ${5 * n} meters from the base of the mast. If the wire is straight, how tall is the mast, in meters?`,
          12 * n,
          `The wire is the hypotenuse. Subtract the square of ${5 * n} from the square of ${13 * n} and take the positive square root to get ${12 * n}.`,
          [8 * n, 5 * n, 18 * n],
        );

      if (hard)
        return numeric(
          `The altitude to the hypotenuse of a right triangle divides the hypotenuse into segments of lengths ${n} and ${n * m * m}. What is the length of the altitude?`,
          n * m,
          `The two smaller triangles are similar. The altitude squared equals the product of the two segments. Taking the positive square root gives ${n * m}.`,
          [n, n * m * m, n * (m * m + 1)],
        );
      if (easy)
        return numeric(
          `A right triangle has legs of lengths ${3 * n} and ${4 * n}. What is its hypotenuse length?`,
          5 * n,
          `The legs have the ratio 3 to 4. Scaling a 3-4-5 right triangle by ${n} gives a hypotenuse of length ${5 * n}.`,
          [3 * n, 4 * n, 7 * n],
        );
      return numeric(
        `In right triangle $ABC$ with right angle $C$, $\\tan A=3/4$. If $AB=${5 * n}$, what is the length of $BC$?`,
        3 * n,
        `The opposite leg, adjacent leg, and hypotenuse are in the ratio 3 to 4 to 5. Since AB is the hypotenuse, multiply 3 by ${n} for BC.`,
        [4 * n, n, 5 * n],
      );
    }
    case "circles": {
      if (second)
        return numeric(
          `A circle has radius ${5 * n} centimeters. The perpendicular distance from its center to a chord is ${3 * n} centimeters. What is the length of the chord, in centimeters?`,
          8 * n,
          `The perpendicular from the center bisects the chord. Each half is a leg in a right triangle with hypotenuse ${5 * n} and other leg ${3 * n}. The half length is ${4 * n}, giving a chord of length ${8 * n}.`,
          [4 * n, 5 * n, 10 * n],
        );

      if (hard)
        return numeric(
          `A circle in the coordinate plane has equation $x^2+y^2-${2 * n}x+${2 * m}y=${(n + 5) ** 2 - n * n - m * m}$. What is its radius?`,
          n + 5,
          `Complete the squares by adding ${n * n} and ${m * m} on both sides. The resulting squared radius is ${(n + 5) ** 2}, so the radius is ${n + 5}.`,
          [n, m, (n + 5) ** 2],
        );
      return numeric(
        `A circle has radius ${3 * n}. A central angle of 120 degrees intercepts an arc of length $k\\pi$. What is the value of $k$?`,
        2 * n,
        `The arc covers one third of the circle. The circumference is $${6 * n}\\pi$, so the arc length is $${2 * n}\\pi$.`,
        [n, 3 * n, 6 * n],
      );
    }
    default:
      throw new Error("Unknown Math skill");
  }
}

function english(original: Item, index: number, seed: number): Item {
  const all = [...readingRemixes, ...readingItems];
  const alternatives = all.filter((q) => q.id !== original.id && q.passage !== original.passage);
  const skill = alternatives.filter((q) => q.skill === original.skill);
  const pool = skill.length ? skill : alternatives;
  // Favour newly authored passages and retain the source's level when available.
  const rank = (q: Item) => (q.difficulty === original.difficulty ? 0 : 2) + (q.id.startsWith("rw") ? 1 : 0);
  const ordered = [0, 1, 2, 3].flatMap((r) => {
    const rows = pool.filter((q) => rank(q) === r);
    if (!rows.length) return [];
    const start = seed % rows.length;
    return [...rows.slice(start), ...rows.slice(0, start)];
  });
  return ordered[index % ordered.length];
}

export function remixQuestion(original: Item, index: number): Item {
  const turn = Number.isFinite(index) ? Math.max(0, Math.trunc(index)) : 0;
  const base = seedFor(original.id);
  const id = "remix-" + original.id + "-" + turn;
  if (original.subject === "English") {
    const source = english(original, turn, base);
    return { ...source, id, choices: source.choices?.slice() };
  }
  const skill = skillId(original);
  const title = BANK_SKILLS.find((s) => s.id === skill)?.title;
  // An authored question occasionally changes the format of a run of numeric drills.
  const alternate =
    turn === 2 &&
    original.skill === title &&
    studyMath.find(
      (q) =>
        q.skill === title &&
        q.difficulty === original.difficulty &&
        q.prompt !== original.prompt &&
        !!q.choices === !!original.choices,
    );
  if (alternate) return { ...alternate, skill: original.skill, id, choices: alternate.choices?.slice() };
  const build = (seed: number): Item => ({
    id,
    subject: "Math",
    skill: original.skill,
    difficulty: original.difficulty,
    ...buildMath(original, skill, seed, turn % 3 === 1),
  });
  const generated = build(base + turn);
  return generated.prompt === original.prompt ? build(base + turn + 3) : generated;
}
