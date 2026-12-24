import type { Item } from "../lib/study-tools";
import { LESSONS } from "../lib/learn-catalog";
import { englishLessons } from "./english-lessons";

type Prompt = Pick<Item, "prompt" | "answer" | "why" | "choices" | "passage"> & {
  lesson: string;
  difficulty: "Easy" | "Medium" | "Hard";
};

const desmos: Prompt[] = [
  {
    lesson: "introduction-to-desmos",
    difficulty: "Easy",
    prompt: "A student defines f(x) = 2x^2 - 3x + 1. What value does Desmos display for f(-4)?",
    answer: "45",
    choices: ["-43", "21", "33", "45"],
    why: "Enter the function, then type f(-4) on a new line. Squaring the entire input gives 16, and multiplying -4 by -3 adds another 12. The sum is 32 + 12 + 1 = 45.",
  },
  {
    lesson: "graphing-equations",
    difficulty: "Easy",
    prompt:
      "A tunnel roof has height h(x) = 16 - x^2, in feet, at horizontal position x. Which graph should you add to the graph of h to find where the roof is 7 feet high?",
    choices: ["x = 7", "y = 7", "y = 16", "y = x + 7"],
    answer: "y = 7",
    why: "Height is the output of h. Enter y = 7 to draw the horizontal line through all points of height 7. Its intersections with the roof have x-coordinates -3 and 3.",
  },
  {
    lesson: "tables",
    difficulty: "Easy",
    prompt:
      "A table in Desmos uses x_1 values of 2, 4, 6, and 8. Its second column is given by 5x_1 - 3. In which row does the second column first exceed 20?",
    choices: ["First", "Second", "Third", "Fourth"],
    answer: "Third",
    why: "Enter the inputs in the first column and 5x_1 - 3 in the header of the second. The outputs are 7, 17, 27, and 37. The first one above 20 is 27, beside 6.",
  },
  {
    lesson: "intersections-and-intercepts",
    difficulty: "Medium",
    prompt:
      "The graphs of y = x^2 - 4 and y = x + 8 intersect at two points. What is the y-coordinate of the intersection to the right of the y-axis?",
    answer: "12",
    why: "Enter both equations and select the crossing with positive x. The point is (4, 12). Its second coordinate is the requested height.",
  },
  {
    lesson: "sliders",
    difficulty: "Medium",
    prompt:
      "A student creates a slider for a in y = a(x - 2)^2 + 3. Which setting makes the graph pass through (5, -15)?",
    choices: ["-6", "-2", "2", "6"],
    answer: "-2",
    why: "Plot the point and adjust the slider until the parabola touches it. At x = 5 the output is 9a + 3. Setting the output equal to -15 gives a = -2.",
  },
  {
    lesson: "lists",
    difficulty: "Medium",
    prompt:
      "A list L contains the lab times 12, 8, 11, 10, 9, and 14 minutes. What value is displayed by mean(L[L > 10])?",
    choices: ["10.5", "11", "11.75", "37/3"],
    answer: "37/3",
    why: "The filter keeps 12, 11, and 14. A time of exactly 10 is excluded by the strict inequality. Their sum is 37, so their mean is 37/3.",
  },
  {
    lesson: "regression",
    difficulty: "Medium",
    prompt:
      "A quadratic model passes through (0, 3), (2, 15), and (4, 43). If the model is written as y = ax^2 + bx + c, what value does the fitted coefficient a have?",
    answer: "2",
    why: "Enter the three points in a table. On a new line enter y_1 ~ ax_1^2 + bx_1 + c. The fitted values are a = 2, b = 2, and c = 3. At x = 4 this gives 32 + 8 + 3 = 43.",
  },
  {
    lesson: "functions-and-transformations",
    difficulty: "Medium",
    prompt:
      "The graph of f has its only minimum at (-3, 4). At which point does the graph of g(x) = f(x + 2) - 7 have its minimum?",
    choices: ["(-5, -3)", "(-1, -3)", "(-5, 11)", "(-1, 11)"],
    answer: "(-5, -3)",
    why: "The input x + 2 must equal -3, so x = -5. The new minimum height is 4 - 7 = -3. Try graphing f(x) = (x + 3)^2 + 4 and g(x) to see both shifts.",
  },
  {
    lesson: "restrictions",
    difficulty: "Medium",
    prompt:
      "A model predicts the height of a drone in meters with h(t) = 90 - 2(t - 6)^2. For the interval 1 ≤ t ≤ 4, what is the greatest predicted height?",
    answer: "82",
    why: "Add the restriction {1 ≤ x ≤ 4} to the graph of y = h(x). The vertex at x = 6 is outside the interval. The highest point of the restricted graph is the right endpoint (4, 82).",
  },
  {
    lesson: "answer-choice-testing",
    difficulty: "Hard",
    prompt:
      "A student wants to test four possible values together using a list. Which value of k makes k^3 - 5k^2 + 2k = 10?",
    choices: ["-2", "2", "4", "5"],
    answer: "5",
    why: "Enter L = [-2, 2, 4, 5] and then L^3 - 5L^2 + 2L. Only the final output equals 10, so read the input in that position, 5.",
  },
  {
    lesson: "bracket-regression",
    difficulty: "Hard",
    prompt:
      "A print shop charges a setup fee of b dollars and m dollars per poster. Four posters cost 31 dollars and nine cost 61 dollars. Which Desmos regression matches both orders?",
    choices: [
      "[4, 9] ~ [31m + b, 61m + b]",
      "[31, 61] ~ [4m + b, 9m + b]",
      "[31, 61] ~ [9m + b, 4m + b]",
      "[31, 61] ~ [4(m + b), 9(m + b)]",
    ],
    answer: "[31, 61] ~ [4m + b, 9m + b]",
    why: "Pair each bill with its own order in the same position of the two lists. Each order incurs the setup fee once. Desmos fits m = 6 and b = 7, which reproduce both totals.",
  },
  {
    lesson: "advanced-desmos-shortcuts",
    difficulty: "Hard",
    prompt:
      "Segment AB has endpoints A = (-8, 3) and B = (4, 19). A circle has AB as its diameter. What is the sum of its radius and the x-coordinate of its center?",
    answer: "8",
    why: "Enter both points, then use midpoint(A, B) to get (-2, 11). The distance between the endpoints is 20. Half of that distance is the radius, so the requested sum is 10 + (-2) = 8.",
  },
];

const sat: Prompt[] = [
  {
    lesson: "linear-equations",
    difficulty: "Easy",
    prompt:
      "A ceramic studio charges a flat fee of 14 dollars plus 6 dollars per mug. A class pays 98 dollars for one session. How many mugs does the class make?",
    choices: ["12", "14", "16", "18"],
    answer: "14",
    why: "Subtract the session fee from the total to find that the mugs cost 84 dollars. Each mug costs 6 dollars, so the class makes 84/6 = 14 mugs.",
  },
  {
    lesson: "linear-functions",
    difficulty: "Medium",
    prompt:
      "The volume of water in a tank decreases at a constant rate. After 3 hours it contains 420 liters, and after 8 hours it contains 270 liters. How many liters did it contain at the start?",
    answer: "510",
    why: "The tank loses 150 liters over 5 hours, or 30 liters per hour. At the start it contained 3 hours of water loss more than the 420 liters observed later. The initial volume was 420 + 90 = 510 liters.",
  },
  {
    lesson: "systems-of-equations",
    difficulty: "Medium",
    prompt:
      "At a festival, 47 tickets are sold for a total of 454 dollars. Each adult ticket costs 12 dollars and each child ticket costs 7 dollars. How many more adult tickets than child tickets are sold?",
    answer: "3",
    choices: ["3", "12", "22", "25"],
    why: "At the child price, 47 tickets would cost 329 dollars. The difference of 125 dollars covers the extra 5 dollars on each of 25 adult tickets. The remaining 22 are child tickets, so the difference is 3.",
  },
  {
    lesson: "ratios-and-percentages",
    difficulty: "Easy",
    prompt:
      "A lamp is sold for 76 dollars after a 20% discount. The shop originally marked the lamp up by 25% above its cost. What was the shop’s cost in dollars?",
    choices: ["60.80", "71.25", "76", "95"],
    answer: "76",
    why: "The markup multiplies the cost by 1.25. The discount multiplies the marked price by 0.80. Their product equals 1, so the final price is exactly the shop’s cost.",
  },
  {
    lesson: "quadratics",
    difficulty: "Medium",
    prompt:
      "A rectangular garden shares one side with a wall. A gardener uses 60 meters of fencing for the other three sides. What is the maximum possible area of the garden, in square meters?",
    answer: "450",
    why: "Let x be the length of each side perpendicular to the wall. The third fenced side is 60 - 2x. The graph of y = x(60 - 2x) has its vertex at (15, 450), so the maximum area is 450 square meters.",
  },
  {
    lesson: "exponents-and-radicals",
    difficulty: "Medium",
    prompt: "For x > 0, which expression is equivalent to sqrt(81x^6) divided by 3x?",
    choices: ["3x", "3x^2", "9x^2", "27x^5"],
    answer: "3x^2",
    why: "The positive square root of 81x^6 is 9x^3 for positive x. Divide the coefficient by 3 and subtract 1 from the exponent of x to get 3x^2.",
  },
  {
    lesson: "statistics-and-data-analysis",
    difficulty: "Medium",
    prompt:
      "A set consists of the values 4, 7, 8, 11, and n, where n > 11. The mean is 3 greater than the median. What is n?",
    answer: "25",
    why: "With n in the last position, the middle value is 8. A mean of 11 requires a total of 55 across five values. The four known values sum to 30, leaving 25.",
  },
  {
    lesson: "geometry",
    difficulty: "Medium",
    prompt:
      "The area of a square is 98 square centimeters. What is the length of one diagonal, in centimeters?",
    choices: ["7", "7sqrt(2)", "14", "14sqrt(2)"],
    answer: "14",
    why: "A diagonal forms a right triangle with two sides of the square. Its squared length is twice the side length squared, or 2(98) = 196. The positive square root is 14.",
  },
  {
    lesson: "circles",
    difficulty: "Hard",
    prompt:
      "A circle with equation (x - 5)^2 + (y + 2)^2 = 100 intersects the line y = 4 at two points. What is the distance between the two points?",
    choices: ["6", "8", "16", "20"],
    answer: "16",
    why: "Substitute 4 for y. The remaining equation is (x - 5)^2 = 64, so x = -3 or x = 13. The two points share a y-coordinate, giving a horizontal distance of 16.",
  },
  {
    lesson: "nonlinear-functions",
    difficulty: "Hard",
    prompt:
      "A culture begins with 80 cells and grows exponentially. After 6 hours it contains 540 cells. If the growth factor is the same in each 2-hour interval, which expression models the cell count after t hours?",
    choices: ["80(6.75)^(t/6)", "80(6.75)^t", "80(3.375)^(t/2)", "540(6.75)^(t/6)"],
    answer: "80(6.75)^(t/6)",
    why: "The 6-hour growth factor is 540/80 = 6.75. The ratio t/6 counts elapsed 6-hour intervals. At t = 0 the expression gives 80, and at t = 6 it gives 540.",
  },
  {
    lesson: "trigonometry",
    difficulty: "Hard",
    prompt:
      "In triangle ABC, angle C measures 90 degrees. The length of AC is 20 and sin(A) = 3/5. What is the length of BC?",
    answer: "15",
    why: "The side opposite A is BC. The sine ratio gives a 3-4-5 right triangle with the adjacent leg AC corresponding to 4. The scale factor is 20/4 = 5, so BC is 3 times 5.",
  },
  {
    lesson: "polynomials",
    difficulty: "Hard",
    prompt: "The polynomial p(x) = x^3 + ax^2 - 5x + 6 has x - 2 as a factor. What is the value of p(-1)?",
    choices: ["-4", "0", "9", "11"],
    answer: "9",
    why: "Since 2 is a zero, 8 + 4a - 10 + 6 = 0. This gives a = -1. Substituting -1 for x gives -1 - 1 + 5 + 6 = 9.",
  },
];

const conventions =
  "Which choice completes the text so that it conforms to the conventions of Standard English?";
const english: Prompt[] = [
  {
    lesson: "central-ideas",
    difficulty: "Easy",
    passage:
      "For months a museum displayed a loom behind glass. Visitors often mistook the wooden frame for a drying rack. When the staff began holding weekly demonstrations, visitors stayed longer, and several returned with questions about the patterns the weaver had made.",
    prompt: "Which choice best states the main idea of the text?",
    choices: [
      "Visitors believed that the loom had been built recently.",
      "Demonstrations helped visitors understand and take an interest in the loom.",
      "The museum purchased new equipment to attract visitors.",
      "Weavers preferred the museum’s loom to their own.",
    ],
    answer: "Demonstrations helped visitors understand and take an interest in the loom.",
    why: "Before the demonstrations, visitors misunderstood the object. Afterward, some came back to ask about weaving. These two details together show a change in engagement.",
  },
  {
    lesson: "words-in-context",
    difficulty: "Easy",
    passage:
      "At first glance the garden seems to have no plan. A closer look, however, reveals that the rows of lavender trace the precise course of a stream that was diverted decades ago.",
    prompt: "As used in the text, what does the word “trace” most nearly mean?",
    choices: [
      "Discover the origin of",
      "Indicate a small amount of",
      "Follow the path of",
      "Copy onto paper",
    ],
    answer: "Follow the path of",
    why: "The lavender grows along the stream’s former course. The sentence describes the position of the plants, so “follow the path of” fits.",
  },
  {
    lesson: "agreement",
    difficulty: "Easy",
    passage:
      "Each of the fabric samples that the conservators removed from the two chairs ______ a faint blue stripe.",
    prompt: conventions,
    choices: ["contains", "contain", "have contained", "are containing"],
    answer: "contains",
    why: "The subject is the singular word “Each.” The plural nouns in the phrases that follow it do not determine the form of the verb.",
  },
  {
    lesson: "transitions",
    difficulty: "Easy",
    passage:
      "A tile maker expected the thin glaze to dry fastest. ______ the thicker glaze was dry by noon, while the thin glaze remained tacky until evening.",
    prompt: "Which choice completes the text with the most logical transition?",
    choices: ["Similarly,", "For instance,", "Therefore,", "Instead,"],
    answer: "Instead,",
    why: "The result reverses the tile maker’s prediction. “Instead” introduces the result that replaced the expected one.",
  },
  {
    lesson: "evidence",
    difficulty: "Medium",
    passage:
      "A team proposes that a certain moth visits pale flowers more often at night because the flowers stand out against dark leaves. The team sets up artificial flowers that are identical except for color. It tests them against two different backgrounds.",
    prompt: "Which finding, if true, would most directly support the team’s proposed explanation?",
    choices: [
      "Both pale and dark flowers attracted more moths on warm nights.",
      "Moths preferred pale flowers against dark leaves but dark flowers against pale leaves.",
      "The number of moths increased as more flowers were added.",
      "Moths visited pale flowers equally often against both backgrounds.",
    ],
    answer: "Moths preferred pale flowers against dark leaves but dark flowers against pale leaves.",
    why: "The proposed cause is contrast. A reversal in preference when the background changes supports that explanation more directly than a preference for one color under all conditions.",
  },
  {
    lesson: "boundaries",
    difficulty: "Medium",
    passage:
      "The poet initially wrote the work for a single ______ during rehearsals, she divided it among three performers.",
    prompt: conventions,
    choices: ["voice,", "voice", "voice.", "voice, but"],
    answer: "voice, but",
    why: "Both clauses can stand as sentences. A comma and “but” join the two contrasting clauses. A period would require a capital letter at the start of the next sentence.",
  },
  {
    lesson: "purpose",
    difficulty: "Medium",
    passage:
      "We tend to imagine an archive as a room full of paper. At the coastal history center, however, some of the most frequently requested records are jars of sand. By comparing samples taken from the same beach in different years, visitors can see how much the size of the grains has changed.",
    prompt: "What is the main purpose of the first sentence in the text?",
    choices: [
      "To express doubt about the quality of the records",
      "To explain how the center chooses its samples",
      "To establish a familiar expectation that the next sentence challenges",
      "To identify a problem that visitors are asked to solve",
    ],
    answer: "To establish a familiar expectation that the next sentence challenges",
    why: "The opening introduces the conventional image of a paper archive. The word “however” signals the contrast with the jars that follow.",
  },
  {
    lesson: "synthesis",
    difficulty: "Medium",
    passage:
      "A student has made the following notes. • The Cedar Street mural was painted in 2018. • Its pigments were mixed with water. • The Market Lane mural was painted in 2021. • Its pigments were mixed with oil. • Both murals depict the town’s former train station.",
    prompt:
      "The student wants to emphasize a similarity in the subject matter of the murals. Which choice most effectively uses relevant information from the notes?",
    choices: [
      "Painted three years apart, both murals show the town’s former train station.",
      "The Market Lane mural was painted in 2021, after the Cedar Street mural.",
      "The pigments for one mural were mixed with water and those for the other with oil.",
      "The Cedar Street mural depicts a building and was painted in 2018.",
    ],
    answer: "Painted three years apart, both murals show the town’s former train station.",
    why: "Only the first statement identifies what both paintings depict. Dates and materials describe differences and cannot establish a shared subject.",
  },
  {
    lesson: "agreement",
    difficulty: "Hard",
    passage:
      "Among the objects recovered from the submerged workshop ______ a stack of copper plates bearing a maker’s stamp.",
    prompt: conventions,
    choices: ["were", "have been", "was", "are"],
    answer: "was",
    why: "Reorder the sentence to find the subject. A stack was among the objects. “Plates” describes the contents of that one stack.",
  },
  {
    lesson: "words-in-context",
    difficulty: "Hard",
    passage:
      "Several early letters seemed to confirm that the two composers worked independently. The discovery of a score annotated in both hands, however, forced the biographer to ______ her claim that the pair had never collaborated, limiting it to the years before their move to Vienna.",
    prompt: "Which choice completes the text with the most logical and precise word?",
    choices: ["reinstate", "quantify", "illustrate", "qualify"],
    answer: "qualify",
    why: "The biographer narrows the range of years to which her claim applies. To qualify a claim is to set a limit on it.",
  },
  {
    lesson: "boundaries",
    difficulty: "Hard",
    passage:
      "The sound installation relies on just three ______ a fan, a sheet of copper, and a suspended glass bead.",
    prompt: conventions,
    choices: ["objects:", "objects, including:", "objects that are:", "objects and"],
    answer: "objects:",
    why: "A full clause introduces a list that identifies the three objects. The colon follows the completed clause. Placing it immediately after “including” or “are” would break the grammatical connection to the list.",
  },
  {
    lesson: "evidence",
    difficulty: "Hard",
    passage:
      "A historian argues that a city’s first public reading room attracted workers who could rarely visit the existing subscription library because its doors closed before their shifts ended. The reading room was free and remained open until midnight.",
    prompt: "Which finding would most strongly support the historian’s explanation for the workers’ visits?",
    choices: [
      "The subscription library owned more books than the reading room did.",
      "Workers’ visits to the reading room fell sharply when it began closing at the same time as the library, even though admission remained free.",
      "The reading room was near a tram stop used by many workers.",
      "Both institutions added newspapers at readers’ request.",
    ],
    answer:
      "Workers’ visits to the reading room fell sharply when it began closing at the same time as the library, even though admission remained free.",
    why: "The change in hours separates the two possible attractions of the reading room. Fewer visits when only the hours change supports the claim that evening access mattered.",
  },
];

const exams = { desmos, sat, english };
export function finalItems(track: keyof typeof exams): (Item & { href: string })[] {
  const lessons = track === "english" ? englishLessons : LESSONS.filter((item) => item.path === track);
  return exams[track].map(({ lesson, ...content }, i) => {
    const match = lessons.find((item) => item.slug === lesson);
    if (!match) throw new Error("Unknown final lesson " + lesson);
    return {
      ...content,
      id: "final-" + track + "-" + (i + 1),
      skill: match.title,
      subject: track === "english" ? "English" : "Math",
      href: (track === "english" ? "/learn/english/" : "/learn/") + lesson,
    };
  });
}
