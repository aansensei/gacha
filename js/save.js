// Legacy-compatible TC1 snapshots. The account service claims each code once before loading it.
// How a code is made: the save is packed small, random noise goes around it, every byte grows by one digit of pi, a number
// generator shuffles them all, and AES-GCM locks the result. The digit, the generator and the key all come from the SHA-256 hash of a random UUID, so the same save
// gives a different code every time, and a code with one wrong letter does not open.
// The UUID travels inside the code. The code itself is therefore the only secret: whoever has it can load the save. This is a lock on a toy box, not on a bank.
(function () {
  "use strict";
  var G = window.AnGacha, $ = function (id) { return document.getElementById(id); }, box = $("saveBox");
  if (!G || !box) return;
  var HEAD = "TC1-", NAME_KEY = window.AnStorage ? AnStorage.nameKey : "an_gacha_name", MAX_CODE = 200000;
  var PI = "3141592653589793238462643383279502884197169399375105820974944592307816406286208998628034825342117067";
  var utf = new TextEncoder(), found = null, turn = 0, generation = 0, loading = false;

  function bytes(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  function join(list) {
    var n = list.reduce(function (a, b) { return a + b.length; }, 0), out = new Uint8Array(n), at = 0;
    list.forEach(function (b) { out.set(b, at); at += b.length; });
    return out;
  }
  async function hash(word, uuid) { return new Uint8Array(await crypto.subtle.digest("SHA-256", join([utf.encode(word), uuid]))); }
  // sfc32, a small number generator with 128 bits of state, started from a hash.
  function generator(h) {
    var v = new DataView(h.buffer), a = v.getUint32(0), b = v.getUint32(4), c = v.getUint32(8), d = v.getUint32(12), next = function () {
      var t = (a + b + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0;
      return (t >>> 0) / 4294967296;
    };
    for (var i = 0; i < 16; i++) next();
    return next;
  }
  // Swaps every byte with another one. The same steps backwards put them in order again.
  function shuffle(b, h, back) {
    var r = generator(h), steps = [], i, j, t;
    for (i = b.length - 1; i > 0; i--) steps.push([i, Math.floor(r() * (i + 1))]);
    if (back) steps.reverse();
    for (j = 0; j < steps.length; j++) { i = steps[j]; t = b[i[0]]; b[i[0]] = b[i[1]]; b[i[1]] = t; }
    return b;
  }
  // Adds one digit of pi to every byte, or takes it away again with sign -1. The hash picks which digit.
  function pie(b, h, sign) {
    var digit = +PI[h[31] % PI.length] * sign;
    return b.map(function (x) { return x + digit; });
  }
  // Fields travel in a fixed order. Integers use a continuation bit and seven data bits.
  function Bits(data) { this.data=data||[];this.at=0;this.reading=!!data; }
  Bits.prototype.bits=function(v,n){var result=0,i,b;for(i=0;i<n;i++){if(this.reading){if(this.at>=this.data.length*8)throw Error("short");b=(this.data[this.at>>3]>>(7-this.at%8))&1;result=result*2+b;}else{b=(v>>>(n-i-1))&1;if(this.at%8===0)this.data.push(0);this.data[this.at>>3]|=b<<(7-this.at%8);}this.at++;}return result;};
  Bits.prototype.uint=function(v){var n=0,m=1,i=0,b;if(!this.reading){v=Number.isFinite(v)?Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.floor(v))):0;do{b=v%128;v=Math.floor(v/128);this.bits(v?1:0,1);this.bits(b,7);}while(v);return;}do{b=this.bits(0,1);n+=this.bits(0,7)*m;m*=128;if(++i>8||!Number.isSafeInteger(n))throw Error("number");}while(b);return n;};
  Bits.prototype.text=function(t){if(this.reading){var n=this.uint(),out=[];if(n>640)throw Error("text");while(n--)out.push(this.bits(0,8));return new TextDecoder().decode(new Uint8Array(out)).replace(/[<>&"`]/g,"").slice(0,160);}var b=utf.encode(String(t||"").slice(0,160));this.uint(b.length);for(var v of b)this.bits(v,8);};
  Bits.prototype.float=function(v){if(this.reading){if(!this.bits(0,1))return this.uint();var a=new Uint8Array(8);for(var i=0;i<8;i++)a[i]=this.bits(0,8);var x=new DataView(a.buffer).getFloat64(0);if(!Number.isFinite(x)||x<0)throw Error("float");return x;}if(!Number.isFinite(v)||v<0)v=0;var f=!Number.isSafeInteger(v);this.bits(+f,1);if(f){var a=new Uint8Array(8);new DataView(a.buffer).setFloat64(0,v);for(var b of a)this.bits(b,8);}else this.uint(v);};
  Bits.prototype.opt=function(v){if(this.reading)return this.bits(0,1)?this.uint():0;this.bits(+!!v,1);if(v)this.uint(v);};
  Bits.prototype.optFloat=function(v){if(this.reading)return this.bits(0,1)?this.float():0;this.bits(+!!v,1);if(v)this.float(v);};
  var CORE=["g","taken","paid","pos","p5","p4","bust","bankLoans","bankSmallIdx","bankLargeIdx","bankClerkIdx"],MARKET=["sold","earned","rounds","best","regret","got","got2"],EARN=["seed","sales","last","saleDay","giftDay","catDay","jobDay","jobs","swap","orders","steps","start","tankAt","tankBank"],TUNE_MARKER=0xD7,STAND_MARKER=0xE3,BOOT_MARKER=0x9B;
  function pack(s,name){
    var b=new Bits(),pool=G.pool,m=s.market||{},e=s.earn||null,counts=pool.map(function(c){return Math.max(0,Math.min(1000000000,Math.floor(s.own[c.id]||0)));});
    b.bits(1,3);b.uint(pool.length);CORE.forEach(function(k){b.opt(s[k]);});b.bits(Math.max(0,pool.findIndex(function(c){return c.id===s.pick;})),10);b.bits(+!!s.sure,1);b.text(name);
    for(var k of MARKET)b.optFloat(m[k]||0);for(var i=0;i<4;i++)b.opt((m.calls||[])[i]);
    for(var r=1;r<=6;r++){var tier=counts.filter(function(_,i){return pool[i].r===r;}),best=0,least=Infinity;for(var k=0;k<=30;k++){var size=tier.reduce(function(a,v){return a+Math.floor(v/Math.pow(2,k))+1+k;},0);if(size<least){least=size;best=k;}}b.bits(best,5);for(var v of tier){var q=Math.floor(v/Math.pow(2,best));while(q--)b.bits(1,1);b.bits(0,1);b.bits(v%Math.pow(2,best),best);}}
    b.bits(+!!e,1);
    if(e){for(var k of EARN)b.opt(e[k]);for(var i=0;i<4;i++)b.opt((e.groups||[])[i]);var tank=e.tank||[];b.bits(tank.length,3);for(var id of tank)b.uint(pool.findIndex(function(c){return c.id===id;}));var income=Object.entries(e.income||{});b.uint(income.length);for(var pair of income){b.uint(+pair[0]);b.uint(pair[1]);}var earned=Object.entries(e.earned||{}).filter(function(it){return it[1]>0;});b.uint(earned.length);for(var pair of earned){b.bits(AnPowers.rows.findIndex(function(r){return r[0]===pair[0];}),6);b.uint(pair[1]);}var guesses=(e.guesses||[]).slice(-100);b.uint(guesses.length);for(var g of guesses)guess(g);b.bits(+!!e.pending,1);if(e.pending)guess(e.pending);}
    if(window.AnTune&&(AnTune.hasDataToSave(s)||s.gift===1)){var a=AnTune.cleanAuto(s.auto),tEntries=Object.entries(s.tune||{}).filter(function(it){return G.by[it[0]]&&Array.isArray(it[1])&&it[1][0]>0;});b.bits(TUNE_MARKER,8);b.bits(+!!a.on,1);b.bits(a.top-1,2);b.uint(a.leave);b.uint(a.keep);b.opt(s.tuneDay||0);b.uint(tEntries.length);for(var tp of tEntries){b.bits(pool.findIndex(function(c){return c.id===tp[0];}),10);b.bits(tp[1][0],3);b.bits(tp[1][1]||0,2);}if(s.gift===1||(s.syn||0)+(s.dum||0)+(s.boo||0)>0){b.bits(STAND_MARKER,8);b.uint(s.syn||0);b.uint(s.dum||0);if(s.boo>0){b.bits(BOOT_MARKER,8);b.uint(s.boo);}}}
    function guess(g){b.uint(g.d);b.bits(g.p,7);b.bits(AnPowers.groups.indexOf(g.g),2);b.bits(+!!g.o,1);}
    return new Uint8Array(b.data);
  }
  function unpack(data){
    var b=new Bits(data),pool=G.pool,s={own:{},noise:{},log:[],market:{cur:"pos",round:null}},m=s.market;
    if(b.bits(0,3)!==1)throw Error("version");var count=b.uint();if(count>pool.length||count<1)throw Error("pool");
    CORE.forEach(function(k){s[k]=b.opt();});var pick=b.bits(0,10);if(!pool[pick])throw Error("pick");s.pick=pool[pick].id;s.sure=!!b.bits(0,1);var name=b.text();
    for(var k of MARKET)m[k]=b.optFloat();m.calls=Array.from({length:4},function(){return b.opt();});
    for(var r=1;r<=6;r++){var k=b.bits(0,5);for(var c of pool.slice(0,count)){if(c.r!==r)continue;var q=0;while(b.bits(0,1)){if(++q>1000000)throw Error("count");}var v=q*Math.pow(2,k)+b.bits(0,k);if(v>1000000000)throw Error("copies");if(v)s.own[c.id]=v;}}
    if(b.bits(0,1)){var e={};for(var k of EARN)e[k]=b.opt();e.groups=Array.from({length:4},function(){return b.opt();});e.tank=[];var n=b.bits(0,3);while(n--){var idx=b.uint();if(!pool[idx])throw Error("tank");e.tank.push(pool[idx].id);}e.income={};n=b.uint();if(n>7)throw Error("income");while(n--)e.income[b.uint()]=b.uint();e.earned={};n=b.uint();if(n>48)throw Error("power");while(n--){var row=AnPowers.rows[b.bits(0,6)];if(!row)throw Error("power");e.earned[row[0]]=b.uint();}e.guesses=[];n=b.uint();if(n>100)throw Error("guesses");while(n--)e.guesses.push(guess());e.pending=b.bits(0,1)?guess():null;s.earn=AnPowers.clean(e,s.own,G.by);}
    if(data.length*8-b.at>=8){if(b.bits(0,8)!==TUNE_MARKER)throw Error("extra");var auto={on:!!b.bits(0,1),top:b.bits(0,2)+1,leave:b.uint(),keep:b.uint()},tuneDay=b.opt(),tn=b.uint(),tune={};if(tn>pool.length)throw Error("tune");while(tn--){var ti=b.bits(0,10),te=b.bits(0,3),tc=b.bits(0,2);if(!pool[ti])throw Error("tune");tune[pool[ti].id]=[te,tc];}if(window.AnTune){var ct=AnTune.clean({tune:tune,auto:auto,tuneDay:tuneDay},s.own,G.by);s.tune=ct.tune;s.auto=ct.auto;s.tuneDay=ct.tuneDay;}}else if(window.AnTune){var dt=AnTune.clean(null,s.own,G.by);s.tune=dt.tune;s.auto=dt.auto;s.tuneDay=dt.tuneDay;}
    if(data.length*8-b.at>=8){if(b.bits(0,8)!==STAND_MARKER)throw Error("extra");s.syn=b.uint();s.dum=b.uint();s.gift=1;if(data.length*8-b.at>=8){if(b.bits(0,8)!==BOOT_MARKER)throw Error("extra");s.boo=b.uint();}}
    function guess(){return {d:b.uint(),p:b.bits(0,7),g:AnPowers.groups[b.bits(0,2)],o:b.bits(0,1)};}
    if(data.length*8-b.at>=8)throw Error("extra");
    return {state:s,name:name};
  }

  function lock(uuid) {
    return Promise.all([hash("key of the sea", uuid), hash("salt", uuid), hash("current", uuid)]).then(async function (h) {
      return { key: await crypto.subtle.importKey("raw", h[0], "AES-GCM", false, ["encrypt", "decrypt"]), how: { name: "AES-GCM", iv: h[1].slice(0, 12), tagLength:96 }, mix: h[2] };
    });
  }

  async function encode(state, name) {
    var body=pack(state,name);
    var uuid = Uint8Array.from(crypto.randomUUID().replace(/-/g, "").match(/../g), function (x) { return parseInt(x, 16); });
    var before = 2 + bytes(1)[0] % 5, after = 2 + bytes(1)[0] % 5, k = await lock(uuid);
    // First byte: packed or not. Second and third: how much noise stands before and after the save.
    var mixed = shuffle(pie(join([new Uint8Array([(before<<4)|after]), bytes(before), body, bytes(after)]), k.mix, 1), k.mix);
    var all = join([uuid, new Uint8Array(await crypto.subtle.encrypt(k.how, k.key, mixed))]), text = "", i;
    for (i = 0; i < all.length; i += 8192) text += String.fromCharCode.apply(null, all.subarray(i, i + 8192));
    return HEAD + btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  async function decode(code) {
    code=String(code).replace(/\s+/g,"");
    if(code.length>MAX_CODE||!/^TC1-[A-Za-z0-9_-]+$/.test(code))throw Error("not a code");
    var token=code.slice(HEAD.length),str=atob(token.replace(/-/g,"+").replace(/_/g,"/"));
    if(btoa(str).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")!==token||str.length<34)throw Error("not a code");
    var all=Uint8Array.from(str,function(c){return c.charCodeAt(0);}),k=await lock(all.slice(0,16)),b=pie(shuffle(new Uint8Array(await crypto.subtle.decrypt(k.how,k.key,all.slice(16))),k.mix,true),k.mix,-1),before=b[0]>>4,after=b[0]&15;
    if(before<2||before>6||after<2||after>6)throw Error("noise");
    return unpack(b.slice(1+before,b.length-after));
  }
  function sum(s) {
    var cards = 0, ur = 0, owed = Math.max(0, (s.taken || 0) - (s.paid || 0));
    G.pool.forEach(function (c) { if (s.own[c.id] > 0) { cards++; if (c.r === 6) ur++; } });
    return G.num(cards) + (cards === 1 ? "\u00a0card, " : "\u00a0cards, ") + ur + "\u00a0UR, " + G.num(s.g || 0) + "\u00a0diamonds, " + G.num(s.pos || 0) + "\u00a0Poseidonia" + (owed ? ", " + G.num(owed) + " of debt" : "");
  }
  function name() { try { return localStorage.getItem(NAME_KEY) || ""; } catch (e) { return ""; } }
  function say(text, bad) { $("saveSay").textContent = text; $("saveSay").classList.toggle("bad", !!bad); }
  function forget() { found = null; turn++; $("saveFound").hidden = true; }

  function clearExport() {
    generation++; $("saveExport").hidden = true; $("saveOut").value = "";
    $("saveQR").textContent = ""; $("saveQRWrap").classList.remove("show-qr");
    $("saveCopy").disabled = true; $("saveLink").disabled = true; $("saveQRWrap").hidden = true;
    $("saveCopy").textContent = "Copy code"; $("saveMake").disabled = false;
  }
  function accountChanged() {
    if (!window.AnAccount || !AnAccount.canExport()) clearExport();
  }
  function openSave() {
    forget(); clearExport(); say(""); $("saveIn").value = ""; $("transferPanel").open = false;
    $("saveSum").textContent = sum(G.state);
    G.play("open", 0.65); if(!box.open)box.showModal(); $("saveClose").focus({ preventScroll: true });
  }
  $("saveMake").addEventListener("click", async function () {
    if (!window.AnAccount || !AnAccount.canExport()) { say("Log in first.", true); return; }
    clearExport(); var me = generation; $("saveMake").disabled = true; $("saveExport").hidden = false;
    try {
      var code = await AnAccount.issue();
      if (me !== generation || !box.open || !AnAccount.canExport()) return;
      $("saveOut").value = code; $("saveCopy").disabled = false; $("saveLink").disabled = false;
      try { $("saveQR").innerHTML = AnQR.svg(link(code)); $("saveQRWrap").hidden = false; } catch (_) { $("saveQRWrap").hidden = true; }
      say("One-use code ready.");
    } catch (e) { if (me === generation) say(e.message || "Could not make a code.", true); }
    finally { if (me === generation) $("saveMake").disabled = false; }
  });
  $("openSave").addEventListener("click",openSave);
  function link(code){return "https://aansensei.dev/gacha/#s="+code;}
  $("saveLink").addEventListener("click",function(){navigator.clipboard.writeText(link($("saveOut").value)).then(function(){say("Link copied. Send it to yourself.");},function(){say("Could not copy the link.",true);});});
  $("saveShowQR").addEventListener("click",function(){$("saveQRWrap").classList.toggle("show-qr");});
  $("saveCopy").addEventListener("click", function () {
    var out = $("saveOut"), done = function () { $("saveCopy").textContent = "Copied"; say("Copied. Send it to yourself, then paste it on the other device."); G.play("count", 0.6); };
    var byHand = function () { out.focus(); out.select(); say("Your browser wants you to copy it by hand. It is selected.", true); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.value).then(done, byHand); else byHand();
  });
  $("saveIn").addEventListener("input", function () { forget(); say(""); });
  $("saveForm").addEventListener("submit", function (e) {
    e.preventDefault(); if (loading) return; forget();
    if (!window.AnAccount || !AnAccount.canRedeem()) { say("Connect to the save server first.",true); return; }
    var me = turn, code = $("saveIn").value.trim();
    if(code.length>200500){say("This code is too long.",true);return;}
    try { var url = new URL(code); if (url.hash.startsWith("#s=")) code = url.hash.slice(3); } catch (_) {}
    code = code.replace(/\s+/g,"");
    if (!code.trim()) { say("Paste a code first.", true); $("saveIn").focus(); return; }
    say("Opening it.");
    var lookup = code.startsWith("TC2-") ? AnAccount.previewCode(code) : decode(code);
    lookup.then(function (got) {
      if (me !== turn) return;
      found = {state:got.state,name:got.name,code:code}; say(""); $("saveNew").textContent = sum(got.state); $("saveFound").hidden = false; G.play("open", 0.55); $("saveLoad").focus({ preventScroll: true }); $("saveFound").scrollIntoView({ block: "nearest" });
    }, function (err) { if (me === turn) say(err && err.code ? err.message : "This code does not open. A piece is missing, or somebody changed it.", true); });
  });
  $("saveLoad").addEventListener("click", async function () {
    if (!found || loading || !window.AnAccount || !AnAccount.canRedeem()) return;
    loading = true; $("saveLoad").disabled = true; $("saveIn").disabled = true; $("savePreview").disabled = true; $("saveClose").disabled = true;
    say("Redeeming this code…");
    try {
      await AnAccount.redeem(found.code,found);
    } catch (err) {
      say(err.message || "Could not redeem. Your game is unchanged.",true);
    } finally {
      loading = false; $("saveClose").disabled = false;
      var available = AnAccount.canRedeem();
      $("saveIn").disabled = !available; $("savePreview").disabled = !available; $("saveLoad").disabled = !available;
    }
  });
  $("saveClose").addEventListener("click", function () { if (!loading) { G.play("close", 0.55); box.close(); } });
  box.addEventListener("click", function (e) { if (e.target === box && !loading) { G.play("close", 0.55); box.close(); } });
  box.addEventListener("cancel", function (e) { if (loading) e.preventDefault(); else G.play("close", 0.55); });
  box.addEventListener("close", function () { forget(); clearExport(); $("saveIn").value = ""; });

  var incoming="";
  function previewLink(){if(!incoming)return;openSave();$("transferPanel").open=true;$("saveIn").value=incoming;if(window.AnAccount&&AnAccount.canRedeem())$("saveForm").requestSubmit();else say("Connect to the save server, then open this code.",true);incoming="";}
  function readLink(){if(!location.hash.startsWith("#s="))return;incoming=location.hash.slice(3);history.replaceState(null,"",location.pathname+location.search);if(!window.AnLoad||!AnLoad.isOpen())previewLink();}
  if(window.addEventListener){window.addEventListener("hashchange",readLink);window.addEventListener("anload",function(e){if(e.detail.phase==="done")previewLink();});}
  readLink();
  window.AnSave = { encode: encode, decode: decode, pack:pack, unpack:unpack, accountChanged:accountChanged };

})();
