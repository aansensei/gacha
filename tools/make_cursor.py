# Draws the three pointers of the page into images/cursor: a small koi whose nose is the pointing spot,
# the same koi with an open mouth for things that can be pressed, and a hook for text fields.
# Needs Playwright with Chrome. Run: python tools/make_cursor.py
import os
from playwright.sync_api import sync_playwright
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "images", "cursor")
BODY = "M0 0C4 -5.4 13 -8 21 -3.4C23 -2.2 24.5 -1.4 26 -1C29 -5 32 -7.6 36 -8.4C34 -3 34 3 36 8.4C32 7.6 29 5 26 1C24.5 1.4 23 2.2 21 3.4C13 8 4 5.4 0 0Z"
OPEN = "M0 -2.6C5 -6.6 13 -8.4 21 -3.4C23 -2.2 24.5 -1.4 26 -1C29 -5.6 32 -8.6 37 -9.2C34 -3 34 3 37 9.2C32 8.6 29 5.6 26 1C24.5 1.4 23 2.2 21 3.4C13 8.4 5 6.6 0 2.6L5 0Z"
FIN = "M12 -6C14 -11 18 -12 21 -11C20 -8 19.6 -6 20 -4Z"
def fish(d, back, spot):
    return f'<g transform="translate(2 2) rotate(45) scale(.88)"><path d="{d}{FIN}" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="{FIN}" fill="{spot}" stroke="#16325c" stroke-width="1.7" stroke-linejoin="round"/><path d="{d}" fill="{back}" stroke="#16325c" stroke-width="1.9" stroke-linejoin="round"/><path d="M11 -5.6C15 -7 19 -5.4 21 -3.4C17 .4 13 -1 11 -5.6ZM27 -.8L34.6 -6.4L33.6 0Z" fill="{spot}"/><circle cx="7" cy="-1.6" r="1.7" fill="#16325c"/></g>'
SVG = {
  "rest": fish(BODY, "#fff", "#ff6f96"),
  "link": fish(OPEN, "#ffe14a", "#ff5f8f") + '<g fill="#fff" stroke="#16325c" stroke-width="1.4"><circle cx="17" cy="4.2" r="2.6"/><circle cx="4" cy="17" r="2"/></g>',
  "text": '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path id="h" d="M16 5V20C16 26 7 26 7 19.5L10.6 22" stroke="#fff" stroke-width="6"/><circle cx="16" cy="4.6" r="2.2" stroke="#fff" stroke-width="5"/><path d="M16 7V20C16 26 7 26 7 19.5L10.6 22" stroke="#16325c" stroke-width="2.4"/><circle cx="16" cy="4.6" r="2.2" stroke="#16325c" stroke-width="2"/></g>',
}
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    for scale in (1, 2):
        g = b.new_page(viewport={"width": 32, "height": 32}, device_scale_factor=scale)
        for name, body in SVG.items():
            g.set_content(f'<style>*{{margin:0}}svg{{display:block}}</style><svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">{body}</svg>')
            g.screenshot(path=os.path.join(OUT, name + ("@2x" if scale == 2 else "") + ".png"), omit_background=True)
    b.close()
