"""Browser acceptance tests against a same-origin mocked BFF (no real accounts).
Requires Python Playwright and a local Chromium/Chrome installation.
Run: python tools/check_accounts.py.
"""
from __future__ import annotations
import functools
import os
from pathlib import Path
import secrets
import threading
import time
import uuid
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

class Server(ThreadingHTTPServer):
    # The page requests dozens of assets at once. The default backlog of 5 refuses some on Windows.
    request_queue_size = 128

def as_jsonb(value):
    # PostgreSQL jsonb returns object keys in its own order, not the order the game wrote them.
    if isinstance(value, dict):
        return {key: as_jsonb(value[key]) for key in sorted(value, key=lambda k: (len(k), k))}
    return [as_jsonb(item) for item in value] if isinstance(value, list) else value

class Mock:
    def __init__(self):
        self.users = {}
        self.saves = {}
        self.claims = {}
        self.tokens = {}
        self.sessions = {}
        self.drop_claim = False
        self.drop_save = False
        self.drop_logout = False

    def route(self, route):
        body = route.request.post_data_json
        action = body["action"]
        cookie = next((v.split("=", 1)[1] for v in route.request.headers.get("cookie", "").split("; ") if v.startswith("__Host-tc_session=")), None)
        user = self.sessions.get(cookie)
        uid = user["id"] if user else None
        owner = body.get("owner")
        result, error, headers = None, None, {}
        if action in ("signup", "login"):
            email, password = body["username"] + "@players.aansensei.dev", body["password"]
            if action == "signup":
                if email in self.users:
                    error = "AUTH_FAILED"
                else:
                    self.users[email] = (str(uuid.uuid4()), password)
            if not error:
                record = self.users.get(email)
                if not record or record[1] != password:
                    error = "AUTH_FAILED"
                else:
                    user = {"id": record[0], "email": email}
                    token = secrets.token_hex(24)
                    self.sessions[token] = user
                    headers["Set-Cookie"] = f"__Host-tc_session={token}; Path=/; Secure; HttpOnly; SameSite=Strict"
                    result = {"user": user}
        elif owner and uid != owner:
            error = "SESSION_CHANGED"
        elif action == "session":
            result = {"user": user} if user else None
        elif action == "logout":
            if self.drop_logout:
                self.drop_logout = False
                route.abort()
                return
            self.sessions.pop(cookie, None)
            headers["Set-Cookie"] = "__Host-tc_session=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0"
        elif action == "getSave":
            result = self.saves.get(uid)
        elif action == "putSave":
            save = self.saves.get(uid)
            version = save["version"] if save else 0
            if body["version"] != version:
                error = "SAVE_CONFLICT"
            else:
                result = version + 1
                self.saves[uid] = {"payload": body["payload"], "version": result}
        elif action == "issue":
            result = "TC2-" + secrets.token_hex(32)
            self.tokens[result] = self.saves[uid]["payload"]
        elif action == "preview":
            code = body["code"]
            if code in self.claims:
                error = "CODE_USED"
            elif code not in self.tokens:
                error = "BAD_CODE"
            else:
                state = self.tokens[code]["state"]
                result = {"name": "", "state": {k: state.get(k, 0) for k in ("g", "pos", "taken", "paid")}}
                result["state"]["own"] = {k: 1 for k, v in state.get("own", {}).items() if isinstance(v, (int, float)) and v > 0}
        elif action in ("claim", "legacyClaim"):
            code, attempt = body["code"], body["attempt"]
            payload = self.tokens.get(code) if action == "claim" else body.get("payload")
            if action == "claim" and code not in self.tokens:
                error = "BAD_CODE"
            elif code in self.claims:
                prev = self.claims[code]
                if prev[:2] != (attempt, owner):
                    error = "CODE_USED"
                else:
                    result = {"payload": payload, "version": prev[2], "retry": True}
            else:
                version = None
                if owner:
                    save = self.saves.get(owner)
                    if body["version"] != (save["version"] if save else 0):
                        error = "SAVE_CONFLICT"
                    else:
                        version = body["version"] + 1
                        self.saves[owner] = {"payload": payload, "version": version}
                if not error:
                    self.claims[code] = (attempt, owner, version)
                    result = {"payload": payload, "version": version, "retry": False}
        else:
            error = "BAD_REQUEST"
        if action == "claim" and self.drop_claim and not error:
            self.drop_claim = False
            route.abort()
            return
        if action == "putSave" and self.drop_save and not error:
            self.drop_save = False
            route.abort()
            return
        status = 409 if error in ("CODE_USED", "SAVE_CONFLICT", "SESSION_CHANGED") else 400 if error else 200
        route.fulfill(status=status, headers=headers, json={"error": error} if error else {"data": as_jsonb(result)})

def run():
    server = Server(("127.0.0.1", 0),functools.partial(QuietHandler, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}"
    mock = Mock()
    try:
        with sync_playwright() as p:
            chrome = os.environ.get("CHROME_PATH")
            if not chrome and os.name == "nt":
                installed = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
                chrome = str(installed) if installed.is_file() else None
            browser = p.chromium.launch(executable_path=chrome, headless=True,args=["--no-sandbox","--enable-unsafe-swiftshader"])
            errors=[]
            def wait(page, expression, timeout=15000):
                deadline=time.monotonic()+timeout/1000
                while time.monotonic()<deadline:
                    try:
                        if page.evaluate("() => document.readyState==='complete' && ("+expression+")"): return
                    except Exception:
                        pass
                    page.wait_for_timeout(100)
                raise AssertionError("Timed out: "+expression+"; "+str(page.locator("#accountStatus").text_content() if page.locator("#accountStatus").count() else ""))

            def device(w=390,h=844):
                ctx=browser.new_context(viewport={"width":w,"height":h},device_scale_factor=1)
                ctx.route("**/js/account-config.js*",lambda r:r.fulfill(
                    content_type="text/javascript",body=f'window.AnAccountConfig={{apiBase:"{origin}",turnstileSiteKey:""}};'))
                ctx.route("**/v1/account",mock.route)
                page=ctx.new_page()
                page.on("pageerror",lambda err:errors.append(str(err)))
                page.goto(origin+"/",wait_until="domcontentloaded")
                wait(page,"window.AnSave && window.AnAccount")
                return ctx,page

            def open_save(page,transfer=False):
                page.evaluate("document.querySelector('#openSave').click()")
                if transfer: page.evaluate("document.querySelector('#transferPanel').open=true")

            def authenticate(page,create=False):
                open_save(page)
                if create: page.locator("#accountCreateTab").click(force=True)
                page.locator("#accountUser").fill("test_angler")
                page.locator("#accountPassword").fill("long fishing passphrase!")
                page.locator("#accountSubmit").click(force=True)
                wait(page,"window.AnStorage?.id && window.AnAccount?.canExport()",timeout=15000)
                assert page.evaluate("AnGacha.state.g")==4321
                assert page.evaluate("!localStorage.getItem('trycatch-auth-v1') && !document.cookie.includes('__Host-tc_session')")

            ctx1,first=device()
            open_save(first)
            first.locator("#accountUser").fill("test_angler")
            first.locator("#accountPassword").fill("p"*80)
            first.locator("#accountSubmit").click(force=True)
            assert first.locator("#accountPassword").input_value()=="", "invalid submitted password stayed in DOM"
            first.locator("#accountPassword").fill("not submitted")
            first.evaluate("document.querySelector('#saveClose').click()")
            wait(first,"document.querySelector('#accountPassword').value===''")
            first.evaluate("AnGacha.state.g=4321;AnGacha.state.own['ground-truth']=2;AnGacha.save()")
            authenticate(first,create=True)
            assert any(c["httpOnly"] and c["secure"] for c in ctx1.cookies() if c["name"]=="__Host-tc_session")
            assert first.evaluate("JSON.parse(localStorage.getItem('an_gacha')).g")==4321
            # Preserve a real TC1 code from the original encoder for migration tests.
            legacy=first.evaluate("AnSave.encode(AnGacha.state,'Migrated')")
            open_save(first,True)
            first.locator("#saveMake").click(force=True)
            wait(first,"document.querySelector('#saveOut').value.startsWith('TC2-')")
            code=first.locator("#saveOut").input_value()
            assert len(code)==68
            first.evaluate("document.querySelector('#saveClose').click()")
            wait(first,"document.querySelector('#saveQR').innerHTML===''")
            ctx2,second=device()
            def version(): return next(iter(mock.saves.values()))["version"]
            before=version()
            authenticate(second)
            second.wait_for_timeout(2500)
            assert version()==before, "logging in without playing must not write a new version"
            assert second.evaluate("AnGacha.state.own['ground-truth']")==2
            assert second.evaluate("!localStorage.getItem('an_gacha')||JSON.parse(localStorage.getItem('an_gacha')).g===1600")
            second.evaluate("AnGacha.state.g=5678;AnGacha.save()")
            wait(second,"AnStorage.meta().dirty===false")
            assert next(iter(mock.saves.values()))["payload"]["state"]["g"]==5678
            first.evaluate("document.querySelector('#saveClose').click();AnGacha.state.g=9999;AnGacha.save()")
            wait(first,"document.querySelector('#accountBadge').dataset.phase==='conflict'")
            assert next(iter(mock.saves.values()))["payload"]["state"]["g"]==5678
            ctx3,guest=device()
            guest.evaluate("(c)=>{location.hash='#s='+c}",code)
            wait(guest,"location.hash===''",timeout=15000)
            wait(guest,"!AnLoad.isOpen() || AnLoad.phase()==='ready'")
            guest.evaluate("document.querySelector('#load')?.click()")
            wait(guest,"document.querySelector('#saveBox').open")
            wait(guest,"!document.querySelector('#saveFound').hidden")
            guest.locator("#saveLoad").click(force=True)
            wait(guest,"window.AnGacha?.state.g===4321 && !document.querySelector('#saveBox')?.open")
            assert guest.evaluate("!AnStorage.id && AnGacha.state.own['ground-truth']===2")
            ctx4,other=device(320,568)
            open_save(other,True)
            other.locator("#saveIn").fill(code)
            other.locator("#savePreview").click(force=True)
            wait(other,"document.querySelector('#saveSay').textContent.includes('already been used')")
            assert other.evaluate("AnGacha.state.g===1600")
            assert len(mock.claims)==1
            # Old TC1 still works as a guest; the exact same token cannot be reused.
            other.locator("#saveIn").fill(legacy)
            other.locator("#savePreview").click(force=True)
            wait(other,"!document.querySelector('#saveFound').hidden")
            other.locator("#saveLoad").click(force=True)
            wait(other,"window.AnGacha?.state.g===4321 && !document.querySelector('#saveBox')?.open")
            open_save(guest,True)
            guest.locator("#saveIn").fill(legacy)
            guest.locator("#savePreview").click(force=True)
            wait(guest,"!document.querySelector('#saveFound').hidden")
            guest.locator("#saveLoad").click(force=True)
            wait(guest,"document.querySelector('#saveSay').textContent.includes('already been used')")
            # Test a hostile stored data shape without allowing arbitrary IDs or
            # prototype properties to flow into the game's UI.
            other.evaluate("""() => {
              const s=AnGacha.state;
              s.pick={toString:null};
              s.log=[['<img id="tc-xss-probe" src=x>',42]];
              localStorage.setItem("an_gacha_name",'<img id="tc-xss-name" src=x>');
              s.albumSeen=JSON.parse('{"__proto__":{"polluted":true},"constructor":777}');
              s.albumView={q:"x".repeat(5000),tiers:[1,"<img src=x>"],kinds:["fish","bad"]};
              s.market.round={basePrice:1,offers:Array(10).fill(1),shares:Array(10).fill(1),buyers:Array(10).fill(1),crate:[{id:"constructor",qty:5},{id:"<img src=x onerror=alert(1)>",qty:1}]};
              localStorage.setItem("an_gacha",JSON.stringify(s));location.reload();
            }""")
            wait(other,"window.AnGacha && AnGacha.state.albumView?.q.length===200")
            assert other.evaluate("AnGacha.state.market.round===null && !Object.prototype.polluted && !Object.hasOwn(AnGacha.state.albumSeen,'constructor')")
            other.evaluate("document.querySelector('#openBank').click()")
            assert other.locator("#log").text_content().find('<img id="tc-xss-probe" src=x>')>=0
            assert other.locator("#tc-xss-probe, #tc-xss-name").count()==0
            other.evaluate("document.querySelector('#bankBox')?.close()")
            # A failed logout leaves the member visible and may be retried.
            open_save(second)
            mock.drop_logout=True
            second.locator("#accountLogout").click(force=True)
            wait(second,"document.querySelector('#accountStatus').textContent.includes('Cannot reach')")
            assert second.evaluate("!!AnStorage.id")
            owner=second.evaluate("AnStorage.id")
            # A real logout removes the cookie, preserves the original guest slot.
            open_save(second)
            second.locator("#accountLogout").click(force=True)
            wait(second,"window.AnStorage && !AnStorage.id && AnGacha.state.g===1600")
            assert not any(c["name"]=="__Host-tc_session" for c in ctx2.cookies())
            assert second.evaluate("(uid)=>localStorage.getItem('an_gacha:'+uid)===null",owner)
            other.evaluate("document.querySelector('#openInstall').click();document.querySelector('[data-install-platform=ios]').click()")
            assert other.locator("#installIOS").is_visible()
            assert other.locator("#installBox").evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            # A claim whose response never arrived can still be finished after a reload.
            open_save(first,True)
            lost = "TC2-" + secrets.token_hex(32)
            mock.tokens[lost] = {"state":{"g":2468,"own":{"ground-truth":3}},"name":""}
            ctx5,unlucky=device()
            def redeem_lost():
                open_save(unlucky,True)
                unlucky.locator("#saveIn").fill(lost)
                unlucky.locator("#savePreview").click(force=True)
                wait(unlucky,"!document.querySelector('#saveFound').hidden")
                unlucky.locator("#saveLoad").click(force=True)
            mock.drop_claim = True
            redeem_lost()
            wait(unlucky,"document.querySelector('#saveSay').textContent.includes('Cannot reach')")
            unlucky.reload(wait_until="domcontentloaded")
            wait(unlucky,"window.AnSave && window.AnAccount")
            redeem_lost()
            wait(unlucky,"window.AnGacha?.state.g===2468 && !document.querySelector('#saveBox')?.open")
            # Logging in over an existing guest catch asks which save to keep.
            def log_in_with_catch():
                ctx,page=device()
                page.evaluate("AnGacha.state.g=1111;AnGacha.state.own['ground-truth']=1;AnGacha.save()")
                open_save(page)
                page.locator("#accountUser").fill("test_angler")
                page.locator("#accountPassword").fill("long fishing passphrase!")
                page.locator("#accountSubmit").click(force=True)
                wait(page,"!document.querySelector('#accountChoose').hidden")
                assert page.evaluate("!AnStorage.id && AnGacha.state.g===1111")
                return ctx,page
            def cloud_g(): return next(iter(mock.saves.values()))["payload"]["state"]["g"]
            ctx6,keeper=log_in_with_catch()
            keeper.locator("#accountTakeCloud").click(force=True)
            wait(keeper,"window.AnStorage?.id && AnGacha.state.g===5678")
            assert cloud_g()==5678 and keeper.evaluate("JSON.parse(localStorage.getItem('an_gacha')).g")==1111
            ctx7,pusher=log_in_with_catch()
            pusher.on("dialog",lambda d:d.accept())
            pusher.locator("#accountTakeGuest").click(force=True)
            wait(pusher,"window.AnStorage?.id && AnGacha.state.g===1111")
            assert cloud_g()==1111
            # An idle tab picks up another device's progress when the player returns to it, without a conflict.
            keeper.evaluate("document.querySelector('#saveClose').click()")
            pusher.evaluate("AnGacha.state.g=2222;AnGacha.save()")
            wait(pusher,"AnStorage.meta().dirty===false")
            keeper.evaluate("window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'))")
            wait(keeper,"window.AnGacha?.state.g===2222 && document.querySelector('#accountBadge').dataset.phase==='saved'")
            # A save that reached the server, with its reply lost, is not a conflict after a reload.
            mock.drop_save = True
            keeper.evaluate("AnGacha.state.g=3333;AnGacha.save()")
            wait(keeper,"document.querySelector('#accountBadge').dataset.phase==='offline'")
            keeper.reload(wait_until="domcontentloaded")
            wait(keeper,"window.AnStorage && !AnStorage.meta().dirty && document.querySelector('#accountBadge').dataset.phase==='saved'")
            assert cloud_g()==3333
            # Completed species marks survive a reload.
            keeper.evaluate("AnGacha.state.albumMarks={'1':[10],species:[3,3,-1,'x',999]};AnGacha.save()")
            keeper.reload(wait_until="domcontentloaded")
            wait(keeper,"window.AnGacha?.state.albumMarks?.species")
            assert keeper.evaluate("JSON.stringify(AnGacha.state.albumMarks.species)")=="[3]"
            # A tab in the middle of a pull must not write its old game over a save redeemed in another tab.
            swapped = "TC2-" + secrets.token_hex(32)
            mock.tokens[swapped] = {"state":{"g":8642,"own":{"ground-truth":4}},"name":""}
            ctx10,busy=device()
            busy.evaluate("document.querySelector('.tank[data-pull]').click()")
            busy.wait_for_timeout(1500)
            twin=ctx10.new_page()
            twin.goto(origin+"/",wait_until="domcontentloaded")
            wait(twin,"window.AnSave && window.AnAccount")
            open_save(twin,True)
            twin.locator("#saveIn").fill(swapped)
            twin.locator("#savePreview").click(force=True)
            wait(twin,"!document.querySelector('#saveFound').hidden")
            twin.locator("#saveLoad").click(force=True)
            wait(busy,"window.AnGacha?.state.g===8642")
            assert busy.evaluate("JSON.parse(localStorage.getItem('an_gacha')).g")==8642
            # Two tabs of one account: play in the second tab survives a pull that is still on screen in the first.
            keeper.evaluate("document.querySelector('.tank[data-pull]').click()")
            wait(keeper,"document.querySelector('#show').open")
            wait(keeper,"AnStorage.meta().dirty===false")
            second_tab=ctx6.new_page()
            second_tab.goto(origin+"/",wait_until="domcontentloaded")
            wait(second_tab,"window.AnStorage?.id && document.querySelector('#accountBadge').dataset.phase==='saved'")
            second_tab.evaluate("AnGacha.state.g=7000;AnGacha.save()")
            keeper.evaluate("AnGacha.save();window.dispatchEvent(new Event('focus'))")
            keeper.wait_for_timeout(2500)
            assert second_tab.evaluate("JSON.parse(localStorage.getItem(AnStorage.key)).g")==7000, "a busy tab overwrote newer local progress"
            wait(second_tab,"AnStorage.meta().dirty===false")
            assert cloud_g()==7000, "a busy tab uploaded its old game"
            keeper.evaluate("document.querySelector('#done').click()")
            wait(keeper,"AnGacha.state.g===7000")
            # A long pasted password is kept whole and refused, never silently cut.
            ctx8,paster=device()
            open_save(paster)
            paster.locator("#accountPassword").fill("p"*80)
            assert len(paster.locator("#accountPassword").input_value())==80
            # With no server configured the game plays and the dialog claims nothing it cannot do.
            ctx9=browser.new_context()
            ctx9.route("**/js/account-config.js*",lambda r:r.fulfill(
                content_type="text/javascript",body='window.AnAccountConfig={apiBase:"",turnstileSiteKey:""};'))
            offline=ctx9.new_page()
            offline.on("pageerror",lambda err:errors.append(str(err)))
            offline.goto(origin+"/",wait_until="domcontentloaded")
            wait(offline,"window.AnSave && window.AnAccount")
            open_save(offline,True)
            assert offline.locator("#saveIn").is_disabled()
            assert "redeemed" not in offline.locator("#saveGuestHint").text_content()
            assert not errors,errors
            for ctx in (ctx1,ctx2,ctx3,ctx4,ctx5,ctx6,ctx7,ctx8,ctx9,ctx10):ctx.close()
            browser.close()
            print("PASS: account UI, HttpOnly cookie, migration, cross-device sync, stale write, TC2/TC1 replay, data sanitization, lost-claim retry, guest-or-account choice, offline build, logout and mobile install")
    finally:
        server.shutdown()

if __name__=="__main__":
    run()
