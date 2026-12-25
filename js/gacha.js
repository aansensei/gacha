// The gacha. One camera looks at a sea under a bright sky: a pull dives below the surface, hooks something and hauls it out.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)");
  var PRICE = 160, KEY = "an_gacha";

  // Put a picture in art/<id>.webp and set art to 1: the card shows it in place of the drawing.
  var POOL = [
    { id: "fish-ascended", r: 6, jp: "魚、昇天。", art: 0, n: "The Fish, Ascended", q: "It believed in itself. There was no other evidence." },
    { id: "ground-truth", r: 6, jp: "真実", art: 0, n: "Ground Truth", q: "Everyone cites her. Nobody has met her." },
    { id: "p-value", r: 5, jp: "有意", art: 0, n: "p = 0.049", q: "Publishable. Do not ask how many times it was run." },
    { id: "null-knight", r: 4, jp: "帰無", art: 0, n: "The Null Hypothesis", q: "You may fail to reject him. He has never been accepted either." },
    { id: "random-forest", r: 5, jp: "迷いの森", art: 0, n: "Random Forest", q: "Five hundred trees, and she still asks for directions." },
    { id: "confounder", r: 5, jp: "黒幕", art: 0, n: "The Confounder", q: "It was him the whole time." },
    { id: "rubber-duck", r: 4, jp: "先輩", art: 0, n: "Rubber Duck, Senior Engineer", q: "Has fixed more bugs than you. Said nothing." },
    { id: "local-minimum", r: 4, jp: "ぬくぬく", art: 0, n: "Local Minimum", q: "There may be somewhere better. It is warm here." }
  ].concat(AnFish.pool, AnJunk.pool);
  // Names such as <center> are text: n and q are ready for innerHTML, t is the plain name.
  function esc(t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  var BY = {}; POOL.forEach(function (c) { BY[c.id] = c; c.t = c.n; c.n = esc(c.n); c.q = esc(c.q); });
  var TIER = { 1: "N", 2: "HN", 3: "R", 4: "SR", 5: "SSR", 6: "UR" };
  var TINT = { 1: [0.60, 0.74, 0.84], 2: [0.36, 0.86, 0.72], 3: [0.35, 0.80, 1], 4: [0.78, 0.45, 1], 5: [1, 0.76, 0.22], 6: [1, 0.62, 0.86] };
  var HEX = { 1: "#a9c1d1", 2: "#5fdcb8", 3: "#59cdff", 4: "#b98aff", 5: "#ffcb3d", 6: "#ff8fd0" };

  /* ---------- the odds ---------- */
  // UR 0.6%, SSR 2.4%, SR 12%, R 22%, HN 29%, N 34%. From pull 74 without UR its odds climb by 6 points a pull, and pull 90 is always UR. Every tenth pull is SR or better.
  var ODDS = [[5, 0.024], [4, 0.12], [3, 0.22], [2, 0.29], [1, 1]];
  function roll(s, rnd) {
    s.p5++; s.p4++;
    var ur = s.p5 >= 90 ? 1 : s.p5 > 73 ? 0.006 + 0.06 * (s.p5 - 73) : 0.006, x = rnd() - ur, r = 6, i = 0;
    while (x >= 0 && r > 1) { r = ODDS[i][0]; x -= ODDS[i][1]; i++; }
    if (r < 4 && s.p4 >= 10) r = 4;
    if (r === 6) s.p5 = 0; if (r > 3) s.p4 = 0;
    if (r === 6 && rnd() < 0.5) return "fish-ascended";
    var a = POOL.filter(function (c) { return c.r === r && c.id !== "fish-ascended"; }); return a[Math.floor(rnd() * a.length)].id;
  }

  /* ---------- what the visitor owns ---------- */
  var S = { g: 1600, taken: 0, p5: 0, p4: 0, own: {}, log: [], bust: 0 };
  try {
    var old = JSON.parse(localStorage.getItem(KEY) || "null");
    if (old && typeof old === "object") {
      ["g", "taken", "p5", "p4", "bust"].forEach(function (k) { if (isFinite(old[k]) && old[k] >= 0) S[k] = Math.floor(old[k]); });
      POOL.forEach(function (c) { var n = old.own && old.own[c.id]; if (n > 0) S.own[c.id] = Math.floor(n); });
      if (Array.isArray(old.log)) S.log = old.log.slice(0, 6).filter(function (l) { return Array.isArray(l) && isFinite(l[1]); });
    }
  } catch (e) { /* a private window keeps everything for this visit only */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* same as above */ } }
  function num(n) { return Math.round(n).toLocaleString("en-US"); }

  /* ---------- drawings ---------- */
  var INK = 'stroke="#12304f" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"';
  var BODY = "M62 226C108 122 282 78 424 176C444 190 460 200 478 210C462 240 436 262 404 278C292 346 128 330 62 226Z";
  var TAIL = "M462 208C520 130 566 104 604 40C628 116 606 170 578 212C616 254 626 318 590 392C560 322 512 280 462 208Z";
  function fishArt(up) {
    var a = up ? ["#fff", "#ffe9f1", "#ff7d9c", "#ffb8c9", "#ff9db5"] : ["#c5d6e2", "#a9bfcf", "#7f9ab0", "#93abbd", "#8aa3b7"], sc = "", x, y;
    for (y = 0; y < 5; y++) for (x = 0; x < 7; x++) sc += '<path d="M' + (232 + x * 34 + (y % 2) * 17) + " " + (142 + y * 34) + 'q17 26 34 0"/>';
    return '<svg viewBox="0 0 660 440"><defs><clipPath id="fb' + up + '"><path d="' + BODY + '"/></clipPath></defs>' +
      (up ? '<g class="halo"><ellipse cx="196" cy="42" rx="104" ry="25" fill="none" stroke="#fff3b8" stroke-width="22"/><ellipse cx="196" cy="42" rx="104" ry="25" fill="none" stroke="#ffc52e" stroke-width="11"/></g>' : "") +
      '<g ' + INK + '><path class="tail" d="' + TAIL + '" fill="' + a[3] + '"/>' +
      (up ? '<path class="fin" d="M214 122C238 40 330 6 432 34C412 74 418 122 446 190C370 134 300 108 214 122Z" fill="' + a[3] + '"/><path class="fin" d="M250 312C250 376 300 412 372 408C356 372 362 330 384 292Z" fill="' + a[3] + '"/>' :
        '<path d="M236 118C262 70 330 66 376 96C382 116 390 134 402 162C346 124 296 110 236 118Z" fill="' + a[3] + '"/>') +
      '<path d="' + BODY + '" fill="' + a[0] + '"/></g>' +
      '<g clip-path="url(#fb' + up + ')"><path d="M40 260C160 330 320 330 500 220V380H40Z" fill="' + a[1] + '"/>' +
      (up ? '<path d="M250 80C300 130 350 126 372 172C392 214 460 176 500 190V80Z" fill="' + a[2] + '"/><path d="M180 60C196 118 232 128 264 112L270 60Z" fill="' + a[2] + '"/><path d="M288 330C300 282 350 268 392 290L380 350Z" fill="' + a[2] + '"/>' : '<path d="M150 60C250 130 380 130 500 205V60Z" fill="' + a[2] + '"/>') +
      '<g fill="none" stroke="#12304f" stroke-opacity=".16" stroke-width="4">' + sc + "</g></g>" +
      '<g ' + INK + '><path d="M224 128C250 176 248 252 214 306" fill="none"/><path class="fin" d="M262 232C312 214 350 232 372 266C328 284 288 278 262 232Z" fill="' + a[4] + '"/><path d="M66 240C82 250 98 250 112 243" fill="none"/>' +
      (up ? '</g><g><ellipse cx="156" cy="196" rx="38" ry="44" fill="#12304f"/><ellipse cx="156" cy="202" rx="30" ry="34" fill="#17a6c9"/><ellipse cx="156" cy="216" rx="23" ry="19" fill="#7df0f2"/><ellipse cx="156" cy="198" rx="13" ry="17" fill="#0c2440"/><circle cx="143" cy="180" r="13" fill="#fff"/><circle cx="170" cy="216" r="7" fill="#fff"/><path d="M112 178C124 146 176 138 200 172" fill="none" stroke="#12304f" stroke-width="13" stroke-linecap="round"/><path d="M116 168L98 152M134 154L124 134M194 164L212 150" stroke="#12304f" stroke-width="8" stroke-linecap="round"/><ellipse cx="124" cy="256" rx="22" ry="10" fill="#ff8fab" opacity=".75"/></g>' :
        '<circle cx="158" cy="196" r="25" fill="#fff"/><circle cx="153" cy="198" r="9" fill="#12304f"/></g>') +
      "</svg>";
  }
  function T(x, y, s, t, f) { return '<text x="' + x + '" y="' + y + '" font-family="Dela Gothic One,sans-serif" font-size="' + s + '" text-anchor="middle" fill="' + (f || "#12304f") + '" stroke="none">' + t + "</text>"; }
  var DRAW = {
    "ground-truth": '<path d="M150 34 176 96 150 130 124 96Z" fill="#fff"/><path d="M150 34 176 96 150 130Z" fill="#8fe3f0"/><path d="M58 172C90 140 210 140 242 172C232 220 196 262 150 276C104 262 68 220 58 172Z" fill="#8a7bd0"/><path d="M58 172C90 140 210 140 242 172C220 196 80 196 58 172Z" fill="#7fe0a8"/><path d="m112 164 26 24 54-58" fill="none" stroke="#fff" stroke-width="30"/><path d="m112 164 26 24 54-58" fill="none" stroke="#12a27a" stroke-width="15"/>',
    "p-value": '<path d="M46 122 88 172 122 70 150 156 180 70 214 172 254 122 236 232H64Z" fill="#ffd34d"/><path d="M64 232H236V262H64Z" fill="#ff6f91"/><circle cx="150" cy="150" r="0"/>' + T(150, 214, 40, "0.049"),
    "null-knight": '<path d="M150 34 246 66V150C246 212 206 252 150 274C94 252 54 212 54 150V66Z" fill="#7fb4ea"/><path d="M150 34 246 66V150C246 212 206 252 150 274Z" fill="#4e86cf"/><circle cx="150" cy="146" r="50" fill="none" stroke="#fff" stroke-width="18"/><path d="M106 206 194 86" stroke="#fff" stroke-width="18"/>',
    "random-forest": '<path d="M84 232V262M150 238V272M222 232V262" stroke-width="16"/><path d="M84 62 134 150H110L142 232H26L58 150H34Z" fill="#46c08e"/><path d="M222 76 268 156H248L278 232H168L196 156H176Z" fill="#2fa386"/><path d="M150 92 196 172H174L204 244H96L126 172H104Z" fill="#8fe39b"/>' + T(150, 226, 56, "?"),
    "confounder": '<path d="M96 24V92M204 24V92M150 24V70" stroke-width="5"/><path d="M50 96C110 70 190 70 250 96C252 190 214 256 150 276C86 256 48 190 50 96Z" fill="#fff"/><path d="M150 77C190 77 220 83 250 96C252 190 214 256 150 276Z" fill="#c9b6f2"/><path d="M80 146C98 126 124 130 134 152C114 164 94 162 80 146ZM220 146C202 126 176 130 166 152C186 164 206 162 220 146Z" fill="#12304f"/><path d="M104 206C132 236 168 236 196 206" fill="none"/>',
    "rubber-duck": '<path d="M44 176C64 176 82 188 104 182C82 156 78 122 96 92C122 52 190 56 206 104C216 134 202 160 188 176C236 178 262 200 254 236C246 268 206 274 150 274C82 274 40 244 44 176Z" fill="#ffd94a"/><path d="M204 116 252 124C246 146 222 150 202 144Z" fill="#ff8a4c"/><path d="M118 114H190M118 114H92" fill="none"/><circle cx="134" cy="116" r="22" fill="#e9fbff"/><circle cx="182" cy="116" r="20" fill="#e9fbff"/><circle cx="138" cy="118" r="5" fill="#12304f"/><circle cx="186" cy="118" r="5" fill="#12304f"/><path d="M110 214C136 240 178 238 200 212" fill="none"/>',
    "local-minimum": '<path d="M24 84C70 84 78 250 150 250C222 250 214 40 276 40V276H24Z" fill="#6cc7d8"/><circle cx="150" cy="198" r="48" fill="#ffc2d1"/><path d="M126 196C132 204 140 204 146 196M158 196C164 204 172 204 178 196M146 218H158" fill="none"/>' + T(196, 138, 34, "z") + T(222, 104, 46, "z")
  };
  function art(c) {
    if (c.art) return '<img src="art/' + c.id + '.webp" alt="" draggable="false">';
    if (c.id === "fish-ascended") return fishArt(1);
    if (c.k) return (c.r > 3 ? AnFish : AnJunk).draw(c);
    return '<svg viewBox="0 0 300 300"><g ' + INK + ">" + DRAW[c.id] + "</g></svg>";
  }
  function stars(n) { var i, s = ""; for (i = 0; i < n; i++) s += '<svg viewBox="0 0 24 24" style="--i:' + i + '"><use href="#star"/></svg>'; return '<span class="card-stars" aria-label="' + n + ' stars">' + s + "</span>"; }
  function card(c, note) {
    return '<article class="card r' + c.r + (c.art ? " has-art" : "") + '"><div class="card-in"><span class="card-no">No. ' + String(POOL.indexOf(c) + 1).padStart(4, "0") + '</span><div class="card-art" aria-hidden="true">' + art(c) + '</div><div class="card-plate">' + stars(c.r) + "<h3>" + c.n + "</h3><p>" + c.q + "</p></div>" + (note ? '<span class="card-note">' + note + "</span>" : "") + '<span class="foil" aria-hidden="true"></span></div></article>';
  }
  // The card leans toward the pointer or finger, and the foil slides with it.
  function tilt(host) {
    host.addEventListener("pointermove", function (e) {
      var el = host.querySelector(".card"); if (!el || calm.matches) return;
      var b = el.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), y = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height));
      el.style.setProperty("--ry", ((x - 0.5) * 30).toFixed(1) + "deg"); el.style.setProperty("--rx", ((0.5 - y) * 24).toFixed(1) + "deg");
      el.style.setProperty("--fx", (x * 100).toFixed(0) + "%"); el.style.setProperty("--fy", (y * 100).toFixed(0) + "%");
    });
    host.addEventListener("pointerleave", function () { var el = host.querySelector(".card"); if (el) ["--rx", "--ry", "--fx", "--fy"].forEach(function (k) { el.style.removeProperty(k); }); });
  }

  /* ---------- the sea and the sky ---------- */
  // cam 0 is the first screen, 1 is deep water, below 0 is high in the sky. glow fills the water with the colour of the catch.
  var W = { cam: 0, glow: 0, col: TINT[3].slice(), shake: 0 };
  var world = $("world"), gl = world.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" }), U = {};
  var FRAG = [
    "precision highp float;uniform vec2 R;uniform float T,C,G;uniform vec3 K;",
    "float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}",
    "float f5(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}",
    // one bank of cumulus: round tops, flat feet, two tones like a painted anime sky
    "vec4 bank(vec2 p,float s,float o,float top){vec2 q=vec2(p.x*s+o,p.y*s*1.35);float hill=top*(.45+.9*n(vec2(p.x*s*.55+o*3.,o)));float d=f5(q*1.5)*1.15-smoothstep(0.,hill,p.y)*.72-.16;float l=f5((q+vec2(.13,.17))*1.5)*1.15-smoothstep(0.,hill,p.y+.09)*.72-.16;float a=smoothstep(.0,.035,d);float lit=smoothstep(-.02,.05,d-l+.035);vec3 c=mix(vec3(.62,.82,.95),vec3(1.),lit);c=mix(c,vec3(.80,.93,.99),smoothstep(.12,0.,p.y)*.7);return vec4(c,a);}",
    "vec3 sky(vec2 p,float a){vec3 c=mix(vec3(.70,.93,.98),vec3(.07,.47,.86),smoothstep(-.02,.75,p.y));c=mix(c,vec3(.03,.27,.68),smoothstep(.7,1.7,p.y));vec2 s=p-vec2(min(.74,a*.42),.50);float d=length(s);c+=vec3(1.,.95,.75)*(.32*exp(-d*3.2)+.9*smoothstep(.062,.05,d));",
    "vec4 b=bank(p,1.1,T*.006+3.,.62);c=mix(c,b.rgb*vec3(.90,.97,1.),b.a*.9*smoothstep(1.,.7,p.y));b=bank(p+vec2(0.,.02),1.9,T*.013+11.,.30);c=mix(c,b.rgb,b.a);b=vec4(0.);",
    "float up=smoothstep(-.06,-.34,C);if(up>0.){b=bank(p-vec2(0.,1.02),1.0,T*.02+5.,.62);c=mix(c,mix(vec3(.55,.80,.98),b.rgb,.82),b.a*up);b=bank(p-vec2(0.,.86),1.7,T*.045+23.,.40);c=mix(c,b.rgb,b.a*up);}","float w=f5(vec2(p.x*1.4+T*.01,p.y*7.));c=mix(c,vec3(1.),smoothstep(.55,.85,w)*.35*smoothstep(.55,.9,p.y));return c;}",
    "void main(){vec2 u=gl_FragCoord.xy/R;float a=R.x/R.y;float y=u.y-C*2.3,x=(u.x-.5)*a;float hor=.30;float edge=-.07+.018*sin(x*5.+T*1.3)+.010*sin(x*13.-T*2.1);vec3 c;",
    "if(y>hor){c=sky(vec2(x,y-hor),a);c=mix(c,vec3(.82,.97,.99),exp(-(y-hor)*26.)*.7);}",
    "else if(y>edge){float t=(hor-y)/(hor+.07);float z=1./(t*1.25+.035);vec2 q=vec2(x*z*1.5,z*2.2);float w=f5(q*1.3+vec2(T*.12,T*.35)),w2=n(q*3.1-vec2(T*.3,T*.2));c=mix(vec3(.36,.82,.92),vec3(.02,.45,.72),smoothstep(0.,.9,t));c=mix(c,vec3(.70,.95,.98),smoothstep(.52,.66,w)*.55);c=mix(c,vec3(.01,.34,.62),smoothstep(.46,.30,w)*.5);float g=exp(-pow((x-min(.74,a*.42))/(.10+t*.42),2.));c+=vec3(1.,.97,.84)*step(.72,w2*.55+w*.62)*(.18+g*1.1)*smoothstep(.95,.35,t);c+=K*G*.35;}",
    "else{float d=clamp((edge-y)/2.2,0.,1.);c=mix(vec3(.12,.80,.86),vec3(.01,.33,.58),smoothstep(0.,.5,d));c=mix(c,vec3(.005,.10,.28),smoothstep(.4,1.,d));vec2 L=vec2(x-.42,y-.75);float an=L.x/(-L.y+.2);float ry=n(vec2(an*9.+T*.10,T*.12))*n(vec2(an*21.-T*.16,3.));c+=vec3(.55,.95,1.)*pow(ry,1.4)*2.1*exp(-d*1.7);",
    "vec2 q=vec2(x,y)*7.;q+=.6*vec2(sin(q.y+T),cos(q.x-T*.8));float ca=abs(n(q+T*.4)-n(q.yx*1.1-T*.3));c+=vec3(.5,1.,.95)*pow(1.-ca,14.)*.35*exp(-d*7.);",
    "vec2 m=vec2(x,u.y-.44);float r=length(m*vec2(.9,1.));c+=K*G*(.95*exp(-r*3.)+.28*exp(-r*1.));float an2=atan(m.y,m.x);c+=K*G*G*.32*pow(n(vec2(an2*5.+T*.3,2.))*n(vec2(an2*11.-T*.4,7.)),1.2)*exp(-r*.9)*3.;",
    "c+=vec3(.8,1.,1.)*smoothstep(.022,.0,edge-y)*.9;c+=vec3(.6,.95,1.)*exp(-(edge-y)*16.)*.35;}",
    "c*=1.-.16*dot(u-.5,u-.5)*2.;gl_FragColor=vec4(c,1.);}"].join("\n");
  function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  if (gl) {
    try {
      var P = gl.createProgram();
      gl.attachShader(P, shader(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}")); gl.attachShader(P, shader(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(P); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(P, "p"), 2, gl.FLOAT, false, 0, 0);
      ["R", "T", "C", "G", "K"].forEach(function (k) { U[k] = gl.getUniformLocation(P, k); });
      world.addEventListener("webglcontextlost", function (e) { e.preventDefault(); gl = null; document.body.classList.add("no-gl"); });
    } catch (e) { console.warn(e.message); gl = null; }
  }
  if (!gl) document.body.classList.add("no-gl");

  /* ---------- line, shadows, bubbles, spray ---------- */
  var fx = $("fx"), g2 = fx.getContext("2d"), vw = 0, vh = 0, dpr = 1;
  var SHADE = [BODY, TAIL, "M214 122C238 40 330 6 432 34C412 74 418 122 446 190Z", "M250 312C250 376 300 412 372 408C356 372 362 330 384 292Z"].map(function (d) { return new Path2D(d); });
  var F = { on: false, hook: 0, catchR: 0, near: 0, bite: 0, hold: 0, lines: 0, bits: [], bubbles: [], school: [], rings: [] };
  function size() {
    vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    var q = Math.min(1.25, dpr); world.width = Math.round(vw * q); world.height = Math.round(vh * q); if (gl) gl.viewport(0, 0, world.width, world.height);
    fx.width = Math.round(vw * dpr); fx.height = Math.round(vh * dpr);
  }
  addEventListener("resize", size); size();
  function rgba(c, a) { return "rgba(" + c.map(function (v) { return Math.round(v * 255); }).join(",") + "," + a + ")"; }
  function spray(n, power) {
    for (var i = 0; i < n; i++) { var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.1, v = power * (0.35 + Math.random()); F.bits.push({ x: vw / 2 + (Math.random() - 0.5) * vw * 0.12, y: vh * 0.62, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2 + Math.random() * Math.random() * 15, c: Math.random() < 0.55 ? "#ffffff" : Math.random() < 0.5 ? "#a8f0fb" : rgba(W.col, 1), life: 1 }); }
  }
  function shadowFish(x, y, s, alpha, flip, t) {
    g2.save(); g2.translate(x, y); g2.rotate(Math.sin(t * 2.2 + s) * 0.05); g2.scale(flip ? -s : s, s); g2.translate(-330, -215);
    g2.fillStyle = "rgba(2,22,52," + alpha + ")"; SHADE.forEach(function (d) { g2.fill(d); }); if (alpha === 1) { g2.shadowColor = "transparent"; SHADE.forEach(function (d) { g2.fill(d); }); } g2.restore();
  }
  function drawFx(t, dt) {
    g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.clearRect(0, 0, vw, vh);
    var deep = Math.max(0, Math.min(1, W.cam * 1.6 - 0.35)), cx = vw / 2, hy = vh * (0.44 * F.hook), sway = Math.sin(t * 1.6) * 7;
    if (deep > 0.02) {
      F.school.forEach(function (f) { f.x += f.v * dt; if (f.x > vw + 160) f.x = -160; if (f.x < -160) f.x = vw + 160; shadowFish(f.x, f.y * vh, f.s, 0.30 * deep, f.v > 0, t + f.y * 9); });
      if (F.near > 0) {
        var r = F.catchR, full = Math.min(vw, vh * 1.3), s = (r === 5 ? 1.75 : r === 4 ? 0.62 : 0.2) * full / 640, e = 1 - Math.pow(1 - F.near, 2.4), side = F.side;
        var x = cx + side * (1 - e) * vw * (r === 5 ? 1.5 : 0.85) + side * s * 268 * (r === 5 ? 0.55 : 1), y = vh * 0.44 + (1 - e) * vh * 0.2 + (r === 5 ? s * 25 : 0);
        g2.save(); g2.globalAlpha = 0.93 * deep; g2.shadowColor = rgba(W.col, 0.95); g2.shadowBlur = (14 + 50 * W.glow) * dpr; shadowFish(x + F.bite * Math.sin(t * 60) * 4, y, s, 1, side < 0, t); g2.restore();
        if (r === 5 && F.near > 0.55) { var ex = x + (side < 0 ? 1 : -1) * s * 174, ey = y - s * 19, o = Math.min(1, (F.near - 0.55) * 5); g2.save(); g2.shadowColor = "#ffd23d"; g2.shadowBlur = 60 * dpr; g2.fillStyle = "#fff2b0"; g2.beginPath(); g2.ellipse(ex, ey, s * 24, s * 27 * o, 0, 0, 7); g2.fill(); g2.fillStyle = "#12304f"; g2.beginPath(); g2.ellipse(ex, ey, s * 7, s * 20 * o, 0, 0, 7); g2.fill(); g2.restore(); }
      }
    }
    if (F.hook > 0) {
      g2.strokeStyle = "rgba(255,255,255,.92)"; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(cx, -10); g2.quadraticCurveTo(cx + sway * (2 - F.hold * 2), hy * 0.5, cx + sway * (1 - F.hold), hy); g2.stroke();
      g2.save(); g2.translate(cx + sway * (1 - F.hold), hy); g2.shadowColor = rgba(W.col, 1); g2.shadowBlur = 26 * dpr; g2.lineWidth = 5; g2.lineCap = "round"; g2.strokeStyle = "#fff"; g2.beginPath(); g2.moveTo(0, 0); g2.lineTo(0, 20); g2.arc(-10, 20, 10, 0, Math.PI * 0.95); g2.stroke(); g2.restore();
    }
    F.bubbles.forEach(function (b) { b.y -= b.v * dt; b.x += Math.sin(t * 3 + b.p) * 14 * dt; if (b.y < -20) { b.y = vh + 20; b.x = Math.random() * vw; } g2.globalAlpha = deep * 0.75; g2.strokeStyle = "#d6fbff"; g2.lineWidth = 1.5; g2.beginPath(); g2.arc(b.x, b.y, b.r, 0, 7); g2.stroke(); g2.beginPath(); g2.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.22, 0, 7); g2.stroke(); });
    g2.globalAlpha = 1;
    F.bits = F.bits.filter(function (b) { b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt * 0.62; if (b.life <= 0 || b.y > vh + 40) return false; g2.globalAlpha = Math.min(1, b.life * 2.5); g2.fillStyle = b.c; g2.beginPath(); g2.ellipse(b.x, b.y, b.r * 0.8, b.r * (1 + Math.min(1.2, Math.abs(b.vy) / 900)), Math.atan2(b.vy, b.vx) + Math.PI / 2, 0, 7); g2.fill(); return true; });
    F.rings = F.rings.filter(function (o) { o.t += dt; var k = o.t / 0.7; if (k >= 1) return false; g2.globalAlpha = 1 - k; g2.strokeStyle = o.c; g2.lineWidth = 26 * (1 - k); g2.beginPath(); g2.arc(cx, vh * o.y, Math.pow(k, 0.5) * Math.max(vw, vh) * 0.6, 0, 7); g2.stroke(); return true; });
    g2.globalAlpha = 1;
    if (F.lines > 0) { // manga focus lines, redrawn a dozen times a second like hand drawn frames
      var seed = Math.floor(t * 14), R = Math.hypot(vw, vh) * 0.6, i, a, w, inner; g2.fillStyle = "rgba(255,255,255," + 0.92 * F.lines + ")";
      for (i = 0; i < 84; i++) { var q = Math.abs(Math.sin(i * 91.7 + seed * 13.3)) , z = Math.abs(Math.sin(i * 37.1 + seed * 7.9)); a = (i + q) / 84 * Math.PI * 2; w = 0.006 + z * 0.016; inner = R * (0.44 + q * 0.3); g2.beginPath(); g2.moveTo(cx + Math.cos(a) * inner, vh * 0.44 + Math.sin(a) * inner); g2.lineTo(cx + Math.cos(a - w) * R * 1.3, vh * 0.44 + Math.sin(a - w) * R * 1.3); g2.lineTo(cx + Math.cos(a + w) * R * 1.3, vh * 0.44 + Math.sin(a + w) * R * 1.3); g2.fill(); }
    }
  }
  var last = 0, T0 = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) return;
    var t = (now - T0) / 1000 + 40, dt = Math.min(0.05, (now - last) / 1000); last = now; if (calm.matches) t = 40;
    if (gl) { gl.uniform2f(U.R, world.width, world.height); gl.uniform1f(U.T, t); gl.uniform1f(U.C, W.cam); gl.uniform1f(U.G, W.glow); gl.uniform3f(U.K, W.col[0], W.col[1], W.col[2]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    if (F.on) drawFx(t, dt);
    W.shake *= Math.pow(0.02, dt); var k = W.shake > 0.3 ? "translate(" + (Math.random() - 0.5) * W.shake + "px," + (Math.random() - 0.5) * W.shake + "px) scale(1.03)" : ""; world.style.transform = k; fx.style.transform = k;
  }
  requestAnimationFrame(frame);

  /* ---------- sound ---------- */
  // js/sound.js owns the files and the switch. Without it every call is silent.
  function play(name, vol, loop) { return window.AnSound ? AnSound.play(name, vol, loop) : null; }

  /* ---------- one pull, from the dive to the haul ---------- */
  var show = $("show"), stage = $("stage"), run = 0, skip = false, wake = null, busy = false;
  function wait(ms) { return new Promise(function (ok) { if (skip) return ok(); var id = setTimeout(done, ms); function done() { clearTimeout(id); wake = null; ok(); } wake = done; }); }
  function tween(ms, ease, step) {
    return new Promise(function (ok) { var t0 = performance.now(); (function f() { var k = skip ? 1 : Math.min(1, (performance.now() - t0) / ms); step(ease(k)); if (k < 1) requestAnimationFrame(f); else ok(); })(); });
  }
  var IO = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }, OUT = function (k) { return 1 - Math.pow(1 - k, 3); }, IN = function (k) { return k * k * k; };
  function flash(cls) { var f = $("flash"); f.className = "flash"; void f.offsetWidth; f.className = "flash go " + (cls || ""); }
  function colour(r) { W.col = TINT[r].slice(); F.rings.push({ t: 0, c: HEX[r], y: 0.44 }); }
  function paint() { $("gems").textContent = num(S.g); $("albumCount").textContent = Object.keys(S.own).length + "/" + POOL.length; $("pity").textContent = S.p5 ? "Guaranteed 5 stars in " + (90 - S.p5) + (90 - S.p5 === 1 ? " pull." : " pulls.") : "Guaranteed 5 stars within 90 pulls."; }

  async function pull(count) {
    if (busy) return;
    if (S.g < PRICE * count) { AnGacha.openBank("You are short " + num(PRICE * count - S.g) + " diamonds. Luckily, we have no standards."); return; }
    busy = true; S.g -= PRICE * count; var got = [], fresh = [], i;
    for (i = 0; i < count; i++) { var id = roll(S, Math.random); fresh.push(!S.own[id]); S.own[id] = (S.own[id] || 0) + 1; got.push(BY[id]); }
    save(); paint();
    var best = Math.max.apply(null, got.map(function (c) { return c.r; })), me = ++run; skip = false;
    stage.innerHTML = ""; stage.className = "stage"; $("results").hidden = true; $("skip").hidden = false; $("count").textContent = ""; $("say").textContent = "";
    document.body.classList.add("diving"); if (!show.open) show.showModal(); $("skip").focus({ preventScroll: true });
    if (!calm.matches) await cast(best, me); else W.cam = -0.5;
    if (me !== run) return;
    for (i = 0; i < count && !skip; i++) { await reveal(got[i], fresh[i], i, count); if (me !== run) return; }
    finish(got, fresh, count);
  }

  async function cast(best, me) {
    var i, from = W.cam; F.on = true; F.hook = 0; F.near = 0; F.bite = 0; F.hold = 0; F.lines = 0; F.bits = []; F.rings = []; F.catchR = best; F.side = Math.random() < 0.5 ? 1 : -1; W.col = TINT[3].slice(); W.glow = 0;
    F.bubbles = []; for (i = 0; i < 46; i++) F.bubbles.push({ x: Math.random() * vw, y: Math.random() * vh, r: 2 + Math.random() * 8, v: 50 + Math.random() * 130, p: Math.random() * 7 });
    F.school = []; for (i = 0; i < 9; i++) F.school.push({ x: Math.random() * vw, y: 0.12 + Math.random() * 0.8, s: 0.05 + Math.random() * 0.09, v: (Math.random() < 0.5 ? -1 : 1) * (25 + Math.random() * 55) });
    play("dive", 0.8);
    tween(1500, OUT, function (k) { if (me === run) F.hook = k; });
    await tween(1350, IO, function (k) { W.cam = from + (1 - from) * k; }); if (me !== run) return;
    play("approach", 0.7);
    await tween(best === 5 ? 1900 : best === 4 ? 1350 : 1000, OUT, function (k) { F.near = k; W.glow = 0.22 * k; if (best === 5 && !skip) W.shake = Math.max(W.shake, k * 7); }); if (me !== run) return;
    if (!skip) { play("bite", 1); F.bite = 1; F.lines = 1; W.shake = 22; await wait(430); tween(300, OUT, function (k) { F.lines = 1 - k; }); }
    if (!skip) await reel(best, me); if (me !== run) return;
    $("reel").hidden = true; play("breach", 1); F.hold = 1; F.lines = skip ? 0 : 1;
    await tween(620, IN, function (k) { W.cam = 1 - 1.5 * k; F.hook = 1 - k; F.near = Math.max(0, 1 - k * 1.6); }); if (me !== run) return;
    F.lines = 0; F.near = 0; F.hook = 0; W.glow = 0; if (!skip) { flash("f" + best); W.shake = 30; spray(best === 5 ? 230 : 130, vh * 1.5); F.rings.push({ t: 0, c: "#fff", y: 0.6 }); }
  }

  // The bar fills by itself, and faster with every tap. The colour of the water gives the catch away on the way up.
  function reel(best, me) {
    var box = $("reel"), fill = $("reelFill"), p = 0, at = 3, t = performance.now(), held = false; box.hidden = false;
    var tap = function (e) { if (e.target.closest && e.target.closest("#skip")) return; held = true; p += 0.075; W.shake = Math.max(W.shake, 9); play("tap", 0.4); box.classList.remove("hit"); void box.offsetWidth; box.classList.add("hit"); }, up = function () { held = false; };
    var key = function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); tap({ target: stage }); held = false; } };
    show.addEventListener("pointerdown", tap); addEventListener("pointerup", up); show.addEventListener("keydown", key); var hum = play("reel", 0.5, true);
    return new Promise(function (ok) {
      (function f() {
        var n = performance.now(); p += (n - t) / 1000 * (held ? 0.62 : 0.30); t = n; F.hold = Math.min(1, p); W.glow = 0.25 + p * 0.75;
        if (best >= 4 && at === 3 && p > 0.42) { at = 4; colour(4); W.shake = 16; play("upgrade", 0.8); }
        if (best === 5 && at === 4 && p > 0.78) { at = 5; colour(5); W.shake = 34; flash("f5 soft"); play("upgrade", 1); }
        fill.style.transform = "scaleX(" + Math.min(1, p) + ")"; box.dataset.r = at;
        if (p < 1 && !skip && me === run) return requestAnimationFrame(f);
        show.removeEventListener("pointerdown", tap); removeEventListener("pointerup", up); show.removeEventListener("keydown", key); if (hum) hum.stop(); if (best > at) W.col = TINT[best].slice(); ok();
      })();
    });
  }

  function reveal(c, fresh, i, count) {
    return new Promise(function (ok) {
      (async function () {
        $("count").textContent = count > 1 ? i + 1 + " / " + count : ""; W.col = TINT[c.r].slice(); stage.innerHTML = "";
        if (c.r === 5 && !calm.matches) {
          var z = $("cutin"); z.innerHTML = '<div class="cutin-band"><div class="cutin-art">' + art(c) + "</div></div>"; z.className = "cutin go"; play("cutin", 1); F.lines = 0.8; await wait(1250); z.className = "cutin"; z.innerHTML = ""; F.lines = 0; if (skip) return ok(); flash("f5"); W.shake = 34;
        }
        stage.className = "stage r" + c.r; stage.innerHTML = '<span class="rays" aria-hidden="true"></span><span class="burst" aria-hidden="true"></span><div class="drop">' + card(c, fresh ? "New" : "x" + S.own[c.id]) + "</div>";
        if (!calm.matches) { spray(c.r === 5 ? 170 : c.r === 4 ? 80 : 26, vh * (c.r === 5 ? 1.4 : 0.95)); F.rings.push({ t: 0, c: HEX[c.r], y: 0.47 }); }
        play("reveal-" + c.r, 0.9); $("say").textContent = c.n + ", " + c.r + " stars. " + c.q;
        var t0 = performance.now(), hold = c.r === 5 ? 900 : 260, off = function () { show.removeEventListener("click", next); show.removeEventListener("keydown", key); wake = null; ok(); };
        var next = function (e) { if (e.target.closest("#skip") || performance.now() - t0 < hold) return; off(); }, key = function (e) { if ((e.key === " " || e.key === "Enter" || e.key === "ArrowRight") && !e.repeat && !(e.target.closest && e.target.closest("#skip") && e.key !== "ArrowRight")) { e.preventDefault(); if (performance.now() - t0 >= hold) off(); } };
        show.addEventListener("click", next); show.addEventListener("keydown", key); wake = off; stage.focus({ preventScroll: true });
      })();
    });
  }

  function finish(got, fresh, count) {
    $("cutin").className = "cutin"; $("cutin").innerHTML = ""; $("reel").hidden = true; F.lines = 0; F.near = 0; F.hook = 0; W.glow = 0; W.cam = -0.5; F.on = true;
    stage.innerHTML = ""; stage.className = "stage"; $("skip").hidden = true; $("count").textContent = ""; wake = null; skip = false;
    $("haul").innerHTML = got.map(function (c, i) { return '<li class="mini r' + c.r + '" style="--i:' + i + '"><span class="mini-art" aria-hidden="true">' + art(c) + "</span><b>" + c.n + "</b>" + stars(c.r) + (fresh[i] ? "<em>New</em>" : "") + "</li>"; }).join("");
    $("haul").className = count === 1 ? "one" : ""; $("again").innerHTML = "<strong>Pull x" + count + " again</strong><span>" + num(PRICE * count) + "</span>"; $("again").dataset.n = count; $("results").hidden = false; busy = false; $("again").focus({ preventScroll: true });
    if (got.every(function (c) { return c.r === 3; }) && count === 1) $("say").textContent = "You got " + got[0].n;
  }
  function home() { run++; busy = false; if (show.open) show.close(); document.body.classList.remove("diving"); var a = W.cam, me = run; skip = false; tween(calm.matches ? 1 : 900, IO, function (k) { if (me === run) W.cam = a * (1 - k); }).then(function () { if (me === run) { F.on = false; g2.clearRect(0, 0, fx.width, fx.height); } }); }

  /* ---------- what bank.js builds on ---------- */
  window.AnGacha = {
    get state() { return S; }, set state(v) { S = v; }, pool: POOL, by: BY, tier: TIER, save: save, paint: paint, num: num, art: art, card: card, tilt: tilt, play: play, calm: calm,
    openBank: function () { /* bank.js puts the real one here */ }
  };

  /* ---------- album and buttons ---------- */
  $("openRates").addEventListener("click", function () { $("rates").showModal(); });
  document.querySelectorAll("dialog").forEach(function (d) { if (d !== show) d.addEventListener("click", function (e) { if (e.target === d) d.close(); }); });
  document.querySelectorAll("[data-pull]").forEach(function (b) { b.addEventListener("click", function () { pull(+b.dataset.pull); }); });
  $("again").addEventListener("click", function (e) { e.stopPropagation(); pull(+this.dataset.n); }); $("done").addEventListener("click", function (e) { e.stopPropagation(); home(); });
  function doSkip() { skip = true; if (wake) wake(); }
  $("skip").addEventListener("click", function (e) { e.stopPropagation(); doSkip(); });
  show.addEventListener("cancel", function (e) { e.preventDefault(); if (busy) doSkip(); else home(); });
  
  // Back goes to the page the visitor came from, and names it.
  var back = document.querySelector(".back"), NAMES = { "/": "Home", "/about/": "About Me", "/experience/": "Experience", "/projects/": "Projects", "/contact/": "Contact", "/blog/": "Blog" };
  try { var ref = new URL(document.referrer); if (ref.origin === location.origin && ref.pathname !== location.pathname) { $("backName").textContent = "Back to " + (NAMES[ref.pathname] || "the last page"); back.href = ref.pathname; back.addEventListener("click", function (e) { if (history.length > 1 && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); history.back(); } }); } } catch (e) { /* opened directly: the link leads to Home */ }

  $("heroArt").innerHTML = art(POOL[0]); stage.tabIndex = -1; paint(); document.body.classList.add("ready");
})();
