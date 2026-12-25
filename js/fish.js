// The 800 fish: 40 species with distinct silhouettes, markings, expressions, props, and 40 unique UR concepts.
(function () {
  "use strict";
  // name, length, height, tail, back fin, pattern, extra, back colour, belly colour, fin colour, UR name, UR line
  var S = [
    ["Carp", 210, 92, "fan", "long", "scales", "whisker", "#e8963c", "#fff0cf", "#d9702c", "Gradient Descent Carp", "Always swims downhill. Arrives eventually."],
    ["Salmon", 226, 78, "fork", "small", "spots", "", "#f0808a", "#ffe3df", "#c9566d", "Backpropagating Salmon", "Swims upstream to blame every layer."],
    ["Tuna", 230, 92, "moon", "spike", "none", "finlets", "#2f5f9e", "#dfeefa", "#f2c832", "Fine-Tuna", "Pretrained on the ocean. Adjusted on rice."],
    ["Anchovy", 190, 38, "fork", "small", "band", "", "#4d8f9e", "#e9f7f6", "#6fb3bd", "Attention Anchovy", "All you need, apparently."],
    ["Cod", 214, 80, "fan", "three", "spots", "beard", "#a99a5f", "#f7f1d8", "#8b7d45", "Autoencoder Cod", "Compressed to a stick, restored to a cod. Mostly."],
    ["Eel", 250, 40, "eel", "long", "none", "wave", "#5b6fae", "#dce2f6", "#43548c", "Recurrent Eel", "Remembers the start of itself. Vaguely."],
    ["Pufferfish", 168, 146, "fan", "small", "spots", "spikes", "#f1c24a", "#fffbe8", "#e39a2e", "Exploding Gradient Puffer", "Please clip."],
    ["Shark", 242, 88, "moon", "shark", "gills", "teeth", "#6d8aa6", "#eef6fb", "#58748f", "Loss Shark", "Lower is better. He never is."],
    ["Hammerhead", 236, 76, "moon", "shark", "gills", "hammer", "#7b8794", "#eef2f5", "#5f6b78", "Regularized Hammerhead", "Every weight looks like a nail."],
    ["Swordfish", 206, 70, "moon", "sail", "none", "sword", "#4565b5", "#e2ebfb", "#344e94", "Max Margin Swordfish", "Keeps everyone at the widest possible distance."],
    ["Stingray", 180, 120, "whip", "none", "spots", "wing", "#b08e6a", "#fbf1e4", "#94724f", "Vectorized Stingray", "No loops were used."],
    ["Manta Ray", 200, 126, "whip", "none", "none", "wing", "#38456e", "#e6eaf8", "#2a3557", "Tensor Manta", "Shape mismatch: expected ocean, got tank."],
    ["Clownfish", 180, 98, "fan", "long", "clown", "", "#ff8436", "#ffb06d", "#f26a1f", "Adversarial Clownfish", "Classified as a toaster. 99.7% sure."],
    ["Anglerfish", 180, 136, "fan", "small", "none", "lure", "#5a4a73", "#a593bd", "#453759", "Reinforcement Angler", "He follows the reward. He is also holding it."],
    ["Goldfish", 170, 102, "veil", "long", "scales", "", "#ff9f2e", "#ffe6ad", "#ff7f1f", "Context Window Goldfish", "Sorry, what was the question?"],
    ["Betta", 158, 72, "veil", "sail", "scales", "veilfin", "#4a62d8", "#8fa6ff", "#e0508c", "Zero-Shot Betta", "Had never seen a fight. Won it."],
    ["Catfish", 222, 80, "fork", "spike", "none", "whisker", "#7a7f78", "#eceee6", "#5f645e", "Generative Catfish", "This profile does not exist."],
    ["Sardine", 196, 46, "fork", "small", "dots", "", "#5a9bc7", "#f0f8fc", "#417fa9", "Mini-Batch Sardine", "Best processed thirty two at a time."],
    ["Mackerel", 220, 62, "fork", "two", "tiger", "finlets", "#2c8c8a", "#e4f6f1", "#1f6f70", "Cross-Validated Mackerel", "Checked five ways. Still a mackerel."],
    ["Trout", 214, 74, "fan", "small", "spots", "", "#8da35c", "#ffeccf", "#e58a5c", "Transformer Trout", "More than meets the lake."],
    ["Bass", 210, 92, "fan", "two", "band", "", "#5d8c56", "#eef6de", "#426c40", "Dropout Bass", "Dropped with probability 0.5."],
    ["Halibut", 204, 116, "fan", "long", "spots", "two-eyes", "#94805d", "#d8c8a4", "#77643f", "Flat Minimum Halibut", "Lies on the floor. Generalizes well."],
    ["Flounder", 184, 112, "fan", "long", "dots", "two-eyes", "#c2a56f", "#eddcb6", "#a5864f", "Underfitted Flounder", "Predicts the mean. Is the mean."],
    ["Seahorse", 0, 0, "horse", "none", "none", "horse", "#f5b63c", "#ffe9b0", "#e88f2b", "Convolutional Seahorse", "Looks at everything three by three."],
    ["Koi", 218, 86, "veil", "long", "koi", "whisker", "#fbfbfb", "#fff1ee", "#ff7d6d", "Overfitted Koi", "Memorized the pond."],
    ["Piranha", 172, 118, "fork", "small", "dots", "teeth", "#51708c", "#ff7a5e", "#e3503c", "Greedy Piranha", "Takes the best bite now. No lookahead."],
    ["Barracuda", 246, 50, "fork", "two", "tiger", "teeth", "#6f97a4", "#edf6f5", "#4d7582", "Bayes Optimal Barracuda", "Cannot be beaten. Mentions it often."],
    ["Tetra", 160, 58, "fork", "small", "neon", "", "#2bb7e3", "#f3fbff", "#f04b5f", "Neural Tetra", "Ten billion of them, and they started talking."],
    ["Guppy", 150, 48, "peacock", "small", "none", "", "#8bc7b0", "#eefaf2", "#f07fb0", "Distilled Guppy", "Learned everything from a bigger fish."],
    ["Perch", 198, 88, "fan", "spike", "stripes", "", "#9bab45", "#fbf5cf", "#ea6b3b", "Hyperparameter Perch", "Nobody knows why 0.0003 works."],
    ["Pike", 248, 58, "fork", "back", "spots", "teeth", "#73934f", "#f3f3cf", "#5a753b", "ReLU Pike", "Negative feelings are set to zero."],
    ["Sturgeon", 246, 58, "moon", "back", "plates", "whisker", "#6b7584", "#edf0f4", "#525b69", "Ensemble Sturgeon", "Several smaller fish in one long coat."],
    ["Herring", 200, 60, "fork", "small", "scales", "", "#e06262", "#ffe9e4", "#c24a4f", "Mislabeled Red Herring", "The label says cat."],
    ["Snapper", 200, 108, "fork", "spike", "scales", "", "#ef5f60", "#ffe0da", "#d63f49", "Softmax Snapper", "All his opinions add up to one."],
    ["Moonfish", 172, 156, "moon", "sail", "dots", "", "#7a8fe0", "#ffd2da", "#f0606c", "Latent Moonfish", "Lives mostly in dimension 512."],
    ["Sunfish", 156, 160, "stub", "tall", "none", "tall", "#93a9b8", "#eef4f7", "#7a92a2", "Big Data Sunfish", "Enormous. Nobody is sure what it is for."],
    ["Blobfish", 178, 122, "stub", "none", "none", "blob", "#f2a9a9", "#ffd9d3", "#e08d90", "Unsupervised Blobfish", "Formed a cluster. Is the cluster."],
    ["Lionfish", 176, 88, "fan", "quills", "stripes", "quills", "#c8574a", "#fff0e2", "#a63f3a", "Epsilon-Greedy Lionfish", "Mostly sensible. Sometimes, for science, not."],
    ["Flying Fish", 208, 54, "fork", "small", "none", "wings", "#3d7fd0", "#eef6ff", "#9fd3f5", "Learning Rate Flying Fish", "Set too high."],
    ["Coelacanth", 222, 96, "three", "two", "spots", "", "#46608a", "#a9bddb", "#36496b", "Perceptron Coelacanth", "Everyone thought it was extinct. Still linearly separable."]
  ];
  var M = [
    ["soggy", 4, "Soggy", "Wet, even by the standards of the sea."], ["sleepy", 4, "Sleepy", "Awake in spirit only."], ["confused", 4, "Confused", "Asked for directions. Was given water."],
    ["discount", 4, "Discount", "70% off. Nobody asks why."], ["burnt", 4, "Slightly Burnt", "It was on low heat. It was never on low heat."], ["suspicious", 4, "Suspicious", "It knows what you did last pull."],
    ["tiny", 4, "Tiny", "Actual size. We checked."], ["upside-down", 4, "Upside Down", "It says you are the one upside down."], ["invisible", 4, "Invisible", "You got one. Probably."], ["monday", 4, "Monday", "Do not talk to it before noon."],
    ["overworked", 4, "Overworked", "Per its last email, it is a fish."], ["caffeinated", 4, "Caffeinated", "Can hear colours. Has opinions on them."], ["intern", 4, "Unpaid Intern", "Three years of ocean experience required."],
    ["group-project", 4, "Group Project", "One of them did everything."], ["deadline", 4, "Deadline", "Due at 11:59. It is 11:58."], ["3am", 4, "3 A.M.", "Had a great idea. Will not remember it."],
    ["significant", 5, "Statistically Significant", "Special with 95% confidence."], ["bayesian", 5, "Bayesian", "Expected to be pulled. Has updated."], ["outlier", 5, "Outlier", "Removed from the school. Doing better than the school."]
  ];

  var INK = "#16325c";
  function mix(a, b, k) {
    var p = function (h, i) { return parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); }, o = "#", i;
    for (i = 0; i < 3; i++) o += Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, "0");
    return o;
  }
  function P(d, f, x) { return '<path d="' + d + '" fill="' + f + '"' + (x || "") + "/>"; }
  function txt(x, y, s, t, f, x2) {
    return '<text x="' + x + '" y="' + y + '" font-family="\'M PLUS 1p\',sans-serif" font-weight="800" font-size="' + s + '" text-anchor="middle" fill="' + (f || INK) + '" stroke="none"' + (x2 || "") + ">" + t + "</text>";
  }

  function eyes(x, y, r, look, iris) {
    var o = "", w = r * 0.92, k;
    if (look === "sleepy") {
      return P("M" + (x - r) + " " + y + "q" + r + " " + r * 0.95 + " " + 2 * r + " 0", "none", ' stroke="' + INK + '" stroke-width="4.5" stroke-linecap="round"') +
        P("M" + (x - r * 0.7) + " " + (y - r * 0.65) + "q" + r * 0.7 + " " + -r * 0.25 + " " + r * 1.4 + " 0", "none", ' stroke="' + INK + '" stroke-width="2.5" stroke-linecap="round" opacity=".55"');
    }
    if (look === "wide" || look === "jitter") {
      var pr = look === "jitter" ? r * 0.22 : r * 0.34;
      o = '<circle cx="' + x + '" cy="' + y + '" r="' + (r * 1.32) + '" fill="#fff" stroke="' + INK + '" stroke-width="4"/>' +
        '<circle cx="' + x + '" cy="' + y + '" r="' + (pr * 1.35) + '" fill="' + (iris || "#2f8fc4") + '" opacity=".55"/>' +
        '<circle cx="' + x + '" cy="' + y + '" r="' + pr + '" fill="' + INK + '"/>' +
        '<circle cx="' + (x - pr * 0.9) + '" cy="' + (y - r * 0.52) + '" r="' + (r * 0.24) + '" fill="#fff"/>';
      if (look === "jitter") o += P("M" + (x - r * 1.1) + " " + (y - r * 1.55) + "L" + (x + r * 0.9) + " " + (y - r * 1.75), "none", ' stroke="' + INK + '" stroke-width="3.2" stroke-linecap="round"');
      return o;
    }
    if (look === "anime") {
      return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + (r * 1.24) + '" ry="' + (r * 1.46) + '" fill="' + INK + '"/>' +
        '<ellipse cx="' + x + '" cy="' + (y + r * 0.24) + '" rx="' + (r * 0.98) + '" ry="' + (r * 1.08) + '" fill="#ff5fa8"/>' +
        '<ellipse cx="' + x + '" cy="' + (y + r * 0.68) + '" rx="' + (r * 0.72) + '" ry="' + (r * 0.56) + '" fill="#ffd0e8"/>' +
        '<circle cx="' + (x - r * 0.38) + '" cy="' + (y - r * 0.52) + '" r="' + (r * 0.44) + '" fill="#fff"/>' +
        '<circle cx="' + (x + r * 0.48) + '" cy="' + (y + r * 0.58) + '" r="' + (r * 0.22) + '" fill="#fff"/>' +
        P("M" + (x - r * 1.46) + " " + (y - r * 0.58) + "Q" + x + " " + (y - r * 2.2) + " " + (x + r * 1.46) + " " + (y - r * 0.76), "none", ' stroke="' + INK + '" stroke-width="' + (r * 0.38) + '" stroke-linecap="round"');
    }
    if (look === "tired" || look === "monday" || look === "overwork") {
      o += P("M" + (x - r * 0.95) + " " + (y + r * 1.25) + "q" + (r * 0.95) + " " + (r * 0.62) + " " + (r * 1.9) + " 0", "none", ' stroke="#5c5280" stroke-width="3.2" stroke-linecap="round"');
    }
    k = x - r * (look === "side" ? -0.4 : 0.2);
    o += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" stroke="' + INK + '" stroke-width="3.5"/>' +
      '<circle cx="' + k + '" cy="' + (y + r * 0.1) + '" r="' + (r * 0.62) + '" fill="' + (iris || "#2f8fc4") + '"/>' +
      '<circle cx="' + k + '" cy="' + (y + r * 0.04) + '" r="' + (r * 0.38) + '" fill="' + INK + '"/>' +
      '<circle cx="' + (k - r * 0.24) + '" cy="' + (y - r * 0.26) + '" r="' + (r * 0.22) + '" fill="#fff"/>';
    if (look === "side") {
      o += P("M" + (x - r * 1.05) + " " + (y - r * 0.22) + "L" + (x + r * 1.08) + " " + (y - r * 0.28) + "A" + r + " " + r + " 0 0 0 " + (x - r * 1.05) + " " + (y - r * 0.22) + "Z", INK);
    } else if (look === "tired" || look === "monday" || look === "overwork") {
      o += P("M" + (x - w) + " " + (y - r * 0.28) + "A" + r + " " + r + " 0 0 1 " + (x + w) + " " + (y - r * 0.28) + "Z", INK);
      if (look === "monday") o += P("M" + (x - r * 1.15) + " " + (y - r * 0.9) + "L" + (x + r * 0.9) + " " + (y - r * 1.3), "none", ' stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"');
    } else {
      o += P("M" + (x - r * 1.06) + " " + (y - r * 0.38) + "Q" + (x - r * 0.1) + " " + (y - r * 1.44) + " " + (x + r * 1.16) + " " + (y - r * 0.3), "none", ' stroke="' + INK + '" stroke-width="' + (r * 0.32) + '" stroke-linecap="round"');
    }
    return o;
  }

  function mouth(x0, cy, L, look, kind) {
    var w = Math.max(12, L * 0.085);
    if (kind === "teeth") {
      return P("M" + (x0 + 4) + " " + (cy + 8) + "l" + (L * 0.16) + " 6l-5 8l-6 -7l-6 7l-6 -7l-5 5z", "#fff", ' stroke-width="2.8"');
    }
    if (look === "sleepy" || look === "deadline") {
      return '<ellipse cx="' + (x0 + 18) + '" cy="' + (cy + 11) + '" rx="5.5" ry="' + (look === "deadline" ? 6.5 : 4.5) + '" fill="' + INK + '" stroke="none"/>';
    }
    if (look === "monday" || look === "overwork") {
      return P("M" + (x0 + 6) + " " + (cy + 15) + "Q" + (x0 + 6 + w * 0.5) + " " + (cy + 8) + " " + (x0 + 6 + w) + " " + (cy + 16), "none", ' stroke-width="3.2"');
    }
    if (look === "side") {
      return P("M" + (x0 + 7) + " " + (cy + 12) + "L" + (x0 + 7 + w * 1.1) + " " + (cy + 9), "none", ' stroke-width="3.2"');
    }
    if (look === "jitter") {
      return P("M" + (x0 + 5) + " " + (cy + 10) + "l5 4l5 -4l5 4l5 -3", "none", ' stroke-width="3"');
    }
    return P("M" + (x0 + 6) + " " + (cy + 7) + "q" + (w * 0.5) + " 7 " + w + " 1", "none", ' stroke-width="3.2"');
  }

  // Species-specific silhouette paths.
  function speciesPath(name, x0, x1, cy, L, H) {
    var mid = (x0 + x1) / 2;
    if (name === "Shark") {
      return "M" + (x0 - 8) + " " + (cy + 2) + "C" + (x0 + 18) + " " + (cy - H * 1.25) + " " + (mid + 12) + " " + (cy - H * 1.28) + " " + x1 + " " + (cy - 10) +
        "L" + x1 + " " + (cy + 10) + "C" + (mid + 24) + " " + (cy + H * 0.72) + " " + (x0 + 38) + " " + (cy + H * 1.08) + " " + (x0 + 10) + " " + (cy + 14) + "Z";
    }
    if (name === "Hammerhead") {
      return "M" + (x0 + 8) + " " + (cy - 12) + "C" + (x0 + 40) + " " + (cy - H * 1.2) + " " + (mid + 16) + " " + (cy - H * 1.2) + " " + x1 + " " + (cy - 9) +
        "L" + x1 + " " + (cy + 9) + "C" + (mid + 20) + " " + (cy + H * 0.7) + " " + (x0 + 46) + " " + (cy + H * 0.95) + " " + (x0 + 8) + " " + (cy + 14) + "Z";
    }
    if (name === "Swordfish") {
      return "M" + x0 + " " + cy + "C" + (x0 + 26) + " " + (cy - H * 1.05) + " " + (mid + 20) + " " + (cy - H * 0.9) + " " + x1 + " " + (cy - 8) +
        "L" + x1 + " " + (cy + 8) + "C" + (mid + 20) + " " + (cy + H * 0.8) + " " + (x0 + 26) + " " + (cy + H * 0.95) + " " + x0 + " " + cy + "Z";
    }
    if (name === "Pike" || name === "Barracuda") {
      return "M" + (x0 - 12) + " " + (cy - 3) + "L" + (x0 + 34) + " " + (cy - H * 0.92) + "C" + (mid + 26) + " " + (cy - H * 0.98) + " " + (x1 - 18) + " " + (cy - H * 0.88) + " " + x1 + " " + (cy - 8) +
        "L" + x1 + " " + (cy + 8) + "C" + (x1 - 18) + " " + (cy + H * 0.86) + " " + (mid + 20) + " " + (cy + H * 0.96) + " " + (x0 + 32) + " " + (cy + H * 0.96) + "L" + (x0 - 18) + " " + (cy + 10) + "Z";
    }
    if (name === "Anglerfish") {
      return "M" + (x0 + 8) + " " + (cy + 26) + "C" + (x0 - 16) + " " + (cy - H * 0.95) + " " + (x0 + L * 0.42) + " " + (cy - H * 1.25) + " " + x1 + " " + (cy - 10) +
        "L" + x1 + " " + (cy + 12) + "C" + (x0 + L * 0.46) + " " + (cy + H * 1.15) + " " + (x0 - 4) + " " + (cy + H * 1.05) + " " + (x0 + 8) + " " + (cy + 26) + "Z";
    }
    if (name === "Blobfish") {
      return "M" + (x0 - 4) + " " + (cy + 18) + "C" + (x0 - 10) + " " + (cy - H * 1.05) + " " + (x0 + L * 0.48) + " " + (cy - H * 1.15) + " " + x1 + " " + (cy + 4) +
        "L" + x1 + " " + (cy + 22) + "C" + (x0 + L * 0.62) + " " + (cy + H * 1.15) + " " + (x0 + L * 0.16) + " " + (cy + H * 1.18) + " " + (x0 - 4) + " " + (cy + 18) + "Z";
    }
    if (name === "Sturgeon") {
      return "M" + (x0 - 18) + " " + (cy - 6) + "L" + (x0 + 36) + " " + (cy - H * 1.12) + "C" + (mid + 34) + " " + (cy - H * 1.05) + " " + (x1 - 10) + " " + (cy - H * 0.72) + " " + x1 + " " + (cy - 7) +
        "L" + x1 + " " + (cy + 7) + "C" + (mid + 28) + " " + (cy + H * 0.85) + " " + (x0 + 30) + " " + (cy + H * 0.95) + " " + (x0 + 4) + " " + (cy + 12) + "Z";
    }
    if (name === "Piranha") {
      return "M" + (x0 + 2) + " " + (cy + 4) + "C" + (x0 + 18) + " " + (cy - H * 1.38) + " " + (x0 + L * 0.56) + " " + (cy - H * 1.28) + " " + x1 + " " + (cy - 8) +
        "L" + x1 + " " + (cy + 8) + "C" + (x0 + L * 0.52) + " " + (cy + H * 1.38) + " " + (x0 + 14) + " " + (cy + H * 1.36) + " " + (x0 - 4) + " " + (cy + 20) + "Z";
    }
    if (name === "Catfish") {
      return "M" + (x0 - 6) + " " + (cy + 8) + "C" + (x0 + 10) + " " + (cy - H * 0.72) + " " + (x0 + 62) + " " + (cy - H * 1.18) + " " + x1 + " " + (cy - 8) +
        "L" + x1 + " " + (cy + 8) + "C" + (x0 + L * 0.45) + " " + (cy + H * 1.05) + " " + (x0 + 10) + " " + (cy + H * 1.02) + " " + (x0 - 6) + " " + (cy + 8) + "Z";
    }
    if (name === "Sunfish") {
      return "M" + (x0 + 8) + " " + cy + "C" + (x0 + 22) + " " + (cy - H * 1.15) + " " + (x1 - 24) + " " + (cy - H * 1.2) + " " + x1 + " " + (cy - H * 0.52) +
        "Q" + (x1 + 14) + " " + (cy - H * 0.25) + " " + x1 + " " + cy +
        "Q" + (x1 + 14) + " " + (cy + H * 0.25) + " " + x1 + " " + (cy + H * 0.52) +
        "C" + (x1 - 24) + " " + (cy + H * 1.2) + " " + (x0 + 22) + " " + (cy + H * 1.15) + " " + (x0 + 8) + " " + cy + "Z";
    }
    if (name === "Halibut" || name === "Flounder") {
      return "M" + (x0 + 2) + " " + cy + "Q" + (mid - 14) + " " + (cy - H * 1.48) + " " + x1 + " " + (cy - 9) +
        "L" + x1 + " " + (cy + 9) + "Q" + (mid - 14) + " " + (cy + H * 1.48) + " " + (x0 + 2) + " " + cy + "Z";
    }
    return "M" + x0 + " " + cy + "C" + (x0 + L * 0.08) + " " + (cy - H * 1.32) + " " + (x0 + L * 0.5) + " " + (cy - H * 1.4) + " " + x1 + " " + (cy - 6) +
      "L" + x1 + " " + (cy + 6) + "C" + (x0 + L * 0.5) + " " + (cy + H * 1.4) + " " + (x0 + L * 0.08) + " " + (cy + H * 1.32) + " " + x0 + " " + cy + "Z";
  }

  // Unique visual concept for each of the 40 UR fish derived from its name.
  var UR_IDEA = {
    0: function () { return P("M22 214Q120 144 278 242M22 246Q120 176 278 274M22 182Q120 112 278 210", "none", ' stroke="#16325c" stroke-width="2.5" opacity=".3"') + P("M196 58L254 114M254 114l-24 -2M254 114l-2 -24", "none", ' stroke="#e85f2c" stroke-width="5" stroke-linecap="round"'); },
    1: function () { return P("M244 82L186 82M186 82l14 -10M186 82l14 10M244 232L186 232M186 232l14 -10M186 232l14 10", "none", ' stroke="#e8457a" stroke-width="4" stroke-dasharray="7 5" stroke-linecap="round"') + '<circle cx="256" cy="82" r="7" fill="#7fe7ff" stroke="' + INK + '" stroke-width="2.5"/><circle cx="256" cy="232" r="7" fill="#ff8fd0" stroke="' + INK + '" stroke-width="2.5"/>'; },
    2: function () { return '<rect x="116" y="232" width="68" height="24" rx="10" fill="#fff" stroke="' + INK + '" stroke-width="3.5"/>' + P("M126 244H174", "none", ' stroke="#f2c832" stroke-width="5"') + '<circle cx="164" cy="244" r="7" fill="#16325c"/>' + P("M238 42v42m0 -18q16 0 16 -24m-32 0q0 24 16 24", "none", ' stroke="#16325c" stroke-width="4" stroke-linecap="round"'); },
    3: function () { return '<rect x="198" y="48" width="66" height="30" rx="6" fill="#ffe48a" stroke="' + INK + '" stroke-width="3"/>' + txt(231, 69, 15, "FISH") + P("M56 76Q116 32 196 58M92 104Q144 58 196 64M132 126Q166 86 196 72", "none", ' stroke="#ff6fa8" stroke-width="2.5" stroke-dasharray="5 4"') + [[56, 76], [92, 104], [132, 126]].map(function (q) { return '<ellipse cx="' + q[0] + '" cy="' + q[1] + '" rx="12" ry="8" fill="#fff" stroke="' + INK + '" stroke-width="2.5"/><circle cx="' + (q[0] + 4) + '" cy="' + q[1] + '" r="3.5" fill="#1698e8"/>'; }).join(""); },
    4: function () { return P("M38 78L116 122V190L38 234Z", "#7fe7ff", ' opacity=".35" stroke="' + INK + '" stroke-width="3"') + P("M262 78L184 122V190L262 234Z", "#b49bff", ' opacity=".35" stroke="' + INK + '" stroke-width="3"') + '<rect x="116" y="126" width="68" height="60" rx="6" fill="none" stroke="' + INK + '" stroke-width="3" stroke-dasharray="6 4"/>'; },
    5: function () { return P("M238 118C276 80 244 36 146 42C70 46 48 80 68 110", "none", ' stroke="#7b5ce6" stroke-width="5" stroke-linecap="round"') + P("M68 110l-4 -18M68 110l18 -2", "none", ' stroke="#7b5ce6" stroke-width="5" stroke-linecap="round"') + txt(150, 34, 15, "h(t-1)"); },
    6: function () { return P("M238 18L252 46L278 30L260 58L288 68L256 78L270 104L240 86L224 112L220 80L192 84L216 62L198 38L228 50Z", "#ff5f7e", ' stroke="' + INK + '" stroke-width="3"') + txt(240, 72, 16, "INF!", "#fff"); },
    7: function () { return P("M24 226L78 230L132 238L186 248L242 262L276 268", "none", ' stroke="#e0315f" stroke-width="5" stroke-linecap="round"') + '<circle cx="272" cy="267" r="6" fill="#e0315f" stroke="#fff" stroke-width="2"/>' + txt(232, 240, 14, "loss"); },
    8: function () { return P("M42 236H258M42 260H258M92 214V278M150 214V278M208 214V278", "none", ' stroke="#16325c" stroke-width="2" opacity=".35"') + txt(150, 254, 19, "L2 = 0.01"); },
    9: function () { return P("M26 76L278 44M26 246L278 214", "none", ' stroke="#1698e8" stroke-width="4" stroke-dasharray="10 6"') + P("M148 64L148 230", "none", ' stroke="#1698e8" stroke-width="2" opacity=".4"'); },
    10: function () { return P("M36 52H112M112 52l-12 -8M112 52l-12 8M188 52H264M264 52l-12 -8M264 52l-12 8M36 266H112M112 266l-12 -8M112 266l-12 8M188 266H264M264 266l-12 -8M264 266l-12 8", "none", ' stroke="#1698e8" stroke-width="4" stroke-linecap="round"'); },
    11: function () { return P("M24 34H84M24 34V94M276 34H216M276 34V94M24 276H84M24 276V216M276 276H216M276 276V216", "none", ' stroke="#7b5ce6" stroke-width="5"') + txt(150, 274, 15, "[batch, H, W, 3]"); },
    12: function () { return '<rect x="28" y="68" width="242" height="174" rx="4" fill="none" stroke="#e0315f" stroke-width="4" stroke-dasharray="10 6"/><rect x="28" y="242" width="144" height="26" rx="3" fill="#e0315f"/>' + txt(100, 260, 15, "toaster 99.7%", "#fff"); },
    13: function () { return '<circle cx="46" cy="90" r="19" fill="#ffe14a" stroke="' + INK + '" stroke-width="3.5"/>' + txt(46, 96, 16, "+1"); },
    14: function () { return '<rect x="24" y="68" width="136" height="166" rx="8" fill="none" stroke="#1698e8" stroke-width="4" stroke-dasharray="9 6"/>' + txt(92, 256, 14, "window: 128") + txt(232, 74, 24, "?", "#e8457a"); },
    15: function () { return P("M126 32L138 56L150 26L162 56L174 32L168 62H132Z", "#ffd84d", ' stroke="' + INK + '" stroke-width="3"') + '<rect x="104" y="264" width="92" height="24" rx="4" fill="#16325c"/>' + txt(150, 281, 14, "0 SHOTS", "#fff"); },
    16: function () { return '<g stroke="none" opacity=".7"><rect x="220" y="128" width="14" height="14" fill="#c7d8e6"/><rect x="234" y="142" width="14" height="14" fill="#9fb8cc"/><rect x="248" y="128" width="14" height="14" fill="#d9e7f0"/></g><rect x="190" y="216" width="76" height="26" rx="4" fill="#e0315f" transform="rotate(-8 228 229)"/>' + txt(228, 235, 14, "FAKE?", "#fff", ' transform="rotate(-8 228 229)"'); },
    17: function () { return '<g opacity=".45" fill="#4f8fc4" stroke="' + INK + '" stroke-width="2">' + [[218, 60], [250, 74], [226, 244]].map(function (q) { return '<ellipse cx="' + q[0] + '" cy="' + q[1] + '" rx="20" ry="7"/><path d="M' + (q[0] + 18) + " " + q[1] + 'l10 -7v14z"/>'; }).join("") + "</g>" + txt(150, 272, 15, "batch = 32"); },
    18: function () { return [0, 1, 2, 3, 4].map(function (j) { return '<rect x="' + (48 + j * 42) + '" y="246" width="36" height="16" rx="3" fill="' + (j === 2 ? "#ffd84d" : "#7fd8f0") + '" stroke="' + INK + '" stroke-width="2.5"/>'; }).join("") + txt(150, 238, 13, "5-fold CV"); },
    19: function () { return P("M118 118L142 156L122 194M170 116L186 154L168 190M118 156H226", "none", ' stroke="#16325c" stroke-width="2.6" opacity=".5"') + '<circle cx="142" cy="156" r="3" fill="#fff" stroke="' + INK + '" stroke-width="1.5"/><circle cx="186" cy="154" r="3" fill="#fff" stroke="' + INK + '" stroke-width="1.5"/>'; },
    20: function () { return '<g fill="#edf6fb" stroke="' + INK + '" stroke-width="2.5" stroke-dasharray="4 3"><rect x="132" y="130" width="16" height="16" rx="2"/><rect x="166" y="148" width="16" height="16" rx="2"/><rect x="148" y="168" width="14" height="14" rx="2"/></g>'; },
    21: function () { return P("M20 200C34 268 78 272 150 272C222 272 266 268 280 200", "none", ' stroke="#1fa888" stroke-width="5" stroke-linecap="round"'); },
    22: function () { return P("M20 156H280", "none", ' stroke="#e0315f" stroke-width="4" stroke-dasharray="10 6"') + '<rect x="218" y="78" width="58" height="22" rx="4" fill="#e0315f"/>' + txt(247, 94, 13, "mean", "#fff"); },
    23: function () { return '<g transform="translate(26 116)"><rect width="60" height="60" fill="#eef9ff" stroke="' + INK + '" stroke-width="3"/><path d="M20 0V60M40 0V60M0 20H60M0 40H60" stroke="' + INK + '" stroke-width="2.5"/></g>' + txt(56, 200, 14, "3x3"); },
    24: function () { return P("M36 96L54 68L72 118L94 58L116 112L140 50L164 108L188 54L214 114L240 66L260 98", "none", ' stroke="#e0315f" stroke-width="3.5" stroke-linejoin="round"'); },
    25: function () { return '<circle cx="38" cy="184" r="14" fill="#ffd84d" stroke="' + INK + '" stroke-width="3"/>' + txt(38, 189, 12, "99") + P("M56 176l16 -6", "none", ' stroke="#e0315f" stroke-width="3.5"'); },
    26: function () { return P("M226 30L256 30L252 62Q241 74 230 62Z", "#ffd84d", ' stroke="' + INK + '" stroke-width="3"') + P("M241 68v12m-12 0h24", "none", ' stroke="' + INK + '" stroke-width="3.5"'); },
    27: function () { return P("M44 64L112 96M44 64L78 134M112 96L190 70M190 70L248 118", "none", ' stroke="#1698e8" stroke-width="2.5" opacity=".7"') + [[44, 64], [112, 96], [190, 70], [248, 118]].map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="6" fill="#7fe7ff" stroke="' + INK + '" stroke-width="2.5"/>'; }).join(""); },
    28: function () { return P("M28 112C54 44 186 44 244 112L284 72V188L244 148C186 218 54 218 28 112Z", "none", ' stroke="#1698e8" stroke-width="3" stroke-dasharray="8 6" opacity=".38"'); },
    29: function () { return P("M52 246H248", "none", ' stroke="' + INK + '" stroke-width="4" stroke-linecap="round"') + '<circle cx="118" cy="246" r="9" fill="#ffd84d" stroke="' + INK + '" stroke-width="3"/>' + txt(150, 274, 14, "lr = 0.0003"); },
    30: function () { return P("M34 252H150L256 184", "none", ' stroke="#e0315f" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"') + txt(216, 250, 16, "ReLU"); },
    31: function () { return P("M74 134L118 118H204L214 196H92L74 166Z", "#c4a373", ' stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"') + P("M118 118L134 148L148 118M156 118L166 196", "none", ' stroke="' + INK + '" stroke-width="3"') + P("M92 162H208", "none", ' stroke="#8c6b3f" stroke-width="6"') + '<circle cx="150" cy="144" r="3" fill="' + INK + '"/><circle cx="150" cy="178" r="3" fill="' + INK + '"/>' + txt(150, 240, 14, "3 fish in a coat"); },
    32: function () { return '<g transform="rotate(-12 224 232)"><path d="M188 214H256V250H188L174 232Z" fill="#ffe14d" stroke="' + INK + '" stroke-width="3.5"/>' + txt(222, 238, 18, "cat") + "</g>"; },
    33: function () { return [[54, 18, "#2fb5dd"], [54 + 22, 128, "#ff6f91"], [54 + 154, 46, "#ffd84d"]].map(function (b, j) { return '<rect x="' + (48 + j * 70) + '" y="256" width="' + (j === 1 ? 74 : j === 0 ? 52 : 44) + '" height="16" rx="3" fill="' + b[2] + '" stroke="' + INK + '" stroke-width="2.5"/>'; }).join("") + txt(150, 248, 13, "sum = 1.0"); },
    34: function () { return '<ellipse cx="150" cy="156" rx="126" ry="38" fill="none" stroke="#7b5ce6" stroke-width="3" transform="rotate(-18 150 156)" opacity=".65"/><ellipse cx="150" cy="156" rx="126" ry="38" fill="none" stroke="#1698e8" stroke-width="3" transform="rotate(24 150 156)" opacity=".65"/>' + txt(248, 266, 14, "d=512"); },
    35: function () { return '<g fill="#7fe7ff" stroke="' + INK + '" stroke-width="2.5"><ellipse cx="250" cy="210" rx="22" ry="8"/><path d="M228 210v22a22 8 0 0 0 44 0v-22"/><path d="M228 232v22a22 8 0 0 0 44 0v-22"/></g>'; },
    36: function () { return '<ellipse cx="150" cy="160" rx="116" ry="74" fill="none" stroke="#e8457a" stroke-width="3.5" stroke-dasharray="8 6"/>' + '<circle cx="48" cy="126" r="5" fill="#7fe7ff"/><circle cx="256" cy="196" r="5" fill="#ffd84d"/>'; },
    37: function () { return '<circle cx="246" cy="60" r="20" fill="#ffe14a" stroke="' + INK + '" stroke-width="3.5"/>' + txt(246, 66, 16, "?"); },
    38: function () { return P("M22 254L68 186L104 234L162 96L210 174L266 24", "none", ' stroke="#e0315f" stroke-width="4" stroke-dasharray="7 5"'); },
    39: function () { return P("M48 258L252 46", "none", ' stroke="#16325c" stroke-width="4" stroke-dasharray="9 6"') + '<circle cx="62" cy="86" r="8" fill="#1698e8" stroke="' + INK + '" stroke-width="2.5"/><circle cx="238" cy="214" r="8" fill="#ff5f8f" stroke="' + INK + '" stroke-width="2.5"/>'; }
  };

  function body(s, sIdx, look, ur, idKey) {
    var id = "f-" + idKey;
    var L = s[1], H = s[2] / 2, c1 = s[7], c2 = s[8], c3 = s[9], cy = 156;
    var x0 = 150 - L / 2 - (s[6] === "sword" ? -14 : 4);
    var x1 = x0 + L * 0.79;
    var xe = x0 + L * 0.19;
    var r = Math.max(8, Math.min(17, H * 0.25));
    var o = "", i, k, x, a;
    var iris = mix(c3, INK, 0.12), deep = mix(c1, INK, 0.22), low = mix(c2, "#6f93d6", 0.3);
    var finTip = mix(c3, "#ffffff", 0.34), finLow = mix(c3, INK, 0.18), ray = mix(c3, INK, 0.5), dark = mix(c1, INK, 0.38);
    var line = ' stroke="' + INK + '" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"';
    var fin = "url(#" + id + "f)";
    var g = "", r2 = "", qn = 0;
    var defs = '<defs><linearGradient id="' + id + 'b" x2="0" y2="1"><stop offset=".16" stop-color="' + deep + '"/><stop offset=".16" stop-color="' + c1 + '"/><stop offset=".64" stop-color="' + c1 + '"/><stop offset=".64" stop-color="' + c2 + '"/></linearGradient><linearGradient id="' + id + 'f" x2="1" y2="1"><stop stop-color="' + c3 + '"/><stop offset="1" stop-color="' + finTip + '"/></linearGradient>' +
      (ur ? '<linearGradient id="' + id + 'u" x2="1" y2="1"><stop stop-color="#7fe7ff"/><stop offset=".3" stop-color="#b49bff"/><stop offset=".6" stop-color="#ff8fd0"/><stop offset="1" stop-color="#ffe48a"/></linearGradient>' : "");
    if (ur) { fin = "url(#" + id + "u)"; finLow = "#8f7bf0"; ray = "#ffffff"; }

    function within(d, what) { var q = id + "c" + (++qn); return '<clipPath id="' + q + '"><path d="' + d + '"/></clipPath><g clip-path="url(#' + q + ')" stroke="none">' + what + "</g>"; }
    function finned(d, fx, fy, R, from, to, n) {
      var rp = "", an, j;
      for (j = 0; j < n; j++) { an = (from + (to - from) * j / (n - 1)) * Math.PI / 180; rp += "M" + (fx + Math.cos(an) * R * 0.2) + " " + (fy + Math.sin(an) * R * 0.2) + "L" + (fx + Math.cos(an) * R) + " " + (fy + Math.sin(an) * R); }
      return P(d, fin, ' stroke="none"') + within(d, '<circle cx="' + fx + '" cy="' + fy + '" r="' + (R * 0.42) + '" fill="' + finLow + '" opacity=".75"/>' + P(rp, "none", ' stroke="' + ray + '" stroke-width="2.2" stroke-linecap="round" opacity=".58"')) + P(d, "none");
    }

    if (s[6] === "horse") {
      var B = "M118 70C140 40 190 48 196 88C200 112 186 124 184 142C206 160 204 214 172 234C150 248 150 272 172 270C186 268 186 252 176 252C190 240 204 262 190 278C168 298 122 280 134 242C142 220 158 206 146 184C132 160 142 140 140 122L84 118C76 104 80 96 88 94Z";
      return defs + "</defs><g" + line + ">" + finned("M186 146C222 140 228 176 198 188Z", 184, 168, 46, -50, 40, 7) + P(B, low, ' stroke="none"') + within(B, P(B, c2, ' transform="translate(5 -3)"') + P(B, c1, ' transform="translate(17 -5)"') + P("M196 60C214 96 194 124 200 146C218 176 208 222 176 240L230 250V50Z", deep) + P("M140 150q28 10 60 -2M146 166q30 10 62 -2M150 182q30 10 60 0M150 198q28 10 58 2M144 214q28 12 54 6M138 230q22 12 44 8M136 246q14 8 26 2M140 262q10 0 18 -6", "none", ' stroke="' + dark + '" stroke-width="3.2" opacity=".7"')) + P(B, "none") + finned("M146 48L150 24L164 42L178 24L184 52Q165 42 146 48Z", 165, 62, 42, -140, -40, 7) + P("M92 100L134 104M84 118l5 -11M150 116q12 6 26 0", "none", ' stroke-width="3"') + "</g>" + eyes(142, 86, 13, look, iris);
    }

    var b = s[6] === "wave"
      ? "M" + x0 + " 150C" + (x0 + 14) + " 124 " + (x0 + 50) + " 124 " + (x0 + 74) + " 146S" + (x0 + 128) + " 186 " + (x0 + 160) + " 150S" + (x0 + 222) + " 106 " + (x0 + 250) + " 126C" + (x0 + 222) + " 132 " + (x0 + 206) + " 158 " + (x0 + 182) + " 178S" + (x0 + 108) + " 204 " + (x0 + 74) + " 182S" + (x0 + 22) + " 178 " + x0 + " 150Z"
      : speciesPath(s[0], x0, x1, cy, L, H);

    defs += '<clipPath id="' + id + 'c"><path d="' + b + '"/></clipPath></defs>';
    var t = Math.min(300 - x1 - 6, L * 0.27 + 12), th = Math.max(34, H * 0.85);
    var T = {
      fork: "M" + x1 + " " + cy + "Q" + (x1 + t * 0.5) + " " + (cy - th * 0.4) + " " + (x1 + t) + " " + (cy - th * 1.15) + "Q" + (x1 + t * 0.72) + " " + cy + " " + (x1 + t) + " " + (cy + th * 1.15) + "Q" + (x1 + t * 0.5) + " " + (cy + th * 0.4) + " " + x1 + " " + cy + "Z",
      moon: "M" + x1 + " " + cy + "Q" + (x1 + t * 0.35) + " " + (cy - th * 0.7) + " " + (x1 + t) + " " + (cy - th * 1.4) + "Q" + (x1 + t * 0.42) + " " + cy + " " + (x1 + t * 0.9) + " " + (cy + th * 1.3) + "Q" + (x1 + t * 0.35) + " " + (cy + th * 0.6) + " " + x1 + " " + cy + "Z",
      fan: "M" + x1 + " " + cy + "L" + (x1 + t * 0.8) + " " + (cy - th) + "Q" + (x1 + t * 1.1) + " " + cy + " " + (x1 + t * 0.8) + " " + (cy + th) + "Z",
      veil: "M" + (x1 - 4) + " " + cy + "C" + (x1 + t * 0.4) + " " + (cy - 96) + " " + (x1 + t * 1.05) + " " + (cy - 92) + " " + (x1 + t) + " " + (cy - 52) + "C" + (x1 + t * 0.8) + " " + (cy - 26) + " " + (x1 + t * 1.1) + " " + (cy - 4) + " " + (x1 + t * 0.92) + " " + (cy + 22) + "C" + (x1 + t * 1.15) + " " + (cy + 60) + " " + (x1 + t * 0.9) + " " + (cy + 112) + " " + (x1 + t * 0.55) + " " + (cy + 104) + "C" + (x1 + t * 0.5) + " " + (cy + 60) + " " + (x1 + t * 0.2) + " " + (cy + 30) + " " + (x1 - 4) + " " + cy + "Z",
      peacock: "M" + x1 + " " + cy + "C" + (x1 + 10) + " " + (cy - 90) + " " + (x1 + 90) + " " + (cy - 80) + " " + (x1 + 88) + " " + cy + "C" + (x1 + 90) + " " + (cy + 80) + " " + (x1 + 10) + " " + (cy + 90) + " " + x1 + " " + cy + "Z",
      whip: "M" + (x1 - 6) + " " + (cy - 5) + "Q" + (x1 + 40) + " " + (cy + 26) + " 290 " + (cy - 40) + "Q" + (x1 + 44) + " " + (cy + 40) + " " + (x1 - 6) + " " + (cy + 6) + "Z",
      stub: s[0] === "Sunfish" ? "" : s[0] === "Blobfish" ? "M" + (x1 - 8) + " " + (cy + 2) + "L" + (x1 + 18) + " " + (cy - 10) + "Q" + (x1 + 26) + " " + (cy + 12) + " " + (x1 + 16) + " " + (cy + 28) + "L" + (x1 - 8) + " " + (cy + 22) + "Z" : "M" + (x1 - 8) + " " + (cy - H * 0.54) + "Q" + (x1 + 26) + " " + cy + " " + (x1 - 8) + " " + (cy + H * 0.54) + "Z",
      three: "M" + x1 + " " + cy + "Q" + (x1 + 10) + " " + (cy - 46) + " " + (x1 + 38) + " " + (cy - 40) + "L" + (x1 + 32) + " " + (cy - 12) + "L" + (x1 + 58) + " " + cy + "L" + (x1 + 32) + " " + (cy + 12) + "L" + (x1 + 38) + " " + (cy + 40) + "Q" + (x1 + 10) + " " + (cy + 46) + " " + x1 + " " + cy + "Z",
      eel: ""
    }[s[3]] || "";

    var top = function (k) { return cy - H * (1 - Math.pow(Math.abs(k - 0.4) / 0.62, 2.2)) + 5; };
    var X = function (k) { return x0 + L * 0.79 * k; };
    var D = function (a, z, h, lean) { return "M" + X(a) + " " + top(a) + "Q" + X((a + z) / 2 - 0.08) + " " + (top(a) - h) + " " + X(z + (lean || 0.06)) + " " + (top(z) - h * 0.72) + "Q" + X(z - 0.02) + " " + (top(z) - h * 0.2) + " " + X(z) + " " + (top(z) + 4) + "Z"; };
    var back = s[6] === "wave" ? "" : {
      small: D(0.42, 0.66, 30), long: D(0.24, 0.86, 34), spike: D(0.26, 0.58, 46) + D(0.62, 0.86, 22),
      shark: "M" + X(0.32) + " " + top(0.32) + "Q" + X(0.46) + " " + (top(0.38) - 68) + " " + X(0.66) + " " + (top(0.48) - 62) + "Q" + X(0.54) + " " + (top(0.48) - 24) + " " + X(0.64) + " " + (top(0.64) + 5) + "Z",
      sail: s[0] === "Swordfish" ? "M" + X(0.24) + " " + (top(0.24) + 6) + "C" + X(0.32) + " " + (cy - H - 84) + " " + X(0.68) + " " + (cy - H - 68) + " " + X(0.48) + " " + (top(0.48) + 4) + "Z" : D(0.2, 0.8, 78, 0.02),
      two: D(0.26, 0.48, 34) + D(0.58, 0.86, 26), three: D(0.2, 0.38, 28) + D(0.44, 0.62, 26) + D(0.68, 0.88, 22),
      back: D(0.72, 0.94, 30), tall: "M" + X(0.6) + " " + top(0.6) + "L" + X(0.86) + " " + (cy - H - 56) + "L" + X(0.98) + " " + (cy - H * 0.4) + "Z",
      none: "", quills: ""
    }[s[4]] || "";

    o += "<g" + line + ">";
    // Flatfish dorsal and ventral fringe running continuously along body edges.
    if (s[0] === "Halibut" || s[0] === "Flounder") {
      o += finned("M" + (x0 + 28) + " " + (cy - 18) + "Q" + ((x0 + x1) / 2 - 14) + " " + (cy - H * 1.72) + " " + (x1 - 8) + " " + (cy - 18) + "Z", (x0 + x1) / 2, cy - H * 0.9, 100, -140, -40, 11);
      o += finned("M" + (x0 + 28) + " " + (cy + 18) + "Q" + ((x0 + x1) / 2 - 14) + " " + (cy + H * 1.72) + " " + (x1 - 8) + " " + (cy + 18) + "Z", (x0 + x1) / 2, cy + H * 0.9, 100, 40, 140, 11);
    }
    if (s[6] === "wave") {
      // Continuous fin attached cleanly along the curved eel back.
      o += P("M" + (x0 + 52) + " 136C" + (x0 + 96) + " 118 " + (x0 + 132) + " 148 " + (x0 + 162) + " 124S" + (x0 + 224) + " 90 " + (x0 + 250) + " 126C" + (x0 + 222) + " 132 " + (x0 + 206) + " 158 " + (x0 + 182) + " 178S" + (x0 + 108) + " 204 " + (x0 + 74) + " 182Z", fin, ' stroke-width="3.5"');
    }
    if (s[6] === "wing") {
      var W = "M" + (x0 + 10) + " " + cy + "C" + (x0 + 40) + " " + (cy - 50) + " 96 40 160 44C168 90 200 130 " + (x1 + 4) + " " + cy + "C200 190 178 232 170 262C104 262 " + (x0 + 40) + " " + (cy + 50) + " " + (x0 + 10) + " " + cy + "Z";
      for (i = 0; i < 9; i++) { k = (i - 4) / 4; g += "M" + (x0 + 74) + " " + (cy + k * 22) + "Q" + (x0 + 98 + (1 - Math.abs(k)) * 20) + " " + (cy + k * 62) + " " + (164 + (1 - Math.abs(k)) * 40) + " " + (cy + k * 112); }
      o += P(T, c1) + P(W, deep, ' stroke="none"') + within(W, P(W, c1, ' transform="translate(-9 -5)"') + P(g, "none", ' stroke="' + dark + '" stroke-width="3" opacity=".45"') + '<ellipse cx="' + (x0 + 82) + '" cy="' + cy + '" rx="66" ry="29" fill="' + mix(c1, c2, 0.28) + '"/>');
      if (s[5] === "spots") o += within(W, [[120, 92, 8], [146, 72, 10], [160, 104, 7], [128, 226, 8], [154, 236, 10], [164, 206, 7]].map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + q[2] + '" fill="' + dark + '"/><circle cx="' + (q[0] - 1.5) + '" cy="' + (q[1] - 1.5) + '" r="' + (q[2] * 0.5) + '" fill="' + mix(c1, c2, 0.7) + '"/>'; }).join(""));
      o += P(W, "none") + P("M" + (x0 + 12) + " " + (cy - 6) + "l-18 -14M" + (x0 + 12) + " " + (cy + 6) + "l-18 14", "none") + P("M" + (x0 + 72) + " " + (cy - 12) + "q-5 5 -1 9M" + (x0 + 82) + " " + (cy - 14) + "q-5 6 -1 11M" + (x0 + 92) + " " + (cy - 15) + "q-5 6 -1 12", "none", ' stroke-width="3"');
      return defs + o + "</g>" + eyes(x0 + 48, cy - 16, 10, look, iris) + eyes(x0 + 48, cy + 18, 10, look, iris);
    }

    if (s[4] === "quills") {
      for (i = 0; i < 9; i++) {
        o += P("M" + X(0.18 + i * 0.08) + " " + (top(0.18 + i * 0.08) + 4) + "l" + (i * 5 - 8) + " " + (-66 + Math.abs(i - 4) * 5), "none", ' stroke="' + INK + '" stroke-width="9"') +
          P("M" + X(0.18 + i * 0.08) + " " + (top(0.18 + i * 0.08) + 4) + "l" + (i * 5 - 8) + " " + (-66 + Math.abs(i - 4) * 5), "none", ' stroke="' + (i % 2 ? "#ffe8cc" : "#d65a47") + '" stroke-width="4" stroke-dasharray="10 8"');
      }
    }
    if (T) o += finned(T, x1 - (s[3] === "stub" ? 30 : 8), cy, t * 1.25 + 34, -78, 78, s[5] === "gills" ? 7 : 12);
    if (s[3] === "peacock") o += within(T, [[34, -44], [62, -26], [70, 4], [60, 34], [32, 48], [38, -8], [36, 20]].map(function (q) { return '<circle cx="' + (x1 + q[0]) + '" cy="' + (cy + q[1]) + '" r="9.5" fill="#2f5fd0"/><circle cx="' + (x1 + q[0]) + '" cy="' + (cy + q[1]) + '" r="5" fill="#ffd84d"/><circle cx="' + (x1 + q[0]) + '" cy="' + (cy + q[1]) + '" r="2.2" fill="' + INK + '"/>'; }).join(""));
    if (back && s[0] !== "Halibut" && s[0] !== "Flounder") {
      g = "M" + X(0.12) + " " + (top(0.12) + 4); for (k = 0.18; k <= 1; k += 0.07) g += "L" + X(k) + " " + (top(k) + 4);
      r2 = ""; for (k = 0.2; k < 1.02; k += s[4] === "shark" ? 0.12 : 0.05) r2 += "M" + X(k) + " " + (top(k) - 4) + "l15 -110";
      o += P(back, fin, ' stroke="none"') + within(back, P(g, "none", ' stroke="' + finLow + '" stroke-width="' + (s[4] === "sail" ? 40 : 24) + '" opacity=".75"') + P(r2, "none", ' stroke="' + ray + '" stroke-width="2.2" opacity="' + (s[4] === "shark" ? ".25" : ".6") + '"')) + P(back, "none");
    }
    if (s[6] === "tall") o += finned("M" + X(0.6) + " " + (cy + H * 0.8) + "L" + X(0.86) + " " + (cy + H + 56) + "L" + X(0.98) + " " + (cy + H * 0.4) + "Z", X(0.72), cy + H * 0.5, H + 40, 60, 100, 7);
    if (s[6] === "wings") o += finned("M" + X(0.34) + " " + (cy - 6) + "C" + X(0.36) + " 70 " + X(0.7) + " 42 " + X(1.02) + " 56C" + X(0.94) + " 96 " + X(0.72) + " 130 " + X(0.52) + " " + cy + "Z", X(0.42), cy + 4, 170, -100, -10, 13);
    if (s[6] === "veilfin") o += finned("M" + X(0.4) + " " + (cy + H * 0.7) + "C" + X(0.4) + " " + (cy + 110) + " " + X(0.9) + " " + (cy + 120) + " " + X(1.02) + " " + (cy + 78) + "C" + X(0.96) + " " + (cy + 48) + " " + X(0.92) + " " + (cy + 28) + " " + X(0.88) + " " + (cy + 8) + "Z", X(0.5), cy + H * 0.4, 130, 20, 110, 13);
    else if (["wave", "tall", "blob"].indexOf(s[6]) < 0 && s[0] !== "Halibut" && s[0] !== "Flounder") {
      // Paired lower pelvic and rear anal fins for anatomical silhouette.
      o += finned("M" + X(0.38) + " " + (cy + H * 0.78) + "Q" + X(0.44) + " " + (cy + H + 26) + " " + X(0.56) + " " + (cy + H + 12) + "Q" + X(0.52) + " " + (cy + H * 0.72) + " " + X(0.5) + " " + (cy + H * 0.62) + "Z", X(0.42), cy + H * 0.6, 56, 25, 95, 5);
      o += finned("M" + X(0.68) + " " + (cy + H * 0.66) + "Q" + X(0.76) + " " + (cy + H + 22) + " " + X(0.9) + " " + (cy + H * 0.85) + "Z", X(0.74), cy + H * 0.56, 54, 15, 85, 5);
    }
    if (s[6] === "spikes") for (i = 0; i < 20; i++) { k = i / 20 * Math.PI * 2; o += P("M" + (x0 + L * 0.4 + Math.cos(k) * L * 0.36) + " " + (cy + Math.sin(k) * H * 0.88) + "l" + (Math.cos(k) * 20) + " " + (Math.sin(k) * 20), "none"); }
    if (s[6] === "sword") o += P("M" + (x0 + 8) + " " + (cy - 7) + "L" + (x0 - 66) + " " + (cy - 2) + "L" + (x0 + 8) + " " + (cy + 7) + "Z", mix(c1, "#ffffff", 0.3));
    if (s[6] === "finlets") for (i = 0; i < 4; i++) o += P("M" + X(0.76 + i * 0.06) + " " + (cy - 24 + i * 5) + "l9 -10l3 13zM" + X(0.76 + i * 0.06) + " " + (cy + 24 - i * 5) + "l9 10l3 -13z", "#f2c832", ' stroke-width="2.5"');
    if (s[6] === "lure") o += P("M" + X(0.32) + " " + (cy - H * 0.86) + "C" + X(0.24) + " 34 " + X(0.02) + " 30 " + (x0 - 8) + " 84", "none") + '<circle cx="' + (x0 - 8) + '" cy="92" r="24" fill="#fff6a8" opacity=".45" stroke="none"/><circle cx="' + (x0 - 8) + '" cy="92" r="11" fill="#fff27a"/>';
    var ham = "";
    if (s[6] === "hammer") {
      ham = '<path d="M' + (x0 - 16) + " " + (cy - 48) + "C" + (x0 - 16) + " " + (cy - 62) + " " + (x0 + 28) + " " + (cy - 58) + " " + (x0 + 28) + " " + (cy - 36) + "L" + (x0 + 20) + " " + (cy + 36) + "C" + (x0 + 20) + " " + (cy + 58) + " " + (x0 - 16) + " " + (cy + 62) + " " + (x0 - 16) + " " + (cy + 48) + 'Z" fill="' + c1 + '"/>' +
        P("M" + (x0 + 16) + " " + (cy - 38) + "v76", "none", ' stroke="' + deep + '" stroke-width="8"') +
        P("M" + (x0 - 4) + " " + (cy - 18) + "v36", "none", ' stroke="' + mix(c1, "#ffffff", 0.45) + '" stroke-width="4"');
    }
    o += "</g>";

    var p = P(b, low) + '<g clip-path="url(#' + id + 'c)">' + P(b, c2, ' transform="translate(-3 ' + (-H * 0.24) + ')"');
    if (s[6] === "wave") p += P(b, c1, ' transform="translate(0 -15)"') + P(b, deep, ' transform="translate(0 -37)"');
    else p += P("M" + (x0 - 22) + " " + (cy + 2) + "C" + X(0.2) + " " + (cy + H * 0.1) + " " + X(0.3) + " " + (cy + H * 0.48) + " " + X(0.48) + " " + (cy + H * 0.28) + "S" + X(0.78) + " " + (cy + H * 0.02) + " " + (x1 + 22) + " " + (cy + 5) + "V-20H" + (x0 - 22) + "Z", c1) + P("M" + X(0.1) + " " + (cy - H * 0.62) + "C" + X(0.3) + " " + (cy - H * 0.92) + " " + X(0.62) + " " + (cy - H * 0.86) + " " + (x1 + 8) + " " + (cy - 3) + "V-20H" + x0 + "Z", deep);

    // Real animal species markings.
    if (s[0] === "Trout") {
      p += P("M" + x0 + " " + (cy - 4) + "Q" + X(0.5) + " " + (cy - 10) + " " + x1 + " " + cy + "v10H" + x0 + "Z", "#ff7f9d", ' opacity=".7"');
      for (i = 0; i < 6; i++) p += '<ellipse cx="' + X(0.36 + i * 0.1) + '" cy="' + cy + '" rx="7" ry="' + (H * 0.44) + '" fill="' + dark + '" opacity=".42"/>';
    } else if (s[0] === "Mackerel") {
      var zz = "M" + X(0.28) + " " + (cy - H * 0.9);
      for (i = 0; i < 12; i++) zz += "L" + X(0.3 + i * 0.06) + " " + (cy - H * (i % 2 ? 0.18 : 0.82));
      p += P(zz, "none", ' stroke="' + dark + '" stroke-width="5" stroke-linejoin="round" opacity=".76"');
    } else if (s[0] === "Bass") {
      p += P("M" + X(0.3) + " " + (cy - 2) + "H" + X(0.95), "none", ' stroke="' + dark + '" stroke-width="10" stroke-dasharray="14 8" opacity=".68"');
    } else if (s[0] === "Perch") {
      for (i = 0; i < 6; i++) p += P("M" + X(0.32 + i * 0.11) + " " + (cy - H) + "l10 0l-3 " + (H * 1.45) + "l-10 0z", "#404d1f", ' opacity=".6"');
    } else if (s[0] === "Lionfish") {
      for (i = 0; i < 7; i++) p += P("M" + X(0.2 + i * 0.11) + " " + (cy - H - 4) + "l8 0l-2 " + (H * 2.1) + "l-8 0z", i % 2 ? "#fff4e6" : "#7a2c26", ' opacity=".78"');
    } else if (s[0] === "Coelacanth") {
      for (i = 0; i < 14; i++) p += '<circle cx="' + X(0.34 + (i * 0.618 % 0.6)) + '" cy="' + (cy - H * 0.7 + (i * 0.37 % 1.3) * H) + '" r="4.2" fill="#e6f2ff" opacity=".8"/>';
    } else if (s[5] === "scales" || s[5] === "koi") {
      g = ""; r2 = "";
      for (i = 0; i < 9; i++) for (k = 0; k < 8; k++) { x = X(0.36) + k * 17 + (i % 2) * 8.5; a = cy - H + i * H / 4.5; g += "M" + x + " " + a + "q8.5 15 17 0"; if ((i + k * 2) % 5 === 0) r2 += "M" + x + " " + a + "q8.5 15 17 0q-8.5 -7 -17 0"; }
      p += P(r2, s[5] === "koi" ? low : mix(c1, "#ffffff", 0.5), ' opacity=".8"') + P(g, "none", ' stroke="' + (s[5] === "koi" ? mix(low, INK, 0.2) : dark) + '" stroke-width="2.2" opacity=".58"');
    }
    if (s[5] === "koi") p += P("M" + X(0.3) + " " + (cy - 60) + "q30 52 60 34t50 14V80H" + X(0.3) + "Z", "#ff5f4d") + P("M" + x0 + " " + (cy - 60) + "h40q6 36 -20 40Z", "#ff5f4d");
    if (s[5] === "spots" || s[5] === "dots") for (i = 0; i < 14; i++) { x = X(0.34 + (i * 0.7549 % 1) * 0.58); p += '<circle cx="' + x + '" cy="' + (cy - H * 0.8 + ((i * 0.5698 + 0.1) % 1) * H * (s[5] === "dots" ? 1.5 : 0.95)) + '" r="' + (s[5] === "dots" ? 3 : 3 + i % 3 * 1.6) + '" fill="' + (s[5] === "dots" ? "#ffffff" : dark) + '" opacity=".78"/>'; }
    if (s[5] === "clown") p += [0.3, 0.6, 0.9].map(function (kv) { return P("M" + X(kv) + " 60q-16 96 0 190h22q-14 -94 0 -190z", "#fff", ' stroke="' + INK + '" stroke-width="4"'); }).join("");
    if (s[5] === "band" && s[0] !== "Bass") p += P("M" + x0 + " " + (cy - 5) + "H" + x1 + "v10H" + x0 + "Z", dark, ' opacity=".5"');
    if (s[5] === "neon") p += P("M" + x0 + " " + (cy - 10) + "H" + x1 + "v11H" + x0 + "Z", "#6ffcff") + P("M" + X(0.45) + " " + (cy + 4) + "H" + x1 + "v30H" + X(0.45) + "Z", "#ff4d63");
    if (s[5] === "plates") for (i = 0; i < 8; i++) p += P("M" + X(0.24 + i * 0.085) + " " + (cy - 6) + "l9 -9l9 9l-9 9z", mix(c1, "#ffffff", 0.45), ' stroke="' + INK + '" stroke-width="2"');
    if (ur) p += P("M" + X(0.5) + " 40l22 0l-40 230h-22ZM" + X(0.7) + " 40l9 0l-40 230h-9Z", "#fff", ' opacity=".3"');
    if (s[6] !== "wave") p += P("M" + X(0.24) + " " + (cy - H * 0.74) + "Q" + X(0.42) + " " + (cy - H * 0.92) + " " + X(0.62) + " " + (cy - H * 0.72), "none", ' stroke="#fff" stroke-width="' + Math.max(3.5, Math.min(6.5, H * 0.12)) + '" stroke-linecap="round" opacity=".82"');
    if (s[6] !== "wave" && s[6] !== "hammer") p += '<ellipse cx="' + (xe + r * 0.9) + '" cy="' + (cy + H * 0.2) + '" rx="' + (r * 0.76) + '" ry="' + (r * 0.4) + '" fill="#ff7f93" opacity=".48"/>';
    p += "</g>";

    o += p + "<g" + line + ">" + P(b, "none") + ham;
    if (s[5] === "gills") {
      // Five crisp gill slits for Shark and Hammerhead.
      o += P([0.3, 0.345, 0.39, 0.435, 0.48].map(function (gk) { return "M" + X(gk) + " " + (cy - 14) + "q-6 14 0 28"; }).join(""), "none", ' stroke-width="2.8"');
    } else if (s[6] !== "wave" && s[6] !== "blob") {
      o += P("M" + X(0.33) + " " + (cy - H * 0.62) + "q14 " + (H * 0.62) + " -2 " + (H * 1.24), "none", ' stroke-width="3.2"');
    }
    if (s[0] === "Coelacanth") {
      // Fleshy lobed pectoral stalk unique to Coelacanth.
      o += P("M" + X(0.4) + " " + (cy + 8) + "L" + X(0.5) + " " + (cy + 26), "none", ' stroke-width="11"') + P("M" + X(0.4) + " " + (cy + 8) + "L" + X(0.5) + " " + (cy + 26), "none", ' stroke="' + c1 + '" stroke-width="5"') + finned("M" + X(0.48) + " " + (cy + 22) + "Q" + X(0.66) + " " + (cy + 14) + " " + X(0.7) + " " + (cy + 36) + "Q" + X(0.54) + " " + (cy + 46) + " " + X(0.48) + " " + (cy + 22) + "Z", X(0.49), cy + 26, 46, -15, 70, 6);
    } else if (s[6] !== "wave" && s[6] !== "wings") {
      o += finned("M" + X(0.42) + " " + (cy + 5) + "Q" + X(0.6) + " " + (cy - 6) + " " + X(0.68) + " " + (cy + 18) + "Q" + X(0.56) + " " + (cy + 34) + " " + X(0.42) + " " + (cy + 5) + "Z", X(0.42), cy + 6, L * 0.24, -20, 65, 6);
    }
    if (s[6] === "whisker") {
      var wl = s[0] === "Catfish" ? 42 : 24;
      o += P("M" + (x0 + 12) + " " + (cy + 12) + "q-22 10 " + (-wl * 0.55) + " " + wl + "M" + (x0 + 22) + " " + (cy + 18) + "q-12 16 2 " + (wl + 4), "none", ' stroke-width="3.5"');
      if (s[0] === "Catfish") o += P("M" + (x0 + 18) + " " + (cy + 4) + "q-28 -2 -34 12", "none", ' stroke-width="3"');
    }
    if (s[6] === "beard") o += P("M" + (x0 + 22) + " " + (cy + 18) + "q-2 14 -10 20", "none");
    if (s[6] === "blob") o += P("M" + (x0 + 10) + " " + (cy + 32) + "q34 -24 66 2", "none") + '<ellipse cx="' + (x0 + 28) + '" cy="' + (cy + 8) + '" rx="20" ry="15" fill="' + mix(c1, INK, 0.08) + '"/>';
    else o += mouth(x0, cy, L, look, s[6]);
    o += "</g>";

    if (s[6] === "hammer") {
      o += eyes(x0 + 2, cy - 36, 9.5, look, iris) + eyes(x0 + 2, cy + 36, 9.5, look, iris);
    } else {
      var ey = s[6] === "wave" ? 146 : cy - H * 0.24;
      o += eyes(xe, ey, r, look, iris);
      if (s[6] === "two-eyes" || s[6] === "blob") o += eyes(xe + r * 2.4, ey - r * 0.65, r * 0.85, look, iris);
    }
    return defs + o;
  }

  var LOOK = { sleepy: "sleepy", confused: "wide", suspicious: "side", monday: "monday", overworked: "overwork", caffeinated: "jitter", deadline: "deadline", "3am": "tired", intern: "", soggy: "tired" };
  var ADD = {
    soggy: function () { return [[62, 68], [122, 42], [202, 54], [248, 92], [88, 240], [216, 244]].map(function (q) { return P("M" + q[0] + " " + q[1] + "q12 17 0 24q-12 -7 0 -24z", "#7fd8f7", ' stroke="' + INK + '" stroke-width="3"'); }).join(""); },
    sleepy: function () { return txt(86, 80, 36, "z") + txt(118, 56, 48, "Z") + txt(154, 34, 30, "z"); },
    confused: function () { return txt(90, 70, 52, "?", "#e8457a") + txt(134, 48, 36, "?", "#e8457a"); },
    discount: function () { return '<g transform="rotate(-10 212 224)"><path d="M158 202H260V246H158L142 224Z" fill="#ffe14d" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/><circle cx="156" cy="224" r="4" fill="#fff" stroke="' + INK + '" stroke-width="2"/><path d="M152 224C144 214 148 200 158 192" fill="none" stroke="' + INK + '" stroke-width="3"/>' + txt(212, 234, 27, "-70%", "#d62f55") + "</g>"; },
    burnt: function () { return P("M96 74q-14 -16 0 -30t0 -30M148 60q-14 -16 0 -30t0 -26M204 74q-14 -16 0 -30t0 -30", "none", ' stroke="#7c8b9c" stroke-width="6.5" stroke-linecap="round"'); },
    suspicious: function () { return P("M30 262H270", "none", ' stroke="' + INK + '" stroke-width="4" stroke-dasharray="4 14" stroke-linecap="round"') + txt(150, 58, 36, ". . ."); },
    monday: function () { return P("M92 70C88 42 120 30 132 48C146 24 184 32 184 56C204 56 204 86 184 86H100C78 86 74 70 92 70Z", "#a9b8c8", ' stroke="' + INK + '" stroke-width="4"') + P("M86 76H196V86H100C86 86 80 82 86 76Z", "#7c8fa3") + P("M108 94l-6 18M138 94l-6 18M168 94l-6 18", "none", ' stroke="#4ba5de" stroke-width="5" stroke-linecap="round"'); },
    overworked: function () { return '<g stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round">' + P("M188 220H276V278H188Z", "#dce8f2") + P("M178 210H266V268H178Z", "#ffffff") + P("M244 210V230H266", "none") + P("M192 232H248M192 248H236", "none", ' stroke="#7c96ad"') + '<rect x="190" y="200" width="22" height="12" rx="2" fill="#ffe14a"/></g>'; },
    caffeinated: function () { return '<g stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round">' + P("M38 224H88L80 282H46Z", "#ffffff") + P("M40 242H86L82 266H44Z", "#b8764b") + P("M44 254H82", "none", ' stroke="#8c5430" stroke-width="2.5"') + P("M34 212H92V226H34Z", "#5c3b28") + P("M40 206H86V212H40Z", "#7a5239") + "</g>" + P("M52 200q-8 -10 0 -18M72 200q-8 -10 0 -18", "none", ' stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round"'); },
    intern: function () { return '<g stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round">' + P("M202 184L226 208L250 184", "none", ' stroke="#1698e8" stroke-width="4"') + P("M180 208H274V276H180Z", "#ffffff") + P("M180 208H274V230H180Z", "#26a6dc") + '<circle cx="202" cy="252" r="10" fill="#cfe6f2"/>' + P("M220 246H262M220 260H248", "none", ' stroke="#7c96ad"') + "</g>" + txt(227, 224, 14, "INTERN", "#fff"); },
    deadline: function () { return '<circle cx="232" cy="60" r="36" fill="#fff" stroke="' + INK + '" stroke-width="4.5"/>' + P("M232 28v6M232 86v6M200 60h6M258 60h6", "none", ' stroke="' + INK + '" stroke-width="3" stroke-linecap="round"') + P("M232 60V34M232 60L223 39", "none", ' stroke="#e0315f" stroke-width="4.5" stroke-linecap="round"') + '<circle cx="232" cy="60" r="4" fill="' + INK + '"/>' + P("M188 30l-12 -12M276 30l12 -12", "none", ' stroke="' + INK + '" stroke-width="5.5" stroke-linecap="round"'); },
    "3am": function () { return P("M232 26A40 40 0 1 0 270 82A32 32 0 1 1 232 26Z", "#ffe48a", ' stroke="' + INK + '" stroke-width="4"') + txt(76, 58, 28, "3:07"); },
    significant: function () { return '<g transform="rotate(-6 150 254)">' + P("M52 232H248L234 254L248 276H52L66 254Z", "#e0315f", ' stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"') + txt(150, 264, 27, "p &lt; 0.05", "#fff") + "</g>"; },
    bayesian: function () { return P("M20 262C78 262 84 226 104 226S132 262 184 262", "none", ' stroke="#8d9db5" stroke-width="5" stroke-dasharray="3 11" stroke-linecap="round"') + P("M84 262C160 262 164 196 192 196S222 262 282 262Z", "#ffcb3d", ' fill-opacity=".45" stroke="#e09a10" stroke-width="5"'); },
    outlier: function () { return [[206, 252], [226, 240], [242, 258], [258, 244], [218, 268], [272, 262], [240, 276], [262, 278]].map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="7" fill="#7cc8f0" stroke="' + INK + '" stroke-width="3"/>'; }).join("") + P("M206 226L176 204", "none", ' stroke="#e0315f" stroke-width="5" stroke-dasharray="7 8" stroke-linecap="round"'); }
  };

  function draw(c) {
    var s = S[c.s], k = c.k, key = (c.id || s[0].toLowerCase().replace(/ /g, "-") + "-" + k), f, g = "";
    if (k === "ur") {
      g = (UR_IDEA[c.s] ? UR_IDEA[c.s]() : "");
    }
    f = body(s, c.s, k === "ur" ? "anime" : LOOK[k] || "", k === "ur", key + "-0");
    if (k === "ur") {
      f = '<ellipse cx="' + (s[1] ? 150 - s[1] * 0.27 : 160) + '" cy="' + (s[1] ? Math.max(18, 156 - s[2] * 0.62 - 26) : 20) + '" rx="38" ry="9" fill="none" stroke="#fff" stroke-width="8"/><ellipse cx="' + (s[1] ? 150 - s[1] * 0.27 : 160) + '" cy="' + (s[1] ? Math.max(18, 156 - s[2] * 0.62 - 26) : 20) + '" rx="38" ry="9" fill="none" stroke="#45c8f0" stroke-width="4"/>' + f;
    }
    if (k === "tiny") f = '<g transform="translate(108 112) scale(.28)">' + f + "</g>" + P("M96 196H204M96 188V204M204 188V204", "none", ' stroke="' + INK + '" stroke-width="4"') + txt(150, 226, 20, "4 mm");
    if (k === "upside-down") f = '<g transform="translate(0 306) scale(1 -1)">' + f + "</g>";
    if (k === "invisible") f = '<g opacity=".16">' + f + '</g><rect x="22" y="60" width="256" height="190" rx="18" fill="none" stroke="' + INK + '" stroke-width="4" stroke-dasharray="12 12"/>' + txt(150, 284, 20, "fish goes here");
    if (k === "burnt") f = '<g style="filter:brightness(.44) sepia(.46)">' + f + "</g>";
    if (k === "3am") f = '<g style="filter:brightness(.84) saturate(.8)">' + f + "</g>";
    if (k === "group-project") f = '<g transform="translate(96 4) scale(.5)" opacity=".55">' + body(s, c.s, "sleepy", false, key + "-1") + '</g><g transform="translate(142 120) scale(.5)" opacity=".55">' + body(s, c.s, "sleepy", false, key + "-2") + '</g><g transform="translate(8 62) scale(.68)">' + body(s, c.s, "overwork", false, key + "-3") + "</g>";
    if (k === "deadline" || k === "caffeinated") f = P("M286 120H262M292 156H270M286 192H262", "none", ' stroke="' + INK + '" stroke-width="5" stroke-linecap="round"') + f;
    // Draw UR concept overlays above the halo for badges that sit near the head or tail.
    var over = (k === "ur" && (c.s === 3 || c.s === 6 || c.s === 12 || c.s === 31)) ? g : "";
    if (over) g = "";
    return ('<svg viewBox="0 0 300 300">' + g + f + over + (ADD[k] ? ADD[k]() : "") + "</svg>").replace(/(\d\.\d)\d+(?=[^<>]*>)/g, "$1");
  }

  var pool = [];
  S.forEach(function (s, i) {
    var key = s[0].toLowerCase().replace(/ /g, "-");
    pool.push({ id: "ur-" + key, r: 6, s: i, k: "ur", jp: "機械学習", n: s[10], q: s[11] });
    M.forEach(function (m) { pool.push({ id: m[0] + "-" + key, r: m[1], s: i, k: m[0], jp: m[1] === 5 ? "統計" : "さかな", n: m[2] + " " + s[0], q: m[3] }); });
  });
  window.AnFish = { pool: pool, draw: draw, species: S.map(function (s) { return s[0]; }) };
})();
