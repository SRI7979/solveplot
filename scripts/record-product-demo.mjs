// One continuous scene, sampled at 24fps. No repeated screenshot slides.
// Run the temporary demo-recording route first (coastal-review-routes.mjs).
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { once } from "node:events";
import assert from "node:assert/strict";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
if (!process.env.FFMPEG) throw Error("Set FFMPEG to an encoder with libvpx support");
const browser = await chromium.launch({ executablePath: process.env.BROWSER_PATH || "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge", headless: true });
const origin = process.env.DEMO_ORIGIN || "http://localhost:3001";
const fps = 24, duration = 12;
const evidence = [];
await mkdir("public/demo", { recursive: true });
await mkdir("docs/regression-demo-review", { recursive: true });
try {
  for (const [name, width, height] of [["desktop", 1040, 650], ["phone", 420, 720]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme: "light" });
    const errors = [];
    let paid = 0;
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/api/solve**", route => { paid++; return route.abort(); });
    await page.route("**/api/tutor**", route => { paid++; return route.abort(); });
    await page.goto(origin + "/demo-recording");
    await page.waitForFunction(() => window.seekDesmoDemo);
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
    const output = `public/demo/regression-${name}.webm`;
    const encoder = spawn(process.env.FFMPEG, ["-y", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(fps), "-i", "pipe:0", "-c:v", "libvpx", "-b:v", "1100k", "-crf", "12", "-pix_fmt", "yuv420p", output], { stdio: ["pipe", "ignore", "pipe"] });
    let log = "";
    encoder.stderr.on("data", chunk => { log += chunk; });
    encoder.stdin.on("error", () => console.error(log));
    const finished = once(encoder, "close");
    for (let index = 0; index < fps * duration; index++) {
      const time = index === fps * duration - 1 ? duration : index / fps;
      await page.evaluate(seconds => window.seekDesmoDemo(seconds), time);
      const image = await page.screenshot({ type: "jpeg", quality: 93, caret: "initial" });
      if (!encoder.stdin.write(image)) await once(encoder.stdin, "drain");
      if ([0, 36, 108, 156, 230, 287].includes(index)) await sharp(image).png().toFile(`docs/regression-demo-review/${name}-${index}.png`);
      if (index === 230) {
        const result = await page.evaluate(() => window.desmoDemoResult());
        for (const [key, expected] of Object.entries({ a: 1, b: 4, c: 3, answer: 143 })) assert.ok(Math.abs(result[key] - expected) < 1e-8, `${name}: invalid ${key}`);
        assert.deepEqual(result.errors, []);
        evidence.push({ name, width, height, duration, fps, result, paidRequests: paid });
        await sharp(image).webp({ quality: 92 }).toFile(`public/demo/regression-${name}.webp`);
      }
    }
    encoder.stdin.end();
    const [code] = await finished;
    if (code !== 0) throw Error(log);
    assert.equal(paid, 0);
    assert.deepEqual(errors, []);
    console.log(`Recorded ${name}: ${duration}s, ${fps}fps, validated by real Desmos`);
    await page.close();
  }
  await writeFile("docs/regression-demo-review/recording-checks.json", JSON.stringify(evidence, null, 2));
} finally { await browser.close(); }
