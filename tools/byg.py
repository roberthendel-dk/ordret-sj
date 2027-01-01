#!/usr/bin/env python3
"""Samler src/ til index.html og sw.js. Brug: python3 tools/byg.py. Med --zip laves også en færdig pakke i dist/
Med --sj laves udgaven til tools.roberthendel.dk/SJ/ordret/ i dist/SJ/ordret. Den er ens, bortset fra den fælles navigation (../nav.js)"""
import base64, hashlib, json, pathlib, re, shutil, sys, zipfile
R = pathlib.Path(__file__).resolve().parent.parent
laes = lambda p: (R / p).read_text(encoding='utf-8')
skriv = lambda p, t: (R / p).write_text(t, encoding='utf-8', newline='\n')
js = '\n'.join(laes(f'src/{f}.js') for f in ['kerne', 'lager', 'tekst', 'eksport', 'motor', 'optag', 'ui'])
assert '</script' not in js.lower(), 'Koden må ikke indeholde </script'
h = base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()
csp = ("default-src 'none'; script-src 'self' 'sha256-" + h + "' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'unsafe-inline'; img-src 'self' data: blob:; media-src blob:; "
       "manifest-src 'self'; connect-src 'self' blob: https://huggingface.co https://*.huggingface.co https://*.hf.co; base-uri 'none'; form-action 'none'")
ud = laes('src/index.html')
for a, b in [('%CSP%', csp), ('/*%STYLE%*/', laes('src/style.css')), ('/*%SCRIPT%*/', js)]:
    assert a in ud, a
    ud = ud.replace(a, b, 1)
skriv('index.html', ud)
filer = ['index.html', 'manifest.webmanifest'] + sorted(str(p.relative_to(R)).replace('\\', '/') for m in ('lib', 'ikoner') for p in (R / m).iterdir() if p.is_file())
version = re.search(r"VERSION='([^']+)'", js)[1] + '-' + hashlib.sha256(b''.join((R / f).read_bytes() for f in filer)).hexdigest()[:10]
skriv('sw.js', laes('src/sw.js').replace('%VERSION%', version).replace('%FILER%', json.dumps(filer)))
print('version', version, '· index.html', round(len(ud.encode()) / 1024), 'kB ·', round(sum((R / f).stat().st_size for f in filer) / 1e6), 'MB i alt')
if '--zip' in sys.argv:
    (R / 'dist').mkdir(exist_ok=True); z = R / 'dist/ordret-sj.zip'
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as p:
        for f in filer + ['sw.js', '.nojekyll', 'README.md', 'dokumentation.md'] + [str(x.relative_to(R)) for m in ('lib/licenser', 'src', 'tools', 'tests') for x in sorted((R / m).iterdir()) if x.is_file()]: p.write(R / f, f)
    print(z, round(z.stat().st_size / 1e6), 'MB')
if '--sj' in sys.argv:
    D = R / 'dist/SJ/ordret'; shutil.rmtree(D, ignore_errors=True); D.mkdir(parents=True)
    a, b = '<body>', '<script src="lib/modeller.js"></script>'
    assert a in ud and b in ud
    sj = ud.replace(a, '<body class="sj">', 1).replace(b, '<script src="../nav.js" id="sjnav" defer></script>\n' + b, 1)
    for f in filer[1:]: (D / f).parent.mkdir(exist_ok=True); shutil.copy(R / f, D / f)
    shutil.copytree(R / 'lib/licenser', D / 'lib/licenser'); (D / 'index.html').write_text(sj, encoding='utf-8', newline='\n')
    v = version.split('-')[0] + '-sj-' + hashlib.sha256(version.encode() + sj.encode()).hexdigest()[:10]
    (D / 'sw.js').write_text(laes('src/sw.js').replace('%VERSION%', v).replace('%FILER%', json.dumps(filer)), encoding='utf-8', newline='\n')
    print('SJ-udgave', v, D)
