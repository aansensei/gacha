// The Bank of Free Diamonds, the virtualized album of 1,000 cards, and the card viewer.
(function () {
  "use strict";
  var G = window.AnGacha;
  var $ = function (id) { return document.getElementById(id); };
  function OUT(k) { return 1 - Math.pow(1 - k, 3); }

  /* ---------- state defaults ---------- */
  function defaultView() {
    return { tiers: [], own: "all", isNew: false, dup: false, kinds: [], sort: "rarity", dir: "desc", q: "" };
  }
  function ensureState() {
    var s = G.state;
    if (!s || typeof s !== "object") return;
    if (!s.own || typeof s.own !== "object") s.own = {};
    if (!Array.isArray(s.log)) s.log = [];
    if (!isFinite(s.bust) || s.bust < 0) s.bust = 0;
    if (!s.albumView || typeof s.albumView !== "object") {
      s.albumView = defaultView();
    } else {
      var v = s.albumView;
      if (!Array.isArray(v.tiers)) v.tiers = [];
      if (v.own !== "all" && v.own !== "owned" && v.own !== "missing") v.own = "all";
      v.isNew = !!v.isNew;
      v.dup = !!v.dup;
      if (!Array.isArray(v.kinds)) v.kinds = [];
      if (["rarity", "copies", "newest", "number", "name"].indexOf(v.sort) < 0) v.sort = "rarity";
      if (v.dir !== "asc" && v.dir !== "desc") v.dir = "desc";
      if (typeof v.q !== "string") v.q = "";
    }
    if (!s.albumSeen || typeof s.albumSeen !== "object") s.albumSeen = {};
    if (!isFinite(s.albumNext) || s.albumNext < 0) s.albumNext = 0;
    if (!isFinite(s.albumLastMax) || s.albumLastMax < 0) s.albumLastMax = 0;
    if (!s.albumMarks || typeof s.albumMarks !== "object") s.albumMarks = {};
    if (!isFinite(s.bankLoans) || s.bankLoans < 0) s.bankLoans = 0;
    if (!isFinite(s.bankSmallIdx) || s.bankSmallIdx < 0) s.bankSmallIdx = 0;
    if (!isFinite(s.bankLargeIdx) || s.bankLargeIdx < 0) s.bankLargeIdx = 0;
    if (!isFinite(s.bankClerkIdx) || s.bankClerkIdx < 0) s.bankClerkIdx = 0;
  }
  ensureState();

  /* ---------- card metadata ---------- */
  var POOL = G.pool;
  var META = new Array(POOL.length);
  var TIER_TOTALS = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  var MILESTONES = [10, 25, 50, 100];
  var KIND_LABEL = { joke: "Joke", junk: "Junk", fish: "Fish", character: "Character" };

  function cardKind(c) {
    if (!c.k) return "character";
    if (c.k === "meme") return "joke";
    if (c.k === "broken" || c.k === "mossy" || c.k === "limited" || c.k === "haunted") return "junk";
    return "fish";
  }
  for (var mi = 0; mi < POOL.length; mi++) {
    var mc = POOL[mi];
    META[mi] = {
      c: mc,
      idx: mi,
      no: String(mi + 1).padStart(4, "0"),
      nameLow: String(mc.t || "").toLowerCase(),
      kind: cardKind(mc)
    };
    TIER_TOTALS[mc.r]++;
  }
  // Lady Dummelia, Synthetic Data and Bootstrap Sample stand first in the album while the player holds one. They are not part of the 1,000, so progress never counts them.
  var STAND_META = ["dummy-variable", "synthetic-data", "bootstrap-sample"].map(function (id, i) {
    var c = G.by[id];
    return { c: c, idx: i - 3, no: "0000", nameLow: c.t.toLowerCase(), kind: c.thing ? "fish" : "character" };
  });
  var ALBUM = STAND_META.concat(META);
  function copiesOf(c) { return (c.key ? G.state[c.key] : G.state.own[c.id]) || 0; }
  var META_BY_ID = {};
  for (var bi = 0; bi < ALBUM.length; bi++) META_BY_ID[ALBUM[bi].c.id] = ALBUM[bi];

  /* ---------- bank of free diamonds ---------- */
  var REASONS_SMALL = [
    "No reason given and none required.",
    "You looked slightly low on fish.",
    "Welcome back fee, paid to you.",
    "Approved because the button was clicked.",
    "Reimbursement for emotional damage from an N pull.",
    "Tuesday bonus, regardless of the actual day.",
    "Reward for passing our zero-question audit.",
    "Refund for a coffee you did not buy here.",
    "Our printer jammed and printed extra diamonds.",
    "Hazard pay for looking at 0.1 + 0.2.",
    "Scholarship for advanced gacha optimism.",
    "Courtesy top-up from the floor manager.",
    "You smiled at the spreadsheet once.",
    "Annual loyalty dividend, collected minute one.",
    "Settlement for blaming a random bug on CSS.",
    "Grant for research on the missing left sock.",
    "Bonus for surviving a group project.",
    "Overnight interest on imaginary funds.",
    "Compensation for finding a broken tin can.",
    "Our intern pressed the shiny blue button.",
    "Good vibes adjustment approved by noon.",
    "Petty cash allowance for light fishing.",
    "Award for reading this far into the statement.",
    "Administrative surplus returned straight to you."
  ];
  var REASONS_LARGE = [
    "For the fish, which is definitely on the next pull.",
    "One more ten-pull, then a responsible pause.",
    "Strict scientific research on drop rates.",
    "Long-term investment in imaginary cardboard.",
    "Your horoscope strongly hinted at a UR.",
    "Emergency fund for an unexpected banner.",
    "Strategic reserve against soggy carp.",
    "Pre-approved optimism withdrawal.",
    "Our vault was getting slightly crowded.",
    "Sponsored by the committee for bad ideas.",
    "Celebrating a record low repayment intention.",
    "Diversifying into pretend marine assets.",
    "Approved to keep the clerk busy before lunch.",
    "Rounding error in your favor by sixteen thousand.",
    "Tuition for learning about soft pity firsthand.",
    "Insurance payout for another rubber glove.",
    "Special stipend for ambitious button mashing.",
    "Matched donation from the Department of Vibes.",
    "Treasury surplus cleared out before Friday.",
    "Confidence loan backed by a single coin flip.",
    "Capital injection for your fish portfolio.",
    "Bulk discount on completely free currency.",
    "Executive bonus for opening the bank twice.",
    "Quiet payout approved with zero follow-up."
  ];
  var LOAN_REASONS = [
    "100k loan approved on pure sock collateral.",
    "100k express financing cleared by a fish.",
    "100k optimism loan with zero due date.",
    "100k jumbo grant filed under misc.",
    "100k loan rubber-stamped before reading."
  ];
  var CLERK_OPEN = [
    "Welcome in. Every button here says yes.",
    "Our vault runs on confidence and zero math.",
    "Take whatever you need. The ocean does not bill us.",
    "Good to see you. Our approval rate remains 100%.",
    "Sign nothing, share nothing, take diamonds."
  ];
  var CLERK_SMALL = [
    "A tasteful 1,600. Very responsible.",
    "Delivered instantly. My fins are spotless.",
    "Solid top-up. That buys ten polite tries.",
    "Logged under completely valid reasons.",
    "Approved faster than you could blink."
  ];
  var CLERK_LARGE = [
    "Sixteen thousand out the door. Nice rhythm.",
    "Bold choice. The ledger looks impressive now.",
    "Big withdrawal approved. Zero questions asked.",
    "I just stamped that twice for extra morale.",
    "Strong energy today. May the sea be kind."
  ];
  var CLERK_LOAN = [
    "One hundred thousand approved. Your answers moved me.",
    "Best application I have read all hour.",
    "Stamped so hard the desk tilted. Enjoy.",
    "Collateral verified by pure imagination.",
    "You really nailed question one. Here is 100,000."
  ];
  var CLERK_QUIZ = [
    "Honesty looks great on a loan form.",
    "Noted carefully on a napkin.",
    "That answer usually gets promoted to yes.",
    "Excellent choice. Almost done."
  ];
  var CLERK_BUST = [
    "Clean slate issued. Everyone starts somewhere.",
    "Bankruptcy completed. Fresh 1,600 ready to go.",
    "We filed the old ledger under sea memories.",
    "Remarkable fresh start. We respect the commitment."
  ];
  var CLERK_REPAY = [
    "You are paying us back. We have no form for this.",
    "Fish money. Slightly damp, completely valid.",
    "I had to look up the word repay.",
    "The auditors came back from fishing to watch.",
    "Please stop. People will expect it from everyone."
  ];
  var CLERK_CANCEL = [
    "Good call. Keep those lovely cards.",
    "Disaster politely avoided. The vault applauds.",
    "Cards remain safe and dry."
  ];
  var CLERK_RICH = [
    "You currently outfund several fictional islands.",
    "Our biggest depositor and also our biggest spender."
  ];
  var RATINGS = [
    { min: 0, grade: "AAA", color: "#1698e8", desc: "Untested. We suspect you have not clicked enough yet." },
    { min: 1, grade: "AA+", color: "#1ba8b8", desc: "A gentle start. The intern gave a respectful nod." },
    { min: 3200, grade: "A minus", color: "#1fa888", desc: "Showing real promise. Still far too polite." },
    { min: 16000, grade: "B minus", color: "#4ab848", desc: "Now we are talking. Our auditors went fishing." },
    { min: 48000, grade: "C+", color: "#c4a308", desc: "Bold borrowing. We pinned your folder on the wall." },
    { min: 120000, grade: "D (Distinguished)", color: "#e68a14", desc: "The vault door no longer closes. Proud of you." },
    { min: 250000, grade: "F (Fabulous)", color: "#e85f30", desc: "Every calculator in the lobby politely retired." },
    { min: 500000, grade: "ZZZ", color: "#e04678", desc: "Beyond risk. We named a swivel chair after you." },
    { min: 1000000, grade: "404", color: "#b348c9", desc: "Repayment probability not found. Outstanding work." },
    { min: 5000000, grade: "LEGEND", color: "#0e2945", desc: "Honorary Vault Supervisor. Still no actual keys." }
  ];

  var bank = $("bank");
  var bkFx = $("bkFx");
  var bankGemsEl = $("bankGems");
  var bankGauge = $("bankGauge");
  var bankOpener = null;
  var rollRaf = 0;
  var lastRatingStep = -1;
  var loanAnswers = [null, null, null];
  var loanSubmitted = false;

  function buildClerkBadge() {
    var host = $("bankClerkArt");
    var fishHtml = scopeSvgIds(G.fish(1), "bk");
    host.innerHTML =
      '<span class="bk-clerk-fish">' + fishHtml + "</span>" +
      '<svg class="bk-clerk-tie" viewBox="0 0 24 30" aria-hidden="true">' +
        '<path d="M8 2h8l-2 5 4 14-6 7-6-7 4-14z" fill="#1698e8" stroke="#0e2945" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M7 2h10l-2 5H9z" fill="#0e2945"/>' +
      "</svg>";
  }
  buildClerkBadge();

  function buildGaugeSegments() {
    bankGauge.textContent = "";
    for (var i = 0; i < RATINGS.length; i++) {
      var seg = document.createElement("span");
      seg.className = "bk-seg";
      seg.style.setProperty("--seg-c", RATINGS[i].color);
      bankGauge.appendChild(seg);
    }
  }
  buildGaugeSegments();

  function nextLine(arr, key) {
    var idx = G.state[key] || 0;
    var text = arr[idx % arr.length];
    G.state[key] = idx + 1;
    return text;
  }
  function clerkSay(pool) {
    $("bankClerkLine").textContent = nextLine(pool, "bankClerkIdx");
  }
  function slamClerkStamp() {
    if (G.calm.matches) return;
    var el = $("bankClerkStamp");
    if (!el) return;
    el.classList.remove("is-stamping");
    void el.offsetWidth;
    el.classList.add("is-stamping");
  }
  function getRatingInfo(taken) {
    var step = 0;
    for (var i = 0; i < RATINGS.length; i++) {
      if (taken >= RATINGS[i].min) step = i;
    }
    return { step: step, info: RATINGS[step] };
  }

  function paintBank(line, animateFrom) {
    ensureState();
    if (line) $("bankLine").textContent = line;
    var bal = G.state.g;
    if (typeof animateFrom === "number" && !G.calm.matches) {
      rollBalance(animateFrom, bal);
    } else {
      if (rollRaf) { cancelAnimationFrame(rollRaf); rollRaf = 0; }
      bankGemsEl.textContent = G.num(bal);
    }
    var owed = Math.max(0, G.state.taken - (G.state.paid || 0));
    $("bankTaken").textContent = G.num(G.state.taken);
    $("bankPaid").textContent = G.num(G.state.paid || 0);
    $("bankDebt").textContent = G.num(owed);
    $("earnPace").hidden=!owed; $("earnPace").textContent=AnPowers.pace(G.state,AnExchange.rate());
    $("bankLoans").textContent = G.num(G.state.bankLoans);
    $("bankBust").textContent = G.num(G.state.bust);

    var r = getRatingInfo(owed);
    $("bankRating").textContent = r.info.grade;
    $("bankStep").textContent = "Step " + (r.step + 1) + " / " + RATINGS.length;
    $("bankRatingDesc").textContent = (!owed && G.state.paid ? "Paid in full. We had to look up what that means." : r.info.desc) + (G.state.bust > 0 ? " Survived " + G.state.bust + (G.state.bust === 1 ? " bankruptcy." : " bankruptcies.") : "");
    bankGauge.setAttribute("aria-valuenow", String(r.step + 1));
    bankGauge.setAttribute("aria-valuetext", r.info.grade);
    var segs = bankGauge.children;
    for (var i = 0; i < segs.length; i++) {
      segs[i].classList.toggle("is-on", i <= r.step);
    }
    if (lastRatingStep >= 0 && r.step > lastRatingStep) {
      $("bankClerkLine").textContent = "New rating reached: " + r.info.grade + ". Frame it.";
    }
    if (lastRatingStep >= 0 && r.step < lastRatingStep) {
      $("bankClerkLine").textContent = "Your rating is back to " + r.info.grade + ". We are a little disappointed.";
    }
    lastRatingStep = r.step;
    if (window.AnExchange) AnExchange.refresh();

    var L = $("log");
    L.textContent = "";
    var lines = G.state.log.length ? G.state.log.slice(0, 20) : [["Welcome gift. Do not spend it all on a fish.", 1600], G.gift];
    $("bankStmtCount").textContent = lines.length + (lines.length === 1 ? " line" : " lines") + " (max 20)";
    lines.forEach(function (l) {
      var li = document.createElement("li");
      var a = document.createElement("span");
      var b = document.createElement("b");
      var amt = Number(l[1]) || 0;
      a.textContent = String(l[0]).slice(0, 100);
      b.textContent = amt ? (amt < 0 ? "" : "+") + G.num(amt) : "Free";
      if (amt < 0) b.className = "is-neg";
      li.append(a, b);
      L.appendChild(li);
    });
  }

  function rollBalance(from, to) {
    if (rollRaf) cancelAnimationFrame(rollRaf);
    var t0 = performance.now();
    var dur = 680;
    function tick() {
      var k = Math.min(1, (performance.now() - t0) / dur);
      bankGemsEl.textContent = G.num(from + (to - from) * OUT(k));
      if (k < 1 && bank.open) {
        rollRaf = requestAnimationFrame(tick);
      } else {
        rollRaf = 0;
        bankGemsEl.textContent = G.num(to);
      }
    }
    rollRaf = requestAnimationFrame(tick);
  }

  function flyGems(sourceEl, count) {
    if (G.calm.matches || !sourceEl || !bank.open) return;
    var from = sourceEl.getBoundingClientRect();
    var to = bankGemsEl.getBoundingClientRect();
    var sx = from.left + from.width / 2 - 12;
    var sy = from.top + from.height / 2 - 12;
    var ex = to.left + Math.min(48, to.width / 2) - 12;
    var ey = to.top + to.height / 2 - 12;
    var total = Math.min(28, count);
    for (var i = 0; i < total; i++) {
      var d = document.createElement("i");
      d.className = "bk-coin";
      d.innerHTML = '<svg viewBox="0 0 24 24"><use href="#gem"/></svg>';
      bkFx.appendChild(d);
      var spreadX = (Math.random() - 0.5) * 180;
      var arcY = -60 - Math.random() * 140;
      var spin = ((Math.random() - 0.5) * 320).toFixed(0);
      var delay = i * 24;
      if (d.animate) {
        var anim = d.animate([
          { transform: "translate3d(" + sx.toFixed(1) + "px," + sy.toFixed(1) + "px,0) scale(0.7)", opacity: 0 },
          { transform: "translate3d(" + ((sx + ex) / 2 + spreadX).toFixed(1) + "px," + (Math.min(sy, ey) + arcY).toFixed(1) + "px,0) scale(1.1) rotate(" + spin + "deg)", opacity: 1, offset: 0.42 },
          { transform: "translate3d(" + ex.toFixed(1) + "px," + ey.toFixed(1) + "px,0) scale(0.6) rotate(" + (spin * 1.4).toFixed(0) + "deg)", opacity: 0 }
        ], { duration: 640, delay: delay, easing: "cubic-bezier(0.22, 0.72, 0.35, 1)", fill: "both" });
        (function (el) { anim.onfinish = function () { el.remove(); }; })(d);
        (function (el) { setTimeout(function () { if (el.parentNode) el.remove(); }, 640 + delay + 150); })(d);
      } else {
        d.remove();
      }
    }
    if (bankGemsEl.animate) {
      bankGemsEl.animate([
        { transform: "scale(1)" },
        { transform: "scale(1.09)" },
        { transform: "scale(1)" }
      ], { duration: 280, delay: 320, easing: "cubic-bezier(0.2, 1.4, 0.4, 1)" });
    }
  }

  function deposit(amount, reason, line, sourceEl, clerkPool, silent) {
    var prev = G.state.g;
    G.state.g += amount;
    G.state.taken += amount;
    G.state.log.unshift([reason, amount]);
    if (G.state.log.length > 20) G.state.log.length = 20;
    G.save();
    G.paint();
    if (G.state.g >= 10000000) clerkSay(CLERK_RICH);
    else clerkSay(clerkPool);
    slamClerkStamp();
    paintBank(line, prev);
    flyGems(sourceEl, amount >= 100000 ? 28 : amount >= 16000 ? 18 : 10);
    if (!silent) G.play("count", amount >= 16000 ? 0.8 : 0.65);
  }

  function openBank(line) {
    ensureState();
    bankOpener = document.activeElement;
    lastRatingStep = getRatingInfo(Math.max(0, G.state.taken - (G.state.paid || 0))).step;
    if (window.AnExchange) AnExchange.clearWords();
    $("bankConfirm").hidden = true;
    $("bankCeremony").hidden = true;
    if (G.state.g >= 10000000) clerkSay(CLERK_RICH);
    else clerkSay(CLERK_OPEN);
    paintBank(line || "Everything is free. Please do not tell the other banks.");
    if (!bank.open) { G.play("open", 0.65); bank.showModal(); }
  }
  // The Poseidonia counter paid something in, or gave diamonds out.
  document.addEventListener("anexchange", function (e) {
    if (!bank.open) return;
    var x = e.detail;
    if (x.kind === "debt") {
      clerkSay(CLERK_REPAY);
      slamClerkStamp();
      paintBank(x.cleared ? "Your debt is gone. The whole branch is standing up." : "Payment received. Nobody here knows where to put it.");
    } else {
      paintBank("Fish money in, diamonds out.", x.before);
      flyGems(x.source, 14);
    }
  });
  bank.addEventListener("close", function () {
    if (rollRaf) { cancelAnimationFrame(rollRaf); rollRaf = 0; }
    bkFx.textContent = "";
    if (bankOpener && bankOpener.focus) bankOpener.focus({ preventScroll: true });
  });
  bank.addEventListener("click", function (e) { if (e.target === bank) { G.play("close", 0.55); bank.close(); } });
  bank.addEventListener("cancel", function () { G.play("close", 0.55); });
  bank.querySelector("form").addEventListener("submit", function () { G.play("close", 0.55); });

  document.querySelectorAll(".bk-take[data-take]").forEach(function (b) {
    b.addEventListener("click", function () {
      var n = +b.dataset.take;
      var reason = n > 5000 ? nextLine(REASONS_LARGE, "bankLargeIdx") : nextLine(REASONS_SMALL, "bankSmallIdx");
      deposit(n, reason, "Approved instantly. Nobody checked.", b, n > 5000 ? CLERK_LARGE : CLERK_SMALL);
    });
  });

  /* ---------- loan application ---------- */
  function syncLoanUI() {
    var answered = loanAnswers.filter(function (v) { return v !== null; }).length;
    $("bankLoanProg").textContent = answered + " / 3";
    $("bankLoanSubmit").disabled = loanSubmitted || answered < 3;
    $("bankLoanReset").hidden = !loanSubmitted;
    bank.querySelectorAll(".bk-opt").forEach(function (btn) {
      var q = +btn.dataset.q;
      btn.setAttribute("aria-pressed", loanAnswers[q] === btn.dataset.a ? "true" : "false");
      btn.disabled = loanSubmitted;
    });
  }
  bank.addEventListener("click", function (e) {
    var opt = e.target.closest(".bk-opt");
    if (!opt || loanSubmitted) return;
    loanAnswers[+opt.dataset.q] = opt.dataset.a;
    syncLoanUI();
    clerkSay(CLERK_QUIZ);
    G.play("press", 0.42);
  });
  $("bankLoanSubmit").addEventListener("click", function () {
    if (loanSubmitted || loanAnswers.indexOf(null) >= 0) return;
    loanSubmitted = true;
    G.state.bankLoans = (G.state.bankLoans || 0) + 1;
    var stamp = $("bankStamp");
    stamp.hidden = false;
    if (!G.calm.matches) {
      stamp.style.animation = "none";
      void stamp.offsetWidth;
      stamp.style.animation = "";
    }
    syncLoanUI();
    var reason = LOAN_REASONS[(G.state.bankLoans - 1) % LOAN_REASONS.length];
    G.play("approve", 0.9);
    deposit(100000, reason, "Loan approved for 100,000 pretend diamonds.", this, CLERK_LOAN, true);
  });
  $("bankLoanReset").addEventListener("click", function () {
    loanAnswers = [null, null, null];
    loanSubmitted = false;
    $("bankStamp").hidden = true;
    syncLoanUI();
  });
  syncLoanUI();

  /* ---------- bankruptcy confirmation and ceremony ---------- */
  $("reset").addEventListener("click", function () {
    $("bankCeremony").hidden = true;
    $("bankConfirm").hidden = false;
    G.play("open", 0.55);
    $("bankCancelBust").focus({ preventScroll: true });
  });
  $("bankCancelBust").addEventListener("click", function () {
    $("bankConfirm").hidden = true;
    clerkSay(CLERK_CANCEL);
    G.play("close", 0.5);
    $("reset").focus({ preventScroll: true });
  });
  $("bankConfirmBust").addEventListener("click", function () {
    if ($("bankConfirm").hidden) return;
    var keepView = G.state.albumView || defaultView();
    var nextBust = (G.state.bust || 0) + 1;
    G.state = {
      g: 1600,
      taken: 0,
      paid: 0,
      pos: 0,
      p5: 0,
      p4: 0,
      pick: G.state.pick,
      sure: false,
      own: {},
      noise: {},
      log: [["Fresh start. We learned nothing.", 1600], G.gift],
      bust: nextBust,
      albumView: keepView,
      albumSeen: {},
      albumNext: 0,
      albumLastMax: 0,
      albumMarks: {},
      bankLoans: 0,
      bankSmallIdx: G.state.bankSmallIdx || 0,
      bankLargeIdx: G.state.bankLargeIdx || 0,
      bankClerkIdx: G.state.bankClerkIdx || 0,
      market: { cur: "pos", sold: 0, earned: 0, rounds: 0, regret: 0, best: 0, calls: [0, 0, 0, 0], got: 0, got2: 0, round: null },
      tune: {},
      auto: window.AnTune ? AnTune.cleanAuto(null) : { on: false, top: 3, leave: 2, keep: 1600 },
      tuneDay: 0,
      syn: 1,
      dum: 1,
      gift: 1
    };
    if (window.AnMarket && AnMarket.reset) AnMarket.reset();
    loanAnswers = [null, null, null];
    loanSubmitted = false;
    $("bankStamp").hidden = true;
    syncLoanUI();
    $("bankConfirm").hidden = true;
    $("bankCeremonyTitle").textContent = "Bankruptcy #" + nextBust + " complete";
    $("bankCeremony").hidden = false;
    lastRatingStep = 0;
    G.save();
    G.paint();
    slamClerkStamp();
    clerkSay(CLERK_BUST);
    paintBank("Bankruptcy accepted. Fresh 1,600 pretend diamonds issued.");
    G.play("bankrupt", 0.9);
  });

  G.openBank = openBank;
  $("openBank").addEventListener("click", function () { openBank(); });

  /* ---------- album art cache (max 120 detached nodes) ---------- */
  var CACHE_MAX = 120;
  var artCache = new Map();
  var scratch = document.createElement("div");

  function stripSilhouetteMarkup(html) {
    return html
      .replace(/<text[\s\S]*?<\/text>/gi, "")
      .replace(/<linearGradient[\s\S]*?<\/linearGradient>/gi, "")
      .replace(/\sstyle="[^"]*filter:[^"]*"/gi, "")
      .replace(/\sfill="(?!none)[^"]*"/g, ' fill="#44637e"')
      .replace(/\sstroke="(?!none)[^"]*"/g, ' stroke="#44637e"');
  }
  function scopeSvgIds(html, tag) {
    return html.replace(/id="(f[^"]*)"/g, 'id="' + tag + '-$1"').replace(/url\(#(f[^)]+)\)/g, 'url(#' + tag + '-$1)');
  }
  function createArtNode(c, missing) {
    var html = scopeSvgIds(G.bust(c), "alb");
    if (missing) html = stripSilhouetteMarkup(html);
    scratch.innerHTML = html;
    var wrap = document.createElement("div");
    wrap.className = "alb-art-node" + (c.scene ? " is-scene" : "");
    while (scratch.firstChild) {
      var child = scratch.firstChild;
      if (child.tagName === "IMG") {
        child.setAttribute("draggable", "false");
        child.setAttribute("loading", "lazy");
        child.setAttribute("decoding", "async");
      }
      wrap.appendChild(child);
    }
    return wrap;
  }
  function takeArtNode(c, missing) {
    var key = c.id + (missing ? ":m" : ":o");
    var entry = artCache.get(key);
    if (entry) {
      artCache.delete(key);
      entry.live = true;
      artCache.set(key, entry);
      return entry.node;
    }
    var node = createArtNode(c, missing);
    artCache.set(key, { node: node, live: true });
    return node;
  }
  function releaseArtNode(key) {
    var entry = artCache.get(key);
    if (!entry) return;
    entry.live = false;
    artCache.delete(key);
    artCache.set(key, entry);
    if (artCache.size <= CACHE_MAX) return;
    var it = artCache.keys();
    while (artCache.size > CACHE_MAX) {
      var k = it.next().value;
      if (k === undefined) break;
      var candidate = artCache.get(k);
      if (candidate && !candidate.live) artCache.delete(k);
      else break;
    }
  }

  /* ---------- album elements and state ---------- */
  var alb = $("album");
  var albScroll = $("albScroll");
  var albProg = $("albProg");
  var albStage = $("albStage");
  var albEmpty = $("albEmpty");
  var albFilters = $("albFilters");
  var albScrim = $("albScrim");
  var albFilterOpen = $("albFilterOpen");
  var albSearch = $("albSearch");
  var albSearchClear = $("albSearchClear");
  var albSort = $("albSort");
  var albDir = $("albDir");
  var albDirText = $("albDirText");
  var albMatch = $("albMatch");
  var albClear = $("albClear");
  var albApply = $("albApply");
  var albTotal = $("albTotal");
  var albPct = $("albPct");
  var albFill = $("albFill");
  var albTiers = $("albTiers");
  var albToast = $("albToast");

  var albumOpener = null;
  var sessionPrevMax = 0;
  var filtered = [];
  var tierBtns = {};
  var tierCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  var ownedTotal = 0;
  var layout = { cols: 3, gap: 8, cellW: 110, cellH: 152, strideX: 118, strideY: 160, viewH: 600, stageTop: 0 };
  var activeSlots = new Map();
  var freeSlots = [];
  var scrollRaf = 0;
  var toastTimer = 0;
  var toastQueue = [];
  var focusedSlotIdx = 0;
  var filterSheetOpen = false;
  var searchTimer = 0;
  var tierMeterEls = {};

  function buildTierMeters() {
    albTiers.textContent = "";
    for (var r = 6; r >= 1; r--) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "alb-tier-m";
      btn.dataset.tier = String(r);
      btn.setAttribute("aria-pressed", "false");
      var top = document.createElement("span");
      top.className = "alb-tier-top";
      var label = document.createElement("b");
      label.textContent = G.tier[r];
      var cnt = document.createElement("span");
      cnt.textContent = "0/" + TIER_TOTALS[r];
      top.append(label, cnt);
      var bar = document.createElement("span");
      bar.className = "alb-tier-bar";
      var fill = document.createElement("i");
      bar.appendChild(fill);
      btn.append(top, bar);
      albTiers.appendChild(btn);
      tierMeterEls[r] = { btn: btn, cnt: cnt, fill: fill };
    }
  }
  buildTierMeters();

  /* ---------- progress and milestones ---------- */
  function syncSeen() {
    var own = G.state.own;
    var seen = G.state.albumSeen;
    sessionPrevMax = G.state.albumLastMax || 0;
    var changed = false;
    for (var i = 0; i < META.length; i++) {
      var id = META[i].c.id;
      if (own[id] > 0) {
        if (!seen[id]) {
          G.state.albumNext++;
          seen[id] = G.state.albumNext;
          changed = true;
        }
      } else if (seen[id]) {
        delete seen[id];
        changed = true;
      }
    }
    if (changed) G.save();
  }

  function updateProgress(checkMilestones) {
    var own = G.state.own;
    ownedTotal = 0;
    for (var r = 1; r <= 6; r++) tierCounts[r] = 0;
    for (var i = 0; i < META.length; i++) {
      var m = META[i];
      if (own[m.c.id] > 0) {
        ownedTotal++;
        tierCounts[m.c.r]++;
      }
    }
    var pct = (ownedTotal / POOL.length) * 100;
    renderRewards();
    albTotal.textContent = G.num(ownedTotal) + " / " + G.num(POOL.length);
    albPct.textContent = (pct < 10 && pct > 0 ? pct.toFixed(1) : Math.floor(pct)) + "%";
    albFill.style.transform = "scaleX(" + (ownedTotal / POOL.length).toFixed(4) + ")";

    var marks = G.state.albumMarks;
    var newlyHit = [];
    for (var t = 6; t >= 1; t--) {
      var got = tierCounts[t];
      var tot = TIER_TOTALS[t];
      var frac = tot ? got / tot : 0;
      var el = tierMeterEls[t];
      el.cnt.textContent = got + "/" + tot;
      el.fill.style.transform = "scaleX(" + frac.toFixed(4) + ")";
      el.btn.setAttribute("aria-pressed", G.state.albumView.tiers.indexOf(t) >= 0 ? "true" : "false");
      el.btn.setAttribute("aria-label", G.tier[t] + " tier, " + got + " of " + tot + " owned");

      if (checkMilestones) {
        var key = String(t);
        if (!Array.isArray(marks[key])) marks[key] = [];
        var best = 0;
        for (var j = 0; j < MILESTONES.length; j++) {
          var th = MILESTONES[j];
          if (frac * 100 >= th && marks[key].indexOf(th) < 0) {
            marks[key].push(th);
            best = th;
          }
        }
        if (best > 0) newlyHit.push({ r: t, pct: best, got: got, tot: tot });
      }
    }
    if (newlyHit.length) {
      G.save();
      if (newlyHit.length === 1) {
        var h = newlyHit[0];
        queueToast(G.tier[h.r] + " MILESTONE", h.pct + "% collected", h.got + " of " + h.tot + " cards found", h.pct === 100);
      } else {
        var topPct = newlyHit.reduce(function (a, b) { return Math.max(a, b.pct); }, 0);
        var names = newlyHit.map(function (x) { return G.tier[x.r] + " " + x.pct + "%"; }).join(", ");
        queueToast(newlyHit.length + " MILESTONES", "New archive marks reached", names, topPct === 100);
      }
    }
    if (checkMilestones && window.AnFish && Array.isArray(AnFish.species)) {
      if (!Array.isArray(marks.species)) marks.species = [];
      var spTotal = {}, spGot = {}, spDone = [];
      for (var si = 0; si < META.length; si++) {
        var sc = META[si].c;
        if (typeof sc.s === "number") {
          spTotal[sc.s] = (spTotal[sc.s] || 0) + 1;
          if (own[sc.id] > 0) spGot[sc.s] = (spGot[sc.s] || 0) + 1;
        }
      }
      for (var sk in spTotal) {
        var sIdx = +sk;
        if (spGot[sk] === spTotal[sk] && marks.species.indexOf(sIdx) < 0) {
          marks.species.push(sIdx);
          spDone.push(AnFish.species[sIdx] || "Species #" + (sIdx + 1));
        }
      }
      if (spDone.length) {
        G.save();
        if (spDone.length === 1) {
          queueToast("SPECIES COMPLETE", spDone[0], "All 20 versions caught", true);
        } else {
          queueToast(spDone.length + " SPECIES COMPLETE", "Full collections found", spDone.join(", "), true);
        }
      }
    }
  }

  function queueToast(tag, title, sub, isBig) {
    toastQueue.push({ tag: tag, title: title, sub: sub, isBig: !!isBig });
    if (!toastTimer) showNextToast();
  }
  function showNextToast() {
    if (!toastQueue.length || !alb.open) {
      albToast.hidden = true;
      toastTimer = 0;
      return;
    }
    var item = toastQueue.shift();
    $("albToastTag").textContent = item.tag;
    $("albToastTitle").textContent = item.title;
    $("albToastSub").textContent = item.sub;
    albToast.hidden = false;
    albToast.style.animation = "none";
    void albToast.offsetWidth;
    albToast.style.animation = "";
    G.play("milestone", item.isBig ? 0.85 : 0.7);
    toastTimer = setTimeout(function () {
      albToast.hidden = true;
      toastTimer = 0;
      if (toastQueue.length) showNextToast();
    }, 3200);
  }

  /* ---------- filtering and sorting ---------- */
  function activeFilterCount(v) {
    var n = 0;
    if (v.tiers.length) n += v.tiers.length;
    if (v.own !== "all") n++;
    if (v.isNew) n++;
    if (v.dup) n++;
    if (v.kinds.length) n += v.kinds.length;
    if (v.q.trim()) n++;
    return n;
  }

  function syncFilterUI() {
    var v = G.state.albumView;
    albSort.value = v.sort;
    var dirWord = v.dir === "asc" ? "Ascending" : "Descending";
    albDir.dataset.dir = v.dir;
    albDirText.textContent = dirWord;
    albDir.setAttribute("aria-label", "Sort direction: " + dirWord);
    if (document.activeElement !== albSearch) albSearch.value = v.q;
    albSearchClear.hidden = !v.q;

    alb.querySelectorAll("[data-tier].alb-chip-tier").forEach(function (b) {
      b.setAttribute("aria-pressed", v.tiers.indexOf(+b.dataset.tier) >= 0 ? "true" : "false");
    });
    for (var r = 1; r <= 6; r++) {
      tierMeterEls[r].btn.setAttribute("aria-pressed", v.tiers.indexOf(r) >= 0 ? "true" : "false");
    }
    alb.querySelectorAll("[data-own]").forEach(function (b) {
      b.setAttribute("aria-pressed", v.own === b.dataset.own ? "true" : "false");
    });
    $("albNew").setAttribute("aria-pressed", v.isNew ? "true" : "false");
    $("albDup").setAttribute("aria-pressed", v.dup ? "true" : "false");
    alb.querySelectorAll("[data-kind]").forEach(function (b) {
      b.setAttribute("aria-pressed", v.kinds.indexOf(b.dataset.kind) >= 0 ? "true" : "false");
    });

    var count = activeFilterCount(v);
    var badge = $("albFilterBadge");
    badge.hidden = count === 0;
    badge.textContent = String(count);
    albClear.disabled = count === 0;
  }

  function isCardNew(id) {
    var cnt = G.state.own[id];
    if (!(cnt > 0)) return false;
    var seq = G.state.albumSeen[id] || 0;
    return seq > sessionPrevMax;
  }

  function computeFiltered() {
    var v = G.state.albumView;
    var seen = G.state.albumSeen;
    var q = v.q.trim().toLowerCase();
    var out = [];

    for (var i = 0; i < ALBUM.length; i++) {
      var m = ALBUM[i];
      var cnt = copiesOf(m.c);
      if (m.c.key && !cnt) continue;
      if (v.tiers.length && v.tiers.indexOf(m.c.r) < 0) continue;
      if (v.own === "owned" && cnt <= 0) continue;
      if (v.own === "missing" && cnt > 0) continue;
      if (v.isNew && !isCardNew(m.c.id)) continue;
      if (v.dup && cnt <= 1) continue;
      if (v.kinds.length && v.kinds.indexOf(m.kind) < 0) continue;
      if (q) {
        if (cnt <= 0 || m.nameLow.indexOf(q) < 0) continue;
      }
      out.push(m);
    }

    var dirMul = v.dir === "asc" ? 1 : -1;
    var sortBy = v.sort;
    out.sort(function (a, b) {
      var oa = copiesOf(a.c);
      var ob = copiesOf(b.c);
      var cmp = 0;
      if (sortBy === "rarity") {
        if ((oa > 0) !== (ob > 0)) return oa > 0 ? -1 : 1;
        cmp = (a.c.r - b.c.r) * dirMul;
      } else if (sortBy === "copies") {
        cmp = (oa - ob) * dirMul;
      } else if (sortBy === "newest") {
        if ((oa > 0) !== (ob > 0)) return oa > 0 ? -1 : 1;
        if (oa > 0 && ob > 0) cmp = ((seen[a.c.id] || 0) - (seen[b.c.id] || 0)) * dirMul;
      } else if (sortBy === "number") {
        cmp = (a.idx - b.idx) * dirMul;
      } else if (sortBy === "name") {
        if ((oa > 0) !== (ob > 0)) return oa > 0 ? -1 : 1;
        if (oa > 0 && ob > 0) cmp = a.nameLow.localeCompare(b.nameLow) * dirMul;
      }
      return cmp !== 0 ? cmp : a.idx - b.idx;
    });

    filtered = out;
    var label = out.length === 1 ? "1 card" : G.num(out.length) + " cards";
    albMatch.textContent = label;
    albApply.textContent = "Show " + label;
    updateEmptyState();
  }

  function updateEmptyState() {
    if (filtered.length > 0) {
      albEmpty.hidden = true;
      return;
    }
    var v = G.state.albumView;
    var title = "No matching cards";
    var msg = "Try removing a filter to bring cards back into view.";
    if (v.q.trim()) {
      title = "No owned card found";
      msg = 'Nothing you own matches "' + v.q.trim() + '". Missing cards never appear in search.';
    } else if (v.isNew) {
      title = "No new cards yet";
      msg = "Nothing new has been caught since your last album visit. Pull again to add something fresh.";
    } else if (v.dup) {
      title = "No duplicates yet";
      msg = "Pull any card a second time and it will show up here.";
    } else if (v.own === "owned" && ownedTotal === 0) {
      title = "The net is empty";
      msg = "You do not own any cards yet. Visit the banner to cast a line, or grab free diamonds at the bank.";
    } else if (v.own === "missing" && ownedTotal === POOL.length) {
      title = "All cards collected";
      msg = "Every card in the sea is already yours. Nothing is missing.";
    } else if (v.own === "missing") {
      title = "Nothing missing here";
      msg = "You already own every card that fits the active filters.";
    } else if (v.kinds.length === 1) {
      var k = v.kinds[0];
      if (k === "character") { title = "No characters match"; msg = "They are in the album. Change your other filters to see them."; }
      else if (k === "joke") { title = "No jokes match"; msg = "Try clearing the tier or status filters to see the 64 programmer jokes."; }
      else if (k === "junk") { title = "No junk matches"; msg = "No sea-floor finds match right now. Clear a filter to look again."; }
      else { title = "No fish match"; msg = "Not a single fish fits these filters. Clear one and cast again."; }
    } else if (v.tiers.length) {
      var tn = v.tiers.map(function (r) { return G.tier[r]; }).join(", ");
      title = "No " + tn + " cards here";
      msg = "Change the status or kind filter to see cards from this tier.";
    } else if (v.own === "owned") {
      title = "No owned cards here";
      msg = "You have not caught any card that matches these filters yet.";
    }
    $("albEmptyTitle").textContent = title;
    $("albEmptyMsg").textContent = msg;
    albEmpty.hidden = false;
  }

  /* ---------- virtualized grid rendering ---------- */
  function createSlot() {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "alb-slot";
    var top = document.createElement("span");
    top.className = "alb-slot-top";
    var no = document.createElement("span");
    no.className = "alb-no";
    var tbadge = document.createElement("i");
    tbadge.className = "alb-tbadge";
    top.append(no, tbadge);
    var artBox = document.createElement("span");
    artBox.className = "alb-art-box";
    artBox.setAttribute("aria-hidden", "true");
    var flags = document.createElement("span");
    flags.className = "alb-flags";
    var fNew = document.createElement("em");
    fNew.className = "alb-flag-new";
    fNew.textContent = "NEW";
    fNew.hidden = true;
    flags.appendChild(fNew);
    var fCnt = document.createElement("em");
    fCnt.className = "alb-flag-cnt";
    fCnt.hidden = true;
    var fTune = document.createElement("span");
    fTune.className = "alb-slot-tune";
    fTune.hidden = true;
    var plate = document.createElement("span");
    plate.className = "alb-plate";
    var name = document.createElement("span");
    name.className = "alb-name";
    plate.appendChild(name);
    b.append(top, artBox, flags, fCnt, fTune, plate);
    b._r = { no: no, tbadge: tbadge, artBox: artBox, fNew: fNew, fCnt: fCnt, fTune: fTune, name: name, artKey: null, idx: -1, cardId: null };
    return b;
  }

  function releaseSlot(slot) {
    var r = slot._r;
    if (r.artBox.firstChild) {
      r.artBox.removeChild(r.artBox.firstChild);
    }
    if (r.artKey) {
      releaseArtNode(r.artKey);
      r.artKey = null;
    }
    r.idx = -1;
    r.cardId = null;
    slot.remove();
    freeSlots.push(slot);
  }

  function clearActiveSlots() {
    activeSlots.forEach(function (slot) { releaseSlot(slot); });
    activeSlots.clear();
  }

  function bindSlot(slot, listIdx) {
    var m = filtered[listIdx];
    var c = m.c;
    var cnt = copiesOf(c);
    var missing = cnt <= 0;
    var r = slot._r;
    var col = listIdx % layout.cols;
    var row = (listIdx - col) / layout.cols;

    slot.dataset.r = String(c.r);
    slot.dataset.id = c.id;
    slot.dataset.idx = String(listIdx);
    slot.classList.toggle("is-missing", missing);
    slot.disabled = missing;
    slot.style.width = layout.cellW + "px";
    slot.style.height = layout.cellH + "px";
    slot.style.transform = "translate3d(" + (col * layout.strideX) + "px," + (row * layout.strideY) + "px,0)";

    r.idx = listIdx;
    r.cardId = c.id;
    r.no.textContent = "#" + m.no;
    r.tbadge.textContent = G.tier[c.r];
    if (missing) {
      r.name.textContent = "Undiscovered";
      r.fNew.hidden = true;
      r.fCnt.hidden = true;
      r.fTune.hidden = true;
      r.fTune.innerHTML = "";
      slot.setAttribute("aria-label", "Card " + m.no + ", " + G.tier[c.r] + ", not yet owned");
    } else {
      r.name.textContent = c.t;
      r.fNew.hidden = !isCardNew(c.id);
      if (cnt > 1) {
        r.fCnt.textContent = "x" + cnt;
        r.fCnt.hidden = false;
      } else {
        r.fCnt.hidden = true;
      }
      var tEp = window.AnTune ? AnTune.epoch(c.id, G.state) : 0;
      if (tEp > 0) {
        r.fTune.innerHTML = AnTune.starSvg(tEp, 10);
        r.fTune.hidden = false;
      } else {
        r.fTune.hidden = true;
        r.fTune.innerHTML = "";
      }
      slot.setAttribute("aria-label", c.t + ", " + G.tier[c.r] + ", card " + m.no + ", " + cnt + " owned" + (tEp ? ", epoch " + tEp : ""));
    }

    var artKey = c.id + (missing ? ":m" : ":o");
    if (r.artKey !== artKey) {
      if (r.artBox.firstChild) r.artBox.removeChild(r.artBox.firstChild);
      if (r.artKey) releaseArtNode(r.artKey);
      r.artKey = artKey;
      r.artBox.appendChild(takeArtNode(c, missing));
    }
    slot.tabIndex = !missing && listIdx === focusedSlotIdx ? 0 : -1;
  }

  function ensureFocusableSlot() {
    var hasFocusTarget = false;
    activeSlots.forEach(function (slot) {
      if (!slot.disabled && slot.tabIndex === 0) hasFocusTarget = true;
    });
    if (hasFocusTarget) return;
    var firstOwned = -1;
    for (var i = 0; i < filtered.length; i++) {
      if (copiesOf(filtered[i].c) > 0) { firstOwned = i; break; }
    }
    focusedSlotIdx = firstOwned >= 0 ? firstOwned : 0;
    var target = activeSlots.get(focusedSlotIdx);
    if (target && !target.disabled) target.tabIndex = 0;
  }

  function measureLayout() {
    var w = albStage.clientWidth || (albScroll.clientWidth - 36);
    if (w < 120) w = 320;
    var cols = w < 480 ? 3 : w < 680 ? 4 : w < 940 ? 5 : 6;
    var gap = w < 480 ? 8 : 10;
    var cellW = Math.floor((w - gap * (cols - 1)) / cols);
    var cellH = Math.round(cellW * 1.42);
    layout.cols = cols;
    layout.gap = gap;
    layout.cellW = cellW;
    layout.cellH = cellH;
    layout.strideX = cellW + gap;
    layout.strideY = cellH + gap;
    layout.viewH = albScroll.clientHeight || 600;
    layout.stageTop = albStage.offsetTop;
    var totalRows = Math.ceil(filtered.length / cols);
    albStage.style.height = totalRows ? (totalRows * layout.strideY - gap) + "px" : "0px";
  }

  function renderWindow(forceRebind) {
    if (!alb.open) return;
    if (!filtered.length) {
      clearActiveSlots();
      return;
    }
    var relTop = albScroll.scrollTop - layout.stageTop;
    var totalRows = Math.ceil(filtered.length / layout.cols);
    var firstVis = Math.floor(Math.max(0, relTop) / layout.strideY);
    var lastVis = Math.floor(Math.max(0, relTop + layout.viewH) / layout.strideY);
    var bufRows = Math.max(2, Math.ceil(layout.viewH / layout.strideY));
    var startRow = Math.max(0, firstVis - bufRows);
    var endRow = Math.min(totalRows - 1, lastVis + bufRows);
    var startIdx = startRow * layout.cols;
    var endIdx = Math.min(filtered.length - 1, (endRow + 1) * layout.cols - 1);

    if (forceRebind) {
      clearActiveSlots();
    } else {
      var toDrop = [];
      activeSlots.forEach(function (slot, idx) {
        if (idx < startIdx || idx > endIdx) toDrop.push(idx);
      });
      for (var d = 0; d < toDrop.length; d++) {
        releaseSlot(activeSlots.get(toDrop[d]));
        activeSlots.delete(toDrop[d]);
      }
    }

    var frag = null;
    for (var i = startIdx; i <= endIdx; i++) {
      var existing = activeSlots.get(i);
      if (existing) continue;
      var slot = freeSlots.length ? freeSlots.pop() : createSlot();
      bindSlot(slot, i);
      activeSlots.set(i, slot);
      if (!frag) frag = document.createDocumentFragment();
      frag.appendChild(slot);
    }
    if (frag) albStage.appendChild(frag);
    ensureFocusableSlot();
  }

  function renderRewards() {
    var host=$("earnRewards"),e=AnPowers.state(),count=Object.keys(G.state.own).length,amount=0;
    var marks=Array.from({length:10},function(_,i){var hit=count>=(i+1)*100,claimed=e.steps&(1<<i);if(hit&&!claimed)amount+=1000+500*i;return '<span class="'+(claimed?"claimed":hit?"ready":"")+'">'+(i+1)*100+'</span>';}).join("");
    host.innerHTML='<div class="earn-marks">'+marks+'</div><button class="mk-btn" '+(!amount?"disabled":"")+'>Collect '+G.num(amount)+' Poseidonia</button>';
    host.onclick=function(ev){if(!ev.target.closest("button")||!amount)return;for(var i=0;i<10;i++)if(count>=(i+1)*100)e.steps|=1<<i;AnPowers.income(amount);G.save();G.paint();G.play("new",.8);renderRewards();};
  }
  function refreshAlbum(resetScroll) {
    if (resetScroll) albScroll.scrollTop = 0;
    computeFiltered();
    syncFilterUI();
    measureLayout();
    renderWindow(true);
  }

  function onScroll() {
    if (scrollRaf || !alb.open) return;
    scrollRaf = requestAnimationFrame(function () {
      scrollRaf = 0;
      renderWindow(false);
    });
  }
  albScroll.addEventListener("scroll", onScroll, { passive: true });

  var resizeRaf = 0;
  window.addEventListener("resize", function () {
    if (!alb.open || resizeRaf) return;
    resizeRaf = requestAnimationFrame(function () {
      resizeRaf = 0;
      measureLayout();
      renderWindow(true);
    });
  }, { passive: true });

  document.addEventListener("visibilitychange", function () {
    var hidden = document.visibilityState === "hidden";
    document.body.classList.toggle("is-page-hidden", hidden);
    if (hidden) {
      if (scrollRaf) { cancelAnimationFrame(scrollRaf); scrollRaf = 0; }
      if (toastTimer) { clearTimeout(toastTimer); toastTimer = 0; }
      stopGyro();
    } else if (alb.open && toastQueue.length && !toastTimer) {
      showNextToast();
    } else if (look.open) {
      startGyro();
    }
  });

  /* ---------- filter sheet (mobile) ---------- */
  function openFilterSheet() {
    filterSheetOpen = true;
    albScrim.hidden = false;
    albFilters.classList.add("is-open");
    albFilterOpen.setAttribute("aria-expanded", "true");
    $("albFilterClose").focus({ preventScroll: true });
  }
  function closeFilterSheet() {
    if (!filterSheetOpen) return;
    filterSheetOpen = false;
    albFilters.classList.remove("is-open");
    albScrim.hidden = true;
    albFilterOpen.setAttribute("aria-expanded", "false");
    albFilterOpen.focus({ preventScroll: true });
  }
  albFilterOpen.addEventListener("click", function () {
    if (filterSheetOpen) closeFilterSheet();
    else openFilterSheet();
  });
  $("albFilterClose").addEventListener("click", closeFilterSheet);
  albApply.addEventListener("click", closeFilterSheet);
  albScrim.addEventListener("click", closeFilterSheet);

  /* ---------- filter controls ---------- */
  function toggleArrayItem(arr, val) {
    var i = arr.indexOf(val);
    if (i >= 0) arr.splice(i, 1);
    else arr.push(val);
  }
  function applyViewChange() {
    G.play("filter", 0.48);
    G.save();
    refreshAlbum(true);
  }

  albSort.addEventListener("change", function () {
    G.state.albumView.sort = albSort.value;
    applyViewChange();
  });
  albDir.addEventListener("click", function () {
    G.state.albumView.dir = G.state.albumView.dir === "asc" ? "desc" : "asc";
    applyViewChange();
  });
  alb.addEventListener("click", function (e) {
    var tierBtn = e.target.closest("[data-tier]");
    if (tierBtn) {
      toggleArrayItem(G.state.albumView.tiers, +tierBtn.dataset.tier);
      applyViewChange();
      return;
    }
    var ownBtn = e.target.closest("[data-own]");
    if (ownBtn) {
      G.state.albumView.own = ownBtn.dataset.own;
      applyViewChange();
      return;
    }
    var kindBtn = e.target.closest("[data-kind]");
    if (kindBtn) {
      toggleArrayItem(G.state.albumView.kinds, kindBtn.dataset.kind);
      applyViewChange();
    }
  });
  $("albNew").addEventListener("click", function () {
    G.state.albumView.isNew = !G.state.albumView.isNew;
    applyViewChange();
  });
  $("albDup").addEventListener("click", function () {
    G.state.albumView.dup = !G.state.albumView.dup;
    applyViewChange();
  });
  function clearAllFilters() {
    var v = G.state.albumView;
    v.tiers = [];
    v.own = "all";
    v.isNew = false;
    v.dup = false;
    v.kinds = [];
    v.q = "";
    albSearch.value = "";
    applyViewChange();
  }
  albClear.addEventListener("click", clearAllFilters);
  $("albEmptyClear").addEventListener("click", clearAllFilters);

  albSearch.addEventListener("input", function () {
    G.state.albumView.q = albSearch.value;
    albSearchClear.hidden = !albSearch.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      G.save();
      refreshAlbum(true);
    }, 90);
  });
  albSearchClear.addEventListener("click", function () {
    albSearch.value = "";
    G.state.albumView.q = "";
    albSearchClear.hidden = true;
    applyViewChange();
    albSearch.focus({ preventScroll: true });
  });

  /* ---------- keyboard grid navigation ---------- */
  function findNextOwned(fromIdx, step) {
    var i = fromIdx + step;
    while (i >= 0 && i < filtered.length) {
      if (copiesOf(filtered[i].c) > 0) return i;
      i += step;
    }
    return -1;
  }
  albStage.addEventListener("keydown", function (e) {
    var slot = e.target.closest(".alb-slot");
    if (!slot) return;
    var cur = +slot.dataset.idx;
    var target = -1;
    if (e.key === "ArrowRight") target = findNextOwned(cur, 1);
    else if (e.key === "ArrowLeft") target = findNextOwned(cur, -1);
    else if (e.key === "ArrowDown") target = findNextOwned(cur, layout.cols);
    else if (e.key === "ArrowUp") target = findNextOwned(cur, -layout.cols);
    else if (e.key === "Home") target = findNextOwned(-1, 1);
    else if (e.key === "End") target = findNextOwned(filtered.length, -1);
    else return;
    if (target < 0) return;
    e.preventDefault();
    focusedSlotIdx = target;
    var row = Math.floor(target / layout.cols);
    var yTop = layout.stageTop + row * layout.strideY;
    var yBot = yTop + layout.cellH;
    if (yTop < albScroll.scrollTop) albScroll.scrollTop = yTop - 8;
    else if (yBot > albScroll.scrollTop + layout.viewH) albScroll.scrollTop = yBot - layout.viewH + 8;
    renderWindow(false);
    var nextSlot = activeSlots.get(target);
    if (nextSlot && !nextSlot.disabled) {
      activeSlots.forEach(function (s) { s.tabIndex = -1; });
      nextSlot.tabIndex = 0;
      nextSlot.focus({ preventScroll: true });
    }
  });

  /* ---------- open, close, and temporary card look ---------- */
  function openAlbum() {
    ensureState();
    albumOpener = document.activeElement;
    syncSeen();
    if (!alb.open) { G.play("open", 0.65); alb.showModal(); }
    albScroll.scrollTop = 0;
    updateProgress(true);
    computeFiltered();
    syncFilterUI();
    measureLayout();
    renderWindow(true);
  }
  alb.querySelector("form").addEventListener("submit", function () { G.play("close", 0.55); });
  alb.addEventListener("click", function (e) { if (e.target === alb) { G.play("close", 0.55); alb.close(); } });
  alb.addEventListener("cancel", function (e) {
    if (filterSheetOpen) {
      e.preventDefault();
      G.play("close", 0.5);
      closeFilterSheet();
    } else {
      G.play("close", 0.55);
    }
  });
  alb.addEventListener("close", function () {
    if (scrollRaf) { cancelAnimationFrame(scrollRaf); scrollRaf = 0; }
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = 0; }
    toastQueue = [];
    albToast.hidden = true;
    closeFilterSheet();
    if (G.state.albumLastMax !== G.state.albumNext) {
      G.state.albumLastMax = G.state.albumNext;
      G.save();
    }
    if (albumOpener && albumOpener.focus) albumOpener.focus({ preventScroll: true });
  });
  $("openAlbum").addEventListener("click", openAlbum);
  $("openLicence").addEventListener("click", function () {
    if (window.AnShare) AnShare.open({ mode: "licence" });
  });
  var albSellSpares = $("albSellSpares");
  if (albSellSpares) albSellSpares.addEventListener("click", function () {
    if (window.AnMarket) AnMarket.open({ tab: "stall" });
  });
  var albLabBtn = $("openLab");
  if (albLabBtn) albLabBtn.addEventListener("click", function () {
    if (window.AnTune) AnTune.openLab();
  });
  window._tnRefreshAlbum = function () {
    if (alb.open) { updateProgress(false); refreshAlbum(false); }
    var m = look.open && ownedList[lookPos];
    if (!m) return;
    if (!copiesOf(m.c)) { closeLook(); return; }
    ownedList = ownedList.filter(function (x) { return copiesOf(x.c) > 0; });
    lookPos = ownedList.indexOf(m);
    renderLookCard(0);
  };

  /* ---------- card view (cv-*) ---------- */
  function cvStars(n) {
    var s = "";
    for (var i = 0; i < n; i++) s += '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#star"/></svg>';
    return '<span class="cv-stars" aria-label="' + n + ' stars">' + s + "</span>";
  }
  function urSingleRate(c) {
    var st = G.state;
    if (c.key) return st.sure ? "0%, for now" : "0.075%";
    if (c.id === st.pick) return st.sure ? "0.60%" : "0.30%";
    return st.sure ? "0%, for now" : "0.007%";
  }
  function cardView(c, note) {
    var m = META_BY_ID[c.id] || { no: "0000", kind: cardKind(c) };
    var artHtml = scopeSvgIds(G.art(c).replace("<img ", '<img draggable="false" '), "cv");
    var owned = copiesOf(c);
    var seq = G.state.albumSeen[c.id] || 0;
    var jpText = c.jp || "";
    var isUR = c.r === 6;
    var noteHtml = note ? '<span class="cv-note">' + String(note) + "</span>" : "";
    var tEp = window.AnTune && owned > 0 ? AnTune.epoch(c.id, G.state) : 0;
    var tStars = tEp > 0 ? '<span class="cv-tune-stars">' + AnTune.starSvg(tEp, 14) + "</span>" : "";
    var head = '<div class="cv-head"><span class="cv-no">No. ' + m.no + "</span>" + tStars + '<span class="cv-tier">' + G.tier[c.r] + "</span></div>";
    var plate = '<div class="cv-plate">' + cvStars(c.r) + '<h3 class="cv-name">' + c.n + '</h3><p class="cv-quote">' + c.q + "</p></div>";
    var extra = "";
    var outerArt = "";
    var innerArt = '<div class="cv-art" aria-hidden="true">' + artHtml + "</div>";

    // A painted card is all painting. A UR stands in front of its empty place and breaks out of the frame.
    if (c.scene && !isUR) innerArt = '<div class="cv-art" aria-hidden="true"><img src="' + G.painting(c, 1) + '" alt="" draggable="false"></div>';
    if (c.r === 1) {
      extra = '<span class="cv-crop" aria-hidden="true"></span>';
    } else if (c.r === 3) {
      extra = '<span class="cv-layer cv-gloss" aria-hidden="true"></span>';
    } else if (c.r === 4) {
      extra = '<span class="cv-layer cv-foil" aria-hidden="true"></span><span class="cv-layer cv-glare" aria-hidden="true"></span>';
    } else if (c.r === 5) {
      extra = '<span class="cv-layer cv-sparks-back" aria-hidden="true"></span><span class="cv-layer cv-foil" aria-hidden="true"></span><span class="cv-layer cv-sparks-front" aria-hidden="true"></span><span class="cv-layer cv-glare" aria-hidden="true"></span><span class="cv-corners" aria-hidden="true"></span>';
    } else if (isUR) {
      extra = '<span class="cv-layer cv-foil" aria-hidden="true"></span><span class="cv-layer cv-sparks-front" aria-hidden="true"></span><span class="cv-layer cv-glare" aria-hidden="true"></span>' + (jpText ? '<span class="cv-jp" lang="ja" aria-hidden="true">' + jpText + "</span>" : "");
      innerArt = c.scene ? '<img class="cv-place" src="' + G.artUrl(c.id, "-back") + '" alt="" draggable="false">' : "";
      outerArt = '<div class="cv-art-break" aria-hidden="true">' + artHtml + "</div>";
    }

    var front =
      '<div class="cv-face cv-front">' +
        '<div class="cv-shell"><span class="cv-layer cv-bg" aria-hidden="true"></span>' + extra + innerArt + plate + "</div>" +
        outerArt + head + noteHtml +
      "</div>";

    var back = "";
    if (isUR) {
      var kindName = KIND_LABEL[m.kind] || "Special";
      var firstLabel = c.key ? "Not in the 1,000" : seq > 0 ? "#" + seq : "Preview";
      var copiesLabel = owned > 0 ? "x" + owned : "Sample";
      back =
        '<div class="cv-face cv-back" aria-hidden="true">' +
          '<div class="cv-shell cv-back-shell">' +
            '<div class="cv-back-top"><span class="cv-back-kicker">ARCHIVE RECORD</span><span class="cv-back-no">No. ' + m.no + (c.key ? "" : " / 1000") + "</span></div>" +
            (jpText ? '<p class="cv-back-jp" lang="ja">' + jpText + "</p>" : '<p class="cv-back-jp">UR</p>') +
            '<h3 class="cv-back-name">' + c.n + "</h3>" +
            '<dl class="cv-stats">' +
              "<div><dt>Copies</dt><dd>" + copiesLabel + "</dd></div>" +
              "<div><dt>Archive entry</dt><dd>" + firstLabel + "</dd></div>" +
              "<div><dt>Drop rate</dt><dd>" + urSingleRate(c) + "</dd></div>" +
              "<div><dt>Category</dt><dd>" + kindName + "</dd></div>" +
              "<div><dt>Tier</dt><dd>UR (6)</dd></div>" +
              "<div><dt>Market value</dt><dd>0.00</dd></div>" +
            "</dl>" +
            '<p class="cv-back-foot">Pretend collectible. Verified by nobody.<br>Tap, click, or press Enter to turn back.</p>' +
          "</div>" +
        "</div>";
    }

    var cls = "cv-root cv-r" + c.r + (c.art ? " cv-has-art" : "") + (c.scene ? " cv-scene" : "");
    var attrs = isUR ? ' role="button" tabindex="0" aria-pressed="false" aria-label="' + c.t.replace(/"/g, "&quot;") + ', UR. Press Enter to flip card."' : ' aria-label="' + c.t.replace(/"/g, "&quot;") + ", " + G.tier[c.r] + '"';
    return '<article class="' + cls + '" data-card="' + c.id + '"' + attrs + '><div class="cv-tilt"><div class="cv-flip">' + front + back + "</div></div></article>";
  }

  /* ---------- card tilt, gyroscope, flip, and album flight ---------- */
  var look = $("look");
  var lookStage = $("lookStage");
  var lookCard = $("lookCard");
  var lookCount = $("lookCount");
  var lookPrev = $("lookPrev");
  var lookNext = $("lookNext");
  var lookClose = $("lookClose");
  var lookFlipBtn = $("lookFlipBtn");
  var lookHint = $("lookHint");

  var ownedList = [];
  var lookPos = 0;
  var tiltRaf = 0;
  var nextTilt = null;
  var gyroActive = false;
  var gyroBase = null;
  var isFlipped = false;
  var isClosingLook = false;
  var swipeStart = null;
  var pointerDownInfo = null;

  function applyTilt(root, px, py) {
    if (!root || G.calm.matches) return;
    var cx = Math.max(-1, Math.min(1, px));
    var cy = Math.max(-1, Math.min(1, py));
    root.style.setProperty("--px", cx.toFixed(3));
    root.style.setProperty("--py", cy.toFixed(3));
    root.style.setProperty("--ry", (cx * 16).toFixed(2) + "deg");
    root.style.setProperty("--rx", (-cy * 13).toFixed(2) + "deg");
  }
  function clearTilt(root) {
    if (!root) return;
    root.classList.remove("is-tilting");
    ["--px", "--py", "--rx", "--ry"].forEach(function (k) { root.style.removeProperty(k); });
  }
  function scheduleTilt(root, px, py) {
    if (G.calm.matches) return;
    nextTilt = { root: root, px: px, py: py };
    if (tiltRaf) return;
    tiltRaf = requestAnimationFrame(function () {
      tiltRaf = 0;
      if (nextTilt) {
        nextTilt.root.classList.add("is-tilting");
        applyTilt(nextTilt.root, nextTilt.px, nextTilt.py);
      }
    });
  }

  // The light on an album slot of SR and above follows the mouse. Only the slot under the pointer is touched.
  var litSlot = null, litRaf = 0, litAt = null;
  function dimSlot() {
    if (litSlot) ["--px", "--py"].forEach(function (k) { litSlot.style.removeProperty(k); });
    litSlot = null;
  }
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || G.calm.matches) return;
    var slot = e.target.closest ? e.target.closest(".alb-slot:not(.is-missing)") : null;
    if (slot && +slot.dataset.r < 4) slot = null;
    if (slot !== litSlot) dimSlot();
    if (!slot) return;
    litSlot = slot;
    litAt = [e.clientX, e.clientY];
    if (litRaf) return;
    litRaf = requestAnimationFrame(function () {
      litRaf = 0;
      if (!litSlot) return;
      var q = litSlot.getBoundingClientRect();
      litSlot.style.setProperty("--px", (((litAt[0] - q.left) / q.width - 0.5) * 2).toFixed(3));
      litSlot.style.setProperty("--py", (((litAt[1] - q.top) / q.height - 0.5) * 2).toFixed(3));
    });
  }, { passive: true });

  function bindCard(host) {
    if (!host || host._cvBound) return;
    host._cvBound = true;
    host.addEventListener("pointermove", function (e) {
      var root = host.querySelector(".cv-root");
      if (!root || G.calm.matches) return;
      var rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var px = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      var py = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      scheduleTilt(root, px, py);
    }, { passive: true });
    host.addEventListener("pointerleave", function () {
      clearTilt(host.querySelector(".cv-root"));
    }, { passive: true });
  }

  function onDeviceTilt(e) {
    if (!look.open || G.calm.matches || e.beta === null || e.gamma === null) return;
    if (!gyroBase) gyroBase = { b: e.beta, g: e.gamma };
    var root = lookCard.querySelector(".cv-root");
    if (!root) return;
    var px = (e.gamma - gyroBase.g) / 24;
    var py = (e.beta - gyroBase.b) / 24;
    scheduleTilt(root, px, py);
  }
  function startGyro() {
    if (gyroActive || G.calm.matches) return;
    if (typeof DeviceOrientationEvent === "undefined" || typeof DeviceOrientationEvent.requestPermission === "function") return;
    gyroBase = null;
    gyroActive = true;
    window.addEventListener("deviceorientation", onDeviceTilt, { passive: true });
  }
  function stopGyro() {
    if (!gyroActive) return;
    gyroActive = false;
    gyroBase = null;
    window.removeEventListener("deviceorientation", onDeviceTilt);
  }

  function setFlip(val) {
    var root = lookCard.querySelector(".cv-root.cv-r6");
    if (!root) return;
    isFlipped = !!val;
    root.classList.toggle("is-flipped", isFlipped);
    root.setAttribute("aria-pressed", isFlipped ? "true" : "false");
    var front = root.querySelector(".cv-front");
    var back = root.querySelector(".cv-back");
    if (front) front.setAttribute("aria-hidden", isFlipped ? "true" : "false");
    if (back) back.setAttribute("aria-hidden", isFlipped ? "false" : "true");
    lookFlipBtn.textContent = isFlipped ? "Show front" : "Flip card";
    lookHint.textContent = isFlipped ? "Tap the card or press Enter to see the front." : "Tap the card or press Enter for copy stats.";
    G.play("turn", 0.55);
  }

  function renderLookCard(dir) {
    var m = ownedList[lookPos];
    if (!m) return;
    var c = m.c;
    var cnt = copiesOf(c);
    isFlipped = false;
    lookCard.innerHTML = cardView(c, cnt > 1 ? "x" + cnt : "");
    lookCount.textContent = (lookPos + 1) + " / " + ownedList.length;
    $("lookTip").innerHTML = "<b>Wisdom from the Deep</b>";
    $("lookTip").append(G.tip(c));
    lookPrev.disabled = lookPos <= 0;
    lookNext.disabled = lookPos >= ownedList.length - 1;
    var isUR = c.r === 6;
    $("lookRing").innerHTML = isUR ? AnRings.svg(c) : "";
    $("lookPower").hidden = !isUR && !c.key; $("lookPower").textContent = c.key ? "Worth nothing. Stands in for one copy of " + (c.r < 6 ? "an SSR or an SR character" : c.thing ? "a UR fish or object" : "a UR character") + " in the Lab." : isUR ? AnPowers.line(c.id, G.state) : "";
    var lookTune = $("lookTune");
    if (lookTune && window.AnTune) {
      var ep = AnTune.epoch(c.id, G.state), tMode = AnTune.mode(c);
      if (c.key) {
        lookTune.innerHTML = '<button type="button" class="look-tune-btn" id="lookTuneAuto">Open the Lab</button>';
        lookTune.hidden = false;
      } else if (tMode === "hand") {
        var np = AnTune.nextPrice(c, G.state);
        lookTune.innerHTML = '<button type="button" class="look-tune-btn" id="lookTuneOpen">' + (np ? "Fine-tune: " + G.num(np.diamonds) + (np.copies ? " + 1 copy" : "") : "Epoch 5 | " + AnTune.choiceName(AnTune.choice(c.id, G.state))) + "</button>";
        lookTune.hidden = false;
      } else {
        lookTune.innerHTML = '<p class="look-tune-note">' + (ep ? AnTune.starSvg(ep, 13) + " " : "") + "Epoch " + ep + ' / 3. <button type="button" id="lookTuneAuto">Auto-tune settings</button></p>';
        lookTune.hidden = false;
      }
      var bOpen = lookTune.querySelector("#lookTuneOpen");
      if (bOpen) bOpen.onclick = function () { AnTune.openCard(c.id); };
      var bAuto = lookTune.querySelector("#lookTuneAuto");
      if (bAuto) bAuto.onclick = function () { AnTune.openLab(!c.key); };
    }
    lookFlipBtn.hidden = !isUR;
    lookFlipBtn.textContent = "Flip card";
    if (isUR) {
      lookHint.textContent = "Tap the card or press Enter for copy stats.";
    } else if (ownedList.length > 1) {
      lookHint.textContent = "Swipe or use arrow keys to browse owned cards.";
    } else {
      lookHint.textContent = "Move your pointer or tilt the card to inspect the finish.";
    }
    if (dir && !G.calm.matches && lookCard.animate) {
      lookCard.animate([
        { opacity: 0.4, transform: "translate3d(" + (dir * 42) + "px, 0, 0) scale(0.96)" },
        { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" }
      ], { duration: 220, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" });
    }
  }

  function stepLook(dir) {
    var next = lookPos + dir;
    if (next < 0 || next >= ownedList.length) return;
    lookPos = next;
    renderLookCard(dir);
    G.play("turn", 0.5);
  }

  function flipTransformBetween(fromRect, toRect) {
    var dx = (fromRect.left + fromRect.width / 2) - (toRect.left + toRect.width / 2);
    var dy = (fromRect.top + fromRect.height / 2) - (toRect.top + toRect.height / 2);
    var sx = Math.max(0.2, fromRect.width / Math.max(1, toRect.width));
    var sy = Math.max(0.2, fromRect.height / Math.max(1, toRect.height));
    var s = Math.min(sx, sy);
    return "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) scale(" + s.toFixed(3) + ")";
  }

  function openLookFromSlot(slot) {
    var id = slot.dataset.id;
    ownedList = [];
    for (var i = 0; i < filtered.length; i++) {
      if (copiesOf(filtered[i].c) > 0) ownedList.push(filtered[i]);
    }
    lookPos = ownedList.findIndex(function (m) { return m.c.id === id; });
    if (lookPos < 0) return;

    var fromRect = slot.getBoundingClientRect();
    isClosingLook = false;
    look.classList.remove("is-closing");
    renderLookCard(0);
    if (!look.open) { G.play("turn", 0.55); look.showModal(); }
    startGyro();
    if (!G.calm.matches && lookCard.animate && fromRect.width > 0) {
      var toRect = lookCard.getBoundingClientRect();
      lookCard.animate([
        { transform: flipTransformBetween(fromRect, toRect), opacity: 0.72 },
        { transform: "translate3d(0,0,0) scale(1.03)", opacity: 1, offset: 0.78 },
        { transform: "translate3d(0,0,0) scale(1)", opacity: 1 }
      ], { duration: 360, easing: "cubic-bezier(0.2, 1.08, 0.3, 1)" });
    }
    var cardEl = lookCard.querySelector(".cv-root.cv-r6");
    if (cardEl) cardEl.focus({ preventScroll: true });
    else lookClose.focus({ preventScroll: true });
  }

  function findSlotForCurrent() {
    var m = ownedList[lookPos];
    if (!m) return null;
    var fIdx = filtered.indexOf(m);
    if (fIdx < 0) return null;
    var row = Math.floor(fIdx / layout.cols);
    var yTop = layout.stageTop + row * layout.strideY;
    var yBot = yTop + layout.cellH;
    if (yTop < albScroll.scrollTop) albScroll.scrollTop = Math.max(0, yTop - 16);
    else if (yBot > albScroll.scrollTop + layout.viewH) albScroll.scrollTop = yBot - layout.viewH + 16;
    renderWindow(false);
    return activeSlots.get(fIdx) || null;
  }

  function closeLook() {
    if (!look.open || isClosingLook) return;
    G.play("close", 0.5);
    isClosingLook = true;
    stopGyro();
    clearTilt(lookCard.querySelector(".cv-root"));
    var destSlot = alb.open ? findSlotForCurrent() : null;
    var done = false;
    var safety = 0;
    var finish = function () {
      if (done) return;
      done = true;
      if (safety) clearTimeout(safety);
      isClosingLook = false;
      look.classList.remove("is-closing");
      if (look.open) look.close();
      if (destSlot && !destSlot.disabled) {
        activeSlots.forEach(function (s) { s.tabIndex = -1; });
        focusedSlotIdx = +destSlot.dataset.idx;
        destSlot.tabIndex = 0;
        destSlot.focus({ preventScroll: true });
      }
    };
    if (G.calm.matches || !lookCard.animate) {
      finish();
      return;
    }
    look.classList.add("is-closing");
    if (destSlot) {
      var fromRect = lookCard.getBoundingClientRect();
      var toRect = destSlot.getBoundingClientRect();
      var anim = lookCard.animate([
        { transform: "translate3d(0,0,0) scale(1)", opacity: 1 },
        { transform: flipTransformBetween(toRect, fromRect), opacity: 0.3 }
      ], { duration: 240, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" });
      anim.onfinish = function () { anim.cancel(); finish(); };
      safety = setTimeout(function () { anim.cancel(); finish(); }, 340);
    } else {
      var fade = lookCard.animate([
        { transform: "scale(1)", opacity: 1 },
        { transform: "scale(0.9)", opacity: 0 }
      ], { duration: 180, easing: "ease-in", fill: "forwards" });
      fade.onfinish = function () { fade.cancel(); finish(); };
      safety = setTimeout(function () { fade.cancel(); finish(); }, 280);
    }
  }

  bindCard(lookCard);
  lookClose.addEventListener("click", closeLook);
  $("lookSave").addEventListener("click", function () {
    var m = ownedList[lookPos];
    if (m && window.AnShare) AnShare.open({ mode: "card", card: m.c, copies: copiesOf(m.c) });
  });
  lookPrev.addEventListener("click", function () { stepLook(-1); });
  lookNext.addEventListener("click", function () { stepLook(1); });
  lookFlipBtn.addEventListener("click", function () { setFlip(!isFlipped); });
  look.addEventListener("click", function (e) {
    if (e.target === look || e.target === lookStage || e.target.classList.contains("look-shell")) closeLook();
  });
  look.addEventListener("cancel", function (e) {
    e.preventDefault();
    closeLook();
  });
  look.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") { e.preventDefault(); stepLook(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); stepLook(1); }
    else if ((e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest(".cv-root.cv-r6")) {
      e.preventDefault();
      setFlip(!isFlipped);
    }
  });
  lookCard.addEventListener("pointerdown", function (e) {
    pointerDownInfo = { x: e.clientX, y: e.clientY, t: performance.now() };
  }, { passive: true });
  lookCard.addEventListener("pointerup", function (e) {
    if (!pointerDownInfo) return;
    var dx = Math.abs(e.clientX - pointerDownInfo.x);
    var dy = Math.abs(e.clientY - pointerDownInfo.y);
    var dt = performance.now() - pointerDownInfo.t;
    pointerDownInfo = null;
    if (dx < 14 && dy < 14 && dt < 450 && lookCard.querySelector(".cv-root.cv-r6")) {
      setFlip(!isFlipped);
    }
  }, { passive: true });
  lookStage.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) return;
    swipeStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  lookStage.addEventListener("touchend", function (e) {
    if (!swipeStart || !e.changedTouches.length) return;
    var dx = e.changedTouches[0].clientX - swipeStart.x;
    var dy = e.changedTouches[0].clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      stepLook(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  /* ---------- full art ---------- */
  // Shows the whole picture of a card without its frame. A painting has a wide and an upright version.
  var full = document.createElement("dialog");
  full.className = "full";
  full.innerHTML = '<div class="full-stage"><div class="full-in"></div></div><div class="full-bar"><p class="full-name"></p><div class="full-keys"><div class="full-shape" role="group" aria-label="Version of the painting"><button type="button" data-tall="0">Wide</button><button type="button" data-tall="1">Upright</button></div><button type="button" class="full-close">Back</button></div></div><p class="full-hint"></p>';
  document.body.append(full);
  var fullStage = full.querySelector(".full-stage"), fullIn = full.querySelector(".full-in"), fullHint = full.querySelector(".full-hint");
  var fullCard = null, zoom = 1, panX = 0, panY = 0, touches = new Map(), pinch = 0, travelled = 0;
  function placeFull(smooth) {
    var w = fullStage.clientWidth, h = fullStage.clientHeight, lx = w * (zoom - 1) / 2, ly = h * (zoom - 1) / 2;
    panX = Math.max(-lx, Math.min(lx, panX)); panY = Math.max(-ly, Math.min(ly, panY));
    fullIn.style.transition = smooth && !G.calm.matches ? "transform .32s cubic-bezier(.2, .8, .2, 1)" : "none";
    fullIn.style.transform = "translate3d(" + panX.toFixed(1) + "px," + panY.toFixed(1) + "px,0) scale(" + zoom.toFixed(3) + ")";
    full.classList.toggle("is-zoomed", zoom > 1.02);
  }
  // Zooms while the point under the pointer stays where it is.
  function zoomAt(to, x, y, smooth) {
    var b = fullStage.getBoundingClientRect(), cx = x - b.left - b.width / 2, cy = y - b.top - b.height / 2, next = Math.max(1, Math.min(4, to)), k = next / zoom;
    panX = cx - (cx - panX) * k; panY = cy - (cy - panY) * k; zoom = next;
    placeFull(smooth);
  }
  function drawFull(tall) {
    var c = fullCard;
    zoom = 1; panX = panY = 0; placeFull(false);
    fullIn.innerHTML = c.scene ? '<img src="' + G.painting(c, tall) + '" alt="" draggable="false">' : scopeSvgIds(G.art(c), "full");
    fullIn.firstElementChild.setAttribute("role", "img");
    fullIn.firstElementChild.setAttribute("aria-label", c.t);
    full.querySelectorAll("[data-tall]").forEach(function (b) { b.setAttribute("aria-pressed", String((b.dataset.tall === "1") === !!tall)); });
  }
  function openFull(c) {
    fullCard = c;
    full.className = "full full-r" + c.r + (c.scene ? " is-painting" : "");
    full.dataset.card = c.id;
    full.setAttribute("aria-label", c.t + ", full art");
    full.querySelector(".full-name").textContent = c.t;
    fullHint.textContent = matchMedia("(hover: hover)").matches ? "Click to zoom. Drag to look around." : "Tap or pinch to zoom. Drag to look around.";
    if (!full.open) { G.play("open", 0.5); full.showModal(); }
    touches.clear(); drawFull(innerHeight > innerWidth ? 1 : 0);
    full.querySelector(".full-close").focus({ preventScroll: true });
  }
  full.querySelector(".full-close").addEventListener("click", function () { full.close(); });
  full.querySelectorAll("[data-tall]").forEach(function (b) { b.addEventListener("click", function () { G.play("filter", 0.5); drawFull(+b.dataset.tall); }); });
  full.addEventListener("close", function () { G.play("close", 0.45); fullIn.innerHTML = ""; fullCard = null; });
  addEventListener("resize", function () { if (full.open) placeFull(false); });
  fullStage.addEventListener("wheel", function (e) { e.preventDefault(); zoomAt(zoom * Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY, false); }, { passive: false });
  fullStage.addEventListener("pointerdown", function (e) {
    if (!touches.size) travelled = 0;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); pinch = 0;
    try { fullStage.setPointerCapture(e.pointerId); } catch (err) { /* the pointer has already left */ }
  });
  fullStage.addEventListener("pointermove", function (e) {
    var p = touches.get(e.pointerId); if (!p) return;
    var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; travelled += Math.abs(dx) + Math.abs(dy);
    if (touches.size > 1) {
      var a = Array.from(touches.values()), d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); travelled = 99;
      panX += dx / 2; panY += dy / 2;
      if (pinch) zoomAt(zoom * d / pinch, (a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2, false);
      pinch = d;
    } else if (zoom > 1) { panX += dx; panY += dy; placeFull(false); }
  });
  ["pointerup", "pointercancel"].forEach(function (t) { fullStage.addEventListener(t, function (e) { touches.delete(e.pointerId); pinch = 0; }); });
  fullStage.addEventListener("click", function (e) { if (travelled < 10) zoomAt(zoom > 1.02 ? 1 : 2.2, e.clientX, e.clientY, true); });
  full.addEventListener("keydown", function (e) {
    var step = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] }[e.key];
    if (e.key === "+" || e.key === "=" || e.key === "-") { e.preventDefault(); zoomAt(zoom * (e.key === "-" ? 0.7 : 1.4), innerWidth / 2, innerHeight / 2, true); }
    else if (step) { e.preventDefault(); panX += step[0]; panY += step[1]; placeFull(true); }
  });
  var fullBtn = document.createElement("button"), lookKeys = document.createElement("div");
  fullBtn.type = "button"; fullBtn.id = "lookFull"; fullBtn.className = "look-full"; fullBtn.textContent = "Full art";
  lookKeys.className = "look-keys"; lookFlipBtn.before(lookKeys); lookKeys.append(fullBtn, lookFlipBtn);
  fullBtn.addEventListener("click", function () { var m = ownedList[lookPos]; if (m) openFull(m.c); });

  albStage.addEventListener("click", function (e) {
    var b = e.target.closest(".alb-slot");
    if (!b || b.disabled) return;
    openLookFromSlot(b);
  });

  G.cardView = cardView;
  G.bindCard = bindCard;
})();
