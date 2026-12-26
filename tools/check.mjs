import { existsSync, readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = name => readFileSync(resolve(root, "js", name), "utf8");
const box = { matchMedia: () => ({ matches: false }), localStorage: { getItem: () => null } };
box.window = box;
const context = createContext(box);
for (const file of ["powers.js", "fish.js", "junk.js", "tips.js"]) runInContext(read(file), context, { filename: file });
const source = read("gacha.js");
const end = source.indexOf("  function stars(");
if (end < 0) throw new Error("Could not locate the boundary before browser UI code.");
// The original pool, roll and drawings run verbatim before the browser UI is reached.
runInContext(source.slice(0, end) + "\nwindow.check = { POOL, PICKS, availablePicks, pickOf, sanitizeMarket, roll, art, artUrl };\n})();", context, { filename: "gacha.js" });
const { POOL, PICKS, availablePicks, pickOf, sanitizeMarket, roll, art, artUrl } = box.check;
const checks = [];
const check = (name, ok, detail) => checks.push({ check: name, result: ok ? "PASS" : "FAIL", detail });
const by = new Map(POOL.map(c => [c.id, c]));

check("Card count", POOL.length === 1000, String(POOL.length));
check("Unique nonempty IDs", by.size === POOL.length && POOL.every(c => typeof c.id === "string" && c.id.trim()), String(by.size));
const missing = POOL.filter(c => ![c.t, c.q].every(v => typeof v === "string" && v.trim()));
check("Name and line", missing.length === 0, missing.map(c => c.id).join(", ") || "All cards");
const tiers = POOL.filter(c => !Number.isInteger(c.r) || c.r < 1 || c.r > 6);
check("Tier 1 to 6", !tiers.length, tiers.map(c => c.id).join(", ") || "All cards");
const forbidden = /[\u2013\u2014]/u;
const dashes = POOL.filter(c => Object.values(c).some(v => typeof v === "string" && forbidden.test(v)));
check("No em or en dash", !dashes.length, dashes.map(c => c.id).join(", ") || "All cards");

const tips = POOL.map((c, i) => box.AnTips.of(c, i));
const badTips = POOL.filter((c, i) => typeof tips[i] !== "string" || tips[i].length < 20 || tips[i].length > 140 || forbidden.test(tips[i]));
check("A tip for every card", !badTips.length && new Set(box.AnTips.list).size === box.AnTips.list.length, badTips.map(c => c.id).join(", ") || new Set(tips).size + " different");

const xmlName = "[A-Za-z_:][A-Za-z0-9_.:-]*";
const tagName = new RegExp("^" + xmlName);
const attr = new RegExp("\\s+(" + xmlName + ")\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')", "y");
function validText(s) {
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(s)) return false;
  return !s.replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);/g, "").includes("&");
}
// The generated SVG subset uses quoted attributes, ordinary elements and escaped text.
function validXML(s) {
  const stack = [];
  let pos = 0, roots = 0;
  while (pos < s.length) {
    if (s[pos] !== "<") {
      const next = s.indexOf("<", pos);
      const text = s.slice(pos, next < 0 ? s.length : next);
      if (!validText(text) || text.includes("]]>") || (!stack.length && text.trim())) return false;
      pos += text.length;
      continue;
    }
    let stop = pos + 1, quote = "";
    for (; stop < s.length; stop++) {
      const ch = s[stop];
      if (quote) { if (ch === quote) quote = ""; }
      else if (ch === "'" || ch === '"') quote = ch;
      else if (ch === ">") break;
      else if (ch === "<") return false;
    }
    if (stop === s.length || quote) return false;
    let inside = s.slice(pos + 1, stop);
    pos = stop + 1;
    const closing = inside.startsWith("/");
    if (closing) inside = inside.slice(1);
    const name = inside.match(tagName)?.[0];
    if (!name) return false;
    let remain = inside.slice(name.length);
    if (closing) {
      if (remain.trim() || stack.pop() !== name) return false;
      continue;
    }
    const self = remain.endsWith("/");
    if (self) remain = remain.slice(0, -1);
    if (!stack.length) { roots++; if (roots > 1 || name !== "svg") return false; }
    const seen = new Set();
    let offset = 0;
    while (remain.slice(offset).trim()) {
      attr.lastIndex = offset;
      const m = attr.exec(remain);
      if (!m || seen.has(m[1]) || !validText(m[2] ?? m[3]) || (m[2] ?? m[3]).includes("<")) return false;
      seen.add(m[1]); offset = attr.lastIndex;
    }
    if (!self) stack.push(name);
  }
  return !stack.length && roots === 1;
}
const badXML = [], invalidNumbers = [], drawingDashes = [], exceptional = [];
const noPicture = [];
for (const card of POOL) {
  // A card with pictures must have every file it can ask for. The others are drawn.
  if (card.art) {
    const parts = ["", "-bust"].concat(card.eyes ? ["-eyes"] : [], card.scene ? ["-wide", "-tall", "-back"] : []);
    for (const part of parts) if (!existsSync(resolve(root, "art", card.id + part + ".webp"))) noPicture.push(card.id + part);
    continue;
  }
  try {
    const svg = art(card);
    if (!validXML(svg)) badXML.push(card.id);
    const text = svg.replace(/<[^>]*>/g, "");
    if (forbidden.test(text)) drawingDashes.push(card.id);
    if (/NaN|undefined/.test(svg)) {
      // The exception applies to the literal joke text, not a broken attribute.
      const withoutText = svg.replace(/>([^<]*)</g, "><");
      const joke = /\b(?:NaN|undefined)\b/i.test(card.t);
      if (joke && !/NaN|undefined/.test(withoutText)) exceptional.push(card.id);
      else invalidNumbers.push(card.id);
    }
  } catch (e) {
    badXML.push(card.id + ": " + e.message);
  }
}
check("SVG well formed", !badXML.length, badXML.join(", ") || "All drawings");
check("Pictures on disk", !noPicture.length, noPicture.join(", ") || POOL.filter(c => c.art).length + " characters");
check("No NaN or undefined", !invalidNumbers.length, invalidNumbers.join(", ") || "Joke exceptions: " + (exceptional.join(", ") || "none"));
check("No dashes in SVG text", !drawingDashes.length, drawingDashes.join(", ") || "All drawings");

let seed = 0xD3A12026;
function rnd() {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const counts = Array(7).fill(0), state = { p4: 0, p5: 0 };
let picked = 0, missed = false, broken = 0;
let sr = 0, ur = 0, maxSR = 0, maxUR = 0, unknown = 0;
for (let i = 0; i < 1_000_000; i++) {
  const card = by.get(roll(state, rnd));
  if (!card) { unknown++; continue; }
  counts[card.r]++;
  if (card.r === 6) {
    const pick = card.id === "fish-ascended";
    if (missed && !pick) broken++;
    if (pick) picked++;
    missed = !pick;
  }
  sr = card.r < 4 ? sr + 1 : 0;
  ur = card.r < 6 ? ur + 1 : 0;
  maxSR = Math.max(maxSR, sr);
  maxUR = Math.max(maxUR, ur);
}
check("Known results", !unknown, unknown + " unknown");
check("Rarity order", counts.slice(1).every((count, i) => i === 0 || count < counts[i]), counts.slice(1).join(" > "));
check("A missed pick up comes next", !broken, broken + " broken");
// Half win at once and the other half win on the next UR, so two of three UR are the pick up.
check("Pick up share", Math.abs(picked / counts[6] - 2 / 3) < 0.02, (picked / counts[6] * 100).toFixed(1) + "% of UR");
for (const id of ["ground-truth", "cold-start", "gradient-descent"]) {
  const own = { p4: 0, p5: 89, pick: id, sure: true };
  check("Guarantee follows a change: " + id, roll(own, rnd) === id && own.sure === false, own.pick);
}
check("Every pick up exists and is UR", Object.keys(PICKS).every(id => by.get(id)?.r === 6), Object.keys(PICKS).join(", "));
check("Every pick up is painted and offered", Object.keys(PICKS).every(id => availablePicks().includes(id) && pickOf(id) === id), availablePicks().length + " offered");
{
  const toggled = ["hallucination", "early-stopping"];
  toggled.forEach(id => { by.get(id).art = 1; });
  let bad = 0;
  for (const id of Object.keys(PICKS)) {
    let pk = 0, ur = 0, miss = false, brk = 0;
    const st = { p4: 0, p5: 0, pick: id, sure: false };
    for (let i = 0; i < 60000; i++) {
      const card = by.get(roll(st, rnd));
      if (card.r === 6) {
        ur++;
        const hit = card.id === id;
        if (miss && !hit) brk++;
        if (hit) pk++;
        miss = !hit;
      }
    }
    if (brk || ur === 0 || Math.abs(pk / ur - 2 / 3) > 0.08) bad++;
  }
  toggled.forEach(id => { delete by.get(id).art; });
  check("Odds hold for all six pick ups", bad === 0, bad + " broken");
}
{
  const savedBox = {
    matchMedia: () => ({ matches: false }),
    localStorage: {
      getItem: () => JSON.stringify({
        g: 3200, taken: 1600, p5: 5, p4: 2, bust: 0,
        own: { "n-60": 3, "n-54": 2, "fish-ascended": 1 },
        noise: { "n-60": 0.4, "n-54": -0.3, "fish-ascended": 0.1 },
        log: [],
        market: { cur: "pos", sold: 1, earned: 10, rounds: 0, regret: 0, best: 0, calls: [0,0,0,0], got: 0, got2: 0,
          round: { day: 1, basePrice: 16, crate: [{ id: "n-60", qty: 2, unit: 8 }], offers: Array(10).fill(14), shares: Array(10).fill(0.86), buyers: [0,1,2,3,4,5,6,7,8,9], idx: 0, askUsed: false, askWin: false, decisions: [] } }
      })
    }
  };
  savedBox.window = savedBox;
  const sc = createContext(savedBox);
  for (const file of ["powers.js", "fish.js", "junk.js", "tips.js"]) runInContext(read(file), sc, { filename: file });
  runInContext(source.slice(0, end) + "\nwindow.savedCheck = { S, POOL, artUrl };\n})();", sc, { filename: "gacha.js" });
  const { S: ld, artUrl: au } = savedBox.savedCheck;
  const ok = !("n-60" in ld.own) && !("n-54" in ld.own) && ld.own["fish-ascended"] === 1 && !("n-60" in ld.noise) && au("fish-ascended", "-wide").includes("?v=");
  check("Removed joke save loads cleanly", ok, Object.keys(ld.own).join(", "));
}
check("Surprises stay out of the pick up", ["job-application", "sea-monster"].every(id => roll({ p4: 0, p5: 89, pick: id, sure: true }, rnd) === "fish-ascended"), "job-application, sea-monster");
check("Below SR streak", maxSR <= 9, String(maxSR) + " / 9");
check("Without UR streak", maxUR <= 89, String(maxUR) + " / 89");

// Fishnance math checks: bounds, determinism, 80% forecast band calibration, and Ten Buyers simulation.
const stubEl = () => ({
  style: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
  setAttribute() {}, getAttribute() { return ""; }, appendChild() {}, remove() {},
  addEventListener() {}, removeEventListener() {}, querySelector() { return stubEl(); },
  querySelectorAll() { return []; }, focus() {}, showModal() {}, close() {},
  set innerHTML(v) {}, get innerHTML() { return ""; }, textContent: "", hidden: false, open: false
});
box.AnGacha = { state: { g: 1600, own: {}, log: [], market: null }, pool: POOL, by: Object.fromEntries(by), tier: {1:"N",2:"HN",3:"R",4:"SR",5:"SSR",6:"UR"}, num: String, save() {}, paint() {}, calm: { matches: false } };
box.document = { addEventListener() {}, body: stubEl(), createElement: stubEl, getElementById: () => null, activeElement: null };
box.CustomEvent = class { constructor(n, o) { this.type = n; this.detail = o && o.detail; } };
box.dispatchEvent = () => {};
runInContext(read("market.js"), context, { filename: "market.js" });
const M = box.AnMarket.math;
const d0 = M.localDay();
let outOfBounds = 0, notDet = 0, bandHits = 0, bandTotal = 0;
for (let i = 0; i < 3650; i++) {
  const d = d0 + i;
  for (const tk of M.TICKERS) {
    const f1 = M.priceFactor(tk, d);
    const f2 = M.priceFactor(tk, d);
    if (f1 < 0.5 || f1 > 2.0 || !Number.isFinite(f1)) outOfBounds++;
    if (f1 !== f2) notDet++;
    const fc = M.forecast(M.xValue(tk, d - 1), 1);
    bandTotal++;
    if (f1 >= fc.lo && f1 <= fc.hi) bandHits++;
  }
}
const bandRate = bandHits / bandTotal;
let rateOut = 0, rateHits = 0, bestReturn = 0, allReturns = 0, goodDays = 0;
for (let i = 0; i < 3650; i++) {
  const r = M.poseidoniaRate(d0 + i), f = M.poseidoniaForecast(d0 + i - 1);
  if (!(r >= 2 && r <= 3) || r !== M.poseidoniaRate(d0 + i) || r === M.poseidoniaRate(d0 + i - 1)) rateOut++;
  if (r >= f.lo && r <= f.hi) rateHits++;
  const back = M.expectedPullReturn(M.daySnapshot(d0 + i)).ev / 160;
  bestReturn = Math.max(bestReturn, back);
  allReturns += back;
  if (back >= 1) goodDays++;
}
let oddsGap = 0;
{
  const bins = Array.from({ length: 5 }, () => ({ n: 0, said: 0, came: 0 }));
  for (let i = 0; i < 7300; i++) {
    const said = M.chanceTodayWins(d0 + i), b = bins[Math.min(4, Math.floor(said * 5))];
    b.n++; b.said += said; b.came += M.xValue("POSEIDONIA", d0 + i) > M.xValue("POSEIDONIA", d0 + i + 1) ? 1 : 0;
  }
  for (const b of bins) if (b.n > 300) oddsGap = Math.max(oddsGap, Math.abs(b.said - b.came) / b.n);
}
check("Today beats tomorrow is calibrated", oddsGap < 0.05, "largest gap " + (oddsGap * 100).toFixed(1) + " points");
check("Gini coefficient", Math.abs(M.gini([4, 4, 4])) < 1e-9 && Math.abs(M.gini([0, 0, 0, 1]) - 0.75) < 1e-9, "0 and 0.75");
check("Poseidonia rate new every day", rateOut === 0, rateOut + " repeated or out of [2.00, 3.00]");
check("Poseidonia 80% band (78-86%)", rateHits / 3650 >= 0.78 && rateHits / 3650 <= 0.86, (rateHits / 36.5).toFixed(2) + "%");
// The noise of a price is even on both sides, so it does not change what a day returns on average.
check("Selling beats pulling only on some days", allReturns / 3650 < 0.9 && goodDays / 3650 > 0.1 && goodDays / 3650 < 0.25, (goodDays / 36.5).toFixed(1) + "% of days, best day " + (bestReturn * 100).toFixed(1) + "%, average day " + (allReturns / 36.5).toFixed(1) + "%");
{
  const c = by.get ? by.get("p-value") : Object.fromEntries(by)["p-value"], snap = M.daySnapshot(d0), at = v => { box.AnGacha.state.noise = { [c.id]: v }; return M.unitPrice(c, d0, snap.factors, snap.wanted.idx); };
  const lo = at(-1), mid = at(0), hi = at(1);
  check("Noise moves a price both ways", Math.abs(lo / mid - 0.86) < 0.02 && Math.abs(hi / mid - 1.14) < 0.02, lo + ", " + mid + ", " + hi);
  box.AnGacha.state.noise = {};
}
check("Market bounds [0.5, 2.0]", outOfBounds === 0, outOfBounds + " out of range");
check("Market deterministic prices", notDet === 0, notDet + " mismatches");
check("Market 80% band (78-82%)", bandRate >= 0.78 && bandRate <= 0.82, (bandRate * 100).toFixed(2) + "%");

let firstSum = 0, rule3Sum = 0;
const SIM_N = 200000;
let mSeed = 0xCAFE2026;
function mrnd() {
  mSeed = (mSeed + 0x6D2B79F5) | 0;
  let t = Math.imul(mSeed ^ (mSeed >>> 15), 1 | mSeed);
  t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function mNorm() {
  const u1 = Math.max(1e-12, mrnd()), u2 = mrnd();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}
for (let r = 0; r < SIM_N; r++) {
  let max3 = 0, picked = 0;
  for (let b = 0; b < 10; b++) {
    const sh = 0.86 * Math.exp(0.25 * mNorm() - 0.03125);
    if (b === 0) firstSum += sh;
    if (b < 3) { if (sh > max3) max3 = sh; }
    else if (!picked && (sh > max3 || b === 9)) picked = sh;
  }
  rule3Sum += picked;
}
const avgFirst = firstSum / SIM_N, avgRule3 = rule3Sum / SIM_N;
check("Buyers first offer ~0.86", Math.abs(avgFirst - 0.86) <= 0.01, avgFirst.toFixed(4));
check("Buyers rule of 3 ~1.05", Math.abs(avgRule3 - 1.05) <= 0.01, avgRule3.toFixed(4));

import { createHash, webcrypto } from "node:crypto";
const P = box.AnPowers;
const U = POOL.filter(c => c.r === 6);
check("48 unique UR powers", U.length === 48 && P.rows.length === 48 && U.every(c => P.table[c.id]) && new Set(P.rows.map(r=>r[2])).size === 48, String(U.length));
check("Stable first 1000 IDs", createHash("sha256").update(POOL.slice(0,1000).map(c=>c.id).join("\n")).digest("hex")==="3b7520ca7b54af6acbb0c971bc40aa1c9b850f8f47015767e45e7a6d69216496","SHA-256 of ordered IDs");
const fifty=M.waitValues(.5), sixty=M.waitValues(.6);
check("Optimal wait tables reproduced", ["ready","used"].every((k,i)=>fifty[k].every((v,j)=>v.toFixed(2)===(i?M.WAIT_ASK_USED:M.WAIT_ASK_READY)[j].toFixed(2))), sixty.ready.map(v=>v.toFixed(2)).join(", "));
const makeState=own=>({g:1600,taken:74000,paid:0,pos:0,p5:0,p4:0,pick:"fish-ascended",sure:false,bust:0,bankLoans:1,bankSmallIdx:0,bankLargeIdx:0,bankClerkIdx:0,own,noise:{},log:[],market:{cur:"pos",sold:0,earned:0,rounds:0,regret:0,best:0,calls:[0,0,0,0],got:0,got2:0,round:null}});
function quote(own,items,snap,mode,mult){const s=box.AnGacha.state=makeState(own);s.earn=P.clean({seed:123},own,box.AnGacha.by);return P.price(items,snap,M.noiseOf,c=>M.unitPrice(c,snap.day,snap.factors,snap.wanted.idx),s,mode,mult);}
const snap=M.daySnapshot(d0), ownAll=Object.fromEntries(U.map(c=>[c.id,1]));
let cap=true, breakdown=true;
const samples=[0,4,12,48].map(n=>({n,sum:0}));
for(let i=0;i<200;i++){
  const items=Array.from({length:2+Math.floor(rnd()*15)},()=>{const c=POOL[Math.floor(rnd()*POOL.length)];return {id:c.id,c,qty:1+Math.floor(rnd()*9)};});
  const d=M.daySnapshot(d0+i), all=quote(ownAll,items,d);
  cap&&=all.value<=2*all.baseline+Math.floor(all.count/32)*60+1;
  breakdown&&=all.lines.reduce((a,b)=>a+b.amount,all.baseline)===all.value;
  if(i<100)for(const row of samples){const shuffled=U.slice().sort((a,b)=>rnd()-.5),own=Object.fromEntries(shuffled.slice(0,row.n).map(c=>[c.id,1])),q=quote(own,items,d);row.sum+=q.value/q.baseline-1;}
}
check("200 crates capped and powers itemized",cap&&breakdown,"Fixed sardine amounts outside cap");
check("Average gain by team size",true,samples.map(v=>v.n+": "+v.sum.toFixed(1)+"%").join(", "));
const single=POOL.find(c=>c.r===1&&P.group(c)==="FISH")||POOL.find(c=>c.r===1);
const simple={...snap,factors:{JOKE:1,JUNK:1,FISH:1,CHAR:1},prevFactors:{JOKE:1,JUNK:1,FISH:1,CHAR:1},moves:{JOKE:0,JUNK:0,FISH:0,CHAR:0},wanted:{idx:-1}};
const items=[{id:single.id,c:single,qty:100}];
const cod=quote({"ur-cod":1},items,simple);
check("Cod N premium plus team",Math.abs(cod.value-Math.round(cod.baseline*1.2*1.02))<=1,String(cod.value));
const quick=quote({"ur-swordfish":1},items,simple,"quick");
check("Swordfish 95% quick sale",Math.abs(quick.value-Math.round(quick.baseline/.9*.95*1.02))<=1,String(quick.value));
runInContext(read("tank.js"),context,{filename:"tank.js"});
box.AnGacha.state=makeState({});
runInContext(read("jobs.js"),context,{filename:"jobs.js"});
const T=box.AnTank,J=box.AnJobs;
let ts=makeState(Object.fromEntries(U.slice(0,6).map(c=>[c.id,1])));
const now=Date.now();ts.earn=P.clean({tankAt:now,tank:U.slice(0,6).map(c=>c.id)},ts.own,box.AnGacha.by);
let hvals=[1,12,13,200,-1].map(h=>T.accrual(ts,now+h*3600000).amount);
check("Tank 1/12/13/200/rollback",hvals.join(",")==="360,4320,4320,4320,0",hvals.join(", "));
T.change([],ts,now+3600000);check("Changing tank banks earnings",ts.earn.tankBank===360&&ts.earn.tank.length===0,String(ts.earn.tankBank));
const full=makeState(Object.fromEntries(POOL.map(c=>[c.id,10])));
let jobOK=true;
for(let i=0;i<365;i++){let d=d0+i,ds=M.daySnapshot(d);for(let k=0;k<3;k++){let o=J.make(d,k,0),p=J.pick(o,full,ds);jobOK&&=JSON.stringify(o)===JSON.stringify(J.make(d,k,0))&&!!p&&Object.entries(p.cards).every(([id,n])=>full.own[id]-n>=1);}}
check("365 days of deterministic feasible orders",jobOK,"1095 orders with all spares");
let honest=0,half=0,confident=0;for(let i=0;i<10000;i++){const p=5+Math.floor(rnd()*91),o=Number(rnd()<p/100);honest+=J.score(p,o);half+=J.score(50,o);confident+=J.score(95,o);}
check("Proper Brier scoring",honest>half&&honest>confident&&J.score(50,1)===675,[honest,half,confident].map(n=>(n/10000).toFixed(1)).join(" / "));
let sim=makeState({});for(let i=0;i<625;i++){let id=roll(sim,rnd);sim.own[id]=(sim.own[id]||0)+1;}
function freedom(visits){
  let s=JSON.parse(JSON.stringify(sim));s.earn=P.clean({seed:123,tankAt:now},s.own,box.AnGacha.by);s.earn.tank=T.best(s);
  let left=74000, d=0;
  for(let i=0;i<Math.floor(Object.keys(s.own).length/100);i++)s.pos+=1000+500*i;
  for(;d<100&&left>0;d++){
    let date=d0+d,snap=M.daySnapshot(date);box.AnGacha.state=s;
    s.earn.jobs=0;
    for(let i=0;i<3;i++){let o=J.make(date,i,0),p=J.pick(o,s,snap);if(!p)continue;let q=J.pay(o,p,s,date);s.pos+=q.amount;for(let [id,n] of Object.entries(p.cards))s.own[id]-=n;s.earn.orders++;s.earn.jobs|=1<<i;}
    if(d===0){let items=Object.entries(s.own).filter(([id,n])=>n>1).map(([id,n])=>({id,c:by.get(id),qty:n-1}));let q=P.price(items,snap,M.noiseOf,c=>M.unitPrice(c,date,snap.factors,snap.wanted.idx),s,"quick");s.pos+=q.value;items.forEach(it=>s.own[it.id]=1);}
    for(let v=0;v<visits;v++){let h=Math.min(24/visits,P.n("sea-monster",0,s)||12),t=now+h*3600000;s.earn.tankAt=now;s.pos+=T.accrual(s,t).amount;}
    s.pos+=d?675:0;if(P.has("job-application",s))s.pos+=150;
    left-=Math.floor(s.pos*P.rate(date,M.poseidoniaRate,s)*(1+P.n("ur-shark",0,s)));s.pos=0;
  }
  return d;
}
check("Debt simulation (one and two visits)",true,Object.keys(sim.own).length+" cards, "+freedom(1)+" / "+freedom(2)+" days");
box.crypto=webcrypto;box.TextEncoder=TextEncoder;box.TextDecoder=TextDecoder;box.btoa=btoa;box.atob=atob;box.location={hash:""};box.document.getElementById=()=>stubEl();box.localStorage={getItem:()=>null};
runInContext(read("save.js"),context,{filename:"save.js"});
const Save=box.AnSave;
function comparable(s){return JSON.stringify([s.g,s.taken,s.paid,s.pos,s.p5,s.p4,s.pick,s.sure,s.bust,s.bankLoans,s.bankSmallIdx,s.bankLargeIdx,s.bankClerkIdx,Object.entries(s.own).sort(),s.market.sold,s.market.earned,s.market.rounds,s.market.regret,s.market.best,s.market.calls,s.market.got,s.market.got2,s.earn]);}
let roundOK=true, tamperOK=true, lengths=[];
for(let i=0;i<300;i++){
  let own={};for(let c of POOL)if(rnd()<i/299)own[c.id]=1+Math.floor(rnd()*5000);
  let s=makeState(own);s.market.got=rnd()*500;s.market.got2=rnd()*500;s.pos=Math.floor(rnd()*100000);
  s.earn=P.clean({seed:123,start:d0-2,sales:12,last:45,tankAt:now,tank:Object.keys(own).slice(0,6),income:{[d0]:134},jobs:3,steps:1,pending:{d:d0,p:40,g:"FISH",o:0}},own,box.AnGacha.by);
  let code=await Save.encode(s,"Test"),got=await Save.decode(code);
  roundOK&&=comparable(s)===comparable(got.state)&&got.name==="Test";
  let j=Math.floor(code.length/2),changed=code.slice(0,j)+(code[j]==="A"?"B":"A")+code.slice(j+1);
  try{await Save.decode(changed);tamperOK=false;}catch{}
}
for(let [n,pulls] of [[270,625],[900,10000]]){
  let s=makeState({}); for(let i=0;i<pulls;i++){let id=roll(s,rnd);s.own[id]=(s.own[id]||0)+1;}
  // Match requested distinct count while retaining the total pulls.
  let ids=Object.keys(s.own);
  while(ids.length>n){let id=ids.pop();s.own[ids[0]]+=s.own[id];delete s.own[id];}
  while(ids.length<n){let c=POOL.find(c=>!s.own[c.id]),donor=ids.find(id=>s.own[id]>1);s.own[donor]--;s.own[c.id]=1;ids.push(c.id);}
  s.earn=P.clean({seed:123,tankAt:now},s.own,box.AnGacha.by);let max=0;for(let i=0;i<10;i++)max=Math.max(max,(await Save.encode(s,"Test")).length);lengths.push(max);
}
check("300 encrypted saves round trip",roundOK,"Empty to all 1000, up to 5000 copies each");
check("300 corrupted codes rejected",tamperOK,"One changed letter");
check("Save length goals",lengths[0]<=420&&lengths[1]<=850,lengths.join(" / "));
let invalid=true;for(let text of ["","foreign","TC1-A","TC1-"+"A".repeat(200001)])try{await Save.decode(text);invalid=false;}catch{}
check("Invalid and huge save text",invalid,"Rejected");
check("Markup in licence is cleaned",(await Save.decode(await Save.encode(makeState({}),"<script>"))).name==="script","No tag symbols");

const fish=POOL.find(c=>P.group(c)==="FISH"&&c.r===4),junk=POOL.find(c=>P.group(c)==="JUNK"&&c.r<=3),joke=POOL.find(c=>P.group(c)==="JOKE"),ch=POOL.find(c=>P.group(c)==="CHAR"),srCard=POOL.find(c=>c.r===4),hnCard=POOL.find(c=>c.r===2);
const basicSnap={day:d0,factors:{JOKE:1,JUNK:1,FISH:1,CHAR:1},prevFactors:{JOKE:1,JUNK:1,FISH:1,CHAR:1},moves:{JOKE:0,JUNK:0,FISH:0,CHAR:0},wanted:{idx:-1}};
const baseAt=(c,sn,z)=>Math.max(1,Math.round(M.BASE_PRICE[c.r]*((P.group(c)==="FISH"&&c.s===sn.wanted.idx)?Math.min(2,sn.factors.FISH*1.25):sn.factors[P.group(c)])*z));
function specific(id,opts={}){
 const cs=opts.cards||[fish],q=opts.qty||1,z=opts.noise||1,sn=JSON.parse(JSON.stringify(basicSnap));
 Object.assign(sn.factors,opts.factors);Object.assign(sn.prevFactors,opts.prev);Object.assign(sn.moves,opts.moves);if(opts.wanted!==undefined)sn.wanted.idx=opts.wanted;
 const s=makeState({[id]:1,...opts.own});s.market.sold=opts.sold||0;s.earn=P.clean({seed:opts.seed||123, last:opts.last||0,groups:opts.groups||[0,0,0,0]},s.own,box.AnGacha.by);
 const its=cs.map(c=>({id:c.id,c,qty:q})),raw=cs.reduce((a,c)=>a+q*baseAt(c,sn,z),0),factor=opts.factor===undefined?1:opts.factor,adjusted=opts.unit===undefined?raw:cs.reduce((a,c)=>a+q*Math.max(1,Math.round(M.BASE_PRICE[c.r]*opts.unit)),0);
 const baseline=raw*(opts.mode==="quick"?.9:1),expected=Math.round(Math.min(2*baseline,adjusted*(1+(opts.card||0))*(1.02+(opts.crate||0))*factor)+(opts.fixed||0));
 const result=P.price(its,sn,()=>z,c=>baseAt(c,sn,z),s,opts.mode);
 check("Power: "+id,result.value===expected,result.value+" / "+expected);
}
let hallSeed=1;while(P.random(hallSeed,"hall0")>=.05)hallSeed++;
let bassSeed=1;while(P.random(bassSeed,"bass0")>=.5)bassSeed++;
specific("fish-ascended",{card:.25,qty:10});
specific("ground-truth",{unit:1.1,noise:.9,qty:10});
specific("cold-start",{crate:.5,qty:10});
specific("gradient-descent",{factors:{FISH:.6},unit:.8,qty:10});
specific("hallucination",{seed:hallSeed,crate:1,qty:10});
specific("ur-carp",{moves:{FISH:-.1},card:.05,qty:10});
specific("ur-salmon",{last:10000,fixed:200,qty:10});
specific("ur-tuna",{groups:[0,0,100,0],card:.08,qty:10});
specific("ur-anchovy",{wanted:fish.s,unit:2,qty:10});
specific("ur-cod",{cards:[single],card:.2,qty:10});
specific("ur-pufferfish",{factors:{FISH:1.5},card:.08,qty:10});
specific("ur-hammerhead",{qty:3,crate:.06});
specific("ur-swordfish",{qty:10,mode:"quick",factor:.95});
specific("ur-stingray",{qty:50,crate:.05});
specific("ur-clownfish",{cards:[junk],factors:{JUNK:.7,FISH:1.3},unit:1.3,qty:10});
specific("ur-sardine",{qty:64,fixed:120});
specific("ur-trout",{cards:[hnCard],card:.15,qty:10});
specific("ur-bass",{seed:bassSeed,crate:.08,qty:10});
specific("ur-halibut",{card:.08,qty:10});
specific("ur-flounder",{factors:{FISH:.6},unit:.8,qty:10});
specific("ur-seahorse",{card:.1,qty:3});
specific("ur-koi",{own:Object.fromEntries(POOL.filter(c=>P.group(c)==="FISH"&&c.s===fish.s&&c.r!==6).slice(0,8).map(c=>[c.id,1])),card:.2,qty:10});
specific("ur-piranha",{mode:"first",crate:.1,qty:10});
specific("ur-perch",{crate:.01*(1+Math.floor(P.random(123,"perch"+d0)*9)),qty:10});
specific("ur-pike",{cards:[junk],factors:{JUNK:.7},prev:{JUNK:1.3},unit:1.3,qty:10});
specific("ur-sturgeon",{cards:[fish,junk,joke,ch],crate:.06,qty:10});
specific("ur-herring",{cards:[joke],card:.15,qty:10});
specific("ur-sunfish",{sold:1000,crate:.1,qty:10});
specific("ur-blobfish",{crate:.08,qty:10});
specific("ur-coelacanth",{cards:[srCard],card:.25,qty:10});
const specialRate=d=>d===d0?2:2.5;
check("Power: ur-eel",P.rate(d0,specialRate,makeState({"ur-eel":1}))===2.5,"Yesterday 2.50");
check("Power: ur-flying-fish",P.rate(d0,specialRate,makeState({"ur-flying-fish":1}))===2.1,"2.00 becomes 2.10");
let daily=makeState({"job-application":1,"ur-catfish":1,[srCard.id]:1});
P.daily(daily);P.daily(daily);
check("Powers: rejection and invented spare, once daily",daily.pos===150&&daily.own[srCard.id]===2,"150 and one SR spare");
function tankFor(ids){let s=makeState(Object.fromEntries([...ids,...U.slice(0,6).map(c=>c.id),srCard.id].map(id=>[id,1])));s.earn=P.clean({tankAt:now,tank:U.slice(0,6).map(c=>c.id)},s.own,box.AnGacha.by);return s;}
let monster=tankFor(["sea-monster"]);check("Power: sea-monster",T.accrual(monster,now+20*3600000).amount===6480,"18 hours");
let manta=tankFor(["ur-manta-ray"]);check("Power: ur-manta-ray",T.best(manta).length===7,"7 places");
let moon=tankFor(["ur-moonfish"]); // The default six include no moonfish.
check("Power: ur-moonfish",T.accrual(moon,now+12*3600000).amount===5040,"14 effective hours");
let tetra=makeState(Object.fromEntries(POOL.slice(0,20).map(c=>[c.id,1])));tetra.own["ur-tetra"]=1;
check("Power: ur-tetra",Math.abs(T.rate([U[0].id],tetra)-60.6)<1e-8,"1% at 20 cards");
let guppy=tankFor(["ur-guppy"]);check("Power: ur-guppy",T.rate([U[0].id,U[1].id,srCard.id],guppy)===180,"Weakest earns 60");
let orderState=makeState({"ur-mackerel":1,"ur-snapper":1});orderState.earn=P.clean({orders:4,jobs:3},orderState.own,box.AnGacha.by);
check("Powers: fifth order and third daily order",J.pay({i:2},{base:100},orderState,d0).amount===900,"200 + 400 + 300");
let lion=makeState({"ur-lionfish":1});let luckySeed=1;while(P.random(luckySeed,"order"+d0+":0")>=.1)luckySeed++;lion.earn=P.clean({seed:luckySeed},lion.own,box.AnGacha.by);
check("Power: ur-lionfish",J.pay({i:0},{base:100},lion,d0).amount===600,"Triple order");
check("Power: ur-goldfish",JSON.stringify(J.make(d0,0,0))!==JSON.stringify(J.make(d0,0,1)),"Deterministic alternate customer");

function loadState(raw){
  const b={matchMedia:()=>({matches:false}),localStorage:{getItem:()=>raw}};b.window=b;
  const ctx=createContext(b);for(const file of ["powers.js","fish.js","junk.js","tips.js"])runInContext(read(file),ctx);
  runInContext(source.slice(0,end)+"\nwindow.state=S;})();",ctx);
  return b.state;
}
const corrupt=loadState("{oops"),oldState=loadState(JSON.stringify({g:888,pos:123,taken:74000,paid:222,own:{[U[0].id]:2}})),huge=loadState(JSON.stringify({g:1e50,paid:-14,pos:-100,own:{[U[0].id]:1e50,[U[1].id]:-1},earn:{tank:["missing"],steps:-5,seed:-10}}));
check("Old save keeps cards, Poseidonia, diamonds and debt",oldState.g===888&&oldState.pos===123&&oldState.taken-oldState.paid===73778&&oldState.own[U[0].id]===2,"Old save migrated");
check("Broken and extreme save loads",corrupt.g===1600&&huge.g===Number.MAX_SAFE_INTEGER&&huge.pos===0&&huge.paid===0&&huge.own[U[0].id]===Number.MAX_SAFE_INTEGER&&!huge.own[U[1].id]&&!huge.earn.tank.length&&huge.earn.steps===0,"Numeric and ID bounds");
console.table(checks);
console.table(counts.slice(1).map((count, i) => ({ tier: i + 1, count, percent: (count / 10000).toFixed(3) + "%" })));
if (checks.some(c => c.result === "FAIL")) process.exitCode = 1;
