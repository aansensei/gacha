// Owns audio playback and preferences without building the game's menu.
(function () {
  "use strict";
  var Ctx = window.AudioContext || window.webkitAudioContext;
  var names = [
    "tap", "dive", "bite", "sea", "approach", "reel", "upgrade", "snap",
    "awake", "breach", "cutin", "flip", "stamp", "reveal-low", "reveal-sr",
    "reveal-ssr", "reveal-ur", "coins", "press", "hover", "cast", "cast-ten",
    "open", "close", "filter", "turn", "new", "land", "haul", "denied",
    "count", "approve", "bankrupt", "poke-1", "poke-2", "poke-3", "milestone", "skip"
  ];
  var loopLength = { sea: 24, reel: 2, theme: 48 };
  var root = new URL("../audio/", document.currentScript.src);
  var keyFx = "an_gacha_sound", keyMusic = "an_gacha_music";
  var fxOn = true, musicOn = true, gestured = false, ducked = false, voided = false, depth = 0;
  var ctx, master, filter, seaGain, musicGain, limiter, ambient = null;
  var voices = new Set(), cache = new Map(), button = document.getElementById("sound");
  var loadingFx = null, fxReady = false, pendingMusic = null;
  var themeVoice = null, themeOffset = 0, musicResumeAt = 0, themeVolume = .48;
  var retry = 0, waking = false, parking = 0, supportsOgg = false;
  var lastHover = -Infinity, lastCount = -Infinity, filterIdx = 0;

  try {
    var savedFx = localStorage.getItem(keyFx), savedMusic = localStorage.getItem(keyMusic);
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

  function seaLevel() {
    return fxOn ? (ducked ? (voided ? .05 : .42) : 1) : 0;
  }

  function init() {
    if (ctx) return true;
    if (!Ctx) return false;
    try {
      ctx = new Ctx();
      master = ctx.createGain();
      filter = ctx.createBiquadFilter();
      seaGain = ctx.createGain();
      musicGain = ctx.createGain();
      limiter = ctx.createDynamicsCompressor();
      master.gain.value = .88;
      seaGain.gain.value = 0;
      musicGain.gain.value = 0;
      filter.type = "lowpass";
      filter.Q.value = .12;
      filter.frequency.value = 20000 * Math.pow(700 / 20000, depth);
      limiter.threshold.value = -2.5;
      limiter.knee.value = 10;
      limiter.ratio.value = 2;
      limiter.attack.value = .004;
      limiter.release.value = .20;
      seaGain.connect(filter);
      filter.connect(master);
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

  function wanted(name) { return name === "theme" ? musicOn : fxOn; }
  function load(name) {
    if (cache.has(name)) return cache.get(name);
    if (!ctx || !gestured || !wanted(name) || document.hidden) return Promise.resolve(null);
    var formats = loopLength[name] && supportsOgg ? ["ogg", "mp3", "wav"] : ["mp3", "wav"];
    var cancelled = false;
    function attempt(i) {
      if (!wanted(name) || document.hidden) { cancelled = true; return Promise.resolve(null); }
      if (i === formats.length) return Promise.resolve(null);
      var ext = formats[i];
      return fetch(new URL(name + "." + ext, root).href).then(function (r) {
        if (!r.ok) throw new Error("Unavailable");
        return r.arrayBuffer();
      }).then(decode).then(function (buffer) {
        return { buffer: buffer, ext: ext };
      }).catch(function () { return attempt(i + 1); });
    }
    var req = attempt(0).then(function (asset) {
      if (!asset && cancelled && cache.get(name) === req) cache.delete(name);
      return asset;
    });
    cache.set(name, req);
    return req;
  }

  function preloadFx() {
    if (!fxOn || fxReady || loadingFx || !gestured || document.hidden) return;
    var first = ["tap", "dive", "bite", "sea"];
    loadingFx = Promise.all(first.map(load)).then(function () {
      if (!fxOn || document.hidden) return;
      return Promise.all(names.map(load));
    }).then(function () {
      loadingFx = null;
      fxReady = names.every(function (n) { return cache.has(n); });
      if (fxOn && !document.hidden && !fxReady) preloadFx();
      ensureTheme();
    }).catch(function () { loadingFx = null; });
  }

  function loopBounds(asset, name) {
    var length = loopLength[name] || asset.buffer.duration;
    var extra = asset.buffer.duration - length;
    var start = asset.ext === "mp3" && extra > .018 ? Math.min(extra, 1105 / 44100) : 0;
    return { start: start, end: Math.min(asset.buffer.duration, start + length) };
  }

  function dispose(v) {
    voices.delete(v);
    if (v.source) try { v.source.disconnect(); v.gain.disconnect(); } catch (_) {}
    if (ambient === v.handle) ambient = null;
    if (!themeVoice && !pendingMusic && musicOn && !ducked) ensureTheme();
  }

  function stop(v, immediate) {
    if (!v || v.stopped) {
      if (immediate && v) {
        try { if (v.source) v.source.stop(ctx.currentTime); } catch (_) {}
        dispose(v);
      }
      return;
    }
    v.stopped = true;
    if (!v.source) { dispose(v); return; }
    var now = ctx.currentTime;
    try {
      if (immediate || v.when > now) {
        v.source.stop(now);
        dispose(v);
      } else {
        ramp(v.gain.gain, 0, .04, false);
        v.source.stop(now + .04);
      }
    } catch (_) { dispose(v); }
  }

  function lowPriority(name) { return name === "hover" || name === "count"; }
  function reserve(name) {
    if (lowPriority(name) && voices.size >= 22) return false;
    if (voices.size >= 24) {
      var old = Array.from(voices).find(function (v) { return lowPriority(v.name); });
      if (old) stop(old, true);
    }
    return voices.size < 24;
  }

  function play(name, volume, option) {
    try {
      if (name === "theme") {
        if (!musicOn || !gestured) return null;
        ensureTheme();
        return themeVoice ? themeVoice.handle : null;
      }
      if (!Ctx || !ctx || !gestured || !fxOn || document.hidden || names.indexOf(name) < 0) return null;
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
      var v = { name: name, stopped: false, source: null, gain: null, when: ctx.currentTime + delay };
      v.handle = { stop: function () { try { stop(v, false); } catch (_) {} } };
      voices.add(v);
      load(name).then(function (asset) {
        if (!asset || v.stopped || !fxOn || document.hidden || (!opts.loop && performance.now() - nowMs > delay * 1000 + 750)) {
          dispose(v); return;
        }
        var source = ctx.createBufferSource(), gain = ctx.createGain();
        v.source = source; v.gain = gain;
        source.buffer = asset.buffer;
        source.playbackRate.value = rate;
        source.loop = !!opts.loop;
        var offset = 0;
        if (source.loop && loopLength[name]) {
          var bounds = loopBounds(asset,name);
          source.loopStart = bounds.start;
          source.loopEnd = bounds.end;
          offset = bounds.start;
        }
        v.when = Math.max(ctx.currentTime, v.when);
        gain.gain.value = vol;
        if (name === "sea") {
          gain.gain.setValueAtTime(0,v.when);
          gain.gain.linearRampToValueAtTime(vol,v.when+.22);
        }
        source.connect(gain);
        gain.connect(name === "sea" ? seaGain : filter);
        source.onended = function () { dispose(v); };
        source.start(v.when, offset);
      }).catch(function () { dispose(v); });
      return v.handle;
    } catch (_) { return null; }
  }

  function themeEnded(v) {
    if (v.stopAt != null) themeOffset = (v.offset + Math.max(0,v.stopAt-v.when)) % loopLength.theme;
    dispose(v);
    if (themeVoice === v) themeVoice = null;
    ensureTheme();
  }

  function stopTheme(seconds) {
    var v = themeVoice;
    if (!v || !ctx) return;
    var now = ctx.currentTime;
    var stopAt = v.when > now ? now : now + seconds;
    if (v.stopAt != null && v.stopAt <= stopAt) return;
    v.stopAt = stopAt;
    try {
      ramp(musicGain.gain, 0, Math.max(0,stopAt-now), false);
      v.source.stop(stopAt);
    } catch (_) { themeEnded(v); }
  }

  function ensureTheme() {
    if (!musicOn || ducked || !ctx || !gestured || document.hidden || ctx.state !== "running" || themeVoice || pendingMusic) return;
    if (fxOn && !fxReady) { preloadFx(); return; }
    pendingMusic = load("theme").then(function (asset) {
      pendingMusic = null;
      if (!asset || !musicOn || ducked || document.hidden || ctx.state !== "running" || themeVoice || (fxOn && !fxReady) || !reserve("theme")) return;
      var source = ctx.createBufferSource(), gain = ctx.createGain();
      var bounds = loopBounds(asset,"theme"), when = Math.max(ctx.currentTime,musicResumeAt);
      source.buffer = asset.buffer;
      source.loop = true;
      source.loopStart = bounds.start;
      source.loopEnd = bounds.end;
      gain.gain.value = 1;
      source.connect(gain);
      gain.connect(musicGain);
      var offset = themeOffset % (bounds.end-bounds.start);
      var v = { name: "theme", source: source, gain: gain, when: when, offset: offset, stopAt: null };
      v.handle = { stop: function () { stopTheme(.04); } };
      themeVoice = v;
      voices.add(v);
      source.onended = function () { themeEnded(v); };
      var now = ctx.currentTime;
      hold(musicGain.gain,now);
      musicGain.gain.setValueAtTime(0,now);
      musicGain.gain.setValueAtTime(0,when);
      musicGain.gain.linearRampToValueAtTime(themeVolume,when+1.5);
      source.start(when,bounds.start+offset);
    }).catch(function () { pendingMusic = null; });
  }

  function enjoy() {
    if (!ctx || !gestured || !anyOn() || ctx.state !== "running" || document.hidden) return;
    if (fxOn) {
      if (!ambient) {
        ramp(seaGain.gain,seaLevel(),.10,true);
        ambient = play("sea",1,true);
      }
      preloadFx();
    }
    ensureTheme();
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
        Array.from(voices).forEach(function (v) { if (v.name!=="theme") stop(v,false); });
        ambient=null;
        ramp(seaGain.gain,0,.04,false);
      } else ramp(seaGain.gain,seaLevel(),.10,true);
    }
    if (ctx && musicOn!==oldMusic) {
      if (!musicOn) stopTheme(.05);
      else if (!ducked) musicResumeAt=ctx.currentTime;
    }
    if (anyOn()) activate(); else parkIfOff();
    if (fxOn!==oldFx || musicOn!==oldMusic) notify();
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
      clearTimeout(retry);
      try { Promise.resolve(ctx.suspend()).catch(function () {}); } catch (_) {}
    } else if (anyOn()) wake(true);
  }

  window.AnSound = {
    play: play,
    fx: function (value) {
      if (arguments.length) setPreferences(value,musicOn);
      return fxOn;
    },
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
  document.addEventListener("visibilitychange",visibility);
  window.addEventListener("pageshow",wake);
  window.addEventListener("focus",wake);
})();
