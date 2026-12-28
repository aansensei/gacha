// Share picture builder for cards, ten-pull hauls, and the Fishing Licence.
(function () {
  "use strict";
  var G = window.AnGacha;
  if (!G) return;

  var NAME_KEY = window.AnStorage ? AnStorage.nameKey : "an_gacha_name";
  var NAME_MAX = 16;
  var SITE = "aansensei.dev/gacha";
  var INK = "#16325c";
  var WHITE = "#ffffff";
  var SUN = "#ffd83d";
  var AQUA = "#dff3ff";
  var SKY = "#1698e8";

  var TIER_STYLE = {
    1: { code: "N", odds: "34%", bg1: "#edf3f7", bg2: "#c6d7e2", stripe: "#a9c1d1", edge: "#527187", kana: "ハズレ" },
    2: { code: "HN", odds: "29%", bg1: "#e6fbf4", bg2: "#9eead4", stripe: "#5fdcb8", edge: "#1b8e6e", kana: "ハズレ" },
    3: { code: "R", odds: "22%", bg1: "#e2f5ff", bg2: "#98e0ff", stripe: "#59cdff", edge: "#0f7ab3", kana: "ハズレ" },
    4: { code: "SR", odds: "12%", bg1: "#f3ebff", bg2: "#d3baff", stripe: "#b98aff", edge: "#6f3bc4", kana: "" },
    5: { code: "SSR", odds: "2.4%", bg1: "#fff8de", bg2: "#ffdf7e", stripe: "#ffcb3d", edge: "#b57400", kana: "" },
    6: { code: "UR", odds: "0.6%", bg1: "#eafcff", bg2: "#ffd6ec", stripe: "#ff8fd0", edge: "#8a368a", kana: "" }
  };

  var CLASSES = [
    { min: 1000, label: "Owner of the Sea" },
    { min: 900, label: "Sea Hazard" },
    { min: 600, label: "Captain" },
    { min: 300, label: "Deckhand" },
    { min: 100, label: "Angler" },
    { min: 25, label: "Paddler" },
    { min: 1, label: "Tourist" },
    { min: 0, label: "Applicant" }
  ];

  // Achievements ordered rarest first so the licence stamps the top six.
  var ACHIEVEMENTS = [
    { id: "population", name: "Population", hint: "All 1,000 cards", tag: "MYTH", test: function (st) { return st.unique >= G.pool.length; } },
    { id: "tech-debt", name: "Technical Debt", hint: "All " + countJokes() + " joke cards", tag: "RARE", test: function (st) { return st.jokes >= st.jokesTotal && st.jokesTotal > 0; } },
    { id: "one-each", name: "One of Each", hint: "All 20 versions of one species", tag: "RARE", test: function (st) { return st.hasSpecies; } },
    { id: "sample-size", name: "Sample Size", hint: "300 different cards", tag: "EPIC", test: function (st) { return st.unique >= 300; } },
    { id: "full-cast", name: "Full Cast", hint: "Every character", tag: "EPIC", test: function (st) { return st.chars >= st.charsTotal && st.charsTotal > 0; } },
    { id: "serial-restruct", name: "Serial Restructuring", hint: "Five bankruptcies", tag: "FIN", test: function (st) { return st.bust >= 5; } },
    { id: "dup-rows", name: "Duplicate Rows", hint: "10 copies of one card", tag: "DATA", test: function (st) { return st.maxCopies >= 10; } },
    { id: "regular-cust", name: "Regular Customer", hint: "Three large loans", tag: "BANK", test: function (st) { return st.loans >= 3; } },
    { id: "warm-start", name: "Warm Start", hint: "Owns Cold Start", tag: "UR", test: function (st) { return !!(st.own["cold-start"] > 0); } },
    { id: "she-blinked", name: "She Blinked", hint: "Owns The Fish, Ascended", tag: "UR", test: function (st) { return !!(st.own["fish-ascended"] > 0); } },
    { id: "long-tail", name: "Long Tail", hint: "74+ pulls since last UR", tag: "PITY", test: function (st) { return st.p5 >= 74; } },
    { id: "works-machine", name: "Works on My Machine", hint: "10 different joke cards", tag: "JOKE", test: function (st) { return st.jokes >= 10; } },
    { id: "official-lucky", name: "Officially Lucky", hint: "The first UR", tag: "UR", test: function (st) { return st.urOwned >= 1; } },
    { id: "too-big", name: "Too Big to Fail", hint: "One bankruptcy", tag: "BANK", test: function (st) { return st.bust >= 1; } },
    { id: "first-boot", name: "First Boot", hint: "The first card", tag: "LOG", test: function (st) { return st.unique >= 1; } }
  ];

  function countJokes() {
    var n = 0;
    for (var i = 0; i < G.pool.length; i++) if (G.pool[i].k === "meme") n++;
    return n;
  }

  var isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var isTouch = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

  // Clean visitor names with NFC normalization, no control or bidi marks, single spaces, and 16 Array.from characters.
  function cleanName(raw) {
    var s = String(raw == null ? "" : raw)
      .normalize("NFC")
      .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    return Array.from(s).slice(0, NAME_MAX).join("");
  }

  function loadName() {
    try { return cleanName(localStorage.getItem(NAME_KEY) || ""); }
    catch (e) { return ""; }
  }
  function saveName(v) {
    try {
      if (window.AnStorage) AnStorage.saveName(v);
      else if (v) localStorage.setItem(NAME_KEY, v);
      else localStorage.removeItem(NAME_KEY);
    } catch (e) { /* storage unavailable in private contexts */ }
  }

  function needsSystemFont(text) {
    return /[^\x20-\x7e]/.test(String(text || ""));
  }
  function uiFont(size, weight, text) {
    var family = needsSystemFont(text) ? 'system-ui, -apple-system, "Segoe UI", "Hiragino Sans", "Yu Gothic", "Noto Sans", sans-serif' : '"M PLUS 1p", system-ui, sans-serif';
    return (weight || 800) + " " + Math.round(size) + "px " + family;
  }
  function numFont(size, weight) {
    return "italic " + (weight || 800) + " " + Math.round(size) + "px " + '"Barlow Condensed", "M PLUS 1p", system-ui, sans-serif';
  }
  function monoFont(size, weight) {
    return (weight || 700) + " " + Math.round(size) + 'px ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace';
  }

  function slug(text) {
    return String(text || "card")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "card";
  }

  function mrzName(name) {
    if (!String(name || "").trim()) return "STRANGER";
    var base = String(name || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\u0110/g, "D")
      .replace(/\u0111/g, "d")
      .toUpperCase()
      .replace(/[^A-Z0-9 ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return (base ? base.replace(/ /g, "<") : "ANGLER").slice(0, 26);
  }

  // Deterministic 8-character licence ID computed from name and collection with no storage.
  function hash8(str) {
    var h1 = 0x811c9dc5;
    var h2 = 0x01000193;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= ch + i;
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    var chars = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    var out = "";
    var v = (h1 ^ h2) >>> 0;
    for (var j = 0; j < 8; j++) {
      v = Math.imul(v ^ (j === 4 ? h2 : h1), 0x27d4eb2d) >>> 0;
      out += chars[v % chars.length];
    }
    return out;
  }

  function collectStats() {
    var S = G.state || { own: {}, p5: 0, taken: 0, bust: 0, bankLoans: 0 };
    var own = S.own || {};
    var unique = 0, copies = 0, urOwned = 0, urTotal = 0, jokes = 0, jokesTotal = 0, chars = 0, charsTotal = 0, maxCopies = 0;
    var spTotal = {}, spGot = {};
    var bestCard = null;
    var parts = [];
    for (var i = 0; i < G.pool.length; i++) {
      var c = G.pool[i];
      var cnt = own[c.id] || 0;
      if (c.r === 6) urTotal++;
      if (c.k === "meme") jokesTotal++;
      if (!c.k) charsTotal++;
      if (typeof c.s === "number") {
        spTotal[c.s] = (spTotal[c.s] || 0) + 1;
        if (cnt > 0) spGot[c.s] = (spGot[c.s] || 0) + 1;
      }
      if (cnt > 0) {
        unique++;
        copies += cnt;
        if (cnt > maxCopies) maxCopies = cnt;
        if (c.r === 6) urOwned++;
        if (c.k === "meme") jokes++;
        if (!c.k) chars++;
        parts.push(c.id + ":" + cnt);
        if (!bestCard || c.r > bestCard.r || (c.r === bestCard.r && !c.k && bestCard.k) || (c.r === bestCard.r && (c.k ? 1 : 0) === (bestCard.k ? 1 : 0) && c.art && !bestCard.art)) {
          bestCard = c;
        }
      }
    }
    var hasSpecies = false;
    for (var sk in spTotal) {
      if (spGot[sk] === spTotal[sk] && spTotal[sk] > 0) { hasSpecies = true; break; }
    }
    var rank = "Applicant";
    for (var ci = 0; ci < CLASSES.length; ci++) {
      if (unique >= CLASSES[ci].min) { rank = CLASSES[ci].label; break; }
    }
    return {
      own: own,
      unique: unique,
      copies: copies + ((S.market && S.market.sold) || 0),
      urOwned: urOwned,
      urTotal: urTotal,
      jokes: jokes,
      jokesTotal: jokesTotal,
      chars: chars,
      charsTotal: charsTotal,
      hasSpecies: hasSpecies,
      maxCopies: maxCopies,
      p5: S.p5 || 0,
      taken: S.taken || 0,
      bust: S.bust || 0,
      loans: S.bankLoans || 0,
      bestCard: bestCard,
      rank: rank,
      sigSeed: parts.join(",")
    };
  }

  function todayStr() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  // PNG tEXt chunk injection with CRC32 so saved files carry Author and Source metadata.
  var CRC_TABLE = (function () {
    var tbl = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      tbl[n] = c >>> 0;
    }
    return tbl;
  })();
  function crc32(buf) {
    var c = 0xffffffff;
    for (var i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function makeTextChunk(keyword, text) {
    var enc = new TextEncoder();
    var kBytes = enc.encode(keyword);
    var vBytes = enc.encode(text);
    var data = new Uint8Array(kBytes.length + 1 + vBytes.length);
    data.set(kBytes, 0);
    data[kBytes.length] = 0;
    data.set(vBytes, kBytes.length + 1);
    var typeAndData = new Uint8Array(4 + data.length);
    typeAndData[0] = 0x74; typeAndData[1] = 0x45; typeAndData[2] = 0x58; typeAndData[3] = 0x74;
    typeAndData.set(data, 4);
    var chunk = new Uint8Array(4 + typeAndData.length + 4);
    var view = new DataView(chunk.buffer);
    view.setUint32(0, data.length, false);
    chunk.set(typeAndData, 4);
    view.setUint32(4 + typeAndData.length, crc32(typeAndData), false);
    return chunk;
  }
  function tagPng(blob) {
    if (!blob || typeof blob.arrayBuffer !== "function") return Promise.resolve(blob);
    return blob.arrayBuffer().then(function (ab) {
      var src = new Uint8Array(ab);
      if (src.length < 33 || src[0] !== 137 || src[1] !== 80 || src[2] !== 78 || src[3] !== 71) return blob;
      var view = new DataView(ab);
      var ihdrLen = view.getUint32(8, false);
      var split = 8 + 4 + 4 + ihdrLen + 4;
      if (split > src.length) return blob;
      var c1 = makeTextChunk("Author", "@aansensei");
      var c2 = makeTextChunk("Source", SITE);
      var out = new Uint8Array(src.length + c1.length + c2.length);
      out.set(src.subarray(0, split), 0);
      out.set(c1, split);
      out.set(c2, split + c1.length);
      out.set(src.subarray(split), split + c1.length + c2.length);
      return new Blob([out], { type: "image/png" });
    }).catch(function () { return blob; });
  }

  // Image and SVG raster cache kept in memory while the dialog is open and shrunk on close.
  var imgCache = new Map();
  var svgUid = 0;

  function clearImgCache() {
    imgCache.forEach(function (entry) {
      if (entry && entry.canvas) {
        entry.canvas.width = 1;
        entry.canvas.height = 1;
      }
    });
    imgCache.clear();
  }

  function loadHtmlImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.decoding = "async";
      img.onload = function () {
        if (img.decode) img.decode().catch(function () {}).then(function () { resolve(img); });
        else resolve(img);
      };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function normalizeSvg(raw, targetW) {
    var uid = "sh" + (++svgUid) + "-";
    var s = String(raw || "");
    // Prefix every id and local url()/href reference so clip paths never collide across cards.
    var ids = [];
    s.replace(/\bid="([^"]+)"/g, function (_, id) {
      if (ids.indexOf(id) < 0) ids.push(id);
      return _;
    });
    for (var i = 0; i < ids.length; i++) {
      var oldId = ids[i];
      var escId = oldId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      var nextId = uid + oldId;
      s = s.replace(new RegExp('id="' + escId + '"', "g"), 'id="' + nextId + '"');
      s = s.replace(new RegExp("url\\(#" + escId + "\\)", "g"), "url(#" + nextId + ")");
      s = s.replace(new RegExp('href="#' + escId + '"', "g"), 'href="#' + nextId + '"');
    }
    var vbMatch = s.match(/viewBox="([^"]+)"/);
    var vbW = 300, vbH = 300;
    if (vbMatch) {
      var nums = vbMatch[1].trim().split(/[\s,]+/).map(Number);
      if (nums.length === 4 && nums[2] > 0 && nums[3] > 0) { vbW = nums[2]; vbH = nums[3]; }
    }
    var w = Math.max(200, Math.round(targetW || 900));
    var h = Math.max(120, Math.round(w * (vbH / vbW)));
    s = s.replace(/<svg\b([^>]*)>/, function (_, attrs) {
      var a = attrs.replace(/\s(width|height)="[^"]*"/g, "");
      if (!/\bxmlns=/.test(a)) a += ' xmlns="http://www.w3.org/2000/svg"';
      return "<svg" + a + ' width="' + w + '" height="' + h + '">';
    });
    return { svg: s, w: w, h: h };
  }

  function loadCardRaster(card, useBust, sceneFmt) {
    if (!card) return Promise.resolve(null);
    var key = card.id + (sceneFmt ? ":scene-" + sceneFmt : (useBust ? ":b" : ":f"));
    if (imgCache.has(key)) return Promise.resolve(imgCache.get(key).canvas || imgCache.get(key).img);

    if (sceneFmt && card.scene === 1) {
      var sSrc = G.artUrl(card.id, sceneFmt === "wide" ? "-wide" : "-tall");
      return loadHtmlImage(sSrc).then(function (img) {
        if (img) { imgCache.set(key, { img: img }); return img; }
        return loadCardRaster(card, useBust, "");
      });
    }
    if (card.art) {
      var aSrc = G.artUrl(card.id, useBust ? "-bust" : "");
      return loadHtmlImage(aSrc).then(function (img) {
        if (img) imgCache.set(key, { img: img });
        return img;
      });
    }
    var rawSvg = useBust ? G.bust(card) : G.art(card);
    var norm = normalizeSvg(rawSvg, useBust ? 420 : 1080);
    var blob = new Blob([norm.svg], { type: "image/svg+xml;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var finish = function () {
          var off = document.createElement("canvas");
          off.width = norm.w;
          off.height = norm.h;
          var ox = off.getContext("2d");
          ox.drawImage(img, 0, 0, norm.w, norm.h);
          URL.revokeObjectURL(url);
          imgCache.set(key, { canvas: off });
          resolve(off);
        };
        if (img.decode) img.decode().catch(function () {}).then(finish);
        else finish();
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    });
  }

  // Geometry helpers for flat anime plates, hard shadows, and safe text fitting.
  function slantPath(ctx, x, y, w, h, cut) {
    var k = Math.min(cut, w * 0.45);
    ctx.beginPath();
    ctx.moveTo(x + k, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - k, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
  }
  function roundPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
  function drawShadowSlant(ctx, x, y, w, h, cut, fill, dx, dy, strokeW) {
    ctx.save();
    slantPath(ctx, x + (dx || 10), y + (dy || 10), w, h, cut);
    ctx.fillStyle = INK;
    ctx.fill();
    slantPath(ctx, x, y, w, h, cut);
    ctx.fillStyle = fill;
    ctx.fill();
    if (strokeW) {
      ctx.lineWidth = strokeW;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawCover(ctx, img, x, y, w, h, alignY) {
    var iw = img.naturalWidth || img.width;
    var ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    var scale = Math.max(w / iw, h / ih);
    var sw = w / scale;
    var sh = h / scale;
    var sx = (iw - sw) / 2;
    var sy = Math.max(0, Math.min(ih - sh, (ih - sh) * (alignY == null ? 0.12 : alignY)));
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }
  function drawContain(ctx, img, x, y, w, h) {
    var iw = img.naturalWidth || img.width;
    var ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    var scale = Math.min(w / iw, h / ih);
    var dw = iw * scale;
    var dh = ih * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    var s = String(text || "").trim();
    if (!s) return [""];
    var words = s.split(" ");
    var lines = [];
    var cur = "";
    function pushWord(word) {
      if (ctx.measureText(word).width <= maxW) {
        if (!cur) cur = word;
        else if (ctx.measureText(cur + " " + word).width <= maxW) cur += " " + word;
        else { lines.push(cur); cur = word; }
        return;
      }
      if (cur) { lines.push(cur); cur = ""; }
      var chars = Array.from(word);
      var chunk = "";
      for (var i = 0; i < chars.length; i++) {
        if (ctx.measureText(chunk + chars[i]).width > maxW && chunk) {
          lines.push(chunk);
          chunk = chars[i];
        } else chunk += chars[i];
      }
      cur = chunk;
    }
    for (var wi = 0; wi < words.length; wi++) pushWord(words[wi]);
    if (cur) lines.push(cur);
    return maxLines && lines.length > maxLines ? lines : lines;
  }

  function fitText(ctx, text, maxW, makeFont, startPx, minPx, maxLines, maxH, lineMult) {
    var px = startPx;
    var lm = lineMult || 1.15;
    while (px >= minPx) {
      ctx.font = makeFont(px);
      var lines = wrapLines(ctx, text, maxW);
      var widest = 0;
      for (var i = 0; i < lines.length; i++) widest = Math.max(widest, ctx.measureText(lines[i]).width);
      var totalH = lines.length * px * lm;
      if (lines.length <= maxLines && widest <= maxW + 1 && (!maxH || totalH <= maxH)) {
        return { size: px, lines: lines };
      }
      px -= Math.max(1, Math.floor((startPx - minPx) / 28) || 1);
    }
    ctx.font = makeFont(minPx);
    return { size: minPx, lines: wrapLines(ctx, text, maxW) };
  }

  function drawStar(ctx, cx, cy, r, fill, strokeW) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5;
      var rad = i % 2 === 0 ? r : r * 0.45;
      var px = cx + Math.cos(a) * rad;
      var py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill || "#ffc21f";
    ctx.fill();
    if (strokeW) {
      ctx.lineWidth = strokeW;
      ctx.strokeStyle = INK;
      ctx.lineJoin = "round";
      ctx.stroke();
    }
  }
  function drawEnamelFlower(ctx, cx, cy, r, fill, center) {
    ctx.save();
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < 5; i++) {
        var a = -Math.PI / 2 + i * (Math.PI * 2 / 5);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45, r * 0.42, 0, Math.PI * 2);
        if (pass === 0) {
          ctx.lineWidth = Math.max(2, r * 0.3);
          ctx.strokeStyle = INK;
          ctx.stroke();
        } else {
          ctx.fillStyle = fill;
          ctx.fill();
        }
      }
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.31, 0, Math.PI * 2);
    ctx.fillStyle = center;
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, r * 0.14);
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }
  function drawEnamelRow(ctx, rightX, midY, count, r, pill) {
    if (!count) return;
    var gap = r * 2.25, totalW = count * r * 2 + (count - 1) * (gap - r * 2);
    if (pill) {
      var px = rightX - totalW - 26, pw = totalW + 26, ph = r * 2 + 18;
      ctx.save();
      roundPath(ctx, px, midY - ph / 2, pw, ph, ph / 2);
      ctx.fillStyle = "rgba(255,255,255,0.94)";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.restore();
    }
    var startX = rightX - (pill ? 13 : 0) - totalW + r;
    for (var i = 0; i < count; i++) {
      var fill = i === 4 ? "#ff6f96" : i >= 2 ? "#ffd83d" : "#59cdff";
      var center = i === 4 ? "#fff6c2" : WHITE;
      drawEnamelFlower(ctx, startX + i * gap, midY, r, fill, center);
    }
  }
  function drawStars(ctx, x, y, count, size, gap) {
    for (var i = 0; i < count; i++) {
      drawStar(ctx, x + size + i * (size * 2 + gap), y + size, size, "#ffc21f", Math.max(2, size * 0.16));
    }
  }

  // Tier motifs drawn natively on canvas for crisp posters at full 1080p resolution.
  function drawBackdrop(ctx, w, h, r) {
    var st = TIER_STYLE[r] || TIER_STYLE[1];
    ctx.save();
    if (r === 6) {
      var rg = ctx.createLinearGradient(0, 0, w, h);
      rg.addColorStop(0, "#effdff");
      rg.addColorStop(0.28, "#a6ebff");
      rg.addColorStop(0.52, "#c6b2ff");
      rg.addColorStop(0.78, "#ffb3dc");
      rg.addColorStop(1, "#ffe28a");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.beginPath();
      ctx.moveTo(w * 0.24, 0); ctx.lineTo(w * 0.44, 0); ctx.lineTo(w * 0.22, h); ctx.lineTo(w * 0.02, h);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w * 0.62, 0); ctx.lineTo(w * 0.80, 0); ctx.lineTo(w * 0.56, h); ctx.lineTo(w * 0.38, h);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = st.bg1;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = st.stripe;
      ctx.beginPath();
      ctx.moveTo(w * 0.34, 0); ctx.lineTo(w * 0.56, 0); ctx.lineTo(w * 0.30, h); ctx.lineTo(w * 0.08, h);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = st.bg2;
      ctx.beginPath();
      ctx.moveTo(w * 0.56, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h); ctx.lineTo(w * 0.30, h);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    var x, y, step;
    if (r === 1) {
      step = 64; ctx.lineWidth = 3;
      for (x = 0; x < w; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (y = 0; y < h; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    } else if (r === 2) {
      step = 68;
      for (y = 0; y < h + step; y += step) {
        for (x = 0; x < w + step; x += step) {
          ctx.beginPath(); ctx.arc(x + ((y / step) % 2) * (step / 2), y, 8, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (r === 3) {
      step = 84; ctx.lineWidth = 22;
      for (x = -h; x < w + h; x += step) {
        ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + h * 0.65, 0); ctx.stroke();
      }
    } else if (r === 4) {
      step = 110;
      for (y = 0; y < h + step; y += step) {
        for (x = 0; x < w + step; x += step) {
          ctx.beginPath(); ctx.moveTo(x + 55, y + 18); ctx.lineTo(x + 84, y + 72); ctx.lineTo(x + 26, y + 72); ctx.closePath(); ctx.fill();
        }
      }
    } else if (r === 5) {
      step = 150;
      for (y = 40; y < h + step; y += step) {
        for (x = 40; x < w + step; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, y - 26); ctx.lineTo(x + 8, y - 8); ctx.lineTo(x + 26, y); ctx.lineTo(x + 8, y + 8);
          ctx.lineTo(x, y + 26); ctx.lineTo(x - 8, y + 8); ctx.lineTo(x - 26, y); ctx.lineTo(x - 8, y - 8);
          ctx.closePath(); ctx.fill();
        }
      }
    } else if (r === 6) {
      step = 148; ctx.lineWidth = 4;
      for (y = 40; y < h + step; y += step) {
        for (x = 40; x < w + step; x += step) {
          ctx.beginPath(); ctx.moveTo(x, y - 34); ctx.lineTo(x + 34, y); ctx.lineTo(x, y + 34); ctx.lineTo(x - 34, y); ctx.closePath(); ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function drawRaysAndRings(ctx, cx, cy, outerR, r) {
    ctx.save();
    ctx.translate(cx, cy);
    if (r >= 5) {
      var rayCount = 24;
      ctx.fillStyle = r === 6 ? "rgba(255,255,255,0.34)" : "rgba(255,255,255,0.38)";
      for (var i = 0; i < rayCount; i++) {
        var a0 = (i / rayCount) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, outerR * 2.1, a0, a0 + 0.08);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (r >= 4) {
      ctx.strokeStyle = "rgba(255,255,255,0.88)";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, outerR, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 14;
      ctx.setLineDash([120, 32, 22, 32]);
      ctx.beginPath(); ctx.arc(0, 0, outerR * 0.93, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      if (r >= 5) {
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 18]);
        ctx.beginPath(); ctx.arc(0, 0, outerR * 0.82, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        for (var j = 0; j < 6; j++) {
          ctx.save();
          ctx.rotate((j * Math.PI) / 3);
          ctx.beginPath();
          ctx.moveTo(0, -outerR * 0.99); ctx.lineTo(16, -outerR * 0.90); ctx.lineTo(-16, -outerR * 0.90);
          ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }
      ctx.lineWidth = 8;
      ctx.setLineDash([280, 96]);
      ctx.beginPath(); ctx.arc(0, 0, outerR * 0.72, 0.3, Math.PI * 2 + 0.3); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawTierSticker(ctx, tierCode, x, y, size, r) {
    ctx.save();
    ctx.font = numFont(size, 800);
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    var w = ctx.measureText(tierCode).width;
    var sh = Math.max(3, Math.round(size * 0.04));
    var strokeW = Math.max(6, Math.round(size * 0.12));
    // Navy hard shadow behind white sticker border.
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.strokeText(tierCode, x + sh, y + sh);
    ctx.fillText(tierCode, x + sh, y + sh);
    // Crisp white sticker edge.
    ctx.lineWidth = strokeW;
    ctx.strokeStyle = WHITE;
    ctx.strokeText(tierCode, x, y);
    if (r === 6) {
      var rg = ctx.createLinearGradient(x, y - size * 0.85, x + w, y);
      rg.addColorStop(0, "#ff3b5c");
      rg.addColorStop(0.17, "#ff8a1f");
      rg.addColorStop(0.33, "#f5c400");
      rg.addColorStop(0.5, "#2fc46a");
      rg.addColorStop(0.66, "#1fb2f0");
      rg.addColorStop(0.83, "#5a6cff");
      rg.addColorStop(1, "#c048f5");
      ctx.fillStyle = rg;
    } else {
      ctx.fillStyle = (TIER_STYLE[r] || TIER_STYLE[1]).edge;
    }
    ctx.fillText(tierCode, x, y);
    ctx.restore();
    return w + strokeW * 0.7;
  }

  function drawCornerBrand(ctx, x, y, label) {
    ctx.save();
    ctx.font = numFont(28, 800);
    var tw = ctx.measureText(label).width;
    drawShadowSlant(ctx, x, y, tw + 52, 48, 11, INK, 5, 5, 0);
    ctx.fillStyle = WHITE;
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + 26, y + 25);
    ctx.restore();
  }

  function drawCardPoster(canvas, ctx, opts, fmt, name) {
    var w = fmt === "wide" ? 1920 : 1080;
    var h = fmt === "wide" ? 1080 : 1920;
    var c = opts.card;
    var r = c.r;
    var st = TIER_STYLE[r] || TIER_STYLE[1];
    var cardNo = "No. " + String(G.pool.indexOf(c) + 1).padStart(4, "0");
    var copies = typeof opts.copies === "number" ? opts.copies : (G.state.own[c.id] || 0);
    var who = name ? "Caught by " + name : "Caught by a stranger";
    var copyText = copies > 1 ? copies + " copies owned" : copies === 1 ? "1 copy owned" : "Preview";
    var oddsText = st.code + " " + st.odds;
    var urPullText = opts.urPull ? "on pull " + opts.urPull + " since the last UR" : "";
    var tipText = G.tip(c);
    var kanaText = r > 3 ? (c.jp || "") : st.kana;
    var artImg = opts.artImg;
    var fullScene = !!(c.scene === 1 && artImg);

    ctx.clearRect(0, 0, w, h);

    if (fullScene) {
      drawCover(ctx, artImg, 0, 0, w, h, 0.2);
      var grad = ctx.createLinearGradient(0, h * 0.45, 0, h);
      grad.addColorStop(0, "rgba(12,28,58,0)");
      grad.addColorStop(1, "rgba(12,28,58,0.52)");
      if (c.id !== "recursion") {
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
    } else {
      drawBackdrop(ctx, w, h, r);
      if (fmt === "wide") {
        drawRaysAndRings(ctx, 1380, 515, 420, r);
        if (kanaText) {
          ctx.save();
          ctx.translate(1820, 540);
          ctx.rotate(-0.08);
          ctx.font = uiFont(230, 900, kanaText);
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "rgba(255,255,255,0.62)";
          ctx.fillText(kanaText, 0, 0);
          ctx.restore();
        }
      } else {
        drawRaysAndRings(ctx, 540, 610, 440, r);
        if (kanaText) {
          ctx.save();
          ctx.translate(1030, 640);
          ctx.font = uiFont(240, 900, kanaText);
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "rgba(255,255,255,0.65)";
          ctx.fillText(kanaText, 0, 0);
          ctx.restore();
        }
      }
      if (artImg) {
        ctx.save();
        if (fmt === "wide") {
          if (c.art) drawContain(ctx, artImg, 845, 36, 1020, 872);
          else drawContain(ctx, artImg, 900, 74, 960, 836);
        } else {
          if (c.art) drawContain(ctx, artImg, 40, 96, 1000, 1010);
          else drawContain(ctx, artImg, 90, 150, 900, 860);
        }
        ctx.restore();
      }
    }

    drawCornerBrand(ctx, 48, 44, "TRY CATCH");
    ctx.save();
    ctx.font = numFont(34, 800);
    var noW = ctx.measureText(cardNo).width;
    drawShadowSlant(ctx, w - noW - 108, 44, noW + 60, 48, 11, WHITE, 5, 5, 3);
    ctx.fillStyle = INK;
    ctx.textBaseline = "middle";
    ctx.fillText(cardNo, w - noW - 78, 69);
    ctx.restore();
    var epCard = window.AnTune ? AnTune.epoch(c.id, G.state) : 0;
    if (epCard > 0) drawEnamelRow(ctx, w - noW - 124, 68, epCard, 15, true);

    if (fmt === "wide") {
      // Wide poster plate occupying the left column.
      var px = 56, pw = 800;
      var tierY = 305;
      var twWide = drawTierSticker(ctx, st.code, px + 8, tierY, 210, r);
      drawStars(ctx, px + 26 + twWide, tierY - 78, r, 24, 6);

      var nameFit = fitText(ctx, c.t, pw - 96, function (s) { return uiFont(s, 900, c.t); }, 64, 34, 3);
      var lineFit = fitText(ctx, c.q, pw - 96, function (s) { return uiFont(s, 700, c.q); }, 29, 22, 3);
      var tipFit = fitText(ctx, tipText, pw - 104, function (s) { return uiFont(s, 700, tipText); }, 25, 20, 4);

      var nameH = nameFit.lines.length * (nameFit.size * 1.12);
      var lineH = lineFit.lines.length * (lineFit.size * 1.32);
      var mainH = 44 + nameH + 16 + lineH + 34;
      var mainY = 328;
      drawShadowSlant(ctx, px, mainY, pw, mainH, 20, WHITE, 12, 12, 4);

      ctx.fillStyle = INK;
      ctx.textBaseline = "top";
      ctx.font = uiFont(nameFit.size, 900, c.t);
      var cy = mainY + 28;
      for (var ni = 0; ni < nameFit.lines.length; ni++) {
        ctx.fillText(nameFit.lines[ni], px + 44, cy);
        cy += nameFit.size * 1.12;
      }
      cy += 14;
      ctx.fillStyle = "#264873";
      ctx.font = uiFont(lineFit.size, 700, c.q);
      for (var li = 0; li < lineFit.lines.length; li++) {
        ctx.fillText(lineFit.lines[li], px + 44, cy);
        cy += lineFit.size * 1.32;
      }

      var tipY = mainY + mainH - 6;
      var tipH = 66 + tipFit.lines.length * (tipFit.size * 1.32);
      drawShadowSlant(ctx, px + 14, tipY, pw - 22, tipH, 18, AQUA, 10, 10, 4);
      ctx.fillStyle = "#0b6fb0";
      ctx.font = numFont(28, 800);
      ctx.fillText("WISDOM FROM THE DEEP", px + 54, tipY + 18);
      ctx.fillStyle = INK;
      ctx.font = uiFont(tipFit.size, 700, tipText);
      var ty = tipY + 52;
      for (var ti = 0; ti < tipFit.lines.length; ti++) {
        ctx.fillText(tipFit.lines[ti], px + 54, ty);
        ty += tipFit.size * 1.32;
      }

      // Bottom metadata ribbon.
      var footY = h - 146;
      var footH = urPullText ? 104 : 84;
      drawShadowSlant(ctx, 48, footY - (footH - 84), w - 96, footH, 18, INK, 0, 0, 0);
      ctx.textBaseline = "middle";
      var rowMid = footY - (footH - 84) + (urPullText ? 34 : footH / 2);
      var metaStr = copyText + "  |  " + oddsText + "  |  " + SITE;
      ctx.font = numFont(30, 700);
      var metaW = ctx.measureText(metaStr).width;
      ctx.fillStyle = WHITE;
      ctx.textAlign = "right";
      ctx.fillText(metaStr, w - 96, rowMid);
      ctx.textAlign = "left";
      var whoFit = fitText(ctx, who, w - 230 - metaW, function (s) { return uiFont(s, 900, who); }, 30, 20, 1);
      ctx.fillStyle = SUN;
      ctx.font = uiFont(whoFit.size, 900, who);
      ctx.fillText(who, 96, rowMid);
      if (urPullText) {
        ctx.fillStyle = "#98e8ff";
        ctx.font = uiFont(24, 800, urPullText);
        ctx.fillText(urPullText, 96, footY + 56);
      }
    } else {
      // Upright poster composition with art dominant above the slanted plate.
      var upX = 52, upW = w - 104;
      var upNameFit = fitText(ctx, c.t, upW - 104, function (s) { return uiFont(s, 900, c.t); }, 70, 38, 3);
      var upLineFit = fitText(ctx, c.q, upW - 104, function (s) { return uiFont(s, 700, c.q); }, 32, 24, 3);
      var upTipFit = fitText(ctx, tipText, upW - 110, function (s) { return uiFont(s, 700, tipText); }, 28, 22, 4);

      var upNameH = upNameFit.lines.length * (upNameFit.size * 1.12);
      var upLineH = upLineFit.lines.length * (upLineFit.size * 1.32);
      var upMainH = 52 + upNameH + 18 + upLineH + 34;
      var upTipH = 74 + upTipFit.lines.length * (upTipFit.size * 1.32);
      var upFootH = urPullText ? 168 : 132;
      var plateBottom = h - 46 - upFootH - 22;
      var upTipY = plateBottom - upTipH;
      var upMainY = upTipY - upMainH + 6;

      var twUp = drawTierSticker(ctx, st.code, upX + 12, upMainY + 18, 220, r);
      drawStars(ctx, upX + 34 + twUp, upMainY - 62, r, 26, 6);

      drawShadowSlant(ctx, upX, upMainY, upW, upMainH, 24, WHITE, 14, 14, 5);
      ctx.fillStyle = INK;
      ctx.textBaseline = "top";
      ctx.font = uiFont(upNameFit.size, 900, c.t);
      var uy = upMainY + 38;
      for (var un = 0; un < upNameFit.lines.length; un++) {
        ctx.fillText(upNameFit.lines[un], upX + 52, uy);
        uy += upNameFit.size * 1.12;
      }
      uy += 14;
      ctx.fillStyle = "#264873";
      ctx.font = uiFont(upLineFit.size, 700, c.q);
      for (var ul = 0; ul < upLineFit.lines.length; ul++) {
        ctx.fillText(upLineFit.lines[ul], upX + 52, uy);
        uy += upLineFit.size * 1.32;
      }

      drawShadowSlant(ctx, upX + 18, upTipY, upW - 28, upTipH, 20, AQUA, 12, 12, 5);
      ctx.fillStyle = "#0b6fb0";
      ctx.font = numFont(30, 800);
      ctx.fillText("WISDOM FROM THE DEEP", upX + 60, upTipY + 20);
      ctx.fillStyle = INK;
      ctx.font = uiFont(upTipFit.size, 700, tipText);
      var uty = upTipY + 58;
      for (var ut = 0; ut < upTipFit.lines.length; ut++) {
        ctx.fillText(upTipFit.lines[ut], upX + 60, uty);
        uty += upTipFit.size * 1.32;
      }

      var fy = h - 46 - upFootH;
      drawShadowSlant(ctx, 48, fy, w - 96, upFootH, 20, INK, 0, 0, 0);
      ctx.fillStyle = SUN;
      ctx.font = uiFont(34, 900, who);
      ctx.textBaseline = "top";
      ctx.fillText(who, 96, fy + 24);
      var detailY = fy + 74;
      if (urPullText) {
        ctx.fillStyle = "#98e8ff";
        ctx.font = uiFont(25, 800, urPullText);
        ctx.fillText(urPullText, 96, fy + 70);
        detailY = fy + 114;
      }
      ctx.fillStyle = WHITE;
      ctx.font = numFont(30, 700);
      ctx.fillText(copyText + "  |  " + oddsText, 96, detailY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#a8f0fb";
      ctx.fillText(SITE, w - 96, detailY);
      ctx.textAlign = "left";
    }
  }

  function drawMiniCard(ctx, x, y, w, h, item, img, isHero, horizontal) {
    var c = item.c;
    var r = c.r;
    var st = TIER_STYLE[r] || TIER_STYLE[1];
    var cardNo = "No. " + String(G.pool.indexOf(c) + 1).padStart(4, "0");

    ctx.save();
    roundPath(ctx, x + 7, y + 7, w, h, isHero ? 18 : 12);
    ctx.fillStyle = INK;
    ctx.fill();

    roundPath(ctx, x, y, w, h, isHero ? 18 : 12);
    if (r === 6) {
      var rg = ctx.createLinearGradient(x, y, x + w, y + h);
      rg.addColorStop(0, "#7fe5ff");
      rg.addColorStop(0.38, "#b79cff");
      rg.addColorStop(0.72, "#ff9bd0");
      rg.addColorStop(1, "#ffe07a");
      ctx.fillStyle = rg;
    } else {
      var lg = ctx.createLinearGradient(x, y, x + w, y + h);
      lg.addColorStop(0, st.bg1);
      lg.addColorStop(1, st.bg2);
      ctx.fillStyle = lg;
    }
    ctx.fill();
    ctx.clip();

    if (horizontal) {
      var artW = Math.round(w * (isHero ? 0.44 : 0.42));
      ctx.fillStyle = WHITE;
      ctx.fillRect(x + artW, y, w - artW, h);
      ctx.fillStyle = st.stripe;
      ctx.fillRect(x + artW, y, isHero ? 8 : 5, h);
      if (img) {
        if (c.art) drawCover(ctx, img, x + 4, y + 4, artW - 6, h - 8, 0.06);
        else drawContain(ctx, img, x + 8, y + 8, artW - 14, h - 16);
      }
      var tx = x + artW + (isHero ? 30 : 18);
      var tw = w - artW - (isHero ? 56 : 30);
      if (isHero) {
        drawTierSticker(ctx, st.code, tx, y + 104, 96, r);
        drawStars(ctx, tx, y + 122, r, 15, 4);
        var hnFit = fitText(ctx, c.t, tw, function (s) { return uiFont(s, 900, c.t); }, 48, 28, 2, 118, 1.12);
        ctx.fillStyle = INK;
        ctx.textBaseline = "top";
        ctx.font = uiFont(hnFit.size, 900, c.t);
        var hny = y + 168;
        for (var hni = 0; hni < hnFit.lines.length; hni++) {
          ctx.fillText(hnFit.lines[hni], tx, hny);
          hny += hnFit.size * 1.12;
        }
        var hqFit = fitText(ctx, c.q, tw, function (s) { return uiFont(s, 700, c.q); }, 23, 17, 2, 68, 1.26);
        ctx.fillStyle = "#355a82";
        ctx.font = uiFont(hqFit.size, 700, c.q);
        var hqy = hny + 12;
        for (var hqi = 0; hqi < hqFit.lines.length; hqi++) {
          ctx.fillText(hqFit.lines[hqi], tx, hqy);
          hqy += hqFit.size * 1.26;
        }
        var tipStr = G.tip(c);
        var htFit = fitText(ctx, tipStr, tw - 30, function (s) { return uiFont(s, 700, tipStr); }, 19, 15, 3, 78, 1.26);
        var hTipY = Math.max(hqy + 18, y + h - 168);
        var hTipH = 38 + htFit.lines.length * htFit.size * 1.26;
        if (hTipY + hTipH < y + h - 50) {
          slantPath(ctx, tx, hTipY, tw, hTipH, 10);
          ctx.fillStyle = AQUA;
          ctx.fill();
          ctx.fillStyle = "#0b6fb0";
          ctx.font = numFont(20, 800);
          ctx.fillText("WISDOM FROM THE DEEP", tx + 18, hTipY + 8);
          ctx.fillStyle = INK;
          ctx.font = uiFont(htFit.size, 700, tipStr);
          for (var hti = 0; hti < htFit.lines.length; hti++) {
            ctx.fillText(htFit.lines[hti], tx + 18, hTipY + 32 + hti * htFit.size * 1.26);
          }
        }
        ctx.fillStyle = "#486b8d";
        ctx.font = numFont(26, 800);
        ctx.textBaseline = "bottom";
        ctx.fillText(cardNo, tx, y + h - 16);
        if (window.AnTune && AnTune.epoch(c.id, G.state) > 0) drawEnamelRow(ctx, x + w - 20, y + h - 28, AnTune.epoch(c.id, G.state), 10, false);
      } else {
        drawTierSticker(ctx, st.code, tx, y + 52, 46, r);
        drawStars(ctx, tx, y + 64, r, 8, 2);
        var hFit = fitText(ctx, c.t, tw, function (s) { return uiFont(s, 900, c.t); }, 25, 15, 3, h - 134, 1.14);
        ctx.fillStyle = INK;
        ctx.textBaseline = "top";
        ctx.font = uiFont(hFit.size, 900, c.t);
        var hy = y + 90;
        for (var hi = 0; hi < hFit.lines.length; hi++) {
          ctx.fillText(hFit.lines[hi], tx, hy);
          hy += hFit.size * 1.14;
        }
        ctx.fillStyle = "#486b8d";
        ctx.font = numFont(22, 800);
        ctx.textBaseline = "bottom";
        ctx.fillText(cardNo, tx, y + h - 14);
        if (window.AnTune && AnTune.epoch(c.id, G.state) > 0) drawEnamelRow(ctx, x + w - 12, y + h - 22, AnTune.epoch(c.id, G.state), 7.5, false);
      }
    } else {
      var artH = Math.round(h * (isHero ? 0.64 : 0.50));
      ctx.fillStyle = WHITE;
      ctx.beginPath();
      ctx.moveTo(x, y + artH + 14);
      ctx.lineTo(x + w, y + artH - 10);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      ctx.fill();

      if (img) {
        if (c.art) drawCover(ctx, img, x, y, w, artH + 12, 0.06);
        else drawContain(ctx, img, x + (isHero ? 26 : 14), y + (isHero ? 20 : 12), w - (isHero ? 52 : 28), artH - (isHero ? 24 : 18));
      }

      var pad = isHero ? 26 : 14;
      drawTierSticker(ctx, st.code, x + pad, y + artH + (isHero ? 36 : 20), isHero ? 98 : 42, r);
      drawStars(ctx, x + pad, y + artH + (isHero ? 48 : 28), r, isHero ? 15 : 7.5, isHero ? 4 : 2);
      var nameTop = y + artH + (isHero ? 92 : 50);
      var footReserve = isHero ? 114 : 36;
      var maxNameH = Math.max(30, y + h - footReserve - nameTop);
      var nStart = isHero ? 44 : 21;
      var nMin = isHero ? 24 : 13;
      var nFit = fitText(ctx, c.t, w - pad * 2, function (s) { return uiFont(s, 900, c.t); }, nStart, nMin, 3, maxNameH, 1.12);
      ctx.fillStyle = INK;
      ctx.textBaseline = "top";
      ctx.font = uiFont(nFit.size, 900, c.t);
      var ny = nameTop;
      for (var ni = 0; ni < nFit.lines.length; ni++) {
        ctx.fillText(nFit.lines[ni], x + pad, ny);
        ny += nFit.size * 1.12;
      }
      if (isHero) {
        var qFit = fitText(ctx, c.q, w - pad * 2, function (s) { return uiFont(s, 600, c.q); }, 23, 17, 3, 92, 1.24);
        ctx.fillStyle = "#355a82";
        ctx.font = uiFont(qFit.size, 600, c.q);
        var qy = ny + 12;
        for (var qi = 0; qi < qFit.lines.length; qi++) {
          ctx.fillText(qFit.lines[qi], x + pad, qy);
          qy += qFit.size * 1.24;
        }
      }
      ctx.fillStyle = "#486b8d";
      ctx.font = numFont(isHero ? 26 : 19, 800);
      ctx.textBaseline = "bottom";
      ctx.fillText(cardNo, x + pad, y + h - (isHero ? 18 : 10));
      if (window.AnTune && AnTune.epoch(c.id, G.state) > 0) drawEnamelRow(ctx, x + w - pad, y + h - (isHero ? 28 : 18), AnTune.epoch(c.id, G.state), isHero ? 10 : 7, false);
    }

    if (item.fresh) {
      var bx = x + w - (isHero ? 104 : 74);
      var by = y + (isHero ? 18 : 10);
      slantPath(ctx, bx, by, isHero ? 90 : 64, isHero ? 38 : 28, 7);
      ctx.fillStyle = SUN;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = numFont(isHero ? 28 : 20, 800);
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.fillText("NEW", bx + (isHero ? 45 : 32), by + (isHero ? 20 : 15));
      ctx.textAlign = "left";
    }

    ctx.restore();
    ctx.save();
    roundPath(ctx, x, y, w, h, isHero ? 18 : 12);
    ctx.lineWidth = isHero ? 6 : 4;
    ctx.strokeStyle = r >= 5 ? st.edge : INK;
    ctx.stroke();
    ctx.restore();
  }

  function drawBaitBadge(ctx, x, y, h) {
    var bait = window.AnBait && AnBait.current;
    var label = bait && bait.name ? "Bait: " + bait.name : "No bait drawn";
    ctx.save();
    ctx.font = uiFont(24, 800, label);
    var tw = ctx.measureText(label).width;
    var bw = tw + (bait ? 94 : 46);
    drawShadowSlant(ctx, x, y, bw, h, 10, WHITE, 4, 4, 3);
    if (bait) {
      var cx = x + 42, cy = y + h / 2, rad = h * 0.34;
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fillStyle = bait.hex || "#ff5f8f"; ctx.fill();
      ctx.clip();
      if (bait.sprite) ctx.drawImage(bait.sprite, cx - rad, cy - rad, rad * 2, rad * 2);
      ctx.restore();
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = INK;
      ctx.textBaseline = "middle";
      ctx.fillText(label, x + 70, y + h / 2 + 1);
    } else {
      ctx.fillStyle = "#547494";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x + 23, y + h / 2 + 1);
    }
    ctx.restore();
    return bw;
  }

  function drawHaulPoster(canvas, ctx, opts, fmt, name) {
    var w = fmt === "wide" ? 1920 : 1080;
    var h = fmt === "wide" ? 1080 : 1920;
    var got = opts.got || [];
    var bestIdx = 0;
    for (var i = 1; i < got.length; i++) {
      var a = got[i], b = got[bestIdx];
      if (a.c.r > b.c.r || (a.c.r === b.c.r && a.fresh && !b.fresh)) bestIdx = i;
    }
    var bestItem = got[bestIdx];
    var rest = got.filter(function (_, idx) { return idx !== bestIdx; });
    var title = name ? name + " went fishing." : "A stranger went fishing.";
    var verdict = opts.verdict || "A normal amount of garbage.";
    var rasters = opts.haulImgs || {};

    drawBackdrop(ctx, w, h, bestItem ? bestItem.c.r : 3);
    drawCornerBrand(ctx, 48, 36, "TRY CATCH");

    ctx.save();
    ctx.textBaseline = "top";
    if (fmt === "wide") {
      var tFit = fitText(ctx, title, 1180, function (s) { return uiFont(s, 900, title); }, 64, 38, 1);
      ctx.font = uiFont(tFit.size, 900, title);
      ctx.lineWidth = 10; ctx.strokeStyle = WHITE; ctx.lineJoin = "round";
      ctx.strokeText(title, 360, 28);
      ctx.fillStyle = INK;
      ctx.fillText(title, 360, 28);

      ctx.font = uiFont(24, 800, verdict);
      var vw = ctx.measureText(verdict).width;
      drawShadowSlant(ctx, 360, 108, vw + 56, 46, 10, WHITE, 5, 5, 3);
      ctx.fillStyle = INK; ctx.textBaseline = "middle";
      ctx.fillText(verdict, 388, 132);

      // Right-aligned bait chip at top.
      var bLabel = window.AnBait && AnBait.current ? "Bait: " + AnBait.current.name : "No bait drawn";
      ctx.font = uiFont(24, 800, bLabel);
      var bwEst = ctx.measureText(bLabel).width + (window.AnBait && AnBait.current ? 94 : 46);
      drawBaitBadge(ctx, w - bwEst - 48, 102, 52);

      if (bestItem) drawMiniCard(ctx, 52, 186, 540, 816, bestItem, rasters[bestItem.c.id], true, false);
      var gx = 626, gy = 186, gw = 1246, gh = 816, cols = 3, rows = 3, gap = 22;
      var cw = Math.floor((gw - gap * (cols - 1)) / cols);
      var ch = Math.floor((gh - gap * (rows - 1)) / rows);
      for (var j = 0; j < rest.length; j++) {
        var col = j % cols, row = Math.floor(j / cols);
        drawMiniCard(ctx, gx + col * (cw + gap), gy + row * (ch + gap), cw, ch, rest[j], rasters[rest[j].c.id], false, true);
      }
      ctx.fillStyle = INK; ctx.font = numFont(28, 800); ctx.textAlign = "right"; ctx.textBaseline = "bottom";
      ctx.fillText(SITE, w - 52, h - 22);
      ctx.textAlign = "left";
    } else {
      var utFit = fitText(ctx, title, w - 96, function (s) { return uiFont(s, 900, title); }, 64, 34, 2);
      ctx.font = uiFont(utFit.size, 900, title);
      ctx.lineWidth = 10; ctx.strokeStyle = WHITE; ctx.lineJoin = "round";
      var ty = 104;
      for (var ti = 0; ti < utFit.lines.length; ti++) {
        ctx.strokeText(utFit.lines[ti], 48, ty);
        ctx.fillStyle = INK;
        ctx.fillText(utFit.lines[ti], 48, ty);
        ty += utFit.size * 1.12;
      }
      ctx.font = uiFont(26, 800, verdict);
      var uvFit = fitText(ctx, verdict, w - 160, function (s) { return uiFont(s, 800, verdict); }, 26, 18, 2);
      var uvw = 0;
      for (var uvi = 0; uvi < uvFit.lines.length; uvi++) uvw = Math.max(uvw, ctx.measureText(uvFit.lines[uvi]).width);
      var vbh = 24 + uvFit.lines.length * (uvFit.size * 1.24);
      var vy = ty + 8;
      drawShadowSlant(ctx, 48, vy, uvw + 56, vbh, 12, WHITE, 6, 6, 3);
      ctx.fillStyle = INK; ctx.font = uiFont(uvFit.size, 800, verdict); ctx.textBaseline = "top";
      for (var uvj = 0; uvj < uvFit.lines.length; uvj++) ctx.fillText(uvFit.lines[uvj], 76, vy + 12 + uvj * uvFit.size * 1.24);

      var bestY = vy + vbh + 28;
      var bestH = 520;
      if (bestItem) {
        drawMiniCard(ctx, 48, bestY, w - 96, bestH, bestItem, rasters[bestItem.c.id], true, true);
      }

      var ugx = 48, ugy = bestY + bestH + 28, ugw = w - 96, uCols = 3, uRows = 3, uGap = 20;
      var uBottom = h - 120;
      var ugh = Math.max(540, uBottom - ugy);
      var ucw = Math.floor((ugw - uGap * (uCols - 1)) / uCols);
      var uch = Math.floor((ugh - uGap * (uRows - 1)) / uRows);
      for (var k = 0; k < rest.length; k++) {
        var uc = k % uCols, ur = Math.floor(k / uCols);
        drawMiniCard(ctx, ugx + uc * (ucw + uGap), ugy + ur * (uch + uGap), ucw, uch, rest[k], rasters[rest[k].c.id], false, false);
      }

      drawBaitBadge(ctx, 48, h - 88, 56);
      ctx.fillStyle = INK; ctx.font = numFont(32, 800); ctx.textAlign = "right"; ctx.textBaseline = "middle";
      ctx.fillText(SITE, w - 48, h - 58);
      ctx.textAlign = "left";
    }
  }

  function drawFinPrint(ctx, x, y, w, h) {
    ctx.save();
    ctx.strokeStyle = "#0e6f8c";
    ctx.lineCap = "round";
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.85;
    for (var i = 0; i < 7; i++) {
      var spread = (i - 3) * (h * 0.12);
      ctx.beginPath();
      ctx.moveTo(x, y + h * 0.56 + spread * 0.15);
      ctx.quadraticCurveTo(x + w * 0.45, y + h * 0.35 + spread * 0.72, x + w * (0.94 - Math.abs(i - 3) * 0.06), y + h * 0.5 + spread);
      ctx.stroke();
    }
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.25, y + h * 0.18);
    ctx.quadraticCurveTo(x + w * 0.88, y + h * 0.5, x + w * 0.22, y + h * 0.82);
    ctx.stroke();
    ctx.restore();
  }

  function drawStamp(ctx, cx, cy, w, h, title, tag, angle, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha == null ? 0.94 : alpha;
    roundPath(ctx, -w / 2, -h / 2, w, h, 8);
    ctx.fillStyle = "rgba(255,244,248,0.92)";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#b8295b";
    ctx.stroke();
    roundPath(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 5);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "#b8295b";
    ctx.stroke();
    ctx.fillStyle = "#b8295b";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = numFont(20, 800);
    ctx.fillText(tag, 0, -h * 0.2);
    var fit = fitText(ctx, title, w - 26, function (s) { return uiFont(s, 900, title); }, 19, 13, 2);
    ctx.font = uiFont(fit.size, 900, title);
    var baseY = fit.lines.length === 1 ? h * 0.16 : h * 0.04;
    for (var i = 0; i < fit.lines.length; i++) {
      ctx.fillText(fit.lines[i], 0, baseY + i * (fit.size * 1.12));
    }
    ctx.restore();
  }

  function drawSeal(ctx, cx, cy, rad, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.rotate(-0.18);
    var k = rad / 84;
    ctx.fillStyle = "rgba(16,130,196,0.14)";
    ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#0e6eb0";
    ctx.lineWidth = Math.max(3, 5.5 * k);
    ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = Math.max(1.5, 2.2 * k);
    ctx.setLineDash([7 * k, 6 * k]);
    ctx.beginPath(); ctx.arc(0, 0, rad - 10 * k, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    drawStar(ctx, 0, -rad * 0.44, 9.5 * k, "#0e6eb0", 0);
    ctx.fillStyle = "#0e6eb0";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = numFont(22 * k, 800);
    ctx.fillText("DEPT OF LUCK", 0, -4 * k);
    ctx.font = numFont(15.5 * k, 800);
    ctx.fillText("VERIFIED BY NOBODY", 0, 22 * k);
    ctx.restore();
  }

  function drawStatTile(ctx, x, y, w, h, label, value) {
    ctx.save();
    roundPath(ctx, x + 5, y + 5, w, h, 8);
    ctx.fillStyle = "rgba(22,50,92,0.14)";
    ctx.fill();
    roundPath(ctx, x, y, w, h, 8);
    ctx.fillStyle = WHITE;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = "#3f678e";
    ctx.font = uiFont(19, 800, label);
    ctx.textBaseline = "top";
    ctx.fillText(label.toUpperCase(), x + 18, y + 14);
    var vFit = fitText(ctx, value, w - 34, function (s) { return numFont(s, 800); }, 48, 28, 1);
    ctx.fillStyle = INK;
    ctx.font = numFont(vFit.size, 800);
    ctx.textBaseline = "bottom";
    ctx.fillText(value, x + 18, y + h - 12);
    ctx.restore();
  }

  function drawLicencePoster(canvas, ctx, opts, fmt, name, progress) {
    var p = progress == null ? 1 : Math.max(0, Math.min(1, progress));
    var w = fmt === "wide" ? 1920 : 1080;
    var h = fmt === "wide" ? 1080 : 1920;
    var st = opts.stats || collectStats();
    var displayName = name || "a stranger";
    var licNo = "AFL-" + hash8(displayName + "|" + st.sigSeed);
    var issued = opts.date || todayStr();
    var unlocked = ACHIEVEMENTS.filter(function (a) { return a.test(st); }).slice(0, 6);
    var portrait = opts.portraitImg || null;
    var bait = window.AnBait && AnBait.current;

    drawBackdrop(ctx, w, h, st.bestCard ? st.bestCard.r : 3);

    var cx = fmt === "wide" ? 80 : 54;
    var cy = fmt === "wide" ? 64 : 70;
    var cw = w - cx * 2;
    var ch = h - cy * 2;

    // Outer ID card frame.
    ctx.save();
    roundPath(ctx, cx + 16, cy + 16, cw, ch, 24);
    ctx.fillStyle = INK;
    ctx.fill();
    roundPath(ctx, cx, cy, cw, ch, 24);
    ctx.fillStyle = "#f4fbff";
    ctx.fill();
    ctx.clip();

    // Progressive top-to-bottom reveal while printing.
    if (p < 0.78) {
      var printH = ch * Math.max(0.08, p / 0.78);
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx, cy, cw, printH);
      ctx.clip();
    }

    var headH = fmt === "wide" ? 168 : 226;
    ctx.fillStyle = INK;
    ctx.fillRect(cx, cy, cw, headH);
    ctx.fillStyle = "#1698e8";
    ctx.fillRect(cx, cy + headH - 12, cw, 12);

    ctx.fillStyle = "#95e8ff";
    ctx.font = numFont(fmt === "wide" ? 28 : 28, 800);
    ctx.textBaseline = "top";
    ctx.fillText("SEA OF GARBAGE, DEPARTMENT OF LUCK", cx + 48, cy + 26);

    ctx.fillStyle = WHITE;
    ctx.font = numFont(fmt === "wide" ? 90 : 88, 800);
    ctx.fillText("FISHING LICENCE", cx + 46, cy + 54);

    // Class pill placed right on wide, and on its own row under title on upright so long labels never overlap.
    var classLabel = "CLASS: " + st.rank.toUpperCase();
    ctx.font = numFont(fmt === "wide" ? 34 : 30, 800);
    var clW = ctx.measureText(classLabel).width + 48;
    if (fmt === "wide") {
      slantPath(ctx, cx + cw - clW - 44, cy + 36, clW, 56, 12);
      ctx.fillStyle = SUN;
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.textBaseline = "middle";
      ctx.fillText(classLabel, cx + cw - clW - 20, cy + 65);
      ctx.fillStyle = "#bfefff";
      ctx.font = monoFont(26, 700);
      ctx.textAlign = "right";
      ctx.fillText(licNo, cx + cw - 48, cy + headH - 36);
      ctx.textAlign = "left";
    } else {
      slantPath(ctx, cx + 46, cy + 146, clW, 48, 10);
      ctx.fillStyle = SUN;
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.textBaseline = "middle";
      ctx.fillText(classLabel, cx + 70, cy + 171);
      ctx.fillStyle = "#bfefff";
      ctx.font = monoFont(26, 700);
      ctx.textAlign = "right";
      ctx.fillText(licNo, cx + cw - 44, cy + 171);
      ctx.textAlign = "left";
    }

    var statsList = [
      ["Cards found", G.num(st.unique) + " / " + G.num(G.pool.length)],
      ["Copies caught", G.num(st.copies)],
      ["UR found", G.num(st.urOwned) + " / " + G.num(st.urTotal)],
      ["Diamonds borrowed", G.num(st.taken)],
      ["Bankruptcies", G.num(st.bust)],
      ["Pulls since last UR", G.num(st.p5)]
    ];

    var mrzH = fmt === "wide" ? 116 : 132;
    var mrzY = cy + ch - mrzH;

    if (fmt === "wide") {
      // Portrait + Bait signature column.
      var leftX = cx + 44, leftW = 410, topY = cy + headH + 34;
      roundPath(ctx, leftX, topY, leftW, 430, 14);
      ctx.fillStyle = st.bestCard ? (TIER_STYLE[st.bestCard.r] || TIER_STYLE[1]).bg2 : "#dbe9f2";
      ctx.fill();
      ctx.save();
      ctx.clip();
      if (portrait) {
        if (st.bestCard && st.bestCard.art) drawCover(ctx, portrait, leftX, topY, leftW, 430, 0.08);
        else drawContain(ctx, portrait, leftX + 20, topY + 20, leftW - 40, 390);
      } else {
        ctx.fillStyle = "#5b7d9b";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = numFont(34, 800);
        ctx.fillText("NO CATCH YET", leftX + leftW / 2, topY + 215);
        ctx.textAlign = "left";
      }
      ctx.restore();
      roundPath(ctx, leftX, topY, leftW, 430, 14);
      ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();

      // Bait signature card.
      var sigY = topY + 452, sigH = 158;
      roundPath(ctx, leftX, sigY, leftW, sigH, 12);
      ctx.fillStyle = WHITE; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = "#3f678e";
      ctx.font = numFont(24, 800);
      ctx.textBaseline = "top";
      ctx.fillText("SIGNATURE (LAST BAIT)", leftX + 18, sigY + 12);
      if (bait && bait.sprite) {
        ctx.drawImage(bait.sprite, leftX + 22, sigY + 42, 102, 102);
        ctx.fillStyle = INK;
        var bFit = fitText(ctx, bait.name, leftW - 150, function (s) { return uiFont(s, 800, bait.name); }, 28, 19, 2);
        ctx.font = uiFont(bFit.size, 800, bait.name);
        for (var bi = 0; bi < bFit.lines.length; bi++) ctx.fillText(bFit.lines[bi], leftX + 136, sigY + 62 + bi * bFit.size * 1.18);
      } else {
        ctx.fillStyle = "#6c8ba6";
        ctx.font = uiFont(22, 700, "No bait drawn yet");
        ctx.fillText("No bait drawn yet", leftX + 22, sigY + 78);
      }

      // Identity bar + 3x2 stat grid.
      var rightX = leftX + leftW + 44;
      var rightW = cx + cw - rightX - 44;
      ctx.fillStyle = "#3f678e";
      ctx.font = uiFont(20, 800, "NAME");
      ctx.fillText("NAME", rightX, topY);
      var nmFit = fitText(ctx, displayName, rightW - 260, function (s) { return uiFont(s, 900, displayName); }, 58, 30, 1);
      ctx.fillStyle = INK;
      ctx.font = uiFont(nmFit.size, 900, displayName);
      ctx.fillText(displayName, rightX, topY + 24);
      ctx.textAlign = "right";
      ctx.fillStyle = "#3f678e";
      ctx.font = uiFont(20, 800, "ISSUED");
      ctx.fillText("ISSUED", rightX + rightW, topY);
      ctx.fillStyle = INK;
      ctx.font = monoFont(30, 700);
      ctx.fillText(issued, rightX + rightW, topY + 34);
      ctx.textAlign = "left";

      ctx.strokeStyle = "#bcd8ea";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(rightX, topY + 90); ctx.lineTo(rightX + rightW, topY + 90); ctx.stroke();

      var sCols = 3, sGap = 14, sW = Math.floor((rightW - sGap * 2) / sCols), sH = 98;
      for (var si = 0; si < statsList.length; si++) {
        var sc = si % sCols, sr = Math.floor(si / sCols);
        drawStatTile(ctx, rightX + sc * (sW + sGap), topY + 108 + sr * (sH + 12), sW, sH, statsList[si][0], statsList[si][1]);
      }

      // Achievement stamps occupy their own middle band, leaving the officer and seal row unobstructed below.
      var stY = topY + 334;
      ctx.fillStyle = "#3f678e";
      ctx.font = numFont(24, 800);
      ctx.textBaseline = "top";
      ctx.fillText("ENDORSEMENTS (" + unlocked.length + " SHOWN)", rightX, stY);
      if (unlocked.length) {
        var stW = Math.floor((rightW - 24) / 3);
        for (var ai = 0; ai < unlocked.length; ai++) {
          var ac = ai % 3, ar = Math.floor(ai / 3);
          var sx = rightX + ac * (stW + 12) + stW / 2;
          var sy = stY + 68 + ar * 76;
          var ang = ((ai % 3) - 1) * 0.045 + (ar ? -0.025 : 0.025);
          if (p >= 0.8 + ai * 0.015) drawStamp(ctx, sx, sy, stW - 14, 62, unlocked[ai].name, unlocked[ai].tag, ang, 0.94);
        }
      } else {
        ctx.fillStyle = "#6c8ba6";
        ctx.font = uiFont(22, 700, "Pull a card to earn your first stamp.");
        ctx.fillText("Pull a card to earn your first stamp.", rightX, stY + 46);
      }

      // Officer signature band separated cleanly below the stamps.
      var offY = mrzY - 82;
      ctx.strokeStyle = "#d3e8f6";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(rightX, offY - 14); ctx.lineTo(rightX + rightW - 205, offY - 14); ctx.stroke();
      ctx.fillStyle = "#3f678e";
      ctx.font = numFont(22, 800);
      ctx.fillText("ISSUING OFFICER", rightX, offY);
      ctx.fillStyle = INK;
      ctx.font = uiFont(28, 900, "Branch Fish");
      ctx.fillText("Branch Fish", rightX, offY + 26);
      drawFinPrint(ctx, rightX + 205, offY - 6, 128, 70);
    } else {
      // Upright poster licence layout.
      var ux = cx + 40, uw = cw - 80, uy = cy + headH + 34;
      var pBoxW = Math.floor((uw - 28) * 0.56), sBoxW = uw - 28 - pBoxW, boxH = 380;
      roundPath(ctx, ux, uy, pBoxW, boxH, 16);
      ctx.fillStyle = st.bestCard ? (TIER_STYLE[st.bestCard.r] || TIER_STYLE[1]).bg2 : "#dbe9f2";
      ctx.fill();
      ctx.save();
      ctx.clip();
      if (portrait) {
        if (st.bestCard && st.bestCard.art) drawCover(ctx, portrait, ux, uy, pBoxW, boxH, 0.08);
        else drawContain(ctx, portrait, ux + 16, uy + 16, pBoxW - 32, boxH - 32);
      } else {
        ctx.fillStyle = "#5b7d9b";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = numFont(34, 800);
        ctx.fillText("NO CATCH YET", ux + pBoxW / 2, uy + boxH / 2);
        ctx.textAlign = "left";
      }
      ctx.restore();
      roundPath(ctx, ux, uy, pBoxW, boxH, 16);
      ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();

      var sigX = ux + pBoxW + 28;
      roundPath(ctx, sigX, uy, sBoxW, boxH, 16);
      ctx.fillStyle = WHITE; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = "#3f678e";
      ctx.font = numFont(24, 800);
      ctx.textBaseline = "top";
      ctx.fillText("SIGNATURE", sigX + 22, uy + 18);
      if (bait && bait.sprite) {
        ctx.drawImage(bait.sprite, sigX + (sBoxW - 220) / 2, uy + 56, 220, 220);
        var ubFit = fitText(ctx, bait.name, sBoxW - 36, function (s) { return uiFont(s, 800, bait.name); }, 28, 19, 2);
        ctx.fillStyle = INK;
        ctx.textAlign = "center";
        ctx.font = uiFont(ubFit.size, 800, bait.name);
        for (var ubi = 0; ubi < ubFit.lines.length; ubi++) ctx.fillText(ubFit.lines[ubi], sigX + sBoxW / 2, uy + 292 + ubi * ubFit.size * 1.18);
        ctx.textAlign = "left";
      } else {
        ctx.fillStyle = "#6c8ba6";
        ctx.textAlign = "center";
        ctx.font = uiFont(24, 700, "No bait drawn");
        ctx.fillText("No bait drawn", sigX + sBoxW / 2, uy + 190);
        ctx.textAlign = "left";
      }

      var idY = uy + boxH + 34;
      ctx.fillStyle = "#3f678e"; ctx.font = uiFont(20, 800, "NAME");
      ctx.fillText("NAME", ux, idY);
      var unFit = fitText(ctx, displayName, uw - 240, function (s) { return uiFont(s, 900, displayName); }, 58, 30, 1);
      ctx.fillStyle = INK; ctx.font = uiFont(unFit.size, 900, displayName);
      ctx.fillText(displayName, ux, idY + 24);
      ctx.textAlign = "right";
      ctx.fillStyle = "#3f678e"; ctx.font = uiFont(20, 800, "ISSUED");
      ctx.fillText("ISSUED", ux + uw, idY);
      ctx.fillStyle = INK; ctx.font = monoFont(26, 700);
      ctx.fillText(issued, ux + uw, idY + 34);
      ctx.textAlign = "left";

      var sgY = idY + 106, sgW = Math.floor((uw - 20) / 2), sgH = 112;
      for (var usi = 0; usi < statsList.length; usi++) {
        var uc = usi % 2, ur = Math.floor(usi / 2);
        drawStatTile(ctx, ux + uc * (sgW + 20), sgY + ur * (sgH + 18), sgW, sgH, statsList[usi][0], statsList[usi][1]);
      }

      var ustY = sgY + 3 * (sgH + 18) + 26;
      ctx.fillStyle = "#3f678e"; ctx.font = numFont(28, 800);
      ctx.fillText("ENDORSEMENTS (" + unlocked.length + " SHOWN)", ux, ustY);
      if (unlocked.length) {
        var ustW = Math.floor((uw - 20) / 3);
        for (var uai = 0; uai < unlocked.length; uai++) {
          var uac = uai % 3, uar = Math.floor(uai / 3);
          var usx = ux + uac * (ustW + 10) + ustW / 2;
          var usy = ustY + 86 + uar * 116;
          if (p >= 0.8 + uai * 0.015) drawStamp(ctx, usx, usy, ustW - 14, 96, unlocked[uai].name, unlocked[uai].tag, ((uai % 3) - 1) * 0.06, 0.94);
        }
      } else {
        ctx.fillStyle = "#6c8ba6"; ctx.font = uiFont(24, 700, "Pull a card to earn your first stamp.");
        ctx.fillText("Pull a card to earn your first stamp.", ux, ustY + 54);
      }

      var uOffY = mrzY - 122;
      ctx.fillStyle = "#3f678e"; ctx.font = numFont(26, 800);
      ctx.fillText("ISSUING OFFICER", ux, uOffY);
      ctx.fillStyle = INK; ctx.font = uiFont(34, 900, "Branch Fish");
      ctx.fillText("Branch Fish", ux, uOffY + 32);
      drawFinPrint(ctx, ux + 240, uOffY - 4, 150, 86);
    }

    // Passport machine readable zone at the bottom.
    ctx.fillStyle = "#e8f4fc";
    ctx.fillRect(cx, mrzY, cw, mrzH);
    ctx.fillStyle = INK;
    ctx.fillRect(cx, mrzY, cw, 3);
    var mName = mrzName(displayName);
    var rawLine1 = ("P<AFL<<" + mName + "<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<").slice(0, fmt === "wide" ? 64 : 38);
    var rawLine2 = (licNo.replace("-", "") + "AFL" + issued.replace(/-/g, "").slice(2) + "C" + String(st.unique).padStart(4, "0") + "<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<").slice(0, fmt === "wide" ? 64 : 38);
    ctx.fillStyle = "#12304f";
    ctx.font = monoFont(fmt === "wide" ? 31 : 29, 700);
    ctx.textBaseline = "middle";
    ctx.fillText(rawLine1, cx + 44, mrzY + mrzH * 0.34);
    ctx.fillText(rawLine2, cx + 44, mrzY + mrzH * 0.72);

    if (p < 0.78) {
      ctx.restore();
      // Print head bar sweeping downward during animation.
      var barY = cy + ch * Math.max(0.08, p / 0.78);
      ctx.fillStyle = "rgba(22,152,232,0.85)";
      ctx.fillRect(cx, barY - 4, cw, 8);
    }

    // Official Department Seal slams near the end of the animation.
    if (p >= 0.88) {
      var sealK = Math.min(1, (p - 0.88) / 0.12);
      var sealScale = sealK < 1 ? 1.5 - 0.5 * sealK : 1;
      drawSeal(ctx, fmt === "wide" ? cx + cw - 126 : cx + cw - 135, fmt === "wide" ? mrzY - 62 : mrzY - 122, fmt === "wide" ? 58 : 80, sealScale);
    }

    ctx.restore();

    ctx.save();
    roundPath(ctx, cx, cy, cw, ch, 24);
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }

  // Build #share dialog DOM once.
  var dialog = document.createElement("dialog");
  dialog.className = "share";
  dialog.id = "share";
  dialog.setAttribute("aria-labelledby", "shareTitle");
  dialog.innerHTML =
    '<header class="share-head">' +
      '<div class="share-title-wrap"><span class="share-kicker" id="shareKicker">POSTER</span><h2 id="shareTitle">Save picture</h2></div>' +
      '<button type="button" class="share-close" id="shareClose" aria-label="Close share dialog">Close</button>' +
    "</header>" +
    '<div class="share-body">' +
      '<div class="share-preview-col">' +
        '<div class="share-frame" id="shareFrame">' +
          '<canvas class="share-canvas" id="shareCanvas" width="1" height="1" role="img" aria-label="Picture preview"></canvas>' +
        "</div>" +
        '<p class="share-frame-note" id="shareFrameNote"></p>' +
      "</div>" +
      '<div class="share-controls">' +
        '<div>' +
          '<span class="share-field-label">Format</span>' +
          '<div class="share-fmt-row" role="group" aria-label="Picture format">' +
            '<button type="button" class="share-fmt" data-fmt="upright" aria-pressed="true">Upright 1080x1920</button>' +
            '<button type="button" class="share-fmt" data-fmt="wide" aria-pressed="false">Wide 1920x1080</button>' +
          "</div>" +
        "</div>" +
        '<div>' +
          '<label class="share-field-label" for="shareName"><span>Your name</span><span class="share-count" id="shareNameCount">0 / 16</span></label>' +
          '<input type="text" id="shareName" class="share-name-input" placeholder="a stranger" autocomplete="off" spellcheck="false" maxlength="48">' +
          '<p class="share-name-hint">Saved only on this device. Leave blank for a stranger.</p>' +
        "</div>" +
        '<div class="share-actions" id="shareActions">' +
          '<button type="button" class="share-btn" id="shareSave">Save</button>' +
          '<button type="button" class="share-btn share-btn-share" id="shareNative" hidden>Share</button>' +
        "</div>" +
        '<p class="share-msg" id="shareMsg" role="status" aria-live="polite"></p>' +
        '<section class="share-ach" aria-labelledby="shareAchTitle">' +
          '<div class="share-ach-head"><h3 id="shareAchTitle">Achievements</h3><span class="share-ach-count" id="shareAchCount">0 / 15</span></div>' +
          '<ul class="share-ach-list" id="shareAchList"></ul>' +
        "</section>" +
      "</div>" +
    "</div>" +
    '<div class="share-save-view" id="shareSaveView" hidden role="dialog" aria-label="Save picture to Photos">' +
      '<p class="share-save-tip">Hold the picture, then choose Save to Photos.</p>' +
      '<img class="share-save-img" id="shareSaveImg" alt="Finished picture ready to save">' +
      '<button type="button" class="share-save-close" id="shareSaveClose">Close</button>' +
    "</div>";
  document.body.appendChild(dialog);

  var shareTitle = dialog.querySelector("#shareTitle");
  var shareKicker = dialog.querySelector("#shareKicker");
  var shareClose = dialog.querySelector("#shareClose");
  var shareFrame = dialog.querySelector("#shareFrame");
  var shareCanvas = dialog.querySelector("#shareCanvas");
  var shareFrameNote = dialog.querySelector("#shareFrameNote");
  var fmtBtns = dialog.querySelectorAll("[data-fmt]");
  var nameInput = dialog.querySelector("#shareName");
  var nameCount = dialog.querySelector("#shareNameCount");
  var actionsEl = dialog.querySelector("#shareActions");
  var btnSave = dialog.querySelector("#shareSave");
  var btnNative = dialog.querySelector("#shareNative");
  var shareMsg = dialog.querySelector("#shareMsg");
  var achCount = dialog.querySelector("#shareAchCount");
  var achList = dialog.querySelector("#shareAchList");
  var saveView = dialog.querySelector("#shareSaveView");
  var saveViewImg = dialog.querySelector("#shareSaveImg");
  var saveViewClose = dialog.querySelector("#shareSaveClose");

  // Allow long-press and right-click on the finished picture in the save view only.
  ["contextmenu", "auxclick", "selectstart"].forEach(function (evName) {
    saveViewImg.addEventListener(evName, function (e) { e.stopPropagation(); });
  });

  var curOpts = null;
  var curFmt = "upright";
  var curName = loadName();
  var opener = null;
  var isOpen = false;
  var composing = false;
  var drawRaf = 0;
  var bakeTimer = 0;
  var bakeVersion = 0;
  var bakedBlob = null;
  var saveViewUrl = "";
  var printRaf = 0, printVoice = null;
  var printStart = 0;
  var printDone = true;
  var printTick = 0;
  var stamped = false;
  var sealed = false;
  var savingLock = false;
  var activeCanShare = false;
  var openToken = 0;
  var fontPromise = null;

  function setMsg(text, isErr) {
    shareMsg.textContent = text || "";
    shareMsg.classList.toggle("is-err", !!isErr);
  }

  function fileName() {
    if (!curOpts) return "try-catch.png";
    if (curOpts.mode === "licence") return "try-catch-licence.png";
    if (curOpts.mode === "haul") return "try-catch-haul.png";
    return "try-catch-" + slug(curOpts.card && curOpts.card.t) + "-" + curFmt + ".png";
  }

  function syncFmtUI() {
    for (var i = 0; i < fmtBtns.length; i++) {
      fmtBtns[i].setAttribute("aria-pressed", fmtBtns[i].getAttribute("data-fmt") === curFmt ? "true" : "false");
    }
  }

  function renderAchievements(st) {
    var got = 0;
    achList.textContent = "";
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      var a = ACHIEVEMENTS[i];
      var on = !!a.test(st);
      if (on) got++;
      var li = document.createElement("li");
      li.className = "share-ach-item " + (on ? "is-on" : "is-off");
      var left = document.createElement("strong");
      left.textContent = a.name;
      li.appendChild(left);
      if (on) {
        var badge = document.createElement("em");
        badge.className = "share-ach-badge";
        badge.textContent = a.tag;
        li.appendChild(badge);
      } else {
        var hint = document.createElement("span");
        hint.textContent = a.hint;
        li.appendChild(hint);
      }
      achList.appendChild(li);
    }
    achCount.textContent = got + " / " + ACHIEVEMENTS.length;
  }

  function closeSaveView() {
    saveView.hidden = true;
    saveViewImg.removeAttribute("src");
    if (saveViewUrl) {
      URL.revokeObjectURL(saveViewUrl);
      saveViewUrl = "";
    }
  }

  function openSaveView(blob) {
    closeSaveView();
    saveViewUrl = URL.createObjectURL(blob);
    saveViewImg.src = saveViewUrl;
    saveView.hidden = false;
    saveViewClose.focus({ preventScroll: true });
  }

  function checkCanShare(blob) {
    try {
      if (!navigator.canShare || typeof File !== "function") return false;
      var f = new File([blob || new Uint8Array([0])], fileName(), { type: "image/png" });
      return !!navigator.canShare({ files: [f] });
    } catch (e) {
      return false;
    }
  }

  function updateShareButton(blob) {
    activeCanShare = checkCanShare(blob);
    btnNative.hidden = !activeCanShare;
    actionsEl.classList.toggle("has-native", activeCanShare);
  }

  function paintNow(progress) {
    if (!curOpts || !isOpen) return;
    var w = curFmt === "wide" ? 1920 : 1080;
    var h = curFmt === "wide" ? 1080 : 1920;
    if (shareCanvas.width !== w || shareCanvas.height !== h) {
      shareCanvas.width = w;
      shareCanvas.height = h;
    }
    var ctx = shareCanvas.getContext("2d");
    if (curOpts.mode === "licence") {
      drawLicencePoster(shareCanvas, ctx, curOpts, curFmt, curName, progress);
    } else if (curOpts.mode === "haul") {
      drawHaulPoster(shareCanvas, ctx, curOpts, curFmt, curName);
    } else {
      drawCardPoster(shareCanvas, ctx, curOpts, curFmt, curName);
    }
  }

  // Bake PNG ahead of time 250 ms after the last change so Save and Share run inside the tap.
  function encodeNow() {
    bakeTimer = 0;
    if (!isOpen || !curOpts) return;
    var v = bakeVersion;
    var targetCanvas = shareCanvas;
    if (curOpts.mode === "licence" && !printDone) {
      // Export the finished licence even while the preview is still printing.
      targetCanvas = document.createElement("canvas");
      targetCanvas.width = shareCanvas.width;
      targetCanvas.height = shareCanvas.height;
      drawLicencePoster(targetCanvas, targetCanvas.getContext("2d"), curOpts, curFmt, curName, 1);
    }
    try {
      targetCanvas.toBlob(function (rawBlob) {
        if (targetCanvas !== shareCanvas) { targetCanvas.width = 1; targetCanvas.height = 1; }
        if (!rawBlob || v !== bakeVersion || !isOpen) return;
        tagPng(rawBlob).then(function (tagged) {
          if (v !== bakeVersion || !isOpen) return;
          bakedBlob = tagged;
          updateShareButton(tagged);
        });
      }, "image/png");
    } catch (e) {
      if (targetCanvas !== shareCanvas) { targetCanvas.width = 1; targetCanvas.height = 1; }
      bakedBlob = null;
    }
  }

  function scheduleBake() {
    bakeVersion++;
    bakedBlob = null;
    clearTimeout(bakeTimer);
    bakeTimer = setTimeout(encodeNow, 250);
  }

  function withBlob(fn) {
    if (bakedBlob) { fn(bakedBlob); return; }
    var targetCanvas = shareCanvas;
    if (curOpts && curOpts.mode === "licence" && !printDone) {
      targetCanvas = document.createElement("canvas");
      targetCanvas.width = curFmt === "wide" ? 1920 : 1080;
      targetCanvas.height = curFmt === "wide" ? 1080 : 1920;
      drawLicencePoster(targetCanvas, targetCanvas.getContext("2d"), curOpts, curFmt, curName, 1);
    }
    try {
      targetCanvas.toBlob(function (rawBlob) {
        if (targetCanvas !== shareCanvas) { targetCanvas.width = 1; targetCanvas.height = 1; }
        if (!rawBlob) { fn(null); return; }
        tagPng(rawBlob).then(fn);
      }, "image/png");
    } catch (e) {
      if (targetCanvas !== shareCanvas) { targetCanvas.width = 1; targetCanvas.height = 1; }
      fn(null);
    }
  }

  function stopPrint() {
    if (printVoice) printVoice.stop(.08);
    printVoice = null;
    if (printRaf) { cancelAnimationFrame(printRaf); printRaf = 0; }
    shareFrame.classList.remove("is-printing", "is-shaking");
  }

  function finishPrint() {
    if (printDone) return;
    stopPrint();
    if (!sealed) { sealed = true; G.play("seal", 0.70, { delay: 0.08 }); }
    printDone = true;
    shareFrameNote.textContent = "Ready to save.";
    paintNow(1);
    scheduleBake();
  }

  function startLicencePrint() {
    stopPrint();
    if (G.calm.matches) {
      printDone = true;
      shareFrameNote.textContent = "Ready to save.";
      paintNow(1);
      scheduleBake();
      return;
    }
    printDone = false;
    printStart = performance.now();
    printVoice = G.play("print", 0.70);
    printTick = 0;
    stamped = false;
    sealed = false;
    shareFrame.classList.add("is-printing");
    shareFrameNote.textContent = "Printing licence. Tap the picture to finish now.";
    function step(now) {
      if (!isOpen || !curOpts || curOpts.mode !== "licence") return;
      var p = Math.min(1, (now - printStart) / 2500);
      paintNow(p);
      if (p < 0.78 && now - printTick > 145) {
        printTick = now;

      }
      if (!stamped && p >= 0.8) {
        stamped = true;

        shareFrame.classList.remove("is-shaking");
        void shareFrame.offsetWidth;
        shareFrame.classList.add("is-shaking");
      }
      if (!sealed && p >= 0.88) {
        sealed = true;
        G.play("seal", 0.70);
      }
      if (p < 1) {
        printRaf = requestAnimationFrame(step);
      } else {
        finishPrint();
      }
    }
    printRaf = requestAnimationFrame(step);
    scheduleBake();
  }

  function loadFontsOnce() {
    if (fontPromise) return fontPromise;
    if (!document.fonts || !document.fonts.load) return (fontPromise = Promise.resolve());
    fontPromise = Promise.all([
      document.fonts.load('italic 800 48px "Barlow Condensed"').catch(function () {}),
      document.fonts.load('italic 700 48px "Barlow Condensed"').catch(function () {}),
      document.fonts.load('800 48px "M PLUS 1p"').catch(function () {}),
      document.fonts.load('900 48px "M PLUS 1p"').catch(function () {})
    ]).then(function () { return document.fonts.ready; }).catch(function () {});
    return fontPromise;
  }

  function redraw() {
    drawRaf = 0;
    if (!isOpen || !curOpts) return;
    paintNow(curOpts.mode === "licence" && !printDone ? Math.min(1, (performance.now() - printStart) / 2500) : 1);
    scheduleBake();
  }
  function queueRedraw() {
    if (!drawRaf) drawRaf = requestAnimationFrame(redraw);
  }

  function preloadAssets(opts, fmt) {
    if (opts.mode === "licence") {
      var bc = opts.stats.bestCard;
      return bc ? loadCardRaster(bc, false, "").then(function (img) { opts.portraitImg = img; }) : Promise.resolve();
    }
    if (opts.mode === "haul") {
      var imgs = {};
      var list = opts.got || [];
      var bestId = list.length ? list[0].c.id : "";
      var bestRank = -1;
      for (var bi = 0; bi < list.length; bi++) {
        if (list[bi].c.r > bestRank) { bestRank = list[bi].c.r; bestId = list[bi].c.id; }
      }
      return Promise.all(list.map(function (item) {
        return loadCardRaster(item.c, item.c.id !== bestId && !item.c.art, "").then(function (img) {
          if (img) imgs[item.c.id] = img;
        });
      })).then(function () { opts.haulImgs = imgs; });
    }
    return loadCardRaster(opts.card, false, fmt).then(function (img) { opts.artImg = img; });
  }

  function downloadBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.download = name;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    if (isTouch) setMsg("Saved " + name + ". If your phone did not save it, try Share or press and hold the picture.", false);
    else setMsg("Saved " + name + ".", false);
  }

  function handleSave() {
    if (savingLock || !isOpen) return;
    savingLock = true;
    setTimeout(function () { savingLock = false; }, 350);
    G.play("shutter", 0.70);
    withBlob(function (blob) {
      if (!isOpen) return;
      if (!blob) { setMsg("Could not create the picture. Try again in a moment.", true); return; }
      if (isIOS) {
        openSaveView(blob);
        return;
      }
      downloadBlob(blob, fileName());
    });
  }

  function handleShare() {
    if (savingLock || !isOpen) return;
    savingLock = true;
    setTimeout(function () { savingLock = false; }, 350);
    withBlob(function (blob) {
      if (!isOpen) return;
      if (!blob) { setMsg("Could not create the picture. Try again in a moment.", true); return; }
      var name = fileName();
      if (navigator.canShare && typeof File === "function") {
        var file = new File([blob], name, { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({
            title: "Try Catch",
            text: curOpts.mode === "licence" ? "My Fishing Licence" : curOpts.mode === "haul" ? "My ten-pull haul" : curOpts.card.t,
            files: [file]
          }).then(function () {
            if (isOpen) { G.play("send", 0.70); setMsg("Shared " + name + ".", false); }
          }).catch(function (err) {
            if (!isOpen) return;
            if (err && err.name === "AbortError") return;
            downloadBlob(blob, name);
          });
          return;
        }
      }
      downloadBlob(blob, name);
    });
  }

  function applyName() {
    var rawChars = Array.from(nameInput.value.normalize("NFC"));
    if (rawChars.length > NAME_MAX) nameInput.value = rawChars.slice(0, NAME_MAX).join("");
    curName = cleanName(nameInput.value);
    saveName(curName);
    nameCount.textContent = Array.from(curName).length + " / " + NAME_MAX;
    queueRedraw();
  }

  function open(opts) {
    if (!opts) return;
    var mode = opts.mode || "card";
    if (mode === "haul" && (!opts.got || opts.got.length === 1)) {
      var solo = opts.got && opts.got[0];
      if (!solo) return;
      mode = "card";
      opts = { mode: "card", card: solo.c, copies: solo.n, urPull: solo.urPull };
    }
    opener = document.activeElement;
    curOpts = {
      mode: mode,
      card: opts.card || null,
      copies: opts.copies,
      urPull: opts.urPull,
      got: opts.got || null,
      verdict: opts.verdict || "",
      stats: collectStats(),
      date: todayStr(),
      artImg: null,
      portraitImg: null,
      haulImgs: null
    };
    curFmt = mode === "licence" ? "wide" : "upright";
    curName = loadName();
    nameInput.value = curName;
    nameCount.textContent = Array.from(curName).length + " / " + NAME_MAX;
    shareTitle.textContent = mode === "licence" ? "Fishing Licence" : mode === "haul" ? "Your haul" : (curOpts.card ? curOpts.card.t : "Card poster");
    shareKicker.textContent = mode === "licence" ? "LICENCE" : mode === "haul" ? "HAUL" : "CARD";
    shareFrameNote.textContent = mode === "licence" ? "" : "Ready to save.";
    setMsg("", false);
    syncFmtUI();
    renderAchievements(curOpts.stats);
    updateShareButton(null);
    isOpen = true;
    bakedBlob = null;
    closeSaveView();
    if (!dialog.open) {
      G.play("frame", 0.70);
      dialog.showModal();
    }
    shareCanvas.setAttribute("aria-label", shareTitle.textContent + " preview");
    var myToken = ++openToken;
    paintNow(mode === "licence" ? 0.1 : 1);
    preloadAssets(curOpts, curFmt).then(function () {
      if (!isOpen || myToken !== openToken) return;
      if (curOpts.mode === "licence") startLicencePrint();
      else { paintNow(1); scheduleBake(); }
    });
    loadFontsOnce().then(function () {
      if (!isOpen || !curOpts || myToken !== openToken) return;
      if (curOpts.mode === "licence" && !printDone) return;
      queueRedraw();
    });
    shareClose.focus({ preventScroll: true });
  }

  function release() {
    isOpen = false;
    openToken++;
    stopPrint();
    cancelAnimationFrame(drawRaf);
    drawRaf = 0;
    clearTimeout(bakeTimer);
    bakeTimer = 0;
    bakeVersion++;
    bakedBlob = null;
    closeSaveView();
    clearImgCache();
    shareCanvas.width = 1;
    shareCanvas.height = 1;
    curOpts = null;
    if (opener && opener.focus) {
      try { opener.focus({ preventScroll: true }); } catch (e) { /* opener may have detached */ }
    }
    opener = null;
  }

  function close() {
    if (!dialog.open) return;
    G.play("close", 0.55);
    dialog.close();
  }

  shareClose.addEventListener("click", close);
  saveViewClose.addEventListener("click", closeSaveView);
  dialog.addEventListener("close", release);
  dialog.addEventListener("click", function (e) {
    if (e.target === dialog) close();
    else if (e.target === saveView) closeSaveView();
  });
  dialog.addEventListener("cancel", function (e) {
    if (!saveView.hidden) {
      e.preventDefault();
      closeSaveView();
      return;
    }
    G.play("close", 0.55);
  });

  shareCanvas.addEventListener("click", function () {
    if (curOpts && curOpts.mode === "licence" && !printDone) finishPrint();
  });
  shareCanvas.tabIndex = 0;
  shareCanvas.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && curOpts && curOpts.mode === "licence" && !printDone) {
      e.preventDefault();
      finishPrint();
    }
  });

  for (var fi = 0; fi < fmtBtns.length; fi++) {
    fmtBtns[fi].addEventListener("click", function () {
      var nextFmt = this.getAttribute("data-fmt");
      if (nextFmt === curFmt || !curOpts) return;
      curFmt = nextFmt;
      G.play("filter", 0.55);
      syncFmtUI();
      shareFrameNote.textContent = curOpts.mode === "licence" && !printDone
        ? "Printing licence. Tap the picture to finish now."
        : "Ready to save.";
      if (curOpts.mode === "card" && curOpts.card && curOpts.card.scene === 1) {
        loadCardRaster(curOpts.card, false, curFmt).then(function (img) {
          if (!isOpen || !curOpts) return;
          curOpts.artImg = img;
          queueRedraw();
        });
      } else {
        queueRedraw();
      }
    });
  }

  nameInput.addEventListener("compositionstart", function () { composing = true; });
  nameInput.addEventListener("compositionend", function () { composing = false; applyName(); });
  nameInput.addEventListener("input", function () { if (!composing) applyName(); });
  nameInput.addEventListener("keydown", function (e) {
    e.stopPropagation();
    if (e.key === "Enter") nameInput.blur();
  });
  nameInput.addEventListener("keyup", function (e) { e.stopPropagation(); });

  btnSave.addEventListener("click", handleSave);
  btnNative.addEventListener("click", handleShare);

  window.AnShare = {
    open: open,
    close: close,
    isOpen: function () { return isOpen; },
    achievements: function () {
      var st = collectStats();
      return ACHIEVEMENTS.map(function (a) { return { id: a.id, name: a.name, hint: a.hint, unlocked: !!a.test(st) }; });
    },
    cleanName: cleanName,
    tagPng: tagPng
  };
})();
