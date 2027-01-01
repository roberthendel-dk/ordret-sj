#!/usr/bin/env python3
"""Kort kontrol i WebKitGTK, der bruger samme motor som Safari. Det er ikke Safari selv.
Kræver webkit2gtk-driver, xvfb og selenium. Brug: xvfb-run -a python3 tests/webkit.py"""
import glob, sys; from faelles import *
from selenium import webdriver; from selenium.webdriver.webkitgtk.options import Options; from selenium.webdriver.webkitgtk.service import Service
u = server(); o = Options(); o.binary_location = glob.glob('/usr/lib/*/webkit2gtk-4.1/MiniBrowser')[0]; o.add_argument('--automation')
d = webdriver.WebKitGTK(options=o, service=Service('/usr/bin/WebKitWebDriver')); d.set_window_size(1400, 900); d.set_script_timeout(300); js = d.execute_script
def v(x, s=120):
    t = time.time()
    while time.time()-t < s:
        try:
            if js('return !!('+x+')'): return True
        except Exception as e: f = e
        time.sleep(.4)
    print('NÅEDE IKKE', x, js("return $('msg').innerText")); return False
try:
    d.get(u+'/SJ/ordret/'); v('document.readyState=="complete"'); time.sleep(3); print(js('return [navigator.userAgent,crossOriginIsolated,!!navigator.serviceWorker?.controller,typeof AudioDecoder,!!(window.Highlight&&CSS.highlights),typeof MediaRecorder]'))
    print('modeller', d.execute_async_script("let k=arguments[0];("+LAEG+")(['dansk']).then(()=>k('ok'),e=>k(String(e)))"))
    F = ' '.join(x['tekst'] for x in json.loads((MOD/'t/kort.json').read_text()))
    for f in sys.argv[1:] or ['wav', 'mp3', 'm4a', 'opus']:
        js("lukProjekt()"); js("fetch('/__t/f.'+arguments[0]).then(r=>r.blob()).then(b=>importer([new File([b],'f.'+arguments[0])]))", f)
        if not v("$('go')", 40): continue
        js("$('go').click()"); ok = v('P?.faerdig&&!koer', 150); print(f, ok, js("return [!!P.arb,koer?.trin,$('msg').innerText.slice(0,120)]"), 'ordfejl', round(wer(F, js("return P.afs.map(a=>tekstAf(a.ord)).join(' ')")), 3)); js("gem(P)"); time.sleep(.5)
    js("afspil(10)"); time.sleep(2); print('afspilning', js("return [L.currentTime,L.error?.message]")); js("L.pause();fane='lyt';regnLyt();tegnPanel()"); time.sleep(.5); d.save_screenshot('/tmp/webkit.png')
    js("visListeTest=0;arkiv()"); time.sleep(1); print('arkiv', js("return document.querySelectorAll('#arkliste .proj').length"))
finally: d.quit()
