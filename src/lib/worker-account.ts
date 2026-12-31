import {createServerClient, parseCookieHeader} from "@supabase/ssr";
import {createClient} from "@supabase/supabase-js";
import {readChats} from "./chat-read";
import {readStudy} from "./study-read";
import {activeGrant} from "./billing/grants";
import {usageSummary} from "./billing/usage-summary";
import {createLearningProgressHandlers} from "./learning-progress-handler";
import {createSupabaseLearningProgressStore} from "./learning-progress-store";

import {createBankProgressHandlers} from "./question-bank-progress-handler";
import {createSupabaseBankProgressStore} from "./question-bank-progress-store";

// Cookie rotation still goes through Next before any request body is consumed.
export async function accountRead(request: Request,
  env: {SUPABASE_SECRET_KEY?: string; SOLVEPLOT_LIVE_SALES?: string},
  service: {url?: string; key?: string}) {
  const {url,key} = service;
  if (!url || !key || !env.SUPABASE_SECRET_KEY || env.SOLVEPLOT_LIVE_SALES !== "enabled") return null;
  const headers = {"Cache-Control":"private, no-store",Vary:"Cookie"};
  const route = new URL(request.url).pathname;
  const bank = route === "/api/question-bank/progress";
  const billing = route === "/api/billing/entitlements";
  const cookies = parseCookieHeader(request.headers.get("cookie") ?? "");
  if (!cookies.some(c=>c.name.startsWith("sb-")))
    return billing ? new Response(null,{status:401,headers}) : null;
  try {
    let rotate = false;
    const client = createServerClient(url,key,{
      cookies:{getAll:()=>cookies,setAll:()=>{rotate=true;}},
      global:{fetch: (input,init)=>{
        const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
        if (method !== "GET") {
          if (bank && request.method === "POST" && (method === "POST" || method === "PATCH")) {
            const target = new URL(input instanceof Request ? input.url : String(input));
            if (target.origin === new URL(url).origin && target.pathname === "/rest/v1/question_bank_progress")
              return fetch(input,init);
          }
          rotate=true;
          return Promise.resolve(Response.json({error:"refresh_required"},{status:400}));
        }
        return fetch(input,init);
      }},
    });
    const {data:{user},error} = await client.auth.getUser();
    if (rotate || error || !user) return null;
    if (bank) {
      const handlers = createBankProgressHandlers({
        getCurrentUser:async()=>user,
        getStore:async()=>createSupabaseBankProgressStore(client),
      });
      return request.method === "POST" ? handlers.POST(request) : handlers.GET(request);
    }
    if (route === "/api/analytics/identity") return Response.json({userId:user.id},{headers});
    if (route === "/api/learn/progress") {
      const response = await createLearningProgressHandlers({
        getCurrentUser:async()=>user,
        getStore:async()=>createSupabaseLearningProgressStore(client),
      }).GET(request);
      return rotate ? null : response;
    }
    const db = createClient(url,env.SUPABASE_SECRET_KEY,{
      auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
    });
    if (route === "/api/study" && request.method === "GET") return readStudy(request,user,db);
    if (route === "/api/tutor/chats") {
      const origin = request.headers.get("origin");
      if ((origin && origin !== new URL(request.url).origin) || request.headers.get("sec-fetch-site") === "cross-site")
        return Response.json(null,{status:403,headers});
      if (request.headers.get("x-chat-scope") !== "user:" + user.id)
        return Response.json(null,{status:401,headers});
      return readChats(request,user,db);
    }
    if (!billing) return null;
    const row = await db.from("live_orders").select("id,offer,state,until")
      .eq("student",user.id).neq("state","closed").maybeSingle();
    if(row.error) throw row.error;
    const order = row.data;
    const purchase = order ? {...JSON.parse(order.offer),orderId:order.id,state:order.state,until:order.until} : null;
    const grant = user.email_confirmed_at ? activeGrant(user.app_metadata.solveplot_grant) : null;
    return Response.json(await usageSummary(user,purchase,grant,db),{headers});
  } catch {
    return null;
  }
}
