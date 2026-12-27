// Keep guest progress and each account's local cache in separate slots.
(function () {
  "use strict";
  var ACTIVE = "an_gacha_active_account", id = "";
  function read(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
  function write(k, v) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }
  function valid(v) { return typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v); }
  id = read(ACTIVE); if (!valid(id)) id = "";
  function keyFor(base, owner) { return owner ? base + ":" + owner : base; }
  var key = keyFor("an_gacha", id), nameKey = keyFor("an_gacha_name", id);
  function metaKey(owner) { return keyFor("an_gacha_sync", owner); }
  function meta(owner) {
    try { var m=JSON.parse(read(metaKey(owner || id))); return m&&Number.isSafeInteger(m.version)&&m.version>=0?{version:m.version,dirty:m.dirty===true}:{version:0,dirty:true}; }
    catch (_) { return {version: 0, dirty: true}; }
  }
  function setMeta(v, owner) { write(metaKey(owner || id), JSON.stringify(v)); }
  function mark() {
    if (!id) return;
    var m = meta(); m.dirty = true; setMeta(m);
    if (window.AnAccount) window.AnAccount.queue();
  }
  // Writes made while the game starts, or inside quietly(), follow from the save and today's date.
  // They are not progress, so an idle device must never look newer than the cloud because of them.
  // A player can act while later scripts are still loading, so the first touch or key also ends startup.
  var started = false, hush = 0, stale = false;
  ["DOMContentLoaded", "pointerdown", "keydown"].forEach(function (type) {
    document.addEventListener(type, function () { started = true; }, true);
  });
  function quietly(fn) { hush++; try { fn(); } finally { hush--; } }
  function saveValue(k, v) {
    if (stale || read(k) === v) return;
    if (started && !hush) mark();
    write(k, v);
  }
  function snapshot(state) { return {state: state, name: read(nameKey) || ""}; }
  function cache(owner, payload, version, dirty) {
    if (!valid(owner)) throw Error("Invalid account.");
    write(keyFor("an_gacha", owner), JSON.stringify(payload.state));
    write(keyFor("an_gacha_name", owner), payload.name || null);
    setMeta({version: version, dirty: !!dirty}, owner);
  }
  var REPLACED = "an_gacha_replaced";
  // A whole save was swapped in. Other tabs on that slot hold the old game and must reload, even mid-pull.
  function replaced(owner) { write(REPLACED, (owner || "guest") + ":" + crypto.randomUUID()); }
  function activate(owner, payload, version) {
    cache(owner, payload, version, false);
    write(ACTIVE, owner);
    replaced(owner);
    location.reload();
  }
  function guest(purge) {
    if (id && purge) { write(key, null); write(nameKey, null); write(metaKey(id), null); }
    write(ACTIVE, null); location.reload();
  }
  function keepGuest(payload) {
    write("an_gacha", JSON.stringify(payload.state));
    write("an_gacha_name", payload.name || null);
    replaced("");
  }
  window.AnStorage = {
    id: id, key: key, nameKey: nameKey, read: read, write: write,
    snapshot: snapshot, meta: meta, setMeta: setMeta, cache: cache,
    activate: activate, guest: guest, keepGuest: keepGuest, quietly: quietly, replaced: replaced,
    saveState: function (state) { saveValue(key, JSON.stringify(state)); },
    saveName: function (name) { saveValue(nameKey, name || null); }
  };
  window.addEventListener("storage", function (event) {
    var swapped = event.key === REPLACED && String(event.newValue).split(":")[0] === (id || "guest");
    if (swapped || (event.key === ACTIVE && (event.newValue || "") !== id)) { stale = true; location.reload(); }
  });
})();
