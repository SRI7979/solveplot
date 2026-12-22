/** Free real-Desmos regression for new-solve expression-panel behavior.
 * No solver/model requests, account sessions, or remote progress writes. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { build } from "esbuild";

const root = process.cwd();
const env = readFileSync(path.join(root, ".env.local"), "utf8");
const apiKey = process.env.NEXT_PUBLIC_DESMOS_API_KEY?.trim() || /^NEXT_PUBLIC_DESMOS_API_KEY=(.+)$/m.exec(env)?.[1]?.trim();
if (!apiKey) throw new Error("NEXT_PUBLIC_DESMOS_API_KEY is required");

const harness = `
import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import DesmosCalculator from '@/components/desmos-calculator';
import {CalculatorVerificationProvider} from '@/components/calculator-verification';
const original=window.Desmos.GraphingCalculator;
window.Desmos.GraphingCalculator=(host,settings)=>{
 const calculator=original(host,settings);
 if(host.getAttribute('aria-label')==='Interactive Desmos graphing calculator')window.visibleCalculator=calculator;
 return calculator;
};
const cases={empty:[],a:[{latex:'f(x)=2x+1',purpose:'Define the function'},{latex:'f(3)',purpose:'Read the output'}],b:[{latex:'y=x^2-4',purpose:'Graph the quadratic'}],invalid:[{latex:'x=(',purpose:'Invalid input'}]};
function Harness(){
 const [view,setView]=useState({name:'empty',revision:0,stateKey:'initial',show:true,open:false,counter:0,rows:cases.empty});
 window.loadPanelCase=(name,stateKey,revision)=>setView(v=>({...v,name,stateKey,revision,show:true,rows:cases[name]}));
 window.rerenderPanel=()=>setView(v=>({...v,counter:v.counter+1,rows:v.rows.map(row=>({...row}))}));
 window.showPanel=(show,open=false)=>setView(v=>({...v,show,open}));
 return <><output id="render-counter">{view.counter}</output>{view.show&&<CalculatorVerificationProvider><div style={{width:900,height:500}}><DesmosCalculator expressions={view.rows} bounds={null} revision={view.revision} stateKey={view.stateKey} initialExpressionsOpen={view.open} openExpressionsOnLoad showStepTrace={false}/></div></CalculatorVerificationProvider>}</>;
}
createRoot(document.getElementById('app')).render(<Harness/>);
`;
const bundle = await build({
  stdin: { contents: harness, loader: "tsx", resolveDir: root }, bundle: true,
  format: "iife", platform: "browser", jsx: "automatic", write: false, outdir: "out",
  logLevel: "silent", loader: { ".css": "local-css" },
  define: { "process.env.NEXT_PUBLIC_DESMOS_API_KEY": JSON.stringify(apiKey), "process.env.NODE_ENV": '"production"' },
});
const script = bundle.outputFiles.find(file => file.path.endsWith(".js"))!.text;
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"))?.text ?? "";
const page = `<!doctype html><html><head><style>${css}</style></head><body><div id="app"></div><script src="https://www.desmos.com/api/v1.11/calculator.js?apiKey=${encodeURIComponent(apiKey)}"></script></body></html>`;
const server = http.createServer((_request, response) => { response.setHeader("content-type", "text/html"); response.end(page); });
await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
const chrome = spawn(process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=0", "--window-size=1100,900", `--user-data-dir=${mkdtempSync(path.join(os.tmpdir(), "solveplot-expression-panel-"))}`, "--no-first-run", "--no-default-browser-check", ...(process.getuid?.() === 0 ? ["--no-sandbox"] : []), "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
let socket: WebSocket | undefined;
try {
  const debuggerUrl = await new Promise<string>((resolve, reject) => {
    let logs = "";
    chrome.stderr!.on("data", chunk => { logs += chunk; const match = logs.match(/DevTools listening on (ws:\/\/\S+)/); if (match) resolve(match[1]); });
    setTimeout(() => reject(new Error("Chrome did not start")), 15000).unref();
  });
  const targets = await (await fetch(`http://127.0.0.1:${new URL(debuggerUrl).port}/json/list`)).json() as { type: string; webSocketDebuggerUrl: string }[];
  socket = new WebSocket(targets.find(target => target.type === "page")!.webSocketDebuggerUrl);
  await new Promise(resolve => socket!.addEventListener("open", resolve));
  let id = 0;
  const pending = new Map<number, (reply: unknown) => void>();
  const errors: unknown[] = [], inferenceRequests: string[] = [];
  socket.addEventListener("message", event => {
    const message = JSON.parse(String(event.data));
    if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.text);
    if (message.method === "Network.requestWillBeSent" && /\/api\/(solve|tutor)/.test(message.params.request.url)) inferenceRequests.push(message.params.request.url);
    pending.get(message.id)?.(message); pending.delete(message.id);
  });
  type Reply = { result?: { result?: { value?: unknown }; exceptionDetails?: unknown } };
  const send = (method: string, params: object = {}) => new Promise<Reply>(resolve => {
    const next = ++id; pending.set(next, resolve as (reply: unknown) => void); socket!.send(JSON.stringify({ id: next, method, params }));
  });
  const evaluate = async <T,>(expression: string): Promise<T> => {
    const response = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (response.result?.exceptionDetails) throw new Error(JSON.stringify(response.result.exceptionDetails));
    return response.result?.result?.value as T;
  };
  const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  const until = async (condition: string) => { for (let count = 0; count < 200; count++) { if (await evaluate<boolean>(condition)) return; await pause(100); } throw new Error(`Timed out: ${condition}`); };
  const inspect = () => evaluate<{ pressed: string | null; panelVisibleWidth: number; rows: number; status: string }>(`(()=>{
   const host=document.querySelector('[aria-label="Interactive Desmos graphing calculator"]'),panel=host?.querySelector('.dcg-exppanel'),h=host?.getBoundingClientRect(),p=panel?.getBoundingClientRect();
   return{pressed:document.querySelector('[data-motion=expressions]')?.getAttribute('aria-pressed'),panelVisibleWidth:h&&p?Math.max(0,Math.min(h.right,p.right)-Math.max(h.left,p.left)):0,rows:window.visibleCalculator?.getExpressions().filter(row=>row.id?.startsWith('solveplot_')).length??0,status:document.querySelector('[data-testid=desmos-status]')?.textContent??''};
  })()`);
  const clickToggle = () => evaluate(`document.querySelector('[data-motion=expressions]').click()`);
  await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
  await send("Page.navigate", { url: `http://127.0.0.1:${(server.address() as { port: number }).port}/` });
  await until("Boolean(window.Desmos)"); await evaluate(script + "\ntrue");
  await until("Boolean(window.loadPanelCase)&&Boolean(window.visibleCalculator)");
  const results: Record<string, unknown> = {};
  await evaluate(`loadPanelCase('a','solve-a',1)`); await until(`document.querySelector('[data-testid=desmos-status]')?.textContent==='2 lines added'`); await pause(350);
  results.fresh = await inspect(); assert.equal((results.fresh as { pressed: string }).pressed, "true"); assert.ok((results.fresh as { panelVisibleWidth: number }).panelVisibleWidth > 100); assert.equal((results.fresh as { rows: number }).rows, 2);
  await clickToggle(); await pause(350); results.hidden = await inspect(); assert.equal((results.hidden as { pressed: string }).pressed, "false"); assert.ok((results.hidden as { panelVisibleWidth: number }).panelVisibleWidth <= 1);
  await evaluate("rerenderPanel()"); await until(`document.querySelector('#render-counter').textContent==='1'`); await pause(350); results.rerender = await inspect(); assert.equal((results.rerender as { pressed: string }).pressed, "false");
  await evaluate(`window.visibleCalculator.setExpression({id:'solveplot_1',latex:'f(x)=2x+2'})`); await pause(350); results.edited = await inspect(); assert.equal((results.edited as { pressed: string }).pressed, "false");
  await evaluate(`document.querySelector('[data-motion=restore]').click()`); await pause(350); results.replay = await inspect(); assert.equal((results.replay as { pressed: string }).pressed, "false");
  await evaluate(`loadPanelCase('b','solve-b',2)`); await until(`document.querySelector('[data-testid=desmos-status]')?.textContent==='1 line added'`); await pause(350); results.nextSolve = await inspect(); assert.equal((results.nextSolve as { pressed: string }).pressed, "true");
  await clickToggle(); await pause(100); await evaluate(`loadPanelCase('b','solve-b-other-method',3)`); await pause(350); results.nextMethod = await inspect(); assert.equal((results.nextMethod as { pressed: string }).pressed, "true");
  await clickToggle(); await pause(100); await evaluate("showPanel(false)"); await pause(100); await evaluate("showPanel(true,false)"); await until(`document.querySelector('[data-testid=desmos-status]')?.textContent==='1 line added'`); await pause(350); results.restoredClosedDraft = await inspect(); assert.equal((results.restoredClosedDraft as { pressed: string }).pressed, "true");
  await clickToggle(); await pause(100); await evaluate(`loadPanelCase('invalid','invalid',4)`); await until("Boolean(document.querySelector('[data-testid=rows-withheld]'))"); results.invalid = await inspect(); assert.equal((results.invalid as { pressed: string }).pressed, "false");
  await evaluate(`loadPanelCase('empty','empty',5)`); await pause(150); results.empty = await inspect(); assert.equal((results.empty as { pressed: string }).pressed, "false");
  await evaluate("showPanel(false)"); await pause(70); await evaluate("showPanel(true,true)"); await until("Boolean(window.visibleCalculator)&&Boolean(document.querySelector('[data-motion=expressions]'))"); await pause(150); results.initialOpen = await inspect(); assert.equal((results.initialOpen as { pressed: string }).pressed, "true");
  for (const name of ["nextSolve", "nextMethod", "restoredClosedDraft", "initialOpen"]) assert.ok((results[name] as { panelVisibleWidth: number }).panelVisibleWidth > 100, `${name}: expressions visible in real Desmos`);
  for (const name of ["rerender", "edited", "replay", "invalid", "empty"]) assert.ok((results[name] as { panelVisibleWidth: number }).panelVisibleWidth <= 1, `${name}: manual hide preserved (at most the 1px panel border)`);
  assert.equal((results.invalid as { rows: number }).rows, 0);
  assert.equal(errors.length, 0); assert.equal(inferenceRequests.length, 0);
  console.log(JSON.stringify({ ...results, errors, inferenceRequests }, null, 2));
} finally { socket?.close(); chrome.kill(); server.close(); }
