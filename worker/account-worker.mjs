// Try Catch backend-for-frontend (Cloudflare Worker). No database admin key.
// Browser requests are authenticated by an encrypted, HttpOnly, host-only cookie.
const COOKIE = "__Host-tc_session";
const T = new TextEncoder(), D = new TextDecoder("utf-8", {fatal:true});
const MAX_BODY = 560_000, MAX_SAVE = 524_288, MAX_SESSION = 30 * 86400;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const USER = /^[a-z0-9_]{3,24}$/;
const DOMAIN = "@players.aansensei.dev";
const TC2 = /^TC2-[0-9a-f]{64}$/;
const TC1 = /^TC1-[A-Za-z0-9_-]{40,200000}$/;
const SECRET = /^[0-9a-f]{64}$/;
const ERRORS = {
  BAD_REQUEST:400, BAD_SAVE:400, BAD_CODE:400, BAD_PASSWORD:400, CAPTCHA_REQUIRED:400,
  AUTH_FAILED:401, LOGIN_REQUIRED:401, SESSION_CHANGED:409, SAVE_CONFLICT:409,
  CODE_USED:409, RATE_LIMIT:429, LEGACY_DISABLED:503, UNAVAILABLE:503
};
class Fault extends Error { constructor(code){super(code);this.code=code;} }
const fault = code => { throw new Fault(code); };
const isObject = v => v !== null && typeof v === "object" && !Array.isArray(v);
const hex = a => Array.from(new Uint8Array(a), x=>x.toString(16).padStart(2,"0")).join("");
const unhex = s => Uint8Array.from(s.match(/../g),v=>parseInt(v,16));
const b64 = a => {
  let s=""; for (let i=0;i<a.length;i+=8192) s+=String.fromCharCode(...a.subarray(i,i+8192));
  return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
};
const unb64 = s => {
  if (!/^[A-Za-z0-9_-]+$/.test(s)) fault("BAD_REQUEST");
  const bytes=Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
  if (b64(bytes)!==s) fault("BAD_REQUEST"); return bytes;
};
const sha = async s=>hex(await crypto.subtle.digest("SHA-256",T.encode(s)));
function envOK(env) {
  if (!/^https:\/\/[a-z0-9.-]+$/i.test(env.SUPABASE_URL||"") ||
      !env.SUPABASE_PUBLISHABLE_KEY || !SECRET.test(env.SESSION_KEY||"") ||
      !env.AUTH_RATE || !env.API_RATE || !env.TRANSFER_RATE) fault("UNAVAILABLE");
  // A service-role JWT or an sb_secret key must never be configured here.
  const key=env.SUPABASE_PUBLISHABLE_KEY;
  if (key.startsWith("sb_publishable_")) return;
  try {
    if (JSON.parse(D.decode(unb64(key.split(".")[1]))).role === "anon") return;
  } catch (_) {}
  fault("UNAVAILABLE");
}
function allowedOrigin(origin,env) {
  return typeof origin==="string" && (env.ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).includes(origin);
}
function headers(origin,env) {
  const h=new Headers({
    "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store",
    "X-Content-Type-Options":"nosniff", "Referrer-Policy":"no-referrer",
    "Cross-Origin-Resource-Policy":"same-site", "Vary":"Origin",
    "Strict-Transport-Security":"max-age=31536000"
  });
  if(allowedOrigin(origin,env)){
    h.set("Access-Control-Allow-Origin",origin);h.set("Access-Control-Allow-Credentials","true");
    h.set("Access-Control-Allow-Methods","POST, OPTIONS");h.set("Access-Control-Allow-Headers","Content-Type, X-TC-Request");
    h.set("Access-Control-Max-Age","600");
  }
  return h;
}
function reply(data,err,origin,env,cookie) {
  const code=err || null, h=headers(origin,env);
  if (cookie) h.append("Set-Cookie",cookie);
  if (code==="RATE_LIMIT") h.set("Retry-After","60");
  return new Response(JSON.stringify(code?{error:code}:{data}),{status:code?(ERRORS[code]||503):200,headers:h});
}
async function body(req) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers.get("content-type")||"")) fault("BAD_REQUEST");
  const length=Number(req.headers.get("content-length")||0);
  if (!Number.isSafeInteger(length)||length<0||length>MAX_BODY||!req.body) fault("BAD_REQUEST");
  const reader=req.body.getReader(), parts=[];let size=0,timer,complete=false;
  // Bound the total time spent collecting a request even if the sender stalls.
  const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Fault("BAD_REQUEST")),5000);});
  try {
    while(true){const {done,value}=await Promise.race([reader.read(),deadline]);if(done){complete=true;break;}size+=value.length;
      if(size>MAX_BODY)fault("BAD_REQUEST");parts.push(value);}
  } finally{
    clearTimeout(timer);
    if(!complete)reader.cancel().catch(()=>{});
    reader.releaseLock();
  }
  const bytes=new Uint8Array(size);let n=0;for(const v of parts){bytes.set(v,n);n+=v.length;}
  let data;try{data=JSON.parse(D.decode(bytes));}catch(_){fault("BAD_REQUEST");}
  if(!isObject(data)||typeof data.action!=="string")fault("BAD_REQUEST");
  return data;
}
function validSave(p) {
  if(!isObject(p)||Object.keys(p).length!==2||!isObject(p.state)||!isObject(p.state.own)
    ||typeof p.name!=="string"||p.name.length>160)fault("BAD_SAVE");
  const stack=[[p,0]];let count=0;
  while(stack.length){const [v,d]=stack.pop();
    if(++count>25000||d>12)fault("BAD_SAVE");
    if(typeof v==="string"){if(v.length>1000)fault("BAD_SAVE");}
    else if(typeof v==="number"){if(!Number.isFinite(v))fault("BAD_SAVE");}
    else if(Array.isArray(v)){if(v.length>1500)fault("BAD_SAVE");for(const x of v)stack.push([x,d+1]);}
    else if(v&&typeof v==="object"){
      for(const [k,x] of Object.entries(v)){if(k.length>128||["__proto__","constructor","prototype"].includes(k))fault("BAD_SAVE");stack.push([x,d+1]);}
    }
  }
  if(T.encode(JSON.stringify(p)).length>MAX_SAVE)fault("BAD_SAVE");
  return p;
}
function version(v){if(!Number.isSafeInteger(v)||v<0||v>Number.MAX_SAFE_INTEGER-1)fault("BAD_SAVE");return v;}
function attempt(v){if(typeof v!=="string"||!UUID.test(v))fault("BAD_CODE");return v;}
function newCredentials(b,signup,env){
  if(typeof b.username!=="string"||!USER.test(b.username)||typeof b.password!=="string")fault("AUTH_FAILED");
  // Keyboards disagree on composed and decomposed accents. Use one form on every device.
  const password=b.password.normalize("NFC"), size=T.encode(password).length;
  // bcrypt truncates beyond 72 bytes. Never accept silently truncated credentials.
  if(size<1||size>72)fault(signup?"BAD_PASSWORD":"AUTH_FAILED");
  if(signup){
    if(Array.from(password).length<6||/^(.)\1+$/u.test(password))fault("BAD_PASSWORD");
    // Compare letters and digits of any script, ignoring spacing and punctuation.
    const bare=text=>text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu,"");
    const plain=bare(password), name=bare(b.username);
    if(plain.includes("password123")||plain.includes("1234567890")||
      (plain&&name&&plain===name.repeat(Math.ceil(plain.length/name.length)).slice(0,plain.length)))fault("BAD_PASSWORD");
  }
  const captcha=b.captcha;
  if(env.REQUIRE_CAPTCHA==="true"&&(typeof captcha!=="string"||!captcha||captcha.length>4096))fault("CAPTCHA_REQUIRED");
  if(captcha!==undefined&&(typeof captcha!=="string"||captcha.length>4096))fault("BAD_REQUEST");
  return {email:b.username+DOMAIN,password,...(captcha?{gotrue_meta_security:{captcha_token:captcha}}:{})};
}
async function limit(binding,key){
  if(!binding||!(await binding.limit({key})).success)fault("RATE_LIMIT");
}
async function upstream(env,path,args,token,method="POST"){
  const h=new Headers({apikey:env.SUPABASE_PUBLISHABLE_KEY,"Content-Type":"application/json"});
  if(token)h.set("Authorization","Bearer "+token);
  else if(env.SUPABASE_PUBLISHABLE_KEY.startsWith("eyJ"))h.set("Authorization","Bearer "+env.SUPABASE_PUBLISHABLE_KEY);
  let r;try{
    r=await fetch(env.SUPABASE_URL+path,{method,headers:h,body:method==="GET"?undefined:JSON.stringify(args||{}),
      redirect:"error",signal:AbortSignal.timeout(15000)});
  }catch(_){fault("UNAVAILABLE");}
  let data;try{data=await r.json();}catch(_){if(r.ok&&path.startsWith("/auth/v1/logout"))return null;fault("UNAVAILABLE");}
  if(!r.ok){
    if(r.status===429)fault("RATE_LIMIT");
    const code=String(data?.message||"");
    // Never send provider diagnostics, account existence, or SQL error details upstream to the browser.
    if(path.startsWith("/rest/v1/rpc/")&&Object.hasOwn(ERRORS,code))fault(code);
    if(path.startsWith("/auth/v1/")){
      if(/captcha/i.test(String(data?.error_code||data?.code||"")))fault("CAPTCHA_REQUIRED");
      if(r.status===400||r.status===401||r.status===403||r.status===422)fault("AUTH_FAILED");
    }
    if(r.status===401||r.status===403)fault("LOGIN_REQUIRED");
    fault("UNAVAILABLE");
  }
  return data;
}
function accountUser(u){
  if(!u||typeof u.id!=="string"||!UUID.test(u.id)||typeof u.email!=="string"||
    !u.email.endsWith(DOMAIN)||!USER.test(u.email.slice(0,-DOMAIN.length))||u.is_anonymous===true)fault("AUTH_FAILED");
  return {id:u.id,email:u.email};
}
function freshSession(data,created=Math.floor(Date.now()/1000)){
  const u=accountUser(data?.user), access=data?.access_token,refresh=data?.refresh_token;
  const exp=Number(data?.expires_at)||Math.floor(Date.now()/1000)+Number(data?.expires_in);
  if(typeof access!=="string"||access.length>2400||typeof refresh!=="string"||refresh.length>512||!Number.isFinite(exp))fault("AUTH_FAILED");
  return {uid:u.id,email:u.email,access,refresh,exp,created};
}
async function sessionKey(env){return crypto.subtle.importKey("raw",unhex(env.SESSION_KEY),"AES-GCM",false,["encrypt","decrypt"]);}
function clearCookie(){return COOKIE+"=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0";}
async function seal(s,env){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:T.encode(COOKIE)},await sessionKey(env),T.encode(JSON.stringify(s))));
  const b=new Uint8Array(iv.length+encrypted.length);b.set(iv);b.set(encrypted,iv.length);
  const value=b64(b), seconds=Math.max(0,s.created+MAX_SESSION-Math.floor(Date.now()/1000));
  if(value.length>3800)fault("UNAVAILABLE");
  return COOKIE+"="+value+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age="+seconds;
}
async function openCookie(req,env){
  const cookies=(req.headers.get("cookie")||"").split(";").map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+"="));
  if(cookies.length!==1)return null;
  const raw=cookies[0].slice(COOKIE.length+1);if(raw.length>3800)return null;
  try{
    const bytes=unb64(raw);if(bytes.length<30)return null;
    const s=JSON.parse(D.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12),additionalData:T.encode(COOKIE)},await sessionKey(env),bytes.slice(12))));
    const now=Math.floor(Date.now()/1000);
    if(!UUID.test(s.uid)||typeof s.email!=="string"||!s.email.endsWith(DOMAIN)||typeof s.access!=="string"||typeof s.refresh!=="string"||
      !Number.isSafeInteger(s.created)||s.created>now+60||s.created+MAX_SESSION<=now||!Number.isFinite(s.exp))return null;
    return s;
  }catch(_){return null;}
}
async function session(req,env,owner,checkUser=true){
  let s=await openCookie(req,env);
  if(!s)fault("LOGIN_REQUIRED");
  if(owner!==undefined&&owner!==s.uid)fault("SESSION_CHANGED");
  let cookie=null;
  if(s.exp<=Math.floor(Date.now()/1000)+60){
    let data;try{data=await upstream(env,"/auth/v1/token?grant_type=refresh_token",{refresh_token:s.refresh});}
    catch(e){if(e.code==="AUTH_FAILED")fault("LOGIN_REQUIRED");throw e;}
    const refreshed=freshSession(data,s.created);
    if(refreshed.uid!==s.uid)fault("LOGIN_REQUIRED");
    s=refreshed;cookie=await seal(s,env);
  }
  if(checkUser){
    let user;try{user=accountUser(await upstream(env,"/auth/v1/user",null,s.access,"GET"));}
    catch(e){
      if(e.code==="AUTH_FAILED")fault("LOGIN_REQUIRED");
      // The refresh token already rotated. The browser must still receive its successor.
      e.cookie=cookie;throw e;
    }
    if(user.id!==s.uid)fault("LOGIN_REQUIRED");
    s.email=user.email;
  }
  return {s,cookie};
}
async function legacyDigest(code) {
  if(typeof code!=="string"||!TC1.test(code))fault("BAD_CODE");
  try{
    const all=unb64(code.slice(4));
    if(all.length<34)fault("BAD_CODE");
    const uuid=all.slice(0,16);
    const hashWord=async word=>{const w=T.encode(word),a=new Uint8Array(w.length+uuid.length);a.set(w);a.set(uuid,w.length);
      return new Uint8Array(await crypto.subtle.digest("SHA-256",a));};
    const [k,salt,mix]=await Promise.all([hashWord("key of the sea"),hashWord("salt"),hashWord("current")]);
    // Verify the old AES-GCM tag, canonical encoding and size before signing.
    // TC1 keys are public by design; this detects corruption, not ownership/cheating.
    const key=await crypto.subtle.importKey("raw",k,"AES-GCM",false,["decrypt"]);
    const packed=new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv:salt.slice(0,12),tagLength:96},key,all.slice(16)));
    // Reverse the TC1 byte permutation in bounded memory; validate its noise
    // framing, packed format version, and declared catalogue size.
    const dv=new DataView(mix.buffer);
    let a=dv.getUint32(0),b=dv.getUint32(4),c=dv.getUint32(8),d=dv.getUint32(12);
    const next=()=>{let t=(a+b+d)|0;d=(d+1)|0;a=b^(b>>>9);b=(c+(c<<3))|0;c=(c<<21)|(c>>>11);c=(c+t)|0;return(t>>>0)/4294967296;};
    for(let i=0;i<16;i++)next();
    const swaps=new Uint32Array(packed.length);
    for(let i=packed.length-1;i>0;i--)swaps[i]=Math.floor(next()*(i+1));
    for(let i=1;i<packed.length;i++){const j=swaps[i],v=packed[i];packed[i]=packed[j];packed[j]=v;}
    const pi="3141592653589793238462643383279502884197169399375105820974944592307816406286208998628034825342117067",digit=Number(pi[mix[31]%pi.length]);
    for(let i=0;i<packed.length;i++)packed[i]=(packed[i]-digit)&255;
    const before=packed[0]>>4,after=packed[0]&15,body=packed.subarray(1+before,packed.length-after);
    if(before<2||before>6||after<2||after>6||body.length<8||(body[0]>>5)!==1)fault("BAD_CODE");
    let bit=3,count=0,m=1,continuation;
    do{if(bit+8>body.length*8||m>16384)fault("BAD_CODE");
      continuation=(body[bit>>3]>>(7-bit%8))&1;bit++;let n=0;
      for(let i=0;i<7;i++,bit++)n=(n<<1)|((body[bit>>3]>>(7-bit%8))&1);
      count+=n*m;m*=128;
    }while(continuation);
    if(count<1||count>1024)fault("BAD_CODE");
  }catch(_){fault("BAD_CODE");}
  return sha(code);
}
async function signature(digest,id,uid,payload,v,env){
  if(!SECRET.test(env.LEGACY_HMAC_KEY||""))fault("LEGACY_DISABLED");
  const key=await crypto.subtle.importKey("raw",unhex(env.LEGACY_HMAC_KEY),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return hex(await crypto.subtle.sign("HMAC",key,T.encode("tc1-v2:"+digest+":"+id+":"+(uid||"guest")+":"+(v===null?"guest":v)+":"+await sha(payload||""))));
}
async function rpc(env,name,args,token){return upstream(env,"/rest/v1/rpc/"+name,args,token);}
async function handle(req,env){
  const origin=req.headers.get("origin"), path=new URL(req.url).pathname;
  if(!allowedOrigin(origin,env)||path!=="/v1/account")return reply(null,"BAD_REQUEST",origin,env);
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:headers(origin,env)});
  // Origin + a non-simple header + JSON + Strict SameSite cookie prevent CSRF.
  if(req.method!=="POST"||req.headers.get("x-tc-request")!=="1")return reply(null,"BAD_REQUEST",origin,env);
  let cookie=null;
  try{
    envOK(env);
    const ip=req.headers.get("CF-Connecting-IP");
    if(!ip)fault("BAD_REQUEST");
    await limit(env.API_RATE,"ip:"+ip);
    const b=await body(req);
    let out;
    if(b.action==="signup"||b.action==="login"){
      await limit(env.AUTH_RATE,"auth-ip:"+ip);
      if(typeof b.username==="string"&&USER.test(b.username))await limit(env.AUTH_RATE,"auth-pair:"+ip+":"+await sha(b.username));
      const creds=newCredentials(b,b.action==="signup",env);
      const data=await upstream(env,b.action==="signup"?"/auth/v1/signup":"/auth/v1/token?grant_type=password",creds);
      const s=freshSession(data);
      cookie=await seal(s,env);out={user:{id:s.uid,email:s.email}};
    }else if(b.action==="logout"){
      const s=await openCookie(req,env);
      if(s&&b.owner!==s.uid)fault("SESSION_CHANGED");
      if(s){
        // Revoke the provider session before confirming logout.
        try{const active=await session(req,env,b.owner);cookie=active.cookie;await upstream(env,"/auth/v1/logout?scope=local",{},active.s.access);}
        catch(e){if(e.code!=="LOGIN_REQUIRED")throw e;}
      }
      cookie=clearCookie();out=null;
    }else if(b.action==="session"){
      const s=await openCookie(req,env);
      if(!s){cookie=clearCookie();out=null;}
      else {const a=await session(req,env,b.owner,true);cookie=a.cookie;out={user:{id:a.s.uid,email:a.s.email}};}
    }else if(b.action==="preview"||b.action==="claim"||b.action==="legacyClaim"){
      await limit(env.TRANSFER_RATE,"transfer-ip:"+ip);
      // Guests are always anon upstream, even if a stale member cookie exists.
      let a=null,v=null;
      if(b.owner!==null&&b.owner!==undefined){
        if(typeof b.owner!=="string"||!UUID.test(b.owner))fault("BAD_REQUEST");
        a=await session(req,env,b.owner);cookie=a.cookie;
        if(b.action!=="preview")v=version(b.version);
      }
      if(b.action==="preview"){
        if(typeof b.code!=="string"||!TC2.test(b.code))fault("BAD_CODE");
        out=await rpc(env,"tc_preview_transfer",{p_code:b.code},a?.s.access);
      }else if(b.action==="claim"){
        if(typeof b.code!=="string"||!TC2.test(b.code))fault("BAD_CODE");
        out=await rpc(env,"tc_claim_transfer",{p_code:b.code,p_attempt:attempt(b.attempt),p_version:v},a?.s.access);
      }else{
        const id=attempt(b.attempt),digest=await legacyDigest(b.code);
        const payload=a?JSON.stringify(validSave(b.payload)):null;
        out=await rpc(env,"tc_claim_legacy_bound",{p_digest:digest,p_attempt:id,p_signature:await signature(digest,id,a?.s.uid,payload,v,env),
          p_payload_text:payload,p_version:v},a?.s.access);
      }
    }else if(["getSave","putSave","issue"].includes(b.action)){
      if(typeof b.owner!=="string"||!UUID.test(b.owner))fault("BAD_REQUEST");
      const put=b.action==="putSave"?{p_payload:validSave(b.payload),p_version:version(b.version)}:null;
      const a=await session(req,env,b.owner);cookie=a.cookie;
      if(b.action==="getSave")out=await rpc(env,"tc_get_save",{},a.s.access);
      else if(b.action==="putSave")out=await rpc(env,"tc_put_save",put,a.s.access);
      else {await limit(env.TRANSFER_RATE,"issue:"+a.s.uid);out=await rpc(env,"tc_issue_transfer",{},a.s.access);}
    }else fault("BAD_REQUEST");
    return reply(out,null,origin,env,cookie);
  }catch(e){
    const code=e instanceof Fault?e.code:"UNAVAILABLE";
    if(e.cookie)cookie=e.cookie;
    if(code==="LOGIN_REQUIRED")cookie=clearCookie();
    return reply(null,code,origin,env,cookie);
  }
}
export default {fetch:handle};
export {handle, legacyDigest, validSave};
