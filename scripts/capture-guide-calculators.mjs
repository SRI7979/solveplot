/**
 * Capture the guides' original examples in the real Desmos calculator.
 * No solver, AI requests, accounts, or remote writes are involved.
 *
 * PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node scripts/capture-guide-calculators.mjs
 * Uses NEXT_PUBLIC_DESMOS_API_KEY from the process or ignored .env.local.
 * Optional: CHROME_PATH, --only=<capture-id>, --thumbnails (the four graph-only cards).
 * Images are genuine browser screenshots,
 * converted to WebP without compositing labels or replacing calculator readouts.
 */
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const playwright = await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : "playwright");
const env = await readFile(".env.local", "utf8").catch(() => "");
const apiKey = (process.env.NEXT_PUBLIC_DESMOS_API_KEY || /^NEXT_PUBLIC_DESMOS_API_KEY=(.+)$/m.exec(env)?.[1] || "").trim().replace(/^['"]|['"]$/g, "");
if (!apiKey) throw new Error("Set NEXT_PUBLIC_DESMOS_API_KEY locally; never commit the key.");
const only = process.argv.find(value => value.startsWith("--only="))?.slice(7);
const thumbnailsOnly = process.argv.includes("--thumbnails");
const output = path.resolve("public/images/guides/desmos");
const evidence = path.resolve(".solveplot-debug/guide-calculator-captures");
await mkdir(output, { recursive: true });
await mkdir(evidence, { recursive: true });

const expression = (latex, color) => ({ type: "expression", latex, ...(color ? { color } : {}) });
const table = (x, y) => ({ type: "table", columns: [
  { latex: "x_1", values: x }, { latex: "y_1", values: y, color: "#6042a6" },
] });
const blue = "#2d70b3";
const purple = "#6042a6";
const cases = [
  { id: "linear-worked", expressions: [expression("3x+4=19", blue)], bounds: [-2, 10, -5, 5], points: [[5, 0]], checks: [["3(5)+4-19", 0]] },
  { id: "linear-practice", expressions: [expression("4x-7=17", blue)], bounds: [-2, 10, -5, 5], points: [[6, 0]], checks: [["4(6)-7-17", 0]] },
  { id: "direct-regression", expressions: [expression("5(t+3)-7(t+3)\\sim38", blue)], bounds: [-10, 10, -6, 6], checks: [["t", -22]], graphpaper: false, size: { width: 720, height: 280 } },
  { id: "systems-worked", expressions: [expression("x+y=12", blue), expression("2x-y=3", purple)], bounds: [-1, 11, -1, 15], points: [[5, 7]], checks: [["5+7-12", 0], ["2(5)-7-3", 0]] },
  { id: "systems-practice", expressions: [expression("x+y=9", blue), expression("x-y=1", purple)], bounds: [-1, 11, -2, 10], points: [[5, 4]], checks: [["5+4-9", 0], ["5-4-1", 0]] },
  { id: "systems-parallel", expressions: [expression("y=2x+1", blue), expression("y=2x+4", purple)], bounds: [-4, 4, -5, 9], checks: [["2-2", 0], ["4-1", 3]] },
  { id: "systems-coincident", expressions: [expression("x+y=6", blue), expression("2x+2y=12", purple)], bounds: [-1, 8, -1, 8], checks: [["2(6)-12", 0]] },
  { id: "systems-nonlinear", expressions: [expression("y=x^2", blue), expression("y=4", purple)], bounds: [-4, 4, -1, 9], points: [[2, 4], [-2, 4]], checks: [["(-2)^2-4", 0], ["2^2-4", 0]] },
  { id: "regression-worked", expressions: [table(["0", "1", "2"], ["3", "6", "11"]), expression("y_1\\sim ax_1^2+bx_1+c", blue), expression("f(x)=ax^2+bx+c", blue), expression("f(4)")], bounds: [-2, 5, -2, 32], checks: [["a", 1], ["b", 2], ["c", 3], ["f(4)", 27]] },
  { id: "regression-practice", expressions: [expression("x_1=[0,1,2]"), expression("y_1=[2,5,10]"), expression("y_1\\sim ax_1^2+bx_1+c", blue), expression("g(x)=ax^2+bx+c", blue), expression("g(3)")], bounds: [-2, 4, -2, 20], checks: [["a", 1], ["b", 2], ["c", 2], ["g(3)", 17]] },
  { id: "regression-linear", expressions: [table(["0", "2", "4"], ["4", "10", "16"]), expression("y_1\\sim mx_1+b", blue)], bounds: [-1, 5, -1, 20], checks: [["m", 3], ["b", 4]] },
  { id: "quadratic-worked", expressions: [expression("f(x)=x^2-8x+12", blue)], bounds: [0, 8, -6, 14], points: [[4, -4]], checks: [["f(4)", -4], ["f(2)", 0], ["f(6)", 0]] },
  { id: "quadratic-practice", expressions: [expression("x^2-8x+12=0", blue)], bounds: [-1, 9, -5, 5], points: [[2, 0], [6, 0]], checks: [["2^2-8(2)+12", 0], ["6^2-8(6)+12", 0]] },
  { id: "quadratic-intersections", expressions: [expression("f(x)=x^2-8x+12", blue), expression("y=5", purple)], bounds: [0, 8, -6, 14], points: [[1, 5], [7, 5]], checks: [["f(1)", 5], ["f(7)", 5]] },
];
const thumbnailCases = [
  { id: "thumb-desmos-sat", expressions: [expression("y=3x+4", blue), expression("y=19", purple)], bounds: [-3, 10, -4, 26], points: [[5, 19]], checks: [["3(5)+4-19", 0]] },
  { id: "thumb-systems-of-equations", expressions: [expression("x+y=12", "#388c46"), expression("2x-y=3", "#c2792c")], bounds: [-3, 13, -3, 16], points: [[5, 7]], checks: [["5+7-12", 0], ["2(5)-7-3", 0]] },
  { id: "thumb-regression", expressions: [
    { type: "table", columns: [{ latex: "x_1", values: ["0", "1", "2"] }, { latex: "y_1", values: ["3", "6", "11"], color: blue, pointSize: 20 }] },
    expression("y_1\\sim ax_1^2+bx_1+c", "#c2792c"), expression("f(x)=ax^2+bx+c", "#c2792c"),
  ], bounds: [-3, 4, -1, 18], checks: [["a", 1], ["b", 2], ["c", 3]] },
  { id: "thumb-quadratics", expressions: [expression("f(x)=x^2-8x+12", purple)], bounds: [-1, 9, -6, 13], points: [[2, 0], [6, 0]], checks: [["f(2)", 0], ["f(6)", 0], ["f(4)", -4]] },
].map(item => ({
  ...item,
  // These graphs also appear on small landing cards. Set the real calculator's
  // stroke weight before capture so the plotted lines survive downscaling.
  expressions: item.expressions.map(entry => entry.type === "expression" ? { ...entry, lineWidth: 7, pointSize: 20 } : entry),
  graphOnly: true,
  size: { width: 960, height: 600 },
}));

const html = `<!doctype html><html><head><meta charset="utf-8"><style>html,body,#calculator{margin:0;width:100%;height:100%;overflow:hidden}</style></head><body><div id="calculator"></div><script src="https://www.desmos.com/api/v1.11/calculator.js?apiKey=${encodeURIComponent(apiKey)}"></script></body></html>`;
const server = createServer((_request, response) => { response.setHeader("Content-Type", "text/html"); response.end(html); });
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const browser = await playwright.chromium.launch({ executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1120, height: 720 }, deviceScaleFactor: 1 });
const results = [];
try {
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.waitForFunction(() => !!window.Desmos?.GraphingCalculator);
  await page.evaluate(() => {
    window.calculator = window.Desmos.GraphingCalculator(document.getElementById("calculator"), {
      expressions: true, keypad: false, settingsMenu: true, zoomButtons: true,
      expressionsTopbar: true, fontSize: 18, language: "en", autosize: true,
    });
  });
  const selectedCases = thumbnailsOnly ? thumbnailCases : only ? [...cases, ...thumbnailCases] : cases;
  for (const item of selectedCases.filter(item => !only || item.id === only)) {
    await page.setViewportSize(item.size || { width: 1120, height: 720 });
    const result = await page.evaluate(async item => {
      const calculator = window.calculator;
      calculator.setBlank({ allowUndo: false });
      calculator.updateSettings({
        graphpaper: item.graphpaper !== false,
        expressions: !item.graphOnly,
        settingsMenu: !item.graphOnly,
        zoomButtons: !item.graphOnly,
        expressionsTopbar: !item.graphOnly,
        showResetButtonOnGraphpaper: !item.graphOnly,
        fontSize: item.graphOnly ? 20 : 18,
      });
      calculator.resize();
      calculator.setExpressions(item.expressions.map((entry, index) => ({ ...entry, id: `guide-${index}` })));
      const [left, right, bottom, top] = item.bounds;
      calculator.setMathBounds({ left, right, bottom, top });
      await new Promise(resolve => setTimeout(resolve, 1400));
      const analysis = calculator.expressionAnalysis;
      const errors = Object.entries(analysis).filter(([, entry]) => entry.isError).map(([id, entry]) => ({ id, error: entry.errorMessage }));
      const readouts = [];
      for (const [latex, expected] of item.checks) {
        const helper = calculator.HelperExpression({ latex });
        await new Promise(resolve => {
          const timeout = setTimeout(resolve, 1500);
          helper.observe("numericValue", () => {
            if (typeof helper.numericValue === "number") { clearTimeout(timeout); resolve(); }
          });
          if (typeof helper.numericValue === "number") { clearTimeout(timeout); resolve(); }
        });
        readouts.push({ latex, expected, actual: helper.numericValue });
        helper.unobserveAll();
      }
      return { id: item.id, errors, readouts, expressions: calculator.getExpressions(), version: window.Desmos.version };
    }, item);
    if (result.errors.length || result.readouts.some(value => typeof value.actual !== "number" || Math.abs(value.actual - value.expected) > 1e-7)) {
      throw new Error(`Real Desmos validation failed: ${JSON.stringify(result)}`);
    }
    for (const [index, [x, y]] of (item.points || []).entries()) {
      const pixel = await page.evaluate(({ x, y }) => window.calculator.mathToPixels({ x, y }), { x, y });
      await page.mouse.click(pixel.x, pixel.y);
      await page.waitForTimeout(180);
      if (index === 0) {
        await page.mouse.click(pixel.x, pixel.y);
        await page.waitForTimeout(180);
      }
    }
    await page.mouse.move((item.size?.width || 1120) - 10, (item.size?.height || 720) - 10);
    await page.waitForTimeout(300);
    const screenshot = await page.locator("#calculator").screenshot();
    await sharp(screenshot).webp({ quality: 90 }).toFile(path.join(output, `${item.id}.webp`));
    results.push(result);
    console.log(`${item.id}: real Desmos checks passed; screenshot saved`);
  }
  await writeFile(path.join(evidence, only ? `${only}.json` : thumbnailsOnly ? "thumbnails-verification.json" : "verification.json"), `${JSON.stringify({ capturedAt: new Date().toISOString(), results }, null, 2)}\n`);
} finally {
  await browser.close();
  server.close();
}
