(function () {
  "use strict";

  var Ctx = window.AudioContext || window.webkitAudioContext;
  var names = ["tap", "dive", "bite", "sea", "approach", "reel", "upgrade", "snap",
    "awake", "breach", "cutin", "flip", "stamp", "reveal-low", "reveal-sr",
    "reveal-ssr", "reveal-ur", "coins"];
  var loopLength = { sea: 24, reel: 2 };
  var root = new URL("../audio/", document.currentScript.src);
  var key = "an_gacha_sound";
  // Sound is on unless the visitor has turned it off. Browsers let it start with the first tap or key.
  var enabled = true, unlocked = false, ducked = false, depth = 0;
  var ctx, master, filter, seaGain, limiter, ambient, loading = false;
  var buttons = document.getElementById("sound"), voices = new Set(), cache = new Map();
  var supportsOgg = false, retry = 0, waking = false;
  try {
    enabled = localStorage.getItem(key) !== "off";
    supportsOgg = !!document.createElement("audio").canPlayType("audio/ogg; codecs=vorbis");
  } catch (_) {}

  function update() {
    if (!buttons) return;
    buttons.hidden = !Ctx;
    buttons.textContent = enabled ? "Sound on" : "Sound off";
    buttons.setAttribute("aria-pressed", String(enabled));
  }

  function setParam(param, value, duration) {
    var now = ctx.currentTime;
    if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
    else { var previous = param.value; param.cancelScheduledValues(now); param.setValueAtTime(previous, now); }
    param.setTargetAtTime(value, now, duration || .025);
  }

  function wake(force) {
    if (!ctx || !enabled || !unlocked || document.hidden || (waking && force !== true)) return;
    if (ctx.state === "running") { ensureSea(); return; }
    waking = true;
    try {
      Promise.resolve(ctx.resume()).then(function () {
        waking = false;
        if (ctx.state === "running") ensureSea();
        else if (ctx.state === "interrupted" && enabled && !document.hidden) {
          clearTimeout(retry);
          retry = setTimeout(wake, 750);
        }
      }, function () { waking = false; });
    } catch (_) { waking = false; }
  }

  function init() {
    if (ctx) return true;
    if (!Ctx) return false;
    try {
      ctx = new Ctx();
      master = ctx.createGain();
      filter = ctx.createBiquadFilter();
      seaGain = ctx.createGain();
      limiter = ctx.createDynamicsCompressor();
      master.gain.value = .88;
      seaGain.gain.value = ducked ? .42 : 1;
      filter.type = "lowpass";
      filter.frequency.value = 20000 * Math.pow(700 / 20000, depth);
      filter.Q.value = .12;
      limiter.threshold.value = -5;
      limiter.knee.value = 12;
      limiter.ratio.value = 4;
      limiter.attack.value = .003;
      limiter.release.value = .18;
      seaGain.connect(filter);
      filter.connect(master);
      master.connect(limiter);
      limiter.connect(ctx.destination);
      ctx.addEventListener("statechange", function () {
        if (ctx.state === "interrupted" && enabled && unlocked && !document.hidden) {
          clearTimeout(retry);
          retry = setTimeout(wake, 160);
        } else if (ctx.state === "running") ensureSea();
      });
      return true;
    } catch (_) { ctx = null; return false; }
  }

  function decode(data) {
    return new Promise(function (resolve, reject) {
      try {
        var promise = ctx.decodeAudioData(data, resolve, reject);
        if (promise && promise.then) promise.then(resolve, reject);
      } catch (error) { reject(error); }
    });
  }

  function load(name) {
    if (cache.has(name)) return cache.get(name);
    if (!enabled || !unlocked || !ctx) return Promise.resolve(null);
    var extensions = loopLength[name] && supportsOgg ? ["ogg", "mp3", "wav"] : ["mp3", "wav"];
    var cancelled = false;
    function attempt(i) {
      if (!enabled) { cancelled = true; return Promise.resolve(null); }
      if (i >= extensions.length) return Promise.resolve(null);
      var ext = extensions[i];
      return fetch(new URL(name + "." + ext, root).href).then(function (response) {
        if (!response.ok) throw new Error("Unavailable");
        return response.arrayBuffer();
      }).then(decode).then(function (buffer) {
        return { buffer: buffer, ext: ext };
      }).catch(function () { return attempt(i + 1); });
    }
    var req = attempt(0).then(function (asset) {
      if (!asset && cancelled) cache.delete(name);
      return asset;
    });
    cache.set(name, req);
    return req;
  }

  function preload() {
    if (loading) return;
    loading = true;
    Promise.all(names.slice(0, 4).map(load)).then(function () {
      ensureSea();
      if (!enabled) { loading = false; return; }
      names.slice(4).forEach(load);
    }).catch(function () { loading = false; });
  }

  function dispose(v) {
    voices.delete(v);
    if (v.source) {
      try { v.source.disconnect(); v.gain.disconnect(); } catch (_) {}
    }
    if (ambient === v.handle) ambient = null;
  }

  function stop(v) {
    if (v.stopped) return;
    v.stopped = true;
    if (!v.source) { dispose(v); return; }
    var now = ctx.currentTime;
    try {
      if (v.when > now) {
        v.source.stop(now);
      } else {
        var g = v.gain.gain;
        if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(now);
        else { var level = g.value; g.cancelScheduledValues(now); g.setValueAtTime(level, now); }
        g.linearRampToValueAtTime(0, now + .04);
        v.source.stop(now + .04);
      }
    } catch (_) { dispose(v); }
  }

  function play(name, volume, option) {
    try {
      if (!enabled || !unlocked || !ctx || document.hidden || names.indexOf(name) < 0) return null;
      if (voices.size >= 24 || (name === "tap" && Array.from(voices).filter(function (v) {
        return v.name === "tap";
      }).length >= 5)) return null;
      var opts = typeof option === "object" && option ? option : { loop: !!option };
      var vol = volume == null ? 1 : Number(volume);
      var rate = Number(opts.rate), delay = Number(opts.delay);
      vol = Number.isFinite(vol) ? Math.max(0, Math.min(2, vol)) : 1;
      rate = Number.isFinite(rate) && rate > 0 ? Math.min(4, Math.max(.25, rate)) : 1;
      delay = Number.isFinite(delay) ? Math.max(0, delay) : 0;
      var v = { name: name, stopped: false, source: null, gain: null, when: ctx.currentTime + delay };
      var asked = performance.now();
      v.handle = { stop: function () { try { stop(v); } catch (_) {} } };
      voices.add(v);
      load(name).then(function (asset) {
        if (!asset || v.stopped || !enabled || document.hidden ||
            (!opts.loop && performance.now() - asked > delay * 1000 + 750)) {
          dispose(v); return;
        }
        var source = ctx.createBufferSource(), gain = ctx.createGain();
        v.source = source; v.gain = gain;
        source.buffer = asset.buffer;
        source.playbackRate.value = rate;
        source.loop = !!opts.loop;
        var start = 0;
        if (source.loop && loopLength[name]) {
          var exact = loopLength[name], extra = asset.buffer.duration - exact;
          // A browser that exposes MP3 encoder padding can still avoid looping it.
          if (asset.ext === "mp3" && extra > .018) start = Math.min(extra, 1105 / 44100);
          source.loopStart = start;
          source.loopEnd = Math.min(asset.buffer.duration, start + exact);
        }
        gain.gain.value = vol;
        source.connect(gain);
        gain.connect(name === "sea" ? seaGain : filter);
        source.onended = function () { dispose(v); };
        v.when = Math.max(ctx.currentTime, v.when);
        source.start(v.when, start);
      }).catch(function () { dispose(v); });
      return v.handle;
    } catch (_) { return null; }
  }

  function ensureSea() {
    if (!ambient && enabled && unlocked && ctx && ctx.state === "running" && !document.hidden) {
      ambient = play("sea", 1, true);
    }
  }

  function activate() {
    if (!enabled || !init()) return;
    unlocked = true;
    wake(true);
    preload();
    ensureSea();
  }

  function toggle() {
    enabled = !enabled;
    try { localStorage.setItem(key, enabled ? "on" : "off"); } catch (_) {}
    update();
    if (enabled) {
      if (ctx) setParam(master.gain, .88, .015);
      activate();
    } else {
      Array.from(voices).forEach(stop);
      ambient = null;
      if (ctx) {
        setParam(master.gain, 0, .012);
        setTimeout(function () {
          if (!enabled && ctx) try { Promise.resolve(ctx.suspend()).catch(function () {}); } catch (_) {}
        }, 65);
      }
    }
  }

  function gesture(event) {
    if (!enabled) return;
    if (buttons && (event.target === buttons || buttons.contains(event.target))) return;
    if (!unlocked) activate();
    else wake(true);
  }

  function visibility() {
    if (!ctx || !unlocked) return;
    if (document.hidden) {
      try { Promise.resolve(ctx.suspend()).catch(function () {}); } catch (_) {}
    } else wake();
  }

  window.AnSound = {
    play: play,
    duck: function (value) {
      ducked = !!value;
      if (ctx) try { setParam(seaGain.gain, ducked ? .42 : 1, .08); } catch (_) {}
    },
    under: function (amount) {
      depth = Math.max(0, Math.min(1, Number(amount) || 0));
      if (ctx) try { setParam(filter.frequency, 20000 * Math.pow(700 / 20000, depth), .045); } catch (_) {}
    }
  };

  update();
  if (!Ctx) return;
  if (buttons) buttons.addEventListener("click", toggle);
  document.addEventListener("pointerdown", gesture, true);
  document.addEventListener("touchend", gesture, true);
  document.addEventListener("keydown", gesture, true);
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("pageshow", wake);
  window.addEventListener("focus", wake);
})();
