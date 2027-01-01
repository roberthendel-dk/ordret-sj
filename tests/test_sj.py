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
    synlig = lambda: g.evaluate("$('hoejre').getBoundingClientRect().width>0")
    g.click('#panelh'); g.wait_for_timeout(200); ok('telefon: sidepanelet har et kryds', synlig() and g.is_visible('#lukh') and g.evaluate("(()=>{let a=$('lukh').getBoundingClientRect(),b=$('hoejre').getBoundingClientRect();return a.width>=44&&a.right<=b.right+1&&a.left>=b.left})()")); g.click('#hfaner [data-p=talere]'); g.wait_for_timeout(200); g.screenshot(path=BILL+'/sj5.png')
    g.click('#lukh'); ok('krydset lukker', not synlig()); g.click('#panelh'); g.mouse.click(8, 400); ok('tryk ved siden af lukker', not synlig()); g.click('#menu'); g.wait_for_timeout(200); g.screenshot(path=BILL+'/sj6.png'); g.click('#lukv'); ok('menuen lukker med kryds', not g.evaluate("document.body.classList.contains('visv')"))
    for k in ['visn', 'printk']:
        g.click('#'+k); g.wait_for_timeout(150); ok(f'telefon: {k} har titel og kryds og dækkes ikke', g.evaluate("(()=>{let m=document.querySelector('.svaev'),r=m.getBoundingClientRect(),k=m.querySelector('.kryds').getBoundingClientRect();return Math.abs(r.bottom-innerHeight)<2&&k.width>=44&&[...m.querySelectorAll('button')].every(b=>{let q=b.getBoundingClientRect();return m.contains(document.elementFromPoint(q.right-20,q.top+q.height/2))})})()"), g.inner_text('.mtop b')); g.screenshot(path=BILL+f'/{k}.png')
        g.click('.svaev .kryds'); ok(f'{k}: krydset lukker', g.locator('.svaev').count() == 0); g.click('#'+k); g.mouse.click(190, 120); ok(f'{k}: tryk ved siden af lukker uden at ramme noget andet', g.locator('.svaev,.bagved').count() == 0 and g.evaluate('udg') == 'arb')
    f0 = g.evaluate("husk.hent('str',16)"); g.click('#visn'); g.click('.svaev .pk button:nth-child(1)'); g.click('.svaev .pk button:nth-child(1)'); ok('tekststørrelsen kan ændres flere gange i træk', g.evaluate("husk.hent('str',16)") == f0+4 and g.locator('.svaev').count() == 1); g.click('.svaev .pk button:nth-child(2)'); g.click('.svaev .pk button:nth-child(2)'); g.click('.svaev .kryds')
    g.click('#hoved'); g.wait_for_timeout(200); g.screenshot(path=BILL+'/dlg.png'); ok('dialogen har kryds', g.is_visible('#dlg .kryds')); g.click('#dlg .kryds'); ok('krydset lukker dialogen', not g.evaluate("$('dlg').open"))
    g.evaluate("window.print=()=>{};window.dispatchEvent(new Event('beforeprint'));window.dispatchEvent(new Event('afterprint'))"); ok('teksten til print bliver ikke tømt for tidligt', g.evaluate("$('print').textContent.length>200"))
    g.set_viewport_size({'width': 320, 'height': 640}); g.click('#panelh'); g.evaluate("P.citater=Array.from({length:128},(_,i)=>({id:'c'+i,tekst:'x',arb:'x',org:'x',fra:1,til:2,taler:null,note:'',emner:'',status:CSTATUS[0]}));tegnPanel()"); g.screenshot(path=BILL+'/sj7.png'); ok('krydset kan ses på 320 px med mange citater', g.evaluate("$('lukh').getBoundingClientRect().right<=320&&$('hind').scrollWidth<=$('hind').clientWidth+1&&[...document.querySelectorAll('#hfaner [data-p]')].every(b=>{let r=b.getBoundingClientRect(),k=$('lukh').getBoundingClientRect();return r.right<=k.left||r.top>=k.bottom-1})"), g.evaluate("$('lukh').getBoundingClientRect().right")); g.click('#lukh')
    g.set_viewport_size({'width': 1440, 'height': 900}); g.click('#visn'); g.wait_for_timeout(150); g.screenshot(path=BILL+'/visn-stor.png'); g.click('#visn'); ok('et tryk mere på knappen lukker menuen', g.locator('.svaev').count() == 0); g.evaluate("husk.gem('panelh',true);visFane()"); ok('computer: intet kryds', synlig() and not g.is_visible('#lukh') and not g.is_visible('#slor')); g.set_viewport_size({'width': 390, 'height': 844}); g.evaluate("lukPanel()")
    g.screenshot(path=BILL+'/sj4.png'); c.set_offline(True); g.reload(); g.wait_for_timeout(1500); ok('virker uden internet, også uden navigationen', g.is_visible('.slip')); c.set_offline(False)
    ok('ingen netkald ud og ingen fejl', not [x for x in net if not x.startswith((u, 'blob:', 'data:'))] and not [x for x in fejl if 'ERR_INTERNET' not in x and 'ERR_FAILED' not in x], fejl[:3]); c.close()
print(sum(res), 'af', len(res), 'bestået')
