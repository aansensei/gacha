// The loading screen: it counts what the first screen needs, then waits for a click anywhere.
(function () {
  "use strict";

  var LONGEST = 9000; // a slow or missing file never holds the game back longer than this
  var BOBBER =
    '<svg viewBox="0 0 64 64">' +
      '<path d="M32 44v12" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path d="M32 18a14 14 0 0 1 14 14H18a14 14 0 0 1 14-14Z" fill="#ff5f8f" stroke="#16325c" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M32 46a14 14 0 0 1-14-14h28a14 14 0 0 1-14 14Z" fill="#fff" stroke="#16325c" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M24 27c1-3 3-5 6-6" stroke="#fff" stroke-width="2.5" stroke-linecap="round" fill="none"/>' +
    "</svg>";
  var phase = "off";

  function tell(name) { window.dispatchEvent(new CustomEvent("anload", { detail: { phase: name } })); }

  // opts.tasks: promises of what the first screen needs. opts.calm: the reduced motion query. opts.onDone: called when the game is open, with true if a key opened it.
  function start(opts) {
    var root = document.getElementById("load");
    if (!root || phase !== "off") return;
    var calm = opts.calm.matches, done = 0, shown = 0, last = performance.now();
    var touch = window.matchMedia("(hover: none)").matches;
    phase = "loading";
    document.body.classList.add("load-on");
    root.innerHTML =
      '<div class="load-line" aria-hidden="true"><i class="load-ring"></i><i class="load-ring"></i><div class="load-bob">' + BOBBER + "</div></div>" +
      '<p class="load-count" aria-hidden="true"><b>0</b>%</p>' +
      '<span class="load-bar" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></span>' +
      '<div class="load-foot"><p class="load-text">Untangling the line</p><button type="button" class="load-go" hidden>' + (touch ? "Tap" : "Click") + " anywhere to start</button></div>";
    root.hidden = false;
    var count = root.querySelector(".load-count b"), bar = root.querySelector(".load-bar"), fill = bar.firstChild, go = root.querySelector(".load-go");

    var tasks = opts.tasks.map(function (t) {
      return Promise.race([Promise.resolve(t).catch(function () {}), new Promise(function (r) { setTimeout(r, LONGEST); })]).then(function () { done++; });
    });

    // The number eases towards the real share of finished files, so it never jumps and never runs ahead of them.
    function tick(now) {
      if (phase !== "loading") return;
      var goal = done / tasks.length * 100;
      shown = Math.min(goal, shown + Math.max(0, Math.min(50, now - last)) * 0.16);
      last = now;
      var n = Math.floor(shown + 0.001);
      count.textContent = n;
      fill.style.transform = "scaleX(" + (shown / 100).toFixed(4) + ")";
      bar.setAttribute("aria-valuenow", n);
      if (shown >= 100) ready();
      else requestAnimationFrame(tick);
    }

    function ready() {
      phase = "ready";
      root.classList.add("is-ready");
      root.querySelector(".load-text").hidden = true;
      go.hidden = false;
      go.focus({ preventScroll: true });
      tell("ready");
    }

    function open(e) {
      if (phase !== "ready") return;
      var byKey = e.type === "keydown";
      if (byKey) {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || ["Tab", "Shift", "Control", "Alt", "Meta", "CapsLock"].indexOf(e.key) >= 0) return;
      }
      e.preventDefault();
      phase = "opening";
      document.removeEventListener("keydown", open);
      document.body.classList.remove("load-on");
      tell("start");
      if (!calm) splash(byKey ? innerWidth / 2 : e.clientX, byKey ? innerHeight / 2 : e.clientY);
      root.classList.add("is-gone");
      setTimeout(function () {
        root.remove();
        phase = "off";
        tell("done");
        if (opts.onDone) opts.onDone(byKey);
      }, calm ? 0 : 700);
    }

    // Two rings spread over the sea from the spot that was clicked.
    function splash(x, y) {
      for (var i = 0; i < 2; i++) {
        var ring = document.createElement("i");
        ring.className = "load-splash";
        ring.style.left = x + "px"; ring.style.top = y + "px"; ring.style.animationDelay = i * 0.11 + "s";
        root.appendChild(ring);
      }
    }

    root.addEventListener("click", open);
    root.addEventListener("contextmenu", open);
    document.addEventListener("keydown", open);
    requestAnimationFrame(tick);
  }

  window.AnLoad = { start: start, phase: function () { return phase; }, isOpen: function () { return phase !== "off"; } };
})();
