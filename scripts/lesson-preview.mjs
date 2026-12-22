// Isolated lesson preview. The main app and its dev server remain independent.
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const root=fileURLToPath(new URL('../',import.meta.url));
const mode=process.argv[2]==='build'?'build':'dev';
require('@next/env').loadEnvConfig(root,mode==='dev');
const child=spawn(process.execPath,[require.resolve('next/dist/bin/next'),mode,'prototypes/learn','--webpack',...(mode==='dev'?['--port','3001']:[])],{cwd:root,env:process.env,stdio:'inherit'});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
child.on('error',error=>{process.stderr.write(`${error.message}\n`);process.exit(1);});
child.on('exit',code=>process.exit(code??1));
