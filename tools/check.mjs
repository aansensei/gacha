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
runInContext(source.slice(0, end) + "\nwindow.check = { POOL, roll, art };\n})();", context, { filename: "gacha.js" });
const { POOL, roll, art } = box.check;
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
let sr = 0, ur = 0, maxSR = 0, maxUR = 0, unknown = 0;
for (let i = 0; i < 1_000_000; i++) {
  const card = by.get(roll(state, rnd));
  if (!card) { unknown++; continue; }
  counts[card.r]++;
  sr = card.r < 4 ? sr + 1 : 0;
  ur = card.r < 6 ? ur + 1 : 0;
  maxSR = Math.max(maxSR, sr);
  maxUR = Math.max(maxUR, ur);
}
check("Known results", !unknown, unknown + " unknown");
check("Rarity order", counts.slice(1).every((count, i) => i === 0 || count < counts[i]), counts.slice(1).join(" > "));
check("Below SR streak", maxSR <= 9, String(maxSR) + " / 9");
check("Without UR streak", maxUR <= 89, String(maxUR) + " / 89");
console.table(checks);
console.table(counts.slice(1).map((count, i) => ({ tier: i + 1, count, percent: (count / 10000).toFixed(3) + "%" })));
if (checks.some(c => c.result === "FAIL")) process.exitCode = 1;
