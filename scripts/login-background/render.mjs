// Renders scene.html to a 3840x2160 PNG with headless Chrome.
// Usage: node scripts/login-background/render.mjs <out.png|out.webp> [dark|light] [query, e.g. "tilt=...&zoom=1.1"]
// Shipped files: public/login/backdrop-dark.webp and backdrop-light.webp (npm run login-backdrop).
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const [, , out, theme = "dark", extra = ""] = process.argv;
if (!out) throw new Error("usage: render.mjs <out.png> [dark|light] [query]");
const scene = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "scene.html"));
scene.search = `theme=${theme}${extra ? `&${extra}` : ""}`;

const chrome = spawn(process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless=new", "--remote-debugging-port=0", "--allow-file-access-from-files", "--hide-scrollbars",
  `--user-data-dir=${mkdtempSync(path.join(os.tmpdir(), "login-bg-"))}`, "--no-first-run", "--window-size=1920,1080",
], { stdio: ["ignore", "ignore", "pipe"] });

const endpoint = await new Promise((resolve, reject) => {
  let log = "";
  chrome.stderr.on("data", (chunk) => {
    log += chunk;
    const match = log.match(/DevTools listening on (ws:\/\/\S+)/);
    if (match) resolve(match[1]);
  });
  setTimeout(() => reject(new Error("Chrome did not start")), 15000);
});
const targets = await (await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();
const socket = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((resolve) => socket.addEventListener("open", resolve));
let id = 0;
const pending = new Map();
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  pending.get(message.id)?.(message);
  pending.delete(message.id);
});
const send = (method, params = {}) => new Promise((resolve) => { const n = ++id; pending.set(n, resolve); socket.send(JSON.stringify({ id: n, method, params })); });
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.result?.value;

try {
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: Number(process.env.DPR ?? 2), mobile: false });
  await send("Page.navigate", { url: scene.href });
  for (let i = 0; i < 100 && (await evaluate("document.body?.dataset.ready")) !== "1"; i++) await new Promise((r) => setTimeout(r, 200));
  if ((await evaluate("document.body?.dataset.ready")) !== "1") throw new Error("Scene never finished drawing");
  await new Promise((r) => setTimeout(r, 600));
  const shot = await send("Page.captureScreenshot", { format: "png" });
  const png = Buffer.from(shot.result.data, "base64");
  if (out.endsWith(".webp")) await sharp(png).webp({ quality: 90, effort: 6 }).toFile(out);
  else writeFileSync(out, png);
  console.log("saved", out);
} finally {
  chrome.kill();
  socket.close();
}
