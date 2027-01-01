#!/usr/bin/env python3
"""Prøver ORDRET i Chrome med rigtige modeller og rigtig dansk tale.
Kræver Playwright, python-docx, pypdf, numpy og soundfile. MODELLER=mappe peger på modeller (ekko, spk, hf) og testlyd (t)."""
import sys, io, json, zipfile, csv, re, tempfile, subprocess
from faelles import *
from playwright.sync_api import sync_playwright
T = MOD/'t'; res = []; FACIT = ' '.join(x['tekst'] for x in json.loads((T/'kort.json').read_text()))
def ok(n, v, x=''): res.append((n, bool(v))); print('OK  ' if v else 'FEJL', n, x, flush=True)
def hent(g, f):
    with g.expect_download(timeout=60000) as d: f()
    return Path(d.value.path()).read_bytes(), d.value.suggested_filename
def ny(b, u, fast=None):
    c = fast or b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True); g = c.new_page(); g.net = []; g.fejl = []
    c.on('request', lambda r: g.net.append(r.url)); g.on('pageerror', lambda e: g.fejl.append(str(e))); g.on('console', lambda m: g.fejl.append(m.text) if m.type == 'error' else None)
    g.goto(u+'/SJ/ordret/'); vent(g, 'crossOriginIsolated&&navigator.serviceWorker.controller'); return g
def skriv(g, fil, tal=False):
    g.evaluate('lukProjekt()'); g.set_input_files('#fil', str(T/fil)); vent(g, "$('go')")
    if tal: g.check('#foreslaa'); g.wait_for_timeout(300)
    g.click('#go'); vent(g, 'P?.faerdig&&!koer', 300); g.wait_for_timeout(1200)
luk = lambda g: g.evaluate("$('dlg').open&&$('dlg').close()")
ALT = "JSON.stringify([P.afs,P.org,P.citater,P.talere,P.noter,P.ren],(k,v)=>v===false||v===''||k=='visnote'?undefined:v&&typeof v=='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v)"
TXT = "P.afs.map(a=>tekstAf(a.ord)).join(' ')"
with sync_playwright() as p:
    u = server(); b = p.chromium.launch(executable_path=CHROME, args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', f'--use-file-for-fake-audio-capture={T/"kort.wav"}%noloop'])
    g = ny(b, u); ok('åbner i en undermappe og får flere tråde', True); g.evaluate(LAEG, ['dansk', 'talere'])
    # Formater
    ren = norm(FACIT)
    for f in ['wav', 'mp3', 'm4a', 'aac', 'flac', 'ogg', 'opus', 'mp4', 'mov', 'webm']:
        try:
            skriv(g, 'f.'+f); w = wer(FACIT, g.evaluate(TXT))
            # Spol til fem steder, og sammenlign det, der kommer ud af afspilleren, med den oprindelige lyd
            a = g.evaluate("""async()=>{let x=window.tx||=new AudioContext({sampleRate:16000});let r=window.ref||=await(async()=>(await x.decodeAudioData(await(await fetch('/__t/kort.wav')).arrayBuffer())).getChannelData(0))();
              if(!window.kl){window.kl=x.createMediaElementSource(L);window.op=x.createScriptProcessor(2048,1,1);kl.connect(op);op.connect(x.destination)}await x.resume();let ud=[];
              for(let t of[3,20,30.5,42,50]){L.pause();L.currentTime=t;await new Promise(r=>{let i=setInterval(()=>{if(!L.seeking){clearInterval(i);r()}},20)});let d=[];op.onaudioprocess=e=>d.push(e.inputBuffer.getChannelData(0).slice());await L.play();await new Promise(r=>setTimeout(r,1500));L.pause();op.onaudioprocess=null;let a=new Float32Array(d.length*2048);d.forEach((v,i)=>a.set(v,i*2048));let s=a.findIndex(v=>v!=0);a=a.slice(s+1600,s+1600+9600);
               let bedst=-1,hv=0;for(let fin of[8,1]){let lo=fin==8?Math.round((t-1)*16000):hv-16,hi=fin==8?Math.round((t+1.2)*16000):hv+16;if(fin==1)bedst=-1;for(let o=lo;o<hi;o+=fin){let c=0,e=0;for(let i=0;i<a.length;i+=3){let q=r[o+i]||0;c+=a[i]*q;e+=q*q}c/=Math.sqrt(e+1e-9);if(c>bedst){bedst=c;hv=o}}}ud.push(Math.round((hv-1600)/16-t*1000))}return ud}""")
            ok(f'{f}: læses, skrives ud og spoler rigtigt', w < .2 and max(map(abs, a)) < 160, f'ordfejl {w:.3f}, afvigelse {a} ms')
        except Exception as e: ok(f'{f}', False, str(e)[:200])
    ok('varighed passer', abs(g.evaluate('P.fil.varighed')-58.26) < .2)
    g.evaluate("kl.disconnect();kl.connect(tx.destination)")
    # Talere og grundprojekt
    g.evaluate("husk.gem('ordbog',['Galápagosøerne','Kundalini','NPWS'])"); skriv(g, 'kort.wav', True)
    ok('talerforslag', g.evaluate('P.talere.length') == 2 and g.evaluate('P.afs.every(a=>a.taler)')); N0 = g.evaluate('P.afs.length')
    g.evaluate("afspil(3)"); g.wait_for_timeout(700); ok('ord og afsnit fremhæves under afspilning', g.evaluate("CSS.highlights.has('ord')&&!!document.querySelector('.af.nu')")); g.evaluate('L.pause()')
    g.click('.af:nth-child(2) .tid'); g.wait_for_timeout(400); ok('klik på tid afspiller derfra', abs(g.evaluate('L.currentTime-P.afs[1].fra')) < 1 and not g.evaluate('L.paused')); g.keyboard.press('Escape'); ok('Esc holder pause', g.evaluate('L.paused'))
    # Redigering
    org = g.evaluate("JSON.stringify(P.org)"); tx = '.af:nth-child(2) .tx'; foer = g.evaluate("P.afs[1].ord.map(o=>o.fra)")
    g.click(tx); g.keyboard.press('Home'); g.keyboard.press('Control+Home'); g.keyboard.type('Altså '); g.wait_for_timeout(200)
    ok('ret i teksten, og andre ord beholder tiden', g.evaluate("P.afs[1].ord[0].w") == 'Altså' and g.evaluate("P.afs[1].ord.slice(1).map(o=>o.fra)") == foer)
    g.keyboard.press('Control+z'); ok('fortryd', g.evaluate("P.afs[1].ord.map(o=>o.fra)") == foer); g.keyboard.press('Control+Shift+z'); ok('gentag', g.evaluate("P.afs[1].ord[0].w") == 'Altså'); g.keyboard.press('Control+z')
    g.evaluate("saetMarkoer(elAf(P.afs[1].id).querySelector('.tx'),tekstAf(P.afs[1].ord).indexOf('Den består'))"); g.keyboard.press('Enter'); ok('Enter deler afsnittet med rigtig tid', g.evaluate('P.afs.length') == N0+1 and g.evaluate("P.afs[2].ord[0].w=='Den'&&P.afs[2].fra==P.afs[2].ord[0].fra"))
    g.keyboard.press('Backspace'); ok('slet tilbage samler igen', g.evaluate('P.afs.length') == N0)
    g.keyboard.press('Alt+2'); g.keyboard.press('Alt+3'); ok('tal vælger taler, mens man skriver', g.evaluate("P.talere.length==3&&P.afs[1].taler==P.talere[2].id&&P.afs[1].fast")); g.click('#fort'); g.click('#fort')
    g.click(tx); g.keyboard.press('Alt+i'); g.click('.svaev .pk button:nth-child(4)'); ok('indsæt [Navn skal kontrolleres]', '[Navn skal kontrolleres]' in g.evaluate(TXT)); g.click('#fort')
    g.hover('.af:nth-child(1)'); g.check('.af:nth-child(1) .hd input'); g.click('.af:nth-child(3) .hd input', modifiers=['Shift']); ok('vælg flere afsnit med skift', g.evaluate('valgteAf.size') == 3); g.click('#valgte [data-v=taler]'); g.click('.svaev .pk button:nth-child(1)'); ok('samme taler til flere', g.evaluate("P.afs.slice(0,3).every(a=>a.taler==P.talere[0].id)")); g.click('#valgte [data-v=ryd]'); g.click('#fort')
    ok('originalen er uændret', g.evaluate("JSON.stringify(P.org)") == org)
    # Søg og erstat
    g.fill('#q', 'shooters'); g.wait_for_timeout(400); ok('søg viser antal', g.inner_text('#qn') == '2', g.inner_text('#qn')); g.keyboard.press('Enter'); ok('hopper til lyden', g.inner_text('#qn') == '1 af 2' and abs(g.evaluate("L.currentTime-fund[0].fra")) < .1)
    g.click('#qm'); g.fill('#sf', '0:00'); g.fill('#ss', '0:20'); g.wait_for_timeout(100); ok('søg i tidsrum', g.inner_text('#qn') == 'Ingen'); g.fill('#ss', ''); g.fill('#er', 'Skytter'); g.click('#ea'); g.click('#dlg .hoved'); g.wait_for_timeout(200); ok('erstat alle', g.evaluate(TXT).count('Skytter') == 2); g.click('#fort'); g.fill('#q', ''); g.click('#qm')
    # Ordbog
    g.click('#hfaner [data-p=lyt]'); vent(g, 'forslag.length'); f = g.evaluate("forslag.map(f=>f.fra+'>'+f.til)"); ok('ordbogen foreslår og retter ikke selv', any('Npws>NPWS' in x for x in f) and 'NPWS' not in g.evaluate(TXT), f)
    i = [k for k, x in enumerate(f) if 'NPWS' in x][0]; g.click(f'[data-o="{i}"] [data-k=ret]'); ok('godkendt rettelse', 'NPWS' in g.evaluate(TXT)); ok('lyt efter har begrundelser', g.evaluate("lyt.length>0&&lyt.every(x=>x.hv)")); g.click('#lnaeste'); g.wait_for_timeout(300); n = g.evaluate("Object.keys(P.hoert).length"); g.click('#lhoert'); ok('hørt fjerner fra listen', g.evaluate("Object.keys(P.hoert).length") == n+1); g.evaluate('L.pause()')
    r = g.evaluate("""()=>{let o=t=>t.split(' ').map((w,i)=>({w,fra:i,til:i+1})),A=[{id:'a',ord:o('Vi mødte Kenet Sørensen i Nestved Komune. Nestveds borgmester, Karsten Rasmusen, var der ikke.')}],F=ordbogForslag(A,['Kenneth Sørensen','Næstved Kommune','Næstved','Carsten Rasmussen']);return[tekstAf(brugForslag(A,F).afs[0].ord),tekstAf(A[0].ord).includes('Nestved Komune')]}"""); ok('ordbogen retter flere navne i samme afsnit og bevarer ejefald og tegn', r[0] == 'Vi mødte Kenneth Sørensen i Næstved Kommune. Næstveds borgmester, Carsten Rasmussen, var der ikke.' and r[1], r[0])
    foer = g.evaluate(TXT); g.click('#ordbogknap'); g.fill('#ob', 'NPWS\nGalapagosøerne\nKundalini\nNSW'); g.click('#dlg button:has-text("Gem og opdatér teksten")'); g.wait_for_timeout(300); ok('gem ordbog viser forslag og retter ikke selv', g.locator('#dlg [data-i]').count() > 0 and g.evaluate(TXT) == foer, g.inner_text('#dlg .ordl')[:160]); g.screenshot(path='/tmp/ordl.png')
    g.click('#dlg .slut .hoved'); g.wait_for_timeout(200); ny_ = g.evaluate(TXT); ok('godkendte forslag retter teksten samlet', ny_ != foer and 'NSW' in ny_, g.inner_text('#msg')); g.click('#msg button:has-text("Fortryd")'); ok('ét tryk fortryder alle rettelser fra ordbogen', g.evaluate(TXT) == foer)
    g.click('#ordbogknap'); g.fill('#ob', 'Rådmandshaven'); g.click('#dlg button:has-text("Gem og opdatér teksten")'); g.wait_for_timeout(200); ok('siger til, når der ikke er noget at rette', 'Søg og erstat' in g.inner_text('#msg') and not g.evaluate("$('dlg').open")); g.evaluate("$('msg').hidden=true;husk.gem('ordbog',['NPWS'])")
    # Citater
    g.evaluate("""()=>{let a=P.afs[1],t=elAf(a.id).querySelector('.tx').firstChild,s=getSelection(),r=document.createRange(),i=t.data.indexOf('Den består');r.setStart(t,i);r.setEnd(t,t.length);s.removeAllRanges();s.addRange(r)}"""); g.wait_for_timeout(300); g.click('#citatknap'); g.wait_for_timeout(200)
    c = g.evaluate('P.citater[0]'); ok('citat med tid, taler og maskinens ordlyd', c['tekst'].startswith('Den består') and c['org'] == c['tekst'] and c['status'] == 'Ikke kontrolleret' and c['fra'] > 20, c['tekst'])
    g.evaluate("P.talere=P.talere.map(t=>({...t,navn:'Carsten Rasmussen'}))"); ok('citat med kilde', g.evaluate('citatTekst(P.citater[0].tekst,navnAf(P,P.citater[0].taler))').endswith('kærlighed," siger Carsten Rasmussen.'))
    g.click('.kort [data-k=hoer10]'); g.wait_for_timeout(300); ok('hør ti sekunder før', abs(g.evaluate('L.currentTime')-(c['fra']-10)) < 1); g.evaluate('L.pause()')
    g.select_option('.kort [data-f=status]', 'Kontrolleret'); g.click('.kort summary'); g.fill('.kort [data-f=tekst]', 'Den består af yoga.'); ok('ændret kontrolleret citat skal genhøres', g.evaluate("P.citater[0].status") == 'Skal genhøres'); g.click('#fort'); g.click('#fort')
    g.evaluate("aendr(P,()=>P.citater=P.citater.map(c=>({...c,status:CSTATUS[3],note:'=1+1',emner:'tro'})));tegnPanel()")
    # Renskrevet
    r = g.evaluate("""()=>{let o=t=>t.split(' ').map((w,i)=>({w,fra:i,til:i+1})),f=t=>{let a=o(t);return rensTekst(a,rensForslag(a,{fyld:true,gentag:true}))};return[f('Øh, jeg jeg kan ikke ikke love det, øhm.'),f('Det er det er måske måske rigtigt'),f('Nej nej, vi har nok 5 5 dage'),f('Hmm. vi vi siger aldrig aldrig ja')]}""")
    ok('renskriv fjerner fyld og rører ikke ved ikke, måske, aldrig og tal', r[0] == 'Jeg kan ikke ikke love det.' and r[1] == 'Det er måske måske rigtigt' and 'Nej nej' in r[2] and '5 5' in r[2] and 'aldrig aldrig' in r[3], r)
    g.click('[data-u=ren]'); g.click('.rret'); g.keyboard.press('Control+Home'); g.keyboard.type('NYT '); ok('renskrevet ændrer ikke udskriften', 'NYT' in g.evaluate("udgave(P,'ren')[0].tekst") and 'NYT' not in g.evaluate(TXT))
    g.click('[data-u=sam]'); g.wait_for_timeout(200); ok('sammenlign viser rettelsen', 'NPWS' in g.inner_text('#tekst ins')); g.click('[data-u=arb]')
    # Gennem eksport og tilbage
    g.evaluate("P.noter='Æblegrød på Ærø';P.kilde='Åse';aendr(P,()=>skift(P,P.afs[0].id,{note:'Husk <b>dette</b>'}))"); E = {}
    for f in ['docx', 'pdf', 'txt', 'md', 'json', 'csv', 'srt', 'vtt']:
        g.evaluate("void eksporter()"); g.wait_for_selector('#dlg [data-f]'); g.click(f'#dlg [data-f={f}]')
        for o in ['ren', 'org', 'noter']:
            if g.is_enabled(f'#dlg [data-o={o}]'): g.check(f'#dlg [data-o={o}]')
        E[f], navn = hent(g, lambda: g.click('#dlg .slut .hoved')); g.wait_for_timeout(100)
    import docx, pypdf
    d = '\n'.join(q.text for q in docx.Document(io.BytesIO(E['docx'])).paragraphs); ok('Word', all(x in d for x in ['kæmpeskildpadden', 'Carsten Rasmussen', 'Husk <b>dette</b>', 'Æblegrød på Ærø', 'NYT', 'Maskinelt udskrevet']), len(d))
    Path('/tmp/ordret.pdf').write_bytes(E['pdf']); Path('/tmp/ordret.docx').write_bytes(E['docx']); d = ' '.join(s.extract_text() for s in pypdf.PdfReader(io.BytesIO(E['pdf'])).pages); ok('PDF', all(x in re.sub(r'\s+', ' ', d) for x in ['kæmpeskildpadden', 'Æblegrød på Ærø', 'Åse']))
    t = E['txt'].decode(); ok('tekst og markdown', 'ORIGINAL' not in t and 'MASKINENS OPRINDELIGE TEKST' in t and '# ' in E['md'].decode() and '00:00:0' in t); j = json.loads(E['json']); ok('JSON', j['citater'][0]['tekst'].startswith('Den består') and j['udskrift'][0]['ord'][0]['fra'] > 0)
    k = list(csv.reader(io.StringIO(E['csv'].decode('utf-8-sig')), delimiter=';')); ok('CSV', k[0][0] == 'Start' and len(k) == N0+1 and E['csv'][:3] == b'\xef\xbb\xbf'); ok('CSV kan ikke udløse formler', "'=1+1" in g.evaluate('citatCsv(P,P.citater)'))
    s = re.findall(r'(\d\d):(\d\d):(\d\d),(\d{3}) --> (\d\d):(\d\d):(\d\d),(\d{3})\n((?:.+\n)+)', E['srt'].decode()); tt = lambda m, i: int(m[i])*3600+int(m[i+1])*60+int(m[i+2])+int(m[i+3])/1000
    ok('SRT: rækkefølge og linjelængde', len(s) > 5 and all(tt(a, 0) < tt(a, 4) for a in s) and all(tt(a, 4) <= tt(c, 0)+.001 for a, c in zip(s, s[1:])) and all(len(l) <= 42 for m in s for l in re.sub(r'^Carsten Rasmussen: ', '', m[8]).strip().split('\n')), len(s)); ok('VTT', E['vtt'].decode().startswith('WEBVTT\n\n00:'))
    zb, zn = hent(g, lambda: g.evaluate('void gemZip(P)')); z = zipfile.ZipFile(io.BytesIO(zb)); ok('ZIP er gyldig og har lyden', z.testzip() is None and z.read('lyd/lyd.wav') == (T/'kort.wav').read_bytes(), zn)
    foer = g.evaluate(ALT); pid = g.evaluate('P.id'); tmp = Path(tempfile.mkdtemp()); (tmp/'a.zip').write_bytes(zb); g.set_input_files('#zipfil', str(tmp/'a.zip')); vent(g, f"P?.id!='{pid}'&&P?.lyd"); ok('ZIP ud og ind giver samme projekt', g.evaluate(ALT) == foer)
    ond = json.loads(z.read('projekt.json')); ond['navn'] = '<img src=x onerror=window.X=1>'; ond['talere'][0].update(navn='<svg onload=window.X=1>', farve='red;}</style><script>', id='"><b>'); ond['afs'][0]['note'] = '</textarea><img src=x onerror=window.X=1>'; ond['citater'][0]['tekst'] = '<img src=x onerror=window.X=1>'
    with zipfile.ZipFile(tmp/'ond.zip', 'w', zipfile.ZIP_DEFLATED) as q: q.writestr('projekt.json', json.dumps(ond)); pid = g.evaluate('P.id')
    g.set_input_files('#zipfil', str(tmp/'ond.zip')); vent(g, f"P?.id!='{pid}'"); [g.click(f'#hfaner [data-p={x}]') for x in ['talere', 'om', 'citater']]; g.click('#arkiv'); g.wait_for_timeout(500); ok('kode i en fremmed fil bliver ikke kørt', g.evaluate("window.X===undefined&&!document.querySelector('#midte img,#hind img')"))
    (tmp/'x.zip').write_bytes(b'PK\x03\x04hej'); g.set_input_files('#zipfil', str(tmp/'x.zip')); g.wait_for_timeout(300); ok('ødelagt ZIP giver besked', 'ikke et projekt' in g.inner_text('#msg')); (tmp/'nej.mp3').write_text('hej'); g.set_input_files('#fil', str(tmp/'nej.mp3')); g.wait_for_timeout(700); ok('ulæselig fil giver besked', 'kan ikke læses' in g.inner_text('#msg'), g.inner_text('#msg')[:90])
    # Genåbning, afbrydelse og genoptagelse
    g.reload(); vent(g, "$('alle')"); g.click('#arkiv'); vent(g, "$('arkliste')?.children.length"); n = g.locator('#arkliste .proj').count(); g.click('#arkliste .proj:nth-child(2) [data-k=aabn]'); vent(g, 'P?.lyd'); ok('projekt åbnes igen efter genindlæsning', g.evaluate("P.citater.length==1&&P.afs.length") == N0, n)
    g.click('#hfaner [data-p=om]'); g.fill('#hind [data-f=emne]', 'Skole'); g.wait_for_timeout(900); g.evaluate('arkiv()'); g.wait_for_timeout(500); g.fill('#aq', 'skole'); ok('søg i arkivet', g.locator('#arkliste .proj').count() == 1); g.click('#arkliste [data-k=slet]'); g.click('#dlg .fare'); g.wait_for_timeout(600); ok('slet projekt', g.evaluate("lager.liste().then(l=>l.length)") == n-1)
    g.evaluate('lukProjekt()'); g.set_input_files('#fil', str(T/'mellem.wav')); vent(g, "$('go')"); g.click('#go'); vent(g, 'P.naaet>60', 90); g.click('#gp'); vent(g, "koer?.trin=='pause'"); x = g.evaluate('P.naaet'); g.wait_for_timeout(1500); ok('pause', g.evaluate('P.naaet') == x); g.click('#gp'); vent(g, f'P.naaet>{x}'); ok('fortsæt', True)
    g.click('.af:nth-child(1) .tx'); g.keyboard.press('Control+Home'); g.keyboard.type('RETTET '); x = g.evaluate('P.naaet'); vent(g, f'P.naaet>{x}'); g.evaluate("document.activeElement.blur()"); g.click('#fort'); ok('ret under udskrivning, og fortryd sletter ikke ny tekst', g.evaluate("P.afs[0].ord[0].w!='RETTET'&&P.afs.at(-1).til>100"))
    g.wait_for_timeout(700); g.on('dialog', lambda d: d.accept()); g.reload(); vent(g, "$('alle')"); g.click('#seneste .proj [data-k=aabn]'); vent(g, 'P?.lyd'); x = g.evaluate('P.naaet'); ok('afbrudt arbejde er gemt', 60 < x < 450, round(x)); ok('knappen siger fortsæt', g.inner_text('#hoved') == 'Fortsæt udskriften'); g.click('#hoved'); vent(g, 'P.faerdig&&!koer', 200)
    w = wer(' '.join(q['tekst'] for q in json.loads((T/'mellem.json').read_text())), g.evaluate(TXT)); ok('genoptaget udskrift er hel', w < .16, f'ordfejl {w:.3f}'); o = g.evaluate("P.org.map(o=>o.fra)"); ok('tiderne stiger hele vejen', all(a <= c+.01 for a, c in zip(o, o[1:])))
    # Facit: hvor tæt er første ord i hver sætning på den rigtige begyndelse
    import soundfile, numpy as np
    M = json.loads((T/'mellem.json').read_text()); lyd, hz = soundfile.read(T/'mellem.wav'); beg = []
    for m in M:
        x = lyd[int(m['fra']*hz):int(m['til']*hz)]; e = np.sqrt([np.mean(x[i:i+160]**2) for i in range(0, len(x)-160, 160)]); beg.append(m['fra']+np.argmax(e > .12*e.max())/100)
    af = sorted(min(abs(q-s) for q in o) for s in beg); ok('ordtider: første ord i 40 sætninger', af[20] < .25 and af[35] < .6, f'midterste afvigelse {af[20]:.2f} s, 36 af 40 inden for {af[35]:.2f} s')
    # Optagelse
    g.click('#optagknap'); g.wait_for_timeout(300); g.click('#rstart'); g.wait_for_timeout(5000); niv = g.evaluate("$('niveau').getAttribute('aria-valuenow')"); k = g.evaluate("lager.optagelser().then(o=>Object.values(o)[0]?.length)"); ok('optagelse gemmes løbende', k and k >= 2, k); g.click('#rpause'); a = g.inner_text('#rtid'); g.wait_for_timeout(1500); ok('pause i optagelsen', g.inner_text('#rtid') == a); g.click('#rpause'); g.wait_for_timeout(9000); g.click('#rstop'); g.wait_for_selector('#rskriv'); g.click('#rskriv'); vent(g, "$('go')"); ok('optagelsen har varighed og kan spoles', 12 < g.evaluate('P.fil.varighed') < 17, g.evaluate('P.fil.varighed')); ok('mellemlageret er ryddet', g.evaluate("lager.optagelser().then(o=>Object.keys(o).length)") == 0); g.click('#go'); vent(g, 'P.faerdig&&!koer', 60); ok('optagelsen kan skrives ud', 'kontinentet' in g.evaluate(TXT), g.evaluate(TXT)[:90])
    g.click('#optagknap'); g.click('#rstart'); g.wait_for_timeout(5000); g.reload(); g.wait_for_timeout(1500); ok('afbrudt optagelse tilbydes', 'blev ikke gjort færdig' in g.inner_text('#msg')); g.click('#msg button:has-text("Hent den frem")'); vent(g, 'P?.lyd', 20); ok('afbrudt optagelse reddes', g.evaluate('P.fil.varighed') > 2, g.evaluate('P.fil.varighed'))
    # Kø
    g.evaluate('lukProjekt()'); g.evaluate('koe=[]'); g.set_input_files('#fil', [str(T/'f.mp3'), str(T/'f.ogg')]); vent(g, 'koe.length==2'); g.click('#koestart'); vent(g, 'koe.every(p=>p.faerdig)&&!koer', 90); ok('køen skriver alle ud', True)
    # Modelvalg og ny udskrift
    hoved = g; g = ny(None, u, fast=p.chromium.launch_persistent_context(tempfile.mkdtemp(), executable_path=CHROME, viewport={'width': 1440, 'height': 900}, accept_downloads=True)); g.evaluate(LAEG, ['dansk', 'small']); g.evaluate("lukProjekt()"); g.set_input_files('#fil', str(T/'kort.wav')); vent(g, "$('go')"); ok('modelvalget ligger fremme, og dansk er valgt', g.is_visible('[data-m=dansk][aria-pressed=true]') and g.is_visible('[data-m=small]') and 'mange fejl på dansk' in g.inner_text('[data-m=small]'), g.inner_text('.valg'))
    g.select_option('#sprog', 'en'); g.wait_for_timeout(400); ok('engelsk giver andre modeller', g.locator('[data-m=dansk]').count() == 0 and g.is_visible('[data-m=base]')); g.select_option('#sprog', 'da'); g.wait_for_timeout(400); ok('tilbage til dansk vælger den danske', g.is_visible('[data-m=dansk][aria-pressed=true]')); g.click('#go'); vent(g, 'P.faerdig&&!koer', 60)
    g.evaluate("aendr(P,()=>skift(P,P.afs[0].id,{ord:justerOrd(P.afs[0].ord,'MIT '+tekstAf(P.afs[0].ord),0,9)}));citatFra([[P.afs[1],0,4]])"); g.wait_for_timeout(700); gl = g.evaluate('P.id'); F0 = g.evaluate(ALT); g.click('#hfaner [data-p=om]'); g.click('#oigen'); vent(g, f"P.id!='{gl}'&&$('go')"); ok('skriv ud igen giver et nyt projekt', g.evaluate("P.navn") == 'kort (ny udskrift)' and g.evaluate("P.fil.varighed>50&&!P.afs.length")); g.click('[data-m=small]'); g.wait_for_timeout(300); g.click('#go'); vent(g, 'P.faerdig&&!koer', 200)
    g.click('[data-u=sam]'); g.select_option('#samv', 'forrige'); g.wait_for_timeout(200); ok('sammenlign de to modeller', g.locator('#tekst del').count() > 2 and 'MIT' in g.inner_text('#tekst'), g.inner_text('.boks p')); z2, _ = hent(g, lambda: g.evaluate('void gemZip(P)')); (tmp/'f.zip').write_bytes(z2); f1 = g.evaluate('JSON.stringify(P.forrige)'); x = g.evaluate('P.id'); g.set_input_files('#zipfil', str(tmp/'f.zip')); vent(g, f"P.id!='{x}'"); ok('forrige udskrift følger med i ZIP', g.evaluate('JSON.stringify(P.forrige)') == f1)
    g.evaluate("husk.gem('sam','arb')"); g.reload(); vent(g, "$('alle')"); g.evaluate(f"hentProjekt('{gl}')"); vent(g, 'P?.lyd'); ok('den gamle udskrift og citaterne er urørt', g.evaluate(ALT) == F0); g.evaluate('lukProjekt()'); g.set_input_files('#fil', str(T/'kort.wav')); vent(g, "$('go')"); ok('dansk er stadig standard bagefter', g.evaluate('P.model') == 'dansk')
    # Print og PDF
    g.evaluate(f"hentProjekt('{gl}')"); vent(g, 'P?.lyd&&P.afs.length'); g.click('#printk'); pd, pn = hent(g, lambda: g.click('.svaev .pk button:nth-child(2)')); t = re.sub(r'\s+', ' ', ' '.join(q.extract_text() for q in pypdf.PdfReader(io.BytesIO(pd)).pages)); ok('hurtig PDF har kun selve teksten', 'MIT' in t and 'kæmpeskildpadden' in t and '00:00:' in t and 'Citater' not in t, pn)
    g.evaluate("window.print=()=>window.PR=1"); g.click('#printk'); g.click('.svaev .pk button:nth-child(1)'); ok('print åbner browserens printdialog', g.evaluate('window.PR') == 1)
    g.evaluate("P.afs=Array.from({length:60},(_,i)=>({...P.afs[i%P.afs.length],id:'x'+i}));fyldPrint()"); pr = g.pdf(prefer_css_page_size=True); Path('/tmp/print.pdf').write_bytes(pr); q = pypdf.PdfReader(io.BytesIO(pr)); t = ' '.join(x.extract_text() for x in q.pages); ok('print fylder flere sider og har ingen knapper med', len(q.pages) > 2 and 'Indstillinger' not in t and 'Eksport' not in t and len(re.findall(r'00:?00:?\d\d', t)) >= 60 and 'ikke angivet' not in t, f'{len(q.pages)} sider')
    ok('ingen netkald eller fejl ved modelvalg og print', not [x for x in g.net if not x.startswith((u, 'blob:', 'data:'))] and not g.fejl, g.fejl[:3]); g.context.close(); g = hoved
    # Fortrolig tilstand og netværk
    ude = [x for x in g.net if not x.startswith((u, 'blob:', 'data:'))]; ok('ingen netkald ud af huset i hele forløbet', not ude, ude[:3])
    n = g.evaluate("lager.liste().then(l=>l.length)"); g.click('#hemmelig'); g.click('#dlg .hoved'); g.wait_for_timeout(500); ok('fortrolig tilstand vises', g.is_visible('#hemmeligbar')); g.net.clear(); g.set_input_files('#fil', str(T/'kort.wav')); vent(g, "$('go')"); g.click('#go'); vent(g, 'P.faerdig&&!koer', 60); g.evaluate("aendr(P,()=>{});P.noter='hemmeligt'"); g.wait_for_timeout(900)
    ok('fortrolig: intet gemmes', g.evaluate("lager.liste().then(l=>l.length)") == n and 'hemmeligt' not in g.evaluate('JSON.stringify(localStorage)')); ok('fortrolig: ingen netkald ud', not [x for x in g.net if not x.startswith((u, 'blob:', 'data:'))])
    ok('ingen fejl i konsollen', not [x for x in g.fejl if 'ERR_FAILED' not in x], g.fejl[:4])
    sp = g.evaluate("""async()=>{let a=await fetch('https://huggingface.co/x',{mode:'cors'}).then(()=>'ud',()=>'spærret'),w=arbejder('tale');w.luk();return a}"""); ok('fortrolig: nettet er spærret', sp == 'spærret')
    g.click('#ordbogknap'); ok('fortrolig: ordbogen kan ikke ændres', g.evaluate("$('ob').readOnly")); luk(g); g.click('#rydnu'); g.wait_for_timeout(300); ok('ryd nu', g.evaluate('P===null&&koe.length===0')); g.click('#hemmeligslut'); g.wait_for_timeout(500)
    ok('andre adresser er spærret', g.evaluate("fetch('https://example.com/').then(()=>'ud',()=>'nej')") == 'nej')
    # Offline
    g.context.set_offline(True); g.reload(); g.wait_for_timeout(1500); ok('åbner uden internet', g.is_visible('.slip')); skriv(g, 'kort.wav'); ok('skriver ud uden internet', wer(FACIT, g.evaluate(TXT)) < .2); b2, _ = hent(g, lambda: g.evaluate("tilPdf(blokke(P,{arb:1}),'x').then(b=>gemFil(b,'x.pdf'))")); ok('PDF uden internet', b2[:4] == b'%PDF'); g.click('#indst'); g.wait_for_timeout(500); ok('viser, at den er klar uden internet', 'Klar' in g.inner_text('#dlg')); luk(g); g.context.set_offline(False)
    # Slet alt
    g.click('#indst'); g.wait_for_timeout(500); g.evaluate("$('sletalt').closest('details').open=true"); g.click('#sletalt'); g.wait_for_timeout(400); g.click('#dlg .fare'); g.wait_for_timeout(600); ok('slet alle interviewdata', g.evaluate("lager.liste().then(l=>l.length)") == 0 and g.evaluate("idb('lyd',0,s=>s.count())") == 0 and g.evaluate("localStorage.getItem('ordret-ordbog')") is None and g.evaluate("modelKlar('dansk')"))
    g.evaluate("sletModel('talere')"); ok('slet model', not g.evaluate("modelKlar('talere')"))
    # Ombyttet model
    g2 = ny(b, u); g2.evaluate("MODELLER.dansk.filer.decoder[0]=location.origin+'/README.md'"); ok('en ombyttet modelfil bliver afvist', g2.evaluate("hentFil(MODELLER.dansk.filer.decoder).then(()=>'ja',e=>e.message)") == 'sum')
    b.close()
daarlige = [n for n, v in res if not v]; print(f'\n{len(res)-len(daarlige)} af {len(res)} bestået', daarlige)
