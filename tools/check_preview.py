# The local preview must serve the game and nothing private. Run: python tools/check_preview.py
import threading, urllib.error, urllib.request
import live

server = live.ThreadingHTTPServer(("127.0.0.1", 0), live.H)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/gacha/"

def status(path):
    try:
        with urllib.request.urlopen(base + path) as response: return response.status
    except urllib.error.HTTPError as error: return error.code

try:
    for path in ("", "js/account.js", "css/account.css", "manifest.webmanifest"):
        assert status(path) == 200, path
    for path in (".env", ".dev.vars", ".git/config", "worker/wrangler.toml", "worker/.dev.vars",
                 "supabase/schema.sql", "tools/live.py", "docs/account-security/CLAUDE_CODE.md",
                 "js/../worker/wrangler.toml", "js/%2e%2e/supabase/schema.sql", "js/..%2f..%2f.env",
                 "js/%5c..%5c.env", "js/.env", "js/account.js::$DATA", "%2egit/config", "js/%00"):
        assert status(path) == 404, path
finally:
    server.shutdown()
print("PASS: local preview serves public game files only")
# Pages runs Jekyll when configured to publish the branch. Its exclusion list
# must cover private project directories independently of the local preview.
from pathlib import Path
import re
root = Path(__file__).resolve().parent.parent
config = root / "_config.yml"
assert config.is_file(), "Missing Pages exclusions"
excluded = set(re.findall(r"^\s*-\s+([\w.-]+)\s*$", config.read_text(), re.MULTILINE))
assert {"docs", "worker", "supabase", "tools", ".wrangler"} <= excluded
workflow = (root / ".github/workflows/check.yml").read_text()
actions = re.findall(r"uses:\s+[^@\s]+@([^\s#]+)", workflow)
assert actions and all(re.fullmatch(r"[0-9a-f]{40}", v) for v in actions), "Mutable action pin"
print("PASS: Pages exclusions and immutable Actions pins")
