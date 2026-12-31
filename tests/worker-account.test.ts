import { test } from "node:test";
import assert from "node:assert/strict";
import {accountRead} from "../src/lib/worker-account";

const service = {url:"https://fixture.supabase.co",key:"sb_publishable_fixture"};
const env = {SUPABASE_SECRET_KEY:"sb_secret_fixture",SOLVEPLOT_LIVE_SALES:"enabled"};
const session = {access_token:"test",refresh_token:"fixture",expires_at:Math.floor(Date.now()/1000)+3600,user:{id:"untrusted"}};
function request(route="billing/entitlements",expires_at=session.expires_at) {
  const value = Buffer.from(JSON.stringify({...session,expires_at})).toString("base64url");
  return new Request("https://solveplot.com/api/"+route,{headers:{cookie:"sb-fixture-auth-token=base64-"+value}});
}
test("guest or expired cookie never grants paid access",async()=>{
  assert.equal((await accountRead(new Request("https://solveplot.com/api/billing/entitlements"),env,service))?.status,401);
  assert.equal(await accountRead(request(undefined,1),env,service),null);
});
test("worker account reads only use the verified identity and current database usage",async t=>{
  let plan="free";
  let gift=false;
  const calls:string[]=[];
  t.mock.method(globalThis,"fetch",async (input:string,init:RequestInit)=>{
    const url=new URL(input);
    calls.push(url.pathname);
    if(url.pathname==="/auth/v1/user")return Response.json({id:"trusted",email_confirmed_at:"2026",app_metadata:gift?{solveplot_grant:{plan:"monthly",date:null}}:{}});
    if(url.pathname.endsWith("/account_usage")){
      assert.equal(JSON.parse(String(init.body)).p_student,"trusted");
      return Response.json({slots:{},used:{solves:7}});
    }
    if(url.pathname.endsWith("/tutor_threads")){
      assert.equal(url.searchParams.get("student"),"eq.trusted");
      return Response.json([{title:"My question"}]);
    }
    if(url.pathname.endsWith("/learning_progress")){
      assert.equal(url.searchParams.get("user_id"),"eq.trusted");
      return Response.json([]);
    }
    if(url.pathname.endsWith("/study_documents")){
      assert.equal(url.searchParams.get("user_id"),"eq.trusted");
      return Response.json([{name:"lesson",body:"{}",revision:"fixture"}]);
    }
    assert.equal(url.searchParams.get("student"),"eq.trusted");
    return Response.json(plan==="free"?[]:[{id:"order",offer:JSON.stringify({plan}),state:"paid",until:Date.now()/1000+3000}]);
  });
  for(plan of ["free","plus","monthly","sat"]){
    const response=await accountRead(request(),env,service);
    assert.equal(response?.status,200,JSON.stringify(calls));
    const body=await response.json();
    assert.equal(body.plan,plan);
    assert.equal(body.used.solves,7);
  }
  const chat = request("tutor/chats");
  chat.headers.set("x-chat-scope","user:untrusted");
  assert.equal((await accountRead(chat,env,service))?.status,401);
  chat.headers.set("x-chat-scope","user:trusted");
  assert.deepEqual(await (await accountRead(chat,env,service))?.json(),[{title:"My question"}]);
  chat.headers.set("sec-fetch-site","cross-site");
  assert.equal((await accountRead(chat,env,service))?.status,403);
  assert.equal((await (await accountRead(request("analytics/identity"),env,service))?.json()).userId,"trusted");
  plan="free";gift=true;
  assert.equal((await (await accountRead(request(),env,service))?.json()).plan,"monthly");
  assert.equal((await (await accountRead(request("learn/progress"),env,service))?.json()).userId,"trusted");
  const study = request("study");
  assert.equal((await accountRead(study,env,service))?.status,401);
  study.headers.set("x-solveplot-account","untrusted");
  assert.equal((await accountRead(study,env,service))?.status,401);
  study.headers.set("x-solveplot-account","trusted");
  study.headers.set("origin","https://other.example");
  assert.equal((await accountRead(study,env,service))?.status,403);
  study.headers.delete("origin");
  study.headers.set("sec-fetch-site","cross-site");
  assert.equal((await accountRead(study,env,service))?.status,403);
  assert.equal(calls.filter(path=>path.endsWith("/study_documents")).length,0);
  study.headers.delete("sec-fetch-site");
  const documents = await accountRead(study,env,service);
  assert.equal(documents?.headers.get("cache-control"),"private, no-store");
  assert.deepEqual(await documents?.json(),[{name:"lesson",body:"{}",revision:"fixture"}]);
});

test("bank sync uses the verified student session and rejects cross-account writes", async t=>{
  const methods:string[]=[];
  t.mock.method(globalThis,"fetch",async (input:string,init:RequestInit)=>{
    const url=new URL(input);
    if(url.pathname==="/auth/v1/user")return Response.json({id:"trusted"});
    assert.equal(url.pathname,"/rest/v1/question_bank_progress");
    assert.equal(new Headers(init.headers).get("authorization"),"Bearer test");
    methods.push(init.method!);
    if(init.method==="POST"){
      assert.equal(JSON.parse(String(init.body)).user_id,"trusted");
      return Response.json([{revision:1}]);
    }
    assert.equal(url.searchParams.get("user_id"),"eq.trusted");
    return Response.json([]);
  });
  const req=request("question-bank/progress");
  const response=await accountRead(req,env,service);
  const {progress}=await response!.json();
  const post=(id:string,origin="https://solveplot.com")=>{
    const headers=new Headers(req.headers);
    headers.set("origin",origin);
    headers.set("content-type","application/json");
    headers.set("x-solveplot-account",id);
    return accountRead(new Request(req.url,{headers,method:"POST",body:JSON.stringify({progress})}),env,service);
  };
  assert.equal((await post("untrusted"))?.status,409);
  assert.equal((await post("trusted","https://example.org"))?.status,403);
  assert.equal((await post("trusted"))?.status,200);
  assert.deepEqual(methods,["GET","GET","POST"]);
});
