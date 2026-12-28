import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

// Windows can make junctions for package directories without administrator rights.
const modulePath = "node_modules/@opennextjs/aws/dist/build/copyTracedFiles.js";
const original = readFileSync(modulePath,"utf8");
const windows = process.platform === "win32";
try {
  if (windows) writeFileSync(modulePath,original.replace("symlinkSync(symlink, to);",'symlinkSync(symlink, to, "junction");'));
  execFileSync(process.execPath, ["node_modules/@opennextjs/cloudflare/dist/cli/index.js", "build"], {
    stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_CLOUDFLARE: "1" },
  });
} finally {
  if (windows) writeFileSync(modulePath,original);
}
await import("./render-pages.mjs");
