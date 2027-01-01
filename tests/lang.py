"""Prøver en optagelse på fire timer: tid, hukommelse, ordfejl og genoptagelse"""
import subprocess; from faelles import *; from playwright.sync_api import sync_playwright
def rss():
    ud = subprocess.run("ps -eo rss,args | grep -- '--type=renderer' | grep -v grep | awk '{print $1}'", shell=True, capture_output=True, text=True).stdout.split(); return max([int(x) for x in ud] or [0])/1e3
with sync_playwright() as p:
    u = server(); b = p.chromium.launch(executable_path=CHROME); g = b.new_page(viewport={'width': 1440, 'height': 900}); g.on('pageerror', lambda e: print('FEJL', e, flush=True)); g.goto(u+'/SJ/ordret/'); vent(g, 'crossOriginIsolated'); g.wait_for_timeout(1000); g.evaluate(LAEG, ['dansk'])
    t = time.time(); g.set_input_files('#fil', str(MOD/'t/lang.mp3')); vent(g, "$('go')"); print('importeret efter', round(time.time()-t), 's', g.evaluate('P.fil.varighed'), flush=True); g.click('#go'); top = 0; bølge = None
    while True:
        g.wait_for_timeout(15000); top = max(top, rss()); s = g.evaluate("[P.naaet,P.faerdig&&!koer,P.toppe?.length,$('gang')?.innerText,$('msg').innerText]")
        if s[2] and not bølge: bølge = time.time()-t; print('lydbølge efter', round(bølge), 's', flush=True)
        print(round(time.time()-t), round(s[0]), round(rss()), (s[3] or '')[:80].replace('\n', ' '), flush=True)
        if s[1] or (not g.evaluate('!!koer')): print(s); break
    M = json.loads((MOD/'t/mellem.json').read_text()); facit = ' '.join(m['tekst'] for m in M); o = g.evaluate('P.org'); v = 457.5
    print('ialt', round(time.time()-t), 's, hukommelse højst', round(top), 'MB'); print('ordfejl pr. gang', [round(wer(facit, ' '.join(q['w'] for q in o if i*v <= q['fra'] < (i+1)*v)), 3) for i in range(0, 32, 4)])
    print('afsnit', g.evaluate('P.afs.length'), 'ord', len(o))
    print('tegn om, ms', g.evaluate("(()=>{let t=performance.now();tegnTekst();$('tekst').offsetHeight;return performance.now()-t})()"), 'lyt, ms', g.evaluate("(()=>{husk.gem('ordbog',['Galapagos','Kundalini','Næstved Kommune']);let t=performance.now();regnLyt();return performance.now()-t})()"))
    g.evaluate("$('rul').scrollTop=5e5"); g.wait_for_timeout(300); g.evaluate("saetMarkoer(elAf(P.afs[900].id).querySelector('.tx'),3)"); t = time.time(); g.keyboard.type('abcdefghij'); print('ti tegn på', round((time.time()-t)*1000), 'ms'); g.evaluate("afspil(14000)"); g.wait_for_timeout(1500); print('spol til slut', g.evaluate("[L.currentTime,nuAf,af(nuAf)?.fra]")); g.screenshot(path='/tmp/lang.png')
    b.close()
