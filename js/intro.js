// Opening film and live title screen played before entering the main game.
(function () {
  "use strict";

  var BPM = 128;
  var BEAT = 60 / BPM;
  var FILM_END = BEAT * 24;

  var CUES = [
    ["drop", 0.15],
    ["ripple", BEAT * 2],
    ["bite", BEAT * 5],
    ["dive", BEAT * 5.4],
    ["cut-1", BEAT * 7],
    ["cut-2", BEAT * 9],
    ["cut-3", BEAT * 11],
    ["cut-4", BEAT * 13],
    ["cut-5", BEAT * 14.5],
    ["cut-6", BEAT * 16],
    ["pause", BEAT * 17.25],
    ["breach", BEAT * 19],
    ["title", BEAT * 21]
  ];

  var DRIFTER_SVGS = [
    // Rubber boot.
    '<svg viewBox="0 0 90 90" aria-hidden="true"><g stroke="#16325c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M28 16h24v34c10 2 20 8 20 20H20c0-10 8-14 8-22Z" fill="#537896"/><path d="M24 16h32v10H24Z" fill="#7da3be"/><path d="M18 68h56v9H18Z" fill="#2c4966"/></g></svg>',
    // Left sock.
    '<svg viewBox="0 0 90 90" aria-hidden="true"><g stroke="#16325c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M32 14h24v30c8 6 18 12 16 24-4 10-20 8-34 0-6-4-10-12-8-22Z" fill="#fff"/><path d="M32 22h24v8H32Z" fill="#ff5f8f"/><path d="M32 34h24v6H32Z" fill="#59cdff"/><path d="M62 56c8 4 12 12 8 18-6 2-12-2-14-10Z" fill="#ff5f8f"/></g></svg>',
    // Can of Sea Monster.
    '<svg viewBox="0 0 90 90" aria-hidden="true"><g stroke="#16325c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><rect x="24" y="14" width="42" height="62" rx="7" fill="#18334e"/><rect x="24" y="14" width="42" height="10" rx="3" fill="#c9d7e3"/><rect x="24" y="66" width="42" height="10" rx="3" fill="#9fb5c7"/><path d="M36 30l-4 28M45 28l-2 32M54 30l4 28" stroke="#8ff542" stroke-width="5.5"/></g></svg>'
  ];

  var ROOT_BG_WAVE =
    '<svg viewBox="0 0 1400 1000" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M160 1000C120 760 220 500 420 340C260 400 160 540 120 680C10 380 240 120 580 70C420 20 700 -40 1400 -40V1040H160Z" fill="#0d6ea3"/>' +
      '<path d="M230 1000C190 780 280 540 460 390C340 450 240 580 200 710C130 430 330 190 660 140C520 70 780 10 1400 10V1040H230Z" fill="#2ea8d6"/>' +
      '<path d="M40 700C100 540 200 440 310 380C220 320 200 200 320 130C440 60 560 110 640 140C540 60 400 20 260 90C110 165 45 360 80 520Z" fill="#fff"/>' +
    "</svg>";

  var DIE_SVG =
    '<svg viewBox="0 0 240 240" aria-hidden="true">' +
      '<rect x="26" y="26" width="188" height="188" rx="34" fill="#fff" stroke="#16325c" stroke-width="14"/>' +
      '<rect x="40" y="40" width="160" height="160" rx="22" fill="#f2f8fc" stroke="#d5e5f2" stroke-width="4"/>' +
      '<circle cx="76" cy="76" r="16" fill="#16325c"/>' +
      '<circle cx="164" cy="76" r="16" fill="#16325c"/>' +
      '<circle cx="120" cy="120" r="17" fill="#ff5f8f"/>' +
      '<circle cx="76" cy="164" r="16" fill="#16325c"/>' +
      '<circle cx="164" cy="164" r="16" fill="#16325c"/>' +
    "</svg>";

  var KELP_SVG =
    '<svg class="in-shot-fg-kelp" viewBox="0 0 320 420" aria-hidden="true">' +
      '<path d="M20 420C10 330 70 280 50 180C35 110 80 60 65 0C100 60 95 140 105 220C120 300 85 360 110 420Z"/>' +
      '<path d="M120 420C110 350 185 310 175 210C165 130 215 90 210 30C235 90 225 180 230 250C238 330 190 365 205 420Z"/>' +
    "</svg>";

  var PAGES_SVG =
    '<svg class="in-shot-fg-pages" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<g fill="#fff8e8" stroke="#c9b48d" stroke-width="1.5" opacity="0.52">' +
        '<path d="M24 140q18-4 34 2l6 44q-18-6-34 0Z" transform="rotate(-18 42 162)"/>' +
        '<path d="M918 220q16-6 30 2l-6 40q-16-4-30 0Z" transform="rotate(22 930 240)"/>' +
        '<path d="M84 520q14-4 28 2l8 38q-14-4-28 0Z" transform="rotate(14 98 540)"/>' +
      "</g>" +
    "</svg>";

  var RAYS_SVG =
    '<svg class="in-shot-fg-rays" viewBox="0 0 1200 700" preserveAspectRatio="none" aria-hidden="true">' +
      '<g stroke="#7cf2ff" stroke-width="2" opacity="0.32">' +
        '<line x1="760" y1="310" x2="1180" y2="90"/>' +
        '<line x1="760" y1="310" x2="1200" y2="275"/>' +
        '<line x1="760" y1="310" x2="1180" y2="465"/>' +
        '<line x1="760" y1="310" x2="1080" y2="640"/>' +
        '<line x1="760" y1="310" x2="1150" y2="10"/>' +
      "</g>" +
    "</svg>";

  var BOBBER_SVG =
    '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<path d="M32 6v14M32 44v12" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path d="M32 18a14 14 0 0 1 14 14H18a14 14 0 0 1 14-14Z" fill="#ff5f8f" stroke="#16325c" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M32 46a14 14 0 0 1-14-14h28a14 14 0 0 1-14 14Z" fill="#fff" stroke="#16325c" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M24 27c1-3 3-5 6-6" stroke="#fff" stroke-width="2.5" stroke-linecap="round" fill="none"/>' +
    "</svg>";

  var activeState = null;

  function emitCue(cue, at) {
    try {
      window.dispatchEvent(new CustomEvent("anintro", { detail: { cue: cue, at: Number(at.toFixed(3)) } }));
    } catch (e) { /* CustomEvent fallback ignored */ }
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function out3(k) { return 1 - Math.pow(1 - k, 3); }
  function in3(k) { return k * k * k; }
  function io3(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }

  function pickFiles(isTall) {
    if (isTall) {
      return [
        "black-box-tall.webp",
        "black-box-eyes.webp",
        "overfit-tall.webp",
        "monte-carlo-tall.webp",
        "attention-tall.webp",
        "gradient-descent-tall.webp",
        "ground-truth-tall.webp",
        "fish-ascended-eyes.webp",
        "fish-ascended-back.webp",
        "fish-ascended-tall.webp",
        "fish-ascended.webp"
      ];
    }
    return [
      "black-box-back.webp",
      "black-box.webp",
      "black-box-eyes.webp",
      "overfit-wide.webp",
      "monte-carlo-wide.webp",
      "attention-wide.webp",
      "gradient-descent-back.webp",
      "gradient-descent.webp",
      "ground-truth-back.webp",
      "ground-truth.webp",
      "fish-ascended-eyes.webp",
      "fish-ascended-back.webp",
      "fish-ascended.webp"
    ];
  }

  function preloadAssets(files, onProgress, isAlive) {
    var loaded = {};
    var done = 0;
    var total = files.length;
    onProgress(0, total);
    return Promise.all(files.map(function (file) {
      return new Promise(function (resolve) {
        var settled = false;
        var finish = function (img) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (img) loaded[file] = img;
          done++;
          if (isAlive()) onProgress(done, total);
          resolve();
        };
        var timer = setTimeout(function () { finish(null); }, 4000);
        var img = new Image();
        img.decoding = "async";
        img.onload = function () {
          if (img.decode) img.decode().catch(function () {}).then(function () { finish(img); });
          else finish(img);
        };
        img.onerror = function () { finish(null); };
        img.src = "art/" + file;
      });
    })).then(function () { return loaded; });
  }

  function imgSlot(file) {
    return '<span class="in-img-slot" data-img="' + file + '"></span>';
  }

  function hydrateImages(root, loaded) {
    var slots = root.querySelectorAll("[data-img]");
    for (var i = 0; i < slots.length; i++) {
      var file = slots[i].getAttribute("data-img");
      var img = loaded[file];
      if (!img) continue;
      img.alt = "";
      img.draggable = false;
      slots[i].parentNode.replaceChild(img, slots[i]);
    }
  }

  function shotPlate(tier, name, jp) {
    return (
      '<div class="in-plate">' +
        '<div class="in-plate-row"><span class="in-tier' + (tier === "UR" ? " is-ur" : "") + '">' + tier + '</span><span class="in-jp" lang="ja">' + jp + '</span></div>' +
        '<p class="in-name">' + name + "</p>" +
      "</div>"
    );
  }

  function buildMarkup(isTall) {
    var wideCls = isTall ? "is-tall" : "is-wide";
    var specks = "";
    for (var i = 0; i < 14; i++) {
      specks += '<i style="left:' + ((i * 23 + 9) % 94) + "%;top:" + ((i * 19 + 17) % 88) + '%"></i>';
    }
    var lanternCoords = [[6, 22], [11, 66], [19, 44], [24, 78], [82, 24], [88, 56], [93, 72]];
    var lanterns = "";
    for (var j = 0; j < lanternCoords.length; j++) {
      var sz = 10 + (j % 3) * 8;
      lanterns += '<i style="width:' + sz + "px;height:" + sz + "px;left:" + lanternCoords[j][0] + "%;top:" + lanternCoords[j][1] + '%"></i>';
    }
    var letters = "FEELING".split("").map(function (ch) { return "<span>" + ch + "</span>"; }).join("");

    return (
      '<div class="intro-load" id="introLoad">' +
        '<div class="intro-load-bob" aria-hidden="true">' + BOBBER_SVG + "</div>" +
        '<p class="intro-load-text" id="introLoadText">Untangling the line 0 / 0</p>' +
        '<span class="intro-load-bar" aria-hidden="true"><i class="intro-load-fill" id="introLoadFill"></i></span>' +
      "</div>" +
      '<button type="button" class="intro-skip" id="introSkip" aria-label="Skip opening">Skip</button>' +

      '<div class="intro-layer intro-abyss" id="inAbyss" aria-hidden="true">' +
        '<div class="intro-specks" id="inSpecks">' + specks + "</div>" +
        '<div class="intro-streaks" id="inStreaks"></div>' +
        '<div class="intro-line-wrap" id="inLineWrap">' +
          '<svg class="intro-line-svg" viewBox="0 0 240 1000" preserveAspectRatio="xMidYMax slice">' +
            '<line id="inLineStr" x1="120" y1="0" x2="120" y2="560" stroke="#fff" stroke-width="3"/>' +
            '<g id="inBobber" transform="translate(120 560)">' +
              '<path d="M0 -18a18 18 0 0 1 18 18h-36a18 18 0 0 1 18-18Z" fill="#ff5f8f" stroke="#16325c" stroke-width="4"/>' +
              '<path d="M0 18a18 18 0 0 1-18-18h36a18 18 0 0 1-18 18Z" fill="#fff" stroke="#16325c" stroke-width="4"/>' +
              '<path d="M0 18v14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
              '<path d="M-9 -6c1-4 4-6 7-7" stroke="#fff" stroke-width="2.5" stroke-linecap="round" fill="none"/>' +
            "</g>" +
          "</svg>" +
        "</div>" +
        '<svg class="intro-ripple-svg" viewBox="0 0 460 140">' +
          '<ellipse id="inRippleA" cx="230" cy="70" rx="28" ry="9" fill="none" stroke="#fff" stroke-width="4" opacity="0"/>' +
          '<ellipse id="inRippleB" cx="230" cy="70" rx="20" ry="7" fill="none" stroke="#98e8ff" stroke-width="3" opacity="0"/>' +
        "</svg>" +
        '<div class="intro-hit" id="inHit"><b>HIT!</b></div>' +
      "</div>" +

      '<div class="intro-layer intro-cast" id="inCast" aria-hidden="true">' +
        '<div class="in-shot in-shot-bb ' + wideCls + '" id="inShotBB">' +
          '<div class="in-shot-bg">' + imgSlot(isTall ? "black-box-tall.webp" : "black-box-back.webp") + "</div>" +
          (isTall ? "" : '<div class="in-shot-fig">' + imgSlot("black-box.webp") + "</div>") +
          '<div class="in-shot-bb-cone" id="inBBCone"></div>' +
          '<div class="in-shot-eyes-band" id="inBBEyes">' + imgSlot("black-box-eyes.webp") + "</div>" +
          '<div class="in-shot-fg">' + KELP_SVG + "</div>" +
          shotPlate("SSR", "BLACK BOX", "黙秘") +
        "</div>" +
        '<div class="in-shot in-shot-of ' + wideCls + '" id="inShotOF">' +
          '<div class="in-shot-bg">' + imgSlot(isTall ? "overfit-tall.webp" : "overfit-wide.webp") + "</div>" +
          shotPlate("SSR", "OVERFIT", "丸暗記") +
        "</div>" +
        '<div class="in-shot in-shot-mc ' + wideCls + '" id="inShotMC">' +
          '<div class="in-shot-bg">' + imgSlot(isTall ? "monte-carlo-tall.webp" : "monte-carlo-wide.webp") + "</div>" +
          shotPlate("SSR", "MONTE CARLO", "一万回") +
        "</div>" +
        '<div class="in-shot in-shot-at ' + wideCls + '" id="inShotAT">' +
          '<div class="in-shot-bg">' + imgSlot(isTall ? "attention-tall.webp" : "attention-wide.webp") + "</div>" +
          '<div class="in-shot-fg">' + RAYS_SVG + '<span class="in-shot-fg-curtain" id="inCurtL"></span><span class="in-shot-fg-curtain is-right" id="inCurtR"></span></div>' +
          shotPlate("SSR", "ATTENTION", "注目") +
        "</div>" +
        '<div class="in-shot in-shot-gd ' + wideCls + '" id="inShotGD">' +
          '<div class="in-shot-bg">' + imgSlot(isTall ? "gradient-descent-tall.webp" : "gradient-descent-back.webp") + "</div>" +
          (isTall ? "" : '<div class="in-shot-fig">' + imgSlot("gradient-descent.webp") + "</div>") +
          '<div class="in-shot-fg in-shot-fg-lanterns" id="inLanterns">' + lanterns + "</div>" +
          shotPlate("UR", "GRADIENT DESCENT", "勾配降下") +
        "</div>" +
        '<div class="in-shot in-shot-gt ' + wideCls + '" id="inShotGT">' +
          '<div class="in-shot-bg">' + imgSlot(isTall ? "ground-truth-tall.webp" : "ground-truth-back.webp") + "</div>" +
          (isTall ? "" : '<div class="in-shot-fig">' + imgSlot("ground-truth.webp") + "</div>") +
          '<div class="in-shot-fg" id="inPages">' + PAGES_SVG + "</div>" +
          shotPlate("UR", "GROUND TRUTH", "真実") +
        "</div>" +
        '<div class="intro-wave" id="inWave">' + ROOT_BG_WAVE + "</div>" +
        '<div class="intro-die" id="inDie">' + DIE_SVG + "</div>" +
      "</div>" +

      '<div class="intro-layer intro-pause" id="inPause" aria-hidden="true">' +
        '<div class="intro-pause-band" id="inPauseBand">' + imgSlot("fish-ascended-eyes.webp") + "</div>" +
        '<span class="intro-sonar" id="inSonarA"></span>' +
        '<span class="intro-sonar" id="inSonarB"></span>' +
      "</div>" +

      '<div class="intro-layer intro-breach" id="inBreach" aria-hidden="true">' +
        '<div class="intro-breach-rays" id="inBreachRays"></div>' +
        '<div class="intro-breach-koi" id="inBreachKoi">' + imgSlot("fish-ascended-back.webp") + "</div>" +
        (isTall ? '<div class="intro-breach-tall" id="inBreachTall">' + imgSlot("fish-ascended-tall.webp") + "</div>" : "") +
        '<p class="intro-breach-kanji" id="inBreachKanji" lang="ja">魚、昇天。</p>' +
      "</div>" +

      '<div class="intro-layer intro-title-stage" id="inTitleStage">' +
        '<div class="intro-drifters" id="inDrifters" aria-hidden="true"></div>' +
        '<div class="intro-hero" id="inHero" aria-hidden="true">' +
          '<svg class="intro-hero-rings" viewBox="0 0 600 600"><circle cx="300" cy="300" r="260" stroke-width="3"/><circle cx="300" cy="300" r="236" stroke-width="11" stroke-dasharray="120 36 22 36"/><circle cx="300" cy="300" r="196" stroke-width="3" stroke-dasharray="4 14"/></svg>' +
          '<div class="intro-hero-float">' + imgSlot("fish-ascended.webp") + "</div>" +
        "</div>" +
        '<div class="intro-lockup">' +
          '<p class="intro-word-top" id="inWordTop" aria-hidden="true">' + letters + "</p>" +
          '<span class="intro-lucky-wrap">' +
            '<svg class="intro-hook-rig" id="inHookRig" viewBox="0 0 44 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
              '<line x1="22" y1="0" x2="22" y2="574" stroke="#fff" stroke-width="3"/>' +
              '<path d="M22 570v16a10 10 0 0 1-20 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' +
            "</svg>" +
            '<span class="intro-word-lucky" id="inWordLucky" aria-hidden="true">LUCKY</span>' +
          "</span>" +
          '<p class="intro-sub" id="inSub">1,000 cards. Mostly garbage.</p>' +
          '<button type="button" class="intro-start-btn" id="inStartBtn">Tap to cast</button>' +
        "</div>" +
        '<p class="intro-copy" id="inCopy">© 2026 Cao Thien An Nguyen</p>' +
        '<span class="sr" id="inAnnounce" aria-live="polite"></span>' +
      "</div>" +

      '<div class="intro-layer intro-flash" id="inFlash" aria-hidden="true"></div>' +
      '<div class="intro-layer intro-cast-fx" id="inCastFx" aria-hidden="true"></div>'
    );
  }

  function start(opts) {
    if (activeState) activeState.destroy();
    var root = document.getElementById("intro");
    if (!root) return;
    var W = opts.W;
    var calm = opts.calm;
    var isTall = window.innerHeight > window.innerWidth;
    var files = pickFiles(isTall);
    var alive = true;
    var phase = "loading";
    var raf = 0;
    var filmTime = 0;
    var lastFrame = 0;
    var fired = {};
    var loaded = {};
    var announced = false;
    var drifterTimer = 0;
    var drifterIdx = 0;
    var startTimer = 0;
    var castActive = false;

    root.hidden = false;
    document.body.classList.add("intro-on");
    if (W) {
      W.cam = 1.0;
      W.dark = calm.matches ? 0.0 : 0.96;
      W.glow = 0;
      W.iris = 0;
      W.shake = 0;
      W.zoom = 0;
    }

    // Build full DOM once so decoded images mount straight into their shots without re-decoding.
    root.innerHTML = buildMarkup(isTall);
    var loadEl = document.getElementById("introLoad");
    var loadText = document.getElementById("introLoadText");
    var loadFill = document.getElementById("introLoadFill");
    var skipBtn = document.getElementById("introSkip");
    var el = {};

    function cacheRefs() {
      [
        "inAbyss", "inSpecks", "inStreaks", "inLineWrap", "inBobber", "inLineStr", "inRippleA", "inRippleB", "inHit",
        "inCast", "inShotBB", "inBBCone", "inBBEyes", "inShotOF", "inShotMC", "inShotAT", "inCurtL", "inCurtR",
        "inShotGD", "inLanterns", "inShotGT", "inPages", "inWave", "inDie",
        "inPause", "inPauseBand", "inSonarA", "inSonarB",
        "inBreach", "inBreachRays", "inBreachKoi", "inBreachTall", "inBreachKanji",
        "inTitleStage", "inDrifters", "inHero", "inWordTop", "inHookRig", "inWordLucky", "inSub", "inStartBtn",
        "inCopy", "inAnnounce", "inFlash", "inCastFx"
      ].forEach(function (id) { el[id] = document.getElementById(id); });
    }
    cacheRefs();

    function setShotVisible(id, on) {
      var node = el[id];
      if (!node) return;
      if (node.classList.contains("is-on") !== on) node.classList.toggle("is-on", on);
    }

    function applyFilmFrame(t) {
      // Quiet abyss and bobber drop (0.00 to 2.34 s).
      var inQuiet = t < BEAT * 7.2;
      el.inAbyss.style.opacity = inQuiet ? (t < BEAT * 5.8 ? "1" : String(clamp(1 - (t - BEAT * 5.8) / (BEAT * 1.4), 0, 1))) : "0";
      if (inQuiet) {
        if (t < BEAT * 5) {
          if (W) { W.cam = 1.0; W.dark = 0.96; W.glow = 0.0; }
          var dropK = clamp((t - 0.12) / 0.52, 0, 1);
          var bobY = -580 + out3(dropK) * 580 + (t > 0.64 ? Math.sin((t - 0.64) * 3.1) * 7 : 0);
          el.inLineWrap.style.transform = "translate3d(0," + bobY.toFixed(1) + "px,0)";
          el.inSpecks.style.opacity = String(clamp(t / 1.2, 0, 0.7));
          el.inSpecks.style.transform = "translate3d(0," + (-t * 14).toFixed(1) + "px,0)";
          // Single ripple expands at beat 2.
          var rk = clamp((t - BEAT * 2) / 1.05, 0, 1);
          el.inRippleA.setAttribute("opacity", rk > 0 && rk < 1 ? String((1 - rk) * 0.92) : "0");
          el.inRippleA.setAttribute("rx", String(28 + out3(rk) * 180));
          el.inRippleA.setAttribute("ry", String(9 + out3(rk) * 44));
          var rk2 = clamp((t - BEAT * 2.35) / 1.05, 0, 1);
          el.inRippleB.setAttribute("opacity", rk2 > 0 && rk2 < 1 ? String((1 - rk2) * 0.6) : "0");
          el.inRippleB.setAttribute("rx", String(20 + out3(rk2) * 135));
          el.inRippleB.setAttribute("ry", String(7 + out3(rk2) * 32));
          el.inHit.style.opacity = "0";
          el.inStreaks.style.opacity = "0";
        } else {
          // Bite and plunge downward through the surface.
          var bk = clamp((t - BEAT * 5) / (BEAT * 2), 0, 1);
          var yank = Math.min(1, bk * 2.4);
          el.inLineWrap.style.transform = "translate3d(" + (Math.sin(bk * 26) * 10 * (1 - bk)).toFixed(1) + "px," + (in3(yank) * 640).toFixed(1) + "px,0)";
          el.inRippleA.setAttribute("opacity", "0");
          el.inRippleB.setAttribute("opacity", "0");
          var hitVis = t >= BEAT * 5 && t < BEAT * 6.0;
          el.inHit.style.opacity = hitVis ? String(1 - clamp((t - BEAT * 5.6) / (BEAT * 0.4), 0, 1)) : "0";
          el.inHit.style.transform = "scale(" + (1.28 - out3(clamp((t - BEAT * 5) / 0.16, 0, 1)) * 0.28).toFixed(3) + ")";
          el.inStreaks.style.opacity = String(clamp((t - BEAT * 5.2) / 0.25, 0, 0.85));
          el.inStreaks.style.transform = "translate3d(0," + (-((t - BEAT * 5.2) * 420) % 120).toFixed(1) + "px,0)";
          if (W) {
            W.cam = 0.05 + out3(bk) * 0.95;
            W.dark = 0.96 - bk * 0.46;
            W.shake = Math.max(W.shake, bk < 0.25 ? 24 : 8 * (1 - bk));
          }
        }
      }

      // Single crisp flash on bite and one on breach (2 total in the whole film).
      var fBite = t >= BEAT * 5 && t < BEAT * 5 + 0.14 ? (1 - (t - BEAT * 5) / 0.14) * 0.48 : 0;
      var fBreach = t >= BEAT * 19 && t < BEAT * 19 + 0.20 ? (1 - (t - BEAT * 19) / 0.20) * 0.72 : 0;
      el.inFlash.style.opacity = String(Math.max(fBite, fBreach).toFixed(3));

      // Act 3: Character showcase cuts at 128 BPM.
      var inCast = t >= BEAT * 7 && t < BEAT * 17.35;
      el.inCast.style.opacity = inCast ? "1" : "0";
      if (inCast) {
        if (W) { W.cam = 1.0; W.dark = 0.5; }
        // Shot 3A: Black Box (beats 7 to 9).
        var bbOn = t >= BEAT * 7 && t < BEAT * 9.15 && (loaded["black-box-back.webp"] || loaded["black-box-tall.webp"]);
        setShotVisible("inShotBB", bbOn);
        if (bbOn) {
          var pBB = clamp((t - BEAT * 7) / (BEAT * 2), 0, 1);
          var bgBB = el.inShotBB.querySelector(".in-shot-bg");
          var fgBB = el.inShotBB.querySelector(".in-shot-fig");
          bgBB.style.transform = "scale(" + (1.08 + pBB * 0.05).toFixed(3) + ") translate3d(" + (-pBB * 24).toFixed(1) + "px,0,0)";
          if (fgBB) fgBB.style.transform = "translate3d(" + (24 - pBB * 46).toFixed(1) + "px,0,0) scale(" + (1.02 + pBB * 0.06).toFixed(3) + ")";
          var openCone = clamp((t - BEAT * 7.65) / 0.28, 0, 1);
          el.inBBCone.style.opacity = String((1 - out3(openCone) * 0.94).toFixed(3));
          var eOn = t >= BEAT * 8 && t < BEAT * 8.48 && loaded["black-box-eyes.webp"];
          el.inBBEyes.style.opacity = eOn ? "1" : "0";
          el.inBBEyes.style.transform = eOn ? "rotate(-5deg) translateX(" + ((t - BEAT * 8) / 0.48 * 14 - 7).toFixed(1) + "%)" : "rotate(-5deg) translateX(-110%)";
          var kelp = el.inShotBB.querySelector(".in-shot-fg-kelp");
          kelp.style.transform = "translate3d(" + (-pBB * 88).toFixed(1) + "px,0,0)";
        }

        // Shot 3B: Overfit (beats 9 to 11).
        var ofOn = t >= BEAT * 9 && t < BEAT * 11.15 && (loaded["overfit-wide.webp"] || loaded["overfit-tall.webp"]);
        setShotVisible("inShotOF", ofOn);
        if (ofOn) {
          var pOF = clamp((t - BEAT * 9) / (BEAT * 2), 0, 1);
          el.inShotOF.querySelector(".in-shot-bg").style.transform = "scale(" + (1.14 - pOF * 0.09).toFixed(3) + ") translate3d(" + (20 - pOF * 40).toFixed(1) + "px,0,0)";
        }

        // Overfit curling foam wave wipes into Overfit and then into Monte Carlo.
        var w1 = t >= BEAT * 8.65 && t < BEAT * 9.55 ? clamp((t - BEAT * 8.65) / (BEAT * 0.9), 0, 1) : -1;
        var w2 = t >= BEAT * 10.65 && t < BEAT * 11.55 ? clamp((t - BEAT * 10.65) / (BEAT * 0.9), 0, 1) : -1;
        var wk = w1 >= 0 ? w1 : w2;
        if (wk >= 0) {
          el.inWave.style.opacity = "1";
          el.inWave.style.transform = "translate3d(" + (115 - wk * 240).toFixed(1) + "%," + ((1 - wk) * 14 - 6).toFixed(1) + "%,0)";
        } else {
          el.inWave.style.opacity = "0";
        }

        // Shot 3C: Monte Carlo (beats 11 to 13).
        var mcOn = t >= BEAT * 11 && t < BEAT * 13.1 && (loaded["monte-carlo-wide.webp"] || loaded["monte-carlo-tall.webp"]);
        setShotVisible("inShotMC", mcOn);
        if (mcOn) {
          var pMC = clamp((t - BEAT * 11) / (BEAT * 2), 0, 1);
          el.inShotMC.querySelector(".in-shot-bg").style.transform = "scale(" + (1.04 + pMC * 0.08).toFixed(3) + ") rotate(" + (-1.2 + pMC * 2.2).toFixed(2) + "deg)";
        }

        // Tumbling die grows straight into the lens to transition into Attention.
        var dk = t >= BEAT * 12.1 && t < BEAT * 13.45 ? clamp((t - BEAT * 12.1) / (BEAT * 1.35), 0, 1) : -1;
        if (dk >= 0) {
          el.inDie.style.opacity = dk < 0.72 ? "1" : String((1 - (dk - 0.72) / 0.28).toFixed(3));
          var dScale = dk < 0.65 ? 0.16 + in3(dk / 0.65) * 6.8 : 6.96 + (dk - 0.65) * 2.4;
          el.inDie.style.transform = "rotate(" + (dk * 220).toFixed(1) + "deg) scale(" + dScale.toFixed(2) + ")";
        } else {
          el.inDie.style.opacity = "0";
        }

        // Shot 3D: Attention (beats 13 to 14.5).
        var atOn = t >= BEAT * 13 && t < BEAT * 14.6 && (loaded["attention-wide.webp"] || loaded["attention-tall.webp"]);
        setShotVisible("inShotAT", atOn);
        if (atOn) {
          var pAT = clamp((t - BEAT * 13) / (BEAT * 1.5), 0, 1);
          el.inShotAT.querySelector(".in-shot-bg").style.transform = "scale(" + (1.02 + pAT * 0.08).toFixed(3) + ")";
          el.inCurtL.style.transform = "translate3d(" + (-out3(pAT) * 105).toFixed(1) + "%,0,0)";
          el.inCurtR.style.transform = "translate3d(" + (out3(pAT) * 105).toFixed(1) + "%,0,0)";
        }

        // Shot 3E: Gradient Descent (beats 14.5 to 16).
        var gdOn = t >= BEAT * 14.5 && t < BEAT * 16.1 && (loaded["gradient-descent-back.webp"] || loaded["gradient-descent-tall.webp"]);
        setShotVisible("inShotGD", gdOn);
        if (gdOn) {
          var pGD = clamp((t - BEAT * 14.5) / (BEAT * 1.5), 0, 1);
          el.inShotGD.querySelector(".in-shot-bg").style.transform = "translate3d(0," + (24 - pGD * 48).toFixed(1) + "px,0) scale(1.08)";
          var fgGD = el.inShotGD.querySelector(".in-shot-fig");
          if (fgGD) fgGD.style.transform = "translate3d(" + (-18 + pGD * 36).toFixed(1) + "px," + (40 - pGD * 80).toFixed(1) + "px,0) scale(1.04)";
          el.inLanterns.style.transform = "translate3d(" + (-pGD * 90).toFixed(1) + "px," + (-pGD * 160).toFixed(1) + "px,0)";
        }

        // Shot 3F: Ground Truth (beats 16 to 17.25).
        var gtOn = t >= BEAT * 16 && t < BEAT * 17.3 && (loaded["ground-truth-back.webp"] || loaded["ground-truth-tall.webp"]);
        setShotVisible("inShotGT", gtOn);
        if (gtOn) {
          var pGT = clamp((t - BEAT * 16) / (BEAT * 1.25), 0, 1);
          el.inShotGT.querySelector(".in-shot-bg").style.transform = "scale(" + (1.03 + pGT * 0.08).toFixed(3) + ")";
          var fgGT = el.inShotGT.querySelector(".in-shot-fig");
          if (fgGT) fgGT.style.transform = "translate3d(0," + (26 - pGT * 52).toFixed(1) + "px,0)";
          el.inPages.style.transform = "translate3d(" + (pGT * 110).toFixed(1) + "px," + (pGT * 60).toFixed(1) + "px,0) scale(" + (1 + pGT * 0.14).toFixed(3) + ")";
        }
      }

      // Hushed anticipation eyes close-up pause (beats 17.25 to 19).
      var inPause = t >= BEAT * 17.25 && t < BEAT * 19;
      el.inPause.style.opacity = inPause ? "1" : "0";
      if (inPause) {
        if (W) { W.cam = 1.0; W.dark = 0.72; }
        var pP = clamp((t - BEAT * 17.25) / (BEAT * 1.75), 0, 1);
        el.inPauseBand.style.transform = "scaleY(" + (0.04 + out3(Math.min(1, pP * 3.2)) * 0.96).toFixed(3) + ")";
        el.inSonarA.style.opacity = String((1 - pP) * 0.85);
        el.inSonarA.style.transform = "scale(" + (0.4 + out3(pP) * 2.8).toFixed(3) + ")";
        var pP2 = clamp(pP * 1.15 - 0.15, 0, 1);
        el.inSonarB.style.opacity = pP2 > 0 ? String((1 - pP2) * 0.65) : "0";
        el.inSonarB.style.transform = "scale(" + (0.3 + out3(pP2) * 2.4).toFixed(3) + ")";
      }

      // Act 4: Breach with ordinary giant koi behind her for one moment.
      var inBreach = t >= BEAT * 19 && t < BEAT * 21.6;
      el.inBreach.style.opacity = inBreach ? "1" : "0";
      if (inBreach) {
        var pBr = clamp((t - BEAT * 19) / (BEAT * 2.6), 0, 1);
        if (W) {
          W.cam = Math.max(-0.18, 1.0 - out3(clamp(pBr * 1.8, 0, 1)) * 1.18) + (pBr > 0.6 ? (pBr - 0.6) / 0.4 * 0.18 : 0);
          if (W.cam > 0 && pBr > 0.72) W.cam = 0;
          W.dark = Math.max(0, 0.72 * (1 - clamp(pBr * 2.6, 0, 1)));
          W.shake = Math.max(W.shake, pBr < 0.18 ? 30 : 0);
        }
        var koiAlpha = pBr < 0.36 ? 1 : clamp(1 - (pBr - 0.36) / 0.32, 0, 1);
        el.inBreachKoi.style.opacity = loaded["fish-ascended-back.webp"] ? String(koiAlpha.toFixed(3)) : "0";
        el.inBreachKoi.style.transform = "scale(" + (1.04 + pBr * 0.12).toFixed(3) + ")";
        if (el.inBreachTall) {
          el.inBreachTall.style.opacity = loaded["fish-ascended-tall.webp"] ? String(clamp(1 - (pBr - 0.52) / 0.3, 0, 1).toFixed(3)) : "0";
          el.inBreachTall.style.transform = "translate3d(0," + (24 - out3(pBr) * 28).toFixed(1) + "px,0) scale(" + (1.02 + pBr * 0.06).toFixed(3) + ")";
        }
        el.inBreachRays.style.opacity = String((clamp(1 - pBr * 1.25, 0, 0.65)).toFixed(3));
        el.inBreachRays.style.transform = "rotate(" + (pBr * 28).toFixed(1) + "deg)";
        el.inBreachKanji.style.opacity = String((pBr < 0.65 ? clamp(pBr * 4, 0, 1) : clamp(1 - (pBr - 0.65) / 0.25, 0, 1)).toFixed(3));
        el.inBreachKanji.style.transform = "translate3d(0," + (40 - out3(Math.min(1, pBr * 2.2)) * 40).toFixed(1) + "px,0)";
      }

      // Act 5: Title stage reveals the leaping heroine immediately at breach, then assembles the title lockup.
      var inTitle = t >= BEAT * 19;
      el.inTitleStage.style.opacity = inTitle ? "1" : "0";
      if (inTitle) {
        if (W && t >= BEAT * 20.4) { W.cam = 0; W.dark = 0; W.glow = 0; }
        var pT = clamp((t - BEAT * 20.1) / (BEAT * 3.9), 0, 1);
        var heroRise = out3(clamp((t - BEAT * 19) / 0.72, 0, 1));
        el.inHero.style.opacity = loaded["fish-ascended.webp"] ? String(heroRise.toFixed(3)) : "0";
        el.inHero.style.transform = isTall
          ? "translate(-50%, " + (18 - heroRise * 18).toFixed(1) + "%)"
          : "translateY(" + (-28 - heroRise * 20).toFixed(1) + "%)";
        if (isTall && t < BEAT * 20.8) el.inHero.style.opacity = "0";

        // Letters of FEELING snap in diagonally like dealt cards.
        var spans = el.inWordTop.children;
        for (var i = 0; i < spans.length; i++) {
          var lk = clamp((t - BEAT * 21 - i * 0.055) / 0.28, 0, 1);
          spans[i].style.opacity = String(lk.toFixed(3));
          spans[i].style.transform = "translate3d(" + ((1 - out3(lk)) * (i % 2 ? 26 : -26)).toFixed(1) + "px," + ((1 - out3(lk)) * -42).toFixed(1) + "px,0) rotate(" + ((1 - out3(lk)) * (i % 2 ? 12 : -12)).toFixed(1) + "deg)";
        }

        // Surprise: fishing hook lowers in and hoists the tilted LUCKY plate upright.
        var hk = clamp((t - BEAT * 21.15) / 0.85, 0, 1);
        var hookOut = clamp((t - BEAT * 22.8) / 0.5, 0, 1);
        el.inWordLucky.style.opacity = String(clamp(hk * 3.5, 0, 1).toFixed(3));
        el.inWordLucky.style.transform = "translate3d(0," + ((1 - out3(hk)) * 96).toFixed(1) + "px,0) rotate(" + ((1 - out3(hk)) * -18 + Math.sin(hk * Math.PI * 2) * (1 - hk) * 6).toFixed(2) + "deg)";
        el.inHookRig.style.opacity = hk > 0 && hookOut < 1 ? String((1 - hookOut).toFixed(3)) : "0";
        el.inHookRig.style.transform = "translate3d(0," + ((1 - out3(hk)) * 96 - hookOut * 220).toFixed(1) + "px,0)";

        var sk = clamp((t - BEAT * 22.3) / 0.36, 0, 1);
        el.inSub.style.opacity = String(sk.toFixed(3));
        el.inSub.style.transform = "translate3d(" + ((1 - out3(sk)) * -28).toFixed(1) + "px,0,0)";
        el.inStartBtn.style.opacity = t >= BEAT * 23.1 ? "1" : "0";
        el.inStartBtn.classList.toggle("is-ready", pT > 0.72);
        el.inCopy.classList.toggle("is-ready", t >= BEAT * 21.8);
      }
    }

    function spawnDrifter() {
      if (!alive || phase !== "title" || calm.matches || document.hidden) return;
      var node = document.createElement("div");
      node.className = "intro-drifter";
      node.innerHTML = DRIFTER_SVGS[drifterIdx % DRIFTER_SVGS.length];
      drifterIdx++;
      el.inDrifters.appendChild(node);
      var fromLeft = drifterIdx % 2 === 1;
      var yDrift = (Math.random() - 0.5) * 26;
      var startX = fromLeft ? -110 : window.innerWidth + 30;
      var endX = fromLeft ? window.innerWidth + 30 : -110;
      var t0 = performance.now();
      var dur = 9500 + Math.random() * 4500;
      var step = function (now) {
        if (!alive || phase !== "title" || !node.parentNode) { node.remove(); return; }
        var k = (now - t0) / dur;
        if (k >= 1) { node.remove(); return; }
        var x = startX + (endX - startX) * k;
        var bob = yDrift + Math.sin(k * Math.PI * 6) * 8;
        var rot = Math.sin(k * Math.PI * 5) * 14 + (fromLeft ? 8 : -8);
        node.style.opacity = String(Math.min(1, k * 8, (1 - k) * 8).toFixed(3));
        node.style.transform = "translate3d(" + x.toFixed(1) + "px," + bob.toFixed(1) + "px,0) rotate(" + rot.toFixed(1) + "deg)";
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    function enterTitle(fromSkip) {
      if (!alive || phase === "title" || phase === "casting") return;
      phase = "title";
      cancelAnimationFrame(raf);
      raf = 0;
      skipBtn.hidden = true;
      loadEl.classList.add("is-gone");
      if (W) { W.cam = 0; W.dark = 0; W.glow = 0; W.iris = 0; W.shake = 0; W.zoom = 0; }
      applyFilmFrame(FILM_END);
      el.inAbyss.style.opacity = "0";
      el.inCast.style.opacity = "0";
      el.inPause.style.opacity = "0";
      el.inBreach.style.opacity = "0";
      el.inFlash.style.opacity = "0";
      el.inHookRig.style.opacity = "0";
      el.inStartBtn.style.opacity = "1";
      el.inStartBtn.classList.add("is-ready");
      el.inCopy.classList.add("is-ready");
      if (!announced) {
        announced = true;
        el.inAnnounce.textContent = "Feeling Lucky. Tap to cast.";
        if (!fromSkip && !fired.title) { fired.title = true; emitCue("title", BEAT * 21); }
      }
      el.inStartBtn.focus({ preventScroll: true });
      if (!calm.matches) {
        spawnDrifter();
        drifterTimer = setInterval(spawnDrifter, 5200);
      }
    }

    function tickFilm(now) {
      if (!alive || phase !== "film") return;
      raf = requestAnimationFrame(tickFilm);
      if (document.hidden) { lastFrame = now; return; }
      var dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
      lastFrame = now;
      filmTime += dt;

      for (var i = 0; i < CUES.length; i++) {
        var name = CUES[i][0], at = CUES[i][1];
        if (!fired[name] && filmTime >= at) {
          fired[name] = true;
          emitCue(name, at);
        }
      }
      applyFilmFrame(filmTime);
      if (filmTime >= FILM_END) enterTitle(false);
    }

    function castAndEnter(tapX, tapY) {
      if (!alive || phase === "casting") return;
      phase = "casting";
      castActive = true;
      clearInterval(drifterTimer);
      drifterTimer = 0;
      emitCue("start", Number((filmTime || FILM_END).toFixed(3)));
      var vw = window.innerWidth, vh = window.innerHeight;
      var sx = typeof tapX === "number" ? tapX : vw * 0.5;
      var sy = typeof tapY === "number" ? tapY : vh * 0.44;
      var targetY = Math.max(sy + 40, vh * 0.62);

      if (calm.matches) {
        document.body.classList.remove("intro-on");
        destroy();
        if (opts.onDone) opts.onDone();
        return;
      }

      el.inCastFx.innerHTML =
        '<svg class="intro-cast-svg" viewBox="0 0 ' + vw + " " + vh + '">' +
          '<line id="inCastLine" x1="' + sx + '" y1="' + sy + '" x2="' + sx + '" y2="' + sy + '" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>' +
          '<circle id="inCastRingA" cx="' + sx + '" cy="' + targetY + '" r="8" fill="none" stroke="#fff" stroke-width="5" opacity="0"/>' +
          '<circle id="inCastRingB" cx="' + sx + '" cy="' + targetY + '" r="6" fill="none" stroke="#9beeff" stroke-width="4" opacity="0"/>' +
        "</svg>";
      var line = document.getElementById("inCastLine");
      var rA = document.getElementById("inCastRingA");
      var rB = document.getElementById("inCastRingB");
      var t0 = performance.now();
      var revealed = false;

      var step = function (now) {
        if (!alive) return;
        var k = clamp((now - t0) / 620, 0, 1);
        var dropK = clamp(k / 0.36, 0, 1);
        line.setAttribute("y2", String((sy + (targetY - sy) * in3(dropK)).toFixed(1)));
        line.setAttribute("opacity", String((1 - clamp((k - 0.36) / 0.35, 0, 1)).toFixed(3)));
        if (k >= 0.32) {
          var rk = clamp((k - 0.32) / 0.68, 0, 1);
          rA.setAttribute("opacity", String(((1 - rk) * 0.95).toFixed(3)));
          rA.setAttribute("r", String((12 + out3(rk) * Math.max(vw, vh) * 0.45).toFixed(1)));
          var rk2 = clamp((k - 0.44) / 0.56, 0, 1);
          rB.setAttribute("opacity", String(((1 - rk2) * 0.72).toFixed(3)));
          rB.setAttribute("r", String((8 + out3(rk2) * Math.max(vw, vh) * 0.34).toFixed(1)));
          if (!revealed) {
            revealed = true;
            document.body.classList.remove("intro-on");
            el.inTitleStage.style.opacity = "0";
          }
        } else {
          el.inTitleStage.style.opacity = String((1 - dropK * 0.4).toFixed(3));
        }
        if (k < 1) {
          raf = requestAnimationFrame(step);
        } else {
          destroy();
          if (opts.onDone) opts.onDone();
        }
      };
      raf = requestAnimationFrame(step);
    }

    // Do not stopPropagation on start events so js/sound.js receives the first user gesture.
    function onPointerDown(e) {
      if (!alive || castActive) return;
      if (e.target && e.target.closest && e.target.closest("#introSkip")) return;
      if (phase === "loading" || phase === "film") {
        enterTitle(true);
        return;
      }
      if (phase === "title") {
        castAndEnter(e.clientX, e.clientY);
      }
    }

    function onKeyDown(e) {
      if (!alive || castActive) return;
      if (e.key === "Escape") {
        if (phase === "film" || phase === "loading") {
          e.preventDefault();
          enterTitle(true);
        }
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        if (e.repeat) return;
        e.preventDefault();
        if (phase === "loading" || phase === "film") enterTitle(true);
        else if (phase === "title") castAndEnter();
      }
    }

    function onSkipClick() {
      if (!alive) return;
      if (phase === "loading" || phase === "film") enterTitle(true);
    }

    function destroy() {
      if (!alive) return;
      alive = false;
      cancelAnimationFrame(raf);
      clearInterval(drifterTimer);
      clearTimeout(startTimer);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      if (skipBtn) skipBtn.removeEventListener("click", onSkipClick);
      document.body.classList.remove("intro-on");
      root.innerHTML = "";
      root.hidden = true;
      if (root.parentNode) root.remove();
      if (activeState && activeState.destroy === destroy) activeState = null;
    }

    skipBtn.addEventListener("click", onSkipClick);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    activeState = {
      destroy: destroy,
      skip: function () { enterTitle(true); },
      seek: function (sec) {
        phase = "film";
        cancelAnimationFrame(raf);
        loadEl.classList.add("is-gone");
        skipBtn.hidden = false;
        filmTime = sec;
        applyFilmFrame(sec);
      },
      titleNow: function () { enterTitle(true); },
      phase: function () { return phase; },
      loadedCount: function () { return Object.keys(loaded).length; }
    };

    preloadAssets(files, function (done, total) {
      loadText.textContent = "Untangling the line " + done + " / " + total;
      loadFill.style.transform = "scaleX(" + (total ? done / total : 1).toFixed(3) + ")";
    }, function () { return alive; }).then(function (map) {
      if (!alive || phase !== "loading") return;
      loaded = map;
      hydrateImages(root, loaded);
      // Briefly mount decoded shots behind the opaque loading screen so GPU textures upload before beat 0.
      el.inCast.style.opacity = "0.01";
      el.inCast.querySelectorAll(".in-shot").forEach(function (s) { s.classList.add("is-on"); });
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          if (!alive || phase !== "loading") return;
          el.inCast.querySelectorAll(".in-shot").forEach(function (s) { s.classList.remove("is-on"); });
          el.inCast.style.opacity = "0";
          loadEl.classList.add("is-gone");

          if (calm.matches || Object.keys(loaded).length === 0) {
            enterTitle(false);
            return;
          }
          phase = "film";
          filmTime = 0;
          lastFrame = performance.now();
          applyFilmFrame(0);
          raf = requestAnimationFrame(tickFilm);
        });
      });
    });
  }

  window.AnIntro = {
    start: start,
    cues: CUES.slice(),
    duration: FILM_END,
    isOpen: function () { return !!activeState; },
    debug: function () { return activeState; }
  };
})();
