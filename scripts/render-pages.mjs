import {spawn} from "node:child_process";
import {mkdirSync,readFileSync,readdirSync,writeFileSync} from "node:fs";
import {dirname} from "node:path";
import {setTimeout as wait} from "node:timers/promises";
import {guests,pageAsset} from "./page-asset.mjs";

const hot = {};
function save(route, html) {
  const url = new URL(route, "http://127.0.0.1:49273");
  const path = pageAsset(new Request(url,{headers:{accept:"text/html"}}),url);
  if (!path) return;
  if (!html.includes("</html>") || /NEXT_REDIRECT|NEXT_HTTP_ERROR_FALLBACK|id="__next_error__"/.test(html)) throw Error(route);
  if (guests.includes(route)) hot[path] = html;
  const target = ".open-next/assets"+path;
  mkdirSync(dirname(target),{recursive:true});
  writeFileSync(target,html);
}
const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key } = process.env;
writeFileSync(".open-next/service.json",JSON.stringify(key?.startsWith("sb_publishable_") ? {url,key} : {}));
const root = ".next/server/app/";
for(const f of readdirSync(root,{recursive:true})) {
  if(f.endsWith(".html")) save("/"+f.replaceAll("\\","/").slice(0,-5),readFileSync(root+f,"utf8"));
}
const manifest = JSON.parse(readFileSync(".next/routes-manifest.json","utf8"));
const patterns = [...manifest.staticRoutes,...manifest.dynamicRoutes,...manifest.redirects].map(r=>r.regex);
writeFileSync(".open-next/paths.json", JSON.stringify(patterns));
writeFileSync(".open-next/assets/_pages/missing.bin",readFileSync(root+"_not-found.html"));
for(const name of ["robots.txt","sitemap.xml","manifest.webmanifest","apple-icon.png","icon.svg"]) {
  writeFileSync(".open-next/assets/"+name,readFileSync(root+name+".body"));
}
const server = spawn(process.execPath,[".next/standalone/server.js"],{
  env:{SystemRoot:process.env.SystemRoot,HOSTNAME:"127.0.0.1",PORT:"49273",NODE_ENV:"production",VERCEL_ENV:"production",SOLVEPLOT_LIVE_SALES:"enabled",SOLVEPLOT_WORKER:"1",STRIPE_SECRET_KEY:"sk_live_build_fixture",STRIPE_WEBHOOK_SECRET:"whsec_build_fixture"},
  stdio:["ignore","pipe","inherit"]
});
try {
  let ready=false;
  server.stdout.on("data",chunk=>{if(/ready/i.test(String(chunk)))ready=true;});
  for(let i=0;i<150 && !ready && server.exitCode===null;i++) await wait(100);
  if(!ready || server.exitCode!==null) throw Error("Local renderer failed");
  for (const route of guests) {
    const response=await fetch("http://127.0.0.1:49273"+route,{redirect:"manual"});
    if(response.status!==200 || response.headers.has("set-cookie"))throw Error(route+" "+response.status);
    save(route,await response.text());
  }
} finally {server.kill();}
writeFileSync(".open-next/hot.json",JSON.stringify(hot));
