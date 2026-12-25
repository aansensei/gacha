// Owns audio playback and preferences without building the game's menu.
(function () {
  "use strict";
  var Ctx = window.AudioContext || window.webkitAudioContext;
  var names = [
    "tap", "dive", "bite", "sea", "approach", "reel", "upgrade", "snap",
    "awake", "breach", "cutin", "flip", "stamp", "reveal-low", "reveal-sr",
    "reveal-ssr", "reveal-ur", "coins", "press", "hover", "cast", "cast-ten",
    "open", "close", "filter", "turn", "new", "land", "haul", "denied",
    "count", "approve", "bankrupt", "poke-1", "poke-2", "poke-3", "milestone", "skip",
    "paper-in", "pencil", "pencil-dot", "wipe-paper", "scribble", "peel", "bend",
    "squash", "paint", "round", "hook-in", "hook-catch", "bait-burst",
    "frame", "print", "seal", "shutter", "send", "badge"
  ];
  var stars = ["star-gradient-descent", "star-cold-start", "star-fish-ascended", "star-ground-truth"];
  // Update this table when a replacement loop is delivered; zero uses its decoded length.
  var loopLength = { sea: 24, reel: 2, theme: 63.16, pencil: 2.4, "bait-loop": 16, "market-bed": 32, "market-loop": 88.71 };
  var marketNames = ["market-bed","mk-open","mk-close","mk-flap","mk-pack","mk-pack-2","mk-pack-3",
    "mk-buyer","mk-buyer-2","mk-buyer-3","mk-buyer-4","mk-offer","mk-walk","mk-insult","mk-hammer",
    "mk-pay","mk-pay-small","mk-pay-medium","mk-regret","mk-best","pos-exchange","pos-pay","pos-clear"];
  var openingNames = ["opening","opening-cast"];
  var root = new URL("../audio/", document.currentScript.src);
  // Raise this number whenever a sound is replaced under its old name, or browsers keep playing the copy they saved.
  var edition = "?v=2";
  var keyFx = "an_gacha_sound", keyMusic = "an_gacha_music";
  // The sliders run from 0 to 100. 80 is the level the sounds were mixed at, 100 is about 4 dB above it.
  var levels = { fx: 80, music: 80 };
  var fxOn = true, musicOn = true, gestured = false, ducked = false, voided = false, depth = 0;
  var ctx, master, fxGain, filter, seaGain, musicGain, marketFilter, limiter, ambient = null;
  var marketOpen = false, marketTab = "stall", marketBed = null, marketBatch = null, marketEpoch = 0;
  var packIdx = -1, buyerIdx = -1, sale = null, hushTimer = 0, marketHushed = false;
  var openingReady = null, castReady = null, openingWork = null, introPhase = "waiting", introAllowed = false;
  var openingVoice = null, introAt = 0, introWall = 0, introFrame = 0, hiddenSince = 0, castUntil = 0, introSeen = false;
  var marketUnavailable = false;
  var voices = new Set(), cache = new Map(), decodedAssets = new Map(), button = document.getElementById("sound");
  var loadingFx = null, fxReady = false, pendingMusic = null;
  var themeVoice = null, tuneName = "theme", musicOffsets = { theme: 0, "bait-loop": 0, "market-loop": 0 };
  var musicResumeAt = 0, musicFadeSeconds = .4, themeVolume = .66, musicAssets = null;
  var warmNames = new Set(), warmTasks = new Map();
  var retry = 0, waking = false, parking = 0, supportsOgg = false;
  var lastHover = -Infinity, lastCount = -Infinity, filterIdx = 0;
  var paperReady = null, paperFallback = null;
  // The compact PCM copy of the generated paper cue covers the first cold gesture.
  var paperPCM = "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";
  var paperScale = 0.15654399991035461;

  try {
    var savedFx = localStorage.getItem(keyFx), savedMusic = localStorage.getItem(keyMusic);
    [["fx", keyFx], ["music", keyMusic]].forEach(function (k) {
      var kept = localStorage.getItem(k[1] + "_level");
      if (kept !== null && kept !== "" && isFinite(kept)) levels[k[0]] = Math.max(0, Math.min(100, Math.round(Number(kept))));
    });
    fxOn = savedFx !== "off";
    musicOn = savedMusic == null ? fxOn : savedMusic === "on";
  } catch (_) {}
  try { supportsOgg = !!document.createElement("audio").canPlayType("audio/ogg; codecs=vorbis"); } catch (_) {}

  function anyOn() { return fxOn || musicOn; }
  function menuOwned() { return button && button.hasAttribute("data-menu"); }
  function updateButton() {
    if (!button) return;
    button.hidden = !Ctx;
    if (menuOwned()) return;
    button.textContent = fxOn && musicOn ? "Sound on" : fxOn ? "SFX on" : musicOn ? "Music on" : "Sound off";
    button.setAttribute("aria-pressed", String(anyOn()));
  }

  function notify() {
    updateButton();
    document.dispatchEvent(new Event("ansound"));
  }

  function hold(param, now) {
    if (typeof param.cancelAndHoldAtTime === "function") {
      try { param.cancelAndHoldAtTime(now); return; } catch (_) {}
    }
    var value = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(value, now);
  }

  function ramp(param, value, seconds, exponential) {
    var now = ctx.currentTime;
    hold(param, now);
    if (exponential) param.setTargetAtTime(value, now, seconds);
    else param.linearRampToValueAtTime(value, now + seconds);
  }

  // Squaring the slider makes equal steps sound equally far apart.
  function loudness(kind) { return Math.pow(levels[kind] / 80, 2); }
  function level(kind, value) {
    if (!(kind in levels)) return 0;
    if (arguments.length > 1 && isFinite(value)) {
      levels[kind] = Math.max(0, Math.min(100, Math.round(Number(value))));
      try { localStorage.setItem(kind === "fx" ? keyFx + "_level" : keyMusic + "_level", String(levels[kind])); } catch (_) {}
      if (ctx) (kind === "fx" ? fxGain : musicGain).gain.setTargetAtTime(loudness(kind), ctx.currentTime, .03);
    }
    return levels[kind];
  }
  function seaLevel() {
    return fxOn && !marketOpen && !introBlocks() ? (ducked ? (voided ? .05 : .42) : 1) : 0;
  }

  function init() {
    if (ctx) return true;
    if (!Ctx) return false;
    try {
      ctx = new Ctx();
      master = ctx.createGain();
      fxGain = ctx.createGain();
      filter = ctx.createBiquadFilter();
      seaGain = ctx.createGain();
      musicGain = ctx.createGain();
      marketFilter = ctx.createBiquadFilter();
      marketFilter.type = "lowpass"; marketFilter.frequency.value = 18000; marketFilter.Q.value = .12;
      marketFilter.connect(fxGain);
      limiter = ctx.createDynamicsCompressor();
      master.gain.value = .88;
      seaGain.gain.value = 0;
      fxGain.gain.value = loudness("fx");
      musicGain.gain.value = loudness("music");
      filter.type = "lowpass";
      filter.Q.value = .12;
      filter.frequency.value = 20000 * Math.pow(700 / 20000, depth);
      limiter.threshold.value = -2.5;
      limiter.knee.value = 10;
      limiter.ratio.value = 12;
      limiter.attack.value = .004;
      limiter.release.value = .20;
      seaGain.connect(filter);
      filter.connect(fxGain);
      fxGain.connect(master);
      musicGain.connect(master);
      master.connect(limiter);
      limiter.connect(ctx.destination);
      ctx.addEventListener("statechange", function () {
        if (ctx.state === "running") enjoy();
        else if ((ctx.state === "interrupted" || ctx.state === "suspended") && anyOn() && gestured && !document.hidden) {
          clearTimeout(retry);
          retry = setTimeout(wake, 160);
        }
      });
      return true;
    } catch (_) { ctx = null; return false; }
  }

  function wake(force) {
    if (!ctx || !gestured || !anyOn() || document.hidden || (waking && force !== true)) return;
    if (ctx.state === "running") { enjoy(); return; }
    waking = true;
    try {
      Promise.resolve(ctx.resume()).then(function () {
        waking = false;
        if (ctx.state === "running") enjoy();
        else if (ctx.state === "interrupted" && anyOn() && !document.hidden) {
          clearTimeout(retry);
          retry = setTimeout(wake, 750);
        }
      }, function () { waking = false; });
    } catch (_) { waking = false; }
  }

  function decode(data) {
    return new Promise(function (resolve, reject) {
      try {
        var promise = ctx.decodeAudioData(data, resolve, reject);
        if (promise && promise.then) promise.then(resolve, reject);
      } catch (e) { reject(e); }
    });
  }

  function isTune(name) { return name === "theme" || name === "bait-loop" || name === "market-loop"; }
  function wanted(name) { return isTune(name) ? musicOn : fxOn; }
  function load(name) {
    if (cache.has(name)) return cache.get(name);
    if (!ctx || !gestured || !wanted(name) || document.hidden) return Promise.resolve(null);
    // The pending market tune is probed only once, in the preferred supported format.
    var formats = name === "market-loop" ? [supportsOgg ? "ogg" : "mp3"] :
      loopLength[name] && supportsOgg ? ["ogg", "mp3", "wav"] : ["mp3", "wav"];
    var cancelled = false;
    function attempt(i) {
      if (!wanted(name) || document.hidden) { cancelled = true; return Promise.resolve(null); }
      if (i === formats.length) return Promise.resolve(null);
      var ext = formats[i];
      return fetch(new URL(name + "." + ext + edition, root).href).then(function (r) {
        if (!r.ok) throw new Error("Unavailable");
        return r.arrayBuffer();
      }).then(decode).then(function (buffer) {
        return { buffer: buffer, ext: ext };
      }).catch(function () { return attempt(i + 1); });
    }
    var req = attempt(0).then(function (asset) {
      if (asset) decodedAssets.set(name, asset);
      if (name === "market-loop" && !asset && !cancelled) marketUnavailable = true;
      if (name === "paper-in" && asset) paperReady = asset;
      if (!asset && cancelled && cache.get(name) === req) cache.delete(name);
      return asset;
    });
    cache.set(name, req);
    return req;
  }

  function preloadFx() {
    if (loadingFx) return loadingFx;
    if (!fxOn || fxReady || !gestured || document.hidden) return Promise.resolve();
    var first = ["tap", "dive", "bite", "sea", "paper-in", "pencil-dot", "pencil"];
    loadingFx = Promise.all(first.map(load)).then(function () {
      // Small batches keep the first gesture and the desk cues responsive on slow connections.
      var chain = Promise.resolve();
      for (var i = 0; i < names.length; i += 6) {
        (function (batch) {
          chain = chain.then(function () {
            if (!fxOn || document.hidden) return;
            return Promise.all(batch.map(load));
          });
        })(names.slice(i,i+6));
      }
      return chain;
    }).then(function () {
      loadingFx = null;
      fxReady = names.every(function (n) { return cache.has(n); });
      if (fxOn && !document.hidden && !fxReady) preloadFx();
      ensureTheme();
      flushWarm();
    }).catch(function () { loadingFx = null; });
    return loadingFx;
  }

  function loopBounds(asset, name) {
    var length = loopLength[name] || asset.buffer.duration;
    var extra = asset.buffer.duration - length;
    var start = asset.ext === "mp3" && extra > .018 ? Math.min(extra, 1105 / 44100) : 0;
    return { start: start, end: Math.min(asset.buffer.duration, start + length) };
  }

  function dispose(v) {
    if (!voices.delete(v)) return;
    if (v.source) try { v.source.disconnect(); v.gain.disconnect(); } catch (_) {}
    if (ambient === v.handle) ambient = null;
    if (marketBed === v.handle) marketBed = null;
    if (openingVoice === v.handle) openingVoice = null;
    if (themeVoice === v) themeVoice = null;
    if (musicOn && !ducked) Promise.resolve().then(ensureTheme);
  }

  function stop(v, immediate, seconds) {
    if (!v || !voices.has(v)) return;
    if (isTune(v.name)) { stopMusic(v, immediate ? 0 : seconds); return; }
    if (v.stopped && !immediate) return;
    v.stopped = true;
    if (!v.source) { dispose(v); return; }
    var now = ctx.currentTime;
    var fade = seconds == null ? .04 : Math.max(0, Math.min(2, Number(seconds) || 0));
    try {
      if (immediate || v.when > now || !fade) {
        v.source.stop(now);
        if (immediate || v.when > now) dispose(v);
      } else {
        ramp(v.gain.gain, 0, fade, false);
        v.source.stop(now + fade);
      }
    } catch (_) { dispose(v); }
  }

  function lowPriority(name) { return name === "hover" || name === "count" || name === "pencil" || name === "market-bed" || isTune(name); }
  function reserve(name) {
    if (lowPriority(name) && voices.size >= 22) return false;
    if (voices.size >= 24) {
      var old = Array.from(voices).find(function (v) { return v.stopped || v.name === "hover" || v.name === "count" || v.name === "pencil"; });
      if (!old) old = Array.from(voices).find(function (v) { return isTune(v.name); });
      if (old) { stop(old, true); dispose(old); }
    }
    return voices.size < 24;
  }

  function warm(name) {
    if (stars.indexOf(name) < 0) return Promise.resolve(false);
    warmNames.add(name);
    if (!ctx || !fxOn || !gestured || document.hidden) return Promise.resolve(false);
    if (warmTasks.has(name)) return warmTasks.get(name);
    var work = preloadFx().then(function () {
      if (musicOn) return preloadMusic();
    }).then(function () {
      if (!fxOn || document.hidden) return false;
      return load(name).then(function (asset) { return !!asset; });
    }).finally(function () { warmTasks.delete(name); });
    warmTasks.set(name, work);
    return work;
  }

  function flushWarm() {
    if (fxReady && fxOn && !document.hidden) warmNames.forEach(function (name) { if (!cache.has(name)) warm(name); });
  }

  function coldPaper() {
    if (paperFallback) return paperFallback;
    var bytes = atob(paperPCM), buffer = ctx.createBuffer(1, bytes.length, 16000), data = buffer.getChannelData(0);
    for (var i = 0; i < bytes.length; i++) {
      var n = bytes.charCodeAt(i);
      data[i] = (n > 127 ? n - 256 : n) * paperScale / 127;
    }
    return (paperFallback = { buffer: buffer, ext: "pcm" });
  }

  function play(name, volume, option) {
    try {
      if (isTune(name)) {
        if (!musicOn || !gestured) return null;
        tune(name === "bait-loop" ? "bait" : name === "market-loop" ? "market" : "home");
        ensureTheme();
        return themeVoice && themeVoice.name === name ? themeVoice.handle : null;
      }
      if (!Ctx || !ctx || !gestured || !fxOn || document.hidden || (names.indexOf(name) < 0 && stars.indexOf(name) < 0 && marketNames.indexOf(name) < 0 && openingNames.indexOf(name) < 0)) return null;
      if (stars.indexOf(name) >= 0 && !cache.has(name)) return null;
      var nowMs = performance.now();
      if (name === "hover" && nowMs - lastHover < 125) return null;
      if (name === "count" && nowMs - lastCount < 1000 / 14) return null;
      if ((name === "tap" || name === "press") && Array.from(voices).filter(function (v) { return v.name === name; }).length >= 5) return null;
      if (!reserve(name)) return null;
      if (name === "hover") lastHover = nowMs;
      if (name === "count") lastCount = nowMs;
      if (name === "snap" && ducked) { voided = true; ramp(seaGain.gain, seaLevel(), .05, true); }
      if (name === "awake" && voided) { voided = false; ramp(seaGain.gain, seaLevel(), .08, true); }
      var opts = typeof option === "object" && option ? option : { loop: !!option };
      var vol = volume == null ? 1 : Number(volume);
      var rate = Number(opts.rate), delay = Number(opts.delay);
      if (name === "filter" && !(Number.isFinite(rate) && rate > 0)) rate = [0.94, 1, 1.07][filterIdx++ % 3];
      vol = Number.isFinite(vol) ? Math.max(0, Math.min(2, vol)) : 1;
      rate = Number.isFinite(rate) && rate > 0 ? Math.min(4, Math.max(.25, rate)) : 1;
      delay = Number.isFinite(delay) ? Math.max(0, delay) : 0;
      var v = { name: name, stopped: false, source: null, gain: null, when: ctx.currentTime + delay, volume: vol, rate: rate };
      v.handle = {
        stop: function (seconds) { try { stop(v, false, seconds); } catch (_) {} },
        level: function (value, seconds) {
          if (v.stopped || !voices.has(v)) return false;
          v.volume = Math.max(0, Math.min(2, Number(value) || 0));
          if (v.gain) ramp(v.gain.gain, v.volume, seconds == null ? .035 : Math.max(0, seconds), false);
          return true;
        },
        rate: function (value) {
          if (v.stopped || !voices.has(v)) return false;
          v.rate = Math.max(.25, Math.min(4, Number(value) || 1));
          if (v.source) ramp(v.source.playbackRate, v.rate, .045, false);
          return true;
        }
      };
      voices.add(v);
      function startAsset(asset) {
        if (!asset || v.stopped || !fxOn || document.hidden || (!opts.loop && performance.now() - nowMs > delay * 1000 + 750)) {
          dispose(v); return;
        }
        var source = ctx.createBufferSource(), gain = ctx.createGain();
        v.source = source; v.gain = gain;
        source.buffer = asset.buffer;
        source.playbackRate.value = v.rate;
        source.loop = !!opts.loop;
        var offset = Math.max(0, Math.min(asset.buffer.duration - .001, Number(opts.offset) || 0));
        if (source.loop && loopLength[name]) {
          var bounds = loopBounds(asset,name);
          source.loopStart = bounds.start;
          source.loopEnd = bounds.end;
          offset = bounds.start;
        }
        v.when = Math.max(ctx.currentTime, v.when);
        gain.gain.value = v.volume;
        if ((offset > 0 || opts.fade) && !source.loop) {
          gain.gain.setValueAtTime(0, v.when);
          gain.gain.linearRampToValueAtTime(v.volume, v.when + (opts.fade || .003));
        }
        if (name === "market-bed") {
          gain.gain.setValueAtTime(0,v.when);
          gain.gain.linearRampToValueAtTime(v.volume,v.when+.4);
        }
        if (name === "pencil") {
          gain.gain.setValueAtTime(0, v.when);
          gain.gain.linearRampToValueAtTime(v.volume, v.when + .035);
        }
        if (name === "sea") {
          gain.gain.setValueAtTime(0,v.when);
          gain.gain.linearRampToValueAtTime(v.volume,v.when+.22);
        }
        source.connect(gain);
        gain.connect(name === "sea" ? seaGain : name === "market-bed" ? marketFilter :
          openingNames.indexOf(name) >= 0 || marketNames.indexOf(name) >= 0 ? fxGain : filter);
        source.onended = function () { dispose(v); };
        v.offset = offset;
        source.start(v.when, offset);
        if (!source.loop && (Number.isFinite(opts.duration) || Number.isFinite(opts.end))) {
          var duration = (Math.min(asset.buffer.duration, Number.isFinite(opts.end) ? opts.end : asset.buffer.duration) - offset) / v.rate;
          if (Number.isFinite(opts.duration)) duration = Math.min(duration, opts.duration);
          duration = Math.max(.001, duration);
          var end = v.when + duration;
          gain.gain.setValueAtTime(v.volume, Math.max(v.when, end - .012));
          gain.gain.linearRampToValueAtTime(0, end);
          source.stop(end);
        }
      }
      if (name === "paper-in" || decodedAssets.has(name)) {
        try {
          if (name === "paper-in") { load(name); startAsset(paperReady || coldPaper()); }
          else startAsset(decodedAssets.get(name));
        } catch (_) { dispose(v); }
      } else if (openingNames.indexOf(name) >= 0) dispose(v);
      else load(name).then(startAsset).catch(function () { dispose(v); });
      return v.handle;
    } catch (_) { return null; }
  }

  function stopMusic(v, seconds) {
    if (!v || !voices.has(v)) return;
    var now = ctx.currentTime;
    seconds = seconds == null ? .04 : Math.max(0, seconds);
    var stopAt = v.when > now ? now : now + seconds;
    if (v.stopAt != null && v.stopAt <= stopAt) return;
    v.stopAt = stopAt;
    musicOffsets[v.name] = (v.offset + Math.max(0, stopAt - v.when)) % (v.length || loopLength[v.name] || v.source.buffer.duration);
    try {
      ramp(v.gain.gain, 0, Math.max(0, stopAt - now), false);
      v.source.stop(stopAt);
    } catch (_) { dispose(v); }
  }

  function stopTheme(seconds) {
    Array.from(voices).forEach(function (v) {
      if (isTune(v.name)) stopMusic(v, v.name === "bait-loop" && ducked ? Math.min(.12, seconds) : seconds);
    });
  }

  function preloadMusic() {
    if (!musicOn || !gestured || document.hidden || !ctx) return Promise.resolve();
    if (musicAssets) return musicAssets;
    musicAssets = load("theme").then(function () { return load("bait-loop"); }).finally(function () { musicAssets = null; });
    return musicAssets;
  }

  function ensureTheme() {
    if (!musicOn || ducked || introBlocks() || !ctx || !gestured || document.hidden || ctx.state !== "running") return;
    var name = tuneName === "market-loop" && (marketUnavailable || !decodedAssets.has("market-loop")) ? "theme" : tuneName;
    if (tuneName === "market-loop" && !marketUnavailable && !decodedAssets.has("market-loop")) {
      if (!cache.has("market-loop")) load("market-loop").then(ensureTheme);
      else cache.get("market-loop").then(function (a) { if (a && tuneName === "market-loop") ensureTheme(); });
    }
    if (themeVoice && themeVoice.name === name && themeVoice.stopAt == null) { preloadMusic(); return; }
    if (pendingMusic === name) return;
    pendingMusic = name;
    var ready = name === "theme" ? load(name) : load("theme").then(function () { return load(name); });
    ready.then(function (asset) {
      if (pendingMusic === name) pendingMusic = null;
      // A failed offline theme prefetch leaves the normal format fallback available.
      if (!asset && name === "theme" && !cache.has(name)) { ensureTheme(); return; }
      if (!asset || !musicOn || ducked || document.hidden || ctx.state !== "running" || name !== (tuneName === "market-loop" && !decodedAssets.has("market-loop") ? "theme" : tuneName) || introBlocks()) return;
      if (themeVoice && themeVoice.name === name && themeVoice.stopAt == null) return;
      var prior = themeVoice, crossing = prior && prior.stopAt == null && prior.name !== name;
      var fading = Array.from(voices).filter(function (v) { return isTune(v.name) && v !== prior; });
      fading.forEach(function (v) { stopMusic(v, .035); });
      if (!reserve(name)) return;
      var source = ctx.createBufferSource(), gain = ctx.createGain();
      var bounds = loopBounds(asset,name), now = ctx.currentTime;
      // Songs never sound together: the one before fades out first and keeps its place for its return.
      if (crossing) stopMusic(prior,.3);
      var quiet = Array.from(voices).reduce(function (t, x) { return isTune(x.name) && x.stopAt ? Math.max(t,x.stopAt) : t; }, now);
      var when = Math.max(quiet,musicResumeAt);
      source.buffer = asset.buffer; source.loop = true;
      source.loopStart = bounds.start; source.loopEnd = bounds.end;
      gain.gain.value = 0; source.connect(gain); gain.connect(musicGain);
      var offset = musicOffsets[name] % (bounds.end-bounds.start);
      var v = { name: name, source: source, gain: gain, when: when, offset: offset, length: bounds.end-bounds.start, stopAt: null };
      v.handle = { stop: function (seconds) { stopMusic(v, seconds); } };
      themeVoice = v; voices.add(v);
      source.onended = function () { dispose(v); };
      gain.gain.setValueAtTime(0,now); gain.gain.setValueAtTime(0,when);
      gain.gain.linearRampToValueAtTime(name === "bait-loop" ? .52 : themeVolume, when + (crossing ? .5 : musicFadeSeconds));
      source.start(when,bounds.start+offset);
      if (marketOpen) bedRoom(.8);
      if (!fxOn || fxReady) preloadMusic();
    }).catch(function () { if (pendingMusic === name) pendingMusic = null; });
  }

  function tune(value) {
    var next = value === "bait" ? "bait-loop" : value === "market" ? "market-loop" : "theme";
    if (tuneName === next) return;
    tuneName = next;
    if (!ducked) {
      musicResumeAt = ctx ? ctx.currentTime : 0;
      musicFadeSeconds = next === "market-loop" ? .8 : .6;
      ensureTheme();
    }
  }

  function enjoy() {
    if (!ctx || !gestured || !anyOn() || ctx.state !== "running" || document.hidden) return;
    if (introBlocks()) { if (introPhase === "film") syncOpening(); return; }
    ensureTheme();
    if (fxOn) {
      if (marketOpen) warmMarket();
      if (!ambient) {
        ramp(seaGain.gain,seaLevel(),.10,true);
        ambient = play("sea",1,true);
      }
      preloadFx();
    }
    flushWarm();
  }

  function activate() {
    if (!gestured || !anyOn() || document.hidden || !init()) return;
    clearTimeout(parking);
    wake(true);
    enjoy();
  }

  function parkIfOff() {
    clearTimeout(parking);
    if (ctx && !anyOn()) {
      parking = setTimeout(function () {
        if (!ctx || anyOn()) return;
        try { Promise.resolve(ctx.suspend()).catch(function () {}); } catch (_) {}
      }, 100);
    }
  }

  function setPreferences(nextFx,nextMusic) {
    var oldFx=fxOn, oldMusic=musicOn;
    fxOn=!!nextFx; musicOn=!!nextMusic;
    try {
      if (fxOn!==oldFx) localStorage.setItem(keyFx,fxOn ? "on" : "off");
      if (musicOn!==oldMusic) localStorage.setItem(keyMusic,musicOn ? "on" : "off");
    } catch (_) {}
    if (ctx && fxOn!==oldFx) {
      if (!fxOn) {
        Array.from(voices).forEach(function (v) { if (!isTune(v.name)) stop(v,false); });
        ambient=null; marketBed=null; openingVoice=null;
        ramp(seaGain.gain,0,.04,false);
      } else {
        ramp(seaGain.gain,seaLevel(),.10,true);
        if (marketOpen) warmMarket();
        if (introPhase === "loading" || introPhase === "waiting") prepareOpening();
      }
    }
    if (ctx && musicOn!==oldMusic) {
      if (!musicOn) stopTheme(.05);
      else if (!ducked) { musicResumeAt=ctx.currentTime; musicFadeSeconds=1.5; }
      if (marketOpen) bedRoom(.4);
    }
    if (anyOn()) activate(); else parkIfOff();
    if (fxOn!==oldFx || musicOn!==oldMusic) notify();
  }

  // The main song is fetched and decoded before the first tap, so that tap is answered with music at once.
  function prepareTheme() {
    var Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!musicOn || !Offline || cache.has("theme")) return;
    var ext = supportsOgg ? "ogg" : "mp3";
    var req = fetch(new URL("theme." + ext + edition, root).href).then(function (r) {
      if (!r.ok) throw new Error("Unavailable");
      return r.arrayBuffer();
    }).then(function (data) {
      return new Promise(function (yes, no) { new Offline(2, 1, 44100).decodeAudioData(data, yes, no); });
    }).then(function (buffer) {
      var asset = { buffer: buffer, ext: ext };
      decodedAssets.set("theme", asset);
      return asset;
    }).catch(function () {
      if (cache.get("theme") === req) cache.delete("theme");
      return null;
    });
    cache.set("theme", req);
  }

  // Browsers keep a page silent until its first tap. Some lift that rule, for example after a tap on the page before.
  // The intro gate keeps the theme silent even when the browser has already allowed playback.
  function startUnasked() {
    if (gestured || !anyOn() || document.hidden) return;
    var probe;
    try { probe = new Ctx(); } catch (_) { return; }
    setTimeout(function () {
      var free = probe.state === "running";
      try { probe.close(); } catch (_) {}
      if (free && !gestured && anyOn() && !document.hidden) { gestured = true; activate(); }
    }, 120);
  }

  function gesture(event) {
    if (!event.isTrusted) return;
    gestured=true;
    if (button && button.contains(event.target) && !menuOwned()) return;
    activate();
  }

  function visibility() {
    if (!ctx || !gestured) return;
    if (document.hidden) {
      hiddenSince = performance.now();
      Array.from(voices).forEach(function (v) { if (v.name === "pencil") stop(v,false); });
      clearTimeout(retry);
      try { Promise.resolve(ctx.suspend()).catch(function () {}); } catch (_) {}
    } else if (anyOn()) {
      if (hiddenSince) { introWall += performance.now()-hiddenSince; hiddenSince = 0; introFrame=0; }
      if (tuneName === "bait-loop" && window.AnBait && !AnBait.isOpen()) tune("home");
      wake(true);
    }
  }

  function introBlocks() { return introPhase !== "done"; }

  function prepareOpening() {
    if (!fxOn || openingWork || !Ctx) return;
    var Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!Offline) return;
    // Decode the opening without unlocking the live device. No other file starts until it finishes.
    var offline = new Offline(2, 1, 44100);
    function prefetch(name) {
      if (!fxOn) return Promise.resolve(null);
      return fetch(new URL(name+".mp3"+edition,root).href).then(function (r) {
        if (!r.ok) return null;
        return r.arrayBuffer().then(function (data) { return offline.decodeAudioData(data); });
      }).then(function (b) {
        if (!b) return null;
        var asset={buffer:b,ext:"mp3"};
        decodedAssets.set(name,asset); cache.set(name,Promise.resolve(asset));
        return asset;
      }).catch(function () { return null; });
    }
    openingWork=prefetch("opening").then(function (a) {
      openingReady=a;
      return prefetch("opening-cast");
    }).then(function (a) { castReady=a; }).catch(function () {});
    return openingWork;
  }

  function introPosition() {
    var elapsed=(performance.now()-introWall)/1000;
    return Math.max(0,Math.min(11.25,introAt+Math.max(0,Math.min(elapsed,11.25))));
  }

  function stopOpening(seconds) {
    if (openingVoice) openingVoice.stop(seconds);
    openingVoice=null;
  }

  function syncOpening(at) {
    if (!introAllowed || !openingReady || !gestured || !fxOn || !ctx || ctx.state!=="running" ||
        document.hidden || introPhase!=="film") return;
    // The file starts with 150 ms of silence. Start its audible part on the real first picture.
    if (introAt===0) return;
    var pos=typeof at==="number" ? at : introPosition();
    var v=Array.from(voices).find(function (x) { return x.handle===openingVoice && !x.stopped; });
    if (v && Math.abs(v.offset+ctx.currentTime-v.when-pos)<=.036) return;
    if (v) stopOpening(.025);
    openingVoice=play("opening",1,{offset:pos,fade:v?.008:pos<.18?.003:.060});
  }

  function introCue(event) {
    var x=event.detail||{}, at=Number(x.at)||0;
    if (x.cue==="start") {
      stopOpening(.12);
      introPhase="casting";
      castUntil=ctx ? ctx.currentTime+.9 : 0;
      if (castReady && fxOn && gestured) play("opening-cast",.9);
      return;
    }
    if (introPhase==="film") {
      introAt=at;introWall=performance.now();
      syncOpening(at);
    }
  }

  function watchIntro(now) {
    var state=window.AnIntro && AnIntro.debug && AnIntro.debug();
    var phase=state && state.phase();
    if (phase) introSeen=true;
    if (phase==="loading" && introPhase==="waiting") { introPhase="loading"; prepareOpening(); }
    if (phase==="film" && introPhase!=="film") {
      introPhase="film";introAllowed=!!openingReady;introAt=0;introWall=performance.now();introFrame=now;
      syncOpening(0);
    }
    if (phase==="title" && introPhase!=="title") {
      // Only the natural finish leaves the cinematic tail running.
      if (introPhase!=="film" || introAt<9.8 || introPosition()<11.17) stopOpening(.12);
      introPhase="title";
    }
    if (!phase && (introSeen || document.readyState!=="loading")) {
      if (introPhase!=="casting" || !ctx || ctx.currentTime>=castUntil || !anyOn()) {
        if (introPhase!=="done") { introPhase="done"; enjoy(); }
        return;
      }
    }
    if (introPhase==="film" && !document.hidden) {
      // Intro limits each visible animation step to 50 ms. Match that clock after a stalled frame.
      var gap=now-introFrame;
      if (introFrame && gap>65 && performance.now()-introWall>gap*.75) {
        introWall+=gap-50;
        syncOpening();
      }
      if (!openingVoice && gestured) syncOpening();
      introFrame=now;
    }
    requestAnimationFrame(watchIntro);
  }

  function bedTarget() {
    // Keep the bed audible under the fallback theme, but below the market song.
    var underTune=musicOn && themeVoice && themeVoice.name==="market-loop" && themeVoice.stopAt==null ? .75 : 1;
    return (marketTab==="stall" ? .56 : marketTab==="auction" ? .43 : .18)*(marketHushed?.12:1)*underTune;
  }

  function bedRoom(seconds) {
    if (!ctx || !marketOpen) return;
    if (marketBed && !marketBed.level(bedTarget(),seconds==null?.4:seconds)) marketBed=null;
    ramp(marketFilter.frequency,marketTab==="stall"?18000:marketTab==="auction"?4800:1100,.4,false);
  }

  function warmMarket() {
    if (!marketOpen || !fxOn || !gestured || !ctx || document.hidden) return;
    if (!marketBed) {
      Array.from(voices).forEach(function (v) { if (v.name==="market-bed") stop(v,true); });
      marketBed=play("market-bed",0,{loop:true});
      bedRoom(.4);
    }
    if (marketBatch) return;
    if (marketNames.every(function (n) { return cache.has(n); })) return;
    var first=["mk-open","mk-close","mk-flap","market-bed"];
    marketBatch=Promise.all(first.map(load)).then(function () {
      var chain=Promise.resolve();
      for (var i=0;i<marketNames.length;i+=5) (function (batch) {
        chain=chain.then(function () { if (marketOpen && fxOn) return Promise.all(batch.map(load)); });
      })(marketNames.slice(i,i+5));
      return chain;
    }).finally(function () { marketBatch=null; });
  }

  function variant(prefix,count,last) {
    var i=(last+1+Math.floor(Math.random()*(count-1)))%count;
    return {i:i,name:prefix+(i===0?"":"-"+(i+1))};
  }

  function marketCue(event) {
    var x=event.detail||{}, cue=x.cue;
    if (cue==="open") {
      if (!marketOpen) { marketOpen=true;marketEpoch++;marketTab="stall";marketHushed=false; }
      if (ctx) ramp(seaGain.gain,seaLevel(),.4,false);
      tune("market"); warmMarket(); play("mk-open",.94); return;
    }
    if (cue==="close") {
      marketOpen=false;marketEpoch++;clearTimeout(hushTimer);marketHushed=false;sale=null;
      if (marketBed) marketBed.stop(.4);
      marketBed=null;
      Array.from(voices).forEach(function (v) { if (v.name.indexOf("mk-")===0 && !v.stopped) stop(v,false,.10); });
      play("mk-close",.9);tune("home");
      if (ctx) ramp(seaGain.gain,seaLevel(),.4,false);
      return;
    }
    if (!marketOpen) return;
    if (cue==="tab") { marketTab=x.tab;bedRoom();return; }
    if (cue==="pack") { var p=variant("mk-pack",3,packIdx);packIdx=p.i;play(p.name,.83);return; }
    if (cue==="buyer-in") { var b=variant("mk-buyer",4,buyerIdx);buyerIdx=b.i;play(b.name,.85);return; }
    if (cue==="offer") {
      // The current round holds the base price; the fifth is the entire allowed rate span.
      var m=window.AnGacha && AnGacha.state.market, base=m && m.round && m.round.basePrice;
      var ratio=base>0?x.offer/base:1;
      var step=Math.max(0,Math.min(3,Math.round(1.5+Math.log2(Math.max(.01,ratio))*2)));
      var rate=Math.pow(2,[0,2,5,7][step]/12);
      play("mk-offer",.84,{rate:rate,delay:.30});return;
    }
    if (cue==="pay") {
      // commitSale emits pay before hammer in the same task. Defer the decision until all cues arrive.
      var current={epoch:marketEpoch,amount:Number(x.amount)||0,hammer:false};
      sale=current;
      Promise.resolve().then(function () {
        if (!marketOpen || marketEpoch!==current.epoch) return;
        var name=current.amount<100?"mk-pay-small":current.amount<1000?"mk-pay-medium":"mk-pay";
        play(name,.9,{delay:current.hammer?.25:0});
        if (sale===current) sale=null;
      });
      return;
    }
    if (cue==="hammer") {
      if (sale) sale.hammer=true;
      marketHushed=true;bedRoom(.035);clearTimeout(hushTimer);
      hushTimer=setTimeout(function () { marketHushed=false;bedRoom(.4); },500);
      play("mk-hammer",1);return;
    }
    if (cue==="regret") { play("mk-regret",.95,{delay:.70,end:.70+.40*Math.min(1,Math.max(0,(Number(x.regret)||0)*2))});return; }
    if (cue==="no-regret") { play("mk-best",.96,{delay:.70});return; }
    if (["flap","walk","insult"].indexOf(cue)>=0) play("mk-"+cue,.82);
  }

  function exchangeCue(event) {
    var x=event.detail||{};
    play(x.cleared?"pos-clear":x.kind==="debt"?"pos-pay":"pos-exchange",.95);
  }

  window.addEventListener("anintro",introCue);
  window.addEventListener("anmarket",marketCue);
  document.addEventListener("anexchange",exchangeCue);
  document.addEventListener("DOMContentLoaded",function () {
    if (window.AnIntro && AnIntro.isOpen()) {
      // Fetch and decode the film first, then its cast; only then warm the theme.
      prepareOpening();
      if (openingWork) openingWork.then(prepareTheme);
      else prepareTheme();
      requestAnimationFrame(watchIntro);
    } else {
      introPhase="done";
      prepareTheme();
      enjoy();
    }
  });

  window.AnSound = {
    play: play,
    warm: warm,
    tune: tune,
    fx: function (value) {
      if (arguments.length) setPreferences(value,musicOn);
      return fxOn;
    },
    level: level,
    music: function (value) {
      if (arguments.length) setPreferences(fxOn,value);
      return musicOn;
    },
    duck: function (value) {
      var next=!!value;
      if (next===ducked) return;
      ducked=next; voided=false;
      if (ctx) {
        try {
          ramp(seaGain.gain,seaLevel(),.08,true);
          if (ducked) stopTheme(.5);
          else {
            musicResumeAt=ctx.currentTime+1;
            musicFadeSeconds=1.5;
            ensureTheme();
          }
        } catch (_) {}
      }
    },
    under: function (amount) {
      depth=Math.max(0,Math.min(1,Number(amount)||0));
      if (ctx) try { ramp(filter.frequency,20000*Math.pow(700/20000,depth),.045,true); } catch (_) {}
    }
  };

  updateButton();
  if (!Ctx) return;
  if (button) button.addEventListener("click",function (event) {
    if (menuOwned()) return;
    if (event.isTrusted) gestured=true;
    var next=!anyOn();
    setPreferences(next,next);
  });
  document.addEventListener("pointerdown",gesture,true);
  document.addEventListener("touchend",gesture,true);
  document.addEventListener("keydown",gesture,true);
  document.addEventListener("click",gesture,true);
  if (document.readyState === "complete") startUnasked(); else window.addEventListener("load",startUnasked);
  document.addEventListener("visibilitychange",visibility);
  window.addEventListener("pageshow",wake);
  window.addEventListener("focus",wake);
})();
