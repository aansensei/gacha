# Serves this folder at http://localhost:4321/gacha/ and reloads the open page when a file changes. Local only.
import os,mimetypes
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from urllib.parse import unquote,urlparse
R=os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
def stamp():
    t=[]
    for d in ("","css","js","art","audio"):
        p=os.path.join(R,d)
        if not os.path.isdir(p): continue
        for e in os.scandir(p):
            if e.is_file() and not e.name.startswith("."): t.append(e.stat().st_mtime_ns)
    return str(len(t))+"-"+str(max(t))
JS="<script>(()=>{const v='%s';if(new URLSearchParams(location.search).has('still'))return;setInterval(async()=>{try{const n=await(await fetch('/__v')).text();if(n!==v&&!document.querySelector('dialog[open]'))location.reload()}catch(e){}},1200)})()</script>"
class H(BaseHTTPRequestHandler):
    protocol_version="HTTP/1.1"
    def out(s,b,t,c=200):
        s.send_response(c); s.send_header("Content-Type",t); s.send_header("Content-Length",str(len(b))); s.send_header("Cache-Control","no-store"); s.end_headers(); s.wfile.write(b)
    def do_GET(s):
        u=unquote(urlparse(s.path).path)
        if u=="/__v": return s.out(stamp().encode(),"text/plain")
        if u in ("/","/gacha"):
            s.send_response(302); s.send_header("Location","/gacha/"); s.send_header("Content-Length","0"); s.end_headers(); return
        if not u.startswith("/gacha/"): return s.out(b"not here","text/plain",404)
        f=os.path.realpath(os.path.join(R,u[7:] or "index.html"))
        if not f.startswith(R+os.sep) or os.sep+".git" in f or not os.path.isfile(f): return s.out(b"not here","text/plain",404)
        b=open(f,"rb").read(); t=mimetypes.guess_type(f)[0] or "application/octet-stream"
        if f.endswith(".js"): t="text/javascript"
        if f.endswith("index.html"): b=b.replace(b"</body>",(JS%stamp()).encode()+b"\n</body>")
        s.out(b,t)
    def log_message(s,*a): pass
if __name__=="__main__":
    print("http://localhost:4321/gacha/",flush=True); ThreadingHTTPServer.request_queue_size=128; ThreadingHTTPServer.daemon_threads=True; ThreadingHTTPServer(("127.0.0.1",4321),H).serve_forever()
