// Draw-your-own-bait scene between Pull and the dive.
(function () {
  "use strict";
  var INK = "#16325c";
  var WET = "#3064aa";
  var calm = matchMedia("(prefers-reduced-motion: reduce)");

  // Sixteen flat bait colours with hue-shifted darker shadow tones.
  var COLOURS = [
    ["Overfit Orange", "#ff8a3d", "#d94f30"],
    ["Bias Blue", "#3f8cff", "#3852d6"],
    ["Residual Red", "#f2545b", "#c42e5a"],
    ["Variance Violet", "#9a7bff", "#6c48db"],
    ["Token Teal", "#17b8b0", "#137ea8"],
    ["Epoch Indigo", "#4a56d8", "#5035b5"],
    ["Batch Beige", "#e2c69a", "#c79a6b"],
    ["Dropout Mint", "#9be8cf", "#52bfa9"],
    ["Null Pink", "#ff8fb8", "#db4f92"],
    ["Gradient Green", "#35c98a", "#179680"],
    ["Outlier Lime", "#b5e033", "#6db526"],
    ["Sample Salmon", "#ff9d85", "#e06163"],
    ["Kernel Corn", "#ffcf3f", "#e69022"],
    ["Sigmoid Sky", "#63cdf5", "#2d90d9"],
    ["Logit Lilac", "#cfa4f2", "#9d68d6"],
    ["Tensor Tomato", "#e8412f", "#bd2446"]
  ];

  // Eight hidden doodles for the fast Any bait button.
  var DOODLES = [
    // fish
    [[[0.2, 0.52], [0.36, 0.34], [0.58, 0.36], [0.7, 0.5], [0.84, 0.34], [0.84, 0.68], [0.7, 0.5], [0.56, 0.66], [0.36, 0.68], [0.2, 0.52]], [[0.34, 0.46], [0.35, 0.46]]],
    // star
    [[[0.5, 0.16], [0.6, 0.4], [0.86, 0.42], [0.66, 0.58], [0.72, 0.84], [0.5, 0.68], [0.28, 0.84], [0.34, 0.58], [0.14, 0.42], [0.4, 0.4], [0.5, 0.16]]],
    // cat
    [[[0.3, 0.72], [0.26, 0.44], [0.32, 0.22], [0.44, 0.36], [0.56, 0.36], [0.68, 0.22], [0.74, 0.44], [0.7, 0.72], [0.5, 0.8], [0.3, 0.72]], [[0.42, 0.52], [0.43, 0.52]], [[0.58, 0.52], [0.59, 0.52]], [[0.46, 0.62], [0.5, 0.65], [0.54, 0.62]]],
    // cup
    [[[0.28, 0.34], [0.66, 0.34], [0.62, 0.76], [0.32, 0.76], [0.28, 0.34]], [[0.66, 0.42], [0.8, 0.44], [0.8, 0.62], [0.64, 0.64]], [[0.38, 0.24], [0.4, 0.16]], [[0.52, 0.24], [0.54, 0.16]]],
    // house
    [[[0.22, 0.48], [0.5, 0.22], [0.78, 0.48], [0.22, 0.48]], [[0.28, 0.48], [0.28, 0.78], [0.72, 0.78], [0.72, 0.48]], [[0.44, 0.78], [0.44, 0.58], [0.56, 0.58], [0.56, 0.78]]],
    // spiral
    [(function () { var a = [], i; for (i = 0; i <= 42; i++) { var t = i / 42, an = t * Math.PI * 5.2, r = 0.04 + t * 0.34; a.push([0.5 + Math.cos(an) * r, 0.5 + Math.sin(an) * r]); } return a; })()],
    // shoe
    [[[0.3, 0.26], [0.48, 0.26], [0.48, 0.54], [0.76, 0.6], [0.78, 0.74], [0.26, 0.74], [0.3, 0.26]], [[0.48, 0.4], [0.56, 0.4]], [[0.48, 0.48], [0.58, 0.48]]],
    // question mark
    [[[0.34, 0.34], [0.38, 0.2], [0.54, 0.18], [0.66, 0.28], [0.64, 0.44], [0.5, 0.52], [0.5, 0.64]], [[0.5, 0.78], [0.51, 0.78]]]
  ];

  // Dry quality lines driven by real stroke metrics.
  var Q_EMPTY = [
    "You drew nothing. Minimalism.",
    "Blank canvas. Confidence move."
  ];
  var Q_DOT = [
    "One dot. A tiny ambition.",
    "A single speck. The fish will squint."
  ];
  var Q_CIRCLE = [
    "This is a circle. You did our job.",
    "Already round. Management approves."
  ];
  var Q_STRAIGHT = [
    "Very straight. A worm, maybe.",
    "Bold stick. The sea respects geometry."
  ];
  var Q_DENSE = [
    "That covers the whole sheet. Ambitious.",
    "Generous ink budget. We are squashing it anyway."
  ];
  var Q_MULTI = [
    "Several strokes. Very sculptural.",
    "Detailed work. Shame about the squash."
  ];
  var Q_FEW = [
    "Two strokes. Efficient.",
    "Is that a fish? Bold, for bait."
  ];
  var Q_ANY = [
    "The sea has seen worse.",
    "Looks legally distinct from lunch.",
    "Approved for immediate rounding.",
    "Unreadable. So are most fish."
  ];

  var PENCIL_SVG =
    '<svg viewBox="0 0 170 26" aria-hidden="true">' +
    '<path d="M2 13L26 4v18Z" fill="#f5d8b2" stroke="#16325c" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M2 13L11 9.6v6.8Z" fill="#16325c"/>' +
    '<rect x="26" y="4" width="114" height="18" fill="#ffd34d" stroke="#16325c" stroke-width="2.2"/>' +
    '<path d="M26 10h114M26 16h114" stroke="#e39a00" stroke-width="1.5"/>' +
    '<rect x="140" y="4" width="12" height="18" fill="#dbe6ef" stroke="#16325c" stroke-width="2.2"/>' +
    '<path d="M152 4h11a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5h-11Z" fill="#ff8fb8" stroke="#16325c" stroke-width="2.2"/>' +
    '</svg>';

  var host = null, fxCanvas = null, fxCtx = null, sheet = null, field = null, canvas = null, ctx = null;
  var qualityEl = null, qtyEl = null, serialEl = null, resultEl = null, stampEl = null;
  var cNameEl = null, cSubEl = null, cNoteEl = null, cSwatchEl = null, pencilEl = null;
  var clearBtn = null, anyBtn = null, castBtn = null, liveEl = null;

  var openFlag = false, phase = "idle", speedMul = 1, activePtr = null;
  var strokes = [], curStroke = null, lastColourIdx = -1, lastDoodleIdx = -1, lastLine = "";
  var wetTimer = 0, animRaf = 0, drawRaf = 0, inkPending = false;
  var crumbs = [], lastInkTime = 0, lastPtr = null;
  var dpr = 1, fieldSize = 320, current = null, activeResolve = null, aliveFn = null;
  var phaseClock = 0, lastTick = 0, autoTimer = 0, peelSeed = 0;
  var pullCount = 1, lastEndNorm = [0.5, 0.5];
  var baseInkSprite = null, miniCanvas = null;
  var pencilVoice = null, pencilIdle = 0, sceneVoices = [], castVoice = null, paperVoice = null, scribbleVoice = null, soundFactor = 1;
  var baitDucked = false;

  function play(name, vol, opt) {
    return window.AnSound ? AnSound.play(name, vol, opt) : null;
  }
  // The graphite source follows movement and fades when the hand rests.
  function pencilMove(distance, elapsed) {
    if (distance < .25) return;
    var speed = distance / Math.max(8, elapsed);
    var level = clamp(.18 + speed * .24, .20, .82), rate = clamp(.75 + speed * .24, .75, 1.35);
    if (!pencilVoice || !pencilVoice.level(level)) pencilVoice = play("pencil", 0, { loop: true });
    if (pencilVoice) { pencilVoice.rate(rate); pencilVoice.level(level); }
    clearTimeout(pencilIdle);
    pencilIdle = setTimeout(function () { if (pencilVoice) pencilVoice.level(0); }, 75);
  }
  function stopPencil() {
    clearTimeout(pencilIdle);
    if (pencilVoice) pencilVoice.stop(.04);
    pencilVoice = null;
  }
  // Animation speed changes pitch only slightly and shortens the remaining sound.
  function scenePlay(name, vol, options) {
    var lengths = { peel: .3, bend: .5, squash: .55, paint: .5, round: .35, "hook-in": .4, "hook-catch": .25, cast: .7, "cast-ten": .9 };
    var opts = Object.assign({}, options || {});
    opts.rate = Math.min(1.35, soundFactor * speedMul);
    if (speedMul > 1) opts.duration = Math.min(opts.duration || Infinity, (lengths[name] - (opts.offset || 0)) / (soundFactor * speedMul));
    var voice = play(name, vol, opts);
    if (voice && name !== "cast" && name !== "cast-ten") sceneVoices.push(voice);
    return voice;
  }
  function shortenSceneSounds() {
    sceneVoices.forEach(function (v) { v.rate(1.35); v.stop(.08); });
    sceneVoices = [];
    if (castVoice) { castVoice.rate(1.35); castVoice.stop(.08); }
  }
  function stopSceneSounds() {
    sceneVoices.forEach(function (v) { v.stop(.04); });
    sceneVoices = [];
  }
  function leaveBaitMusic() {
    if (!window.AnSound) return;
    if (baitDucked) { baitDucked = false; AnSound.duck(false); }
    AnSound.tune("home");
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function outCubic(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }
  function inCubic(t) { var k = clamp(t, 0, 1); return k * k * k; }
  function outBack(t) { var k = clamp(t, 0, 1) - 1; return 1 + 2.5 * k * k * k + 1.5 * k * k; }

  function pickNoRepeat(arr) {
    var i, tries = 0;
    do { i = Math.floor(Math.random() * arr.length); tries++; } while (arr[i] === lastLine && tries < 8);
    lastLine = arr[i];
    return arr[i];
  }

  function pickColour() {
    var i;
    do { i = Math.floor(Math.random() * COLOURS.length); } while (i === lastColourIdx);
    lastColourIdx = i;
    return COLOURS[i];
  }

  function ensureDom() {
    host = document.getElementById("bait");
    if (!host || sheet) return;
    host.innerHTML =
      '<canvas class="bait-fx" id="baitFx" aria-hidden="true"></canvas>' +
      '<div class="bait-sheet" id="baitSheet" role="region" aria-label="Bait order form">' +
        '<div class="bait-holes" aria-hidden="true"><i></i><i></i><i></i></div>' +
        '<div class="bait-top">' +
          '<div class="bait-kicker-wrap"><span class="bait-kicker">BAIT ORDER FORM</span><span class="bait-serial" id="baitSerial">#01-B</span></div>' +
        '</div>' +
        '<div class="bait-head-row">' +
          '<h2 class="bait-title">Draw your bait</h2>' +
          '<span class="bait-meta"><span>Status: <b id="baitStatus">Open</b></span></span>' +
        '</div>' +
        '<div class="bait-body">' +
          '<div class="bait-field" id="baitField">' +
            '<span class="bait-guide-text" aria-hidden="true">anything in here</span>' +
            '<canvas class="bait-canvas" id="baitCanvas"></canvas>' +
          '</div>' +
          '<div class="bait-side">' +
            '<div class="bait-box"><span class="bait-label">Quality</span><p class="bait-quality" id="baitQuality"></p></div>' +
            '<div class="bait-box bait-qty-box"><span class="bait-label">Quantity</span><div class="bait-qty-row"><strong id="baitQty">1</strong><span>ball</span></div></div>' +
            '<div class="bait-result" id="baitResult">' +
              '<span class="bait-stamp" id="baitStamp" aria-hidden="true">ROUND</span>' +
              '<span class="bait-cname"><i class="bait-swatch" id="baitSwatch"></i><b id="baitCName"></b></span>' +
              '<p class="bait-csub" id="baitCSub">The fish cannot tell.</p>' +
              '<p class="bait-cnote" id="baitCNote" hidden>The colour means nothing. We checked.</p>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="bait-actions">' +
          '<button type="button" class="bait-btn bait-clear" id="baitClear">Clear</button>' +
          '<button type="button" class="bait-btn bait-any" id="baitAny">Any bait</button>' +
          '<button type="button" class="bait-btn bait-cast" id="baitCast"><span>Cast it</span></button>' +
        '</div>' +
        '<div class="bait-pencil" id="baitPencil" aria-hidden="true">' + PENCIL_SVG + '</div>' +
      '</div>';

    fxCanvas = document.getElementById("baitFx");
    fxCtx = fxCanvas.getContext("2d");
    sheet = document.getElementById("baitSheet");
    field = document.getElementById("baitField");
    canvas = document.getElementById("baitCanvas");
    ctx = canvas.getContext("2d");
    qualityEl = document.getElementById("baitQuality");
    qtyEl = document.getElementById("baitQty");
    serialEl = document.getElementById("baitSerial");
    resultEl = document.getElementById("baitResult");
    stampEl = document.getElementById("baitStamp");
    cNameEl = document.getElementById("baitCName");
    cSubEl = document.getElementById("baitCSub");
    cNoteEl = document.getElementById("baitCNote");
    cSwatchEl = document.getElementById("baitSwatch");
    pencilEl = document.getElementById("baitPencil");
    clearBtn = document.getElementById("baitClear");
    anyBtn = document.getElementById("baitAny");
    castBtn = document.getElementById("baitCast");
    liveEl = document.getElementById("say");

    bindEvents();
  }

  function resizeCanvases() {
    if (!host || host.hidden) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    fxCanvas.width = Math.round(window.innerWidth * dpr);
    fxCanvas.height = Math.round(window.innerHeight * dpr);
    var rect = field.getBoundingClientRect();
    if (rect.width > 10 && rect.height > 10) {
      fieldSize = rect.width;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      renderField(false);
    }
  }

  // Evaluate real stroke metrics for dry Quality comments.
  function measureAndComment() {
    if (!strokes.length) return pickNoRepeat(Q_EMPTY);
    var minX = 1, minY = 1, maxX = 0, maxY = 0, pts = 0, totalLen = 0;
    for (var i = 0; i < strokes.length; i++) {
      var st = strokes[i];
      for (var j = 0; j < st.length; j++) {
        var p = st[j];
        pts++;
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
        if (j > 0) totalLen += Math.hypot(p.x - st[j - 1].x, p.y - st[j - 1].y);
      }
    }
    var w = Math.max(0.01, maxX - minX), h = Math.max(0.01, maxY - minY);
    var area = w * h;
    if (totalLen < 0.035 && pts <= 4) return pickNoRepeat(Q_DOT);
    if (strokes.length === 1 && strokes[0].length > 8) {
      var s0 = strokes[0];
      var closeDist = Math.hypot(s0[0].x - s0[s0.length - 1].x, s0[0].y - s0[s0.length - 1].y);
      var straightDist = closeDist / Math.max(0.01, totalLen);
      var ratio = Math.min(w, h) / Math.max(w, h);
      if (closeDist < Math.max(w, h) * 0.28 && ratio > 0.62) return pickNoRepeat(Q_CIRCLE);
      if (straightDist > 0.84) return pickNoRepeat(Q_STRAIGHT);
    }
    if (area > 0.56 || totalLen > 4.2) return pickNoRepeat(Q_DENSE);
    if (strokes.length >= 4) return pickNoRepeat(Q_MULTI);
    if (strokes.length === 2 || strokes.length === 3) return pickNoRepeat(Q_FEW);
    return pickNoRepeat(Q_ANY);
  }

  function updateQuality() {
    field.classList.toggle("has-ink", strokes.length > 0);
    qualityEl.textContent = measureAndComment();
  }

  function strokeWidthPx(normW) {
    return clamp(normW * fieldSize, 5, 13);
  }

  // Draw one stroke with quadratic midpoints and round ends onto any 2D context.
  function paintStroke(c, st, size, color, ox, oy, scale, wetSince) {
    if (!st.length) return;
    var n = st.length;
    c.lineCap = "round";
    c.lineJoin = "round";
    if (n === 1) {
      var r = strokeWidthPx(st[0].w) * 0.5 * scale;
      c.fillStyle = wetSince && performance.now() - st[0].t < 200 ? WET : color;
      c.beginPath();
      c.arc(ox + st[0].x * size * scale, oy + st[0].y * size * scale, r, 0, Math.PI * 2);
      c.fill();
      return;
    }
    for (var i = 1; i < n; i++) {
      var p0 = st[i - 1], p1 = st[i];
      var isWet = wetSince && (performance.now() - p1.t < 200);
      var midX0 = i === 1 ? p0.x : (st[i - 2].x + p0.x) * 0.5;
      var midY0 = i === 1 ? p0.y : (st[i - 2].y + p0.y) * 0.5;
      var midX1 = i === n - 1 ? p1.x : (p0.x + p1.x) * 0.5;
      var midY1 = i === n - 1 ? p1.y : (p0.y + p1.y) * 0.5;
      c.strokeStyle = isWet ? WET : color;
      c.lineWidth = strokeWidthPx((p0.w + p1.w) * 0.5) * scale;
      c.beginPath();
      c.moveTo(ox + midX0 * size * scale, oy + midY0 * size * scale);
      c.quadraticCurveTo(ox + p0.x * size * scale, oy + p0.y * size * scale, ox + midX1 * size * scale, oy + midY1 * size * scale);
      c.stroke();
    }
  }

  function renderField(checkWet) {
    if (!ctx || !canvas.width) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, fieldSize, fieldSize);
    for (var i = 0; i < strokes.length; i++) {
      paintStroke(ctx, strokes[i], fieldSize, INK, 0, 0, 1, checkWet);
    }
    if (checkWet && performance.now() - lastInkTime < 220) {
      if (!wetTimer) {
        wetTimer = setTimeout(function () {
          wetTimer = 0;
          if (phase === "draw") renderField(true);
        }, 70);
      }
    }
  }

  function leanPencil(nx, ny) {
    if (!pencilEl) return;
    var ang = -14 + (nx - 0.5) * 18 + (ny - 0.5) * 10;
    var tx = (nx - 0.5) * 12;
    var ty = (ny - 0.5) * 14;
    pencilEl.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0) rotate(" + ang.toFixed(1) + "deg)";
  }

  function spawnCrumbs(clientX, clientY, vx, vy) {
    if (calm.matches || crumbs.length > 40) return;
    for (var i = 0; i < 2; i++) {
      crumbs.push({
        x: clientX + (Math.random() - 0.5) * 6,
        y: clientY + (Math.random() - 0.5) * 6,
        vx: -vx * 0.14 + (Math.random() - 0.5) * 70,
        vy: -vy * 0.1 + (Math.random() - 0.5) * 40 - 25,
        r: 2 + Math.random() * 2.5,
        a: Math.random() * Math.PI,
        life: 0.36 + Math.random() * 0.22
      });
    }
    if (!drawRaf) {
      lastTick = performance.now();
      drawRaf = requestAnimationFrame(tickCrumbs);
    }
  }

  function tickCrumbs(now) {
    drawRaf = 0;
    if (!openFlag || document.hidden || phase !== "draw") {
      crumbs = [];
      if (fxCtx && phase === "draw") fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      return;
    }
    var dt = Math.min(0.04, (now - lastTick) / 1000);
    lastTick = now;
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    var next = [];
    for (var i = 0; i < crumbs.length; i++) {
      var b = crumbs[i];
      b.life -= dt;
      if (b.life <= 0) continue;
      b.vy += 420 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += dt * 7;
      fxCtx.save();
      fxCtx.globalAlpha = Math.min(1, b.life * 2.8);
      fxCtx.translate(b.x, b.y);
      fxCtx.rotate(b.a);
      fxCtx.fillStyle = INK;
      fxCtx.beginPath();
      fxCtx.moveTo(0, -b.r);
      fxCtx.lineTo(b.r * 0.9, b.r * 0.6);
      fxCtx.lineTo(-b.r * 0.9, b.r * 0.6);
      fxCtx.fill();
      fxCtx.restore();
      next.push(b);
    }
    crumbs = next;
    if (crumbs.length) drawRaf = requestAnimationFrame(tickCrumbs);
  }

  function pointFromEvent(e) {
    var rect = field.getBoundingClientRect();
    var x = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    var y = clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
    var now = performance.now();
    var w = 0.025;
    if (e.pointerType === "pen" && e.pressure > 0) {
      w = (5 + clamp(e.pressure, 0, 1) * 8) / Math.max(1, rect.width);
    } else if (lastPtr) {
      var dt = Math.max(8, now - lastPtr.t);
      var dist = Math.hypot(e.clientX - lastPtr.x, e.clientY - lastPtr.y);
      var speed = dist / dt;
      var px = clamp(12.2 - speed * 4.4, 5, 13);
      w = px / Math.max(1, rect.width);
      if (speed > 0.75) spawnCrumbs(e.clientX, e.clientY, (e.clientX - lastPtr.x) / dt * 1000, (e.clientY - lastPtr.y) / dt * 1000);

    }
    if (lastPtr && activePtr !== null) pencilMove(Math.hypot(e.clientX - lastPtr.x, e.clientY - lastPtr.y), now - lastPtr.t);
    lastPtr = { x: e.clientX, y: e.clientY, t: now };
    lastInkTime = now;
    lastEndNorm = [x, y];
    return { x: x, y: y, w: w, t: now };
  }

  function flushDraw() {
    inkPending = false;
    renderField(true);
  }

  function finishStroke() {
    stopPencil();
    if (!curStroke) return;
    curStroke = null;
    lastPtr = null;
    renderField(true);
    updateQuality();
  }

  function onPtrDown(e) {
    if (!openFlag || phase !== "draw") return;
    if (activePtr !== null && activePtr !== e.pointerId) return;
    if (e.pointerType === "mouse" && e.button !== 0 && e.button !== 2) return;
    e.preventDefault();
    e.stopPropagation();
    activePtr = e.pointerId;
    try { field.setPointerCapture(e.pointerId); } catch (_) {}
    lastPtr = null;
    curStroke = [pointFromEvent(e)];
    strokes.push(curStroke);
    field.classList.add("has-ink");
    leanPencil(curStroke[0].x, curStroke[0].y);
    play("pencil-dot", 0.70);
    stopPencil();
    pencilVoice = play("pencil", 0, { loop: true });
    renderField(true);
  }

  function onPtrMove(e) {
    if (!openFlag || phase !== "draw" || activePtr !== e.pointerId || !curStroke) return;
    e.preventDefault();
    var list = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [e];
    for (var i = 0; i < list.length; i++) {
      var pt = pointFromEvent(list[i]);
      var prev = curStroke[curStroke.length - 1];
      if (Math.hypot(pt.x - prev.x, pt.y - prev.y) > 0.004) {
        curStroke.push(pt);
        leanPencil(pt.x, pt.y);
      }
    }
    if (!inkPending) {
      inkPending = true;
      requestAnimationFrame(flushDraw);
    }
  }

  function onPtrEnd(e) {
    if (activePtr !== e.pointerId) return;
    activePtr = null;
    try { if (field.hasPointerCapture && field.hasPointerCapture(e.pointerId)) field.releasePointerCapture(e.pointerId); } catch (_) {}
    finishStroke();
  }

  // Build offscreen bait ball sprite and tiny souvenir canvas once per pull.
  function makeBaitAssets(colInfo, srcStrokes) {
    var size = 128, r = 52, cx = size / 2, cy = size / 2;
    var sp = document.createElement("canvas");
    sp.width = sp.height = size;
    var c = sp.getContext("2d");

    // Flat colour ball with clipped hue-shifted shadow crescent and wrapped scribble.
    c.save();
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fillStyle = colInfo[1];
    c.fill();
    c.clip();

    // Hue-shifted flat shadow crescent.
    c.fillStyle = colInfo[2];
    c.beginPath();
    c.arc(cx + 15, cy + 16, r * 1.04, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = colInfo[1];
    c.beginPath();
    c.arc(cx - 10, cy - 11, r * 0.96, 0, Math.PI * 2);
    c.fill();

    // Faint original drawing printed onto the ball.
    c.save();
    c.globalAlpha = 0.28;
    for (var i = 0; i < srcStrokes.length; i++) {
      paintStroke(c, srcStrokes[i], r * 1.48, colInfo[2], cx - r * 0.74, cy - r * 0.74, 1, false);
    }
    c.restore();

    // Crisp flat white highlight.
    c.fillStyle = "rgba(255,255,255,0.78)";
    c.beginPath();
    c.ellipse(cx - 19, cy - 22, 13, 7.5, -0.58, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // Hard navy outline.
    c.strokeStyle = INK;
    c.lineWidth = 6;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.stroke();

    // Mini canvas for the haul souvenir badge.
    var mini = document.createElement("canvas");
    mini.width = mini.height = 56;
    var mc = mini.getContext("2d");
    mc.fillStyle = colInfo[1];
    mc.fillRect(0, 0, 56, 56);
    mc.fillStyle = colInfo[2];
    mc.beginPath();
    mc.arc(38, 38, 30, 0, Math.PI * 2);
    mc.fill();
    mc.save();
    mc.globalAlpha = 0.65;
    for (var j = 0; j < srcStrokes.length; j++) {
      paintStroke(mc, srcStrokes[j], 38, INK, 9, 9, 1, false);
    }
    mc.restore();

    return { name: colInfo[0], hex: colInfo[1], shadow: colInfo[2], sprite: sp, mini: mini };
  }

  // Resample strokes evenly by arc length and assign each point a target on a common circle.
  function buildMorphData(srcStrokes, centerX, centerY, boxSize, ballR) {
    var out = [], totalPts = 0;
    var eff = srcStrokes.length ? srcStrokes : [];
    for (var si = 0; si < eff.length; si++) {
      var st = eff[si];
      if (!st.length) continue;
      var lens = [0], acc = 0;
      for (var i = 1; i < st.length; i++) {
        acc += Math.hypot(st[i].x - st[i - 1].x, st[i].y - st[i - 1].y);
        lens.push(acc);
      }
      var samples = acc < 0.01 ? 4 : Math.max(8, Math.min(36, Math.round(acc * 26)));
      var pts = [];
      for (var k = 0; k < samples; k++) {
        var target = (samples === 1 ? 0 : k / (samples - 1)) * acc;
        var idx = 0;
        while (idx < lens.length - 2 && lens[idx + 1] < target) idx++;
        var span = Math.max(0.0001, lens[idx + 1] - lens[idx]);
        var f = clamp((target - lens[idx]) / span, 0, 1);
        var pA = st[idx], pB = st[Math.min(st.length - 1, idx + 1)];
        var nx = lerp(pA.x, pB.x, f), ny = lerp(pA.y, pB.y, f), nw = lerp(pA.w, pB.w, f);
        var sx = centerX + (nx - 0.5) * boxSize;
        var sy = centerY + (ny - 0.5) * boxSize;
        var ang = Math.atan2(sy - centerY, sx - centerX);
        if (Math.hypot(sx - centerX, sy - centerY) < 2) ang = (k / samples) * Math.PI * 2;
        pts.push({
          sx: sx, sy: sy,
          tx: centerX + Math.cos(ang) * ballR,
          ty: centerY + Math.sin(ang) * ballR,
          w: clamp(nw * boxSize, 4.5, 11.5),
          delay: (si * 0.025 + (k / samples) * 0.14)
        });
        totalPts++;
      }
      out.push(pts);
    }
    return { strokes: out, count: totalPts };
  }

  function renderFieldBlank() {
    if (!ctx || !canvas.width) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, fieldSize, fieldSize);
  }

  function drawSplatter(c, drops, t, hex, shadow) {
    for (var i = 0; i < drops.length; i++) {
      var d = drops[i];
      var p = clamp((t - d.t0) / 0.16, 0, 1);
      if (p <= 0) continue;
      var k = outBack(p);
      var x = lerp(d.sx, d.ex, outCubic(p));
      var y = lerp(d.sy, d.ey, outCubic(p));
      c.save();
      c.fillStyle = i % 2 === 0 ? hex : shadow;
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, d.r * k, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    }
  }

  // Trigger squash + colour flood + rubber stamp + hook drop/yank seamlessly into cast().
  function runSequence(fromAuto) {
    if (!openFlag || phase === "squash" || phase === "hook" || phase === "closing") return;
    phase = "squash";
    speedMul = 1;
    stopPencil();
    soundFactor = fromAuto ? 1.3 / 1.15 : 1;
    if (window.AnSound) { baitDucked = true; AnSound.duck(true); AnSound.tune("home"); }
    clearBtn.disabled = true;
    anyBtn.disabled = true;
    castBtn.disabled = true;
    field.classList.add("is-busy");
    document.getElementById("baitStatus").textContent = "Rounding";

    var colInfo = pickColour();
    var srcCopy = strokes.map(function (st) { return st.map(function (p) { return { x: p.x, y: p.y, w: p.w, t: p.t }; }); });
    current = makeBaitAssets(colInfo, srcCopy);
    cSwatchEl.style.setProperty("--bc", current.hex);
    cNameEl.textContent = current.name;
    cSubEl.textContent = "The fish cannot tell.";
    cNoteEl.hidden = Math.random() >= 0.35;

    // Announce once for screen readers.
    if (liveEl) liveEl.textContent = "Your bait is round and " + current.name + ".";

    if (calm.matches) {
      resultEl.classList.add("on");
      stampEl.classList.add("slam");
      play("round", 0.7);
      autoTimer = setTimeout(function () {
        autoTimer = 0;
        if (openFlag && aliveFn && aliveFn()) closeAndResolve();
      }, 420);
      return;
    }

    var rect = field.getBoundingClientRect();
    var sRect = sheet.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var ballR = Math.min(rect.width * 0.25, 76);
    var morph = buildMorphData(srcCopy, cx, cy, rect.width, ballR);
    var floodOriginX = rect.left + lastEndNorm[0] * rect.width;
    var floodOriginY = rect.top + lastEndNorm[1] * rect.height;
    var drops = [];
    for (var di = 0; di < 5; di++) {
      var ang = (di / 5) * Math.PI * 2 + 0.4 + Math.random() * 0.35;
      var dist = ballR * (1.28 + Math.random() * 0.65);
      drops.push({
        sx: cx + Math.cos(ang) * ballR * 0.5,
        sy: cy + Math.sin(ang) * ballR * 0.5,
        ex: cx + Math.cos(ang) * dist,
        ey: cy + Math.sin(ang) * dist,
        r: 4 + Math.random() * 6,
        t0: 0.8 + di * 0.025
      });
    }

    var sFlags = { peel: false, bend: false, squeeze: false, flood: false, stamp: false, hook: false, catch: false, pop: false, cast: false, paintDrops: 0 };
    var sqDur = fromAuto ? 1.15 : 1.3;
    var hkDur = 0.68;
    var baseRot = window.innerWidth <= 720 ? -0.6 : window.innerHeight <= 500 ? -0.8 : -2.2;
    phaseClock = 0;
    lastTick = performance.now();

    function frame(now) {
      if (!openFlag) return;
      if (document.hidden) {
        lastTick = now;
        animRaf = requestAnimationFrame(frame);
        return;
      }
      var dt = Math.min(0.05, (now - lastTick) / 1000) * speedMul;
      lastTick = now;
      phaseClock += dt;
      var t = phaseClock;

      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (t <= sqDur) {
        // Normalize timing against 1.3s reference beats so auto fast-path keeps proportions.
        var u = t / sqDur * 1.3;
        if (u < 0.1) {
          var sh = Math.sin(u * 130) * (1 - u / 0.1) * 3.5;
          sheet.style.transform = "translate3d(" + sh.toFixed(1) + "px,0,0) rotate(" + baseRot + "deg)";
        } else {
          if (!sFlags.peel) {
            sFlags.peel = true;
            renderFieldBlank();
            scenePlay("peel", 0.72);
          }
          // Small punch jitter when stamp lands.
          var punch = (u > 0.96 && u < 1.13) ? Math.sin((u - 0.96) * 95) * (1 - (u - 0.96) / 0.17) * 4.5 : 0;
          sheet.style.transform = "translate3d(" + punch.toFixed(1) + "px," + (Math.abs(punch) * 0.55).toFixed(1) + "px,0) rotate(" + baseRot + "deg)";
        }

        // Ink peel and spring morph into a circle outline (hands off cleanly at u=0.68).
        if (u >= 0.1 && u < 0.68) {
          if (u >= 0.28 && !sFlags.bend) { sFlags.bend = true; scenePlay("bend", 0.68); }
          var peelK = outBack(clamp((u - 0.1) / 0.18, 0, 1));
          var lift = peelK * 20;
          var tilt = Math.sin((u - 0.1) * 18) * (1 - clamp((u - 0.1) / 0.2, 0, 1)) * 0.05;
          var tremble = u < 0.29 ? Math.sin(u * 170) * 2.8 : 0;

          if (!morph.count) {
            var gr = ballR * peelK;
            fxCtx.save();
            fxCtx.strokeStyle = INK;
            fxCtx.lineWidth = 4;
            fxCtx.setLineDash([7, 7]);
            fxCtx.beginPath();
            fxCtx.arc(cx + tremble, cy - lift, gr, 0, Math.PI * 2);
            fxCtx.stroke();
            fxCtx.restore();
          } else {
            for (var si = 0; si < morph.strokes.length; si++) {
              var pts = morph.strokes[si];
              fxCtx.save();
              fxCtx.translate(cx, cy - lift);
              fxCtx.rotate(tilt);
              fxCtx.translate(-cx, -(cy - lift));
              fxCtx.lineCap = "round";
              fxCtx.lineJoin = "round";
              for (var pass = 0; pass < 2; pass++) {
                fxCtx.strokeStyle = pass === 0 ? "rgba(22,50,92,0.22)" : INK;
                for (var pi = 1; pi < pts.length; pi++) {
                  var p0 = pts[pi - 1], p1 = pts[pi];
                  var k0 = u < 0.28 ? 0 : outBack(clamp((u - 0.28 - p0.delay) / 0.24, 0, 1));
                  var k1 = u < 0.28 ? 0 : outBack(clamp((u - 0.28 - p1.delay) / 0.24, 0, 1));
                  var ox = pass === 0 ? 10 : 0;
                  var oy = pass === 0 ? 14 : -lift;
                  fxCtx.lineWidth = lerp(p0.w, 5.5, k0);
                  fxCtx.beginPath();
                  fxCtx.moveTo(lerp(p0.sx, p0.tx, k0) + tremble + ox, lerp(p0.sy, p0.ty, k0) + oy);
                  fxCtx.lineTo(lerp(p1.sx, p1.tx, k1) + tremble + ox, lerp(p1.sy, p1.ty, k1) + oy);
                  fxCtx.stroke();
                }
              }
              fxCtx.restore();
            }
          }
        }

        // Squash, stretch, snap into ball and flood colour from last stroke end.
        if (u >= 0.68) {
          if (!sFlags.squeeze) { sFlags.squeeze = true; scenePlay("squash", 0.76, { end: 0.22 }); }
          var q = clamp((u - 0.68) / 0.30, 0, 1);
          var sx = 1, sy = 1;
          if (q < 0.3) {
            var a = q / 0.3;
            sx = lerp(1, 1.44, outCubic(a));
            sy = lerp(1, 0.62, outCubic(a));
          } else if (q < 0.62) {
            var b = (q - 0.3) / 0.32;
            sx = lerp(1.44, 0.72, outCubic(b));
            sy = lerp(0.62, 1.34, outCubic(b));
          } else {
            var c = (q - 0.62) / 0.38;
            sx = lerp(0.72, 1, outBack(c));
            sy = lerp(1.34, 1, outBack(c));
          }
          var flood = clamp((u - 0.72) / 0.22, 0, 1);
          if (u >= 0.74 && !sFlags.flood) { sFlags.flood = true; scenePlay("paint", 0.65, speedMul > 1 ? { end: 0.06 } : null); }
          while (sFlags.paintDrops < 5 && u >= 0.8 + sFlags.paintDrops * 0.025) {
            var dropOffset = 0.06 + sFlags.paintDrops * 0.025;
            if (speedMul > 1) scenePlay("paint", 0.50, { offset: dropOffset, end: dropOffset + (sFlags.paintDrops === 4 ? 0.12 : 0.025) });
            sFlags.paintDrops++;
          }

          drawSplatter(fxCtx, drops, u, current.hex, current.shadow);

          // Crisp snap pop rings once ball rounds out.
          if (u >= 0.90 && !sFlags.pop) { sFlags.pop = true; scenePlay("squash", 0.76, { offset: 0.22 }); }
          if (u > 0.90 && u < 1.18) {
            var rp = (u - 0.90) / 0.28;
            fxCtx.save();
            fxCtx.globalAlpha = 1 - rp;
            fxCtx.strokeStyle = current.hex;
            fxCtx.lineWidth = (1 - rp) * 6;
            fxCtx.beginPath();
            fxCtx.arc(cx, cy, ballR * (1.02 + rp * 0.7), 0, Math.PI * 2);
            fxCtx.stroke();
            fxCtx.restore();
          }

          fxCtx.save();
          fxCtx.translate(cx, cy - 18 * (1 - outCubic(q)));
          fxCtx.scale(sx, sy);

          fxCtx.fillStyle = "rgba(22,50,92,0.22)";
          fxCtx.beginPath();
          fxCtx.arc(10, 12, ballR, 0, Math.PI * 2);
          fxCtx.fill();

          fxCtx.beginPath();
          fxCtx.arc(0, 0, ballR, 0, Math.PI * 2);
          fxCtx.fillStyle = "#fff";
          fxCtx.fill();
          if (flood > 0) {
            fxCtx.save();
            fxCtx.beginPath();
            fxCtx.arc(0, 0, ballR, 0, Math.PI * 2);
            fxCtx.clip();
            var fxO = clamp(floodOriginX - cx, -ballR, ballR);
            var fyO = clamp(floodOriginY - cy, -ballR, ballR);
            fxCtx.beginPath();
            fxCtx.arc(fxO, fyO, ballR * 2.5 * outCubic(flood), 0, Math.PI * 2);
            fxCtx.clip();
            fxCtx.drawImage(current.sprite, -ballR * 1.23, -ballR * 1.23, ballR * 2.46, ballR * 2.46);
            fxCtx.restore();
          }
          fxCtx.strokeStyle = INK;
          fxCtx.lineWidth = 5;
          fxCtx.beginPath();
          fxCtx.arc(0, 0, ballR, 0, Math.PI * 2);
          fxCtx.stroke();
          fxCtx.restore();
        }

        // Rubber stamp slam on form with crisp dust puffs before hook arrives.
        if (u >= 0.96 && !sFlags.stamp) {
          sFlags.stamp = true;
          document.getElementById("baitStatus").textContent = "ROUND";
          resultEl.classList.add("on");
          stampEl.classList.add("slam");
          scenePlay("round", 0.75);
        }
        if (u >= 0.96 && u < 1.18) {
          var sr = stampEl.getBoundingClientRect();
          var spk = (u - 0.96) / 0.22;
          fxCtx.save();
          fxCtx.globalAlpha = (1 - spk) * 0.85;
          fxCtx.strokeStyle = "#d62851";
          fxCtx.lineWidth = (1 - spk) * 3.5;
          fxCtx.beginPath();
          fxCtx.arc(sr.left + sr.width / 2, sr.top + sr.height / 2, 16 + spk * 44, 0, Math.PI * 2);
          fxCtx.stroke();
          fxCtx.restore();
        }
      } else {
        // Beat 4: hook drops, swings once, catches ball with dent + anticipation dip, paper + drops fly off, yank up.
        phase = "hook";
        var h = (t - sqDur) / hkDur;
        if (!sFlags.hook) { sFlags.hook = true; soundFactor = 1; scenePlay("hook-in", 0.65); }

        var windK = clamp((h - 0.36) / 0.52, 0, 1);
        var pScale = 1 - windK * 0.85;
        var pRot = baseRot - windK * 26;
        var pX = -windK * window.innerWidth * 0.88;
        var pY = -windK * window.innerHeight * 0.66;
        sheet.style.opacity = String(1 - inCubic(windK));
        sheet.style.transform = "translate3d(" + pX.toFixed(1) + "px," + pY.toFixed(1) + "px,0) rotate(" + pRot.toFixed(1) + "deg) scale(" + pScale.toFixed(3) + ")";

        // Splatter drops ride along with the sheet so they never float in mid-air.
        fxCtx.save();
        fxCtx.globalAlpha = 1 - inCubic(windK);
        fxCtx.translate(pX, pY);
        fxCtx.translate(sRect.left + sRect.width / 2, sRect.top + sRect.height / 2);
        fxCtx.rotate((pRot - baseRot) * Math.PI / 180);
        fxCtx.scale(pScale, pScale);
        fxCtx.translate(-(sRect.left + sRect.width / 2), -(sRect.top + sRect.height / 2));
        drawSplatter(fxCtx, drops, 1.2, current.hex, current.shadow);
        fxCtx.restore();

        // Hook descends, swings once, catches ball with anticipation dip, then whips upward.
        var dropK = outCubic(clamp(h / 0.32, 0, 1));
        var dip = (h >= 0.48 && h < 0.60) ? Math.sin((h - 0.48) / 0.12 * Math.PI) * 18 : 0;
        var yankK = inCubic(clamp((h - 0.58) / 0.42, 0, 1));
        if (h >= 0.30 && !sFlags.catch) { sFlags.catch = true; scenePlay("hook-catch", 0.73); }
        if (h >= 0.58 && !sFlags.cast) {
          sFlags.cast = true;
          castVoice = scenePlay(pullCount > 1 ? "cast-ten" : "cast", 0.85);
        }
        var swing = h < 0.54 ? Math.sin(h * Math.PI * 3.1) * (1 - h / 0.54) * 19 : 0;
        var ballY = cy + dip - yankK * (cy + ballR * 2.6);
        var hookY = lerp(-80, cy - ballR * 0.72, dropK) + dip - yankK * (cy + ballR * 2.6);
        var ballDent = (h >= 0.30 && h < 0.52) ? Math.sin((h - 0.30) / 0.22 * Math.PI) : 0;

        // Draw fishing line and crisp impact burst on hook contact.
        fxCtx.save();
        fxCtx.strokeStyle = "rgba(255,255,255,0.96)";
        fxCtx.lineWidth = 2.5;
        fxCtx.beginPath();
        fxCtx.moveTo(cx, -10);
        fxCtx.quadraticCurveTo(cx + swing * 1.4, hookY * 0.5, cx + swing, hookY);
        fxCtx.stroke();

        if (h >= 0.30 && h < 0.46) {
          var ip = (h - 0.30) / 0.16;
          fxCtx.save();
          fxCtx.globalAlpha = 1 - ip;
          fxCtx.strokeStyle = "#fff";
          fxCtx.lineWidth = 4 * (1 - ip);
          fxCtx.beginPath();
          fxCtx.arc(cx, cy - ballR * 0.7, 10 + ip * 32, 0, Math.PI * 2);
          fxCtx.stroke();
          fxCtx.restore();
        }

        if (yankK > 0.04) {
          // Crisp speed lines trailing the ball as it whips upward into the sky.
          fxCtx.save();
          fxCtx.globalAlpha = Math.min(1, yankK * 1.4);
          fxCtx.strokeStyle = "#fff";
          fxCtx.lineWidth = 3.5;
          fxCtx.lineCap = "round";
          [-ballR * 0.6, 0, ballR * 0.6].forEach(function (ox, li) {
            var sy = ballY + ballR + (li === 1 ? 8 : 22);
            fxCtx.beginPath();
            fxCtx.moveTo(cx + ox, sy);
            fxCtx.lineTo(cx + ox, sy + 44 + yankK * 75);
            fxCtx.stroke();
          });
          fxCtx.restore();
        }

        fxCtx.save();
        fxCtx.translate(cx + swing * (h >= 0.32 ? 0.6 : 0), ballY);
        fxCtx.scale(1 + ballDent * 0.20, 1 - ballDent * 0.22);
        fxCtx.drawImage(current.sprite, -ballR * 1.23, -ballR * 1.23, ballR * 2.46, ballR * 2.46);
        fxCtx.restore();

        fxCtx.translate(cx + swing, hookY);
        fxCtx.lineWidth = 6;
        fxCtx.lineCap = "round";
        fxCtx.strokeStyle = INK;
        fxCtx.beginPath();
        fxCtx.moveTo(0, -14);
        fxCtx.lineTo(0, 14);
        fxCtx.arc(-10, 14, 10, 0, Math.PI * 0.95);
        fxCtx.stroke();
        fxCtx.lineWidth = 3.5;
        fxCtx.strokeStyle = "#fff";
        fxCtx.stroke();
        fxCtx.restore();
      }

      if (t >= sqDur + hkDur) {
        closeAndResolve();
        return;
      }
      animRaf = requestAnimationFrame(frame);
    }
    animRaf = requestAnimationFrame(frame);
  }

  // Auto-draw one of eight hidden doodles in about 480 ms and cast it.
  function runAnyBait() {
    if (!openFlag || phase !== "draw") return;
    clearAll();
    phase = "auto";
    clearBtn.disabled = true;
    anyBtn.disabled = true;
    castBtn.disabled = true;
    scribbleVoice = play("scribble", 0.70);

    var di;
    do { di = Math.floor(Math.random() * DOODLES.length); } while (di === lastDoodleIdx);
    lastDoodleIdx = di;
    var template = DOODLES[di];
    var flat = [];
    for (var i = 0; i < template.length; i++) {
      var st = template[i];
      for (var j = 0; j < st.length; j++) {
        flat.push({ si: i, pi: j, x: st[j][0], y: st[j][1] });
      }
    }
    if (calm.matches) {
      strokes = template.map(function (st) {
        return st.map(function (q) { return { x: q[0], y: q[1], w: 0.025, t: performance.now() - 400 }; });
      });
      renderField(false);
      updateQuality();
      runSequence(true);
      return;
    }

    var start = performance.now(), dur = 460, lastCount = 0;
    strokes = [];
    function step(now) {
      if (!openFlag || phase !== "auto") return;
      var k = clamp((now - start) / dur, 0, 1);
      var target = Math.max(1, Math.floor(k * flat.length));
      if (target > lastCount) {
        for (var m = lastCount; m < target; m++) {
          var item = flat[m];
          if (!strokes[item.si]) strokes[item.si] = [];
          strokes[item.si].push({ x: item.x, y: item.y, w: 0.024, t: now });
          lastEndNorm = [item.x, item.y];
          leanPencil(item.x, item.y);
        }
        lastCount = target;
        lastInkTime = now;
        field.classList.add("has-ink");
        renderField(true);

      }
      if (k < 1) {
        animRaf = requestAnimationFrame(step);
      } else {
        updateQuality();
        runSequence(true);
      }
    }
    animRaf = requestAnimationFrame(step);
  }

  function clearAll() {
    stopPencil();
    strokes = [];
    curStroke = null;
    lastPtr = null;
    crumbs = [];
    renderFieldBlank();
    if (fxCtx) fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    updateQuality();
  }

  function closeAndResolve() {
    var done = activeResolve;
    activeResolve = null;
    cleanup();
    if (done) done();
  }

  function cleanup() {
    stopPencil();
    stopSceneSounds();
    if (paperVoice) paperVoice.stop(.04);
    if (scribbleVoice) scribbleVoice.stop(.04);
    paperVoice = scribbleVoice = null;
    leaveBaitMusic();
    openFlag = false;
    phase = "idle";
    activePtr = null;
    curStroke = null;
    lastPtr = null;
    crumbs = [];
    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = 0; }
    if (drawRaf) { cancelAnimationFrame(drawRaf); drawRaf = 0; }
    if (wetTimer) { clearTimeout(wetTimer); wetTimer = 0; }
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = 0; }
    if (host) host.hidden = true;
    if (fxCtx && fxCanvas) fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    if (sheet) { sheet.style.transform = ""; sheet.style.opacity = ""; }
    if (resultEl) resultEl.classList.remove("on");
    if (stampEl) stampEl.classList.remove("slam");
    window.removeEventListener("resize", resizeCanvases);
    document.removeEventListener("keydown", onKey, true);
    if (host) host.removeEventListener("pointerdown", onBoost, true);
  }

  function onBoost(e) {
    if (!openFlag || (phase !== "squash" && phase !== "hook")) return;
    if (e.target.closest && e.target.closest("#skip")) return;
    if (speedMul !== 3) shortenSceneSounds();
    speedMul = 3;
    e.stopPropagation();
  }

  function onKey(e) {
    if (!openFlag) return;
    if (phase === "squash" || phase === "hook") {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        if (speedMul !== 3) shortenSceneSounds();
        speedMul = 3;
      }
      return;
    }
    if (phase === "draw" && e.key === "Enter" && !strokes.length && (document.activeElement === castBtn || document.activeElement === field || document.activeElement === sheet)) {
      e.preventDefault();
      e.stopPropagation();
      runAnyBait();
    }
  }

  function bindEvents() {
    field.addEventListener("pointerdown", onPtrDown);
    field.addEventListener("pointermove", onPtrMove);
    field.addEventListener("pointerup", onPtrEnd);
    field.addEventListener("pointercancel", onPtrEnd);
    field.addEventListener("auxclick", function (e) { e.stopPropagation(); e.preventDefault(); });
    field.addEventListener("contextmenu", function (e) { e.preventDefault(); });

    clearBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (phase !== "draw") return;
      play("wipe-paper", 0.65);
      clearAll();
      castBtn.focus({ preventScroll: true });
    });
    anyBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      runAnyBait();
    });
    castBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (phase !== "draw") return;
      play("press", 0.55);
      runSequence(false);
    });
  }

  function open(opts) {
    ensureDom();
    if (!host) return Promise.resolve();
    cleanup();
    if (castVoice) castVoice.stop(.04);
    castVoice = null;
    opts = opts || {};
    pullCount = opts.count || 1;
    aliveFn = opts.alive || function () { return true; };
    openFlag = true;
    phase = "enter";
    speedMul = 1;
    strokes = [];
    lastEndNorm = [0.5, 0.5];
    current = null;

    serialEl.textContent = "#" + String(pullCount).padStart(2, "0") + "-B";
    qtyEl.textContent = String(pullCount);
    document.getElementById("baitStatus").textContent = "Open";
    clearBtn.disabled = false;
    anyBtn.disabled = false;
    castBtn.disabled = false;
    field.classList.remove("has-ink", "is-busy");
    resultEl.classList.remove("on");
    stampEl.classList.remove("slam");
    updateQuality();

    host.hidden = false;
    resizeCanvases();
    window.addEventListener("resize", resizeCanvases, { passive: true });
    document.addEventListener("keydown", onKey, true);
    host.addEventListener("pointerdown", onBoost, true);
    if (window.AnSound) AnSound.tune("bait");
    paperVoice = play("paper-in", 0.75);

    var baseRot = window.innerWidth <= 720 ? -0.6 : window.innerHeight <= 500 ? -0.8 : -2.2;
    if (calm.matches) {
      sheet.style.transform = "rotate(" + baseRot + "deg)";
      sheet.style.opacity = "1";
      pencilEl.style.transform = "rotate(-14deg)";
      phase = "draw";
      castBtn.focus({ preventScroll: true });
    } else {
      sheet.style.opacity = "0";
      sheet.style.transform = "translate3d(42vw, 38vh, 0) rotate(14deg)";
      pencilEl.style.transform = "translate3d(160px, 80px, 0) rotate(360deg)";
      var t0 = performance.now();
      function enter(now) {
        if (!openFlag || phase !== "enter") return;
        var k = clamp((now - t0) / 450, 0, 1);
        var e = outBack(k);
        sheet.style.opacity = String(clamp(k * 3.2, 0, 1));
        sheet.style.transform = "translate3d(" + (lerp(42, 0, e)).toFixed(2) + "vw," + (lerp(38, 0, e)).toFixed(2) + "vh,0) rotate(" + lerp(14, baseRot, e).toFixed(2) + "deg)";
        var pk = outCubic(clamp((k - 0.14) / 0.86, 0, 1));
        pencilEl.style.transform = "translate3d(" + lerp(160, 0, pk).toFixed(1) + "px," + lerp(60, 0, pk).toFixed(1) + "px,0) rotate(" + lerp(360, -14, pk).toFixed(1) + "deg)";
        if (k < 1) {
          animRaf = requestAnimationFrame(enter);
        } else {
          sheet.style.opacity = "1";
          sheet.style.transform = "rotate(" + baseRot + "deg)";
          pencilEl.style.transform = "rotate(-14deg)";
          phase = "draw";
          castBtn.focus({ preventScroll: true });
        }
      }
      animRaf = requestAnimationFrame(enter);
    }

    return new Promise(function (resolve) {
      activeResolve = resolve;
    });
  }

  function stop() {
    if (!openFlag) return;
    if (castVoice) castVoice.stop(.04);
    castVoice = null;
    closeAndResolve();
  }

  window.AnBait = {
    open: open,
    stop: stop,
    isOpen: function () { return openFlag; },
    get current() { return current; },
    set current(v) { current = v; },
    // Expose internal test helpers cleanly without altering gameplay.
    colours: COLOURS
  };
})();
