import fs from "node:fs";
const directory = "src/content/gold-solutions/";
const files = fs.readdirSync(directory).filter(f=>f.endsWith(".json")).sort()
  .map(file=>({file,content:fs.readFileSync(directory+file,"utf8")}));
fs.writeFileSync("src/lib/worker-library.json",JSON.stringify({
  library:fs.readFileSync("src/content/desmos-tricks.md","utf8"),files
}));
