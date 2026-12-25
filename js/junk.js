// The 177 cards in the pool: 49 programmer jokes kept from 63, and 32 sea-floor objects in 2-star and 3-star versions.
(function () {
  "use strict";
  var INK = "#16325c";
  var J = [
    ["url", "guthib.com", "You spelled it wrong."], ["code", 'helloworld("print")', "Technically, everything is there."], ["git", "git commit .env", "Public for four seconds. That was enough."], ["url", "localhost:3000", "Here is the link. It works for me."],
    ["git", 'commit -m "fix"', "It did not."], ["git", 'commit -m "fix fix"', "It did, but only the other thing."], ["git", 'commit -m "asdfgh"', "A clear and honest message."], ["git", 'commit -m "final"', "There were 31 more."],
    ["git", 'commit -m "wip"', "In progress since March."], ["git", "git push --force", "Confidence is not competence."], ["git", "git blame", "It was you."], ["git", "<<<<<<< HEAD", "Submitted like this."],
    ["git", "add node_modules", "412 MB of trust."], ["git", "detached HEAD", "Same."], ["git", "push # Fri 4:59 PM", "See you on Saturday."], ["git", "git reset --hard", "What work?"],
    ["code", "while (true) {", "Back in a moment."], ["code", "if (x = true)", "Well, it is now."], ["code", "i++ // adds two", "The comment is from 2014."], ["code", "// TODO", "Since 2019."],
    ["code", 'console.log("here")', "Professional debugging."], ["code", 'console.log("here2")', "Advanced professional debugging."], ["code", "sleep(5000)", "Fixes the race. Nobody wins."], ["code", "except: pass", "What error?"],
    ["code", "catch (e) {}", "Caught and released."], ["code", "return true;", "All tests pass."], ["code", "x = x", "Just in case."], ["code", "0.1 + 0.2", "0.30000000000000004"],
    ["code", "[] + {}", "[object Object]"], ["code", '"1" + 1', "Eleven, obviously."], ["code", "temp2_final_ok", "Holds up the whole building."], ["code", "!isNotDisabled", "Yes. No. Yes."],
    ["code", "SELECT *", "All of it. Every time."], ["code", "DELETE FROM users", "No WHERE. No job."], ["code", "from utils import *", "Something in there works."], ["code", "null", "There is nothing here, and it still crashed."],
    ["code", "!important", "So is everything else."], ["code", "z-index: 99999", "Still behind the menu."], ["code", "margin: -3px", "Do not touch."], ["code", "<center>", "Still works. Still illegal."],
    ["code", "sudo !!", "I said please."], ["code", "chmod 777", "Everyone is invited."], ["code", ":q!", "The only way out."], ["code", "<div><div><div>", "Somewhere in there is a button."],
    ["err", "undefined is not a function", "Neither am I."], ["err", "Segmentation fault", "Core dumped. So dramatic."], ["err", "Error: Success", "The operation failed successfully."], ["err", "Unknown error", "At least it is honest."],
    ["err", "CORS", "No."], ["err", "Kernel died", "It had 40 cells and a family."], ["err", "CUDA out of memory", "Tried to allocate 2 KB."], ["err", "loss: nan", "Epoch 1 of 300."],
    ["err", "accuracy: 100%", "You trained on the test set."], ["err", "99%", "Since yesterday."], ["err", "Cannot reproduce", "Ticket closed. User still crying."], ["err", "404", "You found it."],
    ["file", "passwords.txt", "On the desktop. For safety."], ["file", "Untitled47.ipynb", "This is the important one."], ["file", "New Folder (9)", "Contains New Folder (10)."], ["file", "backup_old_REAL", "Empty."],
    ["file", "data.csv.xlsx.csv", "It has been through things."], ["file", "README.md", "Coming soon."], ["file", "final_v7_REAL.pdf", "Not the final version."]
  ];

  function esc(t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function T(x, y, s, t, f, m) { return '<text x="' + x + '" y="' + y + '" font-family="' + (m ? "ui-monospace,Menlo,Consolas,monospace" : "'M PLUS 1p',sans-serif") + '" font-weight="800" font-size="' + s + '" text-anchor="middle" fill="' + (f || INK) + '" stroke="none">' + esc(t) + "</text>"; }
  function P(d, f, x) { return '<path d="' + d + '" fill="' + (f || "none") + '"' + (x || "") + "/>"; }
  function big(t, y, f) {
    var p = t.length > 13 && t.indexOf(" ") > 0 ? (function () {
      var w = t.split(" "), a = "", b = "";
      while (w.length && (a + w[0]).length <= Math.ceil(t.length / 2) + 1) a += (a ? " " : "") + w.shift();
      if (!a) a = w.shift();
      b = w.join(" ");
      return b ? [a, b] : [a];
    })() : [t];
    var n = Math.max.apply(null, p.map(function (l) { return l.length; }));
    var s = Math.min(44, 224 / (n * 0.62));
    return p.map(function (l, i) { return T(150, (y + s * 0.34 + (i - (p.length - 1) / 2) * s * 1.24).toFixed(1), s.toFixed(1), l, f, 1); }).join("");
  }

  function meme(j) {
    var kind = j[0], label = j[1];
    var s = '<g stroke="' + INK + '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">';
    if (kind === "file") {
      return s +
        P("M78 36H194L244 86V278H78Z", "#b8d4e6", ' stroke="none"') +
        P("M70 28H186L236 78V268H70Z", "#ffffff") +
        P("M70 28H92V268H70Z", "#eef6fb", ' stroke="none"') +
        P("M186 28V78H236Z", "#bfe3f3") +
        P("M186 78H236L186 92Z", "#8fbcd6", ' stroke="none"') +
        P("M98 66H158M98 94H204M98 122H184M98 250H174", "none", ' stroke="#b5cddc" stroke-width="5"') +
        P("M24 156L34 166V240L24 230Z", "#187da3", ' stroke="none"') +
        P("M22 152H278V234H22Z", "#22a7d6") +
        P("M22 152H278V170H22Z", "#5ad0f5", ' stroke="none"') +
        P("M22 152H278V234H22Z", "none") +
        P("M24 234H276V244H24Z", "#157a9e", ' opacity=".35" stroke="none"') +
        "</g>" +
        big(label, 194, "#ffffff");
    }
    if (kind === "url") {
      return s +
        P("M28 66H284V256H28Z", "#8eb4ce", ' stroke="none"') +
        P("M20 52H124L138 66H280V248H20Z", "#ffffff") +
        P("M20 52H124L138 66H280V128H20Z", "#cdeaf6") +
        P("M20 52H124L138 66H20Z", "#ffffff", ' stroke="none"') +
        P("M20 128H280", "none", ' stroke-width="4"') +
        P("M34 80H266V116H34Z", "#ffffff", ' stroke-width="4"') +
        P("M238 60l6 6m0 -6l-6 6", "none", ' stroke-width="3.5"') +
        P("M44 102V94a6 6 0 0 1 12 0v8", "none", ' stroke-width="3"') +
        '<rect x="42" y="96" width="16" height="12" rx="2" fill="#2fb5dd" stroke-width="2.5"/>' +
        P("M38 154H98V192H38Z", "#e4f1f8", ' stroke="none"') +
        P("M114 156H246M114 176H212M38 206H98", "none", ' stroke="#c3d9e6" stroke-width="6"') +
        P("M28 248H272", "none", ' stroke="#d9eaf3" stroke-width="4"') +
        P("M244 154L262 172L244 190Z", "#eaf6fd", ' stroke="none"') +
        "</g>" +
        T(164, 105, Math.min(22, 174 / (label.length * 0.62)).toFixed(1), label, INK, 1) +
        T(178, 224, 30, "( ._. )", INK, 0);
    }
    if (kind === "err") {
      return s +
        P("M36 46H286V230H36Z", "#dfebf3", ' stroke-width="4"') +
        P("M36 46H286V76H36Z", "#d98ca0", ' stroke-width="4"') +
        P("M26 56H278V242H26Z", "#eff6fa", ' stroke-width="4"') +
        P("M26 56H278V86H26Z", "#ea6e8d", ' stroke-width="4"') +
        P("M16 66H268V254H16Z", "#b8cde0", ' stroke="none"') +
        P("M16 64H268V248H16Z", "#ffffff") +
        P("M16 64H268V100H16Z", "#e03d62") +
        P("M16 64H268V76H16Z", "#f26b89", ' stroke="none"') +
        P("M16 64H268V100H16Z", "none") +
        P("M240 74l14 14M254 74l-14 14", "none", ' stroke="#ffffff" stroke-width="4"') +
        P("M34 74L48 92H20Z", "#ffe066", ' stroke-width="3"') +
        P("M34 80v6", "none", ' stroke-width="3"') +
        '<rect x="86" y="202" width="112" height="34" rx="5" fill="#9bc0d6" stroke="none" transform="translate(3 4)"/>' +
        '<rect x="86" y="200" width="112" height="34" rx="5" fill="#e6f2f9" stroke-width="4"/>' +
        P("M94 206H190", "none", ' stroke="#ffffff" stroke-width="3"') +
        "</g>" +
        big(label, 148, INK) +
        T(142, 223, 16.5, "OK, I guess", INK, 0);
    }
    // Retro monitor terminal for git and code cards.
    var isGit = kind === "git";
    var bar = isGit ? "#ff8b5c" : "#6ed4f2";
    var barHi = isGit ? "#ffb899" : "#b8eeff";
    var scr = isGit ? "#2a233d" : "#122b46";
    var txtCol = isGit ? "#ffd8bf" : "#a8f4df";
    var stat = isGit ? "main * dirty" : "Ln 1, Col 1";
    return s +
      P("M30 62H286V258H30Z", "#8fb4ce", ' stroke="none"') +
      P("M20 50H278V248H20Z", "#dce8f2") +
      P("M20 50H278V84H20Z", bar) +
      P("M20 50H278V62H20Z", barHi, ' stroke="none"') +
      P("M20 50H278V84H20Z", "none") +
      '<circle cx="40" cy="67" r="5.5" fill="#ffffff" stroke-width="2.5"/>' +
      '<circle cx="58" cy="67" r="5.5" fill="#ffffff" stroke-width="2.5"/>' +
      '<circle cx="76" cy="67" r="5.5" fill="#ffffff" stroke-width="2.5"/>' +
      P("M30 92H268V236H30Z", scr) +
      P("M36 98H116L62 230H36Z", "#ffffff", ' opacity=".06" stroke="none"') +
      P("M30 212H268V236H30Z", isGit ? "#3e335c" : "#1c3d61", ' stroke="none"') +
      P("M30 212H268", "none", ' stroke-width="3"') +
      P("M42 204h14", "none", ' stroke="' + txtCol + '" stroke-width="4.5"') +
      "</g>" +
      T(202, 229, 13.5, stat, "#d7eefc", 1) +
      T(58, 229, 14, isGit ? "git" : "sh", barHi, 1) +
      big(label, 150, txtCol);
  }

  // Thirty-two sea floor finds with two tones, material detail, and navy ink outlines.
  var O = [
    ["Seaweed", "Not a fish. Tastes like almost one.",
      P("M92 276C58 226 120 202 88 150C70 116 104 92 90 44C132 92 104 124 124 158C146 206 98 226 122 276Z", "#2c8c62") +
      P("M92 276C72 228 118 202 92 150C80 122 100 94 94 56", "none", ' stroke="#72dba3" stroke-width="4"') +
      P("M160 276C190 222 142 196 172 142C192 104 160 76 186 26C214 82 194 116 208 158C222 210 176 230 194 276Z", "#47ba82") +
      P("M176 272C190 222 156 196 178 144C192 108 176 80 186 44", "none", ' stroke="#9bf0c2" stroke-width="4"') +
      '<circle cx="116" cy="144" r="9" fill="#5fd196"/><circle cx="164" cy="186" r="10" fill="#5fd196"/><circle cx="204" cy="124" r="8" fill="#5fd196"/>' +
      P("M60 274H238", "none", ' stroke-width="8"')],
    ["Moss", "Grew on a rock. Will grow on you.",
      P("M36 258C28 176 92 126 158 130C234 134 276 198 264 258Z", "#7d92a3") +
      P("M148 132C218 136 264 196 254 258H166C188 220 178 168 148 132Z", "#5e7385", ' stroke="none"') +
      P("M48 208C42 148 96 112 156 114C216 116 262 152 262 204C244 218 232 194 214 208C198 224 180 196 162 212C140 228 124 194 104 212C84 226 68 200 48 208Z", "#52b365") +
      P("M70 162C102 124 166 118 222 144", "none", ' stroke="#9be59a" stroke-width="6"') +
      P("M108 118l4 -18M154 112l-2 -18M198 124l8 -16", "none", ' stroke="#2f7d43" stroke-width="5"') +
      '<circle cx="96" cy="232" r="5" fill="#4f6374" stroke="none"/><circle cx="212" cy="234" r="6" fill="#4f6374" stroke="none"/>' +
      P("M36 258C28 176 92 126 158 130C234 134 276 198 264 258Z", "none")],
    ["Boot", "Size 43. Left. The right one is a legend.",
      P("M104 38H194V176C236 184 266 208 266 250H84C80 220 104 198 104 168Z", "#a86b45") +
      P("M104 38H130V178C122 202 104 218 108 250H84C80 220 104 198 104 168Z", "#7d4b2d", ' stroke="none"') +
      P("M94 34H204V68H94Z", "#d1986c") +
      P("M94 54H204V68H94Z", "#b0764a", ' stroke="none"') +
      P("M94 34H204V68H94Z", "none") +
      P("M78 248H272V274H78Z", "#42393d") +
      P("M96 274v-10M124 274v-10M152 274v-10M180 274v-10M208 274v-10M236 274v-10", "none", ' stroke-width="5"') +
      P("M158 92h34M162 118h30M166 144h28", "none", ' stroke="#eef4f8" stroke-width="6"') +
      '<circle cx="156" cy="92" r="4" fill="#16325c" stroke="none"/><circle cx="160" cy="118" r="4" fill="#16325c" stroke="none"/><circle cx="164" cy="144" r="4" fill="#16325c" stroke="none"/>' +
      P("M116 204Q174 194 246 232", "none", ' stroke="#734529" stroke-width="4" stroke-dasharray="8 7"') +
      P("M202 222c14 -6 28 2 28 12c-8 10 -24 10 -32 0z", "#16325c", ' stroke="none"') +
      P("M104 38H194V176C236 184 266 208 266 250H84C80 220 104 198 104 168Z", "none")],
    ["Tin Can", "Contained soup. Now contains sea.",
      P("M76 76V238C76 264 224 264 224 238V76Z", "#c5d3de") +
      P("M176 80V256C208 252 224 246 224 238V76Z", "#97abb8", ' stroke="none"') +
      P("M78 102Q150 120 222 102M78 216Q150 234 222 216", "none", ' stroke="#7a90a2" stroke-width="4"') +
      P("M76 116H224V198L204 206L182 192L152 204L118 190L76 200Z", "#e64a60") +
      P("M176 116H224V198L204 206L182 192Z", "#b83047", ' stroke="none"') +
      P("M76 116H224V198L204 206L182 192L152 204L118 190L76 200Z", "none") +
      P("M98 148H166M98 168H146", "none", ' stroke="#ffe8ec" stroke-width="6"') +
      '<ellipse cx="150" cy="76" rx="74" ry="22" fill="#e8f1f6"/>' +
      '<ellipse cx="150" cy="76" rx="60" ry="14" fill="#90a6b8" stroke-width="4"/>' +
      P("M206 60C234 20 264 38 248 64", "none", ' stroke-width="6"') +
      P("M76 76V238C76 264 224 264 224 238V76Z", "none")],
    ["Plastic Bag", "For a second you thought it was a jellyfish.",
      P("M82 98C48 200 70 262 150 266C230 262 252 200 218 98L196 112V48H176V116H124V48H104V112Z", "#eef7fc", ' fill-opacity=".92"') +
      P("M166 116H196V102L218 98C246 192 228 256 164 264Z", "#cde2ee", ' stroke="none"') +
      P("M102 158H198V176H102Z", "#e64a60", ' stroke="none"') +
      P("M106 186H194", "none", ' stroke="#2fa8d8" stroke-width="6"') +
      P("M92 146C96 188 106 226 122 246M208 146C204 188 194 226 178 246", "none", ' stroke="#9ec0d4" stroke-width="4"') +
      P("M82 98C48 200 70 262 150 266C230 262 252 200 218 98L196 112V48H176V116H124V48H104V112Z", "none")],
    ["Message in a Bottle", "It says: please rate your experience.",
      P("M124 34H176V92C220 112 226 146 226 178V250C226 270 74 270 74 250V178C74 146 80 112 124 92Z", "#94dfd0") +
      P("M168 92C208 112 216 146 216 178V252C204 260 184 262 162 264V100Z", "#6ec2b2", ' stroke="none"') +
      P("M94 126C86 150 86 178 88 228", "none", ' stroke="#e8fff9" stroke-width="8"') +
      '<rect x="108" y="156" width="84" height="76" rx="6" fill="#fff2cc" transform="rotate(-8 150 194)" stroke-width="4"/>' +
      P("M122 178h56M120 196h46M124 214h34", "none", ' stroke="#8c7a56" stroke-width="4" transform="rotate(-8 150 194)"') +
      P("M128 18H172V48H128Z", "#c48a54") +
      P("M154 18H172V48H154Z", "#9e6939", ' stroke="none"') +
      P("M128 18H172V48H128Z", "none") +
      P("M124 34H176V92C220 112 226 146 226 178V250C226 270 74 270 74 250V178C74 146 80 112 124 92Z", "none")],
    ["Tire", "Rolled into the sea looking for itself.",
      '<circle cx="150" cy="150" r="114" fill="#3a4c61"/>' +
      '<circle cx="150" cy="150" r="94" fill="#4c627a" stroke="none"/>' +
      '<circle cx="150" cy="150" r="64" fill="#dce6ee"/>' +
      '<circle cx="150" cy="150" r="46" fill="#b4c8d6" stroke="none"/>' +
      '<circle cx="150" cy="150" r="24" fill="#7c93a6"/>' +
      P("M150 36v26M150 238v26M36 150h26M238 150h26M70 70l18 18M212 212l18 18M230 70l-18 18M88 212l-18 18", "none", ' stroke="#16325c" stroke-width="8"') +
      '<circle cx="116" cy="116" r="5" fill="#16325c" stroke="none"/><circle cx="184" cy="116" r="5" fill="#16325c" stroke="none"/><circle cx="116" cy="184" r="5" fill="#16325c" stroke="none"/><circle cx="184" cy="184" r="5" fill="#16325c" stroke="none"/>' +
      P("M78 106A86 86 0 0 1 180 68", "none", ' stroke="#7a93ad" stroke-width="6"')],
    ["Umbrella", "Useful in the one place it does not help.",
      P("M150 26V232C150 270 104 270 104 238", "none", ' stroke-width="9"') +
      P("M150 26V232C150 270 104 270 104 238", "none", ' stroke="#8c6244" stroke-width="4"') +
      P("M30 158C36 78 92 40 150 40C208 40 264 78 270 158C244 134 218 140 210 158C194 134 164 134 150 158C136 134 106 134 90 158C82 140 56 134 30 158Z", "#6282e8") +
      P("M150 40C178 40 202 74 210 158C194 134 164 134 150 158Z", "#94afff", ' stroke="none"') +
      P("M150 40C122 40 98 74 90 158M150 40C178 40 202 74 210 158", "none", ' stroke-width="4"') +
      P("M30 158C36 78 92 40 150 40C208 40 264 78 270 158C244 134 218 140 210 158C194 134 164 134 150 158C136 134 106 134 90 158C82 140 56 134 30 158Z", "none")],
    ["One Chopstick", "Soup only.",
      P("M208 26L238 42L94 272L78 262Z", "#c48447", ' stroke="none"') +
      P("M204 28L232 42L90 268L80 262Z", "#e6ab6b") +
      P("M204 28L232 42L212 74L188 60Z", "#df455c") +
      P("M192 52L218 66", "none", ' stroke="#ffd95a" stroke-width="6"') +
      P("M170 84L98 202", "none", ' stroke="#fff0d1" stroke-width="4"')],
    ["USB Stick", "It was the other way up. It always is.",
      P("M112 34H188V104H112Z", "#dce6ec") +
      P("M156 34H188V104H156Z", "#b0c4d1", ' stroke="none"') +
      P("M126 56h16v22h-16zM158 56h16v22h-16z", "#4f667a", ' stroke-width="4"') +
      P("M90 104H210V238C210 268 90 268 90 238Z", "#26a9d4") +
      P("M164 104H210V238C210 256 190 264 164 264Z", "#1680a8", ' stroke="none"') +
      P("M108 118V224", "none", ' stroke="#8be4ff" stroke-width="6"') +
      '<circle cx="150" cy="240" r="10" fill="#eef6fa" stroke-width="4"/>' +
      P("M90 104H210V238C210 268 90 268 90 238Z", "none") +
      P("M112 34H188V104H112Z", "none")],
    ["Receipt", "Two metres long. You bought gum.",
      P("M94 34H218V270L202 256L186 270L170 256L154 270L138 256L122 270L94 256Z", "#c9dae6", ' stroke="none"') +
      P("M88 26H212V264L196 250L180 264L164 250L148 264L132 250L116 264L88 250Z", "#ffffff") +
      P("M88 26H212V48H88Z", "#edf5fa", ' stroke="none"') +
      P("M106 62h88M106 86h56M174 86h20M106 110h52M174 110h20M106 134h46M174 134h20M106 164h88", "none", ' stroke="#8ca6ba" stroke-width="4.5"') +
      P("M106 192h44M164 192h30", "none", ' stroke="#16325c" stroke-width="6"') +
      P("M112 214v18M124 214v18M136 214v18M152 214v18M166 214v18M182 214v18", "none", ' stroke="#16325c" stroke-width="4"') +
      P("M88 26H212V264L196 250L180 264L164 250L148 264L132 250L116 264L88 250Z", "none")],
    ["Loyalty Card", "Nine stamps. The shop closed.",
      P("M34 90H278V228H34Z", "#d9a7b8", ' stroke="none"') +
      P("M26 82H272V220H26Z", "#ffe6ef") +
      P("M26 82H272V106H26Z", "#ffbfd6", ' stroke="none"') +
      '<g fill="#e64878" stroke-width="4">' +
      [62, 106, 150, 194, 238].map(function (cx) { return '<circle cx="' + cx + '" cy="130" r="14"/>'; }).join("") +
      [62, 106, 150, 194].map(function (cx) { return '<circle cx="' + cx + '" cy="180" r="14"/>'; }).join("") +
      '<circle cx="238" cy="180" r="14" fill="#ffffff" stroke-dasharray="5 5"/>' +
      "</g>" +
      P("M26 82H272V220H26Z", "none")],
    ["Library Card", "Fines have reached the price of the library.",
      P("M34 86H278V232H34Z", "#b8c9d9", ' stroke="none"') +
      P("M26 78H272V224H26Z", "#ffffff") +
      P("M26 78H272V116H26Z", "#6c64cf") +
      P("M26 78H272V92H26Z", "#8f88eb", ' stroke="none"') +
      P("M48 134H112V204H48Z", "#d4e7f2") +
      '<circle cx="80" cy="158" r="14" fill="#90aec2" stroke-width="3"/>' +
      P("M56 202c6 -20 42 -20 48 0", "#90aec2", ' stroke-width="3"') +
      P("M132 146h112M132 170h84M132 194h98", "none", ' stroke="#8aa4b8" stroke-width="5"') +
      P("M26 78H272V224H26Z", "none")],
    ["Old Phone", "Still at 84% battery.",
      P("M102 32H210V280H102Z", "#3e5166", ' stroke="none"') +
      P("M94 24H204V272H94Z", "#627894") +
      P("M94 24H120V272H94Z", "#7b93b0", ' stroke="none"') +
      P("M112 52H186V124H112Z", "#bae8a0") +
      P("M158 62h18v10h-18z", "#16325c", ' stroke="none"') +
      P("M116 110H182", "none", ' stroke="#84b868" stroke-width="4"') +
      P("M132 38h34", "none", ' stroke-width="5"') +
      '<g fill="#edf3f7" stroke-width="4">' +
      [142, 174, 206].map(function (y) { return [112, 140, 168].map(function (x) { return '<rect x="' + x + '" y="' + y + '" width="20" height="19" rx="3"/>'; }).join(""); }).join("") +
      "</g>" +
      P("M94 24H204V272H94Z", "none")],
    ["Cable Knot", "Went in straight.",
      P("M36 220C20 90 180 40 220 110C252 172 120 240 100 170C84 104 230 90 244 170C254 236 150 262 128 210", "none", ' stroke-width="28"') +
      P("M36 220C20 90 180 40 220 110C252 172 120 240 100 170C84 104 230 90 244 170C254 236 150 262 128 210", "none", ' stroke="#42bd98" stroke-width="15"') +
      P("M36 220C20 90 180 40 220 110", "none", ' stroke="#8be8cb" stroke-width="4"') +
      P("M20 216H54V262H20Z", "#eef5fa") +
      P("M26 262v14M48 262v14", "none", ' stroke="#8ca2b5" stroke-width="5"')],
    ["One Earbud", "Half of a song.",
      P("M118 70C146 34 214 50 214 106C214 142 188 156 172 156L162 252C158 272 128 268 130 248L140 146C108 136 100 96 118 70Z", "#f5fafe") +
      P("M170 156C190 148 212 132 214 106C214 82 200 66 184 58C194 94 180 128 154 148L144 254C152 262 162 258 162 252Z", "#d0e1ed", ' stroke="none"') +
      '<ellipse cx="136" cy="98" rx="14" ry="24" fill="#4f657a"/>' +
      P("M134 90v16M140 94v8", "none", ' stroke="#8fa6b8" stroke-width="3"') +
      P("M118 70C146 34 214 50 214 106C214 142 188 156 172 156L162 252C158 272 128 268 130 248L140 146C108 136 100 96 118 70Z", "none")],
    ["Dry Pen", "Works when you test it. Only then.",
      P("M206 28L250 72L116 206L72 162Z", "#4a82e8") +
      P("M228 50L250 72L116 206L94 184Z", "#2f5eb8", ' stroke="none"') +
      P("M72 162L116 206L48 232Z", "#f2d6ae") +
      P("M56 218L70 232L48 232Z", "#16325c", ' stroke="none"') +
      P("M206 28L250 72L228 94L184 50Z", "#29467d") +
      P("M192 68L146 114", "none", ' stroke="#a8c9ff" stroke-width="5"') +
      P("M206 28L250 72L116 206L72 162Z", "none") +
      P("M58 262q28 -16 48 0t44 0", "none", ' stroke-dasharray="4 14"')],
    ["Banana Peel", "Classic.",
      P("M150 40C162 110 252 140 270 230C224 222 196 200 176 172C180 214 168 246 150 270C132 246 120 214 124 172C104 200 76 222 30 230C48 140 138 110 150 40Z", "#ffdd4a") +
      P("M150 116C150 176 138 228 150 270C168 246 180 214 176 172C196 200 224 222 270 230C252 146 168 112 150 40Z", "#f0b929", ' stroke="none"') +
      P("M148 120C140 174 114 212 64 220", "none", ' stroke="#fff3a8" stroke-width="6"') +
      P("M138 28h24v30h-24z", "#7d5b34") +
      P("M150 40C162 110 252 140 270 230C224 222 196 200 176 172C180 214 168 246 150 270C132 246 120 214 124 172C104 200 76 222 30 230C48 140 138 110 150 40Z", "none")],
    ["Fish Bone", "Someone was faster.",
      P("M96 150H226", "none", ' stroke-width="14"') +
      P("M96 150H226", "none", ' stroke="#edf3f7" stroke-width="5"') +
      P("M126 104v92M156 94v112M186 106v88", "none", ' stroke-width="11"') +
      P("M126 104v92M156 94v112M186 106v88", "none", ' stroke="#ffffff" stroke-width="4"') +
      P("M100 150C96 104 52 102 28 150C52 198 96 196 100 150Z", "#eef5fa") +
      P("M100 150C96 174 68 190 42 172C56 196 96 196 100 150Z", "#c7d9e6", ' stroke="none"') +
      P("M100 150C96 104 52 102 28 150C52 198 96 196 100 150Z", "none") +
      P("M222 150L274 96V204Z", "#eef5fa") +
      P("M52 134l16 16M68 134l-16 16", "none", ' stroke-width="5"')],
    ["Empty Chest", "The treasure was the click along the way.",
      P("M44 136C44 68 256 68 256 136Z", "#995f36") +
      P("M44 148H256V252H44Z", "#bf7e4a") +
      P("M196 148H256V252H196Z", "#995f36", ' stroke="none"') +
      P("M82 78V252M218 78V252", "none", ' stroke="#6d7c8a" stroke-width="10"') +
      P("M56 134H244V160H56Z", "#26232e") +
      P("M132 168H168V210H132Z", "#ffd34d") +
      '<circle cx="150" cy="186" r="6" fill="#16325c" stroke="none"/>' +
      P("M44 148H256V252H44Z", "none") +
      P("M44 136C44 68 256 68 256 136Z", "none")],
    ["Unknown Key", "Fits every lock you do not own.",
      '<circle cx="102" cy="108" r="56" fill="#e6b022" stroke="none"/>' +
      '<circle cx="98" cy="104" r="56" fill="#ffd84d"/>' +
      '<circle cx="98" cy="104" r="22" fill="#e6eef4"/>' +
      P("M134 146L236 248L254 230L238 216L256 198L232 174L214 192L158 126Z", "#ffd84d") +
      P("M148 136L244 232", "none", ' stroke="#fff4a8" stroke-width="6"') +
      P("M134 146L236 248L254 230L238 216L256 198L232 174L214 192L158 126Z", "none")],
    ["Toilet Roll", "Three sheets left. A decision awaits.",
      P("M70 90V226C70 258 194 258 194 226V90Z", "#ffffff") +
      P("M146 108V246C174 242 194 236 194 226V90Z", "#d5e4ee", ' stroke="none"') +
      '<ellipse cx="132" cy="90" rx="62" ry="30" fill="#eef5fa"/>' +
      '<ellipse cx="132" cy="90" rx="24" ry="12" fill="#b8936a"/>' +
      P("M194 100H246V238L228 226L212 240L194 226Z", "#f5fafe") +
      P("M196 164H244", "none", ' stroke="#b8ccda" stroke-width="3" stroke-dasharray="6 5"') +
      P("M70 90V226C70 258 194 258 194 226V90Z", "none")],
    ["Toast", "Landed butter side down. In water.",
      P("M60 116C34 84 66 50 104 54H196C234 50 266 84 240 116V240C240 256 60 256 60 240Z", "#cc8841") +
      P("M80 120C62 96 82 74 110 78H190C218 74 238 96 220 120V226H80Z", "#ffe2a8") +
      P("M190 78H198C218 82 232 98 220 120V226H196Z", "#f2c879", ' stroke="none"') +
      '<rect x="116" y="122" width="54" height="46" rx="5" fill="#ffd84d" stroke-width="4" transform="rotate(-7 143 145)"/>' +
      '<circle cx="106" cy="186" r="4" fill="#d9a45b" stroke="none"/><circle cx="182" cy="196" r="5" fill="#d9a45b" stroke="none"/><circle cx="132" cy="204" r="3" fill="#d9a45b" stroke="none"/>' +
      P("M60 116C34 84 66 50 104 54H196C234 50 266 84 240 116V240C240 256 60 256 60 240Z", "none")],
    ["Shopping Cart", "One wheel has other plans.",
      P("M26 58H66L104 196H226", "none", ' stroke-width="10"') +
      P("M76 88H266L238 172H98Z", "#dce9f2") +
      P("M118 90l12 80M164 90v80M212 90l-10 80M88 128H252", "none", ' stroke="#7e9bb0" stroke-width="5"') +
      P("M76 88H266L238 172H98Z", "none") +
      P("M20 50H46", "none", ' stroke="#e64a60" stroke-width="14"') +
      '<circle cx="118" cy="236" r="21" fill="#526a80"/><circle cx="118" cy="236" r="8" fill="#dce9f2" stroke="none"/>' +
      '<circle cx="216" cy="240" r="21" fill="#e64a60" transform="rotate(18 216 240)"/><circle cx="216" cy="240" r="8" fill="#fff0f3" stroke="none"/>'],
    ["Traffic Cone", "The sea is under construction.",
      P("M130 34H170L224 232H76Z", "#ff8433") +
      P("M154 34H170L224 232H172Z", "#d96116", ' stroke="none"') +
      P("M114 102H186L200 152H100Z", "#f5fafe") +
      P("M158 102H186L200 152H164Z", "#cde0ec", ' stroke="none"') +
      P("M42 232H258V264H42Z", "#e66c1f") +
      P("M42 252H258V264H42Z", "#bd4e10", ' stroke="none"') +
      P("M130 34H170L224 232H76Z", "none") +
      P("M42 232H258V264H42Z", "none")],
    ["Homework", "Not eaten by a dog. By a tide.",
      P("M74 40H242V274H74Z", "#bdd2e0", ' stroke="none"') +
      P("M64 30H234V264H64Z", "#ffffff") +
      P("M94 78h92M94 108h110M94 138h72M94 198h110", "none", ' stroke="#98b4c7" stroke-width="5"') +
      '<circle cx="80" cy="78" r="5" fill="#d9eaf3" stroke="none"/><circle cx="80" cy="148" r="5" fill="#d9eaf3" stroke="none"/><circle cx="80" cy="218" r="5" fill="#d9eaf3" stroke="none"/>' +
      P("M174 226C228 206 232 168 206 164C180 162 176 200 212 206", "none", ' stroke="#e0315f" stroke-width="9"') +
      P("M64 30H234V264H64Z", "none")],
    ["Wet Sock", "The other one is also wet. It is not in the pool.",
      P("M108 42H196V168C196 186 182 198 164 206L104 246C70 266 38 234 62 206L108 160Z", "#ff9682") +
      P("M164 82H196V168C196 186 182 198 164 206L146 218Z", "#de725f", ' stroke="none"') +
      P("M108 42H196V82H108Z", "#f5fafe") +
      P("M108 62H196", "none", ' stroke="#e64a60" stroke-width="6"') +
      P("M62 206C38 234 70 266 104 246L118 236Z", "#f5fafe") +
      P("M212 200C228 224 228 240 212 242C196 240 196 224 212 200Z", "#52c6ed") +
      P("M108 42H196V168C196 186 182 198 164 206L104 246C70 266 38 234 62 206L108 160Z", "none")],
    ["Cup Noodles", "Lukewarm. Restores 2 HP. Costs 3.",
      P("M62 116H238L214 264H86Z", "#ffffff") +
      P("M178 116H238L214 264H168Z", "#d5e5f0", ' stroke="none"') +
      P("M69 156H231L221 214H79Z", "#ff6666") +
      P("M86 180H214", "none", ' stroke="#ffe066" stroke-width="6"') +
      P("M52 92H248V120H52Z", "#ffe08a") +
      P("M198 20L128 98M226 34L150 98", "none", ' stroke-width="9"') +
      P("M198 20L128 98M226 34L150 98", "none", ' stroke="#e0a060" stroke-width="4"') +
      P("M62 116H238L214 264H86Z", "none")],
    ["Rubber Glove", "Waved back.",
      P("M96 270V176L56 118C46 98 74 82 88 102L112 136V52C112 30 142 30 142 52V46C142 24 172 24 172 46V60C172 40 200 40 200 60V92C200 76 226 76 226 94V190C226 226 212 240 212 270Z", "#ffe14a") +
      P("M188 100V190C188 220 176 238 176 266H212C212 240 226 226 226 190V94Z", "#f0b929", ' stroke="none"') +
      P("M86 244H222V276H86Z", "#fff5bf") +
      P("M126 68V116M156 62V112M186 76V116", "none", ' stroke="#c99512" stroke-width="3"') +
      P("M96 270V176L56 118C46 98 74 82 88 102L112 136V52C112 30 142 30 142 52V46C142 24 172 24 172 46V60C172 40 200 40 200 60V92C200 76 226 76 226 94V190C226 226 212 240 212 270Z", "none")],
    ["Alarm Clock", "Has been snoozed since the Bronze Age.",
      P("M92 238L70 268M208 238L230 268", "none", ' stroke-width="12"') +
      P("M64 96C40 74 68 34 102 56ZM236 96C260 74 232 34 198 56Z", "#ff7598") +
      '<circle cx="150" cy="164" r="94" fill="#d9e8f2"/>' +
      '<circle cx="150" cy="164" r="80" fill="#ffffff" stroke-width="4"/>' +
      P("M150 96v12M150 220v12M82 164h12M206 164h12", "none", ' stroke-width="5"') +
      P("M150 110V166L190 184", "none", ' stroke-width="9"') +
      '<circle cx="150" cy="164" r="8" fill="#e64a60" stroke-width="3"/>'],
    ["Lone Sandal", "On holiday without you.",
      P("M156 30C214 30 228 94 212 154C202 200 218 278 156 280C94 278 110 200 100 154C84 94 96 30 156 30Z", "#2682a8", ' stroke="none"') +
      P("M150 24C210 24 222 90 206 150C196 196 212 274 150 276C88 274 104 196 94 150C78 90 90 24 150 24Z", "#4fc4e8") +
      P("M150 24C120 24 104 60 108 110C122 104 176 104 192 110C196 60 180 24 150 24Z", "#8be4ff", ' stroke="none"') +
      P("M150 74L98 138M150 74L202 138", "none", ' stroke-width="20"') +
      P("M150 74L98 138M150 74L202 138", "none", ' stroke="#e84a7a" stroke-width="10"') +
      '<circle cx="150" cy="74" r="9" fill="#ffe066" stroke-width="4"/>' +
      P("M150 24C210 24 222 90 206 150C196 196 212 274 150 276C88 274 104 196 94 150C78 90 90 24 150 24Z", "none")],
    ["Bucket", "Has a hole. Has a song about it.",
      P("M56 98H244L220 262H80Z", "#80ade8") +
      P("M176 98H244L220 262H166Z", "#5c88c4", ' stroke="none"') +
      P("M64 148Q150 166 236 148M74 218Q150 234 226 218", "none", ' stroke="#446b9e" stroke-width="4"') +
      '<ellipse cx="150" cy="98" rx="94" ry="24" fill="#d7e6fb"/>' +
      '<ellipse cx="150" cy="98" rx="76" ry="15" fill="#4f74a3" stroke-width="4"/>' +
      P("M58 92C70 8 230 8 242 92", "none", ' stroke-width="8"') +
      '<circle cx="172" cy="206" r="15" fill="#16325c" stroke="none"/>' +
      P("M56 98H244L220 262H80Z", "none")]
  ];

  var V = [
    ["broken", 2, "Broken", "It was like that when you found it."],
    ["mossy", 2, "Mossy", "The moss was free."],
    ["limited", 3, "Limited Edition", "One of only 9,999,999."],
    ["haunted", 3, "Haunted", "It whispers. Mostly about shipping."]
  ];

  function draw(c) {
    if (c.k === "meme") return '<svg viewBox="0 0 300 300">' + meme(J[c.s]) + "</svg>";
    var g = '<g stroke="' + INK + '" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">' + O[c.s][2] + "</g>";
    var cid = "jk-" + c.id;
    var o = g;
    if (c.k === "broken") {
      o =
        '<g transform="rotate(-7 150 150)">' + g + "</g>" +
        '<path d="M196 24L158 96L188 122L132 190L160 214L122 284" fill="none" stroke="#ffffff" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>' +
        '<path d="M196 24L158 96L188 122L132 190L160 214L122 284" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>' +
        '<path d="M158 96L130 112M132 190L106 184M160 214L188 228" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M222 184l16 -10l8 18l-18 6zM62 88l-14 14l16 8z" fill="#e6f1f8" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>';
    } else if (c.k === "mossy") {
      o = g +
        '<g fill="#429e58" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">' +
        P("M48 92c-8-26 26-34 34-18c10-18 42-10 36 12c16 8 6 32-12 26c-8 14-30 10-32-2c-18 8-32-4-26-18z", "#50b365") +
        P("M170 226c-6-22 22-30 32-14c12-14 40-4 34 16c12 12-2 30-18 24c-10 12-32 6-32-6c-12 2-20-10-16-20z", "#3e9651") +
        P("M68 112c-2 22 4 38 -2 56M98 112c4 20 -2 30 2 44M194 246c2 16 -2 24 0 32M218 244c4 14 0 22 -2 28", "none", ' stroke="#357d45" stroke-width="5"') +
        P("M80 78v-16M98 74l6-16", "none", ' stroke="#2c6e3b" stroke-width="4"') +
        '<circle cx="218" cy="198" r="6" fill="#ff8fb4"/>' +
        '<circle cx="206" cy="212" r="4" fill="#d9f0db" stroke-width="2.5"/>' +
        "</g>";
    } else if (c.k === "limited") {
      o = g +
        '<g transform="rotate(10 224 68)">' +
        '<path d="M224 14l14 12 18-4 6 18 18 6-4 18 12 14-12 14 4 18-18 6-6 18-18-4-14 12-14-12-18 4-6-18-18-6 4-18-12-14 12-14-4-18 18-6 6-18 18 4z" fill="#ffd34d" stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"/>' +
        '<circle cx="224" cy="68" r="37" fill="#fff0a3" stroke="' + INK + '" stroke-width="2.5" stroke-dasharray="6 4"/>' +
        T(224, 62, 16.5, "ONLY", INK, 0) +
        T(224, 80, 11.5, "9,999,999", INK, 0) +
        "</g>" +
        '<path d="M40 52l6 14l14 6l-14 6l-6 14l-6-14l-14-6l14-6z" fill="#fff3b0" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>';
    } else if (c.k === "haunted") {
      o =
        '<ellipse cx="150" cy="156" rx="136" ry="128" fill="#8f7bd9" opacity=".28"/>' +
        '<g opacity=".92" style="filter:hue-rotate(195deg) saturate(.72)">' + g + "</g>" +
        '<g fill="#ffffff" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round">' +
        '<ellipse cx="122" cy="148" rx="18" ry="25"/>' +
        '<ellipse cx="178" cy="148" rx="18" ry="25"/>' +
        "</g>" +
        '<circle cx="126" cy="156" r="8" fill="' + INK + '"/><circle cx="123" cy="152" r="3" fill="#fff"/>' +
        '<circle cx="182" cy="156" r="8" fill="' + INK + '"/><circle cx="179" cy="152" r="3" fill="#fff"/>' +
        '<path d="M106 122q16 10 30 2M194 122q-16 10 -30 2" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M22 72q14 -22 28 0t28 0M218 42q14 -20 28 0t28 0" fill="none" stroke="#6f55c7" stroke-width="6" stroke-linecap="round"/>';
    }
    return '<svg viewBox="0 0 300 300">' + o + "</svg>";
  }

  var pool = J.map(function (j, i) { return { id: "n-" + String(i + 1).padStart(2, "0"), r: 1, s: i, k: "meme", jp: "ハズレ", n: j[1], q: j[2] }; });
  // These jokes stay out of the pool, which keeps the album at 1,000. Their numbers stay free, so every other joke keeps the id it is saved under.
  var REST = ['commit -m "fix fix"', 'commit -m "asdfgh"', "x = x", "Unknown error", "margin: -3px", "return true;", 'commit -m "wip"', "New Folder (9)", 'console.log("here2")', "null", "from utils import *", "data.csv.xlsx.csv", "99%", "backup_old_REAL"];
  pool = pool.filter(function (c) { return REST.indexOf(c.n) < 0; });
  O.forEach(function (o, i) { V.forEach(function (v) { pool.push({ id: v[0] + "-" + o[0].toLowerCase().replace(/ /g, "-"), r: v[1], s: i, k: v[0], jp: v[1] === 2 ? "ゴミ" : "レア…？", n: v[2] + " " + o[0], q: v[1] === 2 ? o[1] : v[3] }); }); });
  window.AnJunk = { pool: pool, draw: draw };
})();
