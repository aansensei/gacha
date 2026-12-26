// The Poseidonia counter: fish money from the market pays the bank debt or becomes diamonds, at a rate that changes every day.
// The same counter stands in the bank and in Fishnance, and both always show the same numbers.
(function () {
  "use strict";
  var G = window.AnGacha, M = window.AnMarket;
  if (!G || !M) return;
  var COIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#pos"/></svg>';
  var GEM = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#gem"/></svg>';
  var desks = [];
  var day = M.math.localDay();

  function rate() { return AnPowers.rate(day,M.math.poseidoniaRate); }
  function debtWorth(p) { return Math.floor(p * rate() * (1+AnPowers.n("ur-shark")) + 1e-6); }
  function debtCost(d) { return Math.ceil(d / (rate()*(1+AnPowers.n("ur-shark"))) - 1e-6); }
  function held() { var p = G.state.pos; return p > 0 ? Math.floor(p) : 0; }
  function debt() { return Math.max(0, (G.state.taken || 0) - (G.state.paid || 0)); }
  // Whole diamonds only, rounded down, so splitting a sum never pays more than exchanging it at once.
  function worth(p) { return Math.floor(p * rate() + 1e-6); }
  function cost(d) { return Math.ceil(d / rate() - 1e-6); }

  // Moves Poseidonia out of the purse. A debt payment never takes more than the debt needs.
  function swap(kind, amount, source) {
    if (M.math.localDay() !== day) {
      refresh();
      tell("A new day, a new rate. Have a look before you decide.");
      return null;
    }
    var used = Math.min(held(), Math.floor(amount)), value = worth(used), owed = debt(), before = G.state.g;
    if (kind === "debt") {
      value=debtWorth(used); if (value >= owed) { value = owed; used = Math.min(used, debtCost(owed)); }
      AnPowers.attribute("ur-shark", Math.max(0,value-worth(used))/rate());
    }
    if (used <= 0 || value <= 0) return null;
    var base=M.math.poseidoniaRate(day),prior=M.math.poseidoniaRate(day-1),eel=AnPowers.has("ur-eel")?Math.max(base,prior):base;
    if(eel>base)AnPowers.attribute("ur-eel",Math.max(0,used*(eel-base)/base));
    if(rate()>eel)AnPowers.attribute("ur-flying-fish",used*(rate()-eel)/base);
    G.state.pos = held() - used;
    if (kind === "debt") {
      G.state.paid = (G.state.paid || 0) + value;
      G.state.log.unshift(["Debt repaid with " + G.num(used) + " Poseidonia.", -value]);
    } else {
      G.state.g += value;
      G.state.log.unshift(["Exchanged " + G.num(used) + " Poseidonia at " + rate().toFixed(2) + ".", value]);
    }
    if (G.state.log.length > 20) G.state.log.length = 20;
    G.save();
    G.paint();
    var cleared = kind === "debt" && debt() === 0;
    refresh();
    tell(kind === "debt"
      ? cleared ? "Paid in full. You owe nothing." : G.num(value) + " of debt gone. " + G.num(debt()) + " left."
      : "+" + G.num(value) + " diamonds for " + G.num(used) + " Poseidonia.");
    if (cleared) desks.forEach(function (d) { stamp(d); });
    var out = { kind: kind, used: used, value: value, cleared: cleared, before: before, source: source || null };
    document.dispatchEvent(new CustomEvent("anexchange", { detail: out }));
    return out;
  }

  function tell(text) { desks.forEach(function (d) { d.say.textContent = text; }); }
  function stamp(d) {
    d.stamp.hidden = false;
    d.stamp.classList.remove("is-on");
    void d.stamp.offsetWidth;
    d.stamp.classList.add("is-on");
  }

  function chart() {
    var W = 320, H = 62, n = 30, pts = [], i;
    for (i = 0; i < n; i++) {
      var r = M.math.poseidoniaRate(day - n + 1 + i);
      pts.push([6 + i * (W - 18) / (n - 1), 6 + (3 - r) * (H - 12)]);
    }
    var line = pts.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L"), end = pts[n - 1];
    return '<svg class="xc-chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="The rate over the last 30 days, between 2.00 and 3.00">' +
      '<path class="xc-grid" d="M0 6H' + W + "M0 " + H / 2 + "H" + W + "M0 " + (H - 6) + "H" + W + '"/>' +
      '<path class="xc-area" d="M' + line + "L" + end[0].toFixed(1) + " " + (H - 6) + "L6 " + (H - 6) + 'Z"/><path class="xc-line" d="M' + line + '"/>' +
      '<circle class="xc-dot" cx="' + end[0].toFixed(1) + '" cy="' + end[1].toFixed(1) + '" r="4.5"/></svg>';
  }

  function mount(host, place) {
    host.innerHTML =
      '<section class="xc" aria-label="Poseidonia counter">' +
        '<div class="xc-top"><div><span class="xc-kicker">Poseidonia counter</span><p class="xc-rate">' + COIN + "<span>1 =</span><b></b>" + GEM + '</p></div><span class="xc-move"></span></div>' +
        '<div class="xc-graph"></div>' +
        '<dl class="xc-facts"><div><dt>Today beats tomorrow</dt><dd class="xc-odds"></dd></div><div><dt>Tomorrow, 80% range</dt><dd class="xc-range"></dd></div><div><dt>Price of one pull</dt><dd class="xc-pull"></dd></div></dl><p class="xc-note"></p>' +
        '<dl class="xc-bal"><div><dt>You hold</dt><dd class="xc-held"></dd></div><div><dt>You owe the bank</dt><dd class="xc-owed"></dd></div></dl>' +
        '<div class="xc-some"><div class="xc-pick"><input type="range" min="0" step="1" aria-label="Poseidonia to use"><output></output></div>' +
          '<div class="xc-chips"><button type="button" data-part="0.25">25%</button><button type="button" data-part="0.5">50%</button><button type="button" data-part="1">All of it</button><button type="button" data-part="debt">Clear debt</button></div>' +
          '<div class="xc-go"><button type="button" class="xc-pay" data-kind="debt"><strong>Pay debt</strong><span></span></button><button type="button" class="xc-get" data-kind="diamonds"><strong>Get diamonds</strong><span></span></button></div></div>' +
        '<div class="xc-none"><p>No Poseidonia yet. Fishnance pays it for spare cards.</p><button type="button" class="xc-sell">' + (place === "bank" ? "Open Fishnance" : "Pack some spares") + "</button></div>" +
        '<p class="xc-say" role="status" aria-live="polite"></p><div class="xc-stamp" aria-hidden="true" hidden>PAID IN FULL</div>' +
      "</section>";
    var q = function (s) { return host.querySelector(s); };
    var d = {
      root: q(".xc"), rate: q(".xc-rate b"), move: q(".xc-move"), graph: q(".xc-graph"), note: q(".xc-note"), odds: q(".xc-odds"), band: q(".xc-range"), pull: q(".xc-pull"), held: q(".xc-held"), owed: q(".xc-owed"),
      some: q(".xc-some"), none: q(".xc-none"), range: q("input"), out: q("output"), clear: q('[data-part="debt"]'), pay: q(".xc-pay"), get: q(".xc-get"), say: q(".xc-say"), stamp: q(".xc-stamp"), day: 0
    };
    d.range.addEventListener("input", function () { amounts(d); });
    d.range.addEventListener("keydown", function (e) { if (e.key !== "Escape") e.stopPropagation(); });
    d.root.addEventListener("click", function (e) {
      var part = e.target.closest("[data-part]"), go = e.target.closest("[data-kind]");
      if (part) {
        d.range.value = part.dataset.part === "debt" ? Math.min(held(), debtCost(debt())) : Math.max(1, Math.round(held() * part.dataset.part));
        amounts(d);
        G.play("press", 0.42);
      } else if (go) {
        swap(go.dataset.kind, +d.range.value, go);
      } else if (e.target.closest(".xc-sell")) {
        if (place === "bank") document.getElementById("bank").close();
        M.open({ tab: "stall" });
      }
    });
    desks.push(d);
    paint(d);
  }

  // Everything that follows the slider. Nothing is rebuilt here, so dragging stays smooth and keeps its focus.
  function amounts(d) {
    var a = +d.range.value, v = worth(a), owed = debt(), off = Math.min(debtWorth(a), owed), max = +d.range.max || 1;
    d.range.style.setProperty("--k", (a / max * 100).toFixed(1) + "%");
    d.out.textContent = G.num(a);
    d.pay.disabled = !off;
    d.get.disabled = !v;
    d.pay.querySelector("span").textContent = owed ? G.num(off) + " off, " + G.num(owed - off) + " left" : "You owe nothing";
    d.get.querySelector("span").textContent = "+" + G.num(v);
    d.clear.hidden = !owed || debtCost(owed) > held();
  }

  function paint(d) {
    var r = rate(), was = M.math.poseidoniaRate(day - 1), p = held(), pct = Math.round((r / was - 1) * 100);
    if (d.day !== day) {
      var worse = 0, i, f = M.math.poseidoniaForecast(day);
      for (i = 1; i <= 90; i++) if (M.math.poseidoniaRate(day - i) < r) worse++;
      d.rate.textContent = r.toFixed(2);
      d.move.textContent = (pct > 0 ? "+" : "") + pct + "% since yesterday";
      d.move.className = "xc-move" + (pct > 0 ? " is-up" : pct < 0 ? " is-down" : "");
      d.graph.innerHTML = chart();
      var win = M.math.chanceTodayWins(day);
      d.odds.textContent = Math.round(win * 100) + "%";
      d.band.textContent = f.lo.toFixed(2) + " to " + f.hi.toFixed(2);
      d.pull.innerHTML = COIN + cost(160);
      d.note.textContent = "Better than " + worse + " of the last 90 days. " + (win > 0.6 ? "High rates drift back down, so waiting has an opportunity cost."
        : win < 0.4 ? "Low rates drift back up, so patience is likely to pay." : "Waiting is close to a coin flip. Economists call that a fair price.");
      d.day = day;
    }
    d.held.innerHTML = COIN + G.num(p);
    d.owed.textContent = G.num(debt());
    d.some.hidden = !p;
    d.none.hidden = !!p;
    if (debt() > 0) d.stamp.hidden = true;
    if (+d.range.max !== p || !+d.range.value) { d.range.max = p; d.range.value = p; }
    amounts(d);
  }

  // The visitor's own books: a balance sheet at today's prices, and how evenly the copies are spread over the cards.
  function economy(snap) {
    var own = G.state.own, counts = [], spares = 0, copies = 0, id;
    for (id in own) {
      var n = own[id];
      if (!G.by[id] || !(n > 0)) continue;
      counts.push(n);
      copies += n;
      if (n > 1) spares += (n - 1) * M.math.unitPrice(G.by[id], snap.day, snap.factors, snap.wanted.idx);
    }
    counts.sort(function (a, b) { return a - b; });
    var rows = [["Diamonds", G.state.g, "has"], ["Poseidonia at today's rate", worth(held()), "has"], ["Spare cards at market price", worth(spares), "has"], ["Debt to the bank", debt(), "owes"]];
    var assets = rows[0][1] + rows[1][1] + rows[2][1], net = assets - debt(), top = Math.max(1, rows[0][1], rows[1][1], rows[2][1], debt());
    var sheet = rows.map(function (r) {
      return '<li class="is-' + r[2] + '"><span>' + r[0] + '</span><i style="--k:' + (r[1] / top * 100).toFixed(1) + '%"></i><b>' + (r[2] === "owes" && r[1] ? "-" : "") + G.num(r[1]) + "</b></li>";
    }).join("");
    var spread;
    if (counts.length < 5) {
      spread = '<p class="mk-sheet-lead">Own five different cards and your inequality can be measured.</p>';
    } else {
      var g = M.math.gini(counts), W = 220, H = 160, run = 0, path = "M10 " + (H - 10), few = Math.max(1, Math.round(counts.length / 10)), rich = 0;
      counts.forEach(function (c, i) {
        run += c;
        if (i >= counts.length - few) rich += c;
        path += "L" + (10 + (i + 1) / counts.length * (W - 20)).toFixed(1) + " " + (H - 10 - run / copies * (H - 20)).toFixed(1);
      });
      spread = '<div class="ec-lorenz"><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Lorenz curve of your copies"><path class="ec-area" d="' + path + 'Z"/><path class="ec-equal" d="M10 ' + (H - 10) + "L" + (W - 10) + ' 10"/><path class="ec-curve" d="' + path + '"/></svg>' +
        "<div><strong>Gini " + g.toFixed(2) + "</strong><p>Your most repeated 10% of cards hold " + Math.round(rich / copies * 100) + "% of all copies. " +
        (g < 0.15 ? "The sea is a model of equality." : g < 0.4 ? "Some cards are simply born into duplicates." : "A few cards own your album. There will be a documentary.") +
        "</p><small>0 means every card has as many copies as the next. 1 means one card has them all. The dashed line is perfect equality.</small></div></div>";
    }
    return '<div class="mk-sheet"><h3>Your economy</h3><p class="mk-sheet-lead">A balance sheet in diamonds, at today\'s prices. The one copy you keep of each card has sentimental value only.</p>' +
      '<ul class="ec-sheet">' + sheet + "</ul>" +
      '<div class="mk-stat-row"><div class="mk-stat-card"><dt>Net worth</dt><dd class="' + (net < 0 ? "ec-red" : "") + '">' + G.num(net) + '</dd></div><div class="mk-stat-card"><dt>Debt to assets</dt><dd>' + (assets ? G.num(debt() / assets * 100) + "%" : "undefined") + "</dd></div></div>" +
      '<p class="ec-verdict">' + (net < 0 ? "Insolvent. The bank is very proud of you." : debt() ? "Solvent, with debt. This is called leverage when rich people do it." : "Solvent and free of debt. The bank finds this suspicious.") + "</p>" +
      '<h3 class="ec-second">Inequality among your cards</h3>' + spread + "</div>";
  }

  function refresh() {
    day = M.math.localDay();
    desks.forEach(paint);
  }
  function clearWords() { tell(""); }

  mount(document.getElementById("bankExchange"), "bank");
  mount(document.getElementById("mkExchange"), "market");
  window.AnExchange = { rate: rate, worth: worth, cost: cost, held: held, debt: debt, swap: swap, economy: economy, refresh: refresh, clearWords: clearWords };
})();
