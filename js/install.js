(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var dialog = $("installBox"), trigger = $("openInstall");
  if (!dialog || !trigger) return;
  var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  var prompt = null;
  var isAndroid = /Android/i.test(navigator.userAgent);
  function select(platform) {
    $("installIOS").hidden = platform !== "ios";
    $("installAndroid").hidden = platform !== "android";
    $("installDesktop").hidden = platform !== "desktop";
    document.querySelectorAll("[data-install-platform]").forEach(function (b) {
      b.setAttribute("aria-pressed",String(b.dataset.installPlatform === platform));
    });
  }
  function open() {
    if (window.AnGacha) AnGacha.play("open", .65);
    select(ios ? "ios" : isAndroid ? "android" : "desktop");
    $("installAlready").hidden = !standalone;
    $("installNative").hidden = !prompt || standalone;
    if (!dialog.open) dialog.showModal();
  }
  trigger.addEventListener("click",open);
  $("installClose").addEventListener("click",function(){dialog.close();});
  dialog.addEventListener("click",function(e){if(e.target === dialog)dialog.close();});
  document.querySelectorAll("[data-install-platform]").forEach(function (b) { b.addEventListener("click",function(){select(b.dataset.installPlatform);}); });
  window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();prompt=e;$("installNative").hidden=standalone;});
  $("installNative").addEventListener("click",async function(){
    if (!prompt) return;
    var p=prompt; prompt=null; $("installNative").hidden=true;
    await p.prompt();
  });
  window.addEventListener("appinstalled",function(){standalone=true;$("installAlready").hidden=false;$("installNative").hidden=true;});
})();
