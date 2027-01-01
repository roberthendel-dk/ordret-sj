/* ORDRET: gemmer appen til brug uden internet, tilføjer de headers, der giver flere tråde, og spærrer for alle andre adresser end modellernes.
   VERSION og FILER bliver sat af tools/byg.py */
const VERSION='1.1-5fa8554a18',FILER=["index.html", "manifest.webmanifest", "ikoner/ikon-180.png", "ikoner/ikon-192.png", "ikoner/ikon-512.png", "ikoner/ikon-maske-512.png", "ikoner/ikon.svg", "lib/lyd.js", "lib/mediabunny.js", "lib/modeller.js", "lib/ort-wasm-simd-threaded.asyncify.mjs", "lib/ort-wasm-simd-threaded.asyncify.wasm", "lib/ort-wasm-simd-threaded.mjs", "lib/ort-wasm-simd-threaded.wasm", "lib/ort.wasm.min.js", "lib/pdf-lib.min.js", "lib/tale.js", "lib/talere.js", "lib/transformers.min.js", "lib/whisper.js"],LAGER='ordret-app-'+VERSION;
const TILLADT=/^https:\/\/(huggingface\.co|([a-z0-9-]+\.)*hf\.co|([a-z0-9-]+\.)*huggingface\.co)\//;
const CSP="default-src 'none'; script-src 'self' blob: 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self' blob: https://huggingface.co https://*.huggingface.co https://*.hf.co";
let spaer=null;const erSpaerret=async()=>spaer??=!!await(await caches.open('ordret-tilstand')).match('spaer');
self.addEventListener('install',e=>e.waitUntil(caches.open(LAGER).then(async l=>{for(let f of FILER){let r=await fetch(f,{cache:'no-cache'});if(!r.ok)throw Error(f);await l.put(f,r)}})));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(let k of await caches.keys())if(k.startsWith('ordret-app-')&&k!=LAGER)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data?.type=='skift')self.skipWaiting();if(e.data?.type=='spaer'){spaer=e.data.til;e.waitUntil(caches.open('ordret-tilstand').then(l=>spaer?l.put('spaer',new Response('1')):l.delete('spaer')).then(()=>e.ports[0]?.postMessage(1)))}});
const pak=r=>{let h=new Headers(r.headers);h.set('Cross-Origin-Opener-Policy','same-origin');h.set('Cross-Origin-Embedder-Policy','require-corp');h.set('Cross-Origin-Resource-Policy','same-origin');if(/javascript/.test(h.get('content-type')||''))h.set('Content-Security-Policy',CSP);return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})};
self.addEventListener('fetch',e=>{let u=new URL(e.request.url);if(!/^http/.test(u.protocol))return;
  if(u.origin!=location.origin)return e.respondWith((async()=>TILLADT.test(u.href)&&e.request.method=='GET'&&!await erSpaerret()?fetch(e.request):Response.error())());
  if(e.request.method!='GET')return e.respondWith(Response.error());
  let rel=new URL('./',location.href).href,n=u.href.split(/[?#]/)[0];if(!n.startsWith(rel))return;n=n.slice(rel.length)||'index.html';
  e.respondWith((async()=>{let l=await caches.open(LAGER),r=FILER.includes(n)&&await l.match(n);if(r)return pak(r);if(await erSpaerret())return Response.error();try{r=await fetch(e.request)}catch{return e.request.mode=='navigate'?pak(await l.match('index.html')):Response.error()}return r.type=='opaqueredirect'||r.status==0?r:pak(r)})())});
