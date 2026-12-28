// Entrances told by a camera: it visits a few corners of the painting while the card's line stands in the middle of the screen, then it settles on the subject.
// Four UR cards add a scene of their own after the tour: a letter, an eye, a stage and a row of doors. SSR characters finish with the whole painting.
window.AnEntrance = (function () {
  "use strict";
  // Shots are [x, y, zoom], with x and y as parts of the picture. w is for wide screens and t for upright ones. A UR tours the empty place, which is a wide picture on every screen.
  var UR = {
    // For these four the tour shows the place with nobody in it, and then she arrives. her is where she stands on a wide and on an upright screen.
    "fish-ascended": { ms: 4400, her: [[0.64, 0.5], [0.5, 0.42]], w: [[0.12, 0.8, 1.9], [0.46, 0.1, 2], [0.64, 0.45, 1.6]] },
    "ground-truth": { ms: 4400, her: [[0.49, 0.45], [0.48, 0.45]], w: [[0.65, 0.15, 2], [0.5, 0.8, 1.9], [0.47, 0.42, 1.7]] },
    "cold-start": { ms: 4400, her: [[0.69, 0.5], [0.58, 0.52]], w: [[0.41, 0.45, 2.2], [0.48, 0.66, 1.9], [0.69, 0.45, 1.7]] },
    "gradient-descent": { ms: 4400, her: [[0.62, 0.42], [0.48, 0.4]], w: [[0.8, 0.82, 1.9], [0.45, 0.72, 2], [0.62, 0.38, 1.6]] },
    "job-application": { ms: 6000, w: [[0.4, 0.86, 1.9], [0.62, 0.27, 2.1], [0.66, 0.6, 1.25]] },
    "sea-monster": { ms: 6100, w: [[0.14, 0.4, 1.9], [0.5, 0.84, 2], [0.66, 0.4, 1.2]] },
    "synthetic-data": { ms: 5900, w: [[0.1, 0.12, 2], [0.82, 0.62, 2.1], [0.66, 0.5, 1.15]] },
    "dummy-variable": { ms: 6100, w: [[0.22, 0.17, 2.1], [0.3, 0.6, 1.9], [0.54, 0.55, 1.6]] }
  };
  var SSR = {
    "overfit": { w: [[0.24, 0.6, 1.9], [0.47, 0.57, 2.2], [0.57, 0.36, 2]], t: [[0.12, 0.54, 2.4], [0.85, 0.5, 2.1], [0.5, 0.42, 1.8]] },
    "bootstrap-sample": { w: [[0.8, 0.52, 1.9], [0.4, 0.82, 2], [0.49, 0.24, 2]], t: [[0.9, 0.46, 2], [0.45, 0.85, 1.9], [0.52, 0.34, 1.8]] },
    "monte-carlo": { w: [[0.74, 0.1, 2.1], [0.86, 0.82, 2], [0.56, 0.33, 2]], t: [[0.65, 0.13, 1.9], [0.8, 0.57, 2], [0.38, 0.29, 1.8]] },
    "attention": { w: [[0.13, 0.7, 2], [0.92, 0.8, 2], [0.63, 0.42, 1.7]], t: [[0.12, 0.55, 2], [0.85, 0.62, 2], [0.47, 0.38, 1.6]] },
    "p-value": { w: [[0.2, 0.85, 2], [0.83, 0.22, 1.9], [0.6, 0.34, 2]], t: [[0.85, 0.25, 2], [0.25, 0.65, 1.8], [0.45, 0.36, 1.8]] },
    "random-forest": { w: [[0.32, 0.32, 2.1], [0.8, 0.52, 2], [0.63, 0.27, 2]], t: [[0.22, 0.26, 2], [0.78, 0.48, 1.9], [0.5, 0.31, 1.8]] },
    "confounder": { w: [[0.17, 0.48, 2], [0.4, 0.78, 1.9], [0.51, 0.35, 2]], t: [[0.88, 0.2, 2], [0.3, 0.55, 1.8], [0.5, 0.3, 1.7]] },
    "outlier": { w: [[0.1, 0.12, 2], [0.82, 0.78, 2], [0.47, 0.33, 1.9]], t: [[0.65, 0.1, 1.9], [0.85, 0.45, 2], [0.4, 0.29, 1.8]] }
  };
  var TOUR = 3150, SHOT = 1050, MOVE = 520, SSR_MS = 4400;

  function has(id) { return !!(UR[id] || SSR[id]); }
  function ms(id) { return UR[id] ? UR[id].ms : SSR[id] ? SSR_MS : 0; }
  function sound(id) { return UR[id] ? "star-" + id : "tour"; }
  function needsBack(id) { return !!UR[id]; }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function out(k) { return 1 - Math.pow(1 - k, 3); }
  function io(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2; }
  function mix(a, b, k) { return a + (b - a) * k; }

  // Lays a picture over the stage as the finished painting is laid, so that nothing jumps when that one takes over.
  function cover(W, H, ratio, px, py) {
    var w = Math.max(W, H * ratio), h = w / ratio;
    return { x: (W - w) * px, y: (H - h) * py, w: w, h: h };
  }
  function place(el, box) { el.style.left = box.x + "px"; el.style.top = box.y + "px"; el.style.width = box.w + "px"; el.style.height = box.h + "px"; }
  // The transform that puts a point of the picture in the middle of the screen without showing an edge.
  function look(box, W, H, s) {
    var z = s[2], x = clamp(W / 2 - s[0] * box.w * z, W - box.w * z, 0) - box.x, y = clamp(H / 2 - s[1] * box.h * z, H - box.h * z, 0) - box.y;
    return [x, y, z];
  }
  function css(v) { return "translate3d(" + v[0].toFixed(1) + "px," + v[1].toFixed(1) + "px,0) scale(" + v[2].toFixed(4) + ")"; }
  function camera(box, W, H, shots, t) {
    var i = clamp(Math.floor(t / SHOT), 0, shots.length - 1), at = (t - i * SHOT) / SHOT, s = shots[i], drift = 0.018 * (i % 2 ? -1 : 1) * at;
    var now = look(box, W, H, [s[0] + drift, s[1], s[2] * (1 + 0.035 * at)]);
    if (!i || at * SHOT > MOVE) return now;
    var b = shots[i - 1], was = look(box, W, H, [b[0] + 0.018 * (i % 2 ? 1 : -1), b[1], b[2] * 1.035]), k = io(at * SHOT / MOVE);
    return [mix(was[0], now[0], k), mix(was[1], now[1], k), mix(was[2], now[2], k)];
  }

  function pic(src, cls) { return '<img class="' + (cls || "") + '" src="' + src + '" alt="" draggable="false">'; }
  // Every line is complete within the first second, however long it is.
  function words(q) { var list = q.split(" "), step = Math.min(85, 640 / list.length); return '<p class="en-line">' + list.map(function (w, i) { return '<span style="animation-delay:' + Math.round(140 + i * step) + 'ms">' + w + "</span>"; }).join(" ") + "</p>"; }
  function doors(n, mark, upright) { return '<div class="en-doors en-doors-' + n + (upright ? " flat" : "") + '"><div class="en-door"><b>' + mark + '</b></div><div class="en-door"><b>' + mark + "</b></div></div>"; }

  // o: up, url(part) and painting. Returns the function that ends the scene.
  function mount(c, stage, o) {
    var own = UR[c.id], el = document.createElement("div"), alive = true, raf = 0;
    el.className = "star-fx en en-" + c.id + (o.up ? " up" : ""); el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<div class="en-pan">' + pic(own ? o.url("-back") : o.painting) + "</div>" +
      (c.id === "job-application" ? '<div class="en-letter">' + pic(o.url("")) + '<i class="en-patch"></i><b class="en-stamp">ANOTHER FISH</b></div>' : "") +
      (c.id === "sea-monster" ? '<div class="en-glow"></div>' : "") +
      (c.id === "synthetic-data" ? '<div class="en-fake"><i></i><i></i><div class="en-cut">' + pic(o.url("")) + '</div></div><div class="en-pool"><div class="en-real">' + pic(o.url("")) + "</div></div>" : "") +
      (own ? '<div class="en-full"><div class="en-fit">' + pic(o.painting) + "</div></div>" : "") +
      (own && own.her ? '<i class="en-dawn"></i>' : "") +
      (c.id === "dummy-variable" ? doors(3, 0, false) + doors(2, 1, true) + doors(1, 0, false) : "") +
      (c.id === "synthetic-data" ? '<i class="en-scan"></i>' : "") +
      (c.id === "sea-monster" ? '<div class="en-fizz">' + new Array(27).join("<i></i>") + '</div><i class="en-ring"></i>' : "") + words(c.q);
    stage.appendChild(el);
    var W = el.clientWidth, H = el.clientHeight, up = o.up, ratio = up ? 9 / 16 : 16 / 9;
    var full = cover(W, H, ratio, up ? 0.5 : 0.68, up ? 0 : 0.4), pan = own ? cover(W, H, 16 / 9, up ? 0.66 : 0.68, up ? 0.5 : 0.4) : full;
    var $ = function (q) { return el.querySelector(q); }, all = function (q) { return Array.prototype.slice.call(el.querySelectorAll(q)); };
    var panEl = $(".en-pan"), line = $(".en-line"), fullEl = $(".en-full"), shots = own ? own.w : up ? SSR[c.id].t : SSR[c.id].w, rest = [0, 0, 1];
    // The last stop of an SSR is her face, held above the middle so that the line does not cover it.
    if (!own) shots = shots.map(function (s, i) { return i < 2 ? s : [s[0], s[1] + 0.23 * H / (pan.h * s[2]), s[2]]; });
    place(panEl, pan); if (fullEl) place($(".en-fit"), full);
    // A point of the finished painting on the screen.
    function at(x, y) { return [full.x + x * full.w, full.y + y * full.h]; }
    function jolt(t, from, px) { var a = (t - from) / 320; return a < 0 || a > 1 ? 0 : Math.sin(a * 34) * px * (1 - a); }

    var act = null;
    if (own && own.her) act = (function () {
      // Light gathers where she belongs and opens into the finished painting.
      var p = own.her[up ? 1 : 0], spot = at(p[0], p[1]), dawn = $(".en-dawn"), size = Math.min(W, H), far = Math.hypot(Math.max(spot[0], W - spot[0]), Math.max(spot[1], H - spot[1])) * 1.05;
      dawn.style.cssText = "left:" + spot[0] + "px;top:" + spot[1] + "px;width:" + size + "px;height:" + size + "px";
      return function (t) {
        var gather = out(clamp((t - 40) / 360, 0, 1)), open = io(clamp((t - 340) / 720, 0, 1));
        dawn.style.opacity = (gather * (1 - open)).toFixed(3);
        dawn.style.transform = "translate(-50%,-50%) scale(" + (mix(0.12, 0.8, gather) + open * 1.5).toFixed(4) + ")";
        fullEl.style.opacity = open > 0 ? "1" : "0";
        fullEl.style.clipPath = "circle(" + (far * open).toFixed(1) + "px at " + spot[0].toFixed(1) + "px " + spot[1].toFixed(1) + "px)";
      };
    })();
    if (c.id === "job-application") act = (function () {
      var letter = $(".en-letter"), patch = $(".en-patch"), stamp = $(".en-stamp"), big = Math.min(W * (up ? 0.94 : 0.56), H * 0.92), home = up ? [0.3481, 0.1396, 0.3187] : [0.6771, 0.5611, 0.1989], high = 1287 / 1399;
      var hw = home[2] * full.w, end = at(home[0], home[1]), door = [pan.x + 0.655 * pan.w, pan.y + 0.27 * pan.h];
      letter.style.width = big + "px"; letter.style.height = big * high + "px"; stamp.style.fontSize = big * 0.0262 + "px";
      return function (t) {
        // Out of the lit counter, up to the reader, and down to where it lies in the painting.
        var a = out(clamp((t - 60) / 900, 0, 1)), z = io(clamp((t - 2060) / 560, 0, 1)), s0 = mix(0.03, 1, a), s = mix(s0, hw / big, z);
        var x = mix(mix(door[0], W / 2, a), end[0] + hw / 2, z), y = mix(mix(door[1], H * 0.5, a) - Math.sin(a * Math.PI) * H * 0.12, end[1] + hw * high / 2, z) - Math.sin(z * Math.PI) * H * 0.05;
        var turn = mix(mix(-200, 13, a), 0, z), j = jolt(t, 1560, 11);
        letter.style.opacity = t < 60 ? "0" : "1";
        letter.style.transform = "translate3d(" + (x - big / 2 + j).toFixed(1) + "px," + (y - big * high / 2 + j * 0.6).toFixed(1) + "px,0) rotate(" + turn.toFixed(2) + "deg) scale(" + s.toFixed(4) + ")";
        patch.style.opacity = t < 1560 ? "1" : "0";
        var f = clamp((t - 1420) / 140, 0, 1); stamp.style.opacity = t < 1420 || t > 1600 ? "0" : f.toFixed(2);
        stamp.style.transform = "translate(-50%,-50%) rotate(-21deg) scale(" + mix(4.6, 1, f * f).toFixed(3) + ")";
        fullEl.style.opacity = clamp((t - 2560) / 260, 0, 1).toFixed(3); if (t > 2560) letter.style.opacity = (1 - clamp((t - 2700) / 120, 0, 1)).toFixed(3);
      };
    })();
    if (c.id === "sea-monster") act = (function () {
      var eye = up ? at(0.508, 0.394) : at(0.656, 0.442), r = full.w * (up ? 0.062 : 0.04), tab = up ? at(0.5, 0.215) : at(0.72, 0.13), glow = $(".en-glow"), ring = $(".en-ring"), fizz = all(".en-fizz i"), far = Math.hypot(Math.max(eye[0], W - eye[0]), Math.max(eye[1], H - eye[1])) * 1.05;
      glow.style.cssText = "left:" + eye[0] + "px;top:" + eye[1] + "px;width:" + r * 9 + "px;height:" + r * 9 + "px"; ring.style.left = eye[0] + "px"; ring.style.top = eye[1] + "px";
      var seeds = fizz.map(function (b, i) { var v = (i * 0.618) % 1, d = 14 + ((i * 7) % 5) * 9; b.style.width = b.style.height = d + "px"; var deep = i % 2; b.style.left = (deep ? W * ((i * 0.29) % 1) : tab[0]) - d / 2 + "px"; b.style.top = (deep ? H : tab[1]) - d / 2 + "px"; return { x: (v - 0.5) * (deep ? 60 : W * 0.62), y: -H * (deep ? 0.55 : 0.24) - H * ((i * 0.37) % 1) * 0.5, at: 1300 + (i % 13) * 42 + (i > 12 ? 320 : 0), d: 760 + v * 420 }; });
      return function (t) {
        // The lid opens, blinks once, narrows, and the can is opened from the inside.
        var lid = out(clamp((t - 220) / 300, 0, 1)) * (1 - 0.96 * Math.sin(clamp((t - 760) / 190, 0, 1) * Math.PI)) * mix(1, 0.52, io(clamp((t - 1000) / 170, 0, 1))), burst = io(clamp((t - 1420) / 720, 0, 1)), rx = mix(r * 1.05, far, burst), ry = mix(r * lid, far, burst), j = jolt(t, 1300, 9);
        fullEl.style.opacity = "1"; fullEl.style.clipPath = "ellipse(" + rx.toFixed(1) + "px " + Math.max(0, ry).toFixed(1) + "px at " + eye[0].toFixed(1) + "px " + eye[1].toFixed(1) + "px)"; fullEl.style.transform = "translate3d(" + j.toFixed(1) + "px," + (j * 0.5).toFixed(1) + "px,0)";
        glow.style.opacity = (lid * 0.75 * (0.75 + 0.25 * Math.sin(t / 150)) * (1 - burst)).toFixed(3);
        ring.style.opacity = burst > 0 && burst < 1 ? "1" : "0"; ring.style.width = ring.style.height = (rx * 2).toFixed(1) + "px";
        fizz.forEach(function (b, i) { var s = seeds[i], k = clamp((t - s.at) / s.d, 0, 1), e = out(k); b.style.opacity = k > 0 && k < 1 ? (1 - k * k).toFixed(3) : "0"; b.style.transform = "translate3d(" + (s.x * e + Math.sin(k * 9 + i) * 9).toFixed(1) + "px," + (s.y * e).toFixed(1) + "px,0) scale(" + mix(0.3, 1.15, e).toFixed(3) + ")"; });
      };
    })();
    if (c.id === "synthetic-data") act = (function () {
      var fake = $(".en-fake"), pool = $(".en-pool"), real = $(".en-real"), scan = $(".en-scan"), fw = full.w * (up ? 0.84 : 0.375), f = up ? at(0.095, 0.03) : at(0.477, 0.055), rw = full.w * (up ? 0.46 : 0.258), q = up ? at(0.5, 0.42) : at(0.54, 0.595), rh = rw * 590 / 820;
      fake.style.cssText = "left:" + f[0] + "px;top:" + f[1] + "px;width:" + fw + "px;height:" + fw * 1066 / 1376 + "px"; pool.style.cssText = "left:" + q[0] + "px;top:" + q[1] + "px;width:" + rw + "px;height:" + rh + "px";
      var im = real.querySelector("img"); im.style.cssText = "width:" + rw * 1376 / 820 + "px;left:" + -rw * 255 / 820 + "px;top:" + -rw * 1205 / 820 + "px";
      var drops = [120, 460, 820], drop = f[1] + fw;
      return function (t) {
        // Three pulls on the rope, a real fish that comes to look, and a scanner that approves of everything.
        var y = drops.reduce(function (a, d) { return a + out(clamp((t - d) / 210, 0, 1)) / 3; }, 0), last = drops.filter(function (d) { return t > d; }).pop() || 0, sway = last ? Math.sin((t - last) / 95) * 5 * Math.exp(-(t - last) / 420) : 0;
        fake.style.opacity = t < 120 ? "0" : "1"; fake.style.transform = "translate3d(0," + ((y - 1) * drop).toFixed(1) + "px,0) rotate(" + sway.toFixed(2) + "deg)";
        var k = clamp((t - 1260) / 360, 0, 1), pop = k <= 0 ? 0 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
        real.style.transform = "translate3d(0," + ((1 - pop) * 108).toFixed(2) + "%,0) scaleX(-1)";
        var s = clamp((t - 1880) / 620, 0, 1); scan.style.opacity = s > 0 && s < 1 ? "1" : "0"; scan.style.transform = "translate3d(" + (s * W).toFixed(1) + "px,0,0)";
        fullEl.style.opacity = s > 0 ? "1" : "0"; fullEl.style.clipPath = "inset(0 " + ((1 - s) * 100).toFixed(2) + "% 0 0)";
      };
    })();
    if (c.id === "dummy-variable") act = (function () {
      var sets = [1, 2, 3].map(function (n) { return $(".en-doors-" + n); }), opens = [560, 1100, 1640], her = $(".en-fit");
      sets.forEach(function (d, i) { d.style.zIndex = 5 - i; });
      return function (t) {
        // Three pairs of paper doors, one behind the other. The second pair opens up and down, because the castle does not mind.
        var come = clamp((t + 90) / 260, 0, 1);
        sets.forEach(function (d, i) {
          var k = io(clamp((t - opens[i]) / 430, 0, 1)), side = i === 1 ? "Y" : "X", pair = d.children;
          d.style.visibility = k >= 1 || t < -90 || (i && t < opens[0]) ? "hidden" : "visible"; if (!i) d.style.opacity = come.toFixed(3);
          d.style.transform = "scale(" + (mix(1, 1.34, k) * (i ? 1 : mix(1.1, 1, out(come)))).toFixed(4) + ")";
          pair[0].style.transform = "translate" + side + "(" + (-101 * k).toFixed(2) + "%)"; pair[1].style.transform = "translate" + side + "(" + (101 * k).toFixed(2) + "%)";
        });
        fullEl.style.opacity = t < opens[0] ? "0" : "1"; her.style.transform = "scale(" + mix(1.16, 1, out(clamp((t - opens[2]) / 1150, 0, 1))).toFixed(4) + ")";
      };
    })();

    var t0 = performance.now(), total = ms(c.id);
    function tick(now) {
      if (!alive) return;
      var t = now - t0, k, v;
      if (own) {
        k = io(clamp((t - TOUR) / 420, 0, 1)); v = camera(pan, W, H, shots, Math.min(t, TOUR));
        panEl.style.transform = css([mix(v[0], rest[0], k), mix(v[1], rest[1], k), mix(v[2], rest[2], k)]); act(t - TOUR);
      } else { k = io(clamp((t - TOUR) / 950, 0, 1)); v = camera(pan, W, H, shots, Math.min(t, TOUR)); panEl.style.transform = css([mix(v[0], 0, k), mix(v[1], 0, k), mix(v[2], 1, k)]); }
      panEl.style.opacity = clamp(t / 160, 0, 1).toFixed(3);
      line.style.opacity = (1 - clamp((t - TOUR + 260) / 180, 0, 1)).toFixed(3);
      if (t < total + 200) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return function () { alive = false; cancelAnimationFrame(raf); el.remove(); };
  }
  return { has: has, ms: ms, sound: sound, needsBack: needsBack, mount: mount };
})();
