// Fishnance, the daily fish market at dawn: deterministic prices, Ten Buyers stopping game, and back office analytics.
(function () {
  "use strict";
  var G = window.AnGacha, P = window.AnPowers;
  if (!G) return;

  // Prices are in Poseidonia, the money of the market.
  var BASE_PRICE = { 1: 14, 2: 23, 3: 35, 4: 80, 5: 345, 6: 1040 };
  // How far the noise of a card can move its price, up or down.
  var NOISE = 0.14;
  var COIN = '<svg class="mk-coin" viewBox="0 0 24 24" aria-hidden="true"><use href="#pos"/></svg>';
  var TIER_SHARE = { 1: 0.3174, 2: 0.2777, 3: 0.2107, 4: 0.1541, 5: 0.0240, 6: 0.0161 };
  var TICKERS = ["JOKE", "JUNK", "FISH", "CHAR"];
  var WAIT_ASK_READY = [1.19, 1.17, 1.15, 1.13, 1.10, 1.06, 1.02, 0.96, 0.86];
  var WAIT_ASK_USED = [1.15, 1.13, 1.12, 1.09, 1.07, 1.04, 1.00, 0.95, 0.86];
  var PULL_COST = 160;
  var PHI = 0.72;
  var SIGMA = 0.20;
  var DRIFT = -0.0415;
  var Z80 = 1.2816;

  var HEADLINES = {
    JOKE: {
      up: [
        "Semicolon futures climb after a Friday deploy stayed quiet.",
        "Rubber ducks report full employment across three basements.",
        "Off-by-one jokes rally after someone counted from zero correctly.",
        "Commit messages marked final surge ahead of Monday morning.",
        "Dark mode memes gain ground after one bright tooltip incident.",
        "Legacy tabs jump on rumors nobody plans to close them.",
        "Recursive puns rise again. See previous headline for details.",
        "Print debugging rallies after a breakpoint politely wandered off."
      ],
      down: [
        "Infinite loops slip after the intern unplugged the toaster.",
        "Placeholder names fall once somebody actually read the form.",
        "Todo comments drop following a rare burst of optimism.",
        "Joke cards cool off after being explained in a standup.",
        "Console logs retreat after production politely whispered back.",
        "Typos dip as spellcheck returned from a long harbour lunch.",
        "Copy-paste scripts soften under mild afternoon scrutiny.",
        "Merge conflict jokes slide while both sides took a nap."
      ]
    },
    JUNK: {
      up: [
        "Wet boots rise sharply on news of another puddle.",
        "Haunted traffic cones rally as the tide refuses to explain.",
        "Limited edition plastic bags climb after three were spotted dry.",
        "Broken tin cans firm up on collector nostalgia for rust.",
        "Mossy buckets spike following a strong showing by algae.",
        "Single socks gain ahead of laundry day uncertainty.",
        "Crushed cans tick upward on rumors of spare fizz.",
        "Barnacle-covered staplers jump for reasons no clerk understands."
      ],
      down: [
        "Socks fall 12% after the second one was found.",
        "Soggy newspapers sag once the crossword ink ran south.",
        "Bent forks soften after somebody bought a fresh spoon.",
        "Lost umbrellas dip during an unseasonably dry morning.",
        "Cracked mugs drift lower as glue prices held steady.",
        "Drifting tires deflate on quiet harbour volume.",
        "Old receipts fade out after sitting in direct dawn light.",
        "Tangled cables ease slightly following zero successful knots."
      ]
    },
    FISH: {
      up: [
        "Calm carp gain after swimmers discovered horizontal drifting.",
        "Senior tuna rally on rumours of an early lunch bell.",
        "Discount salmon climbs after crossing the harbour barrier twice.",
        "Soggy piranhas rise on brisk morning gnawing demand.",
        "Sleepy cod bounce politely after hitting snooze four times.",
        "Small sardines surge in solidarity over tight crate quarters.",
        "Budget mackerel lift as fog hid the bigger boats.",
        "Overtime trout climb while refusing to fill a timesheet."
      ],
      down: [
        "Fresh fish dip after a gull gave the crate a sideways look.",
        "Deep sea eels slip quietly beneath the wooden dock.",
        "Anchored flounders flatten out in unusually still water.",
        "Mackerel ease lower on oversupply of damp puns.",
        "Confused carp drift down after taking a wrong current.",
        "Morning perch lose ground to one ambitious rubber boot.",
        "Chilled trout retreat under slightly too much crushed ice.",
        "Stiff halibut slump while the harbour scale was recalibrated."
      ]
    },
    CHAR: {
      up: [
        "Framed character cards firm up as collectors polish corners.",
        "Autograph sleeves climb on steady glass-case optimism.",
        "Mint border cards jump after nobody bent a corner today.",
        "Holo prints rally following a brief shaft of sunrise.",
        "Signed cardboard editions rise on calm binder turnover.",
        "Display stand demand lifts spare character print values.",
        "Archive sleeves surge as dust took a holiday.",
        "Collector folios brighten on disciplined dusting reports."
      ],
      down: [
        "Spare prints soften as binders ran out of spare pockets.",
        "Glossy frames slip slightly on humid morning air.",
        "Cardboard corners dip after one overly firm thumbs-up.",
        "Shelf editions pause while everyone reorganized by colour.",
        "Display prints ease following a quiet overnight auction.",
        "Duplicate portraits cool as buyers inspected the backs.",
        "Laminated cards flatten out in early dock fog.",
        "Catalogued prints drift down on polite indifference."
      ]
    }
  };

  var FISHERMAN_LINES = [
    "Once you let a buyer walk, the sea keeps the memory and not the bid.",
    "Looking at the first few offers teaches you the scale; waiting forever teaches you regret.",
    "A good decision can still draw a bad envelope. Do not rewrite history from one roll.",
    "Sunk pull cost lives in yesterday's ledger. Only the crate on the ice counts now.",
    "Ten independent envelopes have no secret favourite. The tenth is only final because the gate closes.",
    "Regret measures the gap to hindsight, which is always an unfair competitor.",
    "If you stopped early on a strong bid, accept the warmth of the tea and move on.",
    "The average buyer cares less than the market board implies. Calm nerves beat folklore."
  ];

  var BUYERS = [
    { name: "Captain Coat Cat", line: "Definitely one tall adult fish merchant.", fill: "#d99b66", hat: "#204066", accent: "#ff7e67" },
    { name: "Hedgie Fund", line: "Runs a tiny diversified hedge of kelp.", fill: "#8f6f58", hat: "#1a8058", accent: "#ffd83d" },
    { name: "Eight-Paddle Gus", line: "Raises all eight paddles for one modest bid.", fill: "#38a3b8", hat: "#16325c", accent: "#ff8fb8" },
    { name: "Chippy the Gull", line: "Counts fries in the side pocket as collateral.", fill: "#e6eff5", hat: "#d9504a", accent: "#ffd34d" },
    { name: "Peer Reviewer #2", line: "Requests one additional experiment on the crate.", fill: "#9da8b8", hat: "#3b2c4a", accent: "#7fe0d0" },
    { name: "The Intern Clam", line: "Brings a laminated badge and a cold latte.", fill: "#e3b8cb", hat: "#1f5e94", accent: "#ffdf78" },
    { name: "Sardine Broker", line: "Three sardines sharing one ambitious suit.", fill: "#6998c2", hat: "#16325c", accent: "#ff5f8f" },
    { name: "Grandma Turtle", line: "Counts every diamond twice in a floral purse.", fill: "#6a9972", hat: "#b0526c", accent: "#ffe49e" },
    { name: "Auction Lobster", line: "Snaps a cedar gavel claw without blinking.", fill: "#d65145", hat: "#1c2d4a", accent: "#ffd83d" },
    { name: "The Quiet Whale", line: "Wears dark shades and pays in crisp ice.", fill: "#3d6b99", hat: "#0d1f36", accent: "#88e7ff" }
  ];

  // Crisp flat-vector SVG portrait for each of the ten buyers.
  function buyerSvg(idx, mood) {
    var b = BUYERS[idx % BUYERS.length];
    var brow = mood === "insult" ? '<path d="M58 58l14 6M102 58l-14 6" stroke="#16325c" stroke-width="4" stroke-linecap="round"/>' : '<path d="M58 56q7-4 14 0M88 56q7-4 14 0" stroke="#16325c" stroke-width="3.5" stroke-linecap="round" fill="none"/>';
    var mouth = mood === "insult" ? '<path d="M70 86q10-8 20 0" stroke="#16325c" stroke-width="4" stroke-linecap="round" fill="none"/>' : '<path d="M70 82q10 7 20 0" stroke="#16325c" stroke-width="4" stroke-linecap="round" fill="none"/>';
    var body = "";
    if (idx % 10 === 0) {
      // Two cats in an oversized coat.
      body = '<path d="M40 164L52 84h56l12 80Z" fill="#708090" stroke="#16325c" stroke-width="5" stroke-linejoin="round"/><path d="M62 84l18 28 18-28" fill="#efe6d5" stroke="#16325c" stroke-width="4"/><circle cx="80" cy="68" r="24" fill="' + b.fill + '" stroke="#16325c" stroke-width="5"/><path d="M60 54l4-18 14 12M100 54l-4-18-14 12" fill="' + b.fill + '" stroke="#16325c" stroke-width="5" stroke-linejoin="round"/><path d="M54 38h52l-6-16H60Z" fill="' + b.hat + '" stroke="#16325c" stroke-width="4"/>';
    } else if (idx % 10 === 1) {
      // Hedgehog banker with spikes, rounded ears, green visor brim, and kelp chart notepad.
      body = '<path d="M28 118l10-20-6-20 20-4 8-20 20 8 20-8 8 20 20 4-6 20 10 20-16 14v32H44v-32Z" fill="#594032" stroke="#16325c" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="M40 164q40-72 80 0Z" fill="#6b5142" stroke="#16325c" stroke-width="5"/>' +
        '<circle cx="52" cy="60" r="10" fill="' + b.fill + '" stroke="#16325c" stroke-width="4"/>' +
        '<circle cx="108" cy="60" r="10" fill="' + b.fill + '" stroke="#16325c" stroke-width="4"/>' +
        '<circle cx="80" cy="82" r="32" fill="' + b.fill + '" stroke="#16325c" stroke-width="5"/>' +
        '<path d="M62 110l18 18 18-18" fill="#f7f3e8" stroke="#16325c" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<path d="M77 118l6 14-3 8-3-8Z" fill="#1a8058" stroke="#16325c" stroke-width="2.5"/>' +
        '<path d="M50 56h60l-8-14H58Z" fill="' + b.hat + '" stroke="#16325c" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M44 56q36-10 72 0q-36 8-72 0Z" fill="#23b37d" fill-opacity="0.88" stroke="#16325c" stroke-width="3"/>' +
        '<circle cx="80" cy="76" r="4" fill="#2b1e16"/>' +
        '<rect x="108" y="96" width="32" height="40" rx="4" fill="#f7f3e8" stroke="#16325c" stroke-width="4"/>' +
        '<path d="M114 126l6-10 6 5 8-14" fill="none" stroke="#1a9b68" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M114 106h12" stroke="#9ab0c4" stroke-width="2.5" stroke-linecap="round"/>';
    } else if (idx % 10 === 2) {
      // Octopus with auction paddles.
      body = '<path d="M36 124q-18-16-6-36M124 124q18-16 6-36" fill="none" stroke="' + b.fill + '" stroke-width="14" stroke-linecap="round"/><path d="M22 68h18v18H22ZM120 68h18v18h-18Z" fill="' + b.accent + '" stroke="#16325c" stroke-width="3.5"/><ellipse cx="80" cy="76" rx="34" ry="38" fill="' + b.fill + '" stroke="#16325c" stroke-width="5"/><path d="M44 108q18 28 36 8q18 20 36-8v56H44Z" fill="' + b.fill + '" stroke="#16325c" stroke-width="5"/>';
    } else if (idx % 10 === 3) {
      // Harbor gull in cap.
      body = '<ellipse cx="80" cy="118" rx="32" ry="44" fill="' + b.fill + '" stroke="#16325c" stroke-width="5"/><circle cx="80" cy="68" r="24" fill="#fff" stroke="#16325c" stroke-width="5"/><path d="M98 68l28 8-26 10Z" fill="' + b.accent + '" stroke="#16325c" stroke-width="4"/><path d="M58 46h42l-6-12H64Z" fill="' + b.hat + '" stroke="#16325c" stroke-width="4"/>';
    } else if (idx % 10 === 4) {
      // Owl reviewer with ear tufts, folded wings, turtleneck sweater, monocle chain, and clipboard.
      body = '<path d="M38 164q4-54 14-78h56q10 24 14 78Z" fill="#3a2f47" stroke="#16325c" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="M44 106q-14 26 2 52M116 106q14 26-2 52" fill="#514362" stroke="#16325c" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M62 92h36v14H62Z" fill="#4f4062" stroke="#16325c" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<path d="M68 92v14M80 92v14M92 92v14" stroke="#2c2238" stroke-width="2"/>' +
        '<path d="M52 56l4-20 18 14M108 56l-4-20-18 14" fill="#6f7a8a" stroke="#16325c" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<ellipse cx="80" cy="72" rx="31" ry="27" fill="' + b.fill + '" stroke="#16325c" stroke-width="5"/>' +
        '<circle cx="68" cy="69" r="10" fill="#eef3f7" stroke="#16325c" stroke-width="3"/>' +
        '<circle cx="92" cy="69" r="10" fill="#eef3f7" stroke="#16325c" stroke-width="3"/>' +
        '<path d="M76 75l4 8 4-8Z" fill="#ffd473" stroke="#16325c" stroke-width="3" stroke-linejoin="round"/>' +
        '<circle cx="92" cy="69" r="12" fill="none" stroke="' + b.accent + '" stroke-width="4"/>' +
        '<path d="M104 74q8 14 2 34" fill="none" stroke="' + b.accent + '" stroke-width="2.5" stroke-dasharray="3 3"/>' +
        '<rect x="108" y="108" width="28" height="36" rx="3" fill="#f7f3e8" stroke="#16325c" stroke-width="4"/>' +
        '<rect x="116" y="104" width="12" height="7" rx="2" fill="#8fa4b8" stroke="#16325c" stroke-width="2.5"/>' +
        '<path d="M114 119h16M114 126h12M114 133h14" stroke="#c93b4b" stroke-width="2.5" stroke-linecap="round"/>';
    } else if (idx % 10 === 5) {
      // Intern clam with lanyard.
      body = '<path d="M36 124q44-96 88 0Z" fill="' + b.fill + '" stroke="#16325c" stroke-width="5"/><path d="M36 124h88q-12 36-44 36t-44-36Z" fill="#f7f3e8" stroke="#16325c" stroke-width="5"/><rect x="70" y="128" width="20" height="24" rx="2" fill="' + b.accent + '" stroke="#16325c" stroke-width="3"/>';
    } else if (idx % 10 === 6) {
      // Three sardines peeking from a suit collar with a brass megaphone.
      body = '<path d="M40 166l12-74h56l12 74Z" fill="#214063" stroke="#16325c" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="M62 92l18 28 18-28" fill="#f7f3e8" stroke="#16325c" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M77 104l6 24-3 10-3-10Z" fill="#ff5f8f" stroke="#16325c" stroke-width="2.5"/>' +
        '<ellipse cx="62" cy="70" rx="14" ry="20" transform="rotate(-12 62 70)" fill="#7faed4" stroke="#16325c" stroke-width="4"/>' +
        '<ellipse cx="98" cy="70" rx="14" ry="20" transform="rotate(12 98 70)" fill="#5c8db8" stroke="#16325c" stroke-width="4"/>' +
        '<ellipse cx="80" cy="64" rx="18" ry="24" fill="#9bc5e8" stroke="#16325c" stroke-width="5"/>' +
        '<path d="M104 88l34-18v34l-34-12Z" fill="#ffcf3f" stroke="#16325c" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M144 74l8-4M145 86h9M144 98l8 4" stroke="#ffd83d" stroke-width="3.5" stroke-linecap="round"/>';
    } else if (idx % 10 === 7) {
      // Grandma turtle with floral coin purse.
      body = '<ellipse cx="80" cy="118" rx="40" ry="38" fill="#4f7556" stroke="#16325c" stroke-width="5"/><circle cx="80" cy="68" r="24" fill="' + b.fill + '" stroke="#16325c" stroke-width="5"/><path d="M54 50q26-18 52 0" fill="' + b.hat + '" stroke="#16325c" stroke-width="5"/><rect x="104" y="122" width="26" height="20" rx="8" fill="' + b.accent + '" stroke="#16325c" stroke-width="4"/>';
    } else if (idx % 10 === 8) {
      // Lobster with gavel claw.
      body = '<path d="M42 164l8-82h60l8 82Z" fill="' + b.fill + '" stroke="#16325c" stroke-width="5"/><circle cx="80" cy="68" r="26" fill="' + b.fill + '" stroke="#16325c" stroke-width="5"/><path d="M68 96l12 8 12-8-12-8Z" fill="' + b.accent + '" stroke="#16325c" stroke-width="3"/><circle cx="34" cy="96" r="14" fill="#d65145" stroke="#16325c" stroke-width="4"/>';
    } else {
      // Quiet whale in sunglasses with tiny spout puff and bow tie.
      body = '<path d="M80 42q-12-18-24-12M80 42q12-18 24-12" fill="none" stroke="#b8f0ff" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M18 164Q22 48 80 48Q138 48 142 164Z" fill="#3a6b99" stroke="#16325c" stroke-width="5"/>' +
        '<path d="M36 164Q44 106 80 106Q116 106 124 164Z" fill="#d8efff" stroke="#16325c" stroke-width="4"/>' +
        '<path d="M46 118h68M50 132h60M56 146h48" stroke="#9ecae8" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M64 114l16 10 16-10-4 20-12-8-12 8Z" fill="#ff5f8f" stroke="#16325c" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<rect x="46" y="60" width="28" height="16" rx="4" fill="#0d1f36" stroke="#16325c" stroke-width="3"/>' +
        '<rect x="86" y="60" width="28" height="16" rx="4" fill="#0d1f36" stroke="#16325c" stroke-width="3"/>' +
        '<line x1="74" y1="68" x2="86" y2="68" stroke="#0d1f36" stroke-width="4"/>' +
        '<path d="M52 64l8 0M92 64l8 0" stroke="#7fe5ff" stroke-width="2.5" stroke-linecap="round"/>';
    }
    return (
      '<svg class="mk-buyer-svg" viewBox="0 0 160 176" aria-hidden="true">' +
        '<ellipse cx="80" cy="166" rx="52" ry="8" fill="rgba(7,16,30,0.38)"/>' +
        body +
        '<circle cx="68" cy="68" r="4.5" fill="#16325c"/><circle cx="92" cy="68" r="4.5" fill="#16325c"/>' +
        brow + (idx % 10 === 4 ? "" : mouth) +
      "</svg>"
    );
  }

  function emitCue(cue, detail) {
    try {
      window.dispatchEvent(new CustomEvent("anmarket", { detail: Object.assign({ cue: cue }, detail || {}) }));
    } catch (e) { /* CustomEvent fallback ignored */ }
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function localDay(dateObj) {
    var d = dateObj || new Date();
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }

  function hashSeed(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function seededRand(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function stdNormal(rnd) {
    var u1 = Math.max(1e-12, rnd());
    var u2 = rnd();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  function zScore(ticker, day) {
    var r = seededRand(hashSeed(ticker + ":" + day));
    return stdNormal(r);
  }

  function xValue(ticker, day) {
    var sum = 0;
    for (var k = 0; k < 40; k++) {
      sum += Math.pow(PHI, k) * SIGMA * zScore(ticker, day - k);
    }
    return sum;
  }

  function factorFromX(x) {
    return clamp(Math.exp(x + DRIFT), 0.5, 2);
  }

  function priceFactor(ticker, day) {
    return factorFromX(xValue(ticker, day));
  }

  // Diamonds for one Poseidonia, always between 2.00 and 3.00. The curve bends near both ends, so the rate keeps moving there too.
  function rateFrom(factor) { return 2.5 + 0.5 * Math.tanh(1.6 * Math.log(factor)); }
  // Even days end in an even cent and odd days in an odd one, so no day repeats the rate of the day before.
  function poseidoniaRate(day) {
    var odd = Math.abs(day) % 2;
    return (Math.round((rateFrom(priceFactor("POSEIDONIA", day)) * 100 - odd) / 2) * 2 + odd) / 100;
  }
  function poseidoniaForecast(day) {
    var f = forecast(xValue("POSEIDONIA", day), 1);
    return { lo: rateFrom(f.lo), hi: rateFrom(f.hi) };
  }

  // The normal curve up to z, by the Abramowitz and Stegun polynomial.
  function normalBelow(z) {
    var t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2);
    var tail = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - tail : tail;
  }
  // Probability that today's rate is higher than tomorrow's: tomorrow keeps PHI of today's distance from normal, plus noise.
  function chanceTodayWins(day) { return normalBelow((1 - PHI) * xValue("POSEIDONIA", day) / SIGMA); }
  // Gini coefficient of a list of counts: 0 when all are equal, close to 1 when one holds everything.
  function gini(list) {
    var a = list.slice().sort(function (x, y) { return x - y; }), n = a.length, sum = 0, w = 0;
    for (var i = 0; i < n; i++) { sum += a[i]; w += (i + 1) * a[i]; }
    return sum ? 2 * w / (n * sum) - (n + 1) / n : 0;
  }

  function forecast(x, h) {
    var middle = Math.pow(PHI, h) * x;
    var spread = SIGMA * Math.sqrt((1 - Math.pow(PHI, 2 * h)) / (1 - PHI * PHI));
    return {
      mid: factorFromX(middle),
      lo: clamp(Math.exp(middle - Z80 * spread + DRIFT), 0.5, 2),
      hi: clamp(Math.exp(middle + Z80 * spread + DRIFT), 0.5, 2),
      spread: spread
    };
  }

  function overfitNext(d1, d2, d3, d4, d5, d6) {
    return 6 * d6 - 15 * d5 + 20 * d4 - 15 * d3 + 6 * d2 - d1;
  }

  function wantedSpecies(day) {
    if (!window.AnFish || !Array.isArray(AnFish.species) || !AnFish.species.length) return { idx: 0, name: "Carp" };
    var idx = hashSeed("wanted:" + day) % AnFish.species.length;
    return { idx: idx, name: AnFish.species[idx] };
  }

  function tickerOf(c) {
    if (!c.k) return "CHAR";
    if (c.k === "meme") return "JOKE";
    if (c.k === "broken" || c.k === "mossy" || c.k === "limited" || c.k === "haunted") return "JUNK";
    return "FISH";
  }

  // The noise drawn when the card last came out. A card without one gets a steady number from its own name.
  function noiseOf(c) {
    var v = G.state.noise && G.state.noise[c.id];
    return 1 + NOISE * (typeof v === "number" ? v : seededRand(hashSeed("noise:" + c.id))() * 2 - 1);
  }

  function unitPrice(c, day, factors, wantedIdx) {
    var tk = tickerOf(c);
    var f = factors[tk];
    if (tk === "FISH" && typeof c.s === "number" && c.s === wantedIdx) {
      f = Math.min(2, f * 1.25);
    }
    return Math.max(1, Math.round(BASE_PRICE[c.r] * f * noiseOf(c)));
  }

  function daySnapshot(day) {
    var factors = {}, xs = {}, prevFactors = {}, moves = {};
    for (var i = 0; i < TICKERS.length; i++) {
      var t = TICKERS[i];
      xs[t] = xValue(t, day);
      factors[t] = factorFromX(xs[t]);
      prevFactors[t] = priceFactor(t, day - 1);
      moves[t] = (factors[t] - prevFactors[t]) / prevFactors[t];
    }
    var bestTk = TICKERS[0];
    for (var j = 1; j < TICKERS.length; j++) {
      if (Math.abs(moves[TICKERS[j]]) > Math.abs(moves[bestTk])) bestTk = TICKERS[j];
    }
    return { day: day, xs: xs, factors: factors, prevFactors: prevFactors, moves: moves, wanted: wantedSpecies(day), biggest: bestTk };
  }

  function headlineFor(tk, snap) {
    var dir = snap.moves[tk] >= 0 ? "up" : "down";
    var list = HEADLINES[tk][dir];
    return list[hashSeed("hl:" + tk + ":" + snap.day) % list.length];
  }

  // Diamonds that one pull brings back on average if every card were a duplicate, at today's prices and today's rate.
  function expectedPullReturn(snap) {
    var tierTickerWeights = { 1: {}, 2: {}, 3: {}, 4: {}, 5: {}, 6: {} };
    var tierTotals = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (var i = 0; i < G.pool.length; i++) {
      var c = G.pool[i];
      var tk = tickerOf(c);
      tierTotals[c.r]++;
      tierTickerWeights[c.r][tk] = (tierTickerWeights[c.r][tk] || 0) + 1;
    }
    var ev = 0;
    for (var r = 1; r <= 6; r++) {
      var fAvg = 0;
      for (var tk2 in tierTickerWeights[r]) {
        var f = snap.factors[tk2];
        if (tk2 === "FISH") f = (39 * f + Math.min(2, f * 1.25)) / 40;
        fAvg += f * (tierTickerWeights[r][tk2] / tierTotals[r]);
      }
      ev += TIER_SHARE[r] * BASE_PRICE[r] * fAvg;
    }
    ev *= poseidoniaRate(snap.day);
    return { ev: ev, pct: ((ev - PULL_COST) / PULL_COST) * 100 };
  }

  var returnCache={};
  function poweredReturn(snap) { var tn=window.AnTune?AnTune.autoEpochsTotal(G.state)+":"+Math.round(AnTune.deskBonus(G.state)*100)+":"+Object.keys(G.state.tune||{}).sort().map(function(id){return id+":"+(G.state.tune[id][0]||0);}).join(","):""; var key=snap.day+":"+P.state().sales+":"+Object.keys(G.state.own).length+":"+P.rows.filter(function(r){return P.has(r[0]);}).map(function(r){return r[0];}).join(",")+":"+tn;if(returnCache.key===key)return returnCache.value; var totals=[0,0,0,0,0,0,0],counts=totals.slice(); G.pool.forEach(function(c){counts[c.r]++; totals[c.r]+=powerQuote([{id:c.id,c:c,qty:1}],snap).value;}); returnCache={key:key,value:totals.reduce(function(a,v,i){return a+(counts[i]?v/counts[i]*TIER_SHARE[i]:0);},0)*(window.AnExchange?AnExchange.rate():poseidoniaRate(snap.day))};return returnCache.value; }
  function ensureMarket() {
    var S = G.state;
    if (!S.market || typeof S.market !== "object") {
      S.market = { sold: 0, earned: 0, rounds: 0, regret: 0, best: 0, calls: [0, 0, 0, 0], got: 0, got2: 0, round: null };
    }
    if (!Array.isArray(S.market.calls) || S.market.calls.length !== 4) S.market.calls = [0, 0, 0, 0];
    return S.market;
  }

  function countTotalSpares() {
    var own = G.state.own || {};
    var m = ensureMarket();
    var reserved = {};
    if (m.round && Array.isArray(m.round.crate)) {
      m.round.crate.forEach(function (it) { reserved[it.id] = (reserved[it.id] || 0) + it.qty; });
    }
    var n = 0;
    for (var id in own) {
      if (!G.by[id]) continue;
      var avail = (own[id] || 0) - 1 - (reserved[id] || 0);
      if (avail > 0) n += avail;
    }
    return n;
  }

  function fmtPct(v) {
    var p = Math.round(v * 100);
    return (p > 0 ? "+" : "") + p + "%";
  }

  // Render SVG history chart (and optional forecast fan or Overfit comparison) on wet paper.
  function renderHistorySvg(tk, day, mode) {
    var W = 560, H = 200, padL = 42, padR = mode === "tomorrow" ? 104 : 18, padT = 18, padB = 26;
    var vals = [];
    for (var i = 29; i >= 0; i--) vals.push(priceFactor(tk, day - i));
    var loY = 0.45, hiY = 2.05;
    if (mode === "overfit") {
      var predList = [];
      for (var oi = 29; oi >= 0; oi--) {
        var td = day - oi;
        var p = overfitNext(priceFactor(tk, td - 6), priceFactor(tk, td - 5), priceFactor(tk, td - 4), priceFactor(tk, td - 3), priceFactor(tk, td - 2), priceFactor(tk, td - 1));
        predList.push(p);
      }
      var maxAbs = Math.max(2.05, Math.min(8, Math.max.apply(null, predList.map(Math.abs))));
      loY = -Math.min(4, Math.max(0.45, -Math.min.apply(null, predList)));
      hiY = maxAbs;
    }
    function sx(idx, span) { return padL + (idx / Math.max(1, span)) * (W - padL - padR); }
    function sy(v) { return padT + (1 - (clamp(v, loY, hiY) - loY) / (hiY - loY)) * (H - padT - padB); }
    var spanX = mode === "tomorrow" ? 36 : 29;
    var tickVals = mode === "overfit"
      ? [Math.ceil(loY), 0, 1, 2, Math.floor(hiY)].filter(function (v, i, arr) { return arr.indexOf(v) === i && v >= loY && v <= hiY; })
      : [0.5, 1.0, 1.5, 2.0];
    var lastTy = -999;
    var grid = tickVals.map(function (g) {
      var gy = sy(g);
      if (Math.abs(gy - lastTy) < 18) return "";
      lastTy = gy;
      var gyS = gy.toFixed(1);
      return '<line x1="' + padL + '" y1="' + gyS + '" x2="' + (W - padR) + '" y2="' + gyS + '" stroke="#cbd9e6" stroke-dasharray="4 4"/>' +
        '<text x="' + (padL - 6) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#4f6780" font-family="ui-monospace,monospace">' + g.toFixed(1) + "</text>";
    }).join("");
    var path = vals.map(function (v, idx) { return (idx ? "L" : "M") + sx(idx, spanX).toFixed(1) + " " + sy(v).toFixed(1); }).join(" ");
    var extra = "";
    if (mode === "tomorrow") {
      var todayX = xValue(tk, day);
      var f1 = forecast(todayX, 1), f3 = forecast(todayX, 3), f7 = forecast(todayX, 7);
      var pts = [[29, vals[29], vals[29], vals[29]], [30, f1.lo, f1.mid, f1.hi], [32, f3.lo, f3.mid, f3.hi], [36, f7.lo, f7.mid, f7.hi]];
      var polyHi = pts.map(function (p) { return sx(p[0], spanX).toFixed(1) + "," + sy(p[3]).toFixed(1); }).join(" ");
      var polyLo = pts.slice().reverse().map(function (p) { return sx(p[0], spanX).toFixed(1) + "," + sy(p[1]).toFixed(1); }).join(" ");
      var midLine = pts.map(function (p, i) { return (i ? "L" : "M") + sx(p[0], spanX).toFixed(1) + " " + sy(p[2]).toFixed(1); }).join(" ");
      extra =
        '<polygon points="' + polyHi + " " + polyLo + '" fill="#1698e8" opacity="0.22"/>' +
        '<path d="' + midLine + '" fill="none" stroke="#1698e8" stroke-width="2.5" stroke-dasharray="6 4"/>' +
        '<text x="' + (sx(36, spanX) + 6) + '" y="' + (sy(f7.hi) + 4) + '" font-size="11" fill="#0d5b8f" font-family="ui-monospace,monospace">+7d ' + f7.hi.toFixed(2) + "</text>" +
        '<text x="' + (sx(36, spanX) + 6) + '" y="' + (sy(f7.lo) + 4) + '" font-size="11" fill="#0d5b8f" font-family="ui-monospace,monospace">+7d ' + f7.lo.toFixed(2) + "</text>";
    } else if (mode === "overfit") {
      var oPath = [];
      for (var oj = 0; oj < 30; oj++) {
        var od = day - (29 - oj);
        var ov = overfitNext(priceFactor(tk, od - 6), priceFactor(tk, od - 5), priceFactor(tk, od - 4), priceFactor(tk, od - 3), priceFactor(tk, od - 2), priceFactor(tk, od - 1));
        oPath.push((oj ? "L" : "M") + sx(oj, spanX).toFixed(1) + " " + sy(ov).toFixed(1));
      }
      extra = '<path d="' + oPath.join(" ") + '" fill="none" stroke="#c93b4b" stroke-width="2" stroke-dasharray="4 3"/>';
    }
    return '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + tk + ' 30-day price chart">' +
      grid + extra +
      '<path d="' + path + '" fill="none" stroke="#16325c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<circle cx="' + sx(29, spanX).toFixed(1) + '" cy="' + sy(vals[29]).toFixed(1) + '" r="4.5" fill="#ffd83d" stroke="#16325c" stroke-width="2"/>' +
      '<text x="' + padL + '" y="' + (H - 6) + '" font-size="11" fill="#4f6780" font-family="ui-monospace,monospace">30d ago</text>' +
      '<text x="' + sx(29, spanX).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="11" fill="#16325c" font-weight="700" font-family="ui-monospace,monospace">Today</text>' +
    "</svg>";
  }

  function backOfficeStats(tk, day) {
    var hits = 0, arErrSum = 0, ofErrSum = 0;
    for (var i = 0; i < 30; i++) {
      var td = day - i;
      var trueVal = priceFactor(tk, td);
      var fPrev = forecast(xValue(tk, td - 1), 1);
      if (trueVal >= fPrev.lo && trueVal <= fPrev.hi) hits++;
      arErrSum += Math.abs(trueVal - fPrev.mid);
      var oPred = overfitNext(priceFactor(tk, td - 6), priceFactor(tk, td - 5), priceFactor(tk, td - 4), priceFactor(tk, td - 3), priceFactor(tk, td - 2), priceFactor(tk, td - 1));
      ofErrSum += Math.abs(trueVal - oPred);
    }
    var tomorrowOverfit = overfitNext(priceFactor(tk, day - 5), priceFactor(tk, day - 4), priceFactor(tk, day - 3), priceFactor(tk, day - 2), priceFactor(tk, day - 1), priceFactor(tk, day));
    var tomorrowSimple = forecast(xValue(tk, day), 1);
    return {
      hits: hits,
      arErr: arErrSum / 30,
      ofErr: ofErrSum / 30,
      tomorrowOverfit: tomorrowOverfit,
      tomorrowSimple: tomorrowSimple
    };
  }

  // Create #market dialog once.
  var dialog = document.createElement("dialog");
  dialog.className = "mkt";
  dialog.id = "market";
  dialog.setAttribute("aria-labelledby", "marketTitle");
  dialog.innerHTML =
    '<header class="mk-head">' +
      '<div class="mk-head-left"><span class="mk-kicker">05:00 AM · DAWN</span><h2 id="marketTitle">Fishnance</h2><span class="mk-purse"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#pos"/></svg><span id="mkPos">0</span></span><span class="mk-purse mk-purse-gems"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#gem"/></svg><span id="mkGems">0</span></span></div>' +
      '<div class="mk-head-actions"><button type="button" class="mk-close" id="mkClose" aria-label="Close Fishnance">Close</button></div>' +
    "</header>" +
    '<div class="mk-board" id="mkBoard" role="group" aria-label="Today ticker board"></div>' +
    '<nav class="mk-tabs" role="tablist" aria-label="Market sections">' +
      '<button type="button" class="mk-tab" role="tab" data-tab="stall" aria-selected="true">Stall</button>' +
      '<button type="button" class="mk-tab" role="tab" data-tab="auction" aria-selected="false">Ten Buyers<span class="mk-tab-badge" id="mkRoundBadge" hidden>LIVE</span></button>' +
      '<button type="button" class="mk-tab" role="tab" data-tab="exchange" aria-selected="false">Exchange</button>' +
      '<button type="button" class="mk-tab" role="tab" data-tab="office" aria-selected="false">Office</button>' +
      '<button type="button" class="mk-tab" role="tab" data-tab="tank" aria-selected="false">Tank</button>' +
      '<button type="button" class="mk-tab" role="tab" data-tab="jobs" aria-selected="false">Jobs</button>' +
      '<button type="button" class="mk-tab" role="tab" data-tab="rules" aria-selected="false">Rules</button>' +
      '<span class="mk-honest">Pretend money only. Honest work beside a free bank.</span>' +
    "</nav>" +
    '<div class="mk-body" id="mkBody">' +
      '<p class="mk-toast" id="mkToast" role="status" aria-live="polite"></p>' +
      '<div class="mk-till" id="mkTill" hidden><p></p><div><button type="button" data-till="debt">Pay debt</button><button type="button" data-till="diamonds">Get diamonds</button><button type="button" data-till="some">Choose</button></div></div>' +
      '<section class="mk-panel" id="mkTabStall"></section>' +
      '<section class="mk-panel" id="mkTabAuction" hidden></section>' +
      '<section class="mk-panel" id="mkTabExchange" hidden><div id="mkExchange"></div></section>' +
      '<section class="mk-panel" id="mkTabOffice" hidden></section>' +
      '<section class="mk-panel" id="mkTabRules" hidden></section>' +
      '<section class="mk-panel" id="mkTabTank" hidden></section>' +
      '<section class="mk-panel" id="mkTabJobs" hidden></section>' +
    "</div>";
  document.body.appendChild(dialog);

  var mkGems = dialog.querySelector("#mkGems");
  var mkPos = dialog.querySelector("#mkPos");
  var mkTill = dialog.querySelector("#mkTill");
  var mkBoard = dialog.querySelector("#mkBoard");
  var mkToast = dialog.querySelector("#mkToast");
  var mkRoundBadge = dialog.querySelector("#mkRoundBadge");
  var tabs = dialog.querySelectorAll(".mk-tab");
  var panels = {
    stall: dialog.querySelector("#mkTabStall"),
    auction: dialog.querySelector("#mkTabAuction"),
    exchange: dialog.querySelector("#mkTabExchange"),
    office: dialog.querySelector("#mkTabOffice"),
    rules: dialog.querySelector("#mkTabRules"), tank:dialog.querySelector("#mkTabTank"), jobs:dialog.querySelector("#mkTabJobs")
  };

  var curDay = localDay();
  var curSnap = daySnapshot(curDay);
  var selTicker = curSnap.biggest;
  var activeTab = "stall";
  var officeSheet = "economy";
  var invFilter = "ALL";
  var invQuery = "";
  var invLimit = 60;
  var crate = {};
  var lastRoundResult = null;
  var midnightTimer = 0;
  var opener = null;
  var saleLock = false;
  var autoBuyer10Timer = 0;

  function say(text) { mkToast.textContent = text || ""; }

  // Both balances, and the strip that says what the Poseidonia is worth today.
  function paintPurse() {
    var X = window.AnExchange, p = X ? X.held() : 0;
    mkGems.textContent = G.num(G.state.g);
    mkPos.textContent = G.num(p);
    mkTill.hidden = !p || (activeTab !== "stall" && (activeTab !== "auction" || !!ensureMarket().round));
    if (mkTill.hidden) return;
    var v = X.worth(p), owed = X.debt();
    mkTill.querySelector("p").innerHTML = "You hold <b>" + COIN + G.num(p) + "</b> Poseidonia. At " + X.rate().toFixed(2) + " today, that is <b>" + G.num(v) + "</b> diamonds" + (owed ? " or debt." : ".");
    mkTill.querySelector('[data-till="debt"]').hidden = !owed;
  }

  function updateMainBadges() {
    var liveSnap = daySnapshot(localDay());
    var badgeEl = document.getElementById("marketMove");
    if (badgeEl) {
      var tk = liveSnap.biggest;
      badgeEl.textContent = tk.charAt(0) + tk.slice(1).toLowerCase() + " " + fmtPct(liveSnap.moves[tk]);
    }
    var sellBtn = document.getElementById("albSellSpares");
    if (sellBtn) sellBtn.hidden = countTotalSpares() <= 0;
  }

  function scheduleMidnight() {
    clearTimeout(midnightTimer);
    if (!dialog.open) return;
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);
    midnightTimer = setTimeout(function () {
      if (!dialog.open) return;
      var m = ensureMarket();
      if (!m.round) {
        curDay = localDay();
        curSnap = daySnapshot(curDay);
        selTicker = curSnap.biggest;
        emitCue("flap");
        renderBoard(true);
        renderActive();
        say("New dawn prices posted.");
      }
      updateMainBadges();
      scheduleMidnight();
    }, Math.max(1000, next.getTime() - now.getTime()));
  }

  function renderBoard(flip) {
    paintPurse();
    mkBoard.innerHTML = TICKERS.map(function (tk) {
      var mv = curSnap.moves[tk];
      var cls = mv > 0.005 ? "is-up" : mv < -0.005 ? "is-down" : "is-flat";
      return (
        '<button type="button" class="mk-flap-btn' + (flip ? " is-flipping" : "") + '" data-tk="' + tk + '" aria-pressed="' + (selTicker === tk ? "true" : "false") + '">' +
          '<span class="mk-flap-top"><span>' + tk + '</span><span>x' + curSnap.factors[tk].toFixed(2) + '</span></span>' +
          '<span class="mk-flap-val"><span class="mk-chg ' + cls + '">' + fmtPct(mv) + "</span></span>" +
        "</button>"
      );
    }).join("") +
    '<div class="mk-board-meta">' +
      '<strong>Wanted: ' + curSnap.wanted.name + "</strong>" +
      '<span>x1.25 bonus (max x2.00)</span>' +
    "</div>";
  }

  function switchTab(nextTab) {
    if (nextTab !== activeTab) say("");
    if(activeTab==="tank"&&nextTab!=="tank"&&window.AnTank)AnTank.stop();
    activeTab = nextTab;
    emitCue("tab", { tab: nextTab });
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].setAttribute("aria-selected", tabs[i].getAttribute("data-tab") === nextTab ? "true" : "false");
    }
    for (var key in panels) panels[key].hidden = key !== nextTab;
    paintPurse();
    renderActive();
  }

  function availableSpares(id) {
    var own = G.state.own[id] || 0;
    return Math.max(0, own - 1);
  }

  function powerQuote(items, snap, mode, mult) { return P.price(items,snap,noiseOf,function(c){return unitPrice(c,snap.day,snap.factors,snap.wanted.idx);},G.state,mode,mult); }
  function crateTotals() {
    var count = 0, value = 0, items = [];
    for (var id in crate) {
      var qty = Math.min(crate[id], availableSpares(id));
      var c = G.by[id];
      if (qty <= 0 || !c || G.locked(id)) { delete crate[id]; continue; }
      var unit = unitPrice(c, curDay, curSnap.factors, curSnap.wanted.idx);
      count += qty;
      value += qty * unit;
      items.push({ id: id, qty: qty, unit: unit, c: c });
    }
    var quote = count ? powerQuote(items,curSnap) : {value:0,baseline:0,lines:[]}; var quick = count ? powerQuote(items,curSnap,"quick") : quote;
    return { count: count, value: quote.value, quick: quick.value, quote:quote, quickQuote:quick, items: items };
  }

  // A UR has a padlock in front of its plus and minus. They only show while it is open.
  function lockButton(c) {
    var shut = G.locked(c.id), name = c.t.replace(/"/g, "&quot;");
    return '<button type="button" class="mk-lock' + (shut ? "" : " is-open") + '" data-lock="' + c.id + '" aria-label="' + (shut ? "Unlock " : "Lock ") + name + '" title="' + (shut ? "Unlock to sell" : "Lock again") + '">' + G.padlock(!shut) + (shut ? "<span>Unlock</span>" : "") + "</button>";
  }

  function renderStall() {
    var m = ensureMarket();
    mkRoundBadge.hidden = !m.round;
    var tot = crateTotals();
    var ev = expectedPullReturn(curSnap);
    var hl = headlineFor(selTicker, curSnap);
    var allSpares = [];
    var qLow = invQuery.trim().toLowerCase();
    for (var i = 0; i < G.pool.length; i++) {
      var c = G.pool[i];
      var av = availableSpares(c.id);
      if (av <= 0) continue;
      var tk = tickerOf(c);
      if (invFilter !== "ALL" && invFilter !== tk) continue;
      if (qLow && c.t.toLowerCase().indexOf(qLow) < 0) continue;
      allSpares.push({ c: c, av: av, tk: tk, unit: unitPrice(c, curDay, curSnap.factors, curSnap.wanted.idx), packed: Math.min(crate[c.id] || 0, av) });
    }
    allSpares.sort(function (a, b) { return b.unit - a.unit || b.c.r - a.c.r || a.c.t.localeCompare(b.c.t); });
    var shown = allSpares.slice(0, invLimit);
    var totalAny = countTotalSpares();

    var invHtml = totalAny === 0 && !m.round
      ? '<div class="mk-empty"><h4>Empty stall. Honest pride.</h4><p>You keep one copy of every card. Pull some duplicates first, then bring them back at dawn.</p><button type="button" class="mk-btn mk-btn-gold" id="mkGoPull">Back to pulling</button></div>'
      : shown.length === 0
        ? '<div class="mk-empty"><h4>No spares match</h4><p>Clear your filter or search to pack other cards.</p></div>'
        : '<ul class="mk-inv-list">' + shown.map(function (it) {
            var isChar = it.tk === "CHAR";
            var framed = isChar ? " framed" : "";
            return (
              '<li class="mk-inv-row' + (it.packed > 0 ? " is-packed" : "") + '">' +
                '<span class="mk-inv-tier" data-r="' + it.c.r + '">' + G.tier[it.c.r] + "</span>" +
                '<div class="mk-inv-info"><strong>' + it.c.n + '</strong><small>' + it.av + framed + " spare" + (it.av === 1 ? "" : "s") + ", noise " + fmtPct(noiseOf(it.c) - 1) + (window.AnTune && AnTune.epoch(it.c.id, G.state) ? " " + AnTune.starSvg(AnTune.epoch(it.c.id, G.state), 11) : "") + "</small></div>" +
                '<span class="mk-inv-price">' + COIN + G.num(it.unit) + "</span>" +
                '<span class="mk-stepper">' + (it.c.r === 6 ? lockButton(it.c) : "") + (G.locked(it.c.id) ? "" :
                  '<button type="button" class="mk-step-btn" data-step="-1" data-id="' + it.c.id + '" aria-label="Remove one ' + it.c.t.replace(/"/g, "&quot;") + '"' + (it.packed <= 0 ? " disabled" : "") + '>-</button>' +
                  '<span class="mk-step-qty" aria-live="polite">' + it.packed + "</span>" +
                  '<button type="button" class="mk-step-btn" data-step="1" data-id="' + it.c.id + '" aria-label="Add one ' + it.c.t.replace(/"/g, "&quot;") + '"' + (it.packed >= it.av ? " disabled" : "") + '>+</button>') +
                "</span>" +
              "</li>"
            );
          }).join("") + "</ul>" +
          (allSpares.length > invLimit ? '<button type="button" class="mk-more-btn" id="mkMore">Show more (' + (allSpares.length - invLimit) + " remaining)</button>" : "");

    panels.stall.innerHTML =
      '<div class="mk-headline-bar">' +
        '<p><strong>' + selTicker + " · " + fmtPct(curSnap.moves[selTicker]) + "</strong>" + hl + "</p>" +
        '<span class="mk-return-pill">Avg pull return: ' + (ev.pct >= 0 ? "+" : "") + Math.round(ev.pct) + "% (" + ev.ev.toFixed(1) + " / 160) | With your powers: " + poweredReturn(curSnap).toFixed(1) + " / 160</span>" +
      "</div>" +
      '<div class="mk-stall-grid">' +
        '<div class="mk-paper">' +
          '<div class="mk-paper-head"><h3>Spare cards</h3><span class="mk-notice-small">One copy of every card always stays with you.</span></div>' +
          '<div class="mk-filter-row">' +
            '<input type="search" class="mk-search" id="mkSearch" value="' + invQuery.replace(/"/g, "&quot;") + '" placeholder="Search spares" aria-label="Search spare cards" autocomplete="off">' +
            ["ALL", "JOKE", "JUNK", "FISH", "CHAR"].map(function (tk) {
              return '<button type="button" class="mk-chip" data-f="' + tk + '" aria-pressed="' + (invFilter === tk ? "true" : "false") + '">' + tk + "</button>";
            }).join("") +
          "</div>" +
          '<div class="mk-pack-bar">' +
            '<button type="button" class="mk-btn mk-btn-aqua" id="mkPackLow"' + (m.round ? " disabled" : "") + ">Pack N-SR spares</button>" +
            '<button type="button" class="mk-btn" id="mkClearCrate"' + (tot.count === 0 ? " disabled" : "") + ">Empty crate</button>" +
          "</div>" +
          invHtml +
        "</div>" +
        '<aside class="mk-crate-box" aria-label="Crate on ice">' +
          '<div class="mk-crate-head"><h3>Crate on ice</h3><span>' + tot.count + " card" + (tot.count === 1 ? "" : "s") + "</span></div>" +
          '<p class="mk-marker-price">' + COIN + G.num(tot.value) + ' <small style="font-size:20px">Poseidonia</small></p>' +
          '<details class="earn-powers"><summary>Powers +' + (tot.quote.baseline?Math.round((tot.value/tot.quote.baseline-1)*100):0) + '%</summary><p>Without powers: ' + G.num(tot.quote.baseline) + '</p>' + tot.quote.lines.map(function(l){return '<p>'+P.bonusName(l.id)+': +'+G.num(l.amount)+'</p>';}).join('') + '</details>' +
          '<dl class="mk-crate-meta">' +
            '<div><dt>Quick sale (' + Math.round((P.n("ur-swordfish")||.9)*100) + '%)</dt><dd>' + G.num(tot.quick) + "</dd></div>" +
            '<div><dt>Ten buyers avg</dt><dd>up to 1.21x</dd></div>' +
          "</dl>" +
          '<div class="mk-crate-actions">' +
            '<button type="button" class="mk-btn mk-btn-gold" id="mkStartAuction"' + (tot.count === 0 || m.round ? " disabled" : "") + ">" + (m.round ? "Finish current auction first" : "Put on ice (10 buyers)") + "</button>" +
            '<button type="button" class="mk-btn mk-btn-ink" id="mkQuickSell"' + (tot.count === 0 || m.round ? " disabled" : "") + ">Quick sale (" + G.num(tot.quick) + ")</button>" +
          "</div>" +
          '<p class="mk-notice-small">Fishing for profit is not a strategy. It is a personality.</p>' +
          '<div class="mk-mini-chart">' + renderHistorySvg(selTicker, curDay, "") + "</div>" +
        "</aside>" +
      "</div>";

    var searchEl = panels.stall.querySelector("#mkSearch");
    if (searchEl) {
      searchEl.addEventListener("input", function () {
        invQuery = searchEl.value;
        invLimit = 60;
        var pos = searchEl.selectionStart;
        renderStall();
        var next = panels.stall.querySelector("#mkSearch");
        if (next) { next.focus({ preventScroll: true }); try { next.setSelectionRange(pos, pos); } catch (e) {} }
      });
      searchEl.addEventListener("keydown", function (e) { e.stopPropagation(); });
    }
  }

  // Atomic sale commit reading current state right before writing so double clicks or two tabs never pay twice.
  function commitSale(items, amount, extraMarketFn, quote) {
    if (saleLock) return false;
    saleLock = true;
    try {
      var latestRaw = null;
      try { latestRaw = JSON.parse(localStorage.getItem(window.AnStorage ? AnStorage.key : "an_gacha") || "null"); } catch (e) {}
      if (latestRaw && latestRaw.own && typeof latestRaw.own === "object") {
        // Re-check persisted counts so a second tab cannot spend the same spares twice.
        for (var vi = 0; vi < items.length; vi++) {
          var liveCnt = latestRaw.own[items[vi].id] || 0;
          if (liveCnt - 1 < items[vi].qty) {
            say("Another tab already updated those cards. Refreshed.");
            crate = {};
            renderBoard(false);
            renderActive();
            return false;
          }
        }
      }
      var totalSold = 0;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var owned = G.state.own[it.id] || 0;
        var take = Math.min(it.qty, Math.max(0, owned - 1));
        if (take <= 0) continue;
        G.state.own[it.id] = owned - take;
        totalSold += take;
      }
      if (totalSold <= 0) {
        say("No spares remained to sell.");
        return false;
      }
      var m = ensureMarket();
      if (quote) P.sale(items,quote,G.state,curDay); else P.income(amount);
      m.sold = (m.sold || 0) + totalSold;
      m.earned = (m.earned || 0) + amount;
      if (extraMarketFn) extraMarketFn(m);
      crate = {};
      items.forEach(function (it) { delete G.open[it.id]; });
      G.save();
      G.paint();
      if (window.AnExchange) AnExchange.refresh();
      paintPurse();
      updateMainBadges();
      // The strip with both uses of the money is at the top, which a phone has scrolled away from.
      panels.stall.parentNode.scrollTo({ top: 0, behavior: G.calm.matches ? "auto" : "smooth" });
      emitCue("pay", { amount: amount });
      return true;
    } finally {
      saleLock = false;
    }
  }

  function startAuction() {
    var m = ensureMarket();
    if (m.round) { switchTab("auction"); return; }
    var tot = crateTotals();
    if (tot.count === 0) return;
    var offers = [], shares = [], buyerOrder = [], quotes=[], asks=[];
    for (var i = 0; i < 10; i++) {
      var n = stdNormal(Math.random);
      var sh = 0.86 * Math.exp(0.25 * n - 0.03125);
      shares.push(sh);
      var q=powerQuote(tot.items,curSnap,i===0?"first":"auction",sh); quotes.push(q);offers.push(Math.max(1,q.value));asks.push(powerQuote(tot.items,curSnap,i===0?"first":"auction",sh*1.15));
      buyerOrder.push(i);
    }
    for (var s = buyerOrder.length - 1; s > 0; s--) {
      var j = Math.floor(Math.random() * (s + 1));
      var tmp = buyerOrder[s]; buyerOrder[s] = buyerOrder[j]; buyerOrder[j] = tmp;
    }
    m.round = {
      day: curDay,
      basePrice: tot.value,
      crate: tot.items.map(function (it) { return { id: it.id, qty: it.qty, unit: it.unit }; }),
      offers: offers, quotes:quotes, asks:asks,
      shares: shares,
      buyers: buyerOrder,
      idx: 0,
      askUsed: false,
      askChance: P.n("ur-anglerfish") || 0.5, askWin: Math.random() < (P.n("ur-anglerfish") || 0.5),
      decisions: []
    };
    lastRoundResult = null;
    G.save();
    mkRoundBadge.hidden = false;
    switchTab("auction");
    emitCue("buyer-in", { buyer: 1 });
    emitCue("offer", { offer: offers[0] });
  }

  function finalizeRound(round, soldIdx, soldAmount, insulted) {
    var base = round.basePrice;
    var bestOffer = Math.max.apply(null, round.offers);
    var bestIdx = round.offers.indexOf(bestOffer) + 1;
    var gotShare = soldAmount / base;
    var regret = Math.max(0, 1 - soldAmount / bestOffer);
    var allGood = round.decisions.every(function (d) { return d.good; });
    var goodLuck = gotShare >= 1.0;
    var quad = allGood ? (goodLuck ? 0 : 1) : (goodLuck ? 2 : 3);
    var ok = commitSale(round.crate, soldAmount, function (m) {
      m.rounds = (m.rounds || 0) + 1;
      m.regret = (m.regret || 0) + regret;
      if (regret < 0.0005) m.best = (m.best || 0) + 1;
      if (!round.recalled) m.calls[quad] = (m.calls[quad] || 0) + 1;
      m.got = (m.got || 0) + gotShare;
      m.got2 = (m.got2 || 0) + gotShare * gotShare;
      m.round = null;
    }, (function(){var ix=soldIdx-1,boost=soldAmount>round.offers[ix],q=(boost?round.asks:round.quotes);q=q&&q[ix]||powerQuote(round.crate,daySnapshot(round.day),soldIdx===1?"first":"auction",round.shares[ix]*(boost?1.15:1));return Object.assign({},q,{value:soldAmount});})());
    if (!ok) {
      // The cards of this round are gone, sold or reset elsewhere, so the round ends without a sale.
      ensureMarket().round = null;
      G.save();
      mkRoundBadge.hidden = true;
      switchTab("stall");
      say("Those cards are no longer spare. The round is over and nothing was sold.");
      return;
    }
    mkRoundBadge.hidden = true;
    emitCue("hammer");
    emitCue(regret < 0.0005 ? "no-regret" : "regret", { regret: regret });
    var fQuote = FISHERMAN_LINES[Math.floor(Math.random() * FISHERMAN_LINES.length)];
    if(round.quotes){var h=round.quotes[soldIdx-1].hits||[];if(h.length)fQuote+=" "+h.map(function(id){return P.table[id].name+" paid out.";}).join(" ");}if(round.recalled)fQuote+=" Recall used. No good or bad call recorded.";
    lastRoundResult = {
      offers: round.offers,
      buyers: round.buyers,
      soldIdx: soldIdx,
      soldAmount: soldAmount,
      basePrice: base,
      bestOffer: bestOffer,
      bestIdx: bestIdx,
      regret: regret,
      quad: quad,
      gotShare: gotShare,
      quote: fQuote,
      insulted: !!insulted, recalled:!!round.recalled
    };
    renderAuction();
    say(regret < 0.0005 ? "Best offer caught. Zero regret." : "Sold to buyer " + soldIdx + ". Best offer was buyer " + bestIdx + ".");
  }

  function waitValues(p) {
    var ready=[.86], used=[.86];
    for(var k=1;k<9;k++) {
      var a=0,b=0,w=0;
      for(var z=-6;z<6;z+=.01){var weight=Math.exp(-z*z/2),x=.86*Math.exp(.25*z-.03125);w+=weight;b+=weight*Math.max(x,used[k-1]);a+=weight*Math.max(x,ready[k-1],p*1.15*x+(1-p)*used[k-1]);}
      ready.push(a/w);used.push(b/w);
    }
    return {ready:ready.reverse(),used:used.reverse()};
  }
  var WAIT60=waitValues(.6);
  function choiceValues(round,idx) {var p=round.askChance||.5,t=p===.6?WAIT60:{ready:WAIT_ASK_READY,used:WAIT_ASK_USED},s=round.shares[idx];return {sell:s,wait:(round.askUsed?t.used:t.ready)[idx],ask:round.askUsed?-Infinity:p*1.15*s+(1-p)*t.used[idx]};}
  function recordChoice(round, idx, action) {
    if (idx >= 9) return;
    var s = round.shares[idx];
    var v=choiceValues(round,idx),vSell=v.sell,vWait=v.wait,vAsk=v.ask;
    var bestV = Math.max(vSell, vWait, vAsk);
    var chosenV = action === "sell" ? vSell : action === "wait" ? vWait : vAsk;
    round.decisions.push({ buyer: idx + 1, action: action, good: chosenV >= bestV - 0.02 });
  }

  function renderAuction(animClass) {
    clearTimeout(autoBuyer10Timer);
    var m = ensureMarket();
    var r = m.round;
    if (!r) {
      if (lastRoundResult) {
        var res = lastRoundResult;
        var quadLabels = [
          "Good call, good luck",
          "Good call, bad luck",
          "Bad call, good luck. Do not learn from this one.",
          "Bad call, bad luck"
        ];
        panels.auction.innerHTML =
          '<div class="mk-result' + (res.regret < 0.0005 ? " is-noregret" : "") + '">' +
            '<div class="mk-res-head"><h3>Sold for ' + COIN + G.num(res.soldAmount) + '</h3><span class="mk-regret-pill">Regret ' + Math.round(res.regret * 100) + "%</span></div>" +
            '<p style="margin:0;font-weight:800;">' + (res.regret < 0.0005 ? "You got the single best offer out of all ten buyers. Hang it on the dock wall." : "Best offer: buyer " + res.bestIdx + " (" + G.num(res.bestOffer) + "). You sold to buyer " + res.soldIdx + ". You will think about this tonight.") + "</p>" +
            '<div class="mk-offers-grid">' + res.offers.map(function (amt, i) {
              var cls = "mk-o-tile" + (i + 1 === res.soldIdx ? " is-sold" : "") + (i + 1 === res.bestIdx ? " is-best" : "");
              return '<div class="' + cls + '"><small>Buyer ' + (i + 1) + '</small><strong>' + G.num(amt) + '</strong><span>' + Math.round(amt / res.basePrice * 100) + "%</span></div>";
            }).join("") + "</div>" +
            '<div class="mk-stat-row">' +
              '<div class="mk-stat-card"><dt>Your share</dt><dd>' + (res.gotShare).toFixed(2) + "x</dd></div>" +
              '<div class="mk-stat-card"><dt>Decision check</dt><dd style="font-size:18px">' + (res.recalled?"Recall used. Not judged.":quadLabels[res.quad]) + "</dd></div>" +
            "</div>" +
            '<p class="mk-fisherman-quote"><strong>Old fisherman:</strong> ' + res.quote + "</p>" +
            '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="mk-btn mk-btn-gold" id="mkBackStall">Back to stall</button><button type="button" class="mk-btn" id="mkOpenOffice">See back office</button></div>' +
          "</div>";
        return;
      }
      panels.auction.innerHTML =
        '<div class="mk-paper"><div class="mk-empty"><h4>Ice is ready. Ten buyers are waiting outside.</h4><p>Pack spare cards at the stall and put them on the ice to start an auction round.</p><button type="button" class="mk-btn mk-btn-gold" id="mkBackStall">Go to stall</button></div></div>';
      return;
    }

    var idx = r.idx;
    var buyerIdx = r.buyers[idx];
    var buyer = BUYERS[buyerIdx % BUYERS.length];
    var offer = r.offers[idx];
    var isFinal = idx === 9;
    var crateCount = r.crate.reduce(function (a, b) { return a + b.qty; }, 0);
    var queueHtml = "";
    for (var qi = 0; qi < 10; qi++) {
      var qCls = "mk-q-dot" + (qi < idx ? " is-gone" : qi === idx ? " is-now" : "");
      queueHtml += '<span class="' + qCls + '">' + (qi + 1) + "</span>";
    }

    panels.auction.innerHTML =
      '<div class="mk-stage">' +
        '<div class="mk-stage-top"><strong>Buyer ' + (idx + 1) + ' / 10</strong><div class="mk-queue" aria-label="Buyer queue">' + queueHtml + "</div></div>" +
        '<div class="mk-auction-arena">' +
          '<div class="mk-buyer-spot">' +
            buyerSvg(buyerIdx, animClass === "is-insult" ? "insult" : "calm").replace('class="mk-buyer-svg"', 'class="mk-buyer-svg ' + (animClass || "is-in") + '"') +
            '<div class="mk-buyer-card"><strong>' + buyer.name + "</strong><p>" + buyer.line + "</p></div>" +
          "</div>" +
          '<div class="mk-offer-desk">' +
            '<div class="mk-offer-kicker"><span>Crate (' + crateCount + " cards)</span><span>Base " + G.num(r.basePrice) + "</span></div>" +
            '<p class="mk-offer-val">' + COIN + G.num(offer) + "</p>" +
            '<p class="mk-offer-sub">' + (isFinal ? "Final buyer. This offer is taken automatically." : "One offer for the whole crate. Walkers never come back.") + "</p>" +
            '<div class="mk-hammer-fx' + (animClass ? " is-slam" : "") + '"></div>' +
            '<div class="mk-offer-actions">' +
              '<button type="button" class="mk-btn mk-btn-gold" id="mkSellNow">' + (isFinal ? "Accept final offer" : "Sell for " + G.num(offer)) + "</button>" +
              (isFinal ? "" : '<button type="button" class="mk-btn mk-btn-aqua" id="mkAskMore"' + (r.askUsed ? " disabled" : "") + ">" + (r.askUsed ? "Ask used" : "Ask for more") + "</button>") +
              (isFinal ? "" : '<button type="button" class="mk-btn mk-btn-danger" id="mkLetWalk">Let walk</button>') +
              (P.has("early-stopping")&&idx>0&&!r.recalled?'<button type="button" class="mk-btn" id="mkRecall">Call back buyer</button>':"") +
              (P.has("ur-barracuda")&&!isFinal?'<small>'+(choiceValues(r,idx).sell>=choiceValues(r,idx).wait?"Sell looks better.":"Wait looks better.")+'</small>':"") +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";

    if (isFinal) {
      autoBuyer10Timer = setTimeout(function () {
        if (!dialog.open || !ensureMarket().round || ensureMarket().round.idx !== 9) return;
        finalizeRound(ensureMarket().round, 10, offer, false);
      }, G.calm.matches ? 400 : 1200);
    }
  }

  function renderOffice() {
    var m = ensureMarket();
    var sheetHtml = "";
    if (officeSheet === "team") { sheetHtml='<div class="mk-sheet"><h3>Your team</h3><div class="earn-team">'+P.rows.slice().sort(function(a,b){return Number(P.has(b[0]))-Number(P.has(a[0]));}).map(function(r){return '<article class="'+(P.has(r[0])?"":"earn-dim")+'"><strong>'+G.by[r[0]].n+'</strong><p>'+P.line(r[0],G.state)+'</p><small>'+(P.has(r[0])?G.num(P.state().earned[r[0]]||0)+" earned":"Not on your team yet")+'</small></article>';}).join("")+'</div></div>'; } else if (officeSheet === "economy") {
      sheetHtml = window.AnExchange ? AnExchange.economy(curSnap) : "";
    } else if (officeSheet === "tomorrow") {
      var st = backOfficeStats(selTicker, curDay);
      sheetHtml =
        '<div class="mk-sheet">' +
          "<h3>Tomorrow (" + selTicker + ")</h3>" +
          '<p class="mk-sheet-lead">A simple trend-fading forecast that only uses today and widens as uncertainty grows. High prices drift down; low prices drift up.</p>' +
          renderHistorySvg(selTicker, curDay, "tomorrow") +
          '<div class="mk-stat-row">' +
            '<div class="mk-stat-card"><dt>80% band track record</dt><dd>' + st.hits + " / 30 days</dd></div>" +
            '<div class="mk-stat-card"><dt>Tomorrow middle</dt><dd>x' + st.tomorrowSimple.mid.toFixed(2) + "</dd></div>" +
            '<div class="mk-stat-card"><dt>Tomorrow 80% range</dt><dd>' + st.tomorrowSimple.lo.toFixed(2) + " to " + st.tomorrowSimple.hi.toFixed(2) + "</dd></div>" +
          "</div>" +
        "</div>";
    } else if (officeSheet === "overfit") {
      var ost = backOfficeStats(selTicker, curDay);
      var ovPct = Math.round((ost.tomorrowOverfit - 1) * 100);
      sheetHtml =
        '<div class="mk-sheet">' +
          "<h3>Overfit &amp; Sons, est. yesterday.</h3>" +
          '<p class="mk-sheet-lead">Their curve hits all six past days with zero error, then launches into space on day seven.</p>' +
          renderHistorySvg(selTicker, curDay, "overfit") +
          '<div class="mk-stat-row">' +
            '<div class="mk-stat-card"><dt>Past 6-day error</dt><dd>0.00</dd></div>' +
            '<div class="mk-stat-card"><dt>Overfit &amp; Sons next-day miss</dt><dd>' + ost.ofErr.toFixed(2) + "</dd></div>" +
            '<div class="mk-stat-card"><dt>Simple forecast next-day miss</dt><dd>' + ost.arErr.toFixed(2) + "</dd></div>" +
            '<div class="mk-stat-card"><dt>Their forecast for tomorrow</dt><dd>' + selTicker + ": " + (ovPct > 0 ? "+" : "") + ovPct + "%</dd></div>" +
          "</div>" +
        "</div>";
    } else {
      var c = m.calls || [0, 0, 0, 0];
      var avgHtml = "";
      if (m.rounds >= 10) {
        var mean = m.got / m.rounds;
        var varRaw = Math.max(0, m.got2 / m.rounds - mean * mean);
        var sd = Math.sqrt(varRaw * (m.rounds / Math.max(1, m.rounds - 1)));
        var se = 1.96 * sd / Math.sqrt(m.rounds);
        var lo = mean - se, hi = mean + se;
        avgHtml =
          '<p class="mk-toast" style="margin-top:12px;">Average share: <strong>' + mean.toFixed(3) + "</strong> (95% interval: " + lo.toFixed(3) + " to " + hi.toFixed(3) + "). " +
          (lo <= 0.86 ? "Not yet distinguishable from a monkey with a hammer." : "Clear of the first-buyer baseline (0.86).") + "</p>";
      } else {
        avgHtml = '<p class="mk-notice-small" style="margin-top:12px;">Finish ' + (10 - (m.rounds || 0)) + " more auction rounds to see your average and 95% confidence interval.</p>";
      }
      sheetHtml =
        '<div class="mk-sheet">' +
          "<h3>Your decisions</h3>" +
          '<p class="mk-sheet-lead">Good decisions and good outcomes are separate columns. A lucky guess is still worth ignoring.</p>' +
          '<div class="mk-matrix">' +
            '<div class="mk-cell mk-cell-0"><strong>' + c[0] + "</strong><span>Good call, good luck</span><small>Best choices and at least 1.00x</small></div>" +
            '<div class="mk-cell mk-cell-1"><strong>' + c[1] + "</strong><span>Good call, bad luck</span><small>Best choices, harsh envelopes</small></div>" +
            '<div class="mk-cell mk-cell-2"><strong>' + c[2] + "</strong><span>Bad call, good luck</span><small>Do not learn from this one.</small></div>" +
            '<div class="mk-cell mk-cell-3"><strong>' + c[3] + "</strong><span>Bad call, bad luck</span><small>Honest feedback</small></div>" +
          "</div>" +
          avgHtml +
        "</div>";
    }
    panels.office.innerHTML =
      '<div class="mk-office">' +
        '<div class="mk-string-tabs">' +
          '<button type="button" class="mk-btn' + (officeSheet === "economy" ? " mk-btn-gold" : "") + '" data-sheet="economy">1. Your economy</button>' +
          '<button type="button" class="mk-btn' + (officeSheet === "tomorrow" ? " mk-btn-gold" : "") + '" data-sheet="tomorrow">2. Tomorrow</button>' +
          '<button type="button" class="mk-btn' + (officeSheet === "overfit" ? " mk-btn-gold" : "") + '" data-sheet="overfit">3. Overfit &amp; Sons</button>' +
          '<button type="button" class="mk-btn' + (officeSheet === "decisions" ? " mk-btn-gold" : "") + '" data-sheet="decisions">4. Your decisions</button>' +
          '<button type="button" class="mk-btn" data-sheet="team">Your team</button>' +
        "</div>" +
        sheetHtml +
      "</div>";
  }

  function renderRules() {
    var m = ensureMarket();
    var bars = [
      ["Take the first buyer", 0.86, false],
      ["Quick sale", 0.90, false],
      ["Look at 3, then beat them", 1.05, false],
      ["Perfect hindsight", 1.21, false]
    ];
    if (m.rounds >= 5) bars.push(["Your average (" + m.rounds + " rounds)", m.got / m.rounds, true]);
    panels.rules.innerHTML =
      '<div class="mk-sheet">' +
        "<h3>How Fishnance works</h3>" +
        '<p class="mk-sheet-lead">Every buyer uses the exact same independent formula: today crate value times 0.86 * exp(0.25 * n - 0.03125), with n standard normal. No buyer is luckier, and nothing reacts to how you play.</p>' +
        '<div class="mk-bench-list">' + bars.map(function (b) {
          var w = clamp((b[1] / 1.3) * 100, 5, 100).toFixed(1);
          return '<div class="mk-bench-row' + (b[2] ? " is-you" : "") + '"><span>' + b[0] + '</span><span class="mk-bench-track"><i class="mk-bench-fill" style="width:' + w + '%"></i></span><strong>' + b[1].toFixed(2) + "x</strong></div>";
        }).join("") + "</div>" +
        '<p class="mk-notice-small">Spare cards are paid in Poseidonia: ' + [1, 2, 3, 4, 5, 6].map(function (r) { return G.tier[r] + " " + BASE_PRICE[r]; }).join(", ") + ', times the price of the day and a little noise: up to ' + Math.round(NOISE * 100) + '% either way, drawn again every time the card comes out. One copy of every card always stays in your album. One fish species a day is Wanted at x1.25 (still capped at x2.00).</p>' +
        '<p class="mk-notice-small" style="margin-top:6px;">One Poseidonia is worth 2.00 to 3.00\u00a0diamonds, and the rate is new every day. It pays your debt at the bank or becomes diamonds, both at the same rate.</p>' +
        '<p class="mk-notice-small" style="margin-top:6px;">Ask for more works once per round (never on buyer 10): 50% chance of +15% and immediate sale, 50% chance they leave insulted. Lifetime sales: ' + G.num(m.sold || 0) + "\u00a0cards for " + G.num(m.earned || 0) + "\u00a0Poseidonia.</p>" +
      "</div>";
  }

  function renderActive() {
    if (activeTab === "stall") renderStall();
    else if (activeTab === "auction") renderAuction();
    else if (activeTab === "exchange") { if (window.AnExchange) AnExchange.refresh(); }
    else if (activeTab === "office") renderOffice();
    else if(activeTab==="tank")AnTank.render(panels.tank);
    else if(activeTab==="jobs")AnJobs.render(panels.jobs);
    else renderRules();
  }

  // Event delegation inside #market.
  dialog.addEventListener("click", function (e) {
    if (e.target === dialog) { close(); return; }
    var tkBtn = e.target.closest("[data-tk]");
    if (tkBtn) {
      selTicker = tkBtn.getAttribute("data-tk");
      emitCue("flap");
      renderBoard(true);
      renderActive();
      return;
    }
    var tabBtn = e.target.closest(".mk-tab[data-tab]");
    if (tabBtn) { switchTab(tabBtn.getAttribute("data-tab")); return; }
    var tillBtn = e.target.closest("[data-till]");
    if (tillBtn) {
      if (tillBtn.dataset.till === "some") switchTab("exchange");
      else AnExchange.swap(tillBtn.dataset.till, AnExchange.held(), tillBtn);
      return;
    }
    var sheetBtn = e.target.closest("[data-sheet]");
    if (sheetBtn) { officeSheet = sheetBtn.getAttribute("data-sheet"); renderOffice(); return; }
    var fBtn = e.target.closest(".mk-chip[data-f]");
    if (fBtn) { invFilter = fBtn.getAttribute("data-f"); invLimit = 60; renderStall(); return; }
    var lockBtn = e.target.closest("[data-lock]");
    if (lockBtn) {
      var lockId = lockBtn.getAttribute("data-lock");
      if (G.open[lockId]) { delete G.open[lockId]; delete crate[lockId]; say(G.by[lockId].t + " is locked again."); G.play("lock", 0.8); }
      else { G.open[lockId] = 1; say(G.by[lockId].t + " is unlocked. It locks itself again after the sale."); G.play("unlock", 0.85); }
      renderStall();
      var again = panels.stall.querySelector('[data-lock="' + lockId + '"]'); if (again) again.focus({ preventScroll: true });
      return;
    }
    var stepBtn = e.target.closest(".mk-step-btn[data-id]");
    if (stepBtn) {
      var id = stepBtn.getAttribute("data-id");
      var d = +stepBtn.getAttribute("data-step");
      var av = availableSpares(id);
      var next = clamp((crate[id] || 0) + d, 0, av);
      if (next > 0) crate[id] = next; else delete crate[id];
      emitCue("pack");
      renderStall();
      return;
    }
    if (e.target.id === "mkMore") { invLimit += 100; renderStall(); return; }
    if (e.target.id === "mkPackLow") {
      if (ensureMarket().round) return;
      for (var i = 0; i < G.pool.length; i++) {
        var c = G.pool[i];
        if (c.r <= 4) {
          var avail = availableSpares(c.id);
          if (avail > 0) crate[c.id] = avail;
        }
      }
      emitCue("pack");
      say("Packed all N to SR spare cards.");
      renderStall();
      return;
    }
    if (e.target.id === "mkClearCrate") { crate = {}; renderStall(); return; }
    if (e.target.id === "mkGoPull" || e.target.id === "mkClose") { close(); return; }
    if (e.target.id === "mkBackStall") { switchTab("stall"); return; }
    if (e.target.id === "mkOpenOffice") { officeSheet = "decisions"; switchTab("office"); return; }
    if (e.target.id === "mkQuickSell") {
      var tot = crateTotals();
      if (tot.count === 0 || ensureMarket().round) return;
      if (commitSale(tot.items, tot.quick, null, tot.quickQuote)) {
        say("Sold " + tot.count + " cards for " + G.num(tot.quick) + " Poseidonia.");
        renderStall();
      }
      return;
    }
    if (e.target.id === "mkStartAuction") { startAuction(); return; }
    if (e.target.id === "mkRecall") { var r=ensureMarket().round;if(r&&r.idx>0&&!r.recalled){r.recalled=true;finalizeRound(r,r.idx,r.offers[r.idx-1],false);}return; }
    if (e.target.id === "mkSellNow") {
      var r = ensureMarket().round;
      if (!r) return;
      recordChoice(r, r.idx, "sell");
      finalizeRound(r, r.idx + 1, r.offers[r.idx], false);
      return;
    }
    if (e.target.id === "mkLetWalk") {
      var rw = ensureMarket().round;
      if (!rw || rw.idx >= 9) return;
      recordChoice(rw, rw.idx, "wait");
      rw.idx++;
      G.save();
      emitCue("walk");
      emitCue("buyer-in", { buyer: rw.idx + 1 });
      emitCue("offer", { offer: rw.offers[rw.idx] });
      renderAuction("is-in");
      say("Buyer " + (rw.idx + 1) + " offers " + G.num(rw.offers[rw.idx]) + " Poseidonia.");
      return;
    }
    if (e.target.id === "mkAskMore") {
      var ra = ensureMarket().round;
      if (!ra || ra.askUsed || ra.idx >= 9) return;
      recordChoice(ra, ra.idx, "ask");
      ra.askUsed = true;
      if (ra.askWin) {
        var boosted = Math.max(1, ra.asks?ra.asks[ra.idx].value:Math.round(ra.offers[ra.idx] * 1.15));
        finalizeRound(ra, ra.idx + 1, boosted, false);
      } else {
        emitCue("insult");
        ra.idx++;
        G.save();
        renderAuction("is-insult");
        say("Buyer insulted and walked. Buyer " + (ra.idx + 1) + " offers " + G.num(ra.offers[ra.idx]) + " Poseidonia.");
        setTimeout(function () {
          if (dialog.open && activeTab === "auction" && ensureMarket().round) {
            emitCue("buyer-in", { buyer: ensureMarket().round.idx + 1 });
            emitCue("offer", { offer: ensureMarket().round.offers[ensureMarket().round.idx] });
            renderAuction("is-in");
          }
        }, G.calm.matches ? 80 : 400);
      }
    }
  });

  document.addEventListener("anexchange", function (e) {
    if (!dialog.open) return;
    var x = e.detail;
    paintPurse();
    if (activeTab !== "exchange") say(x.kind === "debt" ? (x.cleared ? "Paid in full. You owe the bank nothing." : G.num(x.value) + " of your debt is gone. " + G.num(AnExchange.debt()) + " left.") : "+" + G.num(x.value) + " diamonds for " + G.num(x.used) + " Poseidonia.");
  });
  dialog.addEventListener("cancel", function () {
    clearTimeout(midnightTimer);
    clearTimeout(autoBuyer10Timer);
  });
  dialog.addEventListener("close", function () {
    emitCue("close");
    if(window.AnTank)AnTank.stop();
    clearTimeout(midnightTimer);
    clearTimeout(autoBuyer10Timer);
    if (opener && opener.focus) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
  });

  function open(opts) {
    ensureMarket();
    if((Number(P.daily()) | Number(window.AnJobs && AnJobs.settle(G.state,localDay())))) { G.save(); G.paint(); }
    opener = document.activeElement;
    if (!ensureMarket().round) {
      curDay = localDay();
      curSnap = daySnapshot(curDay);
      selTicker = curSnap.biggest;
    }
    lastRoundResult = null;
    if (window.AnExchange) { AnExchange.refresh(); AnExchange.clearWords(); }
    if (!dialog.open) dialog.showModal();
    emitCue("open");
    emitCue("flap");
    renderBoard(true);
    switchTab((opts && opts.tab) || (ensureMarket().round ? "auction" : "stall"));
    say("");
    scheduleMidnight();
    dialog.querySelector("#mkClose").focus({ preventScroll: true });
  }

  function close() {
    clearTimeout(midnightTimer);
    clearTimeout(autoBuyer10Timer);
    if (dialog.open) dialog.close();
  }

  // Expose pure math helpers for tools/check.mjs and browser tests.
  window.AnMarket = {
    open: open,
    close: close,
    updateBadges: updateMainBadges,
    reset: function () { crate = {}; Object.keys(G.open).forEach(function (id) { delete G.open[id]; }); lastRoundResult = null; updateMainBadges(); },
    math: {
      BASE_PRICE: BASE_PRICE,
      NOISE: NOISE,
      TIER_SHARE: TIER_SHARE,
      TICKERS: TICKERS,
      localDay: localDay,
      zScore: zScore,
      xValue: xValue,
      factorFromX: factorFromX,
      priceFactor: priceFactor,
      forecast: forecast,
      overfitNext: overfitNext,
      daySnapshot: daySnapshot,
      expectedPullReturn: expectedPullReturn,
      poseidoniaRate: poseidoniaRate,
      poseidoniaForecast: poseidoniaForecast,
      chanceTodayWins: chanceTodayWins,
      gini: gini,
      unitPrice: unitPrice,
      WAIT_ASK_READY: WAIT_ASK_READY,
      WAIT_ASK_USED: WAIT_ASK_USED, waitValues:waitValues, tickerOf:tickerOf, noiseOf:noiseOf
    },
    headlines: HEADLINES, buyers:BUYERS, buyerSvg:buyerSvg,
    isOpen: function () { return dialog.open; }
  };

  updateMainBadges();
})();
