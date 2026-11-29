/**
 * Free, isolated visual/interaction review. Bundles the actual client lesson,
 * catalog, progress, theme and library components into file://, then exercises
 * them in headless Chrome with the real Desmos engine. No application server,
 * API inference, sign-in or remote progress writes are used. Next navigation
 * and auth boundaries are shims; cloud persistence has separate route tests.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = process.cwd();
const out = path.join(root, ".solveplot-debug/review-ui");
mkdirSync(out, { recursive: true });
const env = readFileSync(path.join(root, ".env.local"), "utf8");
const apiKey = /^NEXT_PUBLIC_DESMOS_API_KEY=(.+)$/m.exec(env)?.[1]?.trim();
if (!apiKey) throw new Error("Public Desmos key is required");
function findGeistFont(): string {
  if (process.env.LEARN_REVIEW_FONT) {
    const supplied = path.resolve(process.env.LEARN_REVIEW_FONT);
    if (!existsSync(supplied)) throw new Error(`LEARN_REVIEW_FONT does not exist: ${supplied}`);
    return supplied;
  }
  for (const folder of ["css", "chunks"]) {
    const directory = path.join(root, ".next/static", folder);
    if (!existsSync(directory)) continue;
    for (const name of readdirSync(directory).filter(file => file.endsWith(".css"))) {
      const filename = path.join(directory, name);
      const faces = readFileSync(filename, "utf8").match(/@font-face\s*\{[^}]+\}/g) ?? [];
      const latin = faces.find(face => /font-family:\s*["']?Geist["']?\s*;/i.test(face) && /u\+(?:00\?\?|0000-00ff|0-ff)/i.test(face));
      const source = latin?.match(/src:\s*url\(["']?([^\s)"']+)/i)?.[1];
      if (!source) continue;
      const resolved = source.startsWith("/_next/") ? path.join(root, ".next", source.slice("/_next/".length)) : path.resolve(directory, source);
      if (existsSync(resolved)) return resolved;
    }
  }
  throw new Error("Geist's Latin font was not found in this review copy's .next/static output. Build this copy first, or set LEARN_REVIEW_FONT to a local Geist .woff2 file. The harness never reads another checkout's fonts.");
}
const fontPath = findGeistFont();
const font = readFileSync(fontPath).toString("base64");
const harness = `
import {useState} from "react";
import {createRoot} from "react-dom/client";
import ThemeProvider,{useTheme} from "@/components/theme-provider";
import AppearanceProvider,{useAppearance,WorkspaceAppearance} from "@/components/appearance-provider";
import LearnCatalog from "@/app/learn/learn-catalog";
import {LearningSession} from "@/app/learn/lesson-reader";
import {DESMOS_JOURNEYS} from "@/content/lessons/desmos-journeys";
import {LESSONS} from "@/lib/learn-catalog";
import {getNextLearningStop} from "@/lib/learning-path";
import {getLearningProgress,learningProgressKey} from "@/lib/learning-progress";
import HistoryList from "@/app/history/history-list";
import SavedTricks from "@/app/tricks/saved-tricks";
import {Bookmark,History,Plus} from "lucide-react";
import library from "@/components/library-ui.module.css";
import "@/app/globals.css";
import "@/app/solve/solver-ui.css";
import "@/components/app-controls.css";
import "@/components/raised-buttons.css";
import "katex/dist/katex.min.css";
window.reviewFixtures=DESMOS_JOURNEYS;
window.reviewProgress=()=>getLearningProgress("guest");
window.reviewClear=()=>{localStorage.removeItem(learningProgressKey("guest"));window.dispatchEvent(new Event("solveplot-learning-progress"));};
// file:// has no application origin; keep navigation inside the fixture.
window.history.replaceState=()=>{};
const problems=[
 {id:"1",question:"A quadratic function passes through (1,8), (2,15), and (4,35). What is f(10)?",answer:"143",method:"desmos",status:"solved",trick:"Three-point regression",created_at:"2026-10-26T11:00:00Z"},
 {id:"2",question:"The equation 3x^2-16x+2=0 has a root of the form (a+sqrt(b))/6. Find a+b.",answer:"248",method:"desmos",status:"solved",trick:"Fit both roots together",created_at:"2026-10-25T10:00:00Z"}
];
const tricks=[{id:"1",techniqueName:"Three-point regression",structure:"Fit a quadratic from a table",question:problems[0].question,answer:"143",selection:null,problemId:"1",expressions:[{latex:"x_1=[1,2,4]",purpose:"Enter the inputs."},{latex:"y_1=[8,15,35]",purpose:"Enter the outputs."},{latex:"y_1~ax_1^2+bx_1+c",purpose:"Fit the function."}]}];
function Review(){
 const [screen,setScreen]=useState("catalog"),[slug,setSlug]=useState("introduction-to-desmos"),[revision,setRevision]=useState(0);
 const {setTheme}=useTheme(),{preferences,setPreferences}=useAppearance();
 window.reviewRender=(next,id)=>{setScreen(next);if(id)setSlug(id);setRevision(x=>x+1);window.scrollTo(0,0);};
 window.reviewTheme=(mode,palette)=>{setTheme(mode);setPreferences({...preferences,palette});};
 window.reviewNavigate=(href)=>{if(href.startsWith("/learn/")){setSlug(href.split("/")[2]);setScreen("lesson");}else if(href.startsWith("/learn"))setScreen("catalog");else if(href.startsWith("/history"))setScreen("history");else if(href.startsWith("/tricks"))setScreen("tricks");setRevision(x=>x+1);window.scrollTo(0,0);};
 const lesson=LESSONS.find(x=>x.slug===slug);
 if(screen==="lesson")return <LearningSession key={slug+revision} sessionId={slug} title={lesson.title} path="desmos" journey={DESMOS_JOURNEYS[slug]} progressScope="guest" next={getNextLearningStop(slug)}/>;
 return <WorkspaceAppearance><div className="fixtureWorkspace">{screen==="catalog"?<LearnCatalog key={revision} progressScope="guest"/>:<div className={library.page}><header className={library.heading}><div className={library.title}><span className={library.pageIcon}>{screen==="history"?<History size={24}/>:<Bookmark size={24}/>}</span><div><h1>{screen==="history"?"History":"Saved tricks"}</h1><p>{screen==="history"?"Saved questions and solutions":"Saved calculator methods"}</p></div></div><a href="#" className="primaryButton"><Plus size={17}/>New problem</a></header>{screen==="history"?<HistoryList problems={problems}/>:<SavedTricks key={screen+revision} initial={screen==="empty"?[]:tricks}/>}</div>}</div></WorkspaceAppearance>;
}
createRoot(document.getElementById("app")).render(<ThemeProvider><AppearanceProvider><Review/></AppearanceProvider></ThemeProvider>);
`;
const linkShim = `export default function Link({href,onClick,onNavigate,children,prefetch,replace,scroll,...props}) {return <a {...props} href={href} onClick={event=>{onClick?.(event);if(event.defaultPrevented)return;const navigation={preventDefault:()=>event.preventDefault()};onNavigate?.(navigation);if(event.defaultPrevented)return;event.preventDefault();window.reviewNavigate(String(href));}}>{children}</a>;}`;
const bundle = await build({
  stdin: { contents: harness, resolveDir: root, loader: "tsx" }, bundle: true,
  format: "iife", platform: "browser", jsx: "automatic", write: false, outdir: out,
  logLevel: "silent", loader: { ".woff2": "dataurl", ".woff": "dataurl", ".ttf": "dataurl" },
  define: { "process.env.NEXT_PUBLIC_DESMOS_API_KEY": JSON.stringify(apiKey), "process.env.NODE_ENV": '"production"' },
  plugins: [{ name: "isolated-browser-boundaries", setup(builder) {
    builder.onResolve({ filter: /^next\/link$/ }, () => ({ path: "link", namespace: "review-shim" }));
    builder.onResolve({ filter: /(?:^|\/)guest-auth-provider$/ }, () => ({ path: "auth", namespace: "review-shim" }));
    builder.onLoad({ filter: /.*/, namespace: "review-shim" }, ({ path: name }) => ({ contents: name === "link" ? linkShim : "export function useGuestAuth(){return {isGuest:false,requireSignIn:()=>false};}export function GuestAuthScope({children}){return children;}", loader: "jsx", resolveDir: root }));
    builder.onLoad({ filter: /\.module\.css$/ }, ({ path: filename }) => ({ contents: readFileSync(filename,"utf8"), loader: "local-css" }));
    builder.onLoad({ filter: /solver-ui\.css$/ }, ({ path: filename }) => ({ contents: readFileSync(filename,"utf8").replace(/^@layer[^;]+;\s*/m,"").replace(/^@import[^;]+;\s*/gm,"").replace(/@theme inline\s*\{[^}]+\}/m,""), loader: "css", resolveDir: path.dirname(filename) }));
  } }],
});
writeFileSync(path.join(out,"review.js"),bundle.outputFiles.find(file=>file.path.endsWith(".js"))!.contents);
writeFileSync(path.join(out,"review.css"),bundle.outputFiles.find(file=>file.path.endsWith(".css"))!.contents);
writeFileSync(path.join(out,"review.html"),`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="review.css"><style>@font-face{font-family:Geist;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900;font-style:normal;font-display:swap}:root{--font-geist:Geist;--font-geist-mono:ui-monospace;--font-stix:Georgia;--font-nunito:Geist}.fixtureWorkspace{min-height:100vh;padding:38px 30px 60px;background:var(--background);font-family:var(--font-sans)}@media(max-width:700px){.fixtureWorkspace{padding:20px 20px 40px}}</style></head><body><div id="app"></div><script src="https://www.desmos.com/api/v1.11/calculator.js?apiKey=${encodeURIComponent(apiKey)}"></script><script src="review.js"></script></body></html>`);

const chrome = spawn(process.env.CHROME_PATH??"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",["--headless=new","--remote-debugging-port=0","--allow-file-access-from-files",`--user-data-dir=${mkdtempSync(path.join(os.tmpdir(),"solveplot-review-"))}`,"--no-first-run","--no-default-browser-check",...(process.getuid?.()===0?["--no-sandbox"]:[]),"about:blank"],{stdio:["ignore","ignore","pipe"]});
const debuggerUrl=await new Promise<string>((resolve,reject)=>{let logs="";chrome.stderr!.on("data",chunk=>{logs+=chunk;const match=logs.match(/DevTools listening on (ws:\/\/\S+)/);if(match)resolve(match[1]);});setTimeout(()=>reject(new Error(logs.slice(0,400))),15000).unref();});
const targets=await(await fetch(`http://127.0.0.1:${new URL(debuggerUrl).port}/json/list`)).json() as {type:string;webSocketDebuggerUrl:string}[];
const socket=new WebSocket(targets.find(target=>target.type==="page")!.webSocketDebuggerUrl);
await new Promise(resolve=>socket.addEventListener("open",resolve));
type Reply={result?:{result?:{value?:unknown};exceptionDetails?:unknown;data?:string}};
let id=0;const pending=new Map<number,(reply:Reply)=>void>();const errors:string[]=[];const apiRequests:string[]=[];
socket.addEventListener("message",event=>{const message=JSON.parse(String(event.data));if(message.method==="Runtime.exceptionThrown")errors.push(JSON.stringify(message.params));if(message.method==="Network.requestWillBeSent"&&/\/api\//.test(message.params.request.url)&&!message.params.request.url.includes("desmos.com"))apiRequests.push(message.params.request.url);pending.get(message.id)?.(message);pending.delete(message.id);});
function send(method:string,params:object={}):Promise<Reply>{return new Promise(resolve=>{const next=++id;pending.set(next,resolve);socket.send(JSON.stringify({id:next,method,params}));});}
async function evaluate<T>(expression:string):Promise<T>{const reply=await send("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true});if(reply.result?.exceptionDetails)throw new Error(JSON.stringify(reply.result.exceptionDetails));return reply.result?.result?.value as T;}
const pause=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(expression:string){for(let i=0;i<150;i++){if(await evaluate<boolean>(expression))return;await pause(100);}throw new Error(`Timed out: ${expression}`);}
async function shot(name:string,width=1240,height=1100){await send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:width<500});await pause(420);const image=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});writeFileSync(path.join(out,`${name}.png`),Buffer.from(image.result!.data!,"base64"));}
async function clickText(text:string){await evaluate(`(()=>{const element=[...document.querySelectorAll('button,a')].find(e=>e.textContent.trim()===${JSON.stringify(text)});if(!element)throw new Error('Button missing: '+${JSON.stringify(text)});element.click();})()`);await pause(330);}
async function answerAndContinue(){
 const phase=await evaluate<{complete:boolean;step:number;slug:string;state:string}>("(()=>{const session=document.querySelector('[data-session]');const count=document.querySelector('[aria-label$=\" progress\"]');return{complete:Boolean(document.querySelector('[data-testid=lesson-complete]')),step:Number(count?.getAttribute('aria-valuenow')),slug:session.dataset.session,state:session.dataset.state};})()");
 if(phase.complete)return;
 const current=await evaluate<{kind:string;answer?:number;correctId?:string}|null>(`reviewFixtures[${JSON.stringify(phase.slug)}].slides[${phase.step}].check??null`);
 if(current&&phase.state!=="correct"){
  if(current.kind==="choice")await evaluate(`document.querySelector('input[value=${JSON.stringify(current.correctId)}]').click()`);
  else await evaluate(`(()=>{const input=document.querySelector('input[placeholder="Type your answer"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,${JSON.stringify(String(current.answer))});input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await pause(60);await clickText("Check answer");
 }
 await clickText("Continue");
}
const audit=()=>evaluate<Record<string,unknown>>(`(()=>{const input=document.querySelector('input[placeholder="Type your answer"]');const shell=document.querySelector('[data-learn-palette]');const title=document.querySelector('[data-testid=desmos-calculator] h2');const toggle=document.querySelector('[data-motion=expressions]');const header=title?.parentElement;const titleRect=title?.getBoundingClientRect();const toggleRect=toggle?.getBoundingClientRect();const headerRect=header?.getBoundingClientRect();return {width:innerWidth,documentWidth:document.documentElement.scrollWidth,overflow:document.documentElement.scrollWidth>innerWidth,heading:document.querySelector('h1')?.textContent,theme:document.documentElement.dataset.theme,palette:shell?.dataset.learnPalette,accent:shell?getComputedStyle(shell).getPropertyValue('--learn-accent').trim():null,calculatorHeader:headerRect&&toggleRect&&titleRect?{height:headerRect.height,sameRow:Math.abs((titleRect.top+titleRect.height/2)-(toggleRect.top+toggleRect.height/2))<2,toggleBottomClearance:headerRect.bottom-toggleRect.bottom,toggleColor:getComputedStyle(toggle).color}:null,input:input?{font:getComputedStyle(input).fontFamily,size:getComputedStyle(input).fontSize,height:input.getBoundingClientRect().height,width:input.getBoundingClientRect().width}:null,calculator:document.querySelector('[data-testid="desmos-status"]')?.textContent,dialogs:document.querySelectorAll('[role="dialog"]').length};})()`);
const results:Record<string,unknown>={boundary:"file://; real client modules and Desmos; navigation/auth shims; guest local persistence",fontSource:path.relative(root,fontPath)};
try{
 await send("Page.enable");await send("Runtime.enable");await send("Network.enable");
 await send("Emulation.setDeviceMetricsOverride",{width:1240,height:1100,deviceScaleFactor:1,mobile:false});
 await send("Page.navigate",{url:pathToFileURL(path.join(out,"review.html")).href});
 await until("Boolean(window.reviewRender)&&Boolean(document.querySelector('[data-learn-palette]'))");
 await evaluate("reviewClear();reviewTheme('light','candy')");await pause(300);
 await shot("catalog-light-candy");results.catalogLight=await audit();
 await shot("catalog-mobile-light-candy",390,844);results.catalogMobile=await audit();
 await evaluate("document.querySelector('a[data-next]')?.scrollIntoView({block:'start'})");await shot("catalog-cards-mobile-light-candy",390,844);
 await evaluate("window.scrollTo(0,0)");
 await evaluate("reviewTheme('dark','cobalt')");await shot("catalog-dark-cobalt");results.catalogCobalt=await audit();
 await evaluate("reviewTheme('dark','candy');reviewRender('lesson','introduction-to-desmos')");await until("document.querySelector('[data-session]')?.dataset.session==='introduction-to-desmos'");
 await shot("lesson-explore-dark-candy");
 await clickText("Continue");await until("Boolean(document.querySelector('input[type=radio]'))");await pause(1200);
 await evaluate("document.querySelector('input[value=\"multiply-then-add\"]').click()");await clickText("Check answer");
 await until("document.querySelector('[data-testid=learning-session]')?.dataset.state==='correct'");
 await shot("lesson-correct-dark-candy");results.correctFeedback=await audit();
 for(let index=0;index<8&&!await evaluate("Boolean(document.querySelector('input[placeholder=\"Type your answer\"]'))");index++)await answerAndContinue();
 await until("Boolean(document.querySelector('input[placeholder=\"Type your answer\"]'))");
 await shot("lesson-number-dark-candy");results.numericDark=await audit();
 await shot("lesson-number-mobile-dark-candy",390,844);results.numericMobile=await audit();
 await shot("lesson-number-small-phone-dark-candy",320,780);results.numericSmallPhone=await audit();await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await evaluate("document.querySelector('input[placeholder=\"Type your answer\"]').scrollIntoView({block:'center'})");await shot("lesson-input-mobile-dark-candy",390,844);
 await evaluate("window.scrollTo(0,0)");
 await evaluate("reviewTheme('light','lavender')");await shot("lesson-number-light-lavender");results.numericLavender=await audit();
 await evaluate("(()=>{const input=document.querySelector('input[placeholder=\"Type your answer\"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'23/1');input.dispatchEvent(new Event('input',{bubbles:true}));})()");await pause(40);
 await evaluate("document.querySelector('[aria-label=\"Save progress and exit lesson\"]').click()");
 await until("document.querySelector('h1')?.textContent==='Learn'");
 results.exit=await evaluate("({dialogs:document.querySelectorAll('[role=dialog]').length,draft:reviewProgress().drafts['introduction-to-desmos'],resumeText:document.body.textContent.includes('Resume lesson')})");
 assert.equal((results.exit as {dialogs:number}).dialogs,0);
 assert.equal((results.exit as {resumeText:boolean}).resumeText,true);
 await evaluate("reviewRender('lesson','introduction-to-desmos')");await until("Boolean(document.querySelector('input[placeholder=\"Type your answer\"]'))");
 results.restored=await audit();
 assert.equal(await evaluate("document.querySelector('input[placeholder=\"Type your answer\"]').value"),"23/1");
 // Fill each remaining authored check through the same browser controls.
 for(let index=0;index<20&&!await evaluate("Boolean(document.querySelector('[data-testid=lesson-complete]'))");index++)await answerAndContinue();
 await until("Boolean(document.querySelector('[data-testid=lesson-complete]'))");await pause(400);
 await shot("lesson-complete-light-lavender");results.completion=await evaluate("({audit:"+"null"+",text:document.querySelector('[data-testid=lesson-complete]').textContent,record:reviewProgress().lessons['introduction-to-desmos'],draft:reviewProgress().drafts['introduction-to-desmos']})");
 await evaluate("window.scrollTo(0,0)");await shot("lesson-complete-mobile-light-lavender",390,844);await send("Emulation.setDeviceMetricsOverride",{width:1240,height:1100,deviceScaleFactor:1,mobile:false});
 await clickText("Back to lessons");await until("document.querySelector('h1')?.textContent==='Learn'");await shot("catalog-completed-light-lavender");
 results.catalogCompleted=await evaluate("({text:document.body.textContent,completedCard:Boolean(document.querySelector('a[data-completed=true]')),overflow:document.documentElement.scrollWidth>innerWidth})");
 assert.equal((results.catalogCompleted as {completedCard:boolean}).completedCard,true);
 await evaluate("reviewRender('history')");await shot("history-light-lavender");results.history=await audit();
 await evaluate("reviewRender('tricks')");await shot("saved-tricks-light-lavender");
 await evaluate("reviewRender('empty')");await shot("saved-empty-mobile-light-lavender",390,844);results.savedEmpty=await audit();
 results.errors=errors;results.apiRequests=apiRequests;
 assert.equal(errors.length,0,JSON.stringify(errors));assert.equal(apiRequests.length,0,JSON.stringify(apiRequests));
 for(const [name,result]of Object.entries(results)){if(result&&typeof result==="object"&&"overflow"in result){assert.equal(result.overflow,false,name);if("calculatorHeader"in result&&result.calculatorHeader){const header=result.calculatorHeader as {sameRow:boolean;toggleBottomClearance:number};assert.equal(header.sameRow,true,name+" calculator header");assert.ok(header.toggleBottomClearance>=8,name+" calculator spacing");}}}
 writeFileSync(path.join(out,"results.json"),JSON.stringify(results,null,2)+"\n");
 console.log(JSON.stringify({screenshots:out,checks:Object.keys(results),errors:errors.length,apiRequests:apiRequests.length},null,2));
}catch(error){results.errors=errors;results.apiRequests=apiRequests;results.failure=String(error);writeFileSync(path.join(out,"results.json"),JSON.stringify(results,null,2)+"\n");throw error;}finally{socket.close();chrome.kill();}
