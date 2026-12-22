// Keep fictional accounts and recording pages outside the shipped app routes.
// Usage: node scripts/coastal-review-routes.mjs install | remove
import { readFile, writeFile, mkdir, unlink, rmdir, rm } from "node:fs/promises";
import { resolve } from "node:path";

const action = process.argv[2];
if (!["install", "remove"].includes(action)) throw Error("Use install or remove");
for (const route of ["ui-review", "demo-recording"]) {
  const template = await readFile(new URL(`./fixtures/coastal/${route}-page.tsx`, import.meta.url), "utf8");
  const directory = resolve("src/app", route);
  const file = resolve(directory, "page.tsx");
  const existing = await readFile(file, "utf8").catch(error => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  if (existing !== null && existing !== template) throw Error(`Refusing to overwrite an edited ${file}`);
  if (action === "install") {
    await mkdir(directory, { recursive: true });
    await writeFile(file, template);
  } else if (existing !== null) {
    await unlink(file);
    await rmdir(directory); // Refuse to remove a directory containing other files.
  }
}
// Next's generated dev validators otherwise retain imports of deleted routes.
// These are build artifacts, recreated by the next dev/typegen invocation.
if (action === "remove") await rm(resolve(".next/dev/types"), { recursive: true, force: true });
console.log(`${action === "install" ? "Installed" : "Removed"} development-only review routes`);
