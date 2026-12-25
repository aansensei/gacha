import { existsSync, readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = name => readFileSync(resolve(root, "js", name), "utf8");
const box = { matchMedia: () => ({ matches: false }), localStorage: { getItem: () => null } };
box.window = box;
const context = createContext(box);
for (const file of ["fish.js", "junk.js", "tips.js"]) runInContext(read(file), context, { filename: file });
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
  for (const file of ["fish.js", "junk.js", "tips.js"]) runInContext(read(file), sc, { filename: file });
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

console.table(checks);
console.table(counts.slice(1).map((count, i) => ({ tier: i + 1, count, percent: (count / 10000).toFixed(3) + "%" })));
if (checks.some(c => c.result === "FAIL")) process.exitCode = 1;
