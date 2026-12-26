// The turning rings behind a UR. The eight painted ones have a drawing of their own, and each of the 40 fish gets
// its own pair of an outer band and a row of small shapes. Every other tier shares the plain rings.
(function () {
  "use strict";
  var M = 300;
  function circle(r, w, dash, more) { return '<circle cx="300" cy="300" r="' + r + '" stroke-width="' + w + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : "") + (more || "") + "/>"; }
  function line(d, w, more) { return '<path class="ln" d="' + d + '" stroke-width="' + w + '"' + (more || "") + "/>"; }
  function solid(d, more) { return '<path d="' + d + '"' + (more || "") + "/>"; }
  function dot(x, y, r) { return '<circle class="so" cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }
  // Repeats a shape that is drawn at twelve o'clock.
  function around(n, shape, from) {
    var out = "", i;
    for (i = 0; i < n; i++) out += '<g class="at" transform="rotate(' + +((from || 0) + i * 360 / n).toFixed(2) + ' 300 300)">' + (typeof shape === "function" ? shape(i) : shape) + "</g>";
    return out;
  }
  function wave(r, high, n) {
    var d = "", i, a, k;
    for (i = 0; i <= 240; i++) { a = i / 240 * Math.PI * 2; k = r + high * Math.sin(a * n); d += (i ? "L" : "M") + (M + k * Math.sin(a)).toFixed(1) + " " + (M - k * Math.cos(a)).toFixed(1); }
    return d + "Z";
  }
  function turn(name, inside) { return '<g class="ring-' + name + '">' + inside + "</g>"; }
  var FISH = "M276 46c14-17 36-17 48 0c-12 17-34 17-48 0zM280 46l-20-13v26z";

  var own = {
    // Two koi swim after each other through ripples, inside a band of scales.
    "fish-ascended": ["#ff9b73", function () {
      var koi = "M352 84C306 50 236 56 198 104C240 86 300 92 340 118C356 128 382 118 380 102C378 90 364 88 352 84ZM204 102L150 98C160 116 164 134 156 160C176 146 194 126 204 102ZM296 66L282 38L262 70Z";
      return turn("a", circle(272, 3) + around(48, line("M283 40Q300 62 317 40", 3))) + turn("c", solid(koi) + solid(koi, ' class="ac" transform="rotate(180 300 300)"')) + turn("b", circle(176, 3, "90 24") + circle(158, 8, "150 98"));
    }],
    // An instrument for measuring: a graded circle, a sight in the middle and four marks that never disagree.
    "ground-truth": ["#a9f0c4", function () {
      return turn("a", circle(274, 3) + circle(236, 3) + around(72, function (i) { return line("M300 28V" + (i % 6 ? 42 : 58), i % 6 ? 2 : 5); })) +
        turn("still", line("M300 6V92M300 508V594M6 300H92M508 300H594", 5) + around(4, solid("M300 70L313 98L300 126L287 98Z", ' class="ac"'), 45)) +
        turn("b", circle(206, 10, "62 100") + circle(188, 2.5, "3 9")) + turn("c", '<ellipse cx="300" cy="300" rx="220" ry="84" stroke-width="3"/>' + dot(520, 300, 9));
    }],
    // It is still loading: twelve bars that fade one after the other, icicles and a train on its way round.
    "cold-start": ["#d6f4ff", function () {
      return turn("a", circle(276, 3) + around(40, function (i) { return solid("M291 26H309L300 " + [58, 44, 70, 40, 52][i % 5] + "Z"); })) +
        turn("wait", around(12, function (i) { return line("M300 92V126", 15, ' stroke-linecap="round" opacity="' + (0.16 + i * 0.075).toFixed(2) + '"'); })) +
        turn("c", circle(152, 3, "4 10") + [0, 9, 18, 27].map(function (a, i) { return '<g class="at" transform="rotate(' + a + ' 300 300)">' + solid(i ? "M286 138H314V152H286Z" : "M284 138H308L318 152H284Z", ' class="ac"') + "</g>"; }).join(""));
    }],
    // The lines of a map run closer and closer around one lowest point, and a row of steps goes there.
    "gradient-descent": ["#ffb28a", function () {
      var map = "", i, a, steps = "";
      for (i = 0; i < 7; i++) map += '<ellipse cx="' + (300 + i * 11) + '" cy="' + (300 + i * 17) + '" rx="' + (274 - i * 36) + '" ry="' + (274 - i * 40) + '" stroke-width="' + (i % 2 ? 2.5 : 5) + '"' + (i % 3 === 2 ? ' stroke-dasharray="70 12"' : "") + ' transform="rotate(' + i * 7 + ' 300 300)"/>';
      for (i = 0; i < 11; i++) { a = -2.3 + i * 0.36; steps += dot(+(300 + i * 6.6 + Math.cos(a) * (272 - i * 25)).toFixed(1), +(300 + i * 10 + Math.sin(a) * (272 - i * 25)).toFixed(1), 11 - i * 0.6); }
      return turn("a", circle(288, 3, "14 10")) + turn("sway", map + '<g class="ac">' + steps + "</g>");
    }],
    // A town stands on the upper half. The same town hangs below it, and only the lower one is drawn in full.
    "hallucination": ["#ffc2d4", function () {
      function town(cls) {
        var high = [22, 44, 30, 62, 36, 84, 46, 70, 28, 52, 24], out = "";
        high.forEach(function (h, i) { var w = 13 + i % 3 * 3, d = "M" + (300 - w) + " 78V" + (78 - h) + (i % 2 ? "L300 " + (52 - h) + "L" + (300 + w) + " " + (78 - h) : "H" + (300 + w)) + "V78Z"; out += '<g class="at" transform="rotate(' + (-60 + i * 12) + ' 300 300)">' + (cls ? line(d, 3, ' stroke-dasharray="7 5"') : solid(d)) + "</g>"; });
        return out;
      }
      return turn("still", town(true) + '<g class="at" transform="matrix(1 0 0 -1 0 600)">' + town(false) + "</g>" + line("M22 300H578", 3, ' stroke-dasharray="60 12 18 12"')) +
        turn("b", line(wave(200, 7, 14), 4) + circle(178, 3, "3 12")) + turn("c", circle(222, 6, "120 229") + around(3, dot(300, 78, 8), 40));
    }],
    // A clock that stopped one hour early. Its wheel still turns outside.
    "early-stopping": ["#cfe0ff", function () {
      return turn("a", circle(262, 4) + around(36, solid("M290 40L294 22H306L310 40Z"))) +
        turn("still", circle(240, 2.5) + around(12, function (i) { return i ? line("M300 70V" + (i % 3 ? 92 : 104), i % 3 ? 5 : 10) : line("M288 70V106M300 70V106M312 70V106", 4, ' stroke-dasharray="5 4"'); }) +
          '<g class="ac at" transform="rotate(330 300 300)">' + solid("M291 300L296 146L286 146L300 116L314 146L304 146L309 300Z") + "</g>" + '<g class="at" transform="rotate(354 300 300)">' + line("M300 320V84", 5) + "</g>") +
        turn("c", circle(206, 3, "2 10") + circle(192, 7, "300 101"));
    }],
    // A postmark with its waves, the teeth of a stamp and letters on their way back.
    "job-application": ["#ffb3b3", function () {
      return turn("a", circle(270, 20, "14.14 14.14") + circle(252, 3)) + turn("still", around(5, function (i) { return line("M" + (430 - Math.abs(i - 2) * 12) + " " + (200 + i * 50) + "q25-22 50 0t50 0t50 0", 5); }, 0).replace(/rotate\([^)]*\)/g, "rotate(-14 300 300)")) +
        turn("b", around(6, line("M272 62H328V100H272ZM272 62L300 84L328 62", 4) + dot(300, 85, 6))) + turn("c", circle(180, 6, "188 94") + circle(166, 2.5));
    }],
    // Five arms curl around a ring of bolts.
    "sea-monster": ["#9dffb0", function () {
      var arm = "M300 78C368 62 436 96 468 156C490 198 482 240 452 246C428 250 414 228 428 212C438 202 452 208 450 220";
      return turn("a", circle(278, 12, "120 25.6") + around(24, dot(300, 44, 5))) + turn("c", around(5, line(arm, 11, ' stroke-linecap="round"') + dot(352, 96, 6) + dot(396, 118, 5.5) + dot(430, 152, 5) + dot(452, 190, 4.5))) + turn("b", around(8, solid("M300 152L309 178L300 172L291 178Z", ' class="ac"')) + circle(120, 4, "10 8"));
    }]
  };

  var bands = [
    function () { return circle(274, 3) + around(44, line("M282 38Q300 62 318 38", 3)); },
    function (i) { return circle(280, 2.5) + around(30, function (k) { return dot(300, 38, k % 3 ? 4 : 9 - i % 3); }); },
    function (i) { return line(wave(264, 9, 16 + i % 5 * 2), 5) + line(wave(246, 6, 16 + i % 5 * 2), 2.5); },
    function (i) { return circle(252, 4) + around(20 + i % 4 * 2, solid("M290 48Q296 30 312 18Q310 34 314 48Z")); },
    function () { return circle(276, 3) + around(60, function (k) { return line("M300 28V" + (k % 5 ? 40 : 56), k % 5 ? 2.5 : 7); }); },
    function () { return around(24, function (k) { return '<ellipse cx="300" cy="38" rx="' + (k % 2 ? 24 : 12) + '" ry="' + (k % 2 ? 9 : 6) + '" stroke-width="4"/>'; }); },
    function (i) { return circle(272, 12, 60 + i * 3 + " 20 14 20") + circle(256, 3, "120 18") + circle(244, 3); },
    function () { return circle(248, 3) + around(26, line("M300 52C288 40 290 28 300 18C310 28 312 40 300 52Z", 3)); }
  ];
  var rows = [
    function (n) { return around(n, solid("M300 78l13 23h-26z")); },
    function (n) { return around(n, '<g transform="translate(0 44)">' + solid(FISH) + "</g>"); },
    function (n) { return around(n, '<circle cx="292" cy="94" r="12" stroke-width="3.5"/>' + dot(314, 82, 5) + dot(312, 102, 3)); },
    function (n) { return around(n, solid("M300 72L312 91L300 110L288 91Z") + line("M330 91H352", 3)); },
    function (n) { return around(n, solid("M278 86C292 110 314 110 326 84C316 96 292 98 278 86Z")); }
  ];
  var TINTS = ["#ffc9b0", "#c9f5d6", "#ffd0e2", "#d9d6ff", "#c4f3f7", "#ffe6b8", "#e4ffc2"];

  function svg(card, cls) {
    var tint, inside, i = card.s || 0;
    if (own[card.id]) { tint = own[card.id][0]; inside = own[card.id][1](); }
    else {
      tint = TINTS[i * 3 % 7];
      inside = turn("a", bands[i % 8](i)) + turn("b", '<g class="ac">' + rows[Math.floor(i / 8) % 5](5 + i % 4) + "</g>") + turn("c", circle(176, 4 + i % 4 * 2, 90 + i * 7 + " " + (30 + i % 6 * 12)) + circle(160, 2.5, i % 2 ? "3 10" : ""));
    }
    return '<svg class="rings own-rings ' + (cls || "") + '" style="--tint:' + tint + '" viewBox="0 0 600 600" aria-hidden="true">' + inside + "</svg>";
  }
  window.AnRings = { svg: svg };
})();
