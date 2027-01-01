/* ---------- Udskrivning. Én optagelse ad gangen. Hver færdig bid gemmes, så arbejdet kan genoptages ---------- */
let koer=null,vaagen=null;
/* Til dansk er "Dansk" altid udgangspunktet. En anden model gælder kun den optagelse, den er valgt til */
const modelTil=sprog=>modelFor(sprog,sprog=='da'?null:husk.hent('model',null)),anbefalet=sprog=>sprog=='da'?'dansk':'small';
const modelFor=(sprog,valgt)=>{let m=valgt&&MODELLER[valgt];return m&&m.sprog.includes(sprog)?valgt:sprog=='da'?'dansk':'small'};
let gpuSvar;const harGpu=()=>gpuSvar??=(async()=>{try{return!!await navigator.gpu?.requestAdapter()}catch{return false}})();
async function holdVaagen(til){try{if(til&&!vaagen)vaagen=await navigator.wakeLock?.request('screen');if(!til){await vaagen?.release();vaagen=null}}catch{}}
/* Hentes et projekt ind i en anden browser, kan lyden skulle pakkes ud først */
async function aabnLyd(L,p){let i=await L('aabn',{fil:p.arb||p.lyd});if(!i.kan){p.arb=await pakUd(L,i.varighed,()=>{});await lager.gemLyd(p);i=await L('aabn',{fil:p.arb})}return i}
/* Lægger ord i både arbejdsteksten, originalen og fortryd-historikken, så man kan rette, mens der skrives ud */
function tilfoejOrd(p,ord){if(!ord.length)return;p.org=p.org.concat(ord.map(o=>({...o})));p.afs=medOrd(p.afs,ord);for(let s of[...(p.fortryd||[]),...(p.gentag||[])])s.afs=medOrd(s.afs,ord)}

async function skrivUd(p){
  if(koer)return;let K=koer={p,t0:Date.now(),pauset:0,lyd0:p.naaet||0,regnet:0,tid:0,trin:'klar',x:0,stop:false,pause:false,naa:null};
  let L,T;K.slut=()=>{K.stop=true;L?.luk();T?.luk();K.videre?.()};const vis=()=>tegnGang();let dag=p.status;
  try{
    holdVaagen(true);vis();if(!p.lyd)throw Error('format');
    let mid=modelFor(p.sprog,p.model),m=MODELLER[mid];p.model=mid;
    if(!await modelKlar(mid)){if(hemmelig)throw Error('spaer');K.trin='hent';await hentModel(mid,x=>{if(K.stop)throw Error('stoppet');K.x=x;vis()});tjekOffline()}
    if(p.foreslaa&&!await modelKlar('talere')){if(hemmelig)throw Error('spaer');K.trin='hent';K.x=0;await hentModel('talere',x=>{if(K.stop)throw Error('stoppet');K.x=x;vis()})}
    K.trin='klargoer';vis();L=arbejder('lyd');let inf=await aabnLyd(L,p);p.fil.varighed=p.fil.varighed||inf.varighed;
    T=arbejder(m.motor);let gpu=!!m.gpu&&await harGpu();if(m.gpu&&!gpu)throw Error('Modellen kræver et grafikkort, som browseren kan bruge. Vælg en anden model.');
    let s=await T('start',{model:mid,sprog:p.sprog,gpu});K.enhed=s.enhed;K.trin='skriv';p.status='Under transskription';dag=p.status;
    let pos=p.naaet||0,foer=0,sidst=pos,g=m.motor=='tale'?[10,22]:[14,27],mls=0,a0=pos;
    for(;;){
      if(K.pause){K.trin='pause';vis();holdVaagen(false);await gem(p);await new Promise(r=>K.videre=r);K.videre=null;holdVaagen(true);if(!K.stop)K.trin='skriv'}
      if(K.stop)break;let t=performance.now(),b=await L('naeste',{fra:pos,min:g[0],max:g[1],foer});
      if(b.lyd){let r=await T('bid',b);if(K.stop)break;tilfoejOrd(p,r.ord);if(r.sprog&&p.sprog=='auto')p.fundet=r.sprog;
        p.naaet=Math.max(sidst,r.til);sidst=p.naaet;mls+=performance.now()-t;K.n=(K.n||0)+1;K.x=b.til/p.fil.varighed;if(K.n>1)K.rest=(p.fil.varighed-b.til)*mls/(b.til-a0)/1000;
        if(r.ord.length)p.nye?.(p);await gem(p);vis()}
      if(!b.lyd||b.slut){p.faerdig=true;p.naaet=p.fil.varighed;break}pos=b.til;foer=b.haard?.8:0}
    T.luk();
    if(p.faerdig&&!K.stop){p.status='Skal gennemgås';await gem(p);if(p.foreslaa)await findTalere(p,K,L)}
  }catch(e){if(!K.stop){K.fejl=e;besked(fejltekst(e)+(p.naaet&&!p.faerdig?' Det, der er skrevet ud, er bevaret, og du kan fortsætte derfra.':''),{bliv:true})}}
  L?.luk();T?.luk();holdVaagen(false);koer=null;await gem(p).catch(e=>besked(fejltekst(e),{bliv:true}));
  if(!K.fejl&&!K.stop&&p.faerdig)besked('"'+p.navn+'" er skrevet ud på '+kortTid((Date.now()-K.t0)/1000)+' min. Kontrollér teksten mod lyden.');
  tegn();tegnKoe();let n=!K.fejl&&!K.stop&&koe.find(q=>q.afventer);if(n){n.afventer=false;skrivUd(n)}}

/* Forslag til talere. Bruger kun lyden fra denne optagelse */
async function findTalere(p,K,L){
  let egen=!K;if(egen){if(koer)return;K=koer={p,t0:Date.now(),stop:false};K.slut=()=>{K.stop=true;L?.luk();T?.luk()}}let T;
  try{holdVaagen(true);if(!await modelKlar('talere')){if(hemmelig)throw Error('spaer');K.trin='hent';K.x=0;await hentModel('talere',x=>{if(K.stop)throw Error('stoppet');K.x=x;tegnGang()})}
    if(!L){L=arbejder('lyd');await aabnLyd(L,p)}T=arbejder('talere');let gl=K.slut;K.slut=()=>{gl();T.luk()};K.trin='talere';K.rest=null;K.x=0;tegnGang();await T('start');let v=p.fil.varighed,t=performance.now();
    for(let x=0;x<v&&!K.stop;x+=10){let lyd=await L('bid',{fra:x,laengde:10});if(lyd.length>8000)await T('bid',{lyd,fra:x});K.x=Math.min(1,(x+10)/v);if(x>20)K.rest=(v-x-10)*(performance.now()-t)/1000/(x+10);tegnGang()}
    if(!K.stop){let r=await T('slut',{antal:+p.antalTalere||0});if(!r.antal)besked('Appen fandt ingen stemmer, den kunne skelne. Vælg selv talere.');else brugTalere(p,r)}
  }catch(e){if(!K.stop)besked(fejltekst(e),{bliv:true})}
  T?.luk();if(egen){L?.luk();holdVaagen(false);koer=null;await gem(p).catch(()=>{});tegn()}}
function brugTalere(p,r){
  aendr(p,()=>{let brugt=new Set(p.afs.filter(a=>a.fast).map(a=>a.taler)),nye=[];p.talere=p.talere.filter(t=>brugt.has(t.id)||!/^Taler \d+$/.test(t.navn));let tom=p.talere.filter(t=>!brugt.has(t.id));
    for(let i=0;i<r.antal;i++)nye.push(tom[i]?.id||nyTaler(p).id);p.afs=fordelTalere(p.afs,r.stykker,i=>nye[i]);p.talerforslag=true;
    let o=[];for(let i=0;i<r.stykker.length;i++)for(let j=i+1;j<r.stykker.length&&r.stykker[j].fra<r.stykker[i].til-.5;j++)if(r.stykker[i].t!=r.stykker[j].t)o.push([r.stykker[j].fra,Math.min(r.stykker[i].til,r.stykker[j].til)]);p.overlap=o});
  besked('Forslag til '+ental(r.antal,'taler','talere')+'. Kontrollér det, og giv dem navne under Talere.')}

/* ---------- Kø ---------- */
let koe=[];
async function importer(filer,o={}){
  let nye=[];for(let f of filer){
    if(/\.zip$/i.test(f.name)){await hentZip(f);continue}
    let p=nytProjekt(f,o);try{let L=arbejder('lyd'),i;try{i=await L('aabn',{fil:f});p.fil.varighed=i.varighed;p.fil.codec=i.codec;p.fil.format=i.format;p.fil.video=i.video;if(!i.kan)p.arb=await pakUd(L,i.varighed,x=>besked('Pakker lyden ud, '+Math.floor(x*100)+' procent …',{bliv:true}));
        /* Rå AAC og mikrofonoptagelser mangler en indholdsfortegnelse. De pakkes om uden tab, så man kan spole præcist */
        if(i.format=='ADTS'||o.pak){let b=await L('pak',{fil:f});p.lyd=b;p.fil.pakket=true}}finally{L.luk()}
      koe.push(p);nye.push(p);await gem(p);await lager.gemLyd(p);lavToppe(p)}catch(e){besked('"'+f.name+'": '+fejltekst(e),{bliv:true})}}
  if(nye.length){await aabnProjekt(nye[0]);if(nye.length>1)besked(nye.length+' filer ligger i køen.')}tegnKoe();return nye}
/* Reserve, når browseren ikke kan læse lyden i bidder: fem minutter ad gangen bliver pakket ud og gemt som 16 kHz WAV */
async function pakUd(L,v,frem){const HZ=16000,KL=300;let dele=[],x=new OfflineAudioContext(1,1,HZ),n=0;
  for(let a=0;a<v;a+=KL){let til=Math.min(v,a+KL),k=await L('klump',{fra:a,til}),ud=new Int16Array(Math.round(til*HZ)-Math.round(a*HZ));if(k){let b;try{b=await Promise.race([x.decodeAudioData(k.data),new Promise((_,f)=>setTimeout(f,9e4))])}catch{throw Error('codec')}let c=Array.from({length:b.numberOfChannels},(_,i)=>b.getChannelData(i)),f=Math.round((a-k.fra)*HZ);for(let i=0;i<ud.length;i++){let s=0;for(let q of c)s+=q[i+f]||0;ud[i]=klem(s/c.length,-1,1)*32767}}dele.push(ud);n+=ud.length;frem(til/v)}
  let h=new DataView(new ArrayBuffer(44)),t=(o,s)=>[...s].forEach((q,i)=>h.setUint8(o+i,q.charCodeAt(0)));t(0,'RIFF');h.setUint32(4,36+n*2,true);t(8,'WAVEfmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);h.setUint32(24,HZ,true);h.setUint32(28,HZ*2,true);h.setUint16(32,2,true);h.setUint16(34,16,true);t(36,'data');h.setUint32(40,n*2,true);$('msg').hidden=true;return new Blob([h.buffer,...dele],{type:'audio/wav'})}
async function lavToppe(p){let L=arbejder('lyd');try{await aabnLyd(L,p);let r=await L('toppe',{},()=>{});p.toppe=r.toppe;if(Math.abs(r.varighed-p.fil.varighed)>1&&r.varighed>1)p.fil.varighed=r.varighed;await lager.gemLyd(p);if(P==p){tegnBoelge();if(p.afs.length)lytSnart()}}catch{}L.luk()}
