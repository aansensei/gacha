// Fine-tuning: auto-tune for small cards, manual epoch training for characters, SSR and UR,
// the Lab dialog, and the live loss-curve tuning ceremony.
(function () {
  "use strict";

  var AUTO_SPARES = [1, 1, 2];
  var AUTO_COST = {
    1: [10, 20, 40],
    2: [20, 40, 80],
    3: [40, 80, 160],
    4: [100, 200, 400]
  };
  var HAND_COST = {
    4: { d: [100, 200, 400, 800, 1600], data: [10, 20, 40, 80, 160] },
    5: { d: [500, 1000, 2000, 4000, 8000], data: [20, 40, 80, 160, 320] },
    6: { d: [1000, 2000, 4000, 8000, 16000], data: [40, 80, 160, 320, 640] }
  };
  var DATA_VAL = { 1: 1, 2: 2, 3: 4, 4: 12, 5: 60, 6: 250 };
  var SALARY = { 4: 10, 5: 30, 6: 80 };
  var RESPEC_COST = 2000;
  var BASE_MILESTONES = [50, 250, 500, 1000];
  var CHOICE_NONE = 0, CHOICE_OVERFIT = 1, CHOICE_GENERALISE = 2;
  var DEFAULT_AUTO = { on: false, top: 3, leave: 2, keep: 1600 };

  var LEARNING_RATES = [
    { key: "small", label: "Small", price: 1, chance: 1, avg: "100%" },
    { key: "medium", label: "Medium", price: 0.6, chance: 0.7, avg: "86%" },
    { key: "large", label: "Large", price: 0.3, chance: 0.3, avg: "100%, with nerves" }
  ];

  var SUCCESS_LINES = [
    "Loss went down. So did your balance.",
    "Converged before anyone asked for a second opinion.",
    "Epoch complete. The chart looks briefly proud of you.",
    "Smooth enough to put on a slide deck and never explain.",
    "Trained, stamped, and slightly better at staying awake.",
    "Weights updated. Nobody hurt except your savings.",
    "Validation nodded once and went back to reading.",
    "A tidy descent. Please do not frame the residuals.",
    "It worked on the first curve, which should make you suspicious.",
    "Enamel pressed. HR has accepted the new paperwork."
  ];

  var FAIL_LINES = [
    "Diverged. The fish is fine. The money is not.",
    "Exploded cleanly off the top of the chart.",
    "Learning rate exceeded common sense by a wide margin.",
    "Overshot the valley and kept walking into the fog.",
    "The diamonds left first. The curve followed.",
    "Loss went to infinity. Your spares wisely stayed home.",
    "Not a convergence. A scenic detour above the ceiling.",
    "Good news: no cards lost. Bad news: everything else.",
    "Skipped the minimum entirely. Very confident about it.",
    "The gradient pointed down and you jumped sideways."
  ];

  var EPOCH5_LINE = "Epoch 5. She now recognises only you.";

  var AUTO_DENTAL_LINES = [
    "Your sardine has a dental plan. You do not.",
    "Covered for two cleanings a year and zero apologies.",
    "Flosses with fishing line. Still unimpressed.",
    "The dentist confirmed it is technically a fish.",
    "Benefits started Monday. Productivity remains theoretical.",
    "Enamel approved. Do not ask about vision.",
    "A small card with a surprisingly thorough benefits packet.",
    "Freshly polished scales and full preventive coverage."
  ];

  var CHAR_LINES = {
    "fish-ascended": "The dental plan covers gills. I checked twice before leaving the water.",
    "ground-truth": "Three dentists inspected me and agreed on the same molar. That is rare.",
    "cold-start": "First appointment of my life. Please wait while my smile warms up.",
    "gradient-descent": "Downward brush strokes only. We do not discuss the upper jaw.",
    "hallucination": "Yes, I have forty-two pearls for teeth. No, you may not count them.",
    "early-stopping": "I left the waiting room at eleven fifty nine, right before the drill.",
    "job-application": "Dental coverage begins after a three-stage interview with another fish.",
    "sea-monster": "Four hundred seventy three millilitres of caffeine voided the enamel warranty.",
    "black-box": "Zero cavities. I will not be disclosing which toothbrush I used.",
    "overfit": "I only know how to chew the exact snack from the training set.",
    "monte-carlo": "Flossed ten thousand times to avoid booking one checkup.",
    "attention": "Please look straight at the front tooth. Nothing else in the room matters.",
    "recursion": "To claim the dental plan, first claim the dental plan.",
    "p-value": "Ninety five percent clean, provided you ignore the first four rinses.",
    "null-knight": "The dentist failed to reject the presence of a cavity. I am safe for now.",
    "random-forest": "Five hundred bristles, and they still disagree on which side is left.",
    "confounder": "It was the midnight tea the whole time, not the sugar.",
    "rubber-duck": "Opened my mouth, said nothing, and somehow solved the root canal.",
    "local-minimum": "This chair reclines nicely. I am never standing up again.",
    "outlier": "Three sigmas away from the rest of the waiting room. Great magazines here.",
    "data-leakage": "I already read the dentist's notes before the mirror came out.",
    "dropout": "I skip half of every brushing and the gums somehow improved.",
    "legacy-code": "Nobody dares touch the back molar. The whole jaw depends on it."
  };

  function G() { return window.AnGacha; }
  function P() { return window.AnPowers; }
  function localDay() {
    var d = new Date();
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }
  function cardOf(idOrCard) {
    if (!idOrCard) return null;
    if (typeof idOrCard === "object") return idOrCard;
    return G() && G().by ? G().by[idOrCard] : null;
  }

  function mode(card) {
    var c = cardOf(card);
    if (!c) return null;
    return (c.r >= 5 || !c.k) ? "hand" : "auto";
  }

  function maxEpoch(card) {
    var m = mode(card);
    return m === "hand" ? 5 : m === "auto" ? 3 : 0;
  }

  function cleanAuto(raw) {
    raw = raw && typeof raw === "object" ? raw : {};
    var top = Number.isInteger(raw.top) && raw.top >= 1 && raw.top <= 4 ? raw.top : DEFAULT_AUTO.top;
    var leave = Number.isInteger(raw.leave) && raw.leave >= 0 ? Math.min(999, raw.leave) : DEFAULT_AUTO.leave;
    var keep = Number.isInteger(raw.keep) && raw.keep >= 0 ? Math.min(Number.MAX_SAFE_INTEGER, raw.keep) : DEFAULT_AUTO.keep;
    return { on: raw.on === true, top: top, leave: leave, keep: keep };
  }

  function clean(raw, own, by) {
    raw = raw && typeof raw === "object" ? raw : {};
    own = own || {};
    by = by || (G() && G().by) || {};
    var tune = {};
    var src = raw.tune && typeof raw.tune === "object" && !Array.isArray(raw.tune) ? raw.tune : {};
    Object.keys(src).forEach(function (id) {
      if (!Object.prototype.hasOwnProperty.call(by, id)) return;
      if (!((own[id] || 0) > 0)) return;
      var entry = src[id];
      if (!Array.isArray(entry) || !entry.length) return;
      var epRaw = entry[0];
      if (!Number.isInteger(epRaw) || epRaw < 1) return;
      var c = by[id];
      var ep = Math.min(maxEpoch(c), epRaw);
      if (ep < 1) return;
      var ch = 0;
      if (mode(c) === "hand" && ep === 5 && (entry[1] === CHOICE_OVERFIT || entry[1] === CHOICE_GENERALISE)) {
        ch = entry[1];
      }
      tune[id] = [ep, ch];
    });
    var dNow = localDay();
    var td = raw.tuneDay;
    var tuneDay = Number.isInteger(td) && td >= 0 && td <= dNow + 1 ? Math.min(dNow, td) : 0;
    return { tune: tune, auto: cleanAuto(raw.auto), tuneDay: tuneDay };
  }

  function ensure(s) {
    s = s || G().state;
    if (!s.tune || typeof s.tune !== "object" || Array.isArray(s.tune)) s.tune = {};
    if (!s.auto || typeof s.auto !== "object" || Array.isArray(s.auto)) s.auto = cleanAuto(null);
    if (!Number.isInteger(s.tuneDay) || s.tuneDay < 0) s.tuneDay = 0;
    return s;
  }

  function epoch(id, s) {
    s = s || (G() && G().state);
    var entry = s && s.tune && s.tune[id];
    return Array.isArray(entry) && entry[0] > 0 ? entry[0] : 0;
  }

  function choice(id, s) {
    s = s || (G() && G().state);
    var entry = s && s.tune && s.tune[id];
    return Array.isArray(entry) && entry[0] === 5 && (entry[1] === 1 || entry[1] === 2) ? entry[1] : 0;
  }

  function choiceName(ch) {
    return ch === CHOICE_OVERFIT ? "Overfit" : ch === CHOICE_GENERALISE ? "Generalise" : "Undecided";
  }

  function autoPrice(card, nextEp) {
    var c = cardOf(card);
    if (!c || mode(c) !== "auto" || nextEp < 1 || nextEp > 3) return null;
    return { diamonds: AUTO_COST[c.r][nextEp - 1], spares: AUTO_SPARES[nextEp - 1] };
  }

  function handPrice(card, nextEp) {
    var c = cardOf(card);
    if (!c || mode(c) !== "hand" || nextEp < 1 || nextEp > 5) return null;
    var row = HAND_COST[c.r];
    return { diamonds: row.d[nextEp - 1], data: row.data[nextEp - 1] };
  }

  function nextPrice(card, s) {
    var c = cardOf(card);
    if (!c) return null;
    var ep = epoch(c.id, s);
    var max = maxEpoch(c);
    if (ep >= max) return null;
    return mode(c) === "auto" ? autoPrice(c, ep + 1) : handPrice(c, ep + 1);
  }

  function lrInfo(key) {
    for (var i = 0; i < LEARNING_RATES.length; i++) if (LEARNING_RATES[i].key === key) return LEARNING_RATES[i];
    return LEARNING_RATES[0];
  }

  function lrDiamonds(baseDiamonds, lrKey) {
    var lr = lrInfo(lrKey);
    return Math.round(baseDiamonds * lr.price);
  }

  function dataValue(spareCard, targetId) {
    var c = cardOf(spareCard);
    if (!c) return 0;
    var base = DATA_VAL[c.r] || 0;
    return c.id === targetId ? base * 5 : base;
  }

  function reservedMap(s) {
    var res = {};
    var round = s && s.market && s.market.round;
    if (round && Array.isArray(round.crate)) {
      round.crate.forEach(function (it) {
        if (it && it.id && it.qty > 0) res[it.id] = (res[it.id] || 0) + it.qty;
      });
    }
    return res;
  }

  function availableSpares(id, s) {
    s = s || G().state;
    var res = reservedMap(s);
    return Math.max(0, (s.own && s.own[id] || 0) - 1 - (res[id] || 0));
  }

  function autoAvailableSpares(id, s) {
    s = s || G().state;
    var a = ensure(s).auto;
    return Math.max(0, availableSpares(id, s) - a.leave);
  }

  function autoEpochsTotal(s) {
    s = s || (G() && G().state);
    if (!s || !s.tune || !G()) return 0;
    var total = 0, by = G().by;
    Object.keys(s.tune).forEach(function (id) {
      var c = by[id];
      if (c && mode(c) === "auto" && s.own && s.own[id] > 0) {
        total += Math.min(3, s.tune[id][0] || 0);
      }
    });
    return total;
  }

  // Base model: +1% on every sale per 100 auto-tuned epochs, capped at 10%.
  function baseBonus(s) {
    return Math.min(0.10, Math.floor(autoEpochsTotal(s) / 100) * 0.01);
  }

  // Own desk for SR and SSR hand-tuned cards at epoch 3+: +1% each, capped at 10%.
  function deskBonus(s) {
    s = s || (G() && G().state);
    if (!s || !s.tune || !G()) return 0;
    var count = 0, by = G().by;
    Object.keys(s.tune).forEach(function (id) {
      var c = by[id];
      if (c && mode(c) === "hand" && (c.r === 4 || c.r === 5) && s.own && s.own[id] > 0 && (s.tune[id][0] || 0) >= 3) {
        count++;
      }
    });
    return Math.min(0.10, count * 0.01);
  }

  // Paid leave: +1 hour per hand-tuned card at epoch 2+ currently in the tank, capped at 3 hours.
  function leaveHours(tankIds, s) {
    s = s || (G() && G().state);
    if (!s || !G()) return 0;
    var by = G().by, list = tankIds || (s.earn && s.earn.tank) || [];
    var count = 0;
    for (var i = 0; i < list.length; i++) {
      var c = by[list[i]];
      if (c && mode(c) === "hand" && s.own && s.own[c.id] > 0 && epoch(c.id, s) >= 2) count++;
    }
    return Math.min(3, count);
  }

  function tankCardMult(id, s) {
    var c = cardOf(id);
    if (!c) return 1;
    var ep = epoch(c.id, s);
    var ch = mode(c) === "hand" ? choice(c.id, s) : 0;
    return 1 + ep * 0.1 + (ch === CHOICE_OVERFIT ? 0.3 : 0);
  }

  function tankTeamMult(tankIds, s) {
    s = s || (G() && G().state);
    if (!s || !G()) return 1;
    var by = G().by, list = tankIds || (s.earn && s.earn.tank) || [], count = 0;
    for (var i = 0; i < list.length; i++) {
      var c = by[list[i]];
      if (c && mode(c) === "hand" && s.own && s.own[c.id] > 0 && choice(c.id, s) === CHOICE_GENERALISE) count++;
    }
    return 1 + count * 0.04;
  }

  function dailySalaryTotal(s) {
    s = s || (G() && G().state);
    if (!s || !s.tune || !G()) return 0;
    var sum = 0, by = G().by;
    Object.keys(s.tune).forEach(function (id) {
      var c = by[id];
      if (c && mode(c) === "hand" && s.own && s.own[id] > 0 && (s.tune[id][0] || 0) >= 4) {
        sum += SALARY[c.r] || 0;
      }
    });
    return sum;
  }

  function salaryPending(s, d) {
    s = s || (G() && G().state);
    d = d == null ? localDay() : d;
    if (!s || (s.tuneDay || 0) >= d) return 0;
    return dailySalaryTotal(s);
  }

  function claimSalary(s, d) {
    s = s || G().state;
    d = d == null ? localDay() : d;
    var amt = salaryPending(s, d);
    if (amt > 0) s.tuneDay = d;
    return amt;
  }

  function cardLine(id, s) {
    var c = cardOf(id);
    if (!c) return "";
    if (CHAR_LINES[c.id]) return CHAR_LINES[c.id];
    var h = 0;
    for (var i = 0; i < c.id.length; i++) h = (Math.imul(h, 31) + c.id.charCodeAt(i)) >>> 0;
    return AUTO_DENTAL_LINES[h % AUTO_DENTAL_LINES.length];
  }

  function hasDataToSave(s) {
    if (!s) return false;
    var a = s.auto;
    if (a && (a.on !== DEFAULT_AUTO.on || a.top !== DEFAULT_AUTO.top || a.leave !== DEFAULT_AUTO.leave || a.keep !== DEFAULT_AUTO.keep)) return true;
    if ((s.tuneDay || 0) > 0) return true;
    if (s.tune) {
      var keys = Object.keys(s.tune);
      for (var i = 0; i < keys.length; i++) if (s.tune[keys[i]] && s.tune[keys[i]][0] > 0) return true;
    }
    return false;
  }

  function storageKey() {
    return window.AnStorage ? AnStorage.key : "an_gacha";
  }

  function readPersistedState() {
    try {
      var raw = JSON.parse(localStorage.getItem(storageKey()) || "null");
      if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw;
    } catch (_) {}
    return null;
  }

  function isCardDataChanged(id, live, mem) {
    if (!live) return false;
    var liveEp = (live.tune && Array.isArray(live.tune[id]) ? live.tune[id][0] : 0) || 0;
    var memEp = epoch(id, mem);
    var liveCh = (live.tune && Array.isArray(live.tune[id]) ? live.tune[id][1] : 0) || 0;
    var memCh = choice(id, mem);
    return liveEp !== memEp || liveCh !== memCh;
  }

  function syncFromPersisted(live) {
    if (!live || !G()) return;
    var s = G().state;
    s.g = Number.isInteger(live.g) && live.g >= 0 ? live.g : s.g;
    if (live.own && typeof live.own === "object") s.own = live.own;
    if (live.market && typeof live.market === "object") s.market = live.market;
    var ct = clean({ tune: live.tune, auto: live.auto, tuneDay: live.tuneDay }, s.own, G().by);
    s.tune = ct.tune;
    s.auto = ct.auto;
    s.tuneDay = ct.tuneDay;
  }

  // Hours a card has already worked in the tank are paid at the rate it had, so a new epoch or choice only counts from now on.
  function settleTank(id, s) {
    if (window.AnTank && s.earn && s.earn.tank.indexOf(id) >= 0) AnTank.bank(s, Date.now());
  }

  // Greedy cheapest-first auto-tune plan without mutating state.
  function planAuto(s) {
    s = s || G().state;
    ensure(s);
    var a = s.auto;
    var budget = Math.max(0, (s.g || 0) - a.keep);
    var pool = G().pool;
    var res = reservedMap(s);
    var virtOwn = {};
    var virtEp = {};
    var items = [];
    for (var i = 0; i < pool.length; i++) {
      var c = pool[i];
      if (mode(c) !== "auto" || c.r > a.top) continue;
      var owned = (s.own && s.own[c.id]) || 0;
      if (owned <= 0) continue;
      var ep = epoch(c.id, s);
      if (ep >= 3) continue;
      var usable = Math.max(0, owned - 1 - (res[c.id] || 0) - a.leave);
      if (usable <= 0) continue;
      virtOwn[c.id] = usable;
      virtEp[c.id] = ep;
      items.push(c);
    }
    var steps = [];
    var spent = 0;
    var totalCards = 0;
    while (true) {
      var bestC = null, bestP = null;
      for (var j = 0; j < items.length; j++) {
        var cand = items[j];
        var nextEp = virtEp[cand.id] + 1;
        if (nextEp > 3) continue;
        var p = autoPrice(cand, nextEp);
        if (!p || virtOwn[cand.id] < p.spares || spent + p.diamonds > budget) continue;
        if (!bestP || p.diamonds < bestP.diamonds || (p.diamonds === bestP.diamonds && (cand.r < bestC.r || (cand.r === bestC.r && cand.id < bestC.id)))) {
          bestC = cand;
          bestP = p;
        }
      }
      if (!bestC) break;
      virtOwn[bestC.id] -= bestP.spares;
      virtEp[bestC.id]++;
      spent += bestP.diamonds;
      totalCards += bestP.spares;
      steps.push({ id: bestC.id, name: bestC.t, r: bestC.r, toEp: virtEp[bestC.id], diamonds: bestP.diamonds, spares: bestP.spares });
    }
    return { steps: steps, epochs: steps.length, diamonds: spent, spares: totalCards, keep: a.keep, leftDiamonds: (s.g || 0) - spent };
  }

  function applyAutoPlan(s, plan) {
    s = s || G().state;
    ensure(s);
    if (!plan || !plan.steps.length) return { epochs: 0, diamonds: 0, spares: 0, milestone: 0 };
    var beforeTotal = autoEpochsTotal(s);
    var res = reservedMap(s);
    var a = s.auto;
    var done = 0, spent = 0, cards = 0;
    for (var i = 0; i < plan.steps.length; i++) {
      var st = plan.steps[i];
      var c = G().by[st.id];
      if (!c || mode(c) !== "auto") continue;
      var curEp = epoch(st.id, s);
      if (curEp + 1 !== st.toEp || st.toEp > 3) continue;
      var p = autoPrice(c, st.toEp);
      var usable = Math.max(0, (s.own[st.id] || 0) - 1 - (res[st.id] || 0) - a.leave);
      if (usable < p.spares || s.g - p.diamonds < a.keep) continue;
      s.own[st.id] -= p.spares;
      s.g -= p.diamonds;
      settleTank(st.id, s);
      s.tune[st.id] = [st.toEp, 0];
      done++;
      spent += p.diamonds;
      cards += p.spares;
    }
    var afterTotal = autoEpochsTotal(s);
    var milestone = 0;
    for (var m = 0; m < BASE_MILESTONES.length; m++) {
      if (beforeTotal < BASE_MILESTONES[m] && afterTotal >= BASE_MILESTONES[m]) milestone = BASE_MILESTONES[m];
    }
    return { epochs: done, diamonds: spent, spares: cards, milestone: milestone };
  }

  function runAuto(force) {
    if (tuningLock) return { epochs: 0, diamonds: 0, spares: 0, milestone: 0, blocked: true };
    tuningLock = true;
    try {
      var live = readPersistedState();
      if (live) syncFromPersisted(live);
      var s = ensure(G().state);
      if (!force && !s.auto.on) return { epochs: 0, diamonds: 0, spares: 0, milestone: 0 };
      var plan = planAuto(s);
      if (!plan.steps.length) return { epochs: 0, diamonds: 0, spares: 0, milestone: 0 };
      var out = applyAutoPlan(s, plan);
      if (out.epochs > 0) {
        G().save();
        G().paint();
      }
      return out;
    } finally {
      tuningLock = false;
    }
  }

  // Auto-fill cheapest spares (N -> HN -> R -> SR), never SSR or UR, keeping target self spares after generic same-tier spares.
  function autoFillData(targetId, need, s) {
    s = s || G().state;
    var res = reservedMap(s);
    var cands = [];
    var pool = G().pool;
    for (var i = 0; i < pool.length; i++) {
      var c = pool[i];
      if (c.r > 4) continue;
      var av = Math.max(0, (s.own[c.id] || 0) - 1 - (res[c.id] || 0));
      if (av <= 0) continue;
      cands.push({ c: c, av: av, val: dataValue(c, targetId), isSelf: c.id === targetId ? 1 : 0 });
    }
    cands.sort(function (a, b) {
      return a.c.r - b.c.r || a.isSelf - b.isSelf || a.val - b.val || a.c.id.localeCompare(b.c.id);
    });
    var picked = {};
    var sum = 0;
    for (var j = 0; j < cands.length && sum < need; j++) {
      var it = cands[j];
      var left = need - sum;
      var take = Math.min(it.av, Math.ceil(left / it.val));
      if (take > 0) {
        picked[it.c.id] = take;
        sum += take * it.val;
      }
    }
    return picked;
  }

  function sumData(targetId, picked) {
    var total = 0;
    var by = G().by;
    Object.keys(picked || {}).forEach(function (id) {
      var qty = picked[id] || 0;
      if (qty > 0 && by[id]) total += qty * dataValue(by[id], targetId);
    });
    return total;
  }

  // Decide and persist a single hand-tune epoch BEFORE any animation plays.
  function executeHandTune(targetId, picked, lrKey, rng, s) {
    s = s || G().state;
    ensure(s);
    var c = G().by[targetId];
    if (!c || mode(c) !== "hand" || !(s.own[targetId] > 0)) return { ok: false, reason: "Card unavailable." };
    var ep = epoch(targetId, s);
    if (ep >= 5) return { ok: false, reason: "Already at epoch 5." };
    var price = handPrice(c, ep + 1);
    var lr = lrInfo(lrKey);
    var cost = lrDiamonds(price.diamonds, lr.key);
    if ((s.g || 0) < cost) return { ok: false, reason: "Not enough diamonds." };

    var res = reservedMap(s);
    var cleanPicked = {};
    var totalData = 0;
    var ids = Object.keys(picked || {});
    for (var i = 0; i < ids.length; i++) {
      var sid = ids[i];
      var qty = Math.floor(picked[sid] || 0);
      if (qty <= 0) continue;
      if (!G().by[sid]) return { ok: false, reason: "Unknown spare card." };
      if (G().locked && G().locked(sid)) return { ok: false, reason: "That UR is locked. Unlock it first." };
      var av = Math.max(0, (s.own[sid] || 0) - 1 - (res[sid] || 0));
      if (qty > av) return { ok: false, reason: "A chosen spare is no longer available." };
      cleanPicked[sid] = qty;
      totalData += qty * dataValue(G().by[sid], targetId);
    }
    if (totalData < price.data) return { ok: false, reason: "Not enough training data." };

    var r = typeof rng === "function" ? rng : Math.random;
    var win = lr.chance >= 1 ? true : r() < lr.chance;
    s.g -= cost;
    var newEp = ep;
    if (win) {
      Object.keys(cleanPicked).forEach(function (sid) {
        s.own[sid] -= cleanPicked[sid];
        if (G().open) delete G().open[sid];
      });
      newEp = ep + 1;
      settleTank(targetId, s);
      s.tune[targetId] = [newEp, 0];
    }
    return {
      ok: true,
      win: win,
      id: targetId,
      prevEp: ep,
      newEp: newEp,
      cost: cost,
      lr: lr,
      dataUsed: totalData,
      dataNeed: price.data,
      dataOver: Math.max(0, totalData - price.data),
      picked: cleanPicked
    };
  }

  function setChoice(targetId, nextChoice, s) {
    s = s || G().state;
    ensure(s);
    var c = G().by[targetId];
    if (!c || mode(c) !== "hand" || !(s.own[targetId] > 0)) return { ok: false, reason: "Card unavailable." };
    if (epoch(targetId, s) !== 5) return { ok: false, reason: "Reach epoch 5 first." };
    if (nextChoice !== CHOICE_OVERFIT && nextChoice !== CHOICE_GENERALISE) return { ok: false, reason: "Unknown choice." };
    var cur = choice(targetId, s);
    if (cur === nextChoice) return { ok: true, changed: false, cost: 0 };
    var cost = cur === CHOICE_NONE ? 0 : RESPEC_COST;
    if ((s.g || 0) < cost) return { ok: false, reason: "Need 2,000 diamonds to change." };
    s.g -= cost;
    settleTank(targetId, s);
    s.tune[targetId] = [5, nextChoice];
    return { ok: true, changed: true, cost: cost, choice: nextChoice };
  }

  // Round 5-petal enamel flower pin (never 6-pointed).
  var STAR_PATH = (function () {
    var pts = [];
    for (var i = 0; i < 5; i++) {
      var a = -Math.PI / 2 + i * (Math.PI * 2 / 5);
      pts.push([+(12 + Math.cos(a) * 5.0).toFixed(2), +(12 + Math.sin(a) * 5.0).toFixed(2)]);
    }
    return pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.6"/>'; }).join("");
  })();

  function starSvg(count, size) {
    count = Math.max(0, Math.min(5, count || 0));
    if (!count) return "";
    size = size || 14;
    var out = "";
    for (var i = 0; i < count; i++) {
      var fill = i === 4 ? "#ff6f96" : i >= 2 ? "#ffd83d" : "#59cdff";
      var center = i === 4 ? "#fff6c2" : "#ffffff";
      out += '<svg class="tn-enamel-star" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' +
        '<g fill="' + fill + '" stroke="#16325c" stroke-width="2.4">' + STAR_PATH + '</g>' +
        '<g fill="' + fill + '">' + STAR_PATH + '</g>' +
        '<circle cx="12" cy="12" r="3.4" fill="' + center + '" stroke="#16325c" stroke-width="1.3"/>' +
        '<circle cx="10.2" cy="9.2" r="1.15" fill="#fff" opacity=".82"/>' +
      '</svg>';
    }
    return '<span class="tn-enamel-row" aria-label="Epoch ' + count + '">' + out + '</span>';
  }

  function benefitText(card, ep) {
    var c = cardOf(card);
    if (!c) return { title: "", detail: "" };
    if (mode(c) === "auto") {
      if (ep === 1) return { title: "Dental plan", detail: "+10% in the tank, enamel star, and +1 base model epoch." };
      if (ep === 2) return { title: "Polished scales", detail: "+10% in the tank, enamel star, and +1 base model epoch." };
      return { title: "Senior small fish", detail: "+10% in the tank, enamel star, and +1 base model epoch." };
    }
    if (ep === 1) return { title: "Dental plan", detail: "New voice line, enamel star, and +10% in the tank." };
    if (ep === 2) return { title: "Paid leave", detail: "+1 hour in the tank while seated (cap 3 hours), and +10% in the tank." };
    if (ep === 3) {
      if (c.r === 6) {
        var grows = P() && P().isGrow && P().isGrow(c.id);
        return { title: "Own desk", detail: (grows ? "Power is 25% stronger" : "+2% on every sale") + ", and +10% in the tank." };
      }
      return { title: "Own desk", detail: "+1% on every sale (SR and SSR cap 10%), and +10% in the tank." };
    }
    if (ep === 4) return { title: "Salary", detail: SALARY[c.r] + " Poseidonia daily with the tank, and +10% in the tank." };
    return { title: "Choose her style", detail: "Overfit (+30% self in tank) or Generalise (+4% whole tank)." };
  }

  // ---- Browser UI ----
  var tuningLock = false;
  var labDlg = null, tuneDlg = null, quizBanner = null;
  var labOpener = null, tuneOpener = null;
  var labLimit = 60;
  var autoPreview = null;
  var activeTune = null; // { id, lr, picked, pickerLimit, pickerTier, pickerQuery, showAll }
  var animToken = 0, animRaf = 0, animTimers = [];
  var animState = null; // { result, onSkip }
  var quietToast = null, quietTimer = 0;

  function clearAnimTimers() {
    while (animTimers.length) clearTimeout(animTimers.pop());
    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = 0; }
  }

  function showQuietLine(text) {
    if (!document.body) return;
    if (!quietToast) {
      quietToast = document.createElement("button");
      quietToast.type = "button";
      quietToast.className = "tn-quiet-toast";
      quietToast.setAttribute("role", "status");
      quietToast.setAttribute("aria-live", "polite");
      quietToast.addEventListener("click", function () {
        quietToast.classList.remove("is-on");
        openLab();
      });
      document.body.appendChild(quietToast);
    }
    quietToast.textContent = text;
    quietToast.classList.remove("is-on");
    void quietToast.offsetWidth;
    quietToast.classList.add("is-on");
    clearTimeout(quietTimer);
    quietTimer = setTimeout(function () {
      if (quietToast) quietToast.classList.remove("is-on");
    }, 5200);
  }

  function afterHaul() {
    if (!G() || !G().state) return;
    ensure(G().state);
    if (!G().state.auto.on) return;
    var out = runAuto(false);
    if (out && out.epochs > 0) {
      showQuietLine("Auto-tune: " + out.epochs + " " + (out.epochs === 1 ? "epoch" : "epochs") + ", " + G().num(out.diamonds) + " diamonds");
      if (out.milestone) showMilestone(out.milestone);
    }
  }

  var milestoneDlg = null;
  function showMilestone(mark) {
    if (!document.body) return;
    if (!milestoneDlg) {
      milestoneDlg = document.createElement("dialog");
      milestoneDlg.className = "tn-milestone";
      milestoneDlg.setAttribute("aria-label", "Base model milestone");
      milestoneDlg.innerHTML =
        '<div class="tn-ms-card">' +
          '<div class="tn-ms-badge" id="tnMsBadge"></div>' +
          '<span class="tn-kicker">BASE MODEL</span>' +
          '<h3 id="tnMsTitle"></h3>' +
          '<p id="tnMsText"></p>' +
          '<button type="button" class="tn-btn tn-btn-gold" id="tnMsClose">Collect badge</button>' +
        '</div>';
      document.body.appendChild(milestoneDlg);
      milestoneDlg.querySelector("#tnMsClose").addEventListener("click", function () {
        G().play("close", 0.55);
        milestoneDlg.close();
      });
      milestoneDlg.addEventListener("click", function (e) {
        if (e.target === milestoneDlg) milestoneDlg.close();
      });
    }
    var titles = {
      50: "Warming up the tank",
      250: "Respectable spreadsheet",
      500: "Halfway to nonsense",
      1000: "Certified sea lab"
    };
    milestoneDlg.querySelector("#tnMsBadge").innerHTML = starSvg(mark >= 1000 ? 5 : mark >= 500 ? 4 : mark >= 250 ? 3 : 2, 26);
    milestoneDlg.querySelector("#tnMsTitle").textContent = mark + " auto-tuned epochs";
    milestoneDlg.querySelector("#tnMsText").textContent = (titles[mark] || "Milestone reached") + ". Every 100 epochs adds 1% to sales (up to 10%).";
    G().play("milestone", 0.85);
    if (!milestoneDlg.open) milestoneDlg.showModal();
  }

  function thumbHtml(c) {
    if (c.art) return '<img src="' + G().artUrl(c.id, "-bust") + '" alt="" draggable="false" loading="lazy">';
    return G().art(c).replace(/id="(f[^"]*)"/g, 'id="tn-$1"').replace(/url\(#(f[^)]+)\)/g, 'url(#tn-$1)');
  }

  function refreshOtherViews() {
    if (!G()) return;
    G().paint();
    if (window.AnMarket && AnMarket.updateBadges) AnMarket.updateBadges();
    if (typeof window._tnRefreshAlbum === "function") window._tnRefreshAlbum();
  }

  function ensureDialogs() {
    if (labDlg) return;

    labDlg = document.createElement("dialog");
    labDlg.className = "tn-dialog";
    labDlg.id = "tuneLab";
    labDlg.setAttribute("aria-labelledby", "tnLabTitle");
    labDlg.innerHTML =
      '<header class="tn-head">' +
        '<div class="tn-title-wrap"><span class="tn-kicker">FINE-TUNING</span><h2 id="tnLabTitle">Lab</h2><span class="tn-purse"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#gem"/></svg><b id="tnLabGems">0</b></span></div>' +
        '<button type="button" class="tn-close" id="tnLabClose" aria-label="Close Lab">Close</button>' +
      '</header>' +
      '<div class="tn-scroll" id="tnLabBody"></div>';
    document.body.appendChild(labDlg);

    labDlg.querySelector("#tnLabClose").addEventListener("click", function () { G().play("close", 0.55); labDlg.close(); });
    labDlg.addEventListener("click", function (e) { if (e.target === labDlg) { G().play("close", 0.55); labDlg.close(); } });
    labDlg.addEventListener("cancel", function () { G().play("close", 0.55); });
    labDlg.addEventListener("close", function () {
      autoPreview = null;
      if (labOpener && labOpener.focus) try { labOpener.focus({ preventScroll: true }); } catch (_) {}
      refreshOtherViews();
    });

    tuneDlg = document.createElement("dialog");
    tuneDlg.className = "tn-dialog tn-tune-dlg";
    tuneDlg.id = "tuneView";
    tuneDlg.setAttribute("aria-labelledby", "tnCardTitle");
    tuneDlg.innerHTML =
      '<header class="tn-head">' +
        '<div class="tn-title-wrap"><span class="tn-kicker" id="tnCardKicker">TRAIN</span><h2 id="tnCardTitle">Fine-tune</h2><span class="tn-purse"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#gem"/></svg><b id="tnTuneGems">0</b></span></div>' +
        '<button type="button" class="tn-close" id="tnTuneClose" aria-label="Close Fine-tune">Back</button>' +
      '</header>' +
      '<div class="tn-stage-wrap">' +
        '<div class="tn-scroll" id="tnTuneBody"></div>' +
        '<div class="tn-scene" id="tnScene" hidden role="region" aria-label="Training run"></div>' +
      '</div>' +
      '<footer class="tn-dock" id="tnDock" hidden></footer>' +
      '<div class="tn-paint-splash" id="tnPaintSplash" hidden aria-hidden="true"></div>';
    document.body.appendChild(tuneDlg);

    tuneDlg.querySelector("#tnTuneClose").addEventListener("click", function () {
      if (animState && !animState.done) { animState.skip(); return; }
      G().play("close", 0.55);
      tuneDlg.close();
    });
    tuneDlg.addEventListener("click", function (e) {
      if (e.target === tuneDlg && !(animState && !animState.done)) { G().play("close", 0.55); tuneDlg.close(); }
    });
    tuneDlg.addEventListener("cancel", function (e) {
      if (animState && !animState.done) { e.preventDefault(); animState.skip(); return; }
      G().play("close", 0.55);
    });
    tuneDlg.addEventListener("close", function () {
      clearAnimTimers();
      animState = null;
      animToken++;
      var sc = tuneDlg.querySelector("#tnScene");
      sc.hidden = true;
      sc.innerHTML = "";
      var ps = tuneDlg.querySelector("#tnPaintSplash");
      ps.hidden = true;
      ps.innerHTML = "";
      var dk = tuneDlg.querySelector("#tnDock");
      dk.hidden = true;
      dk.innerHTML = "";
      if (labDlg && labDlg.open) renderLab();
      if (tuneOpener && tuneOpener.focus) try { tuneOpener.focus({ preventScroll: true }); } catch (_) {}
      refreshOtherViews();
    });
  }

  function labCandidates(s) {
    var pool = G().pool, out = [];
    for (var i = 0; i < pool.length; i++) {
      var c = pool[i];
      if (mode(c) !== "hand" || !(s.own[c.id] > 0)) continue;
      var ep = epoch(c.id, s);
      var np = nextPrice(c, s);
      var canNow = false;
      if (np) {
        var fill = autoFillData(c.id, np.data, s);
        var minCost = lrDiamonds(np.diamonds, "large");
        canNow = sumData(c.id, fill) >= np.data && s.g >= minCost;
      }
      out.push({ c: c, ep: ep, np: np, canNow: canNow, ch: choice(c.id, s) });
    }
    out.sort(function (a, b) {
      if (a.canNow !== b.canNow) return a.canNow ? -1 : 1;
      if ((a.ep === 5 && a.ch === 0) !== (b.ep === 5 && b.ch === 0)) return a.ep === 5 && a.ch === 0 ? -1 : 1;
      if (a.ep !== b.ep) return b.ep - a.ep;
      if (a.c.r !== b.c.r) return b.c.r - a.c.r;
      return a.c.t.localeCompare(b.c.t);
    });
    return out;
  }

  function renderLab() {
    ensureDialogs();
    var s = ensure(G().state), a = s.auto;
    labDlg.querySelector("#tnLabGems").textContent = G().num(s.g);
    var totalAuto = autoEpochsTotal(s);
    var basePct = Math.round(baseBonus(s) * 100);
    var nextMark = BASE_MILESTONES.find(function (m) { return totalAuto < m; }) || 1000;
    var pct = Math.min(100, (totalAuto % 100));
    var deskPct = Math.round(deskBonus(s) * 100);
    var salDay = dailySalaryTotal(s);
    var leaveH = leaveHours((s.earn && s.earn.tank) || [], s);
    var tierNames = { 1: "N", 2: "HN", 3: "R", 4: "SR" };
    var previewHtml = "";
    if (autoPreview) {
      previewHtml = autoPreview.epochs
        ? '<div class="tn-preview"><strong>Preview: ' + autoPreview.epochs + " " + (autoPreview.epochs === 1 ? "epoch" : "epochs") + ", " + G().num(autoPreview.diamonds) + " diamonds, " + G().num(autoPreview.spares) + ' spares</strong>' +
          '<p>Leaves ' + G().num(autoPreview.leftDiamonds) + ' diamonds (floor ' + G().num(autoPreview.keep) + '). ' +
          autoPreview.steps.slice(0, 6).map(function (st) { return st.name + " E" + st.toEp + " (" + st.diamonds + ")"; }).join(", ") +
          (autoPreview.steps.length > 6 ? " and " + (autoPreview.steps.length - 6) + " more." : ".") + '</p>' +
          '<div class="tn-preview-actions"><button type="button" class="tn-btn tn-btn-gold" data-auto="confirm">Run ' + autoPreview.epochs + ' epochs</button><button type="button" class="tn-btn" data-auto="cancel">Cancel</button></div></div>'
        : '<div class="tn-preview"><strong>Nothing to auto-tune right now.</strong><p>Either you hit your diamond floor, ran short of spare copies, or everything up to ' + tierNames[a.top] + ' is at epoch 3.</p><div class="tn-preview-actions"><button type="button" class="tn-btn" data-auto="cancel">OK</button></div></div>';
    }

    var cards = labCandidates(s);
    var shown = cards.slice(0, labLimit);
    var gridHtml = cards.length === 0
      ? '<div class="tn-empty"><h4>No characters, SSR or UR yet</h4><p>Pull an SR character, SSR or UR to train by hand. Small fish are handled above.</p></div>'
      : '<div class="tn-card-grid">' + shown.map(function (it) {
          var badge = it.np ? (G().num(it.np.diamonds) + " + " + it.np.data + " data") : (it.ch ? choiceName(it.ch) : "Choose style");
          var stateCls = it.canNow ? " is-ready" : (it.ep === 5 && !it.ch) ? " is-choose" : "";
          return '<button type="button" class="tn-card-row' + stateCls + '" data-tune-id="' + it.c.id + '" data-r="' + it.c.r + '">' +
            '<span class="tn-thumb">' + thumbHtml(it.c) + '</span>' +
            '<span class="tn-card-meta">' +
              '<span class="tn-card-top"><span class="tn-tier-pill" data-r="' + it.c.r + '">' + G().tier[it.c.r] + '</span><strong>' + it.c.n + '</strong></span>' +
              '<span class="tn-card-sub">' + (it.ep ? starSvg(it.ep, 13) : '<small>Epoch 0</small>') + '<span class="tn-card-ep">' + it.ep + ' / 5</span></span>' +
              '<span class="tn-card-price">' + (it.canNow ? '<b>Can tune now</b> ' : '') + badge + '</span>' +
            '</span>' +
          '</button>';
        }).join("") + '</div>' +
        (cards.length > labLimit ? '<button type="button" class="tn-more" data-lab-more>Show more (' + (cards.length - labLimit) + ' remaining)</button>' : "");

    var body = labDlg.querySelector("#tnLabBody");
    body.innerHTML =
      '<section class="tn-panel tn-auto-panel" aria-labelledby="tnAutoTitle">' +
        '<div class="tn-panel-head">' +
          '<div><span class="tn-sublabel">817 small cards (N, HN, R, SR fish)</span><h3 id="tnAutoTitle">Auto-tune and base model</h3></div>' +
          '<button type="button" class="tn-switch" role="switch" aria-checked="' + (a.on ? "true" : "false") + '" data-auto="toggle"><span>' + (a.on ? "On" : "Off") + '</span><i></i></button>' +
        '</div>' +
        '<div class="tn-base-bar">' +
          '<div class="tn-base-stats">' +
            '<div><dt>Auto epochs</dt><dd>' + G().num(totalAuto) + '</dd></div>' +
            '<div><dt>Base model sales</dt><dd>+' + basePct + '% <small>/ 10%</small></dd></div>' +
            '<div><dt>SR/SSR own desk</dt><dd>+' + deskPct + '% <small>/ 10%</small></dd></div>' +
            '<div><dt>Paid leave (tank)</dt><dd>+' + leaveH + 'h <small>/ 3h</small></dd></div>' +
            '<div><dt>Daily salary</dt><dd>' + G().num(salDay) + '</dd></div>' +
          '</div>' +
          '<div class="tn-progress-wrap"><div class="tn-progress-track"><i style="transform:scaleX(' + (basePct >= 10 ? 1 : pct / 100).toFixed(3) + ')"></i></div><small>' + (basePct >= 10 ? "Sales bonus capped at +10%." : (100 - (totalAuto % 100)) + " epochs to next +1% sales.") + ' Next badge at ' + nextMark + '.</small></div>' +
        '</div>' +
        '<div class="tn-auto-controls">' +
          '<div class="tn-field"><span>Highest tier</span><div class="tn-tier-seg" role="group" aria-label="Highest tier">' +
            [1, 2, 3, 4].map(function (r) {
              return '<button type="button" class="tn-chip" data-auto-top="' + r + '" aria-pressed="' + (a.top === r ? "true" : "false") + '">' + tierNames[r] + '</button>';
            }).join("") +
          '</div></div>' +
          '<label class="tn-field"><span>Leave spares of each</span><input type="number" class="tn-input" id="tnLeave" min="0" max="999" step="1" value="' + a.leave + '"></label>' +
          '<label class="tn-field"><span>Never go below diamonds</span><input type="number" class="tn-input" id="tnKeep" min="0" max="999999999" step="100" value="' + a.keep + '"></label>' +
          '<button type="button" class="tn-btn tn-btn-aqua" data-auto="preview">Run once</button>' +
        '</div>' +
        '<p class="tn-note">Off by default. Runs quietly after a haul closes, cheapest epochs first. Never blocks a pull.</p>' +
        previewHtml +
      '</section>' +
      '<section class="tn-panel" aria-labelledby="tnHandTitle">' +
        '<div class="tn-panel-head"><div><span class="tn-sublabel">6 SR characters, all SSR, all UR</span><h3 id="tnHandTitle">By hand (' + cards.length + ' owned)</h3></div></div>' +
        gridHtml +
      '</section>';

    body.onclick = function (e) {
      var topBtn = e.target.closest("[data-auto-top]");
      if (topBtn) {
        s.auto.top = +topBtn.dataset.autoTop;
        autoPreview = null;
        G().save();
        G().play("filter", 0.45);
        renderLab();
        return;
      }
      var autoBtn = e.target.closest("[data-auto]");
      if (autoBtn) {
        var act = autoBtn.dataset.auto;
        if (act === "toggle") {
          s.auto.on = !s.auto.on;
          autoPreview = null;
          G().save();
          G().play("press", 0.45);
          renderLab();
        } else if (act === "preview") {
          autoPreview = planAuto(s);
          G().play("open", 0.45);
          renderLab();
        } else if (act === "cancel") {
          autoPreview = null;
          G().play("close", 0.4);
          renderLab();
        } else if (act === "confirm") {
          var out = runAuto(true);
          autoPreview = null;
          if (out.epochs > 0) {
            G().play("upgrade", 0.7);
            showQuietLine("Auto-tune: " + out.epochs + " " + (out.epochs === 1 ? "epoch" : "epochs") + ", " + G().num(out.diamonds) + " diamonds");
            if (out.milestone) showMilestone(out.milestone);
          }
          renderLab();
          refreshOtherViews();
        }
        return;
      }
      if (e.target.closest("[data-lab-more]")) {
        labLimit += 80;
        renderLab();
        return;
      }
      var cardBtn = e.target.closest("[data-tune-id]");
      if (cardBtn) {
        openCard(cardBtn.dataset.tuneId);
      }
    };
    body.onchange = function (e) {
      if (e.target.id === "tnLeave") {
        var v = parseInt(e.target.value, 10);
        s.auto.leave = Number.isInteger(v) && v >= 0 ? Math.min(999, v) : 2;
        autoPreview = null;
        G().save();
        renderLab();
      } else if (e.target.id === "tnKeep") {
        var k = parseInt(e.target.value, 10);
        s.auto.keep = Number.isInteger(k) && k >= 0 ? Math.min(Number.MAX_SAFE_INTEGER, k) : 1600;
        autoPreview = null;
        G().save();
        renderLab();
      }
    };
    ["tnLeave", "tnKeep"].forEach(function (id) {
      var el = body.querySelector("#" + id);
      if (el) el.addEventListener("keydown", function (ev) { ev.stopPropagation(); });
    });
  }

  function openLab(focusAuto) {
    ensureDialogs();
    labOpener = document.activeElement;
    autoPreview = null;
    labLimit = 60;
    renderLab();
    if (!labDlg.open) { G().play("open", 0.65); labDlg.showModal(); }
    if (focusAuto) {
      var sw = labDlg.querySelector('[data-auto="toggle"]');
      if (sw) sw.focus({ preventScroll: true });
    } else {
      labDlg.querySelector("#tnLabClose").focus({ preventScroll: true });
    }
  }

  function openCard(id) {
    ensureDialogs();
    var c = G().by[id];
    if (!c || !(G().state.own[id] > 0)) return;
    if (mode(c) === "auto") {
      openLab(true);
      return;
    }
    tuneOpener = document.activeElement;
    var s = ensure(G().state);
    var np = nextPrice(c, s);
    activeTune = {
      id: id,
      lr: "small",
      picked: np ? autoFillData(id, np.data, s) : {},
      pickerTier: 0,
      pickerLimit: 60,
      pickerQuery: "",
      msg: "",
      lastRes: null
    };
    renderTuneCard();
    if (!tuneDlg.open) { G().play("open", 0.6); tuneDlg.showModal(); }
    tuneDlg.querySelector("#tnTuneClose").focus({ preventScroll: true });
  }

  function prunePicked(t, s) {
    var out = {};
    Object.keys(t.picked || {}).forEach(function (sid) {
      var av = availableSpares(sid, s);
      var q = Math.min(t.picked[sid] || 0, av);
      if (q > 0) out[sid] = q;
    });
    t.picked = out;
  }

  function renderTuneCard() {
    if (!activeTune) return;
    var t = activeTune, s = ensure(G().state), c = G().by[t.id];
    if (!c) return;
    prunePicked(t, s);
    var ep = epoch(c.id, s);
    var ch = choice(c.id, s);
    var np = nextPrice(c, s);
    var lr = lrInfo(t.lr);
    tuneDlg.querySelector("#tnTuneGems").textContent = G().num(s.g);
    tuneDlg.querySelector("#tnCardTitle").textContent = c.t;
    tuneDlg.querySelector("#tnCardKicker").textContent = G().tier[c.r] + " | EPOCH " + ep + " / 5";

    var benefitsList = [1, 2, 3, 4, 5].map(function (bep) {
      var info = benefitText(c, bep);
      var unlocked = ep >= bep;
      return '<li class="tn-ben' + (unlocked ? " is-on" : "") + '"><span class="tn-ben-no">' + bep + '</span><div><strong>' + info.title + '</strong><small>' + info.detail + '</small></div>' + (unlocked ? '<span class="tn-ben-mark">ACTIVE</span>' : '') + '</li>';
    }).join("");

    var body = tuneDlg.querySelector("#tnTuneBody");
    var dock = tuneDlg.querySelector("#tnDock");
    var voiceHtml = ep >= 1 ? '<p class="tn-voice">"' + cardLine(c.id, s) + '"</p>' : "";
    var powerHtml = c.r === 6 && P() ? '<p class="tn-power-line"><b>Power:</b> ' + P().line(c.id, s) + '</p>' : "";
    var msgCls = t.msg && t.msg.indexOf("Style set to") === 0 ? "tn-msg is-ok" : "tn-msg";

    if (!np) {
      dock.hidden = true;
      dock.innerHTML = "";
      var costNote = ch === 0 ? "Free first choice" : "Change style: 2,000 diamonds";
      body.innerHTML =
        '<div class="tn-hero-grid">' +
          '<div class="tn-hero-card">' +
            (c.r === 6 && window.AnRings ? '<div class="tn-ring">' + AnRings.svg(c) + '</div>' : '') +
            '<div class="tn-card-art">' + (c.art ? '<img src="' + G().artUrl(c.id, "") + '" alt="' + c.t.replace(/"/g, "&quot;") + '" draggable="false">' : G().art(c)) + '</div>' +
            '<div class="tn-card-stars-bar">' + starSvg(ep, 22) + '</div>' +
          '</div>' +
          '<div class="tn-right-col">' +
            '<h3>Epoch 5 complete</h3>' + voiceHtml + powerHtml +
            (t.msg ? '<p class="' + msgCls + '">' + t.msg + '</p>' : '') +
            '<section class="tn-choice-box"><h4>Epoch 5 specialization</h4><p>' + costNote + '.</p>' +
              '<div class="tn-choice-grid">' +
                '<button type="button" class="tn-choice-card' + (ch === 1 ? " is-picked" : "") + '" data-choice="1"><strong>Overfit</strong><span>She earns 30% more in the tank. Knows you perfectly and nobody else.</span>' + (ch === 1 ? '<em>Selected</em>' : '') + '</button>' +
                '<button type="button" class="tn-choice-card' + (ch === 2 ? " is-picked" : "") + '" data-choice="2"><strong>Generalise</strong><span>The whole tank earns 4% more while she is in it. Gets along with everybody.</span>' + (ch === 2 ? '<em>Selected</em>' : '') + '</button>' +
              '</div>' +
            '</section>' +
            '<ol class="tn-ben-list">' + benefitsList + '</ol>' +
          '</div>' +
        '</div>';
    } else {
      var dataSum = sumData(c.id, t.picked);
      var dataOver = Math.max(0, dataSum - np.data);
      var cost = lrDiamonds(np.diamonds, lr.key);
      var canGo = s.g >= cost && dataSum >= np.data;
      var nextBen = benefitText(c, ep + 1);

      var spares = [];
      var qLow = t.pickerQuery.trim().toLowerCase();
      var pool = G().pool;
      for (var i = 0; i < pool.length; i++) {
        var sc = pool[i];
        var av = availableSpares(sc.id, s);
        if (av <= 0) continue;
        if (t.pickerTier && sc.r !== t.pickerTier) continue;
        if (qLow && sc.t.toLowerCase().indexOf(qLow) < 0) continue;
        spares.push({ c: sc, av: av, val: dataValue(sc, c.id), qty: t.picked[sc.id] || 0, isSelf: sc.id === c.id });
      }
      spares.sort(function (a, b) {
        if ((a.qty > 0) !== (b.qty > 0)) return a.qty > 0 ? -1 : 1;
        return a.c.r - b.c.r || (b.isSelf ? 1 : 0) - (a.isSelf ? 1 : 0) || a.c.t.localeCompare(b.c.t);
      });
      var shownSpares = spares.slice(0, t.pickerLimit);

      var pickerHtml = spares.length === 0
        ? '<p class="tn-note">No spare cards match. Pull duplicates first (spares inside a running auction crate are locked).</p>'
        : '<div class="tn-spare-list">' + shownSpares.map(function (it) {
            return '<div class="tn-spare-row' + (it.qty > 0 ? " is-picked" : "") + '">' +
              '<span class="tn-spare-pic">' + thumbHtml(it.c) + '</span>' +
              '<div class="tn-spare-info"><strong><i class="tn-tier-pill" data-r="' + it.c.r + '">' + G().tier[it.c.r] + '</i> ' + it.c.n + (it.isSelf ? ' <em class="tn-x5">x5</em>' : '') + '</strong><small>' + G().num(it.val) + ' data each, ' + it.av + ' spare' + (it.av === 1 ? '' : 's') + '</small></div>' +
              '<span class="tn-stepper">' + (it.c.r === 6 ? '<button type="button" class="tn-lock' + (G().locked(it.c.id) ? "" : " is-open") + '" data-sp-lock="' + it.c.id + '" aria-label="' + (G().locked(it.c.id) ? "Unlock " : "Lock ") + it.c.t.replace(/"/g, "&quot;") + '">' + G().padlock(!G().locked(it.c.id)) + (G().locked(it.c.id) ? "<span>Unlock</span>" : "") + '</button>' : "") + (G().locked(it.c.id) ? "" :
                '<button type="button" class="tn-step" data-sp-id="' + it.c.id + '" data-sp-d="-1" aria-label="Remove one ' + it.c.t.replace(/"/g, "&quot;") + '"' + (it.qty <= 0 ? ' disabled' : '') + '>-</button>' +
                '<b>' + it.qty + '</b>' +
                '<button type="button" class="tn-step" data-sp-id="' + it.c.id + '" data-sp-d="1" aria-label="Add one ' + it.c.t.replace(/"/g, "&quot;") + '"' + (it.qty >= it.av ? ' disabled' : '') + '>+</button>') +
              '</span>' +
            '</div>';
          }).join("") + '</div>' +
          (spares.length > t.pickerLimit ? '<button type="button" class="tn-more" data-sp-more>Show more (' + (spares.length - t.pickerLimit) + ' remaining)</button>' : "");

      body.innerHTML =
        '<div class="tn-hero-grid">' +
          '<div class="tn-hero-card">' +
            (c.r === 6 && window.AnRings ? '<div class="tn-ring">' + AnRings.svg(c) + '</div>' : '') +
            '<div class="tn-card-art">' + (c.art ? '<img src="' + G().artUrl(c.id, "") + '" alt="' + c.t.replace(/"/g, "&quot;") + '" draggable="false">' : G().art(c)) + '</div>' +
            '<div class="tn-card-stars-bar">' + (ep ? starSvg(ep, 22) : '<span class="tn-ep-zero">Epoch 0 / 5</span>') + '</div>' +
          '</div>' +
          '<div class="tn-right-col">' +
            voiceHtml + powerHtml +
            '<div class="tn-next-ben"><span class="tn-sublabel">Next: Epoch ' + (ep + 1) + '</span><strong>' + nextBen.title + '</strong><p>' + nextBen.detail + '</p></div>' +
            (t.msg ? '<p class="' + msgCls + '">' + t.msg + '</p>' : '') +
            '<div class="tn-lr-grid" role="group" aria-label="Learning rate">' +
              LEARNING_RATES.map(function (r) {
                var rCost = lrDiamonds(np.diamonds, r.key);
                return '<button type="button" class="tn-lr-btn" data-lr="' + r.key + '" aria-pressed="' + (t.lr === r.key ? "true" : "false") + '">' +
                  '<strong>' + r.label + '</strong>' +
                  '<span>Price: ' + Math.round(r.price * 100) + '% (' + G().num(rCost) + ')</span>' +
                  '<span>Success: ' + Math.round(r.chance * 100) + '%</span>' +
                  '<span>Average: ' + r.avg + '</span>' +
                '</button>';
              }).join("") +
            '</div>' +
            '<div class="tn-data-bar">' +
              '<div><strong>Data: ' + G().num(dataSum) + ' / ' + G().num(np.data) + '</strong>' +
              (dataOver > 0 ? '<span class="tn-over">' + G().num(dataOver) + ' extra data will be lost.</span>' : (dataSum < np.data ? '<span class="tn-over">Need ' + G().num(np.data - dataSum) + ' more data.</span>' : '<span class="tn-exact">Exact match.</span>')) + '</div>' +
              '<div class="tn-data-actions"><button type="button" class="tn-btn" data-data="auto">Auto-fill</button><button type="button" class="tn-btn" data-data="clear">Clear</button></div>' +
            '</div>' +
            '<details class="tn-picker-wrap" open><summary>Choose training data (' + G().num(dataSum) + ' selected, SSR/UR never auto-picked)</summary>' +
              '<div class="tn-picker-filters">' +
                '<input type="search" class="tn-search" id="tnSpSearch" value="' + t.pickerQuery.replace(/"/g, "&quot;") + '" placeholder="Search spares" aria-label="Search spare cards" autocomplete="off">' +
                [0, 1, 2, 3, 4, 5, 6].map(function (r) {
                  return '<button type="button" class="tn-chip" data-sp-tier="' + r + '" aria-pressed="' + (t.pickerTier === r ? "true" : "false") + '">' + (r ? G().tier[r] : "All") + '</button>';
                }).join("") +
              '</div>' +
              pickerHtml +
            '</details>' +
            '<ol class="tn-ben-list">' + benefitsList + '</ol>' +
          '</div>' +
        '</div>';

      dock.hidden = false;
      dock.innerHTML = '<button type="button" class="tn-btn tn-btn-gold tn-dock-main" id="tnGoBtn"' + (canGo ? '' : ' disabled') + '>Train Epoch ' + (ep + 1) + ' (' + G().num(cost) + ' diamonds)</button>';
      dock.onclick = function (ev) {
        if (ev.target.closest("#tnGoBtn")) attemptTrain();
      };

      var srch = body.querySelector("#tnSpSearch");
      if (srch) {
        srch.addEventListener("input", function () {
          t.pickerQuery = srch.value;
          t.pickerLimit = 60;
          var pos = srch.selectionStart;
          renderTuneCard();
          var next = body.querySelector("#tnSpSearch");
          if (next) { next.focus({ preventScroll: true }); try { next.setSelectionRange(pos, pos); } catch (_) {} }
        });
        srch.addEventListener("keydown", function (ev) { ev.stopPropagation(); });
      }
    }

    body.onclick = function (e) {
      var lrBtn = e.target.closest("[data-lr]");
      if (lrBtn) {
        t.lr = lrBtn.dataset.lr;
        t.msg = "";
        G().play("press", 0.45);
        renderTuneCard();
        return;
      }
      var dataBtn = e.target.closest("[data-data]");
      if (dataBtn) {
        if (dataBtn.dataset.data === "auto") {
          t.picked = autoFillData(t.id, np.data, s);
          G().play("filter", 0.45);
        } else {
          t.picked = {};
          G().play("close", 0.4);
        }
        t.msg = "";
        renderTuneCard();
        return;
      }
      var spTier = e.target.closest("[data-sp-tier]");
      if (spTier) {
        t.pickerTier = +spTier.dataset.spTier;
        t.pickerLimit = 60;
        G().play("filter", 0.4);
        renderTuneCard();
        return;
      }
      var lk = e.target.closest("[data-sp-lock]");
      if (lk) {
        var lid = lk.dataset.spLock;
        if (G().open[lid]) { delete G().open[lid]; delete t.picked[lid]; } else G().open[lid] = 1;
        G().play("snap", 0.45);
        renderTuneCard();
        return;
      }
      var step = e.target.closest("[data-sp-id]");
      if (step) {
        var sid = step.dataset.spId, d = +step.dataset.spD;
        var av = availableSpares(sid, s);
        var nextQ = Math.max(0, Math.min(av, (t.picked[sid] || 0) + d));
        if (nextQ > 0) t.picked[sid] = nextQ; else delete t.picked[sid];
        t.msg = "";
        G().play("paper-in", 0.42);
        renderTuneCard();
        return;
      }
      if (e.target.closest("[data-sp-more]")) {
        t.pickerLimit += 80;
        renderTuneCard();
        return;
      }
      var chBtn = e.target.closest("[data-choice]");
      if (chBtn) {
        attemptChoice(t.id, +chBtn.dataset.choice);
        return;
      }
      if (e.target.closest("#tnGoBtn")) {
        attemptTrain();
      }
    };
  }

  function attemptChoice(id, chVal) {
    if (tuningLock) return;
    tuningLock = true;
    try {
      var live = readPersistedState();
      if (live) syncFromPersisted(live);
      var res = setChoice(id, chVal, G().state);
      if (!res.ok) {
        activeTune.msg = res.reason;
        G().play("denied", 0.65);
      } else if (res.changed) {
        activeTune.msg = "Style set to " + choiceName(chVal) + (res.cost ? " (-2,000 diamonds)." : ".");
        G().save();
        G().play("stamp", 0.72);
        refreshOtherViews();
      }
      renderTuneCard();
    } finally {
      tuningLock = false;
    }
  }

  function attemptTrain() {
    if (tuningLock || !activeTune || (animState && !animState.done)) return;
    tuningLock = true;
    var res = null;
    try {
      var live = readPersistedState();
      if (live) {
        if (isCardDataChanged(activeTune.id, live, G().state)) {
          syncFromPersisted(live);
          activeTune.msg = "Another tab updated this card. Refreshed.";
          renderTuneCard();
          return;
        }
        syncFromPersisted(live);
      }
      var s = G().state;
      res = executeHandTune(activeTune.id, activeTune.picked, activeTune.lr, Math.random, s);
      if (!res.ok) {
        activeTune.msg = res.reason;
        G().play("denied", 0.65);
        renderTuneCard();
        return;
      }
      // Result is decided and saved BEFORE animation starts.
      G().save();
      refreshOtherViews();
    } finally {
      tuningLock = false;
    }
    if (res && res.ok) playTuneScene(res);
  }

  function pickLine(list, seed) {
    return list[Math.abs(seed) % list.length];
  }

  // Build deterministic curve points for the live loss chart.
  function makeCurve(res) {
    var steps = 56, tr = [], va = [], seed = (res.cost * 13 + res.newEp * 7 + (res.win ? 3 : 11)) >>> 0;
    function noise() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed / 4294967296) * 2 - 1;
    }
    var lr = res.lr.key;
    for (var i = 0; i <= steps; i++) {
      var k = i / steps;
      var tVal, vVal;
      if (lr === "small") {
        tVal = 1.65 * Math.exp(-3.1 * k) + 0.14 + noise() * 0.02;
        vVal = 1.72 * Math.exp(-2.85 * k) + 0.22 + noise() * 0.045;
      } else if (lr === "medium") {
        var wob = Math.sin(k * Math.PI * 7.5) * Math.exp(-k * (res.win ? 2.6 : 1.1)) * 0.34;
        if (res.win) {
          tVal = 1.65 * Math.exp(-3.2 * k) + 0.16 + wob;
          vVal = 1.72 * Math.exp(-2.7 * k) + 0.26 + wob * 1.15 + noise() * 0.06;
        } else {
          var kick = k > 0.62 ? Math.pow((k - 0.62) / 0.38, 2.2) * 2.1 : 0;
          tVal = 1.62 * Math.exp(-2.4 * k) + 0.28 + wob + kick;
          vVal = 1.7 * Math.exp(-2.1 * k) + 0.36 + wob * 1.2 + kick * 1.1 + noise() * 0.06;
        }
      } else {
        var swing = Math.sin(k * Math.PI * 10.5) * (res.win ? 0.65 * Math.exp(-k * 2.1) : (0.35 + k * 0.6));
        if (res.win) {
          tVal = 1.6 * Math.exp(-2.7 * k) + 0.15 + swing * (1 - k * 0.85);
          vVal = 1.68 * Math.exp(-2.4 * k) + 0.24 + swing * 1.08 * (1 - k * 0.82) + noise() * 0.07;
        } else {
          var blast = k > 0.36 ? Math.pow((k - 0.36) / 0.64, 1.8) * 3.8 : 0;
          tVal = 1.55 - k * 0.2 + swing * 1.15 + blast;
          vVal = 1.64 - k * 0.15 + swing * 1.25 + blast * 1.05 + noise() * 0.08;
        }
      }
      tr.push(Math.max(0.05, tVal));
      va.push(Math.max(0.08, vVal));
    }
    return { tr: tr, va: va };
  }

  function drawLossChart(canvas, curve, progress, diverged) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(240, Math.round(rect.width || 420));
    var h = Math.max(150, Math.round(rect.height || 220));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var padL = 38, padR = 14, padT = 18, padB = 26;
    var pw = w - padL - padR, ph = h - padT - padB;
    var maxY = 2.1;

    ctx.fillStyle = "#f5faff";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#cde0ee";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    [0.5, 1.0, 1.5, 2.0].forEach(function (g) {
      var gy = padT + (1 - g / maxY) * ph;
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(w - padR, gy);
      ctx.stroke();
      ctx.fillStyle = "#48658c";
      ctx.font = '700 11px ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = "right";
      ctx.fillText(g.toFixed(1), padL - 6, gy + 4);
    });
    ctx.setLineDash([]);

    ctx.strokeStyle = "#16325c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, h - padB);
    ctx.lineTo(w - padR, h - padB);
    ctx.stroke();

    ctx.fillStyle = "#48658c";
    ctx.font = '800 11px "M PLUS 1p", system-ui, sans-serif';
    ctx.textAlign = "left";
    ctx.fillText("steps", padL + 4, h - 8);
    ctx.textAlign = "right";
    ctx.fillText("loss", padL - 4, padT - 5);

    var total = curve.tr.length - 1;
    var upto = Math.max(0, Math.min(total, progress * total));
    var whole = Math.floor(upto);
    var frac = upto - whole;

    function strokeSeries(arr, color, dashed, lw) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(padL - 2, 0, pw + 10, h - padB + 4);
      ctx.clip();
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (dashed) ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (var i = 0; i <= whole; i++) {
        var x = padL + (i / total) * pw;
        var y = padT + (1 - arr[i] / maxY) * ph;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      if (whole < total && frac > 0) {
        var x0 = padL + (whole / total) * pw, y0 = padT + (1 - arr[whole] / maxY) * ph;
        var x1 = padL + ((whole + 1) / total) * pw, y1 = padT + (1 - arr[whole + 1] / maxY) * ph;
        ctx.lineTo(x0 + (x1 - x0) * frac, y0 + (y1 - y0) * frac);
      }
      ctx.stroke();
      ctx.restore();
    }

    strokeSeries(curve.va, "#ff5f8f", true, 2.2);
    strokeSeries(curve.tr, diverged && progress > 0.65 ? "#c93b4b" : "#1295e0", false, 3.2);

    var headX = padL + (upto / total) * pw;
    var idx0 = Math.min(total, whole), idx1 = Math.min(total, whole + 1);
    var curLoss = curve.tr[idx0] + (curve.tr[idx1] - curve.tr[idx0]) * frac;
    var headY = padT + (1 - curLoss / maxY) * ph;
    if (headY >= 6 && headY <= h - padB) {
      ctx.fillStyle = diverged ? "#c93b4b" : "#ffd83d";
      ctx.strokeStyle = "#16325c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(headX, headY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function playTuneScene(res) {
    clearAnimTimers();
    var token = ++animToken;
    var c = G().by[res.id];
    var calm = G().calm && G().calm.matches;
    var isEp5 = res.win && res.newEp === 5;
    var hasPaint = isEp5 && c.scene && !c.k;
    var dur = isEp5 ? 4800 : 2500;
    var chartEnd = hasPaint ? 1900 : (isEp5 ? 2500 : 1950);
    var curve = makeCurve(res);
    var remark = res.win
      ? (res.newEp === 5 ? EPOCH5_LINE : res.newEp === 1 ? cardLine(c.id, G().state) : pickLine(SUCCESS_LINES, res.cost + res.newEp))
      : pickLine(FAIL_LINES, res.cost + res.dataUsed);

    var flyCards = [];
    Object.keys(res.picked).forEach(function (sid) {
      var qty = res.picked[sid];
      var sc = G().by[sid];
      if (!sc) return;
      for (var k = 0; k < qty && flyCards.length < 16; k++) flyCards.push(sc);
    });

    var sc = tuneDlg.querySelector("#tnScene");
    var ps = tuneDlg.querySelector("#tnPaintSplash");
    var dock = tuneDlg.querySelector("#tnDock");
    sc.hidden = false;
    sc.innerHTML =
      '<div class="tn-scene-inner">' +
        '<div class="tn-scene-card" id="tnScCard">' +
          (c.r === 6 && window.AnRings ? '<div class="tn-ring">' + AnRings.svg(c) + '</div>' : '') +
          '<div class="tn-sc-art" id="tnScArt">' + (c.art ? '<img src="' + G().artUrl(c.id, "") + '" alt="" draggable="false">' : G().art(c)) + '</div>' +
          '<div class="tn-sc-line" aria-hidden="true"></div>' +
          '<div class="tn-sc-stars" id="tnScStars">' + starSvg(res.prevEp, 24) + '</div>' +
        '</div>' +
        '<div class="tn-scene-side">' +
          '<div class="tn-chart-box">' +
            '<div class="tn-chart-head"><strong>' + c.n + '</strong><span>' + res.lr.label + ' LR &middot; ' + G().num(res.cost) + ' diamonds</span></div>' +
            '<canvas class="tn-chart" id="tnChart" width="420" height="210"></canvas>' +
            '<div class="tn-legend"><span><i class="lg-tr"></i>Train loss</span><span><i class="lg-va"></i>Val loss</span></div>' +
            '<div class="tn-stamp" id="tnStamp" hidden></div>' +
          '</div>' +
          '<div class="tn-contract" id="tnContract" hidden></div>' +
          '<p class="tn-remark" id="tnRemark" hidden></p>' +
        '</div>' +
        '<div class="tn-fly-layer" id="tnFlyLayer" aria-hidden="true"></div>' +
      '</div>';

    tuneDlg.querySelector("#tnTuneGems").textContent = G().num(G().state.g);
    dock.hidden = false;
    dock.innerHTML = '<button type="button" class="tn-btn tn-dock-main" data-sc="skip">Skip to result</button>';

    var canvas = sc.querySelector("#tnChart");
    var stamp = sc.querySelector("#tnStamp");
    var contract = sc.querySelector("#tnContract");
    var remarkEl = sc.querySelector("#tnRemark");
    var scCard = sc.querySelector("#tnScCard");
    var flyLayer = sc.querySelector("#tnFlyLayer");

    function buildActions() {
      if (res.win) {
        if (res.newEp === 5) {
          dock.innerHTML =
            '<button type="button" class="tn-btn tn-btn-aqua tn-dock-main" data-sc-choice="1">Overfit (+30% self)</button>' +
            '<button type="button" class="tn-btn tn-btn-gold tn-dock-main" data-sc-choice="2">Generalise (+4% tank)</button>' +
            '<button type="button" class="tn-btn" data-sc="done">Later</button>';
        } else {
          dock.innerHTML =
            '<button type="button" class="tn-btn tn-btn-gold tn-dock-main" data-sc="next">Next epoch</button>' +
            '<button type="button" class="tn-btn" data-sc="done">Done</button>';
        }
      } else {
        dock.innerHTML =
          '<button type="button" class="tn-btn tn-btn-gold tn-dock-main" id="tnRetryBtn" data-sc="retry">Try again (' + G().num(res.cost) + ')</button>' +
          '<button type="button" class="tn-btn" data-sc="done">Back</button>';
      }
    }

    function finishScene(bySkip) {
      if (token !== animToken || (animState && animState.done)) return;
      clearAnimTimers();
      if (animState) animState.done = true;
      ps.hidden = true;
      ps.innerHTML = "";
      flyLayer.innerHTML = "";
      drawLossChart(canvas, curve, 1, !res.win);
      scCard.classList.toggle("is-win", res.win);
      scCard.classList.toggle("is-fail", !res.win);
      if (res.win) {
        tuneDlg.querySelector("#tnCardKicker").textContent = G().tier[c.r] + " | EPOCH " + res.newEp + " / 5";
        sc.querySelector("#tnScStars").innerHTML = starSvg(res.newEp, 24);
        sc.querySelector("#tnScStars").classList.add("is-pressed");
        stamp.textContent = res.newEp === 5 ? "EPOCH 5" : "CONVERGED";
        stamp.className = "tn-stamp is-win";
        stamp.hidden = false;
        var ben = benefitText(c, res.newEp);
        contract.innerHTML = '<span class="tn-sublabel">Signed benefit &middot; Epoch ' + res.newEp + '</span><strong>' + ben.title + '</strong><p>' + ben.detail + '</p>';
        contract.hidden = false;
        remarkEl.textContent = '"' + remark + '"';
        remarkEl.hidden = false;
        if (!bySkip) G().play(res.newEp === 5 ? "milestone" : "stamp", 0.85);
      } else {
        stamp.textContent = "DIVERGED";
        stamp.className = "tn-stamp is-fail";
        stamp.hidden = false;
        contract.innerHTML = '<span class="tn-sublabel">No cards lost</span><strong>Only ' + G().num(res.cost) + ' diamonds gone</strong><p>Your ' + G().num(res.dataUsed) + ' training data and epoch ' + res.prevEp + ' stayed untouched.</p>';
        contract.hidden = false;
        remarkEl.textContent = remark;
        remarkEl.hidden = false;
        if (!bySkip) G().play("denied", 0.8);
      }
      buildActions();
      var retryBtn = dock.querySelector("#tnRetryBtn");
      if (retryBtn) retryBtn.focus({ preventScroll: true });
      else {
        var first = dock.querySelector("button");
        if (first) first.focus({ preventScroll: true });
      }
    }

    animState = { done: false, skip: function () { finishScene(true); } };

    function handleSceneAction(e) {
      var b = e.target.closest("button[data-sc], button[data-sc-choice]");
      if (b) {
        if (b.dataset.sc === "skip") {
          if (animState && !animState.done) finishScene(true);
          return;
        }
        if (b.dataset.scChoice) {
          attemptChoice(res.id, +b.dataset.scChoice);
          sc.hidden = true;
          sc.innerHTML = "";
          animState = null;
          return;
        }
        var act = b.dataset.sc;
        sc.hidden = true;
        sc.innerHTML = "";
        animState = null;
        if (act === "retry") {
          renderTuneCard();
          attemptTrain();
          return;
        }
        if (act === "next") {
          var nextNp = nextPrice(c, G().state);
          activeTune.picked = nextNp ? autoFillData(c.id, nextNp.data, G().state) : {};
          activeTune.msg = "";
          renderTuneCard();
          return;
        }
        activeTune.msg = "";
        var npNow = nextPrice(c, G().state);
        if (res.win) activeTune.picked = npNow ? autoFillData(c.id, npNow.data, G().state) : {};
        renderTuneCard();
        return;
      }
      if (animState && !animState.done) finishScene(true);
    }

    sc.onclick = handleSceneAction;
    dock.onclick = handleSceneAction;

    if (calm) {
      finishScene(true);
      return;
    }

    // Launch flying spare cards accelerating into the target card.
    var cardBox = scCard.getBoundingClientRect();
    var flyBox = flyLayer.getBoundingClientRect();
    var tx = (cardBox.left + cardBox.width / 2) - flyBox.left - 22;
    var ty = (cardBox.top + cardBox.height / 2) - flyBox.top - 28;
    var delayAcc = 0;
    flyCards.forEach(function (fc, idx) {
      var stepDelay = Math.max(26, 95 - idx * 5.5);
      delayAcc += stepDelay;
      var startAt = delayAcc;
      animTimers.push(setTimeout(function () {
        if (token !== animToken || animState.done) return;
        var chip = document.createElement("i");
        chip.className = "tn-fly-card";
        chip.innerHTML = thumbHtml(fc);
        var sx = flyBox.width * (0.58 + (idx % 5) * 0.08);
        var sy = flyBox.height * (0.72 + (idx % 3) * 0.06);
        flyLayer.appendChild(chip);
        G().play("paper-in", 0.34, { rate: 0.92 + Math.min(0.45, idx * 0.03) });
        if (chip.animate) {
          var a = chip.animate([
            { transform: "translate3d(" + sx.toFixed(1) + "px," + sy.toFixed(1) + "px,0) rotate(" + ((idx % 2 ? 1 : -1) * 14) + "deg) scale(1)", opacity: 0.95 },
            { transform: "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0) rotate(0deg) scale(0.32)", opacity: 0 }
          ], { duration: 300, easing: "cubic-bezier(0.35, 0, 0.85, 0.4)", fill: "both" });
          a.onfinish = function () { chip.remove(); };
        }
        scCard.classList.remove("is-hit");
        void scCard.offsetWidth;
        scCard.classList.add("is-hit");
      }, startAt));
    });

    // Live chart draw + subtle step ticks.
    var t0 = performance.now();
    var lastTick = 0;
    function frame(now) {
      if (token !== animToken || animState.done) return;
      var elapsed = now - t0;
      var prog = Math.max(0, Math.min(1, elapsed / chartEnd));
      drawLossChart(canvas, curve, prog, !res.win && prog > 0.55);
      if (elapsed - lastTick > 190 && prog < 0.98) {
        lastTick = elapsed;
        G().play("count", 0.25, { rate: 0.85 + prog * (res.win ? 0.45 : 0.9) });
      }
      if (prog < 1) {
        animRaf = requestAnimationFrame(frame);
      } else if (hasPaint) {
        // Two-second full-screen painting reveal for epoch 5 SSR or UR characters.
        var tall = window.innerHeight > window.innerWidth;
        ps.innerHTML =
          '<img src="' + G().painting(c, tall) + '" alt="" draggable="false">' +
          '<b class="tn-ps-jp" lang="ja">' + (c.jp || "") + '</b>' +
          '<div class="tn-ps-plate"><span>EPOCH 5</span><strong>' + c.n + '</strong><p>' + EPOCH5_LINE + '</p></div>';
        ps.hidden = false;
        G().play("upgrade", 0.85);
        animTimers.push(setTimeout(function () {
          if (token !== animToken || animState.done) return;
          ps.hidden = true;
          ps.innerHTML = "";
          finishScene(false);
        }, 2000));
      } else {
        animTimers.push(setTimeout(function () {
          if (token !== animToken || animState.done) return;
          if (res.win) G().play("snap", 0.7);
          finishScene(false);
        }, Math.max(180, dur - chartEnd - 220)));
      }
    }
    animRaf = requestAnimationFrame(frame);
  }

  window.AnTune = {
    AUTO_SPARES: AUTO_SPARES,
    AUTO_COST: AUTO_COST,
    HAND_COST: HAND_COST,
    DATA_VAL: DATA_VAL,
    SALARY: SALARY,
    RESPEC_COST: RESPEC_COST,
    BASE_MILESTONES: BASE_MILESTONES,
    LEARNING_RATES: LEARNING_RATES,
    DEFAULT_AUTO: DEFAULT_AUTO,
    CHOICE_NONE: CHOICE_NONE,
    CHOICE_OVERFIT: CHOICE_OVERFIT,
    CHOICE_GENERALISE: CHOICE_GENERALISE,
    SUCCESS_LINES: SUCCESS_LINES,
    FAIL_LINES: FAIL_LINES,
    AUTO_DENTAL_LINES: AUTO_DENTAL_LINES,
    CHAR_LINES: CHAR_LINES,
    mode: mode,
    maxEpoch: maxEpoch,
    clean: clean,
    cleanAuto: cleanAuto,
    ensure: ensure,
    epoch: epoch,
    choice: choice,
    choiceName: choiceName,
    autoPrice: autoPrice,
    handPrice: handPrice,
    nextPrice: nextPrice,
    lrInfo: lrInfo,
    lrDiamonds: lrDiamonds,
    dataValue: dataValue,
    availableSpares: availableSpares,
    autoAvailableSpares: autoAvailableSpares,
    autoEpochsTotal: autoEpochsTotal,
    baseBonus: baseBonus,
    deskBonus: deskBonus,
    leaveHours: leaveHours,
    tankCardMult: tankCardMult,
    tankTeamMult: tankTeamMult,
    dailySalaryTotal: dailySalaryTotal,
    salaryPending: salaryPending,
    claimSalary: claimSalary,
    cardLine: cardLine,
    hasDataToSave: hasDataToSave,
    planAuto: planAuto,
    applyAutoPlan: applyAutoPlan,
    runAuto: runAuto,
    autoFillData: autoFillData,
    sumData: sumData,
    executeHandTune: executeHandTune,
    setChoice: setChoice,
    starSvg: starSvg,
    starPath: STAR_PATH,
    benefitText: benefitText,
    afterHaul: afterHaul,
    openLab: openLab,
    openCard: openCard
  };
})();
