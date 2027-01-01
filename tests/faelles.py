"""Fælles hjælp til test: lokal server, browser og modeller fra en mappe (MODELLER=mappe)."""
import http.server, threading, functools, os, json, re
from pathlib import Path
ROD = Path(__file__).resolve().parent.parent
MOD = Path(os.environ.get('MODELLER', '/home/claude/m'))
def find(url):
    """Oversætter en Hugging Face-adresse til en fil i MODELLER"""
    m = re.match(r'https://huggingface.co/([^/]+/[^/]+)/resolve/[^/]+/(.*)', url); r, n = m[1], m[2]
    if r.startswith('RyeAI'): return MOD/'ekko'/n.split('/')[-1]
    if 'pyannote' in r: return MOD/'spk/seg.onnx'
    if 'wespeaker' in r: return MOD/'spk/wes-model.onnx'
    return MOD/'hf'/r/n
class S(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript', '.js': 'text/javascript', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json'}
    iso = False
    def log_message(self, *a): pass
    def translate_path(self, p):
        if p.startswith('/__t/'): return str(MOD/'t'/p[5:])
        if p.startswith('/__m/'): return str(find(p[5:]))
        if p.startswith('/SJ/ordret/'): p = p[10:]
        return super().translate_path(p)
    def end_headers(self):
        if self.iso: self.send_header('Cross-Origin-Opener-Policy', 'same-origin'); self.send_header('Cross-Origin-Embedder-Policy', 'require-corp')
        super().end_headers()
def server(iso=False):
    h = type('H', (S,), {'iso': iso}); s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(h, directory=str(ROD)))
    threading.Thread(target=s.serve_forever, daemon=True).start(); return f'http://127.0.0.1:{s.server_port}'
LAEG = """async ids=>{let l=await caches.open(MODELLAGER);for(let id of ids)for(let f of Object.values(MODELLER[id].filer))if(!await l.match(f[0])){let r=await fetch('/__m/'+f[0]);if(!r.ok)throw Error(f[0]);await l.put(f[0],r)}}"""
CHROME = '/usr/bin/google-chrome'
def norm(s): return re.sub(r'[^\wæøå ]', ' ', s.lower()).split()
def wer(r, h):
    r, h = norm(r), norm(h); d = list(range(len(h)+1))
    for i, a in enumerate(r, 1):
        p, d[0] = d[0], i
        for j, b in enumerate(h, 1): p, d[j] = d[j], min(d[j]+1, d[j-1]+1, p+(a != b))
    return d[-1]/max(1, len(r))
import time
def vent(g, js, sek=120):
    """Venter på et udtryk. Appens CSP tillader ikke Playwrights egen wait_for_function"""
    t = time.time()
    while time.time()-t < sek:
        try:
            if g.evaluate('()=>!!(' + js + ')'): return True
        except Exception as e:
            if 'context was destroyed' not in str(e): raise
        g.wait_for_timeout(150)
    raise TimeoutError(js)
