// The 800 fish: 40 species, each in 16 SR, 3 SSR and 1 UR version. A fish is drawn from its row of numbers, so no picture is downloaded.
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
  // key, tier, name before the species, line
  var M = [
    ["soggy", 4, "Soggy", "Wet, even by the standards of the sea."], ["sleepy", 4, "Sleepy", "Awake in spirit only."], ["confused", 4, "Confused", "Asked for directions. Was given water."],
    ["discount", 4, "Discount", "70% off. Nobody asks why."], ["burnt", 4, "Slightly Burnt", "It was on low heat. It was never on low heat."], ["suspicious", 4, "Suspicious", "It knows what you did last pull."],
    ["tiny", 4, "Tiny", "Actual size. We checked."], ["upside-down", 4, "Upside Down", "It says you are the one upside down."], ["invisible", 4, "Invisible", "You got one. Probably."], ["monday", 4, "Monday", "Do not talk to it before noon."],
    ["overworked", 4, "Overworked", "Per its last email, it is a fish."], ["caffeinated", 4, "Caffeinated", "Can hear colours. Has opinions on them."], ["intern", 4, "Unpaid Intern", "Three years of ocean experience required."],
    ["group-project", 4, "Group Project", "One of them did everything."], ["deadline", 4, "Deadline", "Due at 11:59. It is 11:58."], ["3am", 4, "3 A.M.", "Had a great idea. Will not remember it."],
    ["significant", 5, "Statistically Significant", "Special with 95% confidence."], ["bayesian", 5, "Bayesian", "Expected to be pulled. Has updated."], ["outlier", 5, "Outlier", "Removed from the school. Doing better than the school."]
  ];
  var INK = "#1d3557", uid = 0;
  function mix(a, b, k) { var p = function (h, i) { return parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); }, o = "#", i; for (i = 0; i < 3; i++) o += Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, "0"); return o; }
  function P(d, f, x) { return '<path d="' + d + '" fill="' + f + '"' + (x || "") + "/>"; }
  function txt(x, y, s, t, f, x2) { return '<text x="' + x + '" y="' + y + '" font-family="M PLUS 1p,sans-serif" font-weight="800" font-size="' + s + '" text-anchor="middle" fill="' + (f || INK) + '" stroke="none"' + (x2 || "") + ">" + t + "</text>"; }

  function eyes(x, y, r, look) {
    var o = "", w = r * 0.9;
    if (look === "sleepy") return P("M" + (x - r) + " " + y + "q" + r + " " + r + " " + 2 * r + " 0", "none", ' stroke="' + INK + '" stroke-width="5"');
    if (look === "tired") o = P("M" + (x - r) + " " + (y + r * 1.25) + "q" + r + " " + r * 0.7 + " " + 2 * r + " 0", "none", ' stroke="#6b5b8e" stroke-width="3.5"');
    if (look === "wide") return '<circle cx="' + x + '" cy="' + y + '" r="' + r * 1.35 + '" fill="#fff" stroke="' + INK + '" stroke-width="4"/><circle cx="' + x + '" cy="' + y + '" r="' + r * 0.3 + '" fill="' + INK + '"/>';
    if (look === "anime") return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r * 1.25 + '" ry="' + r * 1.5 + '" fill="' + INK + '"/><ellipse cx="' + x + '" cy="' + (y + r * 0.25) + '" rx="' + r + '" ry="' + r * 1.1 + '" fill="#ff5fa8"/><ellipse cx="' + x + '" cy="' + (y + r * 0.7) + '" rx="' + r * 0.75 + '" ry="' + r * 0.6 + '" fill="#ffd0e8"/><circle cx="' + (x - r * 0.4) + '" cy="' + (y - r * 0.55) + '" r="' + r * 0.45 + '" fill="#fff"/><circle cx="' + (x + r * 0.5) + '" cy="' + (y + r * 0.6) + '" r="' + r * 0.22 + '" fill="#fff"/>' + P("M" + (x - r * 1.5) + " " + (y - r * 0.6) + "Q" + x + " " + (y - r * 2.3) + " " + (x + r * 1.5) + " " + (y - r * 0.8), "none", ' stroke="' + INK + '" stroke-width="' + r * 0.4 + '"');
    o += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" stroke="' + INK + '" stroke-width="3.5"/><circle cx="' + (x - r * (look === "side" ? -0.45 : 0.25)) + '" cy="' + (y + r * 0.1) + '" r="' + r * 0.5 + '" fill="' + INK + '"/><circle cx="' + (x - r * 0.4) + '" cy="' + (y - r * 0.2) + '" r="' + r * 0.18 + '" fill="#fff"/>';
    if (look === "tired" || look === "side") o += P("M" + (x - w) + " " + (y - r * 0.45) + "A" + r + " " + r + " 0 0 1 " + (x + w) + " " + (y - r * 0.45) + "Z", INK);
    return o;
  }

  // One fish that faces left, inside a box of 300 by 300.
  function body(s, look, ur) {
    var id = "gf" + (++uid), L = s[1], H = s[2] / 2, c1 = s[7], c2 = s[8], c3 = s[9], cy = 156, x0 = 150 - L / 2 - (s[6] === "sword" ? -14 : 4), x1 = x0 + L * 0.79, xe = x0 + L * 0.19, r = Math.max(8, Math.min(17, H * 0.25)), o = "", i, k, x;
    var dark = mix(c1, INK, 0.28), line = ' stroke="' + INK + '" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"', fin = "url(#" + id + "f)";
    var defs = '<defs><linearGradient id="' + id + 'b" x2="0" y2="1"><stop stop-color="' + mix(c1, "#ffffff", 0.18) + '"/><stop offset=".48" stop-color="' + c1 + '"/><stop offset=".66" stop-color="' + c2 + '"/><stop offset="1" stop-color="' + mix(c2, "#7aa7d8", 0.22) + '"/></linearGradient><linearGradient id="' + id + 'f" x2="1" y2="1"><stop stop-color="' + mix(c3, INK, 0.12) + '"/><stop offset="1" stop-color="' + mix(c3, "#ffffff", 0.45) + '"/></linearGradient>' +
      (ur ? '<linearGradient id="' + id + 'u" x2="1" y2="1"><stop stop-color="#7fe7ff"/><stop offset=".3" stop-color="#b49bff"/><stop offset=".6" stop-color="#ff8fd0"/><stop offset="1" stop-color="#ffe48a"/></linearGradient>' : "");
    if (ur) fin = "url(#" + id + "u)";
    if (s[6] === "horse") {
      var B = "M118 70C140 40 190 48 196 88C200 112 186 124 184 142C206 160 204 214 172 234C150 248 150 272 172 270C186 268 186 252 176 252C190 240 204 262 190 278C168 298 122 280 134 242C142 220 158 206 146 184C132 160 142 140 140 122L84 118C76 104 80 96 88 94Z";
      return defs + "</defs><g" + line + ">" + P("M186 146C222 140 228 176 198 188Z", fin) + P(B, "url(#" + id + "b)") + P("M146 48L150 24L164 42L178 24L184 52", fin) + P("M168 150q14 14 4 40M160 208q10 4 14 14", "none", ' stroke-opacity=".35"') + "</g>" + eyes(142, 86, 12, look);
    }
    var b = "M" + x0 + " " + cy + "C" + (x0 + L * 0.08) + " " + (cy - H * 1.32) + " " + (x0 + L * 0.5) + " " + (cy - H * 1.4) + " " + x1 + " " + (cy - 6) + "L" + x1 + " " + (cy + 6) + "C" + (x0 + L * 0.5) + " " + (cy + H * 1.4) + " " + (x0 + L * 0.08) + " " + (cy + H * 1.32) + " " + x0 + " " + cy + "Z";
    if (s[6] === "wave") b = "M" + x0 + " 150C" + (x0 + 14) + " 122 " + (x0 + 50) + " 124 " + (x0 + 74) + " 146S" + (x0 + 128) + " 186 " + (x0 + 160) + " 150S" + (x0 + 222) + " 106 " + (x0 + 250) + " 126C" + (x0 + 222) + " 132 " + (x0 + 206) + " 158 " + (x0 + 182) + " 178S" + (x0 + 108) + " 204 " + (x0 + 74) + " 182S" + (x0 + 22) + " 178 " + x0 + " 150Z";
    defs += '<clipPath id="' + id + 'c"><path d="' + b + '"/></clipPath></defs>';
    var t = Math.min(300 - x1 - 6, L * 0.27 + 12), th = Math.max(34, H * 0.85), T = {
      fork: "M" + x1 + " " + cy + "Q" + (x1 + t * 0.5) + " " + (cy - th * 0.4) + " " + (x1 + t) + " " + (cy - th * 1.15) + "Q" + (x1 + t * 0.72) + " " + cy + " " + (x1 + t) + " " + (cy + th * 1.15) + "Q" + (x1 + t * 0.5) + " " + (cy + th * 0.4) + " " + x1 + " " + cy + "Z",
      moon: "M" + x1 + " " + cy + "Q" + (x1 + t * 0.35) + " " + (cy - th * 0.7) + " " + (x1 + t) + " " + (cy - th * 1.4) + "Q" + (x1 + t * 0.42) + " " + cy + " " + (x1 + t * 0.9) + " " + (cy + th * 1.3) + "Q" + (x1 + t * 0.35) + " " + (cy + th * 0.6) + " " + x1 + " " + cy + "Z",
      fan: "M" + x1 + " " + cy + "L" + (x1 + t * 0.8) + " " + (cy - th) + "Q" + (x1 + t * 1.1) + " " + cy + " " + (x1 + t * 0.8) + " " + (cy + th) + "Z",
      veil: "M" + (x1 - 4) + " " + cy + "C" + (x1 + t * 0.4) + " " + (cy - 96) + " " + (x1 + t * 1.05) + " " + (cy - 92) + " " + (x1 + t) + " " + (cy - 52) + "C" + (x1 + t * 0.8) + " " + (cy - 26) + " " + (x1 + t * 1.1) + " " + (cy - 4) + " " + (x1 + t * 0.92) + " " + (cy + 22) + "C" + (x1 + t * 1.15) + " " + (cy + 60) + " " + (x1 + t * 0.9) + " " + (cy + 112) + " " + (x1 + t * 0.55) + " " + (cy + 104) + "C" + (x1 + t * 0.5) + " " + (cy + 60) + " " + (x1 + t * 0.2) + " " + (cy + 30) + " " + (x1 - 4) + " " + cy + "Z",
      peacock: "M" + x1 + " " + cy + "C" + (x1 + 10) + " " + (cy - 90) + " " + (x1 + 90) + " " + (cy - 80) + " " + (x1 + 88) + " " + cy + "C" + (x1 + 90) + " " + (cy + 80) + " " + (x1 + 10) + " " + (cy + 90) + " " + x1 + " " + cy + "Z",
      whip: "M" + (x1 - 6) + " " + (cy - 5) + "Q" + (x1 + 40) + " " + (cy + 26) + " 290 " + (cy - 40) + "Q" + (x1 + 44) + " " + (cy + 40) + " " + (x1 - 6) + " " + (cy + 6) + "Z",
      stub: "M" + (x1 - 8) + " " + (cy - H * 0.62) + "Q" + (x1 + 32) + " " + cy + " " + (x1 - 8) + " " + (cy + H * 0.62) + "Z",
      three: "M" + x1 + " " + cy + "Q" + (x1 + 10) + " " + (cy - 46) + " " + (x1 + 38) + " " + (cy - 40) + "L" + (x1 + 32) + " " + (cy - 12) + "L" + (x1 + 58) + " " + cy + "L" + (x1 + 32) + " " + (cy + 12) + "L" + (x1 + 38) + " " + (cy + 40) + "Q" + (x1 + 10) + " " + (cy + 46) + " " + x1 + " " + cy + "Z", eel: ""
    }[s[3]] || "";
    var top = function (k) { return cy - H * (1 - Math.pow(Math.abs(k - 0.4) / 0.62, 2.2)) + 5; }, X = function (k) { return x0 + L * 0.79 * k; };
    var D = function (a, z, h, lean) { return "M" + X(a) + " " + top(a) + "Q" + X((a + z) / 2 - 0.08) + " " + (top(a) - h) + " " + X(z + (lean || 0.06)) + " " + (top(z) - h * 0.72) + "Q" + X(z - 0.02) + " " + (top(z) - h * 0.2) + " " + X(z) + " " + (top(z) + 4) + "Z"; };
    var back = { small: D(0.42, 0.66, 30), long: D(0.24, 0.86, 34), spike: D(0.26, 0.58, 46) + D(0.62, 0.86, 22), shark: "M" + X(0.36) + " " + top(0.36) + "Q" + X(0.48) + " " + (top(0.4) - 62) + " " + X(0.72) + " " + (top(0.5) - 58) + "Q" + X(0.58) + " " + (top(0.5) - 22) + " " + X(0.66) + " " + (top(0.66) + 5) + "Z", sail: D(0.2, 0.8, 78, 0.02), two: D(0.26, 0.48, 34) + D(0.58, 0.86, 26), three: D(0.2, 0.38, 28) + D(0.44, 0.62, 26) + D(0.68, 0.88, 22), back: D(0.72, 0.94, 30), tall: "M" + X(0.6) + " " + top(0.6) + "L" + X(0.86) + " " + (cy - H - 56) + "L" + X(0.98) + " " + (cy - H * 0.4) + "Z", none: "", quills: "" }[s[4]] || "";
    o += "<g" + line + ">";
    if (s[6] === "wing") { o += P(T, fin) + P("M" + (x0 + 10) + " " + cy + "C" + (x0 + 40) + " " + (cy - 50) + " 96 40 160 44C168 90 200 130 " + (x1 + 4) + " " + cy + "C200 190 178 232 170 262C104 262 " + (x0 + 40) + " " + (cy + 50) + " " + (x0 + 10) + " " + cy + "Z", "url(#" + id + "b)") + P("M" + (x0 + 12) + " " + (cy - 6) + "l-18 -14M" + (x0 + 12) + " " + (cy + 6) + "l-18 14", "none") + "</g>" + eyes(x0 + 48, cy - 16, 9, look) + eyes(x0 + 48, cy + 18, 9, look); return defs + o; }
    if (s[4] === "quills") for (i = 0; i < 9; i++) o += P("M" + X(0.18 + i * 0.08) + " " + (top(0.18 + i * 0.08) + 4) + "l" + (i * 5 - 8) + " " + (-66 + Math.abs(i - 4) * 5), "none", ' stroke="' + INK + '" stroke-width="9"') + P("M" + X(0.18 + i * 0.08) + " " + (top(0.18 + i * 0.08) + 4) + "l" + (i * 5 - 8) + " " + (-66 + Math.abs(i - 4) * 5), "none", ' stroke="' + mix(c3, "#ffffff", 0.35) + '" stroke-width="4"');
    if (T) o += P(T, fin); if (back) o += P(back, fin);
    if (s[6] === "tall") o += P("M" + X(0.6) + " " + (cy + H * 0.8) + "L" + X(0.86) + " " + (cy + H + 56) + "L" + X(0.98) + " " + (cy + H * 0.4) + "Z", fin);
    if (s[6] === "wings") o += P("M" + X(0.34) + " " + (cy - 6) + "C" + X(0.36) + " 70 " + X(0.7) + " 42 " + X(1.02) + " 56C" + X(0.94) + " 96 " + X(0.72) + " 130 " + X(0.52) + " " + cy + "Z", fin);
    if (s[6] === "veilfin") o += P("M" + X(0.4) + " " + (cy + H * 0.7) + "C" + X(0.4) + " " + (cy + 110) + " " + X(0.9) + " " + (cy + 120) + " " + X(1.02) + " " + (cy + 78) + "C" + X(0.96) + " " + (cy + 48) + " " + X(0.92) + " " + (cy + 28) + " " + X(0.88) + " " + (cy + 8) + "Z", fin);
    else if (["wave", "tall", "blob"].indexOf(s[6]) < 0) o += P("M" + X(0.46) + " " + (cy + H * 0.86) + "Q" + X(0.52) + " " + (cy + H + 34) + " " + X(0.76) + " " + (cy + H + 24) + "Q" + X(0.68) + " " + (cy + H * 0.7) + " " + X(0.7) + " " + (cy + H * 0.55) + "Z", fin);
    if (s[6] === "spikes") for (i = 0; i < 22; i++) { k = i / 22 * Math.PI * 2; o += P("M" + (x0 + L * 0.4 + Math.cos(k) * L * 0.36) + " " + (cy + Math.sin(k) * H * 0.88) + "l" + Math.cos(k) * 22 + " " + Math.sin(k) * 22, "none"); }
    if (s[6] === "sword") o += P("M" + (x0 + 8) + " " + (cy - 7) + "L" + (x0 - 62) + " " + (cy - 2) + "L" + (x0 + 8) + " " + (cy + 7) + "Z", mix(c1, "#ffffff", 0.3));
    if (s[6] === "finlets") for (i = 0; i < 4; i++) o += P("M" + X(0.76 + i * 0.06) + " " + (cy - 24 + i * 5) + "l9 -10l3 13zM" + X(0.76 + i * 0.06) + " " + (cy + 24 - i * 5) + "l9 10l3 -13z", "#f2c832", ' stroke-width="2.5"');
    if (s[6] === "lure") o += P("M" + X(0.3) + " " + (cy - H * 0.9) + "C" + X(0.24) + " 34 " + X(0.02) + " 30 " + (x0 - 6) + " 84", "none") + '<circle cx="' + (x0 - 6) + '" cy="92" r="26" fill="#fff6a8" opacity=".5" stroke="none"/><circle cx="' + (x0 - 6) + '" cy="92" r="12" fill="#fff27a"/>';
    o += P(b, "url(#" + id + "b)");
    if (s[6] === "hammer") o += '<rect x="' + (x0 - 12) + '" y="' + (cy - 52) + '" width="34" height="104" rx="15" fill="' + c1 + '"/>';
    o += "</g>";
    var p = '<g clip-path="url(#' + id + 'c)">', w = X(1) - x0;
    if (s[5] === "scales" || s[5] === "koi") { p += '<g fill="none" stroke="' + INK + '" stroke-opacity=".17" stroke-width="2.6">'; for (i = 0; i < 9; i++) for (k = 0; k < 9; k++) p += '<path d="M' + (X(0.38) + k * 18 + (i % 2) * 9) + " " + (cy - H + i * H / 4.2) + 'q9 13 18 0"/>'; p += "</g>"; }
    if (s[5] === "koi") p += P("M" + X(0.3) + " " + (cy - 60) + "q30 52 60 34t50 14V80H" + X(0.3) + "Z", "#ff5f4d") + P("M" + x0 + " " + (cy - 60) + "h40q6 36 -20 40Z", "#ff5f4d");
    if (s[5] === "spots" || s[5] === "dots") for (i = 0; i < 17; i++) { x = X(0.34 + (i * 0.618 % 1) * 0.58); p += '<circle cx="' + x + '" cy="' + (cy - H * 0.86 + (i * 0.382 % 1) * H * (s[5] === "dots" ? 1.6 : 1)) + '" r="' + (s[5] === "dots" ? 3 : 4 + i % 4 * 1.8) + '" fill="' + (s[5] === "dots" ? "#ffffff" : dark) + '" opacity=".62"/>'; }
    if (s[5] === "stripes" || s[5] === "tiger") for (i = 0; i < 7; i++) p += P("M" + X(0.32 + i * 0.1) + " " + (cy - H - 4) + "q" + (s[5] === "tiger" ? "12 " + H * 0.6 + " -4 " + H * 0.9 : "8 " + H + " 0 " + H * 1.7) + "l9 0q8 " + -H * 0.8 + " 4 " + -H * (s[5] === "tiger" ? 0.9 : 1.7) + "z", dark, ' opacity=".78"');
    if (s[5] === "clown") p += [0.3, 0.6, 0.9].map(function (k) { return P("M" + X(k) + " 60q-16 96 0 190h22q-14 -94 0 -190z", "#fff", ' stroke="' + INK + '" stroke-width="4"'); }).join("");
    if (s[5] === "band") p += P("M" + x0 + " " + (cy - 5) + "H" + x1 + "v10H" + x0 + "Z", dark, ' opacity=".5"');
    if (s[5] === "neon") p += P("M" + x0 + " " + (cy - 10) + "H" + x1 + "v11H" + x0 + "Z", "#6ffcff") + P("M" + X(0.45) + " " + (cy + 4) + "H" + x1 + "v30H" + X(0.45) + "Z", "#ff4d63");
    if (s[5] === "plates") for (i = 0; i < 9; i++) p += P("M" + X(0.26 + i * 0.08) + " " + (cy - 6) + "l9 -9l9 9l-9 9z", mix(c1, "#ffffff", 0.45), ' stroke="' + INK + '" stroke-width="2"');
    p += P("M" + (x0 + w * 0.1) + " " + (cy - H * 0.62) + "Q" + (x0 + w * 0.4) + " " + (cy - H * 1.1) + " " + (x0 + w * 0.8) + " " + (cy - H * 0.42), "none", ' stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55"') + "</g>";
    o += p + "<g" + line + ">";
    if (s[5] === "gills") o += P("M" + X(0.34) + " " + (cy - 14) + "q-7 14 0 28M" + X(0.39) + " " + (cy - 14) + "q-7 14 0 28M" + X(0.44) + " " + (cy - 14) + "q-7 14 0 28", "none", ' stroke-width="3"');
    else if (s[6] !== "wave" && s[6] !== "blob") o += P("M" + X(0.33) + " " + (cy - H * 0.62) + "q14 " + H * 0.62 + " -2 " + H * 1.24, "none", ' stroke-width="3" stroke-opacity=".6"');
    if (s[6] !== "wave" && s[6] !== "wings") o += P("M" + X(0.42) + " " + (cy + 5) + "Q" + X(0.6) + " " + (cy - 6) + " " + X(0.68) + " " + (cy + 18) + "Q" + X(0.56) + " " + (cy + 34) + " " + X(0.42) + " " + (cy + 5) + "Z", fin, ' stroke-width="3.5"');
    if (s[6] === "whisker") o += P("M" + (x0 + 14) + " " + (cy + 13) + "q-20 8 -20 30M" + (x0 + 24) + " " + (cy + 19) + "q-10 14 -2 32", "none", ' stroke-width="3.5"');
    if (s[6] === "beard") o += P("M" + (x0 + 22) + " " + (cy + 18) + "q-2 14 -10 20", "none");
    if (s[6] === "teeth") o += P("M" + (x0 + 4) + " " + (cy + 8) + "l" + L * 0.17 + " 7l-6 9l-6 -8l-6 7l-6 -8l-6 5z", "#fff", ' stroke-width="3"');
    else if (s[6] === "blob") o += P("M" + (x0 + 14) + " " + (cy + 26) + "q32 -22 62 4", "none") + '<ellipse cx="' + (x0 + 32) + '" cy="' + (cy + 2) + '" rx="17" ry="13" fill="' + mix(c1, INK, 0.08) + '"/>';
    else o += P("M" + (x0 + 5) + " " + (cy + 6) + "q" + L * 0.05 + " 7 " + L * 0.1 + " 1", "none", ' stroke-width="3.5"');
    o += "</g>";
    if (s[6] === "hammer") o += eyes(x0 + 5, cy - 38, 9, look) + eyes(x0 + 5, cy + 38, 9, look);
    else { var ey = s[6] === "wave" ? 146 : cy - H * 0.24; o += eyes(xe, ey, r, look); if (s[6] === "two-eyes" || s[6] === "blob") o += eyes(xe + r * 2.5, ey - r * 0.7, r * 0.86, look); }
    return defs + o;
  }
  // What each version adds around its fish.
  var LOOK = { sleepy: "sleepy", confused: "wide", suspicious: "side", monday: "tired", overworked: "tired", caffeinated: "wide", deadline: "wide", "3am": "tired", intern: "", soggy: "tired" };
  var ADD = {
    soggy: function () { return [[60, 70], [118, 40], [196, 52], [248, 92], [90, 240], [214, 244]].map(function (p) { return P("M" + p[0] + " " + p[1] + "q13 18 0 26q-13 -8 0 -26z", "#7fd8f7", ' stroke="' + INK + '" stroke-width="3"'); }).join(""); },
    sleepy: function () { return txt(86, 82, 40, "z") + txt(118, 56, 52, "Z") + txt(158, 36, 34, "z"); },
    confused: function () { return txt(92, 72, 58, "?", "#e8457a") + txt(136, 46, 40, "?", "#e8457a"); },
    discount: function () { return '<g transform="rotate(-10 212 220)"><path d="M160 196H262V244H160L142 220Z" fill="#ffe14d" stroke="' + INK + '" stroke-width="4"/>' + txt(212, 231, 30, "-70%", "#d62f55") + "</g>"; },
    burnt: function () { return P("M96 74q-14 -16 0 -30t0 -30M148 60q-14 -16 0 -30t0 -26M204 74q-14 -16 0 -30t0 -30", "none", ' stroke="#8b98a8" stroke-width="7" stroke-linecap="round"'); },
    suspicious: function () { return P("M30 262H270", "none", ' stroke="' + INK + '" stroke-width="4" stroke-dasharray="4 14" stroke-linecap="round"') + txt(150, 60, 38, ". . ."); },
    monday: function () { return P("M88 66C84 40 118 30 128 48C142 26 178 32 178 56C200 56 200 84 180 84H98C76 84 72 66 88 66Z", "#a9b8c8", ' stroke="' + INK + '" stroke-width="4"') + P("M104 94l-6 16M134 94l-6 16M164 94l-6 16", "none", ' stroke="#5aa9dc" stroke-width="5" stroke-linecap="round"'); },
    overworked: function () { return '<g stroke="' + INK + '" stroke-width="4">' + P("M176 226H274V282H176Z", "#fff") + P("M184 214H282V270H184Z", "#fff") + P("M198 232H262M198 248H246", "none") + "</g>"; },
    caffeinated: function () { return '<g stroke="' + INK + '" stroke-width="4" stroke-linejoin="round">' + P("M34 226H88L80 284H42Z", "#fff") + P("M38 244H84L82 264H40Z", "#a8663e") + P("M30 214H92V228H30Z", "#5b3a29") + "</g>" + P("M50 204q-8 -10 0 -20M70 204q-8 -10 0 -20", "none", ' stroke="' + INK + '" stroke-width="4" stroke-linecap="round"'); },
    intern: function () { return '<g stroke="' + INK + '" stroke-width="4" stroke-linejoin="round">' + P("M178 206H278V276H178Z", "#fff") + P("M178 206H278V228H178Z", "#2ba7de") + P("M210 206L228 176L246 206", "none") + '<circle cx="200" cy="250" r="10" fill="#cfe6f2"/>' + P("M220 246H264M220 260H250", "none") + "</g>" + txt(228, 224, 15, "INTERN", "#fff"); },
    deadline: function () { return '<circle cx="230" cy="62" r="38" fill="#fff" stroke="' + INK + '" stroke-width="5"/>' + P("M230 62V34M230 62L224 36", "none", ' stroke="#e0315f" stroke-width="5" stroke-linecap="round"') + P("M186 30l-14 -12M274 30l14 -12", "none", ' stroke="' + INK + '" stroke-width="6" stroke-linecap="round"'); },
    "3am": function () { return P("M232 26A42 42 0 1 0 272 84A34 34 0 1 1 232 26Z", "#ffe48a", ' stroke="' + INK + '" stroke-width="4"') + txt(78, 60, 30, "3:07"); },
    significant: function () { return '<g transform="rotate(-6 150 252)">' + P("M52 230H248L234 252L248 274H52L66 252Z", "#e0315f", ' stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"') + txt(150, 262, 28, "p &lt; 0.05", "#fff") + "</g>"; },
    bayesian: function () { return P("M20 262C78 262 84 226 104 226S132 262 184 262", "none", ' stroke="#8d9db5" stroke-width="5" stroke-dasharray="3 11" stroke-linecap="round"') + P("M84 262C160 262 164 196 192 196S222 262 282 262Z", "#ffcb3d", ' fill-opacity=".45" stroke="#e09a10" stroke-width="5"'); },
    outlier: function () { return [[206, 252], [226, 240], [242, 258], [258, 244], [218, 268], [272, 262], [240, 276], [262, 278]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="7" fill="#7cc8f0" stroke="' + INK + '" stroke-width="3"/>'; }).join("") + P("M206 226L176 204", "none", ' stroke="#e0315f" stroke-width="5" stroke-dasharray="7 8" stroke-linecap="round"'); }
  };
  function draw(c) {
    var s = S[c.s], k = c.k, f, g = "";
    if (k === "ur") g = '<g opacity=".9">' + [[36, 52, 12], [258, 40, 16], [276, 214, 10], [28, 236, 14], [150, 26, 8]].map(function (p) { return P("M" + p[0] + " " + (p[1] - p[2]) + "Q" + p[0] + " " + p[1] + " " + (p[0] + p[2]) + " " + p[1] + "Q" + p[0] + " " + p[1] + " " + p[0] + " " + (p[1] + p[2]) + "Q" + p[0] + " " + p[1] + " " + (p[0] - p[2]) + " " + p[1] + "Q" + p[0] + " " + p[1] + " " + p[0] + " " + (p[1] - p[2]) + "Z", "#fff"); }).join("") + "</g>";
    f = body(s, k === "ur" ? "anime" : LOOK[k] || "", k === "ur");
    if (k === "ur") f = '<ellipse cx="' + (s[1] ? 150 - s[1] * 0.27 : 160) + '" cy="' + (s[1] ? Math.max(18, 156 - s[2] * 0.62 - 26) : 20) + '" rx="40" ry="10" fill="none" stroke="#fff" stroke-width="9"/><ellipse cx="' + (s[1] ? 150 - s[1] * 0.27 : 160) + '" cy="' + (s[1] ? Math.max(18, 156 - s[2] * 0.62 - 26) : 20) + '" rx="40" ry="10" fill="none" stroke="#45c8f0" stroke-width="4.5"/>' + f;
    if (k === "tiny") f = '<g transform="translate(108 112) scale(.28)">' + f + "</g>" + P("M96 196H204M96 188V204M204 188V204", "none", ' stroke="' + INK + '" stroke-width="4"') + txt(150, 226, 20, "4 mm");
    if (k === "upside-down") f = '<g transform="translate(0 306) scale(1 -1)">' + f + "</g>";
    if (k === "invisible") f = '<g opacity=".16">' + f + '</g><rect x="22" y="60" width="256" height="190" rx="18" fill="none" stroke="' + INK + '" stroke-width="4" stroke-dasharray="12 12"/>' + txt(150, 284, 20, "fish goes here");
    if (k === "burnt") f = '<g style="filter:brightness(.42) sepia(.5)">' + f + "</g>";
    if (k === "3am") f = '<g style="filter:brightness(.82) saturate(.8)">' + f + "</g>";
    if (k === "group-project") f = '<g transform="translate(96 4) scale(.52)" opacity=".55">' + body(s, "sleepy") + '</g><g transform="translate(140 118) scale(.52)" opacity=".55">' + body(s, "sleepy") + '</g><g transform="translate(-14 58) scale(.72)">' + body(s, "tired") + "</g>";
    if (k === "deadline" || k === "caffeinated") f = P("M286 120H262M292 156H270M286 192H262", "none", ' stroke="' + INK + '" stroke-width="5" stroke-linecap="round"') + f;
    return '<svg viewBox="0 0 300 300">' + g + f + (ADD[k] ? ADD[k]() : "") + "</svg>";
  }
  var pool = [];
  S.forEach(function (s, i) {
    var key = s[0].toLowerCase().replace(/ /g, "-");
    pool.push({ id: "ur-" + key, r: 6, s: i, k: "ur", jp: "機械学習", n: s[10], q: s[11] });
    M.forEach(function (m) { pool.push({ id: m[0] + "-" + key, r: m[1], s: i, k: m[0], jp: m[1] === 5 ? "統計" : "さかな", n: m[2] + " " + s[0], q: m[3] }); });
  });
  window.AnFish = { pool: pool, draw: draw, species: S.map(function (s) { return s[0]; }) };
})();
