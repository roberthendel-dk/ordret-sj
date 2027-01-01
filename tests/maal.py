"""Måler talegenkendelsen uden om brugerfladen. Brug: python3 tests/maal.py model fil sprog [iso]"""
import sys, json, time; from faelles import *; from playwright.sync_api import sync_playwright
mod, fil, sprog = sys.argv[1:4]; iso = 'iso' in sys.argv; gpu = 'gpu' in sys.argv
JS = """async([mod,fil,sprog,gpu])=>{const kald=u=>{let w=new Worker(u),n=0,v={};w.onmessage=({data:d})=>{if('frem'in d)return;let q=v[d.id];delete v[d.id];'fejl'in d?q[1](Error(d.fejl)):q[0](d.ok)};w.onerror=e=>console.log('W',e.message);return(type,x={})=>new Promise((a,b)=>{v[++n]=[a,b];w.postMessage({id:n,type,...x})})};
 let F=await(await fetch('/__t/'+fil)).blob(),L=kald('lib/lyd.js'),i=await L('aabn',{fil:F}),m=MODELLER[mod],t0=performance.now();
 if(mod=='talere'){let T=kald('lib/talere.js');await T('start');let t1=performance.now();for(let p=0;p<i.varighed;p+=10){let lyd=await L('bid',{fra:p,laengde:10});if(lyd.length>8000)await T('bid',{lyd,fra:p})}let r=await T('slut',{antal:+sprog||0});return{i,r,start:t1-t0,tid:performance.now()-t1}}
 let T=kald('lib/'+m.motor+'.js'),s=await T('start',{model:mod,sprog,gpu}),t1=performance.now(),ord=[],p=0,foer=0,bid=[],spr;
 for(;;){let b=await L('naeste',{fra:p,min:m.motor=='tale'?10:14,max:m.motor=='tale'?22:27,foer});if(!b.lyd)break;bid.push([+b.fra.toFixed(1),+b.til.toFixed(1),b.haard,+b.top.toFixed(3)]);let r=await T('bid',b);ord.push(...r.ord);spr=r.sprog;p=b.til;foer=b.haard?.8:0;if(b.slut)break}
 return{i,s,ord,bid,spr,start:t1-t0,tid:performance.now()-t1}}"""
with sync_playwright() as p:
    u = server(iso); b = p.chromium.launch(executable_path=CHROME, args=['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan'] if gpu else []); g = b.new_page(); g.on('console', lambda m: print('>', m.text[:300]))
    (ROD/'t.html').write_text('<script src="lib/modeller.js"></script>'); g.goto(u+'/t.html'); g.evaluate(LAEG, [mod]); g.set_default_timeout(3e6)
    r = g.evaluate(JS, [mod, fil, sprog, gpu]); (ROD/'t.html').unlink(); b.close()
print({k: r[k] for k in r if k not in ('ord', 'bid', 'r')}, 'x realtid', round(r['i']['varighed']/(r['tid']/1000), 1))
if mod == 'talere':
    F = json.loads((MOD/'t'/fil.replace('.wav', '.json')).read_text()); ud = r['r']['stykker']; print('antal', r['r']['antal'], 'facit', len({s for *_, s in F}))
    n = int(r['i']['varighed']*10); A = [set() for _ in range(n)]; B = [set() for _ in range(n)]
    for a, c, s in F: [A[i].add(s) for i in range(int(a*10), min(n, int(c*10)))]
    for s in ud: [B[i].add(s['t']) for i in range(int(s['fra']*10), min(n, int(s['til']*10)))]
    import itertools, collections
    M = collections.Counter((x, y) for a, c in zip(A, B) for x in a for y in c); par = {}
    for (x, y), _ in M.most_common():
        if x not in par and y not in par.values(): par[x] = y
    tot = sum(map(len, A)); fejl = sum(max(len(a), len(c)) - len({par.get(x) for x in a} & c) for a, c in zip(A, B)); en = [(a, c) for a, c in zip(A, B) if len(a) == 1 and c]
    print('DER', round(fejl/tot, 3), 'rigtig taler, når én taler', round(sum(par.get(next(iter(a))) in c for a, c in en)/len(en), 3))
else:
    f = MOD/'t'/(fil.rsplit('.', 1)[0]+'.json'); t = ' '.join(o['w'] for o in r['ord']); print(r['bid'][:12]); print(t[:900])
    if f.exists(): print('WER', round(wer(' '.join(x['tekst'] for x in json.loads(f.read_text())), t), 4))
