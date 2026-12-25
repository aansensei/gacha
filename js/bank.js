// The Bank of Free Diamonds and the album. It runs after gacha.js and uses window.AnGacha for the diamonds, the cards and the drawings.
(function () {
  "use strict";
  var G = window.AnGacha, $ = function (id) { return document.getElementById(id); };
  function OUT(k) { return 1 - Math.pow(1 - k, 3); }

  /* ---------- the bank ---------- */
  var WHY = [["No reason", 1600], ["You looked sad", 1600], ["Tuesday bonus", 1600], ["You clicked the button", 1600], ["Emotional damage", 1600], ["Loyalty reward, minute one", 1600]];
  var BAD = ["For the fish", "One more x10, then I stop", "Research purposes", "It is an investment", "The next one is the one", "My horoscope said so"];
  function rating() { var t = G.state.taken; return G.state.bust > 2 ? "Legendary" : t < 1 ? "Suspiciously good" : t < 8000 ? "AAA" : t < 32000 ? "B minus" : t < 96000 ? "Concerning" : t < 320000 ? "We should talk" : "The bank is scared of you"; }
  function paintBank(line) {
    if (line) $("bankLine").textContent = line; $("bankGems").textContent = G.num(G.state.g); $("bankTaken").textContent = G.num(G.state.taken); $("bankRating").textContent = rating();
    var L = $("log"); L.textContent = ""; (G.state.log.length ? G.state.log : [["Welcome gift. Do not spend it all on a fish.", 1600]]).forEach(function (l) { var li = document.createElement("li"), a = document.createElement("span"), b = document.createElement("b"); a.textContent = String(l[0]).slice(0, 80); b.textContent = (l[1] < 0 ? "" : "+") + G.num(l[1]); li.append(a, b); L.append(li); });
  }
  function openBank(line) { paintBank(line || "Everything is free. Please do not tell the other banks."); if (!$("bank").open) $("bank").showModal(); }
  document.querySelectorAll("[data-take]").forEach(function (b) { b.addEventListener("click", function () {
    var n = +b.dataset.take, r = n > 5000 ? BAD[Math.floor(Math.random() * BAD.length)] : WHY[Math.floor(Math.random() * WHY.length)][0], a = G.state.g, t0 = performance.now(), i, box = b.getBoundingClientRect(), d;
    G.state.g += n; G.state.taken += n; G.state.log.unshift([r, n]); G.state.log.length = Math.min(5, G.state.log.length); G.save(); G.paint(); paintBank("Approved in 0.3 seconds. Nobody checked."); G.play("coins", 0.8);
    if (G.calm.matches) return;
    (function f() { var k = Math.min(1, (performance.now() - t0) / 700); $("bankGems").textContent = G.num(a + (G.state.g - a) * OUT(k)); if (k < 1) requestAnimationFrame(f); })();
    for (i = 0; i < (n > 5000 ? 34 : 12); i++) { d = document.createElement("i"); d.className = "coin"; d.innerHTML = '<svg viewBox="0 0 24 24"><use href="#gem"/></svg>'; d.style.cssText = "left:" + (box.left + box.width / 2) + "px;top:" + box.top + "px;--x:" + ((Math.random() - 0.5) * 420).toFixed(0) + "px;--y:" + (-120 - Math.random() * 280).toFixed(0) + "px;--r:" + ((Math.random() - 0.5) * 900).toFixed(0) + "deg;animation-delay:" + (Math.random() * 0.15).toFixed(2) + "s"; $("bank").append(d); d.addEventListener("animationend", function () { this.remove(); }); }
  }); });
  var sure = 0; $("reset").addEventListener("click", function () {
    if (!sure) { sure = setTimeout(function () { sure = 0; $("reset").textContent = "Declare bankruptcy"; }, 4000); this.textContent = "Press again. You lose every card."; return; }
    clearTimeout(sure); sure = 0; this.textContent = "Declare bankruptcy"; G.state = { g: 1600, taken: 0, p5: 0, p4: 0, own: {}, log: [["Fresh start. We learned nothing.", 1600]], bust: G.state.bust + 1 }; G.save(); G.paint(); paintBank("Bankruptcy accepted. Here are more diamonds.");
  });

  /* ---------- the album ---------- */
  $("openAlbum").addEventListener("click", function () {
    $("cards").innerHTML = G.pool.map(function (c) { var n = G.state.own[c.id]; return '<li><button type="button" class="mini r' + c.r + (n ? "" : " locked") + '" data-id="' + c.id + '"' + (n ? "" : " disabled") + '><span class="mini-art" aria-hidden="true">' + G.art(c) + "</span><b>" + (n ? c.n : "Not yet") + "</b>" + '<i class="tier">' + G.tier[c.r] + "</i>" + (n > 1 ? "<em>x" + n + "</em>" : "") + "</button></li>"; }).join(""); $("album").showModal();
  });
  $("cards").addEventListener("click", function (e) { var b = e.target.closest("[data-id]"); if (!b) return; var c = G.by[b.dataset.id]; $("lookCard").className = "r" + c.r; $("lookCard").innerHTML = G.card(c, "x" + G.state.own[c.id]); $("look").showModal(); });

  G.openBank = openBank;
  $("openBank").addEventListener("click", function () { openBank(); });
  G.tilt($("look"));
})();
