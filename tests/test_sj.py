#!/usr/bin/env python3
"""Prøver SJ-udgaven med den fælles navigation. NAV=sti til nav.js fra webhotellet. Kør først python3 tools/byg.py --sj"""
import http.server, os, tempfile; from faelles import *; import faelles
from playwright.sync_api import sync_playwright
NAV = os.environ['NAV']; BILL = os.environ.get('BILLEDER', '/tmp'); res = []
def ok(n, v, x=''): res.append(bool(v)); print('OK  ' if v else 'FEJL', n, x, flush=True)
gl = S.translate_path
def sti(self, p):
    q = p.split('?')[0]
    if q == '/SJ/nav.js': return NAV
    if q.startswith('/SJ/ordret/'): return str(ROD/'dist/SJ/ordret'/(q[11:] or 'index.html'))
    return gl(self, p)
S.translate_path = sti
with sync_playwright() as p:
    u = server(); c = p.chromium.launch_persistent_context(tempfile.mkdtemp(), executable_path=CHROME, viewport={'width': 1440, 'height': 900}); g = c.new_page(); fejl = []; net = []
    g.on('pageerror', lambda e: fejl.append(str(e))); g.on('console', lambda m: fejl.append(m.text) if m.type == 'error' else None); c.on('request', lambda r: net.append(r.url))
    g.goto(u+'/SJ/ordret/'); vent(g, 'crossOriginIsolated&&navigator.serviceWorker.controller&&window.SJ_NAV'); g.wait_for_timeout(300); aaben = "$('sj-nav').shadowRoot.querySelector('.root').classList.contains('open')"
    ok('navigationen er med, og ORDRET er markeret', g.evaluate("SJ_NAV.tools.find(t=>t.active)?.name") == 'ORDRET')
    g.keyboard.press('Alt+k'); ok('Alt+K åbner på forsiden', g.evaluate(aaben)); g.screenshot(path=BILL+'/sj1.png'); g.keyboard.press('Escape'); ok('Esc lukker', not g.evaluate(aaben))
    g.evaluate(LAEG, ['dansk']); g.set_input_files('#fil', str(MOD/'t/kort.wav')); vent(g, "$('go')"); g.wait_for_timeout(300)
    r = "(()=>{let a=$('sj-nav').shadowRoot.querySelector('.fab').getBoundingClientRect(),d=[];for(let b of document.querySelectorAll('#afspiller button,#afspiller input,#afspiller canvas,#ur')){let r=b.getBoundingClientRect();if(r.width&&r.left<a.right&&r.right>a.left&&r.top<a.bottom-1&&r.bottom>a.top+1)d.push(b.id||b.textContent)}return d})()"
    ok('knappen dækker ikke afspilleren', not g.evaluate(r), g.evaluate(r)); g.click('#go'); vent(g, 'P?.faerdig&&!koer'); g.wait_for_timeout(900); g.evaluate("$('msg').hidden=true;L.volume=0;document.activeElement.blur()"); g.screenshot(path=BILL+'/sj2.png')
    g.keyboard.press('Alt+k'); ok('Alt+K skifter værktøj, når man ikke skriver', g.evaluate(aaben) and g.evaluate('L.paused')); g.wait_for_timeout(250); g.screenshot(path=BILL+'/sj3.png')
    g.keyboard.press('Escape'); ok('Esc lukker menuen uden at starte lyden', not g.evaluate(aaben) and g.evaluate('L.paused')); g.evaluate("document.querySelector('.tx').focus()"); g.keyboard.press('Alt+k'); g.wait_for_timeout(300); ok('Alt+K afspiller, mens man skriver', not g.evaluate(aaben) and not g.evaluate('L.paused')); g.keyboard.press('Escape'); ok('Esc holder pause', g.evaluate('L.paused'))
    for w, h in [(1024, 768), (768, 900), (390, 844)]: g.set_viewport_size({'width': w, 'height': h}); g.reload(); vent(g, "window.SJ_NAV&&$('seneste')?.querySelector('[data-k=aabn]')"); g.click('#seneste [data-k=aabn]'); vent(g, 'P?.lyd'); g.wait_for_timeout(500); ok(f'{w} px: knappen dækker ikke afspilleren', not g.evaluate(r) and g.evaluate('document.documentElement.scrollWidth') <= w, g.evaluate(r))
    g.screenshot(path=BILL+'/sj4.png'); c.set_offline(True); g.reload(); g.wait_for_timeout(1500); ok('virker uden internet, også uden navigationen', g.is_visible('.slip')); c.set_offline(False)
    ok('ingen netkald ud og ingen fejl', not [x for x in net if not x.startswith((u, 'blob:', 'data:'))] and not [x for x in fejl if 'ERR_INTERNET' not in x and 'ERR_FAILED' not in x], fejl[:3]); c.close()
print(sum(res), 'af', len(res), 'bestået')
