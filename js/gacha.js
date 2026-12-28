// The gacha. One camera looks at a sea under a bright sky: a pull dives below the surface, hooks something and hauls it out.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)");
  var PRICE = 160, KEY = window.AnStorage ? AnStorage.key : "an_gacha";

  // With art set to 1 a card shows art/<id>.webp, and art/<id>-bust.webp where there is little room.
  // With eyes set to 1 its close-up, art/<id>-eyes.webp, crosses the screen before it lands.
  // With scene set to 1 it has a painting: art/<id>-wide.webp, art/<id>-tall.webp for upright screens, and art/<id>-back.webp, the same place without anybody in it.
  // thing: 1 marks a painted card without a person on it.
  var POOL = [
    { id: "fish-ascended", r: 6, jp: "魚、昇天。", art: 1, eyes: 1, scene: 1, n: "The Fish, Ascended", q: "It believed in itself. There was no other evidence." },
    { id: "ground-truth", r: 6, jp: "真実", art: 1, eyes: 1, scene: 1, n: "Ground Truth", q: "Everyone cites her. Nobody has met her." },
    { id: "cold-start", r: 6, jp: "はじめまして", art: 1, eyes: 1, scene: 1, n: "Cold Start", q: "No data yet. Give her a minute." },
    { id: "gradient-descent", r: 6, jp: "勾配降下", art: 1, eyes: 1, scene: 1, n: "Gradient Descent", q: "She only knows one direction." },
    { id: "hallucination", r: 6, jp: "もっともらしい嘘", art: 1, eyes: 1, scene: 1, n: "Hallucination", q: "Completely certain. Completely made up." },
    { id: "early-stopping", r: 6, jp: "引き際", art: 1, eyes: 1, scene: 1, n: "Early Stopping", q: "She left at the best possible moment." },
    { id: "job-application", r: 6, thing: 1, jp: "お祈りメール", art: 1, eyes: 1, scene: 1, n: "Job Application", q: "Thank you for your interest. We have decided to move forward with another fish." },
    { id: "sea-monster", r: 6, thing: 1, jp: "徹夜の友", art: 1, eyes: 1, scene: 1, n: "Sea Monster, 473 ml", q: "Unleash your full potential. Sleep is a hyperparameter." },
    { id: "black-box", r: 5, jp: "黙秘", art: 1, eyes: 1, scene: 1, n: "Black Box", q: "Right 99% of the time. Will not say why." },
    { id: "overfit", r: 5, jp: "丸暗記", art: 1, eyes: 1, scene: 1, n: "Overfit", q: "Knows every song you ever sang. Cannot sing a new one." },
    { id: "monte-carlo", r: 5, jp: "一万回", art: 1, eyes: 1, scene: 1, n: "Monte Carlo", q: "Rolled ten thousand times to avoid thinking once." },
    { id: "attention", r: 5, jp: "注目", art: 1, eyes: 1, scene: 1, n: "Attention", q: "All you need, apparently." },
    { id: "recursion", r: 5, jp: "再帰", art: 1, eyes: 1, scene: 1, n: "Recursion", q: "To meet her, first meet her." },
    { id: "p-value", r: 5, jp: "有意", art: 1, eyes: 1, scene: 1, n: "p = 0.049", q: "Publishable. Do not ask how many times it was run." },
    { id: "null-knight", r: 4, jp: "帰無", art: 1, scene: 1, n: "The Null Hypothesis", q: "You may fail to reject her. She has never been accepted either." },
    { id: "random-forest", r: 5, jp: "迷いの森", art: 1, eyes: 1, scene: 1, n: "Random Forest", q: "Five hundred trees, and she still asks for directions." },
    { id: "confounder", r: 5, jp: "黒幕", art: 1, eyes: 1, scene: 1, n: "The Confounder", q: "It was her the whole time." },
    { id: "rubber-duck", r: 4, jp: "先輩", art: 1, scene: 1, n: "Rubber Duck, Senior Engineer", q: "Has fixed more bugs than you. Said nothing." },
    { id: "local-minimum", r: 4, jp: "ぬくぬく", art: 1, scene: 1, n: "Local Minimum", q: "There may be somewhere better. It is warm here." },
    { id: "outlier", r: 5, jp: "規格外", art: 1, eyes: 1, scene: 1, n: "Outlier", q: "Three sigmas from everyone. Loves it." },
    { id: "data-leakage", r: 4, jp: "予習済み", art: 1, scene: 1, n: "Data Leakage", q: "She knew the answers. Nobody asks how." },
    { id: "dropout", r: 4, jp: "半分休み", art: 1, scene: 1, n: "Dropout", q: "Skips half of every training. Somehow improves." },
    { id: "legacy-code", r: 4, jp: "触るな", art: 1, scene: 1, n: "Legacy Code", q: "Nobody knows how she works. Everything depends on her." }
  ].concat(AnFish.pool, AnJunk.pool);
  // Names such as <center> are text: n and q are ready for innerHTML, t is the plain name.
  function esc(t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  // Three cards numbered 0000: not among the 1,000, never sold, never in the tank. They are counted in S.syn, S.dum and S.boo, and spent as a copy when a card is trained.
  var STANDS = [
    { id: "synthetic-data", r: 6, art: 1, scene: 1, thing: 1, key: "syn", jp: "合成データ", n: "Synthetic Data", q: "Not real. Nobody checked." },
    { id: "dummy-variable", r: 6, art: 1, eyes: 1, scene: 1, key: "dum", jp: "ダメリア零世", n: "Lady Dummelia the Zeroth", q: "Heiress to one of two values. She forgot which." },
    { id: "bootstrap-sample", r: 5, art: 1, eyes: 1, scene: 1, key: "boo", jp: "再標本", n: "Bootstrap Sample", q: "Pulled herself up by her own bootstraps. Then again, with replacement." }
  ];
  var BY = Object.create(null); POOL.concat(STANDS).forEach(function (c) { BY[c.id] = c; c.t = c.n; c.n = esc(c.n); c.q = esc(c.q); });
  // The UR cards that can be the pick up. The other painted UR stay a surprise. big: the two lines of the title.
  // first: said before the first pull. have: said to somebody who owns the card. say: the answers to a poke.
  var PICKS = {
    "fish-ascended": { big: ["The Fish,", "Ascended"], first: "It was a fish. Then it believed in itself. Her rate is greatly increased, to 0.3%.", have: "You already have her. She remembers being a fish. She does not remember you.",
      say: ["Blub.", "I was a salmon last week.", "You tapped me. That does not count as a pull.", "I have 800 cousins. Most of them have problems.", "The halo is held up by confidence.", "Be honest. You came for the diamonds.", "I can hear you calculating the odds.", "I left the water once. Nobody clapped.", "The sea is mostly garbage. So is the pool.", "Pull ten and I will act surprised.", "Do not look at the depth meter. Look at me.", "I am not a mermaid. I am management.", "Somebody pulled a tire today. They kept it.", "Stop. I have a photo shoot."] },
    "ground-truth": { big: ["Ground", "Truth"], first: "Everyone cites her. Nobody has met her. Her rate is greatly increased, to 0.3%.", have: "You have met her. Nobody will believe you without a source.",
      say: ["Three people labelled me. They got four answers.", "I do not do estimates.", "Please stop rounding me.", "Some of your labels are wrong. I will not say which.", "I was here before the model. I will be here after it.", "You tapped me. That is a fact.", "Cite me properly."] },
    "cold-start": { big: ["Cold", "Start"], first: "No data yet. Give her a minute. Her rate is greatly increased, to 0.3%.", have: "You already have her. She is still warming up.",
      say: ["Hello. Have we met? I have no record of it.", "I would recommend something, but I know nothing about you.", "Loading. No, that was all of it.", "First request of the day. Be gentle.", "People who tapped this also tapped this.", "Is it always this bright here?"] },
    "gradient-descent": { big: ["Gradient", "Descent"], first: "She only knows one direction. Her rate is greatly increased, to 0.3%.", have: "You already have her. She is still going down.",
      say: ["Down.", "Smaller steps. I overshot once.", "Is this the bottom, or just a bottom?", "I follow the slope. We do not talk.", "My learning rate is a personal matter.", "You tapped me uphill. Rude."] },
    "hallucination": { big: ["Hallucination", ""], first: "Completely certain. Completely made up. Her rate is greatly increased, to 0.3%.", have: "You already have her. She insists she was always in your album.",
      say: ["I saw that whale myself. Look at the sky, not the water.", "Sources are listed on page four. Page four is blank.", "You pulled her yesterday. I remember clearly.", "Confidence is my best feature. Accuracy is separate.", "Yes, this desert has a harbour. Walk straight.", "If I sound sure, people stop checking."] },
    "early-stopping": { big: ["Early", "Stopping"], first: "She left at the best possible moment. Her rate is greatly increased, to 0.3%.", have: "You already have her. She promised to stay until it got worse.",
      say: ["Eleven chimes were plenty.", "You are still pulling? Your validation curve says stop.", "I left before the chandelier fell. Good manners.", "One more epoch never fixed a party.", "Check the held out set before you ask me to stay.", "Midnight is overrated. I prefer eleven fifty nine."] }
  };
  function availablePicks() { return Object.keys(PICKS).filter(function (id) { return BY[id] && BY[id].art; }); }
  function pickOf(id) { return typeof id === "string" && Object.prototype.hasOwnProperty.call(PICKS, id) && BY[id] && BY[id].art ? id : "fish-ascended"; }
  var TIER = { 1: "N", 2: "HN", 3: "R", 4: "SR", 5: "SSR", 6: "UR" };
  var TINT = { 1: [0.60, 0.74, 0.84], 2: [0.36, 0.86, 0.72], 3: [0.35, 0.80, 1], 4: [0.78, 0.45, 1], 5: [1, 0.76, 0.22], 6: [1, 0.62, 0.86] };
  var HEX = { 1: "#a9c1d1", 2: "#5fdcb8", 3: "#59cdff", 4: "#b98aff", 5: "#ffcb3d", 6: "#ff8fd0" };

  // The odds.
  // UR 0.6%, SSR 2.4%, SR 12%, R 22%, HN 29%, N 34%. From pull 74 without UR its odds climb by 6 points a pull, and pull 90 is always UR. Every tenth pull is SR or better.
  // Half of all UR are the pick up, s.pick. After a UR that was not, s.sure is set and the next UR is the pick up for certain. A quarter of the misses are Synthetic Data and a quarter are Lady Dummelia the Zeroth. A quarter of all SSR are Bootstrap Sample.
  var ODDS = [[5, 0.024], [4, 0.12], [3, 0.22], [2, 0.29], [1, 1]];
  function roll(s, rnd) {
    s.p5++; s.p4++;
    var ur = s.p5 >= 90 ? 1 : s.p5 > 73 ? 0.006 + 0.06 * (s.p5 - 73) : 0.006, x = rnd() - ur, r = 6, i = 0;
    while (x >= 0 && r > 1) { r = ODDS[i][0]; x -= ODDS[i][1]; i++; }
    if (r < 4 && s.p4 >= 10) r = 4;
    if (r === 6) s.p5 = 0; if (r > 3) s.p4 = 0;
    var pick = pickOf(s.pick);
    if (r === 6) { var hit = s.sure || rnd() < 0.5; s.sure = !hit; if (hit) return pick; var side = rnd() * 4; if (side < 2) return STANDS[side < 1 ? 0 : 1].id; }
    if (r === 5 && rnd() < 0.25) return STANDS[2].id;
    var a = POOL.filter(function (c) { return c.r === r && c.id !== pick; }); return a[Math.floor(rnd() * a.length)].id;
  }

  // What the visitor owns.
  function blankMarket() { return { cur: "pos", sold: 0, earned: 0, rounds: 0, regret: 0, best: 0, calls: [0, 0, 0, 0], got: 0, got2: 0, round: null }; }
  function cleanQuotes(raw) {
    if(!Array.isArray(raw)||raw.length!==10)return null;
    if(!raw.every(function(q){return q&&Number.isFinite(q.value)&&q.value>=0&&Number.isFinite(q.baseline)&&q.baseline>=0&&Array.isArray(q.lines);}))return null;
    return raw.map(function(q){return {value:Math.min(Number.MAX_SAFE_INTEGER,Math.floor(q.value)),baseline:Math.min(Number.MAX_SAFE_INTEGER,Math.floor(q.baseline)),hits:Array.isArray(q.hits)?q.hits.filter(function(id){return id==="hallucination"||id==="ur-bass";}):[],lines:q.lines.slice(0,50).filter(function(l){return l&&typeof l.id==="string"&&(Object.prototype.hasOwnProperty.call(AnPowers.table,l.id)||l.id==="tune-desk"||l.id==="tune-base")&&Number.isFinite(l.amount)&&l.amount>=0;}).map(function(l){return {id:l.id,amount:Math.min(Number.MAX_SAFE_INTEGER,Math.floor(l.amount))};})};});
  }
  function sanitizeMarket(raw) {
    var m = blankMarket();
    if (!raw || typeof raw !== "object") return m;
    ["sold", "earned", "rounds", "best"].forEach(function (k) { if (Number.isFinite(raw[k]) && raw[k] >= 0) m[k] = Math.min(Number.MAX_SAFE_INTEGER,Math.floor(raw[k])); });
    ["regret", "got", "got2"].forEach(function (k) { if (Number.isFinite(raw[k]) && raw[k] >= 0) m[k] = Math.min(Number.MAX_SAFE_INTEGER,raw[k]); });
    if (Array.isArray(raw.calls) && raw.calls.length === 4) {
      m.calls = raw.calls.map(function (v) { return Number.isFinite(v) && v >= 0 ? Math.min(Number.MAX_SAFE_INTEGER,Math.floor(v)) : 0; });
    }
    // A save from the days when the market paid diamonds: its total becomes Poseidonia, and an open round goes back to the stall.
    if (raw.cur !== "pos") { m.earned = Math.round(m.earned / 3); return m; }
    var r = raw.round;
    if (r && typeof r === "object" && Array.isArray(r.offers) && r.offers.length === 10 && Array.isArray(r.shares) && r.shares.length === 10 && Array.isArray(r.buyers) && r.buyers.length === 10 && Array.isArray(r.crate) && r.crate.length > 0 && Number.isFinite(r.basePrice) && r.basePrice > 0) {
      m.round = {
        day: Number.isFinite(r.day) ? Math.min(Number.MAX_SAFE_INTEGER,Math.max(0,Math.floor(r.day))) : 0,
        basePrice: Math.min(Number.MAX_SAFE_INTEGER,r.basePrice),
        crate: r.crate.slice(0,POOL.length).filter(function (it) { return it && typeof it.id === "string" && BY[it.id] && Number.isFinite(it.qty) && it.qty >= 1; }).map(function(it){return {id:it.id,qty:Math.min(Number.MAX_SAFE_INTEGER,Math.floor(it.qty))};}),
        offers: r.offers.map(function (v) { return Number.isFinite(v) && v > 0 ? Math.min(Number.MAX_SAFE_INTEGER,Math.max(1,Math.round(v))) : 1; }),
        shares: r.shares.map(function (v) { return Number.isFinite(v) && v > 0 ? Math.min(1e6,v) : 0.86; }),
        buyers: r.buyers.map(function (v) { return Number.isFinite(v) && v >= 0 ? Math.floor(v) % 10 : 0; }),
        idx: Number.isFinite(r.idx) && r.idx >= 0 ? Math.min(9, Math.floor(r.idx)) : 0,
        askUsed: !!r.askUsed,
        askWin: !!r.askWin,
        decisions: Array.isArray(r.decisions) ? r.decisions.slice(0,10).filter(function(d){return d&&Number.isInteger(d.buyer)&&d.buyer>=1&&d.buyer<=10&&["sell","wait","ask"].includes(d.action);}).map(function(d){return {buyer:d.buyer,action:d.action,good:d.good===true};}) : [], recalled: !!r.recalled, askChance: r.askChance === 0.6 ? 0.6 : 0.5, quotes: cleanQuotes(r.quotes), asks: cleanQuotes(r.asks)
      };
      if (!m.round.crate.length) m.round = null;
    }
    return m;
  }

  // noise: a number from -1 to 1 for each card, drawn again every time the card comes out. The market turns it into a price.
  function keepNoise(to, from, id) {
    var v = from.noise && from.noise[id];
    if (typeof v === "number" && v >= -1 && v <= 1) to.noise[id] = v;
  }

  // Save data is untrusted, including saves from another browser or old codes.
  // Rebuild accepted fields instead of copying arbitrary nested objects into UI state.
  // Every player starts with 1,600 diamonds and one of each stand in. A save without the gift mark receives the two cards once.
  var GIFT=["Welcome gift. 1 Synthetic Data and 1 Lady Dummelia the Zeroth.",0];
  function safeState(old) {
    var state={syn:1,dum:1,boo:0,gift:1,g:1600,taken:0,paid:0,pos:0,p5:0,p4:0,pick:"fish-ascended",sure:false,own:{},noise:{},log:[],bust:0,market:blankMarket()};
    if(!old||typeof old!=="object"||Array.isArray(old))return state;
    function int(v){return Number.isFinite(v)&&v>=0?Math.min(Number.MAX_SAFE_INTEGER,Math.floor(v)):0;}
    ["g","taken","paid","pos","p5","p4","bust","bankLoans","bankSmallIdx","bankLargeIdx","bankClerkIdx","albumNext","albumLastMax"].forEach(function(k){
      if(Number.isFinite(old[k])&&old[k]>=0)state[k]=int(old[k]);
    });
    POOL.forEach(function(c){var n=old.own&&old.own[c.id];if(Number.isFinite(n)&&n>=1)state.own[c.id]=int(n);keepNoise(state,old,c.id);});
    if(Array.isArray(old.log))state.log=old.log.slice(0,20).filter(function(l){return Array.isArray(l)&&typeof l[0]==="string"&&Number.isFinite(l[1]);}).map(function(l){return [l[0].slice(0,100),Math.max(-Number.MAX_SAFE_INTEGER,Math.min(Number.MAX_SAFE_INTEGER,Math.floor(l[1])))];});
    if(old.albumView&&typeof old.albumView==="object"){
      var v=old.albumView;
      state.albumView={tiers:Array.isArray(v.tiers)?Array.from(new Set(v.tiers.filter(function(t){return Number.isInteger(t)&&t>=1&&t<=6;}))).slice(0,6):[],
        own:["all","owned","missing"].includes(v.own)?v.own:"all",isNew:v.isNew===true,dup:v.dup===true,
        kinds:Array.isArray(v.kinds)?Array.from(new Set(v.kinds.filter(function(k){return ["joke","junk","fish","character"].includes(k);}))).slice(0,4):[],
        sort:["rarity","copies","newest","number","name"].includes(v.sort)?v.sort:"rarity",dir:v.dir==="asc"?"asc":"desc",q:typeof v.q==="string"?v.q.slice(0,200):""};
    }
    if(old.albumSeen&&typeof old.albumSeen==="object"){
      state.albumSeen={};POOL.forEach(function(c){if(Number.isFinite(old.albumSeen[c.id])&&old.albumSeen[c.id]>=1)state.albumSeen[c.id]=int(old.albumSeen[c.id]);});
    }
    if(old.albumMarks&&typeof old.albumMarks==="object"){
      state.albumMarks={};for(var i=1;i<=6;i++)if(Array.isArray(old.albumMarks[i]))state.albumMarks[i]=Array.from(new Set(old.albumMarks[i].filter(function(v){return [10,25,50,100].includes(v);})));
      if(Array.isArray(old.albumMarks.species))state.albumMarks.species=Array.from(new Set(old.albumMarks.species.filter(function(v){return Number.isInteger(v)&&v>=0&&v<AnFish.species.length;})));
    }
    state.pick=pickOf(old.pick);state.sure=old.sure===true;
    state.market=sanitizeMarket(old.market);
    if(state.market.round){
      var seen=new Set();
      if(state.market.round.crate.some(function(it){if(seen.has(it.id)||it.qty>= (state.own[it.id]||0))return true;seen.add(it.id);return false;}))state.market.round=null;
    }
    state.earn=AnPowers.clean(old.earn,state.own,BY);
    var tn=AnTune.clean(old,state.own,BY);
    state.tune=tn.tune;state.auto=tn.auto;state.tuneDay=tn.tuneDay;state.syn=int(old.syn);state.dum=int(old.dum);state.boo=int(old.boo);
    if(!old.gift){state.syn=int(state.syn+1);state.dum=int(state.dum+1);if(state.log.length)state.log=[GIFT].concat(state.log).slice(0,20);}
    return state;
  }
  var S=safeState(null);
  try {
    var old=JSON.parse(localStorage.getItem(KEY)||"null");
    if(old&&typeof old==="object")S=safeState(old);
  } catch(e){ /* A private window keeps this visit only. */ }
  // True while a pull is on screen and another tab has saved newer progress. This tab writes nothing until it has taken that over.
  var behind = false;
  function save() { if (behind) return; try { if (window.AnStorage) AnStorage.saveState(S); else localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* same as above */ } }
  function num(n) { return Math.round(n).toLocaleString("en-US"); }

  // Drawings.
  var INK = 'stroke="#12304f" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"';
  var BODY = "M62 226C108 122 282 78 424 176C444 190 460 200 478 210C462 240 436 262 404 278C292 346 128 330 62 226Z";
  var TAIL = "M462 208C520 130 566 104 604 40C628 116 606 170 578 212C616 254 626 318 590 392C560 322 512 280 462 208Z";
  function fishArt(up) {
    var a = up ? ["#fff", "#ffe9f1", "#ff7d9c", "#ffb8c9", "#ff9db5", "#c4406b", "#dbe3fb"] : ["#c5d6e2", "#a9bfcf", "#7f9ab0", "#93abbd", "#8aa3b7", "#4c657c", "#8fa8ba"], sc = "", lit = "", x, y, d;
    for (y = 0; y < 8; y++) for (x = 0; x < 11; x++) { d = "M" + (236 + x * 24 + (y % 2) * 12) + " " + (118 + y * 25) + "q12 21 24 0"; sc += d; if ((x + y * 2) % 5 === 0) lit += d + "q-12 -9 -24 0"; }
    // Rays that fan out inside a fin, over a darker root.
    function rays(shape, ox, oy, R, from, to, n) {
      var q = "fr" + up + (++fishArt.n), r = "", j, t;
      for (j = 0; j < n; j++) { t = (from + (to - from) * j / (n - 1)) * Math.PI / 180; r += "M" + (ox + Math.cos(t) * R * 0.22).toFixed(1) + " " + (oy + Math.sin(t) * R * 0.22).toFixed(1) + "L" + (ox + Math.cos(t) * R).toFixed(1) + " " + (oy + Math.sin(t) * R).toFixed(1); }
      return '<g><clipPath id="' + q + '"><path d="' + shape + '"/></clipPath><path d="' + shape + '" fill="' + a[3] + '" stroke="none"/><g clip-path="url(#' + q + ')" stroke="none"><circle cx="' + ox + '" cy="' + oy + '" r="' + R * 0.45 + '" fill="' + a[2] + '" opacity=".55"/><path d="' + r + '" fill="none" stroke="' + a[5] + '" stroke-width="4" stroke-linecap="round" opacity=".6"/></g><path d="' + shape + '" fill="none"/></g>';
    }
    return '<svg viewBox="0 0 660 440"><defs><clipPath id="fb' + up + '"><path d="' + BODY + '"/></clipPath></defs>' +
      (up ? '<g class="halo"><ellipse cx="196" cy="42" rx="104" ry="25" fill="none" stroke="#fff3b8" stroke-width="22"/><ellipse cx="196" cy="42" rx="104" ry="25" fill="none" stroke="#ffc52e" stroke-width="11"/></g>' : "") +
      '<g ' + INK + '><g class="tail">' + rays(TAIL, 486, 206, 190, -80, 82, 17) + "</g>" +
      (up ? '<g class="fin">' + rays("M214 122C238 40 330 6 432 34C412 74 418 122 446 190C370 134 300 108 214 122Z", 318, 216, 240, -128, -48, 14) + '</g><g class="fin">' + rays("M250 312C250 376 300 412 372 408C356 372 362 330 384 292Z", 318, 268, 160, 38, 118, 10) + "</g>"  :
        rays("M236 118C262 70 330 66 376 96C382 116 390 134 402 162C346 124 296 110 236 118Z", 320, 200, 180, -130, -50, 12)) +
      '<path d="' + BODY + '" fill="' + a[0] + '"/></g>' +
      '<g clip-path="url(#fb' + up + ')"><path d="M40 260C160 330 320 330 500 220V380H40Z" fill="' + a[1] + '"/>' +
      (up ? '<path d="M250 80C300 130 350 126 372 172C392 214 460 176 500 190V80Z" fill="' + a[2] + '"/><path d="M180 60C196 118 232 128 264 112L270 60Z" fill="' + a[2] + '"/><path d="M288 330C300 282 350 268 392 290L380 350Z" fill="' + a[2] + '"/>' : '<path d="M150 60C250 130 380 130 500 205V60Z" fill="' + a[2] + '"/>') +
      '<path d="' + lit + '" fill="' + a[6] + '" opacity=".75"/><path d="' + sc + '" fill="none" stroke="#6b7fb0" stroke-opacity=".5" stroke-width="3.4"/>' +
      '<path d="M60 286C180 356 330 344 520 214V400H60Z" fill="' + a[6] + '"/><path d="M176 122C250 88 330 104 396 152M414 166L428 178" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".9"/><path d="M232 214C320 196 400 200 486 210" fill="none" stroke="' + a[5] + '" stroke-width="3.6" stroke-dasharray="11 8" stroke-linecap="round" opacity=".45"/></g>' +
      '<g ' + INK + '><path d="M224 128C250 176 248 252 214 306" fill="none"/><path d="M208 150C228 188 226 240 202 284" fill="none" stroke-width="4" stroke-opacity=".45"/><g class="fin">' + rays("M262 232C312 214 350 232 372 266C328 284 288 278 262 232Z", 258, 236, 116, -8, 42, 7) + '</g><path d="M66 240C82 250 98 250 112 243" fill="none"/>' +
      (up ? '</g><g><ellipse cx="156" cy="196" rx="38" ry="44" fill="#12304f"/><g class="hero-eye-pupil"><ellipse cx="156" cy="202" rx="30" ry="34" fill="#17a6c9"/><ellipse cx="156" cy="216" rx="23" ry="19" fill="#7df0f2"/><ellipse cx="156" cy="198" rx="13" ry="17" fill="#0c2440"/><circle cx="143" cy="180" r="13" fill="#fff"/><circle cx="170" cy="216" r="7" fill="#fff"/></g><path class="hero-lid" d="M116 196a40 46 0 0 1 80 0v8c-22 10-58 10-80 0Z" fill="#fff" stroke="#12304f" stroke-width="5"/><path d="M112 178C124 146 176 138 200 172" fill="none" stroke="#12304f" stroke-width="13" stroke-linecap="round"/><path d="M116 168L98 152M134 154L124 134M194 164L212 150" stroke="#12304f" stroke-width="8" stroke-linecap="round"/><ellipse cx="124" cy="256" rx="22" ry="10" fill="#ff8fab" opacity=".75"/></g>' :
        '<circle cx="158" cy="196" r="25" fill="#fff"/><circle cx="153" cy="198" r="9" fill="#12304f"/></g>') +
      "</svg>";
  }
  function T(x, y, s, t, f) { return '<text x="' + x + '" y="' + y + '" font-family="Dela Gothic One,sans-serif" font-size="' + s + '" text-anchor="middle" fill="' + (f || "#12304f") + '" stroke="none">' + t + "</text>"; }
  var DRAW = {
    "sea-monster": '<g transform="translate(20 34) scale(.87) rotate(6 150 160)"><path d="M118 66C108 34 78 40 66 22C58 8 76 0 84 12" fill="none" stroke-width="31"/><path d="M118 66C108 34 78 40 66 22C58 8 76 0 84 12" fill="none" stroke="#7a5cff" stroke-width="18"/><path d="M118 66C108 34 78 40 66 22C58 8 76 0 84 12" fill="none" stroke="#b9a4ff" stroke-width="5.0" stroke-dasharray="1 13"/><path d="M182 66C196 40 222 50 238 30C248 14 230 4 222 16" fill="none" stroke-width="31"/><path d="M182 66C196 40 222 50 238 30C248 14 230 4 222 16" fill="none" stroke="#7a5cff" stroke-width="18"/><path d="M182 66C196 40 222 50 238 30C248 14 230 4 222 16" fill="none" stroke="#b9a4ff" stroke-width="5.0" stroke-dasharray="1 13"/><path d="M150 62C142 40 164 32 154 10" fill="none" stroke-width="28"/><path d="M150 62C142 40 164 32 154 10" fill="none" stroke="#7a5cff" stroke-width="15"/><path d="M150 62C142 40 164 32 154 10" fill="none" stroke="#b9a4ff" stroke-width="4.2" stroke-dasharray="1 11"/><clipPath id="f-can"><path d="M86 78Q86 66 98 62H202Q214 66 214 78V262Q214 274 202 280H98Q86 274 86 262Z"/></clipPath><path d="M86 78Q86 66 98 62H202Q214 66 214 78V262Q214 274 202 280H98Q86 274 86 262Z" fill="#13243f"/><g clip-path="url(#f-can)" stroke="none"><path d="M80 210Q120 190 150 208T224 200V290H80Z" fill="#0c9fb8"/><path d="M80 224Q120 206 150 222T224 216V290H80Z" fill="#17c9cf"/><path d="M92 60H108V284H92Z" fill="#fff" opacity=".2"/><path d="M194 60H214V284H194Z" fill="#050d1c" opacity=".42"/><path d="M168 70 128 128H150L134 176 186 108H160Z" fill="#c8ff3d" opacity=".22"/></g><path d="M86 78Q86 66 98 62H202Q214 66 214 78V262Q214 274 202 280H98Q86 274 86 262Z" fill="none"/><ellipse cx="150" cy="66" rx="54" ry="12" fill="#dfe9f2"/><ellipse cx="150" cy="66" rx="40" ry="7" fill="#8fa6bb" stroke-width="4"/><path d="M92 266Q150 284 208 266" fill="none" stroke="#dfe9f2" stroke-width="5"/><path d="M104 128C104 98 126 90 150 90C174 90 196 98 196 128C196 146 192 158 196 172C186 166 182 178 174 170C166 180 158 170 150 178C142 170 134 180 126 170C118 178 114 166 104 172C108 158 104 146 104 128Z" fill="#c8ff3d" stroke-width="6"/><path d="M112 100 100 82 124 90ZM188 100 200 82 176 90Z" fill="#fff" stroke-width="5"/><circle cx="150" cy="122" r="23" fill="#fff" stroke-width="6"/><circle cx="152" cy="124" r="14" fill="#ff3f7a" stroke="none"/><circle cx="153" cy="125" r="7" fill="#12304f" stroke="none"/><circle cx="146" cy="117" r="5" fill="#fff" stroke="none"/><path d="M127 104Q150 90 173 104" fill="none" stroke-width="6"/><path d="M122 150H178Q172 164 150 164T122 150Z" fill="#12304f" stroke-width="4"/><path d="M127 151 132 159 137 151ZM163 151 168 159 173 151ZM145 151 150 158 155 151Z" fill="#fff" stroke="none"/><g stroke="none" text-anchor="middle" font-family="\'M PLUS 1p\',sans-serif" font-weight="900"><text x="149" y="206" font-size="13" textLength="38" fill="#c8ff3d">SEA</text><text x="149" y="230" font-size="23" textLength="104" lengthAdjust="spacingAndGlyphs" fill="#fff" stroke="#12304f" stroke-width="5" paint-order="stroke">MONSTER</text><text x="149" y="249" font-size="10.5" textLength="66" fill="#0b2a4a">zero sleep</text></g><path d="M92 250C58 250 44 224 60 206C74 192 88 210 74 220" fill="none" stroke-width="30"/><path d="M92 250C58 250 44 224 60 206C74 192 88 210 74 220" fill="none" stroke="#7a5cff" stroke-width="17"/><path d="M92 250C58 250 44 224 60 206C74 192 88 210 74 220" fill="none" stroke="#b9a4ff" stroke-width="4.8" stroke-dasharray="1 12"/><path d="M208 244C246 250 262 218 246 200C232 188 218 204 232 216" fill="none" stroke-width="30"/><path d="M208 244C246 250 262 218 246 200C232 188 218 204 232 216" fill="none" stroke="#7a5cff" stroke-width="17"/><path d="M208 244C246 250 262 218 246 200C232 188 218 204 232 216" fill="none" stroke="#b9a4ff" stroke-width="4.8" stroke-dasharray="1 12"/></g><g transform="rotate(11 252 132)"><path d="M288.5 132.0L293.2 140.2L285.8 146.0L286.9 155.3L277.8 157.8L275.3 166.9L266.0 165.8L260.2 173.2L252.0 168.5L243.8 173.2L238.0 165.8L228.7 166.9L226.2 157.8L217.1 155.3L218.2 146.0L210.8 140.2L215.5 132.0L210.8 123.8L218.2 118.0L217.1 108.7L226.2 106.2L228.7 97.1L238.0 98.2L243.8 90.8L252.0 95.5L260.2 90.8L266.0 98.2L275.3 97.1L277.8 106.2L286.9 108.7L285.8 118.0L293.2 123.8Z" fill="#ffe14a" stroke-width="5"/><g stroke="none" text-anchor="middle" font-family="\'M PLUS 1p\',sans-serif" font-weight="900"><text x="252" y="133" font-size="25" textLength="46" lengthAdjust="spacingAndGlyphs" fill="#12304f">350</text><text x="252" y="145" font-size="11" textLength="20" lengthAdjust="spacingAndGlyphs" fill="#12304f">mg</text><text x="252" y="156" font-size="8.6" textLength="46" lengthAdjust="spacingAndGlyphs" fill="#12304f"><tspan fill="#e6365f">CÁ</tspan>FFEINE</text></g></g><g transform="rotate(-10 46 128)"><circle cx="46" cy="128" r="38" fill="#fff" stroke-width="5"/><circle cx="46" cy="128" r="31" fill="#ff4f73" stroke="none"/><g stroke="none" text-anchor="middle" font-family="\'M PLUS 1p\',sans-serif" font-weight="900"><text x="46" y="130" font-size="30" textLength="18" lengthAdjust="spacingAndGlyphs" fill="#fff">6</text><text x="46" y="141" font-size="11" textLength="40" lengthAdjust="spacingAndGlyphs" fill="#fff">HOURS</text><text x="46" y="151" font-size="7.6" textLength="38" lengthAdjust="spacingAndGlyphs" fill="#fff">OF ENERGY</text></g></g>',
    "dummy-variable": '<path d="M84 128C74 60 112 26 152 26C196 26 230 62 218 130C234 156 226 190 212 206L90 206C74 186 70 154 84 128Z" fill="#cfeefb"/><path d="M104 188Q150 172 198 188L232 278H70Z" fill="#fff"/><path d="M150 184V278M118 188L138 210L150 196L164 210L184 188" fill="none" stroke-width="5"/><path d="M104 192C82 204 62 226 58 250L84 258C88 238 98 226 108 220M198 192C220 204 240 226 244 250L218 258C214 238 204 226 194 220" fill="#fff"/><path d="M98 118C98 84 120 66 152 66C184 66 206 84 206 118C206 156 182 176 152 176C122 176 98 156 98 118Z" fill="#ffe9dc" stroke-width="5.5"/><path d="M96 124C94 84 116 54 152 54C190 54 212 84 208 124C198 116 192 104 190 92C178 106 160 110 146 92C138 106 116 112 96 124Z" fill="#cfeefb" stroke-width="5.5"/><ellipse cx="128" cy="134" rx="9" ry="12" fill="#2f8fcf" stroke="none"/><ellipse cx="176" cy="134" rx="9" ry="12" fill="#2f8fcf" stroke="none"/><circle cx="131" cy="129" r="3.6" fill="#fff" stroke="none"/><circle cx="179" cy="129" r="3.6" fill="#fff" stroke="none"/><path d="M112 152h11M182 152h11" fill="none" stroke="#ff9db5" stroke-width="7"/><path d="M146 158q6 5 12 0" fill="none" stroke-width="4"/><path d="M196 58l26-18 6 24zM222 40l28 -8 -4 30z" fill="#ff7f9f" stroke-width="5"/><path d="M116 224h72v38h-72z" fill="#ffd84d" stroke-width="5"/><path d="M130 236l8 -5v24M164 231c-12 0 -12 24 0 24s12 -24 0 -24Z" fill="none" stroke-width="4.5"/>',
    "synthetic-data": '<path d="M38 236q112 26 224 0" stroke="#9fd3ec" stroke-width="5" stroke-dasharray="16 12" fill="none"/><path d="M122 112C134 64 170 54 198 66C186 82 186 98 196 122" fill="#c4e8f9" stroke-width="5.5" stroke-dasharray="12 9.5"/><path d="M60 158C82 96 150 78 206 118C222 129 233 143 238 156C232 176 216 194 194 206C142 232 84 216 60 158Z" fill="#dff3fd" stroke-width="5.5" stroke-dasharray="12 9.5"/><path d="M234 156L278 112Q266 156 278 204Z" fill="#c4e8f9" stroke-width="5.5" stroke-dasharray="12 9.5"/><path d="M130 100Q152 156 130 218M168 100Q192 156 170 214M206 122Q220 156 206 194M112 128H222M116 188H214" stroke="#59bfe8" stroke-width="3.5" fill="none"/><path d="M40 120Q72 104 106 122Q112 164 98 196Q72 214 46 194Q34 156 40 120Z" fill="#fff" transform="rotate(-7 72 158)"/><path d="M106 136L148 124M104 178L150 190" stroke-width="4" fill="none"/><circle cx="60" cy="150" r="7.5" fill="#12304f" stroke="none"/><circle cx="87" cy="147" r="7.5" fill="#12304f" stroke="none"/><path d="M57 176Q75 190 93 172" stroke-width="5" fill="none"/><path d="M45 166h9M91 163h9" stroke="#ff8fae" stroke-width="7" fill="none"/><g transform="rotate(6 196 236)"><path d="M150 222h100v42H150z" fill="#ffd84d" stroke-width="5"/><path d="M160 230v26M168 230v26M178 230v26M184 230v26M194 230v26M206 230v26M212 230v26M222 230v26M232 230v26M240 230v26" stroke-width="4" stroke-linecap="butt" fill="none"/></g>',
    "job-application": '<g transform="rotate(-7 150 160)"><path d="M34 128 150 48 266 128V262H34Z" fill="#ffb93f"/><path d="M34 128 150 48 266 128 150 176Z" fill="#c9772a"/><path d="M58 22H242V214L150 240 58 214Z" fill="#fff"/><path d="M58 22H242V50H58Z" fill="#2fa8ee"/></g><g transform="rotate(-7 150 160)" stroke="none"><circle cx="76" cy="36" r="5" fill="#fff"/><path d="M90 32H150V40H90Z" fill="#fff"/><text x="70" y="72" font-family="\'M PLUS 1p\',sans-serif" font-weight="900" font-size="15.5" textLength="160" fill="#12304f">Thank you for your</text><text x="70" y="91" font-family="\'M PLUS 1p\',sans-serif" font-weight="900" font-size="15.5" fill="#12304f">interest.</text><path d="M70 104H150V110H70ZM70 118H158V124H70ZM70 132H140V138H70Z" fill="#b9cbe0"/><path d="M70 104H112V110H70Z" fill="#ff8a9f"/></g><g transform="rotate(-7 150 160)" stroke-width="4.5"><path d="M168 82H230V146H168Z" fill="#a9e6f8"/><path d="M178 146C178 128 220 128 220 146Z" fill="#24406e"/><path d="M193 132 199 146 205 132Z" fill="#ff4f73" stroke-width="2.5"/><path d="M175 107C182 90 203 90 211 105L223 96V118L211 109C203 125 182 124 175 107Z" fill="#ff9a76"/><path d="M196 95C200 102 200 112 196 119" fill="none" stroke-width="2.5"/><circle cx="187" cy="104" r="4.6" fill="#fff" stroke-width="2.5"/></g><g transform="rotate(-7 150 160)"><path d="M34 128 122 204 34 262Z" fill="#ffd36e"/><path d="M266 128 178 204 266 262Z" fill="#ffc650"/><path d="M34 262 132 186Q150 174 168 186L266 262Z" fill="#ffe08a"/><circle cx="150" cy="212" r="26" fill="#e6365f"/><path d="M138 212C146 200 160 202 165 211L173 204V221L165 214C160 223 146 224 138 212Z" fill="#fff" stroke="none"/></g><g transform="rotate(12 216 178)"><path d="M150 170H290V208H150Z" fill="#fff" stroke="#e6365f" stroke-width="6"/><path d="M157 177H283V201H157Z" fill="none" stroke="#e6365f" stroke-width="1.6"/><text x="220" y="195" font-family="\'M PLUS 1p\',sans-serif" font-weight="900" font-size="16" text-anchor="middle" textLength="116" fill="#e6365f" stroke="none">ANOTHER FISH</text></g><path d="M96 16C110 2 194 -8 214 6C222 16 118 32 96 16Z" fill="none" stroke-width="15"/><path d="M96 16C110 2 194 -8 214 6C222 16 118 32 96 16Z" fill="none" stroke="#ffd34d" stroke-width="7"/>',
    "cold-start": '<path d="M150 34A116 116 0 1 1 40 114" fill="none" stroke-width="34"/><path d="M150 34A116 116 0 1 1 40 114" fill="none" stroke="#a9dcf5" stroke-width="23"/><path d="M106 118H194L184 226H116Z" fill="#f59a3c"/><path d="M168 118H194L184 226H162Z" fill="#d9772a"/><path d="M98 100H202V120H98Z" fill="#fff"/><path d="M150 86C132 70 168 62 150 44" fill="none" stroke="#fff" stroke-width="9"/>',
    "p-value": '<path d="M46 122 88 172 122 70 150 156 180 70 214 172 254 122 236 232H64Z" fill="#ffd34d"/><path d="M64 232H236V262H64Z" fill="#ff6f91"/><circle cx="150" cy="150" r="0"/>' + T(150, 214, 40, "0.049"),
    "null-knight": '<path d="M150 34 246 66V150C246 212 206 252 150 274C94 252 54 212 54 150V66Z" fill="#7fb4ea"/><path d="M150 34 246 66V150C246 212 206 252 150 274Z" fill="#4e86cf"/><circle cx="150" cy="146" r="50" fill="none" stroke="#fff" stroke-width="18"/><path d="M106 206 194 86" stroke="#fff" stroke-width="18"/>',
    "random-forest": '<path d="M84 232V262M150 238V272M222 232V262" stroke-width="16"/><path d="M84 62 134 150H110L142 232H26L58 150H34Z" fill="#46c08e"/><path d="M222 76 268 156H248L278 232H168L196 156H176Z" fill="#2fa386"/><path d="M150 92 196 172H174L204 244H96L126 172H104Z" fill="#8fe39b"/>' + T(150, 226, 56, "?"),
    "confounder": '<path d="M96 24V92M204 24V92M150 24V70" stroke-width="5"/><path d="M50 96C110 70 190 70 250 96C252 190 214 256 150 276C86 256 48 190 50 96Z" fill="#fff"/><path d="M150 77C190 77 220 83 250 96C252 190 214 256 150 276Z" fill="#c9b6f2"/><path d="M80 146C98 126 124 130 134 152C114 164 94 162 80 146ZM220 146C202 126 176 130 166 152C186 164 206 162 220 146Z" fill="#12304f"/><path d="M104 206C132 236 168 236 196 206" fill="none"/>',
    "rubber-duck": '<path d="M44 176C64 176 82 188 104 182C82 156 78 122 96 92C122 52 190 56 206 104C216 134 202 160 188 176C236 178 262 200 254 236C246 268 206 274 150 274C82 274 40 244 44 176Z" fill="#ffd94a"/><path d="M204 116 252 124C246 146 222 150 202 144Z" fill="#ff8a4c"/><path d="M118 114H190M118 114H92" fill="none"/><circle cx="134" cy="116" r="22" fill="#e9fbff"/><circle cx="182" cy="116" r="20" fill="#e9fbff"/><circle cx="138" cy="118" r="5" fill="#12304f"/><circle cx="186" cy="118" r="5" fill="#12304f"/><path d="M110 214C136 240 178 238 200 212" fill="none"/>',
    "local-minimum": '<path d="M24 84C70 84 78 250 150 250C222 250 214 40 276 40V276H24Z" fill="#6cc7d8"/><circle cx="150" cy="198" r="48" fill="#ffc2d1"/><path d="M126 196C132 204 140 204 146 196M158 196C164 204 172 204 178 196M146 218H158" fill="none"/>' + T(196, 138, 34, "z") + T(222, 104, 46, "z"),
    "hallucination": '<defs><clipPath id="f-hal-clip"><circle cx="150" cy="150" r="128"/></clipPath><linearGradient id="f-hal-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#17444f"/><stop offset="48%" stop-color="#5cc3c4"/><stop offset="68%" stop-color="#dff4f4"/><stop offset="100%" stop-color="#f4f7f8"/></linearGradient><linearGradient id="f-hal-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#eef7f8"/><stop offset="45%" stop-color="#c6e8e9"/><stop offset="100%" stop-color="#87c8ca"/></linearGradient><linearGradient id="f-hal-whale" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#f4f7f8" stop-opacity="0.96"/><stop offset="68%" stop-color="#f4f7f8" stop-opacity="0.92"/><stop offset="100%" stop-color="#d7efef" stop-opacity="0.22"/></linearGradient></defs><g clip-path="url(#f-hal-clip)" stroke="none"><rect x="20" y="20" width="260" height="172" fill="url(#f-hal-sky)"/><g fill="#17444f" opacity="0.24"><path d="M58 134h16v30h-16zM80 120h20v46h-20zM108 138h14v24h-14zM186 126h18v38h-18zM212 136h16v28h-16z"/><path d="M80 166q10 22 20 0zM186 164q9 20 18 0zM58 164l8 16 8-16zM212 164l8 14 8-14zM108 162l7 15 7-15z"/></g><g fill="#ef7f9b" opacity="0.5"><circle cx="90" cy="144" r="2.2"/><circle cx="195" cy="148" r="2"/><circle cx="66" cy="148" r="1.8"/></g><path d="M36 96C64 62 118 52 164 74C198 90 226 88 248 76C240 94 226 106 206 112C220 116 232 122 242 130C214 128 190 118 166 112C116 124 64 128 36 96Z" fill="url(#f-hal-whale)"/><path d="M56 104C92 120 132 118 166 106C140 122 94 126 56 104Z" fill="#5cc3c4" opacity="0.52"/><path d="M108 112C116 126 130 132 144 128C136 120 126 114 118 110Z" fill="#ef7f9b" opacity="0.72"/><path d="M132 110C140 122 152 128 164 124C158 116 148 112 140 108Z" fill="#5cc3c4" opacity="0.72"/><path d="M76 92C96 78 134 74 166 84" fill="none" stroke="#17444f" stroke-width="2.6" stroke-linecap="round" opacity="0.35"/><circle cx="64" cy="94" r="3" fill="#17444f"/><circle cx="242" cy="86" r="8" fill="#f4f7f8" opacity="0.55"/><circle cx="256" cy="94" r="6" fill="#f4f7f8" opacity="0.38"/><circle cx="264" cy="78" r="4.5" fill="#f4f7f8" opacity="0.32"/><rect x="20" y="190" width="260" height="90" fill="url(#f-hal-water)"/><path d="M22 190H278" stroke="#f4f7f8" stroke-width="3.5"/><path d="M54 206H118M174 204H242M84 224H214M112 246H188M68 238H96M208 258H236" stroke="#f4f7f8" stroke-width="2.4" stroke-linecap="round" opacity="0.62"/></g><circle cx="150" cy="150" r="128" fill="none" stroke="#12304f" stroke-width="7"/><path d="M40 190H260" fill="none" stroke="#17444f" stroke-width="2.8" stroke-linecap="round" opacity="0.55"/>',
    "early-stopping": '<defs><clipPath id="f-es-clip"><circle cx="150" cy="150" r="128"/></clipPath><radialGradient id="f-es-dial" cx="55%" cy="32%" r="72%"><stop offset="0%" stop-color="#3f63a8"/><stop offset="56%" stop-color="#172d5e"/><stop offset="100%" stop-color="#0d1838"/></radialGradient></defs><g clip-path="url(#f-es-clip)" stroke="none"><circle cx="150" cy="150" r="128" fill="url(#f-es-dial)"/><circle cx="150" cy="144" r="102" fill="none" stroke="#dfe9f7" stroke-width="2.4" opacity="0.32"/><circle cx="150" cy="144" r="88" fill="none" stroke="#dfe9f7" stroke-width="1.2" opacity="0.22"/><g stroke="#dfe9f7" stroke-linecap="round" stroke-width="3.4"><path d="M150 48V64" opacity="0.26"/><path d="M198 61L190 74" opacity="0.72"/><path d="M233 96L220 104" opacity="0.72"/><path d="M246 144H230" opacity="0.78"/><path d="M233 192L220 184" opacity="0.76"/><path d="M198 227L190 214" opacity="0.72"/><path d="M150 240V224" opacity="0.76"/><path d="M102 227L110 214" opacity="0.74"/><path d="M67 192L80 184" opacity="0.72"/><path d="M54 144H70" opacity="0.78"/><path d="M67 96L80 104" opacity="0.74"/><path d="M102 61L110 74" opacity="0.82"/></g><circle cx="150" cy="40" r="7" fill="#dfe9f7" opacity="0.3"/><g stroke="#dfe9f7" stroke-linecap="round"><path d="M150 144V74" stroke-width="7.5" stroke="#f0b45a"/><path d="M150 144L138 56" stroke-width="4.5" stroke="#dfe9f7"/></g><circle cx="150" cy="144" r="8" fill="#f0b45a"/><circle cx="150" cy="144" r="3.5" fill="#0d1838"/><path d="M150 152L116 208" stroke="#dfe9f7" stroke-width="2.6" opacity="0.65"/><circle cx="112" cy="216" r="9.5" fill="#dfe9f7" opacity="0.9"/><path d="M92 208Q118 228 152 214" fill="none" stroke="#f0b45a" stroke-width="2" stroke-dasharray="3 6" opacity="0.68"/><path d="M46 246Q108 228 190 248T278 238V282H46Z" fill="#0d1838" opacity="0.86"/><path d="M64 236H146V248H64Z" fill="#dfe9f7" opacity="0.22"/><path d="M180 246L186 202M194 246L192 204" stroke="#dfe9f7" stroke-width="3.2" stroke-linecap="round"/><path d="M168 188C178 164 206 160 220 182C214 202 192 214 166 206C150 202 138 206 128 214C144 198 156 190 168 188Z" fill="#dfe9f7" stroke="#0d1838" stroke-width="3.2" stroke-linejoin="round"/><path d="M174 176C184 150 176 124 194 106C202 98 216 98 222 108C214 114 204 116 198 128C192 142 202 162 196 178Z" fill="#dfe9f7" stroke="#0d1838" stroke-width="3.2" stroke-linejoin="round"/><path d="M220 105L244 108L219 114Z" fill="#f0b45a" stroke="#0d1838" stroke-width="2.4" stroke-linejoin="round"/><circle cx="212" cy="105" r="2.6" fill="#0d1838"/><path d="M204 102L188 94M202 108L186 106" stroke="#dfe9f7" stroke-width="2.6" stroke-linecap="round"/></g><circle cx="150" cy="150" r="128" fill="none" stroke="#12304f" stroke-width="7"/>'
  };
  fishArt.n = 0;
  // One version string for every character painting so browsers refresh cleanly after swaps.
  var ART_VER = "36";
  function artUrl(id, part) { return "art/" + id + (part || "") + ".webp?v=" + ART_VER; }
  function art(c) {
    if (c.art) return '<img src="' + artUrl(c.id, "") + '" alt="" draggable="false">';
    if (c.id === "fish-ascended") return fishArt(1);
    if (c.k) return (c.r > 3 ? AnFish : AnJunk).draw(c);
    return '<svg viewBox="0 0 300 300"><g ' + INK + ">" + DRAW[c.id] + "</g></svg>";
  }
  // Upright screens show the tall painting. The query is the one that switches the layout in the styles.
  var upright = matchMedia("(max-width: 760px), (max-aspect-ratio: 1/1)");
  function painting(c, tall) { return artUrl(c.id, tall ? "-tall" : "-wide"); }
  function bust(c) { return c.art ? '<img src="' + artUrl(c.id, "-bust") + '" alt="" draggable="false">' : art(c); }
  // Fetches and unpacks a picture ahead of its moment, and never holds the show for longer than two seconds, or five for a painting.
  function newScene(c) { return c.id === "black-box" || c.id === "recursion"; }
  var READY = {};
  function ready(c) {
    if (!c.art) return Promise.resolve();
    return READY[c.id] || (READY[c.id] = Promise.race([new Promise(function (ok) { setTimeout(ok, c.scene ? 5000 : 2000); }), Promise.all([""].concat(c.eyes ? ["-eyes"] : [], !c.scene ? [] : upright.matches ? ((c.id === "hallucination" || newScene(c) || AnEntrance.needsBack(c.id)) ? ["-tall", "-back"] : ["-tall"]) : ["-back", "-wide"]).map(function (x) { var i = new Image(); i.src = artUrl(c.id, x); return i.decode().catch(function () {}); }))]));
  }
  function tip(c) { return AnTips.of(c, POOL.indexOf(c)); }
  function stars(n) { var i, s = ""; for (i = 0; i < n; i++) s += '<svg viewBox="0 0 24 24" style="--i:' + i + '"><use href="#star"/></svg>'; return '<span class="card-stars" aria-label="' + n + ' stars">' + s + "</span>"; }
  function card(c, note) {
    return '<article class="card r' + c.r + (c.art ? " has-art" : "") + '" data-card="' + c.id + '"><div class="card-in"><span class="card-no">No. ' + String(POOL.indexOf(c) + 1).padStart(4, "0") + '</span><div class="card-art" aria-hidden="true">' + art(c) + '</div><div class="card-plate">' + stars(c.r) + "<h3>" + c.n + "</h3><p>" + c.q + "</p></div>" + (note ? '<span class="card-note">' + note + "</span>" : "") + '<span class="foil" aria-hidden="true"></span></div></article>';
  }
  // The card leans toward the pointer or finger, and the foil slides with it.
  function tilt(host) {
    host.addEventListener("pointermove", function (e) {
      var el = host.querySelector(".card"); if (!el || calm.matches) return;
      var b = el.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), y = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height));
      el.style.setProperty("--ry", ((x - 0.5) * 30).toFixed(1) + "deg"); el.style.setProperty("--rx", ((0.5 - y) * 24).toFixed(1) + "deg");
      el.style.setProperty("--fx", (x * 100).toFixed(0) + "%"); el.style.setProperty("--fy", (y * 100).toFixed(0) + "%");
    });
    host.addEventListener("pointerleave", function () { var el = host.querySelector(".card"); if (el) ["--rx", "--ry", "--fx", "--fy"].forEach(function (k) { el.style.removeProperty(k); }); });
  }

  // The sea and the sky.
  // cam 0 is the first screen, 1 is deep water, below 0 is high in the sky. glow fills the water with the colour of the catch.
  var W = { cam: 0, glow: 0, iris: 0, dark: 0, col: TINT[3].slice(), shake: 0, zoom: 0 };
  var world = $("world"), gl = world.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" }), U = {};
  var FRAG = [
    "precision highp float;uniform vec2 R;uniform float T,C,G,Q,V;uniform vec3 K;",
    "float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}",
    "float f5(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}",
    // summer cumulus: round puffs in three sizes, large ones first, each lit from the side of the sun
    "float crown(float x,float o){return .16+.92*smoothstep(.30,.78,n(vec2(x*1.25+o*3.,o)));}",
    "vec4 bank(vec2 p,float s,float o,float top){vec2 q=vec2(p.x*s+o,p.y*s);float hi=top*s,e=s*7.3+top*11.7;vec3 lo=mix(vec3(.70,.87,.98),vec3(.80,.92,.995),clamp(q.y/hi,0.,1.));float f=smoothstep(.012,-.012,q.y-hi*crown(q.x,e)*.42);vec4 z=vec4(lo,f);float m=.30;for(int k=0;k<3;k++){float b=floor(q.x/m),kk=float(k);for(int i=-1;i<=1;i++){float j=b+float(i);float r1=h(vec2(j*.37+kk*5.1,e)),r2=h(vec2(j*.71+kk*2.3,e+4.));float cx=(j+.5+(r1-.5)*.6)*m;float r=m*(.54+.30*r2);vec2 v=(q-vec2(cx,hi*crown(cx,e)*(k==0?.52:mix(.30,.92,r1))))/r;float d=length(v);float a=smoothstep(1.03,.97,d);float l=smoothstep(-.30,.62,dot(v,vec2(.40,.92))+.10*(n(v*3.+r2*9.)-.5));z.rgb=mix(z.rgb,vec3(1.,.998,.985),a*l);z.a=max(z.a,a);}m*=.58;}z.rgb=mix(vec3(.84,.96,1.),z.rgb,smoothstep(-.02,.20,q.y));z.a*=smoothstep(-.01,.03,p.y);return z;}",
    // faint distant islands tucked on the sea horizon
    "float island(float x){float m1=smoothstep(.24,.04,abs(x+.42))*smoothstep(.0,.028,.028*n(vec2(x*5.+1.2,0.5))+.008);float m2=smoothstep(.16,.03,abs(x-.24))*(.022+.02*sin(x*18.));return max(m1*.038,m2);}",
    "vec3 sky(vec2 p,float a){vec3 c=mix(vec3(.68,.92,.99),vec3(.06,.45,.86),smoothstep(-.02,.74,p.y));c=mix(c,vec3(.02,.25,.66),smoothstep(.68,1.7,p.y));vec2 s=p-vec2(min(.74,a*.42),.50);float d=length(s);c+=vec3(1.,.95,.76)*(.34*exp(-d*3.1)+.95*smoothstep(.062,.048,d));",
    "vec4 b=bank(p,1.0,T*.004+2.1,.29);c=mix(c,b.rgb*vec3(.92,.97,1.),b.a*.92*smoothstep(1.05,.62,p.y));b=bank(p+vec2(0.,.01),1.65,T*.009+9.3,.24);c=mix(c,b.rgb,b.a);b=vec4(0.);",
    "float up=smoothstep(-.06,-.34,C);if(up>0.){b=bank(p-vec2(0.,1.02),1.0,T*.018+5.,.46);c=mix(c,mix(vec3(.55,.80,.98),b.rgb,.84),b.a*up);b=bank(p-vec2(0.,.86),1.65,T*.04+23.,.28);c=mix(c,b.rgb,b.a*up);}float ih=island(p.x);c=mix(c,vec3(.52,.80,.94),smoothstep(ih+.003,ih-.002,p.y)*step(0.,p.y)*.55);return c;}",
    "vec3 KK;","void main(){vec2 u=gl_FragCoord.xy/R;float a=R.x/R.y;float y=u.y-C*2.3,x=(u.x-.5)*a;float hor=.30;float edge=-.07+.018*sin(x*5.+T*1.3)+.010*sin(x*13.-T*2.1);vec3 c;vec2 pm=vec2(x,u.y-.46);KK=mix(K,.62+.38*cos(6.283*(vec3(0.,.33,.67)+length(pm)*.9-T*.22+atan(pm.y,pm.x)*.159)),Q);",
    "if(y>hor){c=sky(vec2(x,y-hor),a);c=mix(c,vec3(.82,.97,.99),exp(-(y-hor)*28.)*.68);}",
    "else if(y>edge){float t=(hor-y)/(hor+.07);float z=1./(t*1.12+.055);vec2 q=vec2(x*z*.78,z*1.15);float w=f5(q+vec2(T*.09,T*.28));float w2=n(q*2.6-vec2(T*.22,T*.34));float crest=smoothstep(.48,.70,w*.78+w2*.26);float trough=smoothstep(.48,.24,w);c=mix(vec3(.38,.86,.96),vec3(.02,.46,.76),smoothstep(0.,.92,t));c=mix(c,vec3(.01,.32,.62),trough*.42);c=mix(c,vec3(.68,.95,.99),crest*.42);float foam=smoothstep(.76,.88,w*.68+w2*.42)*smoothstep(.96,.08,t);c=mix(c,vec3(.96,1.,1.),foam*.72);float sx=min(.74,a*.42);float col=exp(-pow((x-sx)/(.055+t*.18),2.));float glint=smoothstep(.62,.78,w2*.62+w*.48)*col*(.55+1.1*smoothstep(.96,.12,t));c+=vec3(1.,.98,.86)*glint;c=mix(c,vec3(.90,.99,1.),exp(-t*22.)*.48);c+=KK*G*.35;}",
    "else{float d=clamp((edge-y)/2.2,0.,1.);c=mix(vec3(.12,.80,.86),vec3(.01,.33,.58),smoothstep(0.,.5,d));c=mix(c,vec3(.005,.10,.28),smoothstep(.4,1.,d));vec2 L=vec2(x-.42,y-.75);float an=L.x/(-L.y+.2);float ry=n(vec2(an*9.+T*.10,T*.12))*n(vec2(an*21.-T*.16,3.));c+=vec3(.55,.95,1.)*pow(ry,1.4)*2.1*exp(-d*1.7);",
    "vec2 q=vec2(x,y)*7.;q+=.6*vec2(sin(q.y+T),cos(q.x-T*.8));float ca=abs(n(q+T*.4)-n(q.yx*1.1-T*.3));c+=vec3(.5,1.,.95)*pow(1.-ca,14.)*.35*exp(-d*7.);",
    "vec2 m=vec2(x,u.y-.44);float r=length(m*vec2(.9,1.));c+=KK*G*(.95*exp(-r*3.)+.28*exp(-r*1.));float an2=atan(m.y,m.x);c+=KK*G*G*.32*pow(n(vec2(an2*5.+T*.3,2.))*n(vec2(an2*11.-T*.4,7.)),1.2)*exp(-r*.9)*3.;",
    "c+=vec3(.8,1.,1.)*smoothstep(.022,.0,edge-y)*.9;c+=vec3(.6,.95,1.)*exp(-(edge-y)*16.)*.35;}",
    "c=mix(c,vec3(.0,.012,.045)+KK*.10*exp(-length(pm)*4.),V);c*=1.-.16*dot(u-.5,u-.5)*2.;gl_FragColor=vec4(c,1.);}"].join("\n");
  function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  if (gl) {
    try {
      var P = gl.createProgram();
      gl.attachShader(P, shader(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}")); gl.attachShader(P, shader(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(P); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(P, "p"), 2, gl.FLOAT, false, 0, 0);
      ["R", "T", "C", "G", "Q", "V", "K"].forEach(function (k) { U[k] = gl.getUniformLocation(P, k); });
      world.addEventListener("webglcontextlost", function (e) { e.preventDefault(); gl = null; document.body.classList.add("no-gl"); });
    } catch (e) { console.warn(e.message); gl = null; }
  }
  if (!gl) document.body.classList.add("no-gl");

  // Line, shadows, bubbles, spray.
  var fx = $("fx"), g2 = fx.getContext("2d"), vw = 0, vh = 0, dpr = 1;
  var SHADE = [BODY, TAIL, "M214 122C238 40 330 6 432 34C412 74 418 122 446 190Z", "M250 312C250 376 300 412 372 408C356 372 362 330 384 292Z"].map(function (d) { return new Path2D(d); });
  var F = { on: false, hook: 0, catchR: 0, near: 0, eye: 0, bite: 0, hold: 0, lines: 0, baitOn: 0, bits: [], bubbles: [], school: [], rings: [] };
  function size() {
    vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    var q = dpr; world.width = Math.round(vw * q); world.height = Math.round(vh * q); if (gl) gl.viewport(0, 0, world.width, world.height);
    fx.width = Math.round(vw * dpr); fx.height = Math.round(vh * dpr);
  }
  addEventListener("resize", size); size();
  var GLOW = {};
  function shape(kind, key) {
    var id = kind + key; if (GLOW[id]) return GLOW[id];
    var c = document.createElement("canvas"), x = c.getContext("2d"); c.width = 820; c.height = 600; x.translate(80, 80); x.shadowColor = key; x.shadowBlur = 60; x.fillStyle = "#031a36";
    (kind === "junk" ? BOOT : SHADE).forEach(function (d) { x.fill(d); }); x.shadowBlur = 16; (kind === "junk" ? BOOT : SHADE).forEach(function (d) { x.fill(d); }); x.shadowColor = "transparent"; (kind === "junk" ? BOOT : SHADE).forEach(function (d) { x.fill(d); });
    return (GLOW[id] = c);
  }
  var BOOT = ["M250 90H360V240C408 246 446 274 446 330H222C218 292 250 266 250 230Z", "M240 90H370V130H240Z", "M216 326H452V356H216Z"].map(function (d) { return new Path2D(d); });
  function rgba(c, a) { return "rgba(" + c.map(function (v) { return Math.round(v * 255); }).join(",") + "," + a + ")"; }
  function spray(n, power) {
    for (var i = 0; i < n; i++) { var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.1, v = power * (0.35 + Math.random()); F.bits.push({ x: vw / 2 + (Math.random() - 0.5) * vw * 0.12, y: vh * 0.62, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2 + Math.random() * Math.random() * 15, c: Math.random() < 0.55 ? "#ffffff" : Math.random() < 0.5 ? "#a8f0fb" : rgba(W.col, 1), life: 1 }); }
  }
  function shadowFish(x, y, s, alpha, flip, t) {
    g2.save(); g2.translate(x, y); g2.rotate(Math.sin(t * 2.2 + s) * 0.05); g2.scale(flip ? -s : s, s); g2.translate(-330, -215);
    g2.fillStyle = "rgba(2,22,52," + alpha + ")"; SHADE.forEach(function (d) { g2.fill(d); }); if (alpha === 1) { g2.shadowColor = "transparent"; SHADE.forEach(function (d) { g2.fill(d); }); } g2.restore();
  }
  function spark(col) {
    var id = "spark" + col; if (GLOW[id]) return GLOW[id];
    var c = document.createElement("canvas"), x = c.getContext("2d"), l = x.createRadialGradient(64, 64, 0, 64, 64, 64); c.width = c.height = 128; l = x.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, "#fff"); l.addColorStop(0.18, col); l.addColorStop(1, "rgba(255,255,255,0)"); x.globalAlpha = 0.9; x.fillStyle = l; x.fillRect(0, 0, 128, 128);
    return (GLOW[id] = c);
  }
  // Triangles, petals and lights that burst out behind a card.
  var RAIN = ["#7fe7ff", "#b49bff", "#ff8fd0", "#ffe48a", "#a8ffd6"];
  function confetti(r, n) {
    for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, v = vh * (0.35 + Math.random() * 1.1), col = r === 6 ? RAIN[i % 5] : r === 5 ? ["#ffd34d", "#fff3c0", "#ff9db5"][i % 3] : ["#b98aff", "#e6d4ff", "#7fe0ff"][i % 3]; F.bits.push({ k: i % 5 === 0 ? "spark" : r === 6 && i % 3 === 0 ? "petal" : "tri", x: vw * 0.55, y: vh * 0.46, vx: Math.cos(a) * v * 1.2, vy: Math.sin(a) * v - vh * 0.2, r: 7 + Math.random() * 17, c: col, a: Math.random() * 7, va: (Math.random() - 0.5) * 9, life: 1.7 + Math.random() * 1.6 }); }
  }
  function drawFx(t, dt) {
    g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.clearRect(0, 0, vw, vh);
    var deep = Math.max(0, Math.min(1, W.cam * 1.6 - 0.35)), cx = vw / 2, hy = vh * (0.44 * F.hook), sway = Math.sin(t * 1.6) * 7;
    if (deep > 0.02) {
      F.school.forEach(function (f) { f.x += f.v * dt; if (f.x > vw + 160) f.x = -160; if (f.x < -160) f.x = vw + 160; shadowFish(f.x, f.y * vh, f.s, 0.30 * deep, f.v > 0, t + f.y * 9); });
      if (F.near > 0) {
        var r = F.catchR, full = Math.min(vw, vh * 1.3), s = [0, 0.2, 0.24, 0.3, 0.52, 1.0, 1.75][r] * full / 640, e = 1 - Math.pow(1 - F.near, 2.4), side = F.side;
        var x = cx + side * (1 - e) * vw * (r > 4 ? 1.5 : 0.85) + side * s * 268 * (r === 6 ? 0.6 : r < 4 ? 0.25 : 1), y = vh * 0.44 + (1 - e) * vh * 0.2 + (r === 6 ? s * 19 : 0), key = "#" + W.col.map(function (v) { return Math.round(v * 15).toString(16); }).join("");
        g2.save(); g2.globalAlpha = (r === 6 ? 1 : 0.95) * deep; g2.translate(x + F.bite * Math.sin(t * 60) * 4, y); g2.rotate(Math.sin(t * 2.2 + s) * 0.05); g2.scale(side < 0 ? -s : s, s); g2.drawImage(shape(r < 4 ? "junk" : "fish", key), -410, -295); g2.restore();
        if (r === 6 && F.eye > 0) { var ex = x + (side < 0 ? 1 : -1) * s * 174, ey = y - s * 19, o = F.eye, hue = (t * 60) % 360; g2.save(); g2.globalCompositeOperation = "lighter"; g2.globalAlpha = 0.9 * o; g2.drawImage(spark("#ff9ad8"), ex - s * 120, ey - s * 120, s * 240, s * 240); g2.drawImage(spark("#7fe7ff"), ex - s * 78, ey - s * 78, s * 156, s * 156); g2.restore(); g2.fillStyle = "hsl(" + hue + ",100%,86%)"; g2.beginPath(); g2.ellipse(ex, ey, s * 24, s * 27 * o, 0, 0, 7); g2.fill(); g2.fillStyle = "#0a1c38"; g2.beginPath(); g2.ellipse(ex + Math.sin(t * 1.3) * s * 3, ey, s * 6, s * 20 * o, 0, 0, 7); g2.fill(); }
      }
    }
    if (F.hook > 0) {
      var hx = cx + sway * (1 - F.hold);
      g2.strokeStyle = "rgba(255,255,255,.92)"; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(cx, -10); g2.quadraticCurveTo(cx + sway * (2 - F.hold * 2), hy * 0.5, hx, hy); g2.stroke();
      g2.save(); g2.translate(hx, hy);
      g2.globalCompositeOperation = "lighter"; g2.globalAlpha = F.baitOn ? 0.32 : 0.8; g2.drawImage(spark("#bff4ff"), -46, -30, 80, 80); g2.globalCompositeOperation = "source-over"; g2.globalAlpha = 1;
      if (F.baitOn && window.AnBait && AnBait.current && AnBait.current.sprite) {
        var bsz = vw < 760 ? 34 : 46, bs = bsz * 1.24;
        g2.save(); g2.translate(-8, 22); g2.rotate(Math.sin(t * 3.1) * 0.14);
        g2.drawImage(AnBait.current.sprite, -bs / 2, -bs / 2, bs, bs); g2.restore();
        if (Math.random() < dt * 9 && F.bubbles.length < 70) F.bubbles.push({ x: hx - 8 + (Math.random() - 0.5) * 14, y: hy + 16, r: 2 + Math.random() * 3.5, v: 65 + Math.random() * 70, p: Math.random() * 7 });
      }
      g2.lineWidth = 5; g2.lineCap = "round"; g2.strokeStyle = "#fff"; g2.beginPath(); g2.moveTo(0, 0); g2.lineTo(0, 20); g2.arc(-10, 20, 10, 0, Math.PI * 0.95); g2.stroke(); g2.restore();
    }
    F.bubbles.forEach(function (b) { b.y -= b.v * dt; b.x += Math.sin(t * 3 + b.p) * 14 * dt; if (b.y < -20) { b.y = vh + 20; b.x = Math.random() * vw; } g2.globalAlpha = deep * 0.75; g2.strokeStyle = "#d6fbff"; g2.lineWidth = 1.5; g2.beginPath(); g2.arc(b.x, b.y, b.r, 0, 7); g2.stroke(); g2.beginPath(); g2.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.22, 0, 7); g2.stroke(); });
    g2.globalAlpha = 1;
    F.bits = F.bits.filter(function (b) {
      if (b.k) { // light pieces lose speed at once and then drift down
        var d = Math.pow(0.12, dt); b.vx *= d; b.vy = b.vy * d + 70 * dt; b.x += (b.vx + Math.sin(t * 2 + b.a) * 18) * dt; b.y += b.vy * dt; b.a += b.va * dt; b.life -= dt; if (b.life <= 0) return false;
        g2.globalAlpha = Math.min(1, b.life * 1.6); g2.save(); g2.translate(b.x, b.y);
        if (b.k === "spark") { g2.globalCompositeOperation = "lighter"; g2.drawImage(spark(b.c), -b.r * 1.6, -b.r * 1.6, b.r * 3.2, b.r * 3.2); }
        else { g2.rotate(b.a); g2.scale(1, Math.cos(t * 3 + b.r)); g2.fillStyle = b.c; g2.beginPath(); if (b.k === "petal") { g2.moveTo(0, -b.r); g2.bezierCurveTo(b.r, -b.r * 0.6, b.r * 0.6, b.r * 0.8, 0, b.r); g2.bezierCurveTo(-b.r * 0.6, b.r * 0.8, -b.r, -b.r * 0.6, 0, -b.r); } else { g2.moveTo(0, -b.r); g2.lineTo(b.r * 0.87, b.r * 0.5); g2.lineTo(-b.r * 0.87, b.r * 0.5); } g2.fill(); }
        g2.restore(); return true;
      }
      b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt * 0.62; if (b.life <= 0 || b.y > vh + 40) return false; g2.globalAlpha = Math.min(1, b.life * 2.5); g2.fillStyle = b.c; g2.beginPath(); g2.ellipse(b.x, b.y, b.r * 0.8, b.r * (1 + Math.min(1.2, Math.abs(b.vy) / 900)), Math.atan2(b.vy, b.vx) + Math.PI / 2, 0, 7); g2.fill(); return true; });
    F.rings = F.rings.filter(function (o) { o.t += dt; var k = o.t / 0.7; if (k >= 1) return false; g2.globalAlpha = 1 - k; g2.strokeStyle = o.c; g2.lineWidth = 26 * (1 - k); g2.beginPath(); g2.arc(o.x ? vw * o.x : cx, vh * o.y, Math.pow(k, 0.5) * Math.max(vw, vh) * 0.6, 0, 7); g2.stroke(); return true; });
    g2.globalAlpha = 1;
    if (F.lines > 0) { // manga focus lines, redrawn a dozen times a second like hand drawn frames
      var seed = Math.floor(t * 14), R = Math.hypot(vw, vh) * 0.6, i, a, w, inner; g2.fillStyle = "rgba(255,255,255," + 0.92 * F.lines + ")";
      for (i = 0; i < 84; i++) { var q = Math.abs(Math.sin(i * 91.7 + seed * 13.3)) , z = Math.abs(Math.sin(i * 37.1 + seed * 7.9)); a = (i + q) / 84 * Math.PI * 2; w = 0.006 + z * 0.016; inner = R * (0.44 + q * 0.3); g2.beginPath(); g2.moveTo(cx + Math.cos(a) * inner, vh * 0.44 + Math.sin(a) * inner); g2.lineTo(cx + Math.cos(a - w) * R * 1.3, vh * 0.44 + Math.sin(a - w) * R * 1.3); g2.lineTo(cx + Math.cos(a + w) * R * 1.3, vh * 0.44 + Math.sin(a + w) * R * 1.3); g2.fill(); }
    }
  }
  // hold() freezes the picture for a few frames on a hard hit, so the eye feels the weight of it.
  var last = 0, under = 0, halt = 0, lost = 0, T0 = performance.now();
  function hold(ms) { if (calm.matches) return; halt = performance.now() + ms; if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(Math.min(60, ms / 2)); }
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) return;
    if (now < halt) { lost += now - last; last = now; return; }
    var t = (now - T0 - lost) / 1000 + 40, dt = Math.min(0.05, (now - last) / 1000); last = now; if (calm.matches) t = 40;
    if (gl) { gl.uniform2f(U.R, world.width, world.height); gl.uniform1f(U.T, t); gl.uniform1f(U.C, W.cam); gl.uniform1f(U.G, W.glow); gl.uniform1f(U.Q, W.iris); gl.uniform1f(U.V, W.dark); gl.uniform3f(U.K, W.col[0], W.col[1], W.col[2]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    if (F.on) drawFx(t, dt);
    if (window.AnSound && AnSound.under) { var un = Math.max(0, Math.min(1, W.cam * 1.5)); if (Math.abs(un - under) > 0.02) { under = un; AnSound.under(un); } }
    W.shake *= Math.pow(0.02, dt); W.zoom *= Math.pow(0.025, dt); var z = 1 + W.zoom + (W.shake > 0.3 ? 0.03 : 0), k = z > 1.002 ? "translate(" + (Math.random() - 0.5) * W.shake + "px," + (Math.random() - 0.5) * W.shake + "px) scale(" + z + ")" : ""; world.style.transform = k; fx.style.transform = k;
  }
  requestAnimationFrame(frame);

  // Sound.
  // js/sound.js owns the files and the switch. Without it every call is silent.
  function play(name, vol, opt) { return window.AnSound ? AnSound.play(name, vol, opt) : null; }
  var landTimers = [];
  function clearLandTimers() { while (landTimers.length) clearTimeout(landTimers.pop()); }

  // One pull, from the dive to the haul.
  var show = $("show"), stage = $("stage"), run = 0, skip = false, wake = null, busy = false, lastHaul = null, activeReveal = null, haulPending = false;
  // A card that always plays is locked: a skip asked for while it plays waits for it to finish. Sounds of the dive are kept so a skip can cut them off.
  var locked = false, later = false, diving = null;
  function wait(ms) { return new Promise(function (ok) { if (skip) return ok(); var id = setTimeout(done, ms); function done() { clearTimeout(id); wake = null; ok(); } wake = done; }); }
  function tween(ms, ease, step) {
    return new Promise(function (ok) { var t0 = performance.now(); (function f() { var k = skip ? 1 : Math.min(1, (performance.now() - t0) / ms); step(ease(k)); if (k < 1) requestAnimationFrame(f); else ok(); })(); });
  }
  var IO = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }, OUT = function (k) { return 1 - Math.pow(1 - k, 3); }, IN = function (k) { return k * k * k; };
  function flash(cls) { var f = $("flash"); f.className = "flash"; void f.offsetWidth; f.className = "flash go " + (cls || ""); }
  function colour(r) { W.col = TINT[r].slice(); F.rings.push({ t: 0, c: HEX[r], y: 0.44 }); }
  // The main screen speaks to this visitor: what it says depends on what they have pulled so far.
  function hello() {
    var P = PICKS[S.pick], n = (S.market && S.market.sold) || 0, k; for (k in S.own) n += S.own[k];
    if (S.own[S.pick]) return P.have;
    if (S.bust && !n) return "Welcome back after bankruptcy number " + S.bust + ". The fish did not notice.";
    if (!n) return P.first;
    if (S.p5 > 73) return "She is close. You can tell, because nothing else makes sense any more.";
    if (n > 300) return num(n) + " pulls. At this point the fish is fishing for you.";
    if (n > 60) return num(n) + " pulls so far. Most of it was garbage, and all of it was yours.";
    return num(n) + (n === 1 ? " pull" : " pulls") + " so far. The sea is getting used to you.";
  }
  // Millions are shortened on a narrow screen, where the full number would not fit beside the other buttons.
  function short(n) { return n >= 1e6 && innerWidth <= 760 ? (Math.floor(n / 1e4) / 100).toFixed(2) + "M" : num(n); }
  // Each counter in the top bar runs to its new value instead of jumping.
  function counter(id) {
    var seen = null, rolling = 0;
    return function (to) {
      var from = seen === null ? to : seen, me = ++rolling, t0 = performance.now(); if (from === to || calm.matches || document.hidden) { seen = to; $(id).textContent = short(to); return; }
      (function f() { if (me !== rolling) return; var k = Math.min(1, (performance.now() - t0) / 650); seen = Math.round(from + (to - from) * OUT(k)); $(id).textContent = short(seen); if (k < 1) requestAnimationFrame(f); })();
    };
  }
  var showGems = counter("gems"), showPos = counter("posCount");
  function paint() {
    showGems(S.g); showPos(S.pos || 0); $("albumCount").textContent = num(Object.keys(S.own).length) + " / " + num(POOL.length); $("hello").textContent = hello();
    $("depth").style.setProperty("--d", S.p5 / 90); $("depthText").textContent = S.p5 + " m"; $("pity").textContent = 90 - S.p5 === 1 ? "The next pull is UR." : "UR guaranteed in " + (90 - S.p5) + " pulls";
    $("luck").textContent = S.sure ? "100% pick up" : "50/50"; $("luck").title = S.sure ? "The last UR was not the pick up, so the next one is." : "Half of all UR are the pick up."; $("depth").classList.toggle("is-sure", !!S.sure);
    if (heroOf !== S.pick) showPick();
    if (window.AnMarket && AnMarket.updateBadges) AnMarket.updateBadges();
  }

  // The main screen shows the pick up: picture, title and the big Japanese letters.
  var heroOf = "";
  function showPick() {
    var c = BY[S.pick], big = PICKS[S.pick].big, jp = document.querySelector(".kanji"), h = document.querySelector("h1"), first = !heroOf;
    heroOf = c.id;
    $("heroArt").innerHTML = AnRings.svg(c, "rings-6") + '<div class="hero-fish" data-id="' + c.id + '">' + art(c) + "</div>";
    h.innerHTML = big.filter(Boolean).map(function (line) { return "<span>" + line + "</span>"; }).join(" ");
    jp.textContent = c.jp; jp.style.setProperty("--fit", Math.min(1, 5 / c.jp.length).toFixed(3));
    $("poke").setAttribute("aria-label", "Poke " + c.t); $("bubble").className = "bubble"; said = -1;
    if (first || calm.matches) return;
    [document.querySelector(".hero"), h].forEach(function (e) { e.classList.remove("arrive"); void e.offsetWidth; e.classList.add("arrive"); });
  }

  // The pick up can be changed at any time. The depth and a guarantee stay as they are.
  function openPick() {
    var list = $("pickList"), ids = availablePicks();
    list.dataset.n = String(ids.length);
    $("pickNote").textContent = S.sure ? "Your last UR was not the pick up, so the next one is, for certain. Changing keeps that promise." : "Half of all UR are the pick up. If yours is not, the next one is, for certain. Changing keeps your depth.";
    list.innerHTML = ids.map(function (id) {
      var c = BY[id], n = S.own[id] || 0, on = id === S.pick;
      var pic = c.art ? '<img src="' + artUrl(id, "-bust") + '" alt="" width="560" height="700" draggable="false">' : scopeSvg(art(c), "pk-" + id);
      return '<li><button type="button" class="pick-card" data-pick="' + id + '" aria-pressed="' + on + '"><span class="pick-art">' + pic + "</span><b>" + c.n + "</b><small>" + (n ? "You have " + num(n) : "Not caught") + "</small>" + (on ? "<em>Pick up</em>" : "") + "</button></li>";
    }).join("");
    play("open", 0.65); $("pickup").showModal(); var cur = list.querySelector('[aria-pressed="true"]'); if (cur) cur.focus({ preventScroll: true });
  }
  $("openPick").addEventListener("click", openPick);
  $("pickList").addEventListener("click", function (e) {
    var b = e.target.closest("[data-pick]"); if (!b) return;
    var id = b.dataset.pick, change = id !== S.pick, img = new Image(), done = false;
    $("pickup").close(); $("openPick").focus({ preventScroll: true });
    if (!change) { play("close", 0.55); return; }
    S.pick = id; save(); play("flip", 0.8);
    if (!BY[id] || !BY[id].art) { paint(); return; }
    // The new picture is decoded first, so the old one never leaves an empty place.
    var go = function () { if (done) return; done = true; paint(); };
    img.src = artUrl(id, ""); setTimeout(go, 1500); (img.decode ? img.decode() : Promise.resolve()).then(go, go);
  });

  var shortOf = 1;
  async function pull(count) {
    if (busy) return;
    if (S.g < PRICE * count) {
      play("denied", 0.75);
      var need = PRICE * count - S.g, fish = window.AnExchange && AnExchange.cost(need) <= AnExchange.held() ? AnExchange.cost(need) : 0;
      shortOf = count;
      $("shortText").textContent = "You are short " + num(need) + " diamonds. Luckily, we have no standards.";
      $("shortPos").hidden = !fish; $("shortPos").textContent = "Use " + num(fish) + " Poseidonia";
      if (!$("short").open) $("short").showModal();
      $(fish ? "shortPos" : "shortGo").focus({ preventScroll: true });
      return;
    }
    clearLandTimers();
    busy = true; S.g -= PRICE * count; var got = [], i, me = ++run;
    for (i = 0; i < count; i++) {
      var prevP5 = S.p5;
      var id = roll(S, Math.random), c = BY[id], x = Math.random(), fake = c.key, one = { c: c, fresh: fake ? !S[fake] : !S.own[id], as: c.r };
      if (fake) one.n = S[fake] = (S[fake] || 0) + 1; else { S.own[id] = (S.own[id] || 0) + 1; S.noise[id] = +(Math.random() * 2 - 1).toFixed(3); one.n = S.own[id]; }
      if (one.fresh && !fake && AnPowers.has("ur-betta")) AnPowers.income(AnPowers.n("ur-betta"), "ur-betta");
      if (c.r === 6) { one.urPull = prevP5 + 1; one.missed = S.sure; }
      // Some SSR arrive dressed as SR and some UR as SSR, and turn over on screen. The result is already decided, so the odds stay as written.
      if ((c.r === 5 && x < 0.35) || (c.r === 6 && x < 0.4)) one.as = c.r - 1; got.push(one);
    }
    got.forEach(function (o) { ready(o.c); if (entranceMs(o.c) && window.AnSound && AnSound.warm) AnSound.warm("star-" + o.c.id); }); save(); paint(); skip = false; locked = later = false; F.woke = false; F.baitOn = 0; sheet = ""; stage.style.background = "";
    stage.innerHTML = ""; stage.className = "stage"; $("results").hidden = true; $("skip").hidden = false; $("revealSave").hidden = true; activeReveal = null; $("count").textContent = ""; $("say").textContent = "";
    document.body.classList.add("diving"); if (!show.open) show.showModal(); stage.focus({ preventScroll: true });
    if (!skip && window.AnBait) await AnBait.open({ count: count, alive: function () { return me === run; } });
    if (me !== run) return;
    if (window.AnSound && AnSound.duck) AnSound.duck(true);
    if (!calm.matches && !skip) await cast(Math.max.apply(null, got.map(function (o) { return o.as; })), me); else W.cam = -0.5;
    if (me !== run) return;
    for (i = 0; i < count; i++) {
      // Skip jumps over everything except a new card of SSR or UR, a character of SSR or UR and a painted UR, even as spares: those always get their scene.
      var must = got[i].c.r > 4 && (got[i].fresh || person(got[i].c) || (got[i].c.r === 6 && !!got[i].c.art)), was = skip; if (skip && !must) continue;
      skip = false; locked = must; $("skip").hidden = must; await reveal(got[i], i, count, me, must, was); if (me !== run) return; locked = false; skip = skip || was || later; later = false; $("skip").hidden = false;
    }
    finish(got, count);
  }

  function ease(o, k, to, ms, f) { var a = o[k]; return tween(ms, f || IO, function (q) { o[k] = a + (to - a) * q; }); }

  // Puts the sea back to rest and hushes the dive, for a skip that lands in the middle of it.
  function surface() {
    if (diving) { diving.stop(0.12); diving = null; }
    F.lines = 0; F.near = 0; F.hook = 0; F.eye = 0; F.baitOn = 0; F.hold = 0; W.dark = 0; W.iris = 0; W.glow = 0; W.cam = -0.5; W.shake = 0; $("reel").hidden = true; $("void").className = "void"; word();
  }
  async function cast(best, me) {
    var i, from = W.cam; F.on = true; F.hook = 0; F.near = 0; F.eye = 0; F.bite = 0; F.hold = 0; F.lines = 0; F.baitOn = window.AnBait && AnBait.current ? 1 : 0; F.bits = []; F.rings = []; F.catchR = Math.min(5, best); F.side = Math.random() < 0.5 ? 1 : -1; W.col = TINT[3].slice(); W.glow = 0; W.iris = 0; W.dark = 0;
    fillSea(); diving = play("dive", 0.8); tween(1500, OUT, function (k) { if (me === run) F.hook = k; });
    await tween(230, OUT, function (k) { W.cam = from - 0.05 * k; }); from = W.cam; // the camera looks up first, then falls
    await tween(1300, IO, function (k) { W.cam = from + (1 - from) * k; }); if (me !== run) return; if (skip) return surface();
    play("approach", 0.7);
    await tween(best > 4 ? 1900 : best === 4 ? 1350 : 1000, OUT, function (k) { F.near = k; W.glow = 0.22 * k; if (best > 4 && !skip) W.shake = Math.max(W.shake, k * 6); }); if (me !== run) return; if (skip) return surface();
    if (!skip) {
      if (F.baitOn && window.AnBait && AnBait.current) {
        var bx = vw / 2 - 8, by = vh * 0.44 + 22, bc = AnBait.current.hex;
        for (i = 0; i < 9; i++) { var ba = Math.random() * Math.PI * 2, bv = 120 + Math.random() * 240; F.bits.push({ x: bx, y: by, vx: Math.cos(ba) * bv, vy: Math.sin(ba) * bv - 120, r: 4 + Math.random() * 6, c: i % 3 === 0 ? AnBait.current.shadow : bc, life: 0.9 }); }
        play("bait-burst", 0.55); F.baitOn = 0;
      }
      play("bite", 1); F.bite = 1; F.lines = 1; W.shake = 24; W.zoom = 0.2; word("HIT!", "ヒット"); hold(130); await wait(520); word(); tween(300, OUT, function (k) { F.lines = 1 - k; });
    }
    if (!skip) await reel(best, me); if (me !== run) return; if (skip) return surface();
    $("reel").hidden = true; word();
    if (best === 6) { await awaken(me); if (me !== run) return; if (skip) return surface(); F.woke = true; }
    await breach(best, me);
  }
  function fillSea() {
    var i; F.bubbles = []; for (i = 0; i < 46; i++) F.bubbles.push({ x: Math.random() * vw, y: Math.random() * vh, r: 2 + Math.random() * 8, v: 50 + Math.random() * 130, p: Math.random() * 7 });
    F.school = []; for (i = 0; i < 9; i++) F.school.push({ x: Math.random() * vw, y: 0.12 + Math.random() * 0.8, s: 0.05 + Math.random() * 0.09, v: (Math.random() < 0.5 ? -1 : 1) * (25 + Math.random() * 55) });
  }
  function word(en, jp) { var w = $("word"); w.className = "word"; w.innerHTML = ""; if (!en) return; void w.offsetWidth; w.innerHTML = "<b>" + en + "</b><i>" + jp + "</i>"; w.className = "word go"; }

  async function breach(r, me) {
    if (skip) return surface();
    play("breach", 1); F.hold = 1; F.lines = 1;
    await tween(r === 6 ? 1500 : 640, r === 6 ? IO : IN, function (k) { W.cam = 1 - 1.5 * k; F.hook = Math.max(0, F.hook - 0.06); F.near = Math.max(0, F.near - 0.05); if (r === 6 && !skip) W.shake = Math.max(W.shake, 12 * (1 - k)); }); if (me !== run) return;
    if (skip) return surface();
    F.lines = 0; F.near = 0; F.hook = 0; F.eye = 0; W.dark = 0; W.iris = 0; W.glow = 0; if (!skip) { flash("f" + r); W.shake = 30; spray(r > 4 ? 230 : 130, vh * 1.5); F.rings.push({ t: 0, c: "#fff", y: 0.6 }); }
  }

  // The line breaks and the sea goes black. Then something enormous opens one eye.
  async function awaken(me) {
    play("snap", 1); W.shake = 40; F.hook = 0; F.baitOn = 0; F.near = 0; F.bubbles = []; F.school = []; W.dark = 1; W.glow = 0; flash("snap");
    await wait(260); if (me !== run || skip) return; var v = $("void"); v.className = "void go"; await wait(1150); if (me !== run || skip) return;
    play("awake", 1); F.catchR = 6; F.near = 1; F.side = 1; W.col = TINT[6].slice(); v.className = "void";
    ease(F, "eye", 1, 420, OUT); await wait(620); if (me !== run || skip) return;
    ease(W, "dark", 0, 1100, IO); ease(W, "iris", 1, 700, IO); fillSea(); await ease(W, "glow", 1.15, 1150, IO); if (me !== run || skip) return; W.shake = 26; F.lines = 1; await wait(260);
  }

  // The bar fills by itself, and faster with every tap. The colour of the water gives the catch away on the way up.
  function reel(best, me) {
    var box = $("reel"), fill = $("reelFill"), p = 0, at = 3, t = performance.now(), held = false; box.hidden = false; box.dataset.r = 3;
    var tap = function (e) { if (e.target.closest && e.target.closest("#skip")) return; held = true; p += 0.075; W.shake = Math.max(W.shake, 9); play("tap", 0.4); box.classList.remove("hit"); void box.offsetWidth; box.classList.add("hit"); }, up = function () { held = false; };
    var key = function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); tap({ target: stage }); held = false; } };
    show.addEventListener("pointerdown", tap); addEventListener("pointerup", up); show.addEventListener("keydown", key); var hum = play("reel", 0.5, true);
    return new Promise(function (ok) {
      (function f() {
        var n = performance.now(); p += (n - t) / 1000 * (held ? 0.62 : 0.30) * (best > 4 && p > 0.86 ? 0.4 : 1); // the last stretch drags when something big is on the line
        t = n; F.hold = Math.min(1, p); W.glow = 0.25 + p * 0.75;
        if (best >= 4 && at === 3 && p > 0.42) { at = 4; colour(4); W.shake = 16; W.zoom = 0.1; hold(60); play("upgrade", 0.8); }
        if (best >= 5 && at === 4 && p > 0.76) { at = 5; colour(5); W.shake = 34; W.zoom = 0.2; hold(110); flash("f5 soft"); play("upgrade", 1, { rate: 1.1225 }); }
        fill.style.transform = "scaleX(" + Math.min(1, p) + ")"; if (+box.dataset.r !== at) box.dataset.r = at;
        if (p < 1 && !skip && me === run) return requestAnimationFrame(f);
        show.removeEventListener("pointerdown", tap); removeEventListener("pointerup", up); show.removeEventListener("keydown", key); if (hum) hum.stop(); ok();
      })();
    });
  }

  function rings(cls) {
    var tri = "", i; for (i = 0; i < 6; i++) tri += '<path d="M300 14l11 19h-22z" transform="rotate(' + i * 60 + ' 300 300)"/>';
    return '<svg class="rings ' + (cls || "") + '" viewBox="0 0 600 600" aria-hidden="true"><g class="ring-a"><circle cx="300" cy="300" r="268" stroke-width="3"/><circle cx="300" cy="300" r="252" stroke-width="13" stroke-dasharray="150 34 20 34"/></g><g class="ring-b"><circle cx="300" cy="300" r="222" stroke-width="2.5" stroke-dasharray="3 12"/>' + tri + '</g><g class="ring-c"><circle cx="300" cy="300" r="194" stroke-width="7" stroke-dasharray="305 101"/></g></svg>';
  }
  function plate(o, r) {
    var c = o.c; return '<div class="plate"><p class="plate-tier" data-t="' + TIER[r] + '">' + TIER[r] + '</p><h2 class="' + (c.t.length > 21 ? "long" : "") + '">' + c.n + "</h2><p class=\"plate-q\">" + c.q + '</p><p class="plate-tip"><b>Wisdom from the Deep</b>' + tip(c) + '</p><p class="plate-foot"><span>No. ' + String(POOL.indexOf(c) + 1).padStart(4, "0") + "</span>" + (o.fresh ? "<em>New</em>" : "<span>Copy " + num(o.n) + "</span>") + "</p></div>";
  }
  // Prefix SVG defs IDs per mount site so clipPath urls never resolve into hidden dialogs.
  function scopeSvg(html, tag) {
    return html.replace(/id="(f-[^"]+)"/g, 'id="' + tag + '-$1"').replace(/url\(#(f-[^)]+)\)/g, 'url(#' + tag + '-$1)');
  }
  // A painted card first shows its place in the dark. When the light comes on, the character stands in it.
  // A card that is still dressed as a lower tier keeps the plain scene, so the painting does not give it away.
  function scene(o, r) {
    var c = o.c;
    // The standing cutout enters on its own layer before the finished painting appears.
    if (c.scene && r === c.r && newScene(c)) return '<div class="paint paint-swap" data-art="' + c.id + '" aria-hidden="true"><div class="paint-lean"><div class="paint-cam"><div class="swap-intro"><div class="swap-back"><img src="' + artUrl(c.id, "-back") + '" alt="" draggable="false"><i class="swap-signal"></i></div><img class="swap-cut" src="' + artUrl(c.id) + '" alt="" draggable="false"></div><img class="paint-full" src="' + painting(c, upright.matches) + '" alt="" draggable="false"></div></div><b class="paint-jp" lang="ja">' + c.jp + '</b></div>' + plate(o, r);
    if (o.c.scene && r === o.c.r) return '<div class="paint" aria-hidden="true"><div class="paint-lean"><div class="paint-cam">' + (upright.matches ? "" : '<img class="paint-room" src="' + artUrl(o.c.id, "-back") + '" alt="" draggable="false">') + '<img class="paint-full" src="' + painting(o.c, upright.matches) + '" alt="" draggable="false"></div></div><span class="paint-shade"></span><b class="paint-jp" lang="ja">' + o.c.jp + "</b></div>" + plate(o, r);
    return '<div class="scene-bg" aria-hidden="true"><span class="rays"></span><span class="tiles"></span><b class="kana">' + (o.c.r > 3 ? o.c.jp : "ハズレ") + "</b></div>" + (r === 6 ? AnRings.svg(o.c, "rings-6") : r > 3 ? rings("rings-" + r) : "") + '<div class="figure' + (o.c.art ? " has-art" : "") + '" aria-hidden="true"><div class="figure-in">' + scopeSvg(art(o.c), "st") + "</div></div>" + plate(o, r) + '<svg class="crack" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M52 0L47 18L58 30L44 46L55 60L46 76L53 100M58 30L78 24L100 34M44 46L22 40L0 52M55 60L80 66L100 62M46 76L24 84L8 100"/></svg>';
  }

  // Six UR cards have an entrance of their own, in milliseconds. The other painted UR and SSR have one in js/entrance.js. A new copy stays in the dark until it has played.
  var STAR = { "gradient-descent": 3000, "cold-start": 3100, "fish-ascended": 3000, "ground-truth": 3200, "hallucination": 3100, "early-stopping": 3000 };
  var stopStarFx = null;
  function mountStarFx(c) {
    if (stopStarFx) { stopStarFx(); stopStarFx = null; }
    if (AnEntrance.has(c.id)) { var end = AnEntrance.mount(c, stage, { up: upright.matches, url: function (part) { return artUrl(c.id, part); }, painting: painting(c, upright.matches) }); return (stopStarFx = function () { end(); stopStarFx = null; }); }
    if (c.id !== "hallucination" && c.id !== "early-stopping") return null;
    var el = document.createElement("div");
    el.setAttribute("aria-hidden", "true");
    var raf = 0, alive = true;
    if (c.id === "hallucination") {
      // The world she tells you about is her painting turned over: there the city stands upright. Her step breaks the water, and the ring that spreads from it shows how things really are.
      var up = upright.matches, foot = up ? [0.527, 0.823] : [0.629, 0.92], box = up ? [20.44, 19.94, 66.69] : [50.04, 13.59, 26.67];
      el.className = "star-fx star-hal" + (up ? " up" : "");
      el.innerHTML =
        '<div class="sh-lie"><img src="' + artUrl(c.id, "-back") + '" alt="" draggable="false"></div>' +
        '<div class="sh-frame sh-her"><img src="' + artUrl(c.id) + '" alt="" draggable="false" style="left:' + box[0] + '%;top:' + box[1] + '%;width:' + box[2] + '%"></div>' +
        '<div class="sh-truth"><img src="' + painting(c, up) + '" alt="" draggable="false"></div>' +
        '<div class="sh-rings"><i></i><i></i><i></i></div>';
      stage.appendChild(el);
      var t0 = performance.now(), lie = el.querySelector(".sh-lie"), her = el.querySelector(".sh-her"), truth = el.querySelector(".sh-truth"), rings = el.querySelectorAll(".sh-rings i");
      // The painting covers the stage in the same way as the finished picture does, so that nothing jumps when that one takes over.
      var SW = el.clientWidth, SH = el.clientHeight, ratio = up ? 9 / 16 : 16 / 9, fw = Math.max(SW, SH * ratio), fh = fw / ratio, fx = (SW - fw) * (up ? 0.5 : 0.68), fy = (SH - fh) * (up ? 0 : 0.4);
      her.style.cssText = "left:" + fx + "px;top:" + fy + "px;width:" + fw + "px;height:" + fh + "px";
      var cx = fx + foot[0] * fw, cy = fy + foot[1] * fh, far = Math.hypot(Math.max(cx, SW - cx) / 1.3, Math.max(cy, SH - cy)) * 1.05;
      el.querySelector(".sh-rings").style.cssText = "left:" + cx + "px;top:" + cy + "px";
      function tickH(now) {
        if (!alive) return;
        var t = now - t0, k = function (a, d) { return Math.max(0, Math.min(1, (t - a) / d)); }, seen = k(240, 860), come = 1 - Math.pow(1 - k(1200, 820), 3), open = k(2080, 700);
        lie.style.opacity = seen.toFixed(3);
        lie.style.transform = "scale(" + (1.12 - 0.09 * k(240, 2500)).toFixed(4) + ")";
        var step = k(1350, 620); // three steps, one for each step in the sound
        her.style.opacity = come.toFixed(3);
        her.style.transform = "translate3d(0," + (-Math.abs(Math.sin(step * Math.PI * 3)) * fh * 0.007).toFixed(1) + "px,0) scale(" + (0.9 + 0.1 * come).toFixed(4) + ")";
        var R = far * open * open;
        truth.style.clipPath = "ellipse(" + (R * 1.3).toFixed(1) + "px " + R.toFixed(1) + "px at " + cx.toFixed(1) + "px " + cy.toFixed(1) + "px)";
        for (var i = 0; i < rings.length; i++) {
          var q = k(2080 + i * 150, 700), r = far * q * q;
          rings[i].style.opacity = q > 0 && q < 1 ? String((1 - q * 0.6).toFixed(3)) : "0";
          rings[i].style.width = (r * 2.6).toFixed(1) + "px"; rings[i].style.height = (r * 2).toFixed(1) + "px";
        }
        if (t < 3100) raf = requestAnimationFrame(tickH);
      }
      raf = requestAnimationFrame(tickH);
    } else {
      el.className = "star-fx star-es";
      var ticksHtml = "";
      for (var ti = 0; ti < 11; ti++) {
        var ang = 30 + ti * 30;
        ticksHtml += '<span class="se-tick" style="--a:' + ang + 'deg"><i></i></span>';
      }
      el.innerHTML =
        '<div class="se-dial">' + ticksHtml + "</div>" +
        '<div class="se-pivot"><span class="se-rod"></span><span class="se-bob"></span></div>';
      stage.appendChild(el);
      var weights = [140, 155, 172, 190, 208, 226, 245, 265, 286, 308, 330];
      var angles = [28, -26, 23, -21, 18.5, -16, 14, -12, 10, -8.2, 6.5];
      var stops = [0];
      for (var wi = 0; wi < weights.length; wi++) stops.push(stops[wi] + weights[wi]);
      var pivot = el.querySelector(".se-pivot");
      var tickEls = el.querySelectorAll(".se-tick i");
      var et0 = performance.now();
      function tickE(now) {
        if (!alive) return;
        var t = now - et0;
        if (t >= 2650) {
          pivot.style.transform = "rotate(-4.2deg)";
          for (var j = 0; j < tickEls.length; j++) tickEls[j].style.opacity = "0.52";
          return;
        }
        var seg = 0;
        while (seg < weights.length - 1 && t >= stops[seg + 1]) seg++;
        var angle = -4.2;
        if (t < stops[weights.length]) {
          var u = Math.max(0, Math.min(1, (t - stops[seg]) / weights[seg]));
          var from = seg === 0 ? 0 : angles[seg - 1];
          var to = angles[seg];
          angle = from + (to - from) * (0.5 - 0.5 * Math.cos(Math.PI * u));
        } else {
          var fu = Math.max(0, Math.min(1, (t - stops[weights.length]) / (2650 - stops[weights.length])));
          angle = angles[weights.length - 1] + (-4.2 - angles[weights.length - 1]) * (1 - Math.pow(1 - fu, 2));
        }
        pivot.style.transform = "rotate(" + angle.toFixed(2) + "deg)";
        for (var k = 0; k < tickEls.length; k++) {
          var hit = stops[k + 1];
          if (t < hit) tickEls[k].style.opacity = "0.12";
          else {
            var age = Math.min(1, (t - hit) / 380);
            tickEls[k].style.opacity = String((1 - age * 0.48).toFixed(3));
          }
        }
        raf = requestAnimationFrame(tickE);
      }
      raf = requestAnimationFrame(tickE);
    }
    stopStarFx = function () {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      if (el.parentNode) el.remove();
      stopStarFx = null;
    };
    return stopStarFx;
  }
  // Drifting light in the colour of a UR card, over its close-up and its entrance. Snow falls, everything else rises.
  var AIR = { "fish-ascended": "#ffe08a", "ground-truth": "#ffe9a8", "cold-start": "#dff4ff", "gradient-descent": "#ffc27a", "hallucination": "#ffb3dc", "early-stopping": "#c9dcff", "dummy-variable": "#e8f1ff", "job-application": "#ffffff", "sea-monster": "#b6ffcf" };
  function motes(c, cls, n) {
    var h = '<div class="' + cls + (c.id === "cold-start" ? " fall" : "") + '" aria-hidden="true" style="--air:' + (AIR[c.id] || "#fff") + '">';
    for (var k = 0; k < n; k++) h += '<i style="--x:' + ((k * 61.8 + 7) % 100).toFixed(1) + "%;--s:" + (4 + (k * 7) % 9) + "px;--d:" + ((k * 0.37) % 1.6).toFixed(2) + "s;--t:" + (1.9 + (k % 5) * 0.28).toFixed(2) + 's"></i>';
    return h + "</div>";
  }
  function mountAir(c, ms) {
    var el = document.createElement("div"); el.className = "ur-air"; el.setAttribute("aria-hidden", "true"); el.style.setProperty("--air", AIR[c.id] || "#fff"); el.style.setProperty("--end", Math.max(0, ms - 800) + "ms");
    el.innerHTML = motes(c, "ur-motes", 18) + '<b class="ur-sweep"></b>'; stage.appendChild(el);
    return function () { el.remove(); };
  }
  function entranceMs(c) { return c.scene ? AnEntrance.ms(c.id) || STAR[c.id] || 0 : 0; }
  async function dark(o, r, ms, me) {
    var star = r === o.c.r && !skip && entranceMs(o.c), id = o.c.id, long = star && STAR[id] && AnEntrance.has(id);
    // A card with a sound of its own and a camera tour hears the tour first, and its own sound comes in so that both end together.
    var v = star ? play(STAR[id] ? "star-" + id : AnEntrance.sound(id), 0.9, long ? { delay: (star - STAR[id]) / 1000 } : null) : null, whips = long ? play("tour", 0.55) : null;
    var clearFx = star ? mountStarFx(o.c) : null, clearAir = star && o.c.r === 6 ? mountAir(o.c, star) : null;
    if (r === 6 && !v) play("stamp", 0.5);
    await wait(star ? star : newScene(o.c) && r === o.c.r ? 1250 : ms);
    if (clearFx) clearFx();
    if (clearAir) clearAir();
    if (me !== run || skip) { if (v) v.stop(0.08); if (whips) whips.stop(0.08); }
  }
  var sheet = ""; // the colour of the card before, seen under the next one while it wipes in
  async function reveal(o, i, count, me, must, rushed) {
    // After a skip a card goes straight to its own scene: no disguise and no second trip through the dark water.
    var c = o.c, r = rushed ? c.r : o.as, quiet = calm.matches, z = $("cutin"); $("count").textContent = count > 1 ? i + 1 + " / " + count : ""; $("revealSave").hidden = true; activeReveal = null; stage.innerHTML = ""; stage.className = "stage"; F.bits = F.bits.filter(function (b) { return !b.k; });
    var out = function () { if (me !== run) return true; if (skip && !must) { surface(); return true; } return false; };
    if (!quiet && !rushed && r === 6 && !F.woke) { await ease(W, "cam", 1, 700, IN); if (out()) return; await awaken(me); if (out()) return; await breach(6, me); if (out()) return; }
    if (r === 6) F.woke = false;
    await ready(c); if (out()) return;
    if (r > 4) sheet = ""; stage.style.background = "";
    if (!quiet && r > 4 && r === c.r) { await cutin(c, r, me); if (out()) return; }
    W.col = TINT[r].slice(); stage.style.background = sheet; sheet = HEX[r]; stage.innerHTML = scene(o, r); stage.className = "stage r" + r + " dark"; if (!quiet) { await dark(o, r, r === 6 ? 900 : r === 5 ? 620 : r === 4 ? 380 : 90, me); if (out()) return; }
    if (r !== c.r) { // the card turns out to be worth one tier more
      if (!quiet) { await wait(520); if (out()) return; play("flip", 1); stage.classList.add("cracking"); W.shake = 14; await wait(780); if (out()) return; W.shake = 46; hold(90); }
      r = c.r;
      if (!quiet && r === 5) { await cutin(c, r, me); if (out()) return; }
      if (!quiet && r === 6) { stage.innerHTML = ""; stage.className = "stage"; await ease(W, "cam", 1, 620, IN); if (out()) return; await awaken(me); if (out()) return; await breach(6, me); if (out()) return; await cutin(c, 6, me); if (out()) return; }
      if (!quiet) flash("f" + r); W.col = TINT[r].slice(); stage.innerHTML = scene(o, r); stage.className = "stage r" + r + " dark risen"; if (!quiet) { await dark(o, r, 560, me); if (out()) return; }
    }
    stage.classList.remove("dark"); stage.classList.add("lit"); activeReveal = o; $("revealSave").hidden = r <= 4; play(r < 4 ? "reveal-low" : "reveal-" + TIER[r].toLowerCase(), 0.9); if (o.fresh) setTimeout(function () { if (me === run && stage.classList.contains("lit")) play("new", 0.65); }, 180); $("say").textContent = c.t + ", " + TIER[r] + ".";
    if (!quiet) { if (r > 3) { confetti(r, r === 6 ? 230 : r === 5 ? 140 : 60); if (r > 4) flash("f" + r + " soft"); W.shake = r > 4 ? 26 : 10; } F.rings.push({ t: 0, c: HEX[r], y: 0.47 }); }
    await touch(r > 4 ? 1100 : 220);
    $("revealSave").hidden = true; activeReveal = null;
  }
  function cutin(c, r, me) {
    var z = $("cutin"); F.lines = 0.7; play("cutin", 1);
    z.innerHTML = '<div class="cutin-band"><div class="cutin-art">' + (c.art && c.eyes ? '<img src="' + artUrl(c.id, "-eyes") + '" alt="" draggable="false">' : scopeSvg(art(c), "ci")) + '</div></div><div class="cutin-band thin"></div>'; z.className = "cutin go r" + r + (c.art && c.eyes ? " eyes" : c.k ? " small" : "") + (newScene(c) ? " eyes-swap" : "");
    if (r === 6) z.insertAdjacentHTML("beforeend", motes(c, "cutin-motes", 14));
    return wait(r === 6 ? 1750 : 1200).then(async function () {
      z.className = "cutin"; z.innerHTML = ""; F.lines = 0; if (r !== 6 || me !== run || skip) return;
      z.innerHTML = '<div class="stamps"><b>大</b><b>漁</b><i>The big one</i></div>'; z.className = "cutin go stamped"; play("stamp", 1); W.shake = 30; W.zoom = 0.1; await wait(350); play("stamp", 1); W.shake = 46; W.zoom = 0.2; hold(80); await wait(950); z.className = "cutin"; z.innerHTML = "";
    });
  }
  // Waits for a click, a tap or a key. The first moments do not count, so nobody taps a rare card away by accident.
  function touch(hold) {
    return new Promise(function (ok) { if (skip) return ok();
      var t0 = performance.now(), off = function () { show.removeEventListener("click", next); show.removeEventListener("keydown", key); wake = null; ok(); };
      var next = function (e) { if (e.target.closest("#skip, #revealSave") || (window.AnShare && AnShare.isOpen()) || performance.now() - t0 < hold) return; off(); };
      var key = function (e) { if (window.AnShare && AnShare.isOpen()) return; if ((e.key === " " || e.key === "Enter" || e.key === "ArrowRight") && !e.repeat && document.activeElement !== $("skip") && document.activeElement !== $("revealSave")) { e.preventDefault(); if (performance.now() - t0 >= hold) off(); } };
      show.addEventListener("click", next); show.addEventListener("keydown", key); wake = off; stage.focus({ preventScroll: true });
    });
  }

  // The frame of an SSR or UR on the results screen: two corners and a crest, a gold shell for SSR and a winged jewel for UR.
  var CORNER = '<svg class="fr-c" viewBox="0 0 40 40"><path d="M3 37V3H37L28 13H13V28Z"/><path class="fr-in" d="M18 24V18H24"/></svg>';
  var CREST = {
    5: '<svg class="fr-top" viewBox="0 0 96 48"><path d="M30 34C18 36 9 31 3 22C14 24 23 21 31 25ZM66 34C78 36 87 31 93 22C82 24 73 21 65 25Z"/><path d="M48 4C64 4 74 16 72 28L56 42H40L24 28C22 16 32 4 48 4Z"/><path class="fr-in" d="M48 9V39M36 12L43 39M60 12L53 39M28 21L38 38M68 21L58 38"/></svg>',
    6: '<svg class="fr-top" viewBox="0 0 96 48"><path class="fr-w" d="M36 30C26 14 14 12 2 5C4 15 9 20 15 23L9 24C14 31 24 38 38 37ZM60 30C70 14 82 12 94 5C92 15 87 20 81 23L87 24C82 31 72 38 58 37Z"/><path d="M48 2L64 23L48 46L32 23Z"/><path class="fr-a" d="M48 4V23H33.5Z"/><path class="fr-b" d="M48 4V23H62.5Z"/><path class="fr-d" d="M48 44V23H33.5Z"/><path class="fr-e" d="M48 44V23H62.5Z"/><path class="fr-in" d="M43 13L38 20"/></svg>'
  };
  function rim(r) { return r > 4 ? '<i class="frame" aria-hidden="true">' + CORNER + CORNER + CREST[r] + "</i>" : ""; }
  function person(c) { return !!c.art && !c.thing; }
  function finish(got, count) {
    $("cutin").className = "cutin"; $("cutin").innerHTML = ""; $("void").className = "void"; $("reel").hidden = true; word(); F.lines = 0; F.near = 0; F.hook = 0; F.eye = 0; W.glow = 0; W.dark = 0; W.iris = 0; W.cam = -0.5; F.on = true;
    stage.innerHTML = ""; stage.className = "stage"; stage.style.background = ""; $("skip").hidden = true; $("revealSave").hidden = true; activeReveal = null; $("count").textContent = ""; wake = null; skip = false;
    var top = got.reduce(function (a, o) { return Math.max(a, o.c.r); }, 0);
    var lastUr = got.filter(function (o) { return o.c.r === 6; }).pop();
    var verdictText = top === 6 ? (lastUr.missed ? "You lost the 50/50. The next UR is the pick up." : "The sea will talk about this.") : top === 5 ? "Statistically, this should not have happened." : count === 1 ? (top < 4 ? "It came out of the sea, and it wants to go back." : got[0].c.k ? "A fish. An actual fish." : "Someone was living down there.") : "A normal amount of garbage.";
    $("verdict").textContent = verdictText + got.filter(function(o){return o.fresh && o.c.r===6;}).map(function(o){return " " + AnPowers.line(o.c.id, S);}).join("");
    lastHaul = { got: got, count: count, verdict: verdictText };
    haulPending = true;
    // Order landing animation so the best card lands last with weight.
    var order = got.map(function (o, i) { return { i: i, score: o.c.r * 10 + (o.fresh ? 1 : 0) }; });
    order.sort(function (a, b) { return a.score - b.score || a.i - b.i; });
    var rankOf = [], bestIdx = order[order.length - 1].i;
    order.forEach(function (item, k) { rankOf[item.i] = k; });
    $("haul").innerHTML = got.map(function (o, i) {
      var no = String(POOL.indexOf(o.c) + 1).padStart(4, "0");
      var st = ""; for (var j = 0; j < o.c.r; j++) st += '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#star"/></svg>';
      return '<li class="strip r' + o.c.r + (i === bestIdx && count > 1 ? " is-best" : "") + '" data-card="' + o.c.id + '" style="--i:' + i + ";--d:" + rankOf[i] + '"><div class="strip-in"><span class="strip-art" aria-hidden="true">' + scopeSvg(bust(o.c), "hl" + i) + '</span><b class="strip-tier" data-t="' + TIER[o.c.r] + '">' + TIER[o.c.r] + '</b><span class="strip-name">' + o.c.n + '</span><span class="strip-meta"><span class="strip-stars" aria-label="' + o.c.r + ' stars">' + st + '</span><span class="strip-no">No. ' + no + "</span></span></div>" + rim(o.c.r) + (o.fresh ? "<em>New</em>" : "") + "</li>";
    }).join("");
    clearLandTimers();
    if (!calm.matches) {
      for (var k = 0; k < count; k++) {
        (function (step) { landTimers.push(setTimeout(function () { if (!show.open || $("results").hidden) return; play("land", 0.6, { rate: 0.94 + step * 0.029 }); }, Math.round(step * 75 + 280))); })(k);
      }
      if (count > 1) landTimers.push(setTimeout(function () { if (!show.open || $("results").hidden) return; play("haul", 0.78); }, Math.round(count * 75 + 340)));
    } else if (count > 1) {
      play("haul", 0.75);
    }
    var bt = $("baitTag"), bb = $("baitTagBall"), btx = $("baitTagText");
    if (window.AnBait && AnBait.current && AnBait.current.mini) {
      bb.textContent = ""; bb.style.setProperty("--bc", AnBait.current.hex); bb.appendChild(AnBait.current.mini);
      btx.textContent = "Bait: " + AnBait.current.name; bt.hidden = false;
    } else { bt.hidden = true; }
    $("haul").className = count === 1 ? "one" : ""; $("again").className = "tank" + (count > 1 ? " tank-ten" : ""); $("again").innerHTML = tank(count, "Again x" + count); $("again").dataset.n = count; $("results").hidden = false; busy = false; takeNewer(); $("again").focus({ preventScroll: true });
    if (window.AnSound && AnSound.duck) AnSound.duck(false);
  }
  function home() { if (stopStarFx) stopStarFx(); if (window.AnBait && AnBait.isOpen && AnBait.isOpen()) AnBait.stop(); clearLandTimers(); run++; busy = false; takeNewer(); F.baitOn = 0; activeReveal = null; $("revealSave").hidden = true; if (show.open) show.close(); $("haul").innerHTML = ""; document.body.classList.remove("diving"); var ranHaul = haulPending; haulPending = false; if (ranHaul && window.AnTune) AnTune.afterHaul(); var a = W.cam, me = run; skip = false; tween(calm.matches ? 1 : 900, IO, function (k) { if (me === run) W.cam = a * (1 - k); }).then(function () { if (me === run) { F.on = false; g2.clearRect(0, 0, fx.width, fx.height); } }); }

  // What bank.js builds on.
  window.AnGacha = {
    get state() { return S; }, set state(v) { S = v; }, get behind() { return behind; }, pool: POOL, by: BY, tier: TIER, save: save, paint: paint, num: num, art: art, artUrl: artUrl, bust: bust, painting: painting, tip: tip, fish: fishArt, card: card, tilt: tilt, play: play, calm: calm,
    // UR cards whose spares may be sold or used as data. Every UR is locked until the player unlocks it, and locks again after the sale or a reload.
    open: {}, locked: function (id) { return BY[id].r === 6 && !this.open[id]; },
    gift: GIFT, padlock: function (free) { return '<svg class="padlock" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 11V7.5a4.5 4.5 0 0 1 ' + (free ? "8.6-1.8" : "9 0V11") + '"/><rect x="4.5" y="11" width="15" height="10" rx="2.5" fill="currentColor" fill-opacity=".18"/><path d="M12 15v2.5"/></svg>'; },
    openBank: function () { /* bank.js puts the real one here */ }
  };

  // Every pull button is a small tank of sea water: it sloshes, rises under the pointer and splashes when pressed.
  var FLOAT = '<path d="M32 4v10M32 50v10" stroke-width="4"/><path d="M14 32a18 18 0 0 1 36 0Z" fill="#ff5f8f"/><path d="M50 32a18 18 0 0 1-36 0Z" fill="#fff"/><path d="M22 27c1-5 4-8 8-9" stroke="#fff" stroke-width="3.5"/>';
  var NET = '<path d="M36 36 58 60" stroke-width="6"/><path d="M8 20C6 40 20 50 38 38C48 30 46 12 34 8Z" fill="#fff"/><path d="M12 28 38 14M14 38 43 22M22 43 44 30M18 14 28 44M27 10 38 38" stroke-width="1.8"/><ellipse cx="21" cy="14" rx="15" ry="6.5" transform="rotate(-24 21 14)" fill="#aee9ff"/><path d="M12 8C16 0 26 -2 31 4L38 0 36 12 30 9C25 14 17 14 12 8Z" fill="#ff5f8f"/>';
  function tank(n, label) {
    return '<span class="tank-face" aria-hidden="true"><i class="water"></i></span><svg class="tank-icon" viewBox="-2 -6 66 70" aria-hidden="true" fill="none" stroke="#16325c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + (n > 1 ? NET : FLOAT) + '</svg><strong>' + label + '</strong><span class="cost"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#gem"/></svg><span class="sr">costs </span>' + num(PRICE * n) + '<span class="sr"> diamonds</span></span>';
  }
  document.querySelectorAll("[data-pull]").forEach(function (b) { b.innerHTML = tank(+b.dataset.pull, "Pull x" + b.dataset.pull); });

  // A drop of water wherever something is touched: two rings, three triangles, and spray on the tanks.
  function drop(e) {
    if (calm.matches || !e.target.closest || e.target.closest(".bait-field, .share-save-view, #load")) return; var on = e.target.closest(".tank"), host = e.target.closest("dialog") || document.body, box = document.createElement("div"), i, s = "<i></i><i></i>";
    if (host === show && busy && !on) { F.rings.push({ t: 0.55, c: "#fff", y: e.clientY / vh, x: e.clientX / vw }); return; }
    for (i = 0; i < 3; i++) s += '<b style="--a:' + (i * 120 + Math.random() * 90) + 'deg;--s:' + (0.7 + Math.random() * 0.7) + '"></b>';
    if (on) for (i = 0; i < 9; i++) s += '<u style="--x:' + ((i - 4) * 13 + Math.random() * 14).toFixed(0) + "px;--y:" + (-42 - Math.random() * 56).toFixed(0) + "px;--s:" + (0.6 + Math.random()).toFixed(2) + '"></u>';
    box.className = "drop"; box.setAttribute("aria-hidden", "true"); box.style.left = e.clientX + "px"; box.style.top = e.clientY + "px"; box.innerHTML = s; host.appendChild(box); setTimeout(function () { box.remove(); }, 750);
  }
  addEventListener("pointerdown", drop, { passive: true });

  // The pick up on the main screen can be poked. She has opinions.
  var said = -1, hush = 0;
  $("poke").addEventListener("click", function () {
    var LINES = PICKS[S.pick].say, i; do { i = Math.floor(Math.random() * LINES.length); } while (i === said); said = i; var b = $("bubble"), f = $("heroArt").querySelector(".hero-fish"), rx = i % 3, m = ["hop", "flip", "wag"][rx];
    b.textContent = LINES[i]; b.className = "bubble"; void b.offsetWidth; b.className = "bubble on"; clearTimeout(hush); hush = setTimeout(function () { b.className = "bubble"; }, 3600); play("poke-" + (rx + 1), 0.72);
    f.classList.remove("hop", "flip", "wag"); void f.offsetWidth; f.classList.add(m);
  });

  // Short-on-diamonds dialog leads straight to the bank in one tap.
  $("shortNo").addEventListener("click", function () { $("short").close(); play("close", 0.55); });
  // Exchanges just enough Poseidonia for the pull that was short, then pulls.
  $("shortPos").addEventListener("click", function () {
    var ok = AnExchange.swap("diamonds", AnExchange.cost(PRICE * shortOf - S.g));
    $("short").close();
    if (ok) pull(shortOf);
  });
  $("shortGo").addEventListener("click", function () {
    var msg = $("shortText").textContent;
    $("short").close();
    AnGacha.openBank(msg);
  });

  // Album and buttons.
  $("openRates").addEventListener("click", function () { $("ratesPick").textContent = BY[S.pick].t; $("ratesOther").textContent = POOL.filter(function (c) { return c.r === 6; }).length - 1; play("open", 0.65); $("rates").showModal(); });
  $("openMarket").addEventListener("click", function () { if (window.AnMarket) AnMarket.open(); });
  $("openExchange").addEventListener("click", function () { if (window.AnMarket) AnMarket.open({ tab: "exchange" }); });
  ["rates", "short", "pickup"].forEach(function (id) {
    var d = $(id);
    d.addEventListener("click", function (e) { if (e.target === d) { play("close", 0.55); d.close(); } });
    d.addEventListener("cancel", function () { play("close", 0.55); });
  });
  $("rates").querySelector("form").addEventListener("submit", function () { play("close", 0.55); });
  document.querySelectorAll("[data-pull]").forEach(function (b) { b.addEventListener("click", function () { pull(+b.dataset.pull); }); });
  $("again").addEventListener("click", function (e) { e.stopPropagation(); pull(+this.dataset.n); });
  $("done").addEventListener("click", function (e) { e.stopPropagation(); play("close", 0.6); home(); });
  $("haulSave").addEventListener("click", function (e) {
    e.stopPropagation();
    if (!lastHaul || !window.AnShare) return;
    if (lastHaul.count === 1 && lastHaul.got[0]) {
      var solo = lastHaul.got[0];
      AnShare.open({ mode: "card", card: solo.c, copies: solo.n, urPull: solo.urPull });
    } else {
      AnShare.open({ mode: "haul", got: lastHaul.got, verdict: lastHaul.verdict });
    }
  });
  $("revealSave").addEventListener("click", function (e) {
    e.stopPropagation();
    if (!activeReveal || !window.AnShare) return;
    AnShare.open({ mode: "card", card: activeReveal.c, copies: activeReveal.n, urPull: activeReveal.urPull });
  });
  function doSkip() {
    if (locked && !stage.classList.contains("lit")) { if (!later) play("skip", 0.7); later = true; return; }
    if (!skip) play("skip", 0.7); skip = true; if (window.AnBait && AnBait.isOpen && AnBait.isOpen()) AnBait.stop(); if (wake) wake();
  }
  $("skip").addEventListener("click", function (e) { e.stopPropagation(); doSkip(); });
  show.addEventListener("cancel", function (e) { e.preventDefault(); if (busy) doSkip(); else { play("close", 0.6); home(); } });
  // Mouse hover and generic press sounds on main buttons.
  document.addEventListener("pointerenter", function (e) {
    if (e.pointerType !== "mouse" || !e.target.closest) return;
    var btn = e.target.closest(".tank, .key, .bk-take, .bk-submit, .bk-close, .alb-close");
    if (btn && !btn.disabled) play("hover", 0.25);
  }, true);
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".back");
    if (b) play("press", 0.5);
  });

  // Sound menu panel activates only when AnSound exposes fx and music switches.
  var levelInputs = { fx: $("levelFx"), music: $("levelMusic") };
  var soundBtn = $("sound"), soundMenu = $("soundMenu"), soundFx = $("soundFx"), soundMusic = $("soundMusic");
  function syncSoundMenu() {
    if (!window.AnSound || typeof AnSound.fx !== "function" || typeof AnSound.music !== "function") return;
    var fxOn = !!AnSound.fx(), muOn = !!AnSound.music();
    soundFx.setAttribute("aria-checked", fxOn ? "true" : "false");
    soundMusic.setAttribute("aria-checked", muOn ? "true" : "false");
    soundBtn.textContent = fxOn && muOn ? "Sound on" : fxOn ? "Effects only" : muOn ? "Music only" : "Sound off";
    soundBtn.setAttribute("aria-pressed", fxOn || muOn ? "true" : "false");
    if (typeof AnSound.level === "function") ["fx", "music"].forEach(function (kind) {
      var input = levelInputs[kind], value = AnSound.level(kind);
      input.value = value; input.style.setProperty("--v", value / 100); input.setAttribute("aria-valuetext", value + " percent");
      input.parentNode.classList.toggle("muted", kind === "fx" ? !fxOn : !muOn);
      $(input.id + "Value").textContent = value;
    });
  }
  function closeSoundMenu() {
    if (soundMenu.hidden) return;
    soundMenu.hidden = true;
    soundBtn.setAttribute("aria-expanded", "false");
  }
  function wireSoundMenu() {
    if (!window.AnSound || typeof AnSound.fx !== "function" || typeof AnSound.music !== "function" || soundBtn.hasAttribute("data-menu")) return;
    soundBtn.setAttribute("data-menu", "");
    soundBtn.setAttribute("aria-haspopup", "dialog");
    soundBtn.setAttribute("aria-expanded", "false");
    soundBtn.setAttribute("aria-controls", "soundMenu");
    syncSoundMenu();
    soundBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = soundMenu.hidden;
      soundMenu.hidden = !open;
      soundBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) { syncSoundMenu(); soundFx.focus({ preventScroll: true }); }
    });
    soundFx.addEventListener("click", function (e) {
      e.stopPropagation();
      AnSound.fx(!AnSound.fx());
      syncSoundMenu();
      play("press", 0.5);
    });
    soundMusic.addEventListener("click", function (e) {
      e.stopPropagation();
      AnSound.music(!AnSound.music());
      syncSoundMenu();
    });
    if (typeof AnSound.level === "function") ["fx", "music"].forEach(function (kind) {
      // Moving a slider up also turns its switch back on. Letting go of the effects slider plays a sample.
      levelInputs[kind].addEventListener("input", function () {
        AnSound.level(kind, Number(this.value));
        if (Number(this.value) > 0 && !AnSound[kind]()) AnSound[kind](true);
        syncSoundMenu();
      });
    });
    levelInputs.fx.addEventListener("change", function () { play("bite", 0.7); });
    document.addEventListener("click", function (e) {
      if (!soundMenu.hidden && !e.target.closest(".sound-wrap")) closeSoundMenu();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !soundMenu.hidden) { closeSoundMenu(); soundBtn.focus({ preventScroll: true }); }
    });
  }
  document.addEventListener("ansound", function () { wireSoundMenu(); syncSoundMenu(); });
  wireSoundMenu();

  // Keep state synced when another tab updates localStorage.
  function takeNewer() {
    if (!behind) return;
    behind = false;
    try {
      var next = JSON.parse(localStorage.getItem(KEY) || "null");
      if (next && typeof next === "object") { S=safeState(next); paint(); }
    } catch (err) { /* ignore malformed cross-tab write */ }
  }
  addEventListener("storage", function (e) {
    if (e.key !== KEY) return;
    behind = true;
    if (!busy) takeNewer();
  });

  // Back goes to the page the visitor came from, and names it.
  var back = document.querySelector(".back"), NAMES = { "/": "Home", "/about/": "About Me", "/experience/": "Experience", "/projects/": "Projects", "/contact/": "Contact", "/blog/": "Blog" };
  try { var ref = new URL(document.referrer); if (ref.origin === location.origin && ref.pathname !== location.pathname) { $("backName").textContent = "Back to " + (NAMES[ref.pathname] || "the last page"); back.href = ref.pathname; back.addEventListener("click", function (e) { if (history.length > 1 && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); history.back(); } }); } } catch (e) { /* opened directly: the link leads to Home */ }

  // Nothing on this page can be selected or dragged, except the text inside a search field.
  // The right button does what the left one does, and no browser menu opens. Only the search field keeps its menu, for pasting.
  function typing(e) { return e.target.closest && e.target.closest("input"); }
  document.addEventListener("contextmenu", function (e) { if (!typing(e)) e.preventDefault(); });
  document.addEventListener("auxclick", function (e) {
    if (e.button !== 2 || typing(e)) return;
    var list = e.target.closest("select"); if (list && list.showPicker) { list.showPicker(); return; }
    e.target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window, detail: e.detail, clientX: e.clientX, clientY: e.clientY }));
  });
  document.addEventListener("selectstart", function (e) { if (!(e.target.closest && e.target.closest("input"))) e.preventDefault(); }); document.addEventListener("dragstart", function (e) { e.preventDefault(); });
  // The heroine and her eye track the pointer by different amounts.
  addEventListener("pointermove", function (e) {
    if (calm.matches || e.pointerType === "touch") return;
    var mx = e.clientX / vw - 0.5, my = e.clientY / vh - 0.5;
    document.body.style.setProperty("--mx", mx.toFixed(3));
    document.body.style.setProperty("--my", my.toFixed(3));
    document.body.style.setProperty("--ex", (mx * 10).toFixed(1));
    document.body.style.setProperty("--ey", (my * 8).toFixed(1));
  }, { passive: true });

  // The loading screen of js/load.js waits for the lettering, the picture on the first screen and the main song.
  function load() {
    if (!window.AnLoad) return;
    var fonts = document.fonts, hero = $("heroArt").querySelector("img");
    var tasks = fonts ? [fonts.load('italic 800 40px "Barlow Condensed"'), fonts.load('800 16px "M PLUS 1p"'), fonts.load('900 40px "M PLUS 1p"', "魚、昇天。")] : [];
    if (hero) tasks.push(hero.decode ? hero.decode() : null);
    if (window.AnSound) tasks = tasks.concat(AnSound.ready());
    AnLoad.start({ tasks: tasks, calm: calm, onDone: function (byKey) { var b = document.querySelector('[data-pull="1"]'); if (b && byKey) b.focus({ preventScroll: true }); } });
  }

  stage.tabIndex = -1; paint(); document.body.classList.add("ready"); load();
})();
