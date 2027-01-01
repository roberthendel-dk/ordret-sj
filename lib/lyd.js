/* ORDRET: læser lyd fra lyd- og videofiler i bidder. Kører i en worker. Hele optagelsen ligger aldrig udpakket i hukommelsen.
   Ind:  {id,type:'aabn',fil} · {id,type:'naeste',fra,min,max} · {id,type:'bid',fra,laengde} · {id,type:'toppe'} · {id,type:'pak',fil}
   Ud:   {id,ok} · {id,fejl} · {id,frem} */
'use strict';
importScripts('mediabunny.js');
const M=Mediabunny,HZ=16000,UDEN=self.location.search.includes('uden');
let ind=null,spor=null,start=0,varighed=0,str=null;

/* Omregner til 16 kHz med et lavpasfilter, så høje toner ikke folder ned i talen */
class Omregner{
  constructor(rate){this.r=rate/HZ;this.halv=Math.ceil(16*Math.max(1,this.r));this.h=new Float32Array(0);this.p=0;this.fra=0;
    this.F=320;let fc=Math.min(1,1/this.r)*.94,N=2*this.halv;this.tab=new Float32Array((this.F+1)*N);
    for(let f=0;f<=this.F;f++){let s=0;for(let i=0;i<N;i++){let x=i-this.halv+1-f/this.F,y=x*fc,w=.5+.5*Math.cos(Math.PI*Math.max(-1,Math.min(1,x/this.halv))),v=(Math.abs(y)<1e-9?1:Math.sin(Math.PI*y)/(Math.PI*y))*w;this.tab[f*N+i]=v;s+=v}for(let i=0;i<N;i++)this.tab[f*N+i]/=s}}
  push(a,slut){if(this.r==1)return a;let g=this.h,h=new Float32Array(g.length+a.length+(slut?this.halv:0));h.set(g);h.set(a,g.length);let N=2*this.halv,ud=[],L=h.length-this.halv,t=this.tab;
    for(;;){let x=this.p*this.r-this.fra,i=Math.floor(x);if(i>=L)break;let f=Math.round((x-i)*this.F)*N,s=0,a0=i-this.halv+1;for(let k=Math.max(0,-a0);k<N;k++)s+=h[a0+k]*t[f+k];ud.push(s);this.p++}
    let bort=Math.max(0,Math.floor(this.p*this.r-this.fra)-this.halv);this.h=h.slice(bort);this.fra+=bort;return Float32Array.from(ud)}}

const mono=s=>{let n=s.numberOfFrames,c=s.numberOfChannels,ud=new Float32Array(n),b=new Float32Array(n);for(let k=0;k<c;k++){s.copyTo(b,{planeIndex:k,format:'f32-planar'});for(let i=0;i<n;i++)ud[i]+=b[i]/c}return ud};
/* En strøm af 16 kHz-lyd fra et bestemt sted */
async function*lydFra(fra){
  let rate=0,o=null,t=null;
  for await(let s of new M.AudioSampleSink(spor).samples(start+fra)){
    let a=mono(s),r=s.sampleRate,ts=s.timestamp-start;s.close();
    if(!o||r!=rate){rate=r;o=new Omregner(r);if(t==null)t=fra}
    let mgl=Math.round((ts-t)*r);
    if(mgl<0){a=a.subarray(Math.min(a.length,-mgl));}
    else if(mgl>r*.05){let hul=new Float32Array(Math.min(mgl,r*60));for(let n=mgl;n>0;n-=hul.length)yield o.push(hul.subarray(0,Math.min(n,hul.length)));t+=mgl/r}
    if(!a.length)continue;t+=a.length/r;yield o.push(a)}
  if(o)yield o.push(new Float32Array(0),true)}

/* Holder en åben strøm, så fortløbende bidder ikke kræver ny søgning i filen */
async function saml(fra,laengde){
  let a=Math.round(fra*HZ),n=Math.round(laengde*HZ);
  if(!str||a<str.a||a>str.a+str.b.length+HZ*5){try{await str?.g.return()}catch{}str={g:lydFra(fra),a,b:new Float32Array(0),slut:false}}
  let dele=[str.b],l=str.b.length;while(!str.slut&&str.a+l<a+n){let{done,value}=await str.g.next();if(done){str.slut=true;break}dele.push(value);l+=value.length}
  let b=new Float32Array(l),i=0;for(let d of dele){b.set(d,i);i+=d.length}
  let bort=Math.max(0,a-str.a);str.b=b.slice(bort);str.a+=bort;return{lyd:str.b.slice(0,n),slut:str.slut&&str.b.length<=n}}

const styrke=(a,w=HZ/20)=>{let n=Math.ceil(a.length/w),r=new Float32Array(n);for(let i=0;i<n;i++){let s=0,e=Math.min(a.length,(i+1)*w);for(let j=i*w;j<e;j++)s+=a[j]*a[j];r[i]=Math.sqrt(s/(e-i*w))}return r};
/* Finder næste bid. Der klippes, hvor der er mest stille. Er der ingen rigtig pause, får biden lidt ekstra lyd i enden, og næste bid begynder lidt før */
async function naeste(fra,min,max,foer){
  const E=.8,f=Math.min(foer||0,fra);let{lyd,slut}=await saml(fra-f,max+f+E);if(!lyd.length)return{slut:true,til:fra};
  let n0=Math.round(f*HZ),L=(lyd.length-n0)/HZ,til,haard=false,ud;
  if(slut&&L<=max){til=fra+L;ud=lyd}
  else{let r=styrke(lyd.subarray(n0)),g=i=>{let s=0;for(let k=-2;k<=2;k++)s+=r[Math.max(0,Math.min(r.length-1,i+k))];return s/5},b=min*20;for(let i=b;i<=max*20&&i<r.length;i++)if(g(i)<g(b)*.98)b=i;
    let sort=[...r].sort((x,y)=>x-y),tale=sort[Math.floor(sort.length*.7)];haard=g(b)>Math.max(.003,tale*.22);til=fra+(b+.5)/20;ud=lyd.slice(0,n0+Math.round((til-fra+(haard?E:0))*HZ));slut=false}
  let top=0;for(let v of styrke(ud))top=Math.max(top,v);return{lyd:ud,lydFra:fra-f,fra,til,haard,top,slut}}

/* Lydbølge: kraftigste udslag og styrke for hvert 50. millisekund, to bytes pr. punkt */
async function toppe(frem){
  let N=Math.ceil(varighed*20)+2,t=new Uint8Array(N*2),i=0,k=0,mx=0,s=0,w=HZ/20,sidst=0;const q=v=>Math.min(255,Math.round(Math.sqrt(v)*255));
  for await(let a of lydFra(0)){for(let v of a){let x=v<0?-v:v;if(x>mx)mx=x;s+=v*v;if(++k==w){if(i<N){t[i*2]=q(mx);t[i*2+1]=q(Math.sqrt(s/w))}i++;k=mx=s=0}}if(i-sidst>600){sidst=i;frem(Math.min(1,i/N))}}
  return{toppe:t.slice(0,Math.min(i,N)*2),varighed:(i*w+k)/HZ}}

async function aabn(fil){
  ind=new M.Input({source:new M.BlobSource(fil),formats:M.ALL_FORMATS});let f;try{f=await ind.getFormat()}catch{throw Error('format')}
  spor=await ind.getPrimaryAudioTrack();if(!spor)throw Error('ingenlyd');let codec=spor.codec;if(!codec)throw Error('codec');let kan=!UDEN&&await spor.canDecode();
  start=Math.max(0,await spor.getFirstTimestamp());varighed=Math.max(0,await spor.computeDuration()-start);str=null;
  return{format:f.name,codec,rate:spor.sampleRate,kanaler:spor.numberOfChannels,varighed,start,kan,video:!!await ind.getPrimaryVideoTrack()}}
/* Pakker lyden om uden at ændre den, så man kan spole præcist i optagelser og i rå AAC */
async function pak(fil){
  let i=new M.Input({source:new M.BlobSource(fil),formats:M.ALL_FORMATS}),sp=await i.getPrimaryAudioTrack(),web=['opus','vorbis'].includes(sp.codec),o=new M.Output({format:web?new M.WebMOutputFormat():new M.Mp4OutputFormat({fastStart:'in-memory'}),target:new M.BufferTarget()});
  let c=await M.Conversion.init({input:i,output:o,video:{discard:true}});if(!c.isValid)throw Error('pak');await c.execute();return new Blob([o.target.buffer],{type:web?'audio/webm':'audio/mp4'})}

/* Til browsere uden AudioDecoder, fx Safari før version 26: klipper et stykke ud uden at ændre det, så siden selv kan pakke det ud */
async function klump(fra,til){
  let c=spor.codec,f=c=='mp3'?new M.Mp3OutputFormat({xingHeader:false}):c=='vorbis'?new M.WebMOutputFormat():new M.Mp4OutputFormat({fastStart:'in-memory'}),o=new M.Output({format:f,target:new M.BufferTarget()}),k=new M.EncodedAudioPacketSource(c),s=new M.EncodedPacketSink(spor),d=await spor.getDecoderConfig();o.addAudioTrack(k);await o.start();
  let a=null,sek=0,p=await s.getPacket(start+Math.max(0,fra-.3))||await s.getFirstPacket();for(;p&&p.timestamp<start+til;p=await s.getNextPacket(p)){if(a==null)a=p.timestamp;sek=p.timestamp+p.duration-a;await k.add(p.clone({timestamp:p.timestamp-a}),{decoderConfig:d})}
  if(a==null)return null;await o.finalize();return{data:o.target.buffer,fra:a-start,sek}}

let koe=Promise.resolve();
onmessage=({data:d})=>{koe=koe.then(async()=>{try{let r,tr=[];
    if(d.type=='aabn')r=await aabn(d.fil);
    else if(d.type=='naeste'){r=await naeste(d.fra,d.min,d.max,d.foer);if(r.lyd)tr=[r.lyd.buffer]}
    else if(d.type=='bid'){r=(await saml(d.fra,d.laengde)).lyd;tr=[r.buffer]}
    else if(d.type=='toppe')r=await toppe(x=>postMessage({id:d.id,frem:x}));
    else if(d.type=='klump'){r=await klump(d.fra,d.til);if(r)tr=[r.data]}
    else if(d.type=='pak')r=await pak(d.fil);
    postMessage({id:d.id,ok:r},tr)}catch(e){postMessage({id:d.id,fejl:e?.message||String(e)})}})};
