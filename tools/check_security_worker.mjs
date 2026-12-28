// Runs actual Worker handlers in Node with a fake upstream and in-memory rate
// bindings. Database races and real SQL are covered separately.
import assert from "node:assert/strict";
import { handle, legacyDigest, validSave } from "../worker/account-worker.mjs";
import fs from "node:fs";
import vm from "node:vm";
import { webcrypto } from "node:crypto";
const ORIGIN="https://aansensei.dev",API="https://trycatch-api.aansensei.dev/v1/account";
const ID="11111111-1111-4111-8111-111111111111",OTHER="22222222-2222-4222-8222-222222222222";
const SEAL="1".repeat(64),HMAC="2".repeat(64);
const rate=(cap=1000)=>{const seen=new Map();return {limit:async({key})=>{const n=(seen.get(key)||0)+1;seen.set(key,n);return {success:n<=cap};}};};
const env={ALLOWED_ORIGINS:ORIGIN,SUPABASE_URL:"https://fake.supabase.co",SUPABASE_PUBLISHABLE_KEY:"sb_publishable_test",
  SESSION_KEY:SEAL,LEGACY_HMAC_KEY:HMAC,REQUIRE_CAPTCHA:"false",AUTH_RATE:rate(),API_RATE:rate(),TRANSFER_RATE:rate()};
const calls=[];
let latest={state:{g:123,own:{}},name:"Test"};
let expired=false;
const user={id:ID,email:"test_angler@players.aansensei.dev",is_anonymous:false};
const authResult=()=>({user,access_token:"ACCESS_SECRET",refresh_token:"REFRESH_SECRET",expires_at:Math.floor(Date.now()/1000)+(expired?1:900)});
globalThis.fetch=async(url,opts)=>{
  const p=new URL(url);const data=opts.body?JSON.parse(opts.body):null;
  calls.push({path:p.pathname,query:p.search,data,authorization:opts.headers.get("Authorization")});
  if(p.pathname==="/auth/v1/signup"||p.pathname==="/auth/v1/token"){
    if(data?.password==="wrong")return Response.json({message:"Invalid login credentials; sensitive provider detail"},{status:400});
    if(data?.refresh_token){expired=false;return Response.json(authResult());}
    return Response.json(authResult());
  }
  if(p.pathname==="/auth/v1/user")return Response.json(user);
  if(p.pathname==="/auth/v1/logout")return new Response(null,{status:204});
  if(p.pathname.endsWith("tc_get_save"))return Response.json({payload:latest,version:1});
  if(p.pathname.endsWith("tc_put_save")){latest=data.p_payload;return Response.json(2);}
  if(p.pathname.endsWith("tc_issue_transfer"))return Response.json("TC2-"+"a".repeat(64));
  if(p.pathname.endsWith("tc_preview_transfer"))return Response.json(latest);
  if(p.pathname.endsWith("tc_claim_transfer"))return Response.json({payload:latest,version:null,retry:false});
  if(p.pathname.endsWith("tc_claim_legacy")||p.pathname.endsWith("tc_claim_legacy_bound"))return Response.json({version:null,retry:false});
  return Response.json({message:"Private SQL information"},{status:500});
};
function request(data,{origin=ORIGIN,cookie="",custom="1",method="POST",ip="192.0.2.1",body,contentType="application/json"}={}){
  const h={"origin":origin,"content-type":contentType,"CF-Connecting-IP":ip};
  if(custom!==null)h["X-TC-Request"]=custom;
  if(cookie)h.cookie=cookie;
  return new Request(API,{method,headers:h,body:method==="GET"||method==="OPTIONS"?undefined:body??JSON.stringify(data)});
}
async function test(name,fn){await fn();console.log("PASS:",name);}
async function run(data,opts,e=env){
  const r=await handle(request(data,opts),e);return {r,json:r.status===204?null:await r.json()};
}
function error(x,code,status){assert.equal(x.json.error,code);if(status)assert.equal(x.r.status,status);}
let cookie;
await test("CORS allows only exact origin; CSRF rejects missing header, GET and foreign Origin",async()=>{
  let x=await run({}, {method:"OPTIONS"});assert.equal(x.r.status,204);assert.equal(x.r.headers.get("Access-Control-Allow-Origin"),ORIGIN);
  assert.equal(x.r.headers.get("Access-Control-Allow-Credentials"),"true");
  x=await run({action:"login"},{origin:"https://evil.example"});error(x,"BAD_REQUEST",400);assert.equal(x.r.headers.get("Access-Control-Allow-Origin"),null);
  error(await run({action:"login"},{custom:null}),"BAD_REQUEST",400);
  error(await run({}, {method:"GET"}),"BAD_REQUEST",400);
  error(await run({action:"login"},{contentType:"text/plain"}),"BAD_REQUEST",400);
});
await test("Signup rejects weak/oversize passwords and SQL injection-like usernames before Auth",async()=>{
  const before=calls.length;
  error(await run({action:"signup",username:"test_angler",password:"short"}),"BAD_PASSWORD",400);
  error(await run({action:"signup",username:"test_angler",password:"🦀".repeat(30)}),"BAD_PASSWORD",400);
  error(await run({action:"login",username:"x' OR 1=1 --",password:"long passphrase"}),"AUTH_FAILED",401);
  assert.equal(calls.length,before);
});
await test("Auth errors generic and successful login returns only user, encrypted HttpOnly cookie",async()=>{
  error(await run({action:"login",username:"test_angler",password:"wrong"}),"AUTH_FAILED",401);
  const x=await run({action:"login",username:"test_angler",password:"long passphrase"});
  assert.deepEqual(x.json,{data:{user:{id:ID,email:user.email}}});
  const sc=x.r.headers.get("set-cookie");assert.match(sc,/^__Host-tc_session=[A-Za-z0-9_-]+;/);
  for(const attr of ["HttpOnly","Secure","SameSite=Strict","Path=/","Max-Age="])assert.ok(sc.includes(attr));
  assert.ok(!sc.includes("ACCESS_SECRET")&&!sc.includes("REFRESH_SECRET"));
  assert.equal(x.r.headers.get("cache-control"),"no-store");cookie=sc.split(";")[0];
});
await test("No session/forged cookie or changed owner cannot access another player's state",async()=>{
  error(await run({action:"getSave",owner:ID}),"LOGIN_REQUIRED",401);
  const i=cookie.indexOf("=")+1, forged=cookie.slice(0,i)+(cookie[i]==="A"?"B":"A")+cookie.slice(i+1);
  error(await run({action:"getSave",owner:ID},{cookie:forged}),"LOGIN_REQUIRED",401);
  const before=calls.length;error(await run({action:"putSave",owner:OTHER,payload:latest,version:1},{cookie}),"SESSION_CHANGED",409);
  assert.equal(calls.length,before);
  let x=await run({action:"getSave",owner:ID},{cookie});
  assert.deepEqual(x.json.data,{payload:latest,version:1});assert.equal(calls.at(-1).authorization,"Bearer ACCESS_SECRET");
});
await test("Reject malformed/oversized saves, prototype keys, deep objects and arbitrary actions",async()=>{
  for(const payload of [{state:{own:[]},name:"x"},{state:{own:{},data:"x".repeat(530000)},name:"x"},JSON.parse('{"state":{"own":{"__proto__":{}}},"name":""}')]){
    const before=calls.length;error(await run({action:"putSave",owner:ID,version:1,payload},{cookie}),"BAD_SAVE",400);assert.equal(calls.length,before);
  }
  error(await run({action:"putSave",owner:ID,version:"1; DROP TABLE",payload:latest},{cookie}),"BAD_SAVE",400);
  error(await run({action:"tc_redeem",p_digest:"a".repeat(64)}),"BAD_REQUEST",400);
  error(await run({}, {body:"x".repeat(560001)}),"BAD_REQUEST",400);
  let p={state:{own:{}},name:"x"},node=p.state;for(let i=0;i<16;i++){node.deep={};node=node.deep;}
  assert.throws(()=>validSave(p),/BAD_SAVE/);
});
await test("TC2 issuance requires member; guest claim passes no member JWT or client payload",async()=>{
  error(await run({action:"issue",owner:ID}),"LOGIN_REQUIRED",401);
  const x=await run({action:"issue",owner:ID},{cookie});assert.match(x.json.data,/^TC2-[0-9a-f]{64}$/);
  const code=x.json.data;
  const c=await run({action:"claim",owner:null,code,attempt:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",payload:{state:{own:{},g:999},name:"tampered"}},{cookie});
  assert.equal(c.json.data.payload.state.g,123);
  const log=calls.at(-1);assert.equal(log.path,"/rest/v1/rpc/tc_claim_transfer");assert.equal(log.authorization,null);assert.deepEqual(log.data,{p_code:code,p_attempt:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",p_version:null});
  error(await run({action:"claim",code:"'; DROP TABLE",attempt:"bad"}),"BAD_CODE",400);
});
// Use the real legacy codec with a tiny deterministic compatible pool. Its
// version/packed bits, byte permutation and GCM tag must round-trip in Worker.
const box={crypto:webcrypto,TextEncoder,TextDecoder,atob,btoa,location:{hash:""},
  localStorage:{getItem:()=>null},document:{getElementById:()=>({addEventListener(){}})}};
box.window=box;box.AnGacha={pool:[{id:"sample",r:6}],by:{sample:1},num:String};
// Only the test codec accepts a raw byte array to model malicious legacy envelopes.
const codec=fs.readFileSync(new URL("../js/save.js",import.meta.url),"utf8").replace("var body=pack(state,name);","var body=Array.isArray(state)?new Uint8Array(state):pack(state,name);");
vm.runInContext(codec,vm.createContext(box));
const legacy=await box.AnSave.encode({g:1600,own:{sample:1},pick:"sample",market:{},noise:{}},"Test");
await test("Legacy code uses actual TC1 codec and Worker HMAC; modified bytes cannot be signed",async()=>{
  assert.match(await legacyDigest(legacy),/^[0-9a-f]{64}$/);
  const i=Math.floor(legacy.length/2),bad=legacy.slice(0,i)+(legacy[i]==="A"?"B":"A")+legacy.slice(i+1);
  const before=calls.length;error(await run({action:"legacyClaim",owner:null,code:bad,attempt:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"}),"BAD_CODE",400);assert.equal(calls.length,before);
  let x=await run({action:"legacyClaim",owner:null,code:legacy,attempt:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"});
  assert.equal(x.r.status,200);assert.equal(calls.at(-1).data.p_digest,await legacyDigest(legacy));assert.match(calls.at(-1).data.p_signature,/^[0-9a-f]{64}$/);
  assert.equal(calls.at(-1).data.p_payload_text,null);
  error(await run({action:"legacyClaim",owner:null,code:legacy,attempt:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"},undefined,{...env,LEGACY_HMAC_KEY:""}),"LEGACY_DISABLED",503);
});
await test("Brute-force rate limiting, CAPTCHA gate and fail-closed secret configuration",async()=>{
  const e={...env,AUTH_RATE:rate(2)};
  const data={action:"login",username:"test_angler",password:"wrong"};
  await run(data,{},e);await run(data,{},e);
  const x=await run(data,{},e);error(x,"RATE_LIMIT",429);assert.equal(x.r.headers.get("Retry-After"),"60");
  error(await run({action:"signup",username:"test_angler",password:"long passphrase here"},undefined,{...env,REQUIRE_CAPTCHA:"true"}),"CAPTCHA_REQUIRED",400);
  error(await run({action:"session"},undefined,{...env,SUPABASE_PUBLISHABLE_KEY:"sb_secret_not_allowed"}),"UNAVAILABLE",503);
});
await test("Cookie refresh, logout and expired/tampered session handling",async()=>{
  expired=true;let x=await run({action:"login",username:"test_angler",password:"long passphrase"}, {ip:"192.0.2.2"});
  const near=x.r.headers.get("set-cookie").split(";")[0];
  x=await run({action:"session",owner:ID},{cookie:near});
  assert.equal(x.json.data.user.id,ID);assert.ok(x.r.headers.get("set-cookie"));assert.ok(calls.some(x=>x.query.includes("refresh_token")));
  const renewed=x.r.headers.get("set-cookie").split(";")[0];
  x=await run({action:"logout",owner:ID},{cookie:renewed});assert.equal(x.r.status,200);assert.match(x.r.headers.get("set-cookie"),/Max-Age=0/);
  assert.ok(calls.some(v=>v.path==="/auth/v1/logout"));
});
await test("Non-ASCII passphrases are accepted and sent in one Unicode form",async()=>{
  const phrase="câu cá ngoài biển lớn lắm";
  for(const form of ["NFC","NFD"]){
    const x=await run({action:"signup",username:"test_angler",password:phrase.normalize(form)},{ip:"192.0.2.3"});
    assert.equal(x.r.status,200);assert.equal(calls.at(-1).data.password,phrase.normalize("NFC"));
  }
  const x=await run({action:"signup",username:"test_angler",password:"рыбалка на большом море"},{ip:"192.0.2.3"});
  assert.equal(x.r.status,200);
  error(await run({action:"signup",username:"test_angler",password:"test_angler test_angler"},{ip:"192.0.2.3"}),"BAD_PASSWORD",400);
});
await test("A rotated session cookie survives a failure that follows the refresh",async()=>{
  expired=true;let x=await run({action:"login",username:"test_angler",password:"long passphrase"},{ip:"192.0.2.4"});
  const near=x.r.headers.get("set-cookie").split(";")[0],real=globalThis.fetch;
  globalThis.fetch=async(url,opts)=>new URL(url).pathname==="/auth/v1/user"?Response.json({},{status:500}):real(url,opts);
  try{x=await run({action:"session",owner:ID},{cookie:near,ip:"192.0.2.4"});}finally{globalThis.fetch=real;}
  error(x,"UNAVAILABLE",503);assert.match(x.r.headers.get("set-cookie")||"",/^__Host-tc_session=[A-Za-z0-9_-]+;/);
});

await test("A copied cookie cannot read a save after successful logout",async()=>{
  const original=globalThis.fetch;let revoked=false;
  globalThis.fetch=async(url,opts)=>{
    const path=new URL(url).pathname;
    if(path==="/auth/v1/logout"){revoked=true;return new Response(null,{status:204});}
    if(path==="/auth/v1/user"&&revoked)return Response.json({message:"session revoked"},{status:401});
    return original(url,opts);
  };
  try{
    const x=await run({action:"login",username:"test_angler",password:"long passphrase"});
    const copied=x.r.headers.get("set-cookie").split(";")[0];
    assert.equal((await run({action:"logout",owner:ID},{cookie:copied})).r.status,200);
    error(await run({action:"getSave",owner:ID},{cookie:copied}),"LOGIN_REQUIRED",401);
  }finally{globalThis.fetch=original;}
});
await test("A failed provider logout is not reported as a successful logout",async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async(url,opts)=>new URL(url).pathname==="/auth/v1/logout"?Response.json({},{status:503}):original(url,opts);
  try{error(await run({action:"logout",owner:ID},{cookie}),"UNAVAILABLE",503);}
  finally{globalThis.fetch=original;}
});
await test("A different IP cannot lock out an account by deliberately failing logins",async()=>{
  const e={...env,AUTH_RATE:rate(2)};
  const data={action:"login",username:"test_angler",password:"wrong"};
  await run(data,{ip:"192.0.2.11"},e);await run(data,{ip:"192.0.2.11"},e);
  error(await run(data,{ip:"192.0.2.11"},e),"RATE_LIMIT",429);
  assert.equal((await run({...data,password:"long passphrase"},{ip:"192.0.2.12"},e)).r.status,200);
});
await test("Missing trusted connecting IP does not share an anonymous bucket",async()=>{
  const before=calls.length;
  const req=request({action:"login",username:"test_angler",password:"long passphrase"});
  req.headers.delete("CF-Connecting-IP");
  const r=await handle(req,env);
  assert.equal(r.status,400);assert.equal(calls.length,before);
});
await test("Cookie nonces differ, login replaces a preexisting cookie, duplicates fail, absolute expiry holds",async()=>{
  const a={action:"login",username:"test_angler",password:"long passphrase"};
  const x=await run(a),first=x.r.headers.get("set-cookie").split(";")[0];
  const y=await run(a,{cookie:first}),second=y.r.headers.get("set-cookie").split(";")[0];
  assert.notEqual(first,second);
  error(await run({action:"getSave",owner:ID},{cookie:first+"; "+second}),"LOGIN_REQUIRED",401);
  const now=Date.now;Date.now=()=>now()+30*86400*1000;
  try{error(await run({action:"getSave",owner:ID},{cookie:second}),"LOGIN_REQUIRED",401);}
  finally{Date.now=now;}
});
await test("Signup rejects UTF-8 passwords above bcrypt byte limit",async()=>{
  const before=calls.length;
  error(await run({action:"signup",username:"test_angler",password:"อ".repeat(25)}),"BAD_PASSWORD",400);
  assert.equal(calls.length,before);
});
await test("A sibling subdomain cannot use the API",async()=>{
  error(await run({action:"session"},{origin:"https://other.aansensei.dev"}),"BAD_REQUEST",400);
});


await test("Legacy claim signature changes with payload and version",async()=>{
  const base={action:"legacyClaim",owner:ID,code:legacy,attempt:"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",version:1,payload:{state:{own:{},g:123},name:"Test"}};
  assert.equal((await run(base,{cookie})).r.status,200);
  const sig=calls.at(-1).data.p_signature;
  assert.equal((await run({...base,payload:{state:{own:{},g:456},name:"Test"}},{cookie})).r.status,200);
  assert.notEqual(calls.at(-1).data.p_signature,sig);
  assert.equal((await run({...base,version:2},{cookie})).r.status,200);
  assert.notEqual(calls.at(-1).data.p_signature,sig);
});


await test("A stalled request body times out before parsing",async()=>{
  const stream=new ReadableStream({start(controller){this.timer=setTimeout(()=>{controller.enqueue(new TextEncoder().encode('{"action":"session"}'));controller.close();},6000);},cancel(){clearTimeout(this.timer);}});
  const req=new Request(API,{method:"POST",headers:{"Origin":ORIGIN,"X-TC-Request":"1","Content-Type":"application/json","CF-Connecting-IP":"192.0.2.4"},body:stream,duplex:"half"});
  const start=Date.now();
  const r=await handle(req,env);
  assert.equal(r.status,400);assert.ok(Date.now()-start<5900);
});


await test("Legacy snapshots containing stand-in counts retain the welcome gift marker",async()=>{
  box.AnTune={hasDataToSave:()=>true,cleanAuto:()=>({on:false,top:3,leave:2,keep:1600}),clean:x=>x||{}};
  const s={g:123,own:{sample:1},pick:"sample",market:{},syn:1,dum:0,gift:1};
  const got=await box.AnSave.decode(await box.AnSave.encode(s,"Test"));
  assert.equal(got.state.syn,1);assert.equal(got.state.dum,0);assert.equal(got.state.gift,1);
  s.syn=0;
  const spent=await box.AnSave.decode(await box.AnSave.encode(s,"Test"));
  assert.equal(spent.state.syn,0);assert.equal(spent.state.dum,0);assert.equal(spent.state.gift,1);
});


await test("Known limitation: parallel refresh with strict mock rotation can clear the losing response",async()=>{
  const original=globalThis.fetch;let refreshes=0;
  expired=true;
  const x=await run({action:"login",username:"test_angler",password:"long passphrase"});
  const stale=x.r.headers.get("set-cookie").split(";")[0];
  globalThis.fetch=async(url,opts)=>{
    if(new URL(url).searchParams.get("grant_type")==="refresh_token"&&++refreshes>1)
      return Response.json({message:"refresh already rotated"},{status:400});
    return original(url,opts);
  };
  try{
    const results=await Promise.all([run({action:"getSave",owner:ID},{cookie:stale}),run({action:"getSave",owner:ID},{cookie:stale})]);
    assert.deepEqual(results.map(x=>x.r.status).sort(),[200,401]);
    assert.ok(results.some(x=>x.r.status===401&&/Max-Age=0/.test(x.r.headers.get("set-cookie"))));
  }finally{globalThis.fetch=original;expired=false;}
});
await test("Known limitation: signup success distinguishes a new name; login errors normalize body, not upstream time",async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async(url,opts)=>{
    const path=new URL(url).pathname, data=opts.body?JSON.parse(opts.body):{};
    if(path==="/auth/v1/signup"&&data.email.startsWith("test_angler@"))return Response.json({message:"already exists"},{status:422});
    if(path==="/auth/v1/token"&&data.password==="wrong"){
      if(data.email.startsWith("test_angler@"))await new Promise(r=>setTimeout(r,60));
      return Response.json({message:"invalid"},{status:400});
    }
    return original(url,opts);
  };
  try{
    const auth={username:"test_angler",password:"weakish-secret"};
    const known=await run({action:"signup",...auth});
    const newName=await run({action:"signup",...auth,username:"new_name"});
    assert.equal(known.r.status,401);assert.equal(newName.r.status,200);
    const start=performance.now(),wrongKnown=await run({action:"login",...auth,password:"wrong"}),mid=performance.now();
    const wrongUnknown=await run({action:"login",...auth,username:"new_name",password:"wrong"}),end=performance.now();
    assert.equal(wrongKnown.r.status,wrongUnknown.r.status);assert.deepEqual(wrongKnown.json,wrongUnknown.json);
    console.log("MOCK timing ms:",Math.round(mid-start),Math.round(end-mid));
  }finally{globalThis.fetch=original;}
});
await test("Known limitation: distinct legacy codes can carry the same save",async()=>{
  const state={g:1600,own:{sample:1},pick:"sample",market:{},noise:{}};
  const a=await box.AnSave.encode(state,"Test"),b=await box.AnSave.encode(state,"Test");
  assert.notEqual(await legacyDigest(a),await legacyDigest(b));
});


await test("Known limitation: TC1 envelope check accepts trailing garbage and consumes bounded CPU",async()=>{
  const raw=Array.from(box.AnSave.pack({g:1600,own:{sample:1},pick:"sample",market:{},noise:{}},"Test"));
  const bytes=raw.length;
  raw.length=149000;raw.fill(0,bytes);
  const padded=await box.AnSave.encode(raw,"Test");
  assert.ok(padded.length<200004);
  await assert.rejects(box.AnSave.decode(padded));
  const start=performance.now(), cpu=process.cpuUsage();
  assert.match(await legacyDigest(padded),/^[0-9a-f]{64}$/);
  const used=process.cpuUsage(cpu);
  console.log("TC1 local envelope chars:",padded.length,"wall ms:",Math.round(performance.now()-start),"CPU ms:",Math.round((used.user+used.system)/1000));
});

console.log("All Worker security tests passed.");
