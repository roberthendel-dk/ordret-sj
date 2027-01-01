/* ---------- Lager: IndexedDB. I Fortrolig tilstand bliver intet skrevet ---------- */
let _db;
const db=()=>_db||=new Promise((ok,nej)=>{let r=indexedDB.open('ordret',1);r.onupgradeneeded=()=>{let d=r.result;d.createObjectStore('meta',{keyPath:'id'});d.createObjectStore('indhold');d.createObjectStore('lyd');d.createObjectStore('optag')};r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();ok(r.result)};r.onerror=()=>nej(r.error)});
async function idb(navne,skriv,f){let d=await db();return new Promise((ok,nej)=>{let t=d.transaction(navne,skriv?'readwrite':'readonly'),u;t.oncomplete=()=>ok(u?.result);t.onerror=t.onabort=()=>nej(t.error?.name=='QuotaExceededError'?Error('plads'):t.error||Error('lager'));u=f(...[navne].flat().map(n=>t.objectStore(n)))})}
const METAFELTER=['id','navn','dato','oprettet','aendret','kilde','journalist','emne','noter','status','fil','sprog','model','naaet','faerdig','sletLyd','harLyd','optaget'];
const lager={
  liste:()=>idb('meta',0,m=>m.getAll()).then(l=>l.sort((a,b)=>b.aendret-a.aendret)),
  async gem(p){if(p.hemmelig)return;let m={};for(let k of METAFELTER)m[k]=p[k];let{lyd,arb,url,toppe,fortryd,gentag,nye,afventer,flere,...alt}=p;await idb(['meta','indhold'],1,(a,b)=>{a.put(m);return b.put(alt,p.id)})},
  async gemLyd(p){if(p.hemmelig||!p.lyd)return;await idb('lyd',1,l=>l.put({lyd:p.lyd,arb:p.arb||null,toppe:p.toppe||null},p.id))},
  async aabn(id){let p=await idb('indhold',0,s=>s.get(id));if(!p)return null;let l=await idb('lyd',0,s=>s.get(id));if(l){p.lyd=l.lyd;p.arb=l.arb;p.toppe=l.toppe}p.harLyd=!!l;return p},
  sletLyd:id=>idb('lyd',1,l=>l.delete(id)),
  slet:id=>idb(['meta','indhold','lyd'],1,(a,b,c)=>{a.delete(id);b.delete(id);c.delete(id)}),
  bid:(oid,n,b)=>idb('optag',1,s=>s.put(b,oid+'/'+String(n).padStart(6,'0'))),
  optagelser:()=>idb('optag',0,s=>s.getAllKeys()).then(k=>{let u={};for(let x of k)(u[x.split('/')[0]]||=[]).push(x);return u}),
  async hentOptag(nogler){let d=[];for(let k of nogler)d.push(await idb('optag',0,s=>s.get(k)));return new Blob(d,{type:d[0]?.type||'audio/webm'})},
  sletOptag:nogler=>idb('optag',1,s=>{for(let k of nogler)s.delete(k)}),
  sletAlt:()=>idb(['meta','indhold','lyd','optag'],1,(...s)=>s.forEach(x=>x.clear()))
};

/* ---------- ZIP. Filerne lægges i uden komprimering, så selv lange optagelser kan skrives uden at fylde hukommelsen ---------- */
const CRC=(()=>{let t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^c>>>1:c>>>1;t[i]=c>>>0}return t})();
async function crc(b){let c=~0,q=b.stream().getReader();for(;;){let{done,value:v}=await q.read();if(done)break;for(let i=0;i<v.length;i++)c=CRC[(c^v[i])&255]^c>>>8}return~c>>>0}
async function lavZip(filer,type='application/zip'){let ud=[],mid=[],pos=0,D=new Date(),dt=(D.getFullYear()-1980<<9|D.getMonth()+1<<5|D.getDate())<<16|D.getHours()<<11|D.getMinutes()<<5,n=0;
  for(let[navn,b]of filer){b=b instanceof Blob?b:new Blob([b]);if(pos+b.size>0xFFFFFF00)throw Error('zipstor');let c=await crc(b),nv=new TextEncoder().encode(navn),h=(sig,L)=>{let v=new DataView(new ArrayBuffer(L));v.setUint32(0,sig,true);return v},l=h(0x04034b50,30),m=h(0x02014b50,46);
    for(let[v,o]of[[l,4],[m,6]]){v.setUint16(o,20,true);v.setUint16(o+2,0x800,true);v.setUint32(o+6,dt,true);v.setUint32(o+10,c,true);v.setUint32(o+14,b.size,true);v.setUint32(o+18,b.size,true);v.setUint16(o+22,nv.length,true)}
    m.setUint16(4,20,true);m.setUint32(42,pos,true);ud.push(l.buffer,nv,b);mid.push(m.buffer,nv);pos+=30+nv.length+b.size;n++}
  let ml=mid.reduce((s,x)=>s+(x.byteLength??x.length),0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,n,true);e.setUint16(10,n,true);e.setUint32(12,ml,true);e.setUint32(16,pos,true);return new Blob([...ud,...mid,e.buffer],{type})}
async function laesZip(f){let h=new DataView(await f.slice(Math.max(0,f.size-66000)).arrayBuffer()),i=h.byteLength-22;while(i>=0&&h.getUint32(i,true)!=0x06054b50)i--;if(i<0)throw Error('zip');let n=h.getUint16(i+10,true),L=h.getUint32(i+12,true),o=h.getUint32(i+16,true),c=new DataView(await f.slice(o,o+L).arrayBuffer()),ud={},q=0;
  for(let k=0;k<n&&k<200;k++){if(c.getUint32(q,true)!=0x02014b50)throw Error('zip');let m=c.getUint16(q+10,true),cs=c.getUint32(q+20,true),nl=c.getUint16(q+28,true),navn=new TextDecoder().decode(new Uint8Array(c.buffer,q+46,nl)),lo=c.getUint32(q+42,true),lh=new DataView(await f.slice(lo,lo+30).arrayBuffer()),s=lo+30+lh.getUint16(26,true)+lh.getUint16(28,true),b=f.slice(s,s+cs);
    ud[navn]=m?await new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob():b;q+=46+nl+c.getUint16(q+30,true)+c.getUint16(q+32,true)}return ud}
