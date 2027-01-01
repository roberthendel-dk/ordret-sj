/* ORDRET: forslag til, hvem der taler hvornår. Kører i en worker.
   1. pyannote segmentation 3.0 finder, hvor der tales, og hvor talere skifter, i vinduer på 10 sekunder.
   2. WeSpeaker ResNet34-LM beskriver stemmen i hvert stykke med 256 tal.
   3. Stykker med stemmer, der ligner hinanden, samles til én taler.
   Stemmetallene bliver kun i hukommelsen, mens der regnes. De bliver aldrig gemt, sendt eller sammenlignet med andre optagelser.
   Ind: {id,type:'start'} · {id,type:'bid',lyd,fra} · {id,type:'slut',antal}   Ud: {id,ok}|{id,fejl} */
'use strict';
importScripts('modeller.js','ort.wasm.min.js');
ort.env.wasm.wasmPaths=new URL('./',self.location.href).href;ort.env.wasm.numThreads=self.crossOriginIsolated?Math.min(4,Math.max(2,(navigator.hardwareConcurrency||2)-1)):1;
const HZ=16000,KOMBI=[[],[0],[1],[2],[0,1],[0,2],[1,2]];
let D=null,S=null,stk=[],emb=[];
/* 80 mel-bånd som i Kaldi */
const N=512,VIN=400,HOP=160,HAM=Float64Array.from({length:VIN},(_,i)=>.54-.46*Math.cos(2*Math.PI*i/(VIN-1))),COS=Float64Array.from({length:N/2},(_,i)=>Math.cos(2*Math.PI*i/N)),SIN=Float64Array.from({length:N/2},(_,i)=>-Math.sin(2*Math.PI*i/N)),VEND=Uint16Array.from({length:N},(_,i)=>{let r=0;for(let b=0;b<9;b++)r|=(i>>b&1)<<(8-b);return r});
const MEL=(()=>{let m=f=>1127*Math.log(1+f/700),a=m(20),d=(m(8000)-a)/81,ud=[];for(let b=0;b<80;b++){let v=[],l=a+b*d,c=l+d,r=c+d;for(let k=0;k<N/2;k++){let x=m(k*HZ/N);if(x>l&&x<r)v.push([k,x<=c?(x-l)/d:(r-x)/d])}ud.push(v)}return ud})();
function fft(re,im){for(let l=2;l<=N;l*=2){let h=l/2,s=N/l;for(let i=0;i<N;i+=l)for(let k=0;k<h;k++){let c=COS[k*s],d=SIN[k*s],a=i+k,b=a+h,x=re[b]*c-im[b]*d,y=re[b]*d+im[b]*c;re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y}}}
function fbank(a){let T=Math.floor((a.length-VIN)/HOP)+1,ud=new Float32Array(T*80),re=new Float64Array(N),im=new Float64Array(N),f=new Float64Array(VIN);
  for(let t=0;t<T;t++){let m=0;for(let i=0;i<VIN;i++)m+=f[i]=a[t*HOP+i]*32768;m/=VIN;re.fill(0);im.fill(0);for(let i=0;i<VIN;i++)re[VEND[i]]=((f[i]-m)-.97*((i?f[i-1]:f[0])-m))*HAM[i];fft(re,im);for(let b=0;b<80;b++){let e=0;for(let[k,w]of MEL[b])e+=(re[k]*re[k]+im[k]*im[k])*w;ud[t*80+b]=Math.log(Math.max(e,1.1920929e-7))}}
  for(let b=0;b<80;b++){let m=0;for(let t=0;t<T;t++)m+=ud[t*80+b];m/=T;for(let t=0;t<T;t++)ud[t*80+b]-=m}return{d:ud,T}}
async function start(){if(!D){let F=MODELLER.talere.filer;D=await ort.InferenceSession.create(await hentFil(F.del,null,true),{executionProviders:['wasm']});S=await ort.InferenceSession.create(await hentFil(F.stemme,null,true),{executionProviders:['wasm']})}stk=[];emb=[]}
async function bid(lyd,fra){
  let a=lyd;if(a.length<HZ*10){a=new Float32Array(HZ*10);a.set(lyd)}
  let l=(await D.run({input_values:new ort.Tensor('float32',a,[1,1,a.length])})).logits,T=l.dims[1],trin=a.length/HZ/T,slutT=Math.min(T,Math.ceil(lyd.length/HZ/trin)),k=new Uint8Array(slutT);
  for(let t=0;t<slutT;t++){let b=0;for(let i=1;i<7;i++)if(l.data[t*7+i]>l.data[t*7+b])b=i;k[t]=b}
  for(let q=0;q<3;q++){let er=t=>KOMBI[k[t]].includes(q),ren=t=>k[t]==q+1,bl=[],o=null;
    for(let t=0;t<slutT;t++)if(er(t)){if(o&&t-o[1]<=Math.round(.25/trin))o[1]=t;else bl.push(o=[t,t])}bl=bl.filter(([x,y])=>(y-x+1)*trin>=.2);if(!bl.length)continue;
    let dele=[],n=0;for(let t=0;t<slutT;t++)if(ren(t)){let x=a.subarray(Math.round(t*trin*HZ),Math.round((t+1)*trin*HZ));dele.push(x);n+=x.length}
    let e=-1;if(n>=HZ*.6){let x=new Float32Array(n),i=0;for(let d of dele){x.set(d,i);i+=d.length}let f=fbank(x),v=Float32Array.from((await S.run({input_features:new ort.Tensor('float32',f.d,[1,f.T,80])})).last_hidden_state.data),s=Math.hypot(...v);for(let i=0;i<v.length;i++)v[i]/=s;e=emb.length;emb.push({v,n:n/HZ})}
    for(let[x,y]of bl)stk.push({fra:fra+x*trin,til:fra+(y+1)*trin,e})}}
/* Samler stemmer nedefra efter gennemsnitlig lighed. De korte stykker får til sidst den nærmeste stemme */
function grupper(antal,graense=.42){
  let st=emb.map((_,i)=>i).filter(i=>emb[i].n>=1.5);if(st.length<2)st=emb.map((_,i)=>i);if(st.length>1500){st.sort((a,b)=>emb[b].n-emb[a].n);st.length=1500}
  let n=st.length;if(!n)return[];let d=emb[0].v.length,sum=st.map(i=>Float64Array.from(emb[i].v)),vg=st.map(()=>1),liv=st.map((_,i)=>i),med=st.map(i=>[i]),prik=(a,b)=>{let s=0;for(let i=0;i<d;i++)s+=a[i]*b[i];return s};
  let L=Array.from({length:n},()=>new Float32Array(n)),bd=new Int32Array(n).fill(-1);for(let i=0;i<n;i++)for(let j=0;j<i;j++)L[i][j]=L[j][i]=prik(sum[i],sum[j]);
  let bedst=i=>{let b=-1;for(let j of liv)if(j!=i&&(b<0||L[i][j]>L[i][b]))b=j;bd[i]=b};for(let i of liv)bedst(i);
  while(liv.length>1){let i=-1;for(let q of liv)if(i<0||L[q][bd[q]]>L[i][bd[i]])i=q;let j=bd[i],s=L[i][j];if(antal?liv.length<=antal:s<graense)break;
    for(let q of liv)if(q!=i&&q!=j)L[i][q]=L[q][i]=(L[i][q]*vg[i]+L[j][q]*vg[j])/(vg[i]+vg[j]);vg[i]+=vg[j];for(let k=0;k<d;k++)sum[i][k]+=sum[j][k];med[i].push(...med[j]);liv=liv.filter(q=>q!=j);if(liv.length<2)break;for(let q of liv)if(q==i||bd[q]==i||bd[q]==j)bedst(q)}
  let tid=i=>med[i].reduce((s,e)=>s+emb[e].n,0),ialt=emb.reduce((s,e)=>s+e.n,0),hoved=liv.filter(i=>antal||tid(i)>=Math.max(3,ialt*.01));if(!hoved.length)hoved=liv;
  let c=hoved.map(i=>{let s=Math.sqrt(prik(sum[i],sum[i]));return sum[i].map(x=>x/s)});return emb.map(e=>{let b=0;for(let i=1;i<c.length;i++)if(prik(e.v,c[i])>prik(e.v,c[b]))b=i;return b})}
function slut(antal){let g=grupper(antal),nr=new Map(),ud=[];stk.sort((a,b)=>a.fra-b.fra);for(let s of stk){if(s.e<0)continue;let q=g[s.e];if(!nr.has(q))nr.set(q,nr.size);ud.push({fra:s.fra,til:s.til,t:nr.get(q)})}stk=[];emb=[];return{stykker:ud,antal:nr.size}}
onmessage=async({data:d})=>{try{let r;if(d.type=='start')await start();else if(d.type=='bid')await bid(d.lyd,d.fra);else r=slut(d.antal);postMessage({id:d.id,ok:r})}catch(e){postMessage({id:d.id,fejl:e?.message||String(e)})}};
