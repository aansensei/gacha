"""Mount every painted UR entrance and cut-in with real sound in local Chrome.

Requires Python Playwright and an installed Chrome. No live game/API requests.
Run from repository root: python tools/check_ur_themes.py
"""
import argparse
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
import live

ROOT = Path(__file__).resolve().parents[1]
IDS = ('fish-ascended','ground-truth','cold-start','gradient-descent','hallucination',
       'early-stopping','job-application','sea-monster','synthetic-data','dummy-variable')
# Expose the actual game functions only in the temporary local HTTP response.
HOOK = '''window.URThemeTest = {
  async entrance(id, skipAfter) {
    var c=BY[id], o={c:c,fresh:true,n:1}; skip=false; locked=false; later=false;
    if(!show.open) show.showModal(); stage.innerHTML=scene(o,c.r); stage.className='stage r'+c.r+' dark';
    if(skipAfter) setTimeout(doSkip,skipAfter);
    await dark(o,c.r,900,run); return {clean:!stage.querySelector('.star-fx'), skipped:skip};
  },
  async eyes(id, skipAfter) {
    skip=false; locked=false; later=false; if(!show.open) show.showModal();
    if(skipAfter) setTimeout(doSkip,skipAfter);
    await cutin(BY[id],BY[id].r,run); return {clean:!$('cutin').children.length, skipped:skip};
  }
};
'''


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--viewport",choices=("desktop","phone"))
    args=parser.parse_args()
    sizes={"desktop":((1440,860),),"phone":((402,760),),None:((1440,860),(402,760))}[args.viewport]
    server = live.ThreadingHTTPServer(('127.0.0.1',0),live.H)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}/gacha/'
    source = (ROOT/'js/gacha.js').read_text(encoding='utf8')
    marker = 'stage.tabIndex = -1; paint();'
    assert marker in source
    source = source.replace(marker,HOOK+marker)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel='chrome',headless=True,args=['--autoplay-policy=no-user-gesture-required'])
            for w,h in sizes:
                ctx = browser.new_context(viewport={'width':w,'height':h},is_mobile=w==402,has_touch=w==402,device_scale_factor=1)
                page = ctx.new_page(); errors=[]
                page.on('pageerror',lambda e: errors.append(str(e)))
                page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
                def route(r):
                    if r.request.url.startswith(base+'js/gacha.js?'):
                        r.fulfill(status=200,content_type='text/javascript',body=source)
                    elif r.request.url.startswith(base) or r.request.url.startswith('data:'):
                        r.continue_()
                    elif 'fonts.googleapis.com' in r.request.url:
                        r.fulfill(status=200,content_type='text/css',body='')
                    else:
                        r.fulfill(status=200,content_type='application/json',body='{}')
                page.route('**/*',route)
                page.goto(base+'?still=1',wait_until='domcontentloaded',timeout=60000)
                page.locator('.load-go').wait_for(state='visible',timeout=30000)
                page.locator('.load-go').click(force=True)
                page.wait_for_timeout(900)
                page.evaluate('''() => { AnSound.duck(true); window.calls=[]; const play=AnSound.play;
                  AnSound.play=function(name,vol,opt){const v=play(name,vol,opt);const r={name,vol,opt,handle:!!v,stops:0};
                  calls.push(r);if(v){const stop=v.stop;v.stop=function(...a){r.stops++;stop(...a)}}return v;}; }''')
                warmed=page.evaluate('''async ids => await Promise.all(ids.flatMap(id=>[AnSound.warm('eyes-'+id),AnSound.warm('star-'+id)]))''',IDS)
                assert all(warmed),warmed
                for id in IDS:
                    result=page.evaluate('''async id=>{calls.length=0;const eye=await URThemeTest.eyes(id);const entrance=await URThemeTest.entrance(id);
                      return {eye,entrance,calls:calls.filter(x=>x.name.startsWith('star-')||x.name.startsWith('eyes-')||x.name==='tour'||x.name==='cutin')};}''',id)
                    assert result['eye']['clean'] and result['entrance']['clean'],(id,result)
                    assert [c['name'] for c in result['calls']]==['eyes-'+id,'star-'+id],(id,result)
                    assert all(c['handle'] and c['stops']==1 and not c.get('opt') for c in result['calls']),result
                    print(f'{w}x{h} {id}: PASS eyes + entrance',flush=True)
                skip=page.evaluate('''async()=>{ calls.length=0;const eye=await URThemeTest.eyes('fish-ascended',250);const entrance=await URThemeTest.entrance('fish-ascended',250);
                  return {eye,entrance,calls:calls.filter(x=>x.name.startsWith('star-')||x.name.startsWith('eyes-'))};}''')
                assert skip['eye']['skipped'] and skip['entrance']['skipped'] and len(skip['calls'])==2 and all(c['stops']==1 for c in skip['calls']),skip
                ssr=page.evaluate('''async()=>{calls.length=0;await URThemeTest.entrance('overfit');return calls.map(x=>x.name);}''')
                assert ssr==['tour'],ssr
                fallback=page.evaluate('''async()=>{calls.length=0;const play=AnSound.play;AnSound.play=function(name,...rest){if(name==='eyes-fish-ascended')return null;return play(name,...rest);};
                  try{await URThemeTest.eyes('fish-ascended',250);return calls.some(c=>c.name==='cutin'&&c.handle&&c.stops===1);}finally{AnSound.play=play;}}''')
                assert fallback,'Missing eyes fallback failed'
                print(f'{w}x{h} skip, SSR tour, missing-eyes fallback: PASS; console errors: {len(errors)} {errors}',flush=True)
                assert not errors,errors
                ctx.close()
            browser.close()
    finally:
        server.shutdown()


if __name__=='__main__':
    main()
