import { existsSync, readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = name => readFileSync(resolve(root, "js", name), "utf8");
const box = { matchMedia: () => ({ matches: false }), localStorage: { getItem: () => null } };
box.window = box;
const context = createContext(box);
for (const file of ["powers.js", "fish.js", "junk.js", "tips.js", "tune.js"]) runInContext(read(file), context, { filename: file });
const source = read("gacha.js");
const end = source.indexOf("  function stars(");
if (end < 0) throw new Error("Could not locate the boundary before browser UI code.");
// The original pool, roll and drawings run verbatim before the browser UI is reached.
runInContext(source.slice(0, end) + "\nwindow.check = { POOL, STANDS, PICKS, availablePicks, pickOf, sanitizeMarket, roll, art, artUrl };\n})();", context, { filename: "gacha.js" });
const { POOL, STANDS, PICKS, availablePicks, pickOf, sanitizeMarket, roll, art, artUrl } = box.check;
const checks = [];
const check = (name, ok, detail) => checks.push({ check: name, result: ok ? "PASS" : "FAIL", detail });
const by = new Map(POOL.concat(STANDS).map(c => [c.id, c]));

check("Card count", POOL.length === 1000, String(POOL.length));
check("Unique nonempty IDs", by.size === POOL.length + 3 && POOL.every(c => typeof c.id === "string" && c.id.trim()), String(by.size));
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
for (const card of POOL.concat(STANDS)) {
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
  for (const file of ["powers.js", "fish.js", "junk.js", "tips.js", "tune.js"]) runInContext(read(file), sc, { filename: file });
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
let sim=makeState({});for(let i=0;i<625;i++){let id=roll(sim,rnd);if(!by.get(id).key)sim.own[id]=(sim.own[id]||0)+1;}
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
  let s=makeState({}); for(let i=0;i<pulls;i++){let id=roll(s,rnd);if(!by.get(id).key)s.own[id]=(s.own[id]||0)+1;}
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
  const ctx=createContext(b);for(const file of ["powers.js","fish.js","junk.js","tips.js","tune.js"])runInContext(read(file),ctx);
  runInContext(source.slice(0,end)+"\nwindow.state=S;})();",ctx);
  return b.state;
}
const corrupt=loadState("{oops"),oldState=loadState(JSON.stringify({g:888,pos:123,taken:74000,paid:222,own:{[U[0].id]:2}})),huge=loadState(JSON.stringify({g:1e50,paid:-14,pos:-100,own:{[U[0].id]:1e50,[U[1].id]:-1},earn:{tank:["missing"],steps:-5,seed:-10}}));
check("Old save keeps cards, Poseidonia, diamonds and debt",oldState.g===888&&oldState.pos===123&&oldState.taken-oldState.paid===73778&&oldState.own[U[0].id]===2,"Old save migrated");
const quoteRound={basePrice:1,crate:[{id:U[0].id,qty:1}],offers:Array(10).fill(1),shares:Array(10).fill(1),buyers:Array(10).fill(1)};
const hostileQuotes=Array(10).fill({value:1e300,baseline:1e300,lines:[{id:"tune-desk",amount:1e300}]});
const quoteBounds=sanitizeMarket({cur:"pos",round:{...quoteRound,quotes:hostileQuotes}}).round.quotes;
const negativeQuote=sanitizeMarket({cur:"pos",round:{...quoteRound,quotes:Array(10).fill({value:1,baseline:-3,lines:[]})}}).round.quotes;
const malformedPick=loadState(JSON.stringify({g:888,own:{[U[0].id]:2},pick:{toString:null}}));
check("Broken and extreme save loads",quoteBounds[0].value===Number.MAX_SAFE_INTEGER&&quoteBounds[0].baseline===Number.MAX_SAFE_INTEGER&&quoteBounds[0].lines[0].amount===Number.MAX_SAFE_INTEGER&&negativeQuote===null&&malformedPick.g===888&&malformedPick.pick==="fish-ascended"&&malformedPick.own[U[0].id]===2&&corrupt.g===1600&&huge.g===Number.MAX_SAFE_INTEGER&&huge.pos===0&&huge.paid===0&&huge.own[U[0].id]===Number.MAX_SAFE_INTEGER&&!huge.own[U[1].id]&&!huge.earn.tank.length&&huge.earn.steps===0,"Numeric and ID bounds");

// The welcome gift: 1,600 diamonds and one of each stand in, once for every save, old or new.
{
  const fresh = loadState("null"), given = loadState(JSON.stringify({ g: 888, syn: 2, own: { [U[0].id]: 2 }, log: [["Loan", 1600]] })), again = loadState(JSON.stringify(given));
  const used = loadState(JSON.stringify(Object.assign({}, given, { syn: 0, dum: 0 })));
  check("Welcome gift is given once", fresh.g === 1600 && fresh.syn === 1 && fresh.dum === 1 && given.g === 888 && given.syn === 3 && given.dum === 1 && given.log.length === 2 &&
    again.syn === 3 && again.dum === 1 && again.log.length === 2 && used.syn === 0 && used.dum === 0, [fresh.syn, given.syn, again.syn, used.syn].join(", "));
}

// Fine-tuning checks: modes, prices, learning rate odds, caps, 29 grow vs 19 flat powers, saves, legacy code, bankruptcy, 200k odds.
const TN = box.AnTune;
const autoCards = POOL.filter(c => TN.mode(c) === "auto");
const handCards = POOL.filter(c => TN.mode(c) === "hand");
const srChars = POOL.filter(c => c.r === 4 && !c.k);
const srFish = POOL.filter(c => c.r === 4 && c.k);
const ssrCards = POOL.filter(c => c.r === 5);
const chars23 = POOL.filter(c => !c.k);
check("Tune modes split 817 auto / 183 hand", autoCards.length === 817 && handCards.length === 183 && srChars.length === 6 && chars23.length === 23, `${autoCards.length} / ${handCards.length} (${chars23.length} chars)`);

const priceOK =
  JSON.stringify(TN.AUTO_COST[1]) === "[10,20,40]" &&
  JSON.stringify(TN.AUTO_COST[2]) === "[20,40,80]" &&
  JSON.stringify(TN.AUTO_COST[3]) === "[40,80,160]" &&
  JSON.stringify(TN.AUTO_COST[4]) === "[100,200,400]" &&
  JSON.stringify(TN.AUTO_SPARES) === "[1,1,2]" &&
  JSON.stringify(TN.HAND_COST[4].d) === "[100,200,400,800,1600]" &&
  JSON.stringify(TN.HAND_COST[5].d) === "[250,500,1000,2000,4000]" &&
  JSON.stringify(TN.HAND_COST[6].d) === "[500,1000,2000,4000,8000]" &&
  JSON.stringify([4, 5, 6].map(r => TN.HAND_COST[r].copies)) === "[[1,0,0,0,1],[1,0,1,0,1],[1,1,1,1,1]]";
check("Tune prices and copies", priceOK, "All tiers & epochs verified");

// 20,000 tries per learning rate.
const lrResults = {};
let lrOK = true;
for (const lr of TN.LEARNING_RATES) {
  let wins = 0, spent = 0;
  for (let i = 0; i < 20000; i++) {
    const st = makeState({ [U[0].id]: 2, [single.id]: 100 });
    st.g = 10000;
    const out = TN.executeHandTune(U[0].id, "", lr.key, rnd, st);
    if (!out.ok) { lrOK = false; break; }
    spent += out.cost;
    if (out.win) { wins++; if (st.own[U[0].id] !== 1) lrOK = false; }
    else if (st.own[U[0].id] !== 2 || TN.epoch(U[0].id, st) !== 0) lrOK = false;
  }
  const winRate = wins / 20000;
  lrOK &&= Math.abs(winRate - lr.chance) < 0.015;
  lrResults[lr.key] = `${(winRate * 100).toFixed(2)}% (avg ${Math.round(spent / Math.max(1, wins))})`;
}
check("Learning rates (20,000 tries each)", lrOK, Object.entries(lrResults).map(([k, v]) => `${k}: ${v}`).join(", "));

// Words check: 8+ success, 8+ fail, 23 unique char lines, no em/en dashes or emoji.
const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const allLines = [...TN.SUCCESS_LINES, ...TN.FAIL_LINES, ...TN.AUTO_DENTAL_LINES, ...Object.values(TN.CHAR_LINES)];
check("Tune voice lines clean and complete",
  TN.SUCCESS_LINES.length >= 8 && TN.FAIL_LINES.length >= 8 &&
  chars23.every(c => typeof TN.CHAR_LINES[c.id] === "string" && TN.CHAR_LINES[c.id].trim().length > 10) &&
  new Set(chars23.map(c => TN.CHAR_LINES[c.id])).size === 23 &&
  allLines.every(l => !forbidden.test(l) && !emojiRe.test(l)),
  `${TN.SUCCESS_LINES.length} win, ${TN.FAIL_LINES.length} fail, ${Object.keys(TN.CHAR_LINES).length} chars`
);

// Auto-tune limits: off by default, never above ep 3, never below 1 copy + leave, never below keep, excludes running crate spares.
{
  const autoDef = TN.clean(null, {}, box.AnGacha.by);
  const st = makeState({ [single.id]: 6, [hnCard.id]: 4 });
  st.g = 1650;
  st.tune = {};
  st.auto = { on: true, top: 4, leave: 2, keep: 1600 };
  st.market.round = { crate: [{ id: single.id, qty: 2 }] }; // Leaves 6-1-2-2 = 1 usable spare of single
  box.AnGacha.state = st;
  const plan = TN.planAuto(st);
  const before = { g: st.g };
  const applied = TN.applyAutoPlan(st, plan);
  const crateOK = applied.epochs === 2 && st.g >= 1600 && st.own[single.id] >= 5 && st.own[hnCard.id] >= 3;
  // Verify never above ep 3 and never uses last copy with leave=0.
  const st2 = makeState({ [single.id]: 10 });
  st2.g = 10000;
  st2.auto = { on: true, top: 4, leave: 0, keep: 0 };
  box.AnGacha.state = st2;
  TN.applyAutoPlan(st2, TN.planAuto(st2));
  const st3 = makeState({ [single.id]: 1 });
  st3.g = 10000;
  st3.auto = { on: true, top: 4, leave: 0, keep: 0 };
  box.AnGacha.state = st3;
  TN.applyAutoPlan(st3, TN.planAuto(st3));
  check("Auto-tune defaults and limits",
    autoDef.auto.on === false && autoDef.auto.leave === 2 && autoDef.auto.keep === 1600 &&
    crateOK && TN.epoch(single.id, st2) === 3 && st2.own[single.id] === 6 && TN.epoch(single.id, st3) === 0 && st3.own[single.id] === 1,
    `crate ep=${applied.epochs}, g=${st.g}, ep3 left=${st2.own[single.id]}`
  );
  // A copy inside a running market crate cannot be spent on training.
  const stLock = makeState({ [U[0].id]: 2, [single.id]: 41 });
  stLock.g = 5000;
  stLock.market.round = { crate: [{ id: U[0].id, qty: 1 }] };
  box.AnGacha.state = stLock;
  const blocked = TN.executeHandTune(U[0].id, "own", "small", rnd, stLock);
  check("Market crate copies locked from hand-tune", blocked.ok === false && stLock.g === 5000, blocked.reason);
}

// Only a copy of the card itself or a stand in trains her. Own copies go first, the wish is kept, and hours already worked are paid at the old rate.
{
  const target = U[0].id, other = U[1].id, now = Date.now(), st = makeState({ [target]: 1, [other]: 9, [single.id]: 99 });
  st.g = 50000;
  box.AnGacha.state = st;
  const none = TN.executeHandTune(target, "", "small", rnd, st), kept = st.g === 50000 && st.own[other] === 9;
  T.change([target], st, now);
  st.earn.tankAt = now - 5 * 3600000;
  const earned = T.accrual(st, now).amount;
  st.syn = 5;
  st.dum = 2;
  const syn = TN.executeHandTune(target, "", "small", rnd, st), paid = st.earn.tankBank, one = st.dum === 1 && st.own[target] === 1;
  st.own[target] = 3;
  check("Objects take Synthetic Data, UR and SR characters take Lady Dummelia, only SSR take Bootstrap Sample", ["job-application", "sea-monster"].every((id) => TN.standFor(id).key === "syn") && [...U.filter((c) => c.art && !c.thing).map((c) => c.id), "rubber-duck"].every((id) => TN.standFor(id).key === "dum") && ssrCards.every((c) => TN.standFor(c.id).key === "boo") && POOL.filter((c) => c.r < 5).every((c) => TN.standFor(c.id).key !== "boo"), "syn, dum, boo");
  const low = makeState({ [ssrCards[0].id]: 1 }); low.g = 9000; low.syn = low.dum = 3; low.boo = 1;
  const boot = TN.executeHandTune(ssrCards[0].id, "", "small", rnd, low), dry = makeState({ [ssrCards[0].id]: 1 }); dry.g = 9000; dry.syn = dry.dum = 3; dry.boo = 0;
  check("Training an SSR spends a Bootstrap Sample and no UR stand in", boot.use === "stand" && low.boo === 0 && low.syn === 3 && low.dum === 3 && !TN.executeHandTune(ssrCards[0].id, "", "small", rnd, dry).ok, low.boo);
  const own = TN.executeHandTune(target, "", "small", rnd, st), two = st.dum === 1 && st.own[target] === 2;
  const wish = TN.executeHandTune(target, "stand", "small", rnd, st), three = st.dum === 0 && st.syn === 5 && st.own[target] === 2;
  check("Only her own copy or a stand in trains her", !none.ok && kept && syn.use === "stand" && one && own.use === "own" && two && wish.use === "stand" && three, none.reason);
  check("Training pays past tank hours at the old rate", earned > 0 && Math.abs(paid - earned) <= 1 && T.accrual(st, now).amount === 0, `${earned} earned, ${paid} paid`);
  const ssr = makeState({ [ssrCards[0].id]: 1 }); ssr.g = 9000; ssr.tune = { [ssrCards[0].id]: [1, 0] };
  check("An epoch without a copy price takes diamonds only", TN.executeHandTune(ssrCards[0].id, "", "small", rnd, ssr).win === true && ssr.g === 8500, ssr.g);
}

// The stand ins: two are half of the lost 50/50s, the third is a quarter of all SSR. All are outside the pool and kept by a save code.
{
  const n = { pick: 0, syn: 0, dum: 0, other: 0 }, st = { p5: 0, p4: 0, pick: "fish-ascended", sure: false };
  for (let i = 0; i < 1000000; i++) { const id = roll(st, rnd), c = by.get(id); if (c.r === 6) n[c.key || (id === st.pick ? "pick" : "other")]++; }
  const all = n.syn + n.dum + n.other;
  check("A quarter of the misses is each stand in", Math.abs(n.syn / all - .25) < .03 && Math.abs(n.dum / all - .25) < .03, JSON.stringify(n));
  let ssrAll = 0, ssrBoot = 0;
  for (let i = 0; i < 400000; i++) { const c = by.get(roll(st, rnd)); if (c.r === 5) { ssrAll++; if (c.key === "boo") ssrBoot++; } }
  check("A quarter of SSR is Bootstrap Sample", Math.abs(ssrBoot / ssrAll - .25) < .03, (ssrBoot / ssrAll).toFixed(3));
  const s = makeState({ [U[0].id]: 1 }); s.syn = 7; s.dum = 300; s.boo = 41;
  const back = await Save.decode(await Save.encode(s, "An"));
  check("Stand ins stay outside the 1,000 and inside a save code", STANDS.every(c => !POOL.includes(c) && box.AnTips.of(c, -1).length < 140) && back.state.syn === 7 && back.state.dum === 300 && back.state.boo === 41, back.state.syn + ", " + back.state.dum + ", " + back.state.boo);
  s.boo = 0; const plain = await Save.decode(await Save.encode(s, "An"));
  check("A save without Bootstrap Sample still opens", plain.state.dum === 300 && !plain.state.boo, plain.state.boo || 0);
  const fish = U.find(c => c.k);
  check("A fish takes Synthetic Data, a character Dummy Variable", TN.standFor(fish).key === "syn" && TN.standFor(U[0]).key === "dum" && STANDS.every(c => TN.standFor(c.key === "syn" ? fish : c.key === "boo" ? ssrCards[0] : U[0]).id === c.id), fish.id);
}

// Benefits & caps: Paid leave (3h), SR/SSR own desk (10%), Base model (10%), Salary once daily with tank, Overfit/Generalise, 2x plain price cap.
{
  const srOwn = Object.fromEntries(POOL.filter(c => c.r === 5).slice(0, 14).map(c => [c.id, 1]));
  const autoOwn = Object.fromEntries(autoCards.slice(0, 400).map(c => [c.id, 1]));
  const st = makeState({ ...srOwn, ...autoOwn, "fish-ascended": 1, "sea-monster": 1 });
  st.tune = {};
  Object.keys(srOwn).forEach(id => { st.tune[id] = [3, 0]; }); // 14 SSR at ep3 -> cap 10%
  Object.keys(autoOwn).forEach(id => { st.tune[id] = [3, 0]; }); // 1200 auto epochs -> cap 10%
  st.tune["fish-ascended"] = [5, 1]; // Overfit
  st.tune["sea-monster"] = [2, 0]; // Paid leave
  st.tune[Object.keys(srOwn)[0]] = [4, 0]; // Salary 30 + Paid leave + Own desk
  st.tune[Object.keys(srOwn)[1]] = [5, 2]; // Generalise + Paid leave + Own desk + Salary 30
  st.tune[Object.keys(srOwn)[2]] = [2, 0]; // 4th Paid leave card -> capped at 3h!
  st.earn = P.clean({ tankAt: now, tank: ["fish-ascended", "sea-monster", Object.keys(srOwn)[0], Object.keys(srOwn)[1], Object.keys(srOwn)[2]] }, st.own, box.AnGacha.by);
  box.AnGacha.state = st;
  const hrs = T.hours(st);
  const deskB = TN.deskBonus(st);
  const baseB = TN.baseBonus(st);
  const qPlain = P.price([{ id: single.id, c: single, qty: 20 }], basicSnap, () => 1, c => baseAt(c, basicSnap, 1), makeState({}), "");
  const qMax = P.price([{ id: single.id, c: single, qty: 20 }], basicSnap, () => 1, c => baseAt(c, basicSnap, 1), st, "");
  // Salary check: fish-ascended (80) + 2 SSR ep4+ (30 + 30) = 140 once daily with tank.
  const sal1 = T.collect(st, now + 3600000);
  const sal2 = T.collect(st, now + 3600000);
  // Check Overfit vs Generalise isolated.
  const sOv = makeState({ "fish-ascended": 1, "ground-truth": 1 });
  sOv.tune = { "fish-ascended": [5, 1] };
  sOv.earn = P.clean({ tankAt: now, tank: ["fish-ascended", "ground-truth"] }, sOv.own, box.AnGacha.by);
  const sGe = makeState({ "fish-ascended": 1, "ground-truth": 1 });
  sGe.tune = { "fish-ascended": [5, 2] };
  sGe.earn = P.clean({ tankAt: now, tank: ["fish-ascended", "ground-truth"] }, sGe.own, box.AnGacha.by);
  const rOv = T.rate(sOv.earn.tank, sOv), rGe = T.rate(sGe.earn.tank, sGe);
  // Check base breakdown invariant with tune bonuses.
  const brkOK = qMax.lines.reduce((a, b) => a + b.amount, qMax.baseline) === qMax.value;
  check("Benefits, caps (3h/10%/10%/2x) and salary",
    hrs === 21 && Math.abs(deskB - 0.10) < 1e-9 && Math.abs(baseB - 0.10) < 1e-9 &&
    qMax.value <= qPlain.value * 2 && brkOK &&
    Math.abs(rOv - (60 * 1.8 + 60)) < 1e-9 && Math.abs(rGe - ((60 * 1.5 + 60) * 1.04)) < 1e-9 &&
    sal1 === Math.floor(rOv ? T.rate(st.earn.tank, st) : 0) + 140 && sal2 === 0 &&
    st.earn.income[d0] === sal1,
    `hrs=${hrs}, desk=${deskB}, base=${baseB}, q=${qMax.value}/${qPlain.value * 2}, ov=${rOv}, ge=${rGe.toFixed(1)}, sal1=${sal1}, sal2=${sal2}`
  );
  // Respec cost 2000, first choice free.
  const sCh = makeState({ [U[0].id]: 1 });
  sCh.g = 2500;
  sCh.tune = { [U[0].id]: [5, 0] };
  const c1 = TN.setChoice(U[0].id, 1, sCh);
  const g1 = sCh.g;
  const c2 = TN.setChoice(U[0].id, 2, sCh);
  const g2 = sCh.g;
  const c3 = TN.setChoice(U[0].id, 1, sCh);
  check("Epoch 5 choice free first, 2,000 to change", c1.cost === 0 && g1 === 2500 && c2.cost === 2000 && g2 === 500 && !c3.ok, `after1=${g1}, after2=${g2}`);
}

// 29 grow powers (x1.25, rounded payments) vs 19 flat (+2% sale).
{
  const growIds = ["fish-ascended","cold-start","gradient-descent","hallucination","job-application","ur-carp","ur-salmon","ur-tuna","ur-cod","ur-pufferfish","ur-shark","ur-hammerhead","ur-stingray","ur-betta","ur-sardine","ur-mackerel","ur-trout","ur-bass","ur-halibut","ur-seahorse","ur-koi","ur-piranha","ur-perch","ur-sturgeon","ur-herring","ur-snapper","ur-blobfish","ur-flying-fish","ur-coelacanth"];
  const flatIds = U.map(c => c.id).filter(id => !growIds.includes(id));
  let growOK = growIds.length === 29 && flatIds.length === 19;
  for (const id of growIds) {
    const idx = id === "ur-bass" ? 1 : 0;
    const baseS = makeState({ [id]: 1 });
    const tuneS = makeState({ [id]: 1 });
    tuneS.tune = { [id]: [3, 0] };
    const b = P.n(id, idx, baseS);
    const t = P.n(id, idx, tuneS);
    const exp = P.TUNE_ROUND[id] ? Math.round(b * 1.25) : b * 1.25;
    growOK &&= P.isGrow(id) && Math.abs(t - exp) < 1e-9 && P.line(id, baseS) !== P.line(id, tuneS);
    if (idx === 1) growOK &&= P.n(id, 0, tuneS) === P.n(id, 0, baseS);
  }
  let flatOK = true;
  for (const id of flatIds) {
    const baseS = makeState({ [id]: 1 });
    const tuneS = makeState({ [id]: 1 });
    tuneS.tune = { [id]: [3, 0] };
    const qB = P.price([{ id: single.id, c: single, qty: 10 }], basicSnap, () => 1, c => baseAt(c, basicSnap, 1), baseS, "");
    const qT = P.price([{ id: single.id, c: single, qty: 10 }], basicSnap, () => 1, c => baseAt(c, basicSnap, 1), tuneS, "");
    // Compare power numbers unchanged, and sale value increased by 2% (except cap / fixed).
    const sameN = P.table[id].n.every((_, i) => P.n(id, i, baseS) === P.n(id, i, tuneS));
    flatOK &&= !P.isGrow(id) && sameN && qT.value > qB.value && P.line(id, tuneS).includes("2%");
  }
  check("29 UR grow powers and 19 flat +2% powers", growOK && flatOK, `${growIds.length} grow / ${flatIds.length} flat`);
}

// Save round-trip with tuning data, genuine pre-tuning legacy code, broken tune save, and bankruptcy wipe.
{
  const sT = makeState({ "fish-ascended": 3, "overfit": 2, [single.id]: 5 });
  sT.tune = { "fish-ascended": [5, 2], "overfit": [3, 0], [single.id]: [2, 0] };
  sT.auto = { on: true, top: 4, leave: 1, keep: 2400 };
  sT.tuneDay = d0;
  sT.earn = P.clean({ seed: 77, tankAt: now, tank: ["fish-ascended"] }, sT.own, box.AnGacha.by);
  const codeT = await Save.encode(sT, "Tuner");
  const gotT = await Save.decode(codeT);
  const rtOK = JSON.stringify(gotT.state.tune) === JSON.stringify(sT.tune) &&
    JSON.stringify(gotT.state.auto) === JSON.stringify(sT.auto) &&
    gotT.state.tuneDay === d0;

  // Legacy code created with no tuning block (version 1, zero extra bytes, no 0xD7 marker).
  const sLeg = makeState({ "fish-ascended": 2 });
  sLeg.earn = P.clean({ seed: 55, tankAt: now }, sLeg.own, box.AnGacha.by);
  const rawLeg = Save.pack(sLeg, "Legacy");
  const codeLeg = await Save.encode(sLeg, "Legacy");
  const gotLeg = await Save.decode(codeLeg);
  const legOK = rawLeg[rawLeg.length - 1] !== 0xD7 && Object.keys(gotLeg.state.tune || {}).length === 0 && gotLeg.state.auto.on === false && gotLeg.state.auto.leave === 2 && gotLeg.state.auto.keep === 1600;

  // Broken tune save sanitized by safeState.
  const brokenTune = loadState(JSON.stringify({
    g: 5000,
    own: { "fish-ascended": 1, [single.id]: 1 },
    tune: {
      "fish-ascended": [99, 9],
      [single.id]: [5, 1],
      "missing-card": [3, 0],
      "ground-truth": [3, 0]
    },
    auto: { on: "yes", top: 9, leave: -3, keep: -10 },
    tuneDay: d0 + 999
  }));
  const bkOK =
    JSON.stringify(brokenTune.tune["fish-ascended"]) === "[5,0]" &&
    JSON.stringify(brokenTune.tune[single.id]) === "[3,0]" &&
    !("missing-card" in brokenTune.tune) &&
    !("ground-truth" in brokenTune.tune) &&
    brokenTune.auto.on === false && brokenTune.auto.top === 3 && brokenTune.auto.leave === 2 && brokenTune.auto.keep === 1600 &&
    brokenTune.tuneDay === 0;
  // Also reject non-integer epoch.
  const fracTune = loadState(JSON.stringify({ g: 5000, own: { "fish-ascended": 1 }, tune: { "fish-ascended": [2.5, 1] } }));
  const fracOK = !("fish-ascended" in fracTune.tune);

  // Bankruptcy reset object in js/bank.js clears tune, auto, and tuneDay.
  const bankSrc = read("bank.js");
  const bustOK = /tune:\s*\{\}/.test(bankSrc) && /tuneDay:\s*0/.test(bankSrc) && /cleanAuto\(null\)/.test(bankSrc);
  check("Tune save round-trip, legacy v1 code, broken save, bankruptcy", rtOK && legOK && bkOK && fracOK && bustOK, `rt=${rtOK} leg=${legOK} bk=${bkOK} frac=${fracOK} bust=${bustOK}`);
}

// 200,000-pull odds check with tuning present (matches 1M-pull baseline with 10-pull/90-pull pity).
{
  const sOdds = makeState({ "fish-ascended": 5, "ground-truth": 5 });
  sOdds.tune = { "fish-ascended": [5, 1], "ground-truth": [5, 2] };
  const c200 = Array(7).fill(0);
  for (let i = 0; i < 200000; i++) c200[by.get(roll(sOdds, rnd)).r]++;
  const urPct = c200[6] / 200000;
  const ssrPct = c200[5] / 200000;
  const srPct = c200[4] / 200000;
  check("200,000 pulls odds unchanged with tuning",
    Math.abs(urPct - counts[6] / 1e6) < 0.003 && Math.abs(ssrPct - counts[5] / 1e6) < 0.003 && Math.abs(srPct - counts[4] / 1e6) < 0.005,
    `UR=${(urPct * 100).toFixed(2)}% SSR=${(ssrPct * 100).toFixed(2)}% SR=${(srPct * 100).toFixed(2)}%`
  );
}
// Every painted UR and SSR has an entrance, and every entrance has a sound that is on disk and known to the player.
{
  const ctx = createContext({ window: {} });
  runInContext(read("entrance.js") + "\nwindow.E = window.AnEntrance;", ctx);
  const own = ["gradient-descent", "cold-start", "fish-ascended", "ground-truth", "hallucination", "early-stopping"], other = ["black-box", "recursion"], player = read("sound.js");
  const cards = POOL.concat(STANDS).filter(c => c.r > 4 && c.scene);
  const silent = cards.filter(c => !own.includes(c.id) && !other.includes(c.id) && !ctx.window.E.has(c.id));
  const files = cards.filter(c => !other.includes(c.id)).map(c => own.includes(c.id) ? "star-" + c.id : ctx.window.E.sound(c.id));
  const lost = files.filter(f => !existsSync(resolve(root, "audio", f + ".mp3")) || !player.includes('"' + f + '"'));
  check("Painted UR and SSR have an entrance and a sound", !silent.length && !lost.length, silent.map(c => c.id).concat(lost).join(", ") || cards.length + " cards");
}
console.table(checks);
console.table(counts.slice(1).map((count, i) => ({ tier: i + 1, count, percent: (count / 10000).toFixed(3) + "%" })));
if (checks.some(c => c.result === "FAIL")) process.exitCode = 1;
