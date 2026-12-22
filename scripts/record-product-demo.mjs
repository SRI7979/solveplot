// Run with PLAYWRIGHT_MODULE set to an installed Playwright package, FFMPEG set
// to its ffmpeg binary, and the dev server at DEMO_ORIGIN (localhost:3001).
// This records deterministic sample states and the real Desmos graph, without
// any solve/tutor calls. Output is a silent, 18-second VP8/WebM per composition.
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { once } from "node:events";
import sharp from "sharp";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge", headless: true });
const origin = process.env.DEMO_ORIGIN || "http://localhost:3001";
await mkdir("public/demo", { recursive: true });
try {
  for (const [name, width, height] of [["desktop", 960, 600], ["phone", 390, 510]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme: "light" });
    const page = await context.newPage();
    await page.route("**/api/solve**", route => route.abort());
    await page.route("**/api/tutor**", route => route.abort());
    await page.goto(origin + "/demo-recording");
    await page.waitForSelector('.recording-scene[data-ready="true"]');
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1800);
    await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
    const errors = await page.locator(".dcg-expression-error").count();
    if (errors) throw Error("Desmos errors in the recording");
    await sharp(await page.screenshot()).webp({ quality: 90 }).toFile(`public/demo/intersection-${name}.webp`);
    const output = `public/demo/intersection-${name}.webm`;
    const encoder = spawn(process.env.FFMPEG, ["-y", "-f", "image2pipe", "-c:v", "mjpeg", "-r", "12", "-i", "pipe:0", "-c:v", "libvpx", "-b:v", "650k", "-crf", "12", "-pix_fmt", "yuv420p", output], { stdio: ["pipe", "ignore", "pipe"] });
    let log = "";
    encoder.stderr.on("data", chunk => { log += chunk; });
    encoder.stdin.on("error", () => console.error(log));
    const finished = once(encoder, "close");
    for (let stage = 0; stage < 6; stage++) {
      await page.keyboard.press(String(stage));
      await page.waitForTimeout(150);
      const frame = await page.screenshot({ type: "jpeg", quality: 95 });
      for (let i = 0; i < 36; i++) {
        if (!encoder.stdin.write(frame)) await once(encoder.stdin, "drain");
      }
    }
    encoder.stdin.end();
    const [code] = await finished;
    if (code !== 0) throw Error(log);
    console.log(`Recorded ${output}: 18 seconds, ${width}×${height}`);
    await context.close();
  }
} finally { await browser.close(); }
