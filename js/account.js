// Requests use a same-site BFF and HttpOnly cookies; no JS-readable login tokens.
(function () {
  "use strict";
  var G=window.AnGacha,S=window.AnStorage,$=function(id){return document.getElementById(id);};
  if(!G||!S||!$("accountPanel"))return;
  var cfg=window.AnAccountConfig||{},apiBase="";
  try{
    var u=new URL(cfg.apiBase);
    if((u.protocol==="https:"||(["localhost","127.0.0.1"].includes(u.hostname)&&u.protocol==="http:"))&&
       u.pathname==="/"&&!u.search&&!u.hash&&!u.username&&!u.password)apiBase=u.origin;
  }catch(_){}
  var configured=!!apiBase,session=null,verified=false,busy=false,switching=false,redeeming=false;
  var reauthRequired=false,choosing=null;
  var phase=S.id?"checking":"guest",mode="login",timer,pending=null,booting=null,retryDelay=3000;
  var captchaId=null,captchaToken="",captchaLoading=null,queueLine=Promise.resolve();
  // Remove sessions used by the previous beta. Progress is separate and kept.
  try{S.write("trycatch-auth-v1",null);}catch(_){}
  var messages={
    BAD_REQUEST:"That request was not valid. Try again.",
    BAD_SAVE:"This save is too large or invalid.",
    BAD_CODE:"That code is invalid or has expired.",
    CODE_USED:"This code has already been used. Ask for a new one.",
    BAD_PASSWORD:"Choose a less predictable password: 6 or more characters, at most 72 UTF-8 bytes.",
    AUTH_FAILED:"Could not sign in or create the account. Check your details or try a different username.",
    CAPTCHA_REQUIRED:"Complete the security check and try again.",
    LOGIN_REQUIRED:"Your login has expired. Log out to guest mode, then log in again.",
    SESSION_CHANGED:"The active login changed in another tab. Log out to guest mode, then log in again.",
    SAVE_CONFLICT:"A newer save is on another device. Choose which copy to keep.",
    RATE_LIMIT:"Too many attempts. Wait a minute and try again.",
    LEGACY_DISABLED:"Legacy code migration is not connected yet.",
    UNAVAILABLE:"Cannot reach the save server. Your local progress is still here."
  };
  function failure(code){var e=Error(messages[code]||messages.UNAVAILABLE);e.code=code;return e;}
  function describe(e){return messages[e&&e.code]||messages.UNAVAILABLE;}
  function status(message,bad){if(bad&&message&&$("saveBox").open)G.play("denied",0.6);$("accountStatus").textContent=message;$("accountStatus").classList.toggle("bad",!!bad);}
  function username(){return session&&session.user&&String(session.user.email||"").split("@")[0];}
  function render(){
    var active=!!S.id,ready=active&&verified&&!switching;
    $("accountGuest").hidden=active||!!choosing;$("accountMember").hidden=!active;
    $("accountChoose").hidden=!choosing;
    ["accountTakeCloud","accountTakeGuest","accountChooseCancel"].forEach(function(id){$(id).disabled=busy;});
    $("accountName").textContent=username()||(active?"Your account":"Guest angler");
    $("accountBadge").textContent=!active?"GUEST":phase==="saved"?"CLOUD SAVED":phase==="conflict"?"SAVE CONFLICT":phase==="offline"?"LOCAL COPY":"ACCOUNT";
    $("accountBadge").dataset.phase=phase;
    $("accountHint").textContent=mode==="signup"?"Your guest catch becomes your account save. Keep your password; there is no email recovery.":"A username and password keep your catch across devices.";
    $("accountSubmit").textContent=mode==="signup"?"Create account":"Log in";
    $("accountLoginTab").setAttribute("aria-pressed",String(mode==="login"));
    $("accountCreateTab").setAttribute("aria-pressed",String(mode==="signup"));
    $("accountPassword").autocomplete=mode==="signup"?"new-password":"current-password";
    $("accountPassword").minLength=mode==="signup"?6:1;
    $("accountPassword").placeholder=mode==="signup"?"Password, 6+ characters":"Your password";
    ["accountLoginTab","accountCreateTab","accountUser","accountPassword"].forEach(function(id){$(id).disabled=busy;});
    $("accountCaptcha").hidden=active||!cfg.turnstileSiteKey;
    $("accountSubmit").disabled=busy||!configured||(!!cfg.turnstileSiteKey&&!captchaToken);
    $("accountSync").disabled=busy||!active||phase==="conflict"||switching;
    $("accountLogout").disabled=busy||switching;
    $("accountConflict").hidden=phase!=="conflict";
    $("accountKeepLocal").disabled=busy||!verified;$("accountUseCloud").disabled=busy||!verified;
    $("saveTransfer").hidden=!ready;$("saveGuestHint").hidden=ready;
    $("saveGuestHint").textContent=!configured?"Save codes need the save server, which is not connected yet.":active?"Connect to your account to make a transfer code.":"Log in to make a new transfer code. Older codes can still be redeemed below.";
    $("saveIn").disabled=!configured||busy||redeeming||!!choosing||(active&&(!ready||phase==="conflict"));
    $("savePreview").disabled=$("saveIn").disabled;$("saveLoad").disabled=busy||redeeming||$("saveIn").disabled;
    if(!configured)status("Cloud save is not connected yet. You can keep playing on this device.",true);
    if(window.AnSave&&window.AnSave.accountChanged)window.AnSave.accountChanged();
  }
  async function rawCall(action,args){
    if(!configured)throw failure("UNAVAILABLE");
    var r;
    try{
      r=await fetch(apiBase+"/v1/account",{method:"POST",credentials:"include",cache:"no-store",
        headers:{"Content-Type":"application/json","X-TC-Request":"1"},
        body:JSON.stringify(Object.assign({action:action},args||{})),
        signal:typeof AbortSignal.timeout==="function"?AbortSignal.timeout(22000):undefined});
    }catch(_){throw failure("UNAVAILABLE");}
    var data;try{data=await r.json();}catch(_){throw failure("UNAVAILABLE");}
    if(!r.ok||data.error)throw failure(typeof data.error==="string"?data.error:"UNAVAILABLE");
    return data.data;
  }
  function call(action,args){
    // Same-browser refresh/logout/requests are serialized across tabs where Web
    // Locks is available, otherwise this tab uses a single request queue.
    if(navigator.locks&&navigator.locks.request)return navigator.locks.request("trycatch-account-http",function(){return rawCall(action,args);});
    var run=queueLine.catch(function(){}).then(function(){return rawCall(action,args);});queueLine=run;return run;
  }
  function member(action,args,owner){return call(action,Object.assign({owner:owner||S.id},args||{}));}
  function payload(){return JSON.parse(JSON.stringify(S.snapshot(G.state)));}
  function serialize(p){return JSON.stringify(p,function(_,v){
    if(!v||typeof v!=="object"||Array.isArray(v))return v;
    return Object.keys(v).sort().reduce(function(out,k){Object.defineProperty(out,k,{value:v[k],enumerable:true});return out;},{});
  });}
  function same(p,q){return serialize(p)===serialize(q);}
  function cached(owner){try{var st=JSON.parse(S.read("an_gacha:"+owner));return st&&st.own?{state:st,name:S.read("an_gacha_name:"+owner)||""}:null;}catch(_){return null;}}
  function setPhase(p,message,bad){phase=p;status(message,bad);render();}
  function authLost(e){if(e&&(e.code==="LOGIN_REQUIRED"||e.code==="SESSION_CHANGED")){verified=false;reauthRequired=true;session=null;clearTimeout(timer);setPhase("offline",describe(e),true);return true;}return false;}
  function selectMode(next){
    if(mode!==next)G.play("filter",0.5);mode=next;$("accountPassword").value="";resetCaptcha();status("");render();
  }
  function refreshCaptcha(){
    if(!cfg.turnstileSiteKey||S.id||captchaId!==null||!configured)return;
    if(!captchaLoading){
      captchaLoading=new Promise(function(resolve,reject){
        if(window.turnstile){resolve();return;}
        var script=document.createElement("script");
        script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async=true;script.onload=resolve;script.onerror=reject;document.head.appendChild(script);
      }).catch(function(){captchaLoading=null;throw failure("UNAVAILABLE");});
    }
    captchaLoading.then(function(){
      if(captchaId!==null)return;
      captchaId=window.turnstile.render($("accountCaptcha"),{sitekey:cfg.turnstileSiteKey,action:"tc-auth",size:window.innerWidth<440?"compact":"normal",
        callback:function(token){captchaToken=token;render();},
        "expired-callback":function(){captchaToken="";render();},
        "error-callback":function(){captchaToken="";status("Security check could not load. Try again.",true);render();}});
    }).catch(function(){status("Security check could not load. Try again.",true);});
  }
  function resetCaptcha(){
    captchaToken="";
    if(captchaId!==null&&window.turnstile)window.turnstile.reset(captchaId);
  }
  $("openSave").addEventListener("click",refreshCaptcha);
  $("accountLoginTab").addEventListener("click",function(){selectMode("login");refreshCaptcha();});
  $("accountCreateTab").addEventListener("click",function(){selectMode("signup");refreshCaptcha();});
  async function auth(e){
    e.preventDefault();if(busy||S.id||!configured)return;
    var user=$("accountUser").value.trim().toLowerCase(),password=$("accountPassword").value,creating=mode==="signup";
    $("accountPassword").value="";
    // Count the form of the password that the server stores.
    var typed=password.normalize("NFC"),n=new TextEncoder().encode(typed).length;
    if(!/^[a-z0-9_]{3,24}$/.test(user)){status("Use 3-24 letters, numbers or underscores.",true);return;}
    if(n<1||n>72||(creating&&Array.from(typed).length<6)){status(creating?messages.BAD_PASSWORD:messages.AUTH_FAILED,true);return;}
    if(cfg.turnstileSiteKey&&!captchaToken){status(messages.CAPTCHA_REQUIRED,true);return;}
    busy=true;render();status(creating?"Creating your account.":"Logging in.");
    var token=captchaToken;typed="";
    try{
      session=await call(creating?"signup":"login",{username:user,password:password,captcha:token||undefined});
      password="";
      if(!session||!session.user)throw failure("AUTH_FAILED");
      var uid=session.user.id,remote=await member("getSave",{},uid);
      if(!remote){
        var initial=payload(),v=await member("putSave",{payload:initial,version:0},uid);
        switching=true;S.activate(uid,initial,v);
      }else{
        var local=cached(uid),m=S.meta(uid);
        switching=true;
        if(local&&m.dirty){S.cache(uid,local,m.version,true);S.write("an_gacha_active_account",uid);location.reload();}
        else if(Object.keys(G.state.own).length&&!same(payload(),remote.payload)){
          switching=false;choosing={uid:uid,remote:remote};
          status("This browser has a guest catch and your account has its own save. Choose which to play.");
        }else S.activate(uid,remote.payload,remote.version);
      }
    }catch(err){
      password="";status(describe(err),true);switching=false;
      if(session&&session.user){try{await member("logout",{},session.user.id);}catch(_){}session=null;}
    }finally{busy=false;resetCaptcha();render();}
  }
  $("accountForm").addEventListener("submit",auth);
  $("saveBox").addEventListener("close",function(){$("accountPassword").value="";});
  // Both saves exist. Nothing changes until the player picks one, and the guest slot is never written.
  async function choose(pick){
    if(busy||!choosing)return;
    var uid=choosing.uid,remote=choosing.remote;
    if(pick==="guest"&&!confirm("Replace the account save with this browser's guest catch?"))return;
    busy=true;render();
    try{
      if(pick==="guest"){
        var p=payload(),v=await member("putSave",{payload:p,version:remote.version},uid);
        switching=true;S.activate(uid,p,v);
      }else if(pick==="cloud"){
        var latest=await member("getSave",{},uid);if(!latest)throw failure("BAD_SAVE");
        switching=true;S.activate(uid,latest.payload,latest.version);
      }else{
        await member("logout",{},uid);choosing=null;session=null;status("");
      }
    }catch(err){
      switching=false;status(describe(err),true);
      if(err.code==="SAVE_CONFLICT")try{choosing.remote=await member("getSave",{},uid);}catch(_){}
      if(err.code==="LOGIN_REQUIRED"||err.code==="SESSION_CHANGED"){choosing=null;session=null;}
    }finally{busy=false;render();}
  }
  $("accountTakeCloud").addEventListener("click",function(){choose("cloud");});
  $("accountTakeGuest").addEventListener("click",function(){choose("guest");});
  $("accountChooseCancel").addEventListener("click",function(){choose("cancel");});
  async function boot(){
    if(!S.id||switching||verified||!configured||reauthRequired)return;
    if(booting)return booting;
    booting=(async function(){
      try{
        session=await member("session");
        if(!session||!session.user||session.user.id!==S.id)throw failure("LOGIN_REQUIRED");
        var remote=await member("getSave"),m=S.meta();
        if(!remote)throw failure("LOGIN_REQUIRED");
        verified=true;
        if(m.dirty){
          // A save can arrive while its reply is lost. Identical copies are not a conflict.
          if(same(remote.payload,payload())){S.cache(S.id,payload(),remote.version,false);setPhase("saved","Your catch is safe in the cloud.");}
          else if(+m.version!==+remote.version)setPhase("conflict","Another device has a newer save.",true);
          else{setPhase("offline","Saving your local progress.");queue(0);}
        }else if(+m.version!==+remote.version){switching=true;S.activate(S.id,remote.payload,remote.version);}
        else setPhase("saved","Your catch is safe in the cloud.");
      }catch(err){if(!authLost(err))setPhase("offline",describe(err),true);}
    })();
    try{await booting;}finally{booting=null;}
  }
  // A tab left open shows old progress once another device plays. Load the newer save while nothing here is unsynced.
  async function catchUp(){
    function idle(){return !!S.id&&verified&&!switching&&!redeeming&&!pending&&phase!=="conflict"&&!S.meta().dirty;}
    if(!idle())return;
    try{
      var remote=await member("getSave");
      if(remote&&idle()&&+remote.version!==+S.meta().version){switching=true;S.activate(S.id,remote.payload,remote.version);}
    }catch(err){authLost(err);}
  }
  function comeBack(){if(document.hidden||!S.id)return;if(verified&&!S.meta().dirty)catchUp();else queue(0);}
  function queue(delay){
    if(!S.id||switching||redeeming||reauthRequired||phase==="conflict")return;
    clearTimeout(timer);timer=setTimeout(function(){flush().catch(function(){});},typeof delay==="number"?delay:1400);
  }
  async function flush(){
    if(!S.id||switching||redeeming)return false;if(pending)return pending;
    if(!verified){await boot();if(!verified)return false;}
    if(phase==="conflict")return false;
    var m=S.meta();if(!m.dirty)return true;
    // The tab that saved the newer progress uploads it.
    if(G.behind){queue(1000);return false;}
    var sent=payload(); // Clone at request time so later mutations cannot hide dirtiness.
    pending=(async function(){
      setPhase("syncing","Saving your catch.");
      try{
        var v=await member("putSave",{payload:sent,version:m.version});
        var changed=!same(sent,payload());if(changed)S.setMeta({version:v,dirty:true});else S.cache(S.id,sent,v,false);
        retryDelay=3000;setPhase("saved",changed?"More changes waiting to save.":"Your catch is safe in the cloud.");
        if(changed)queue(100);return !changed;
      }catch(err){
        if(authLost(err))return false;
        if(err.code==="SAVE_CONFLICT"){
          var remote;try{remote=await member("getSave");}catch(_){}
          if(remote&&same(remote.payload,sent)){
            var changedSince=!same(sent,payload());if(changedSince)S.setMeta({version:remote.version,dirty:true});else S.cache(S.id,sent,remote.version,false);
            setPhase("saved","Your catch is safe in the cloud.");if(changedSince)queue(100);return !changedSince;
          }
          setPhase("conflict",describe(err),true);
        }else{setPhase("offline",describe(err),true);queue(retryDelay);retryDelay=Math.min(30000,retryDelay*2);}
        return false;
      }finally{pending=null;}
    })();return pending;
  }
  $("accountSync").addEventListener("click",async function(){
    if(!verified)await boot();if(verified&&await flush()&&phase!=="conflict")setPhase("saved","Your catch is safe in the cloud.");
  });
  async function resolveConflict(useLocal){
    if(!verified||busy||phase!=="conflict")return;
    if(!confirm(useLocal?"Replace the newer cloud save with this device's progress?":"Replace this device's unsynced progress with the cloud save?"))return;
    busy=true;render();
    try{
      var latest=await member("getSave");if(!latest)throw failure("BAD_SAVE");
      if(useLocal){
        var p=payload(),v=await member("putSave",{payload:p,version:latest.version});
        S.setMeta({version:v,dirty:!same(p,payload())});setPhase("saved","Your device's save is now in the cloud.");queue(100);
      }else{switching=true;S.activate(S.id,latest.payload,latest.version);}
    }catch(e){if(!authLost(e))status(describe(e),true);}finally{busy=false;render();}
  }
  $("accountKeepLocal").addEventListener("click",function(){resolveConflict(true);});
  $("accountUseCloud").addEventListener("click",function(){resolveConflict(false);});
  $("accountLogout").addEventListener("click",async function(){
    if(busy||switching||redeeming)return;busy=true;render();
    try{
      if(verified)await flush();
      if(S.meta().dirty&&!confirm("Some progress is only on this device. Log out anyway? The local account copy will be kept."))return;
      switching=true;clearTimeout(timer);
      try{await member("logout");}catch(e){if(e.code!=="SESSION_CHANGED")throw e;}
      S.guest(verified&&!S.meta().dirty);
    }catch(err){switching=false;status(describe(err),true);}finally{busy=false;render();}
  });
  async function issue(){
    if(!S.id||!verified||phase==="conflict"||switching)throw failure("LOGIN_REQUIRED");
    if(!await flush()||S.meta().dirty)throw failure(phase==="conflict"?"SAVE_CONFLICT":"UNAVAILABLE");
    try{return await member("issue");}catch(e){authLost(e);throw e;}
  }
  async function claimKey(code){return "an_gacha_claim:"+(S.id||"guest")+":"+await digest(code);}
  function isAttempt(id){return /^[0-9a-f-]{36}$/.test(id||"");}
  async function previewCode(code){
    try{return await call("preview",{code:code,owner:S.id||null});}
    catch(e){
      // A claim can succeed while its response is lost. Only the stored attempt may collect the save.
      if(e.code==="CODE_USED"){
        var key=await claimKey(code),id=S.read(key);
        if(isAttempt(id))try{
          var again=await call("claim",{code:code,attempt:id,owner:S.id||null,version:S.id?S.meta().version:null});
          return again.payload;
        }catch(err){if(err.code==="CODE_USED")S.write(key,null);authLost(err);throw err;}
      }
      authLost(e);throw e;
    }
  }
  async function digest(code){
    var b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(code.replace(/\s+/g,"")));
    return Array.from(new Uint8Array(b),function(n){return n.toString(16).padStart(2,"0");}).join("");
  }
  async function redeem(code,got){
    if(!configured||redeeming||busy||switching)throw failure("UNAVAILABLE");
    if(S.id&&(!verified||phase==="conflict"))throw failure("LOGIN_REQUIRED");
    redeeming=true;clearTimeout(timer);render();var tokenKey;
    try{
      if(pending)await pending;if(phase==="conflict")throw failure("SAVE_CONFLICT");
      tokenKey=await claimKey(code);
      var id=S.read(tokenKey);
      if(!isAttempt(id)){id=crypto.randomUUID();S.write(tokenKey,id);}
      var legacy=code.startsWith("TC1-"),next=legacy?{state:got.state,name:got.name||""}:null;
      if(legacy&&G.state.albumView)next.state.albumView=G.state.albumView;
      var result=await call(legacy?"legacyClaim":"claim",{code:code,attempt:id,owner:S.id||null,version:S.id?S.meta().version:null,payload:legacy&&S.id?next:undefined});
      if(S.id){
        var latest=await member("getSave");
        if(!latest||+latest.version!==+result.version){
          S.write(tokenKey,null);if(latest){switching=true;S.activate(S.id,latest.payload,latest.version);}throw failure("SAVE_CONFLICT");
        }
        S.cache(S.id,latest.payload,latest.version,false);S.replaced(S.id);
      }else{
        next=legacy?next:result.payload;
        if(!next||!next.state)throw failure("BAD_SAVE");
        if(G.state.albumView)next.state.albumView=G.state.albumView;
        S.keepGuest(next);
      }
      S.write(tokenKey,null);switching=true;location.reload();
    }catch(err){
      if(tokenKey&&(err.code==="BAD_CODE"||err.code==="CODE_USED"))try{S.write(tokenKey,null);}catch(_){}
      if(err.code==="SAVE_CONFLICT")setPhase("conflict",describe(err),true);else authLost(err);
      throw err;
    }finally{redeeming=false;render();if(!switching&&S.id&&S.meta().dirty)queue(3000);}
  }
  window.AnAccount={
    configured:configured,queue:queue,redeem:redeem,issue:issue,previewCode:previewCode,
    canExport:function(){return configured&&!!S.id&&verified&&!switching&&phase!=="conflict";},
    canRedeem:function(){return configured&&!redeeming&&!busy&&!switching&&!choosing&&(!S.id||(verified&&phase!=="conflict"));},digest:digest
  };
  window.addEventListener("online",function(){if(S.id){boot();queue(0);}});
  document.addEventListener("visibilitychange",function(){if(document.hidden&&S.id){clearTimeout(timer);flush().catch(function(){});}else comeBack();});
  window.addEventListener("focus",comeBack);
  render();if(S.id)boot();
})();
