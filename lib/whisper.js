/* ORDRET: Whisper til dansk, engelsk, norsk, svensk og tysk. Kører i en worker med Transformers.js.
   Ind:  {id,type:'start',model,sprog,gpu} · {id,type:'bid',lyd,lydFra,fra,til}   Ud: {id,ok}|{id,fejl} */
'use strict';
importScripts('modeller.js');
const her=new URL('./',self.location.href).href;let T=null,P=null,sprog='da',navn='';
const KODE={da:'danish',en:'english',no:'norwegian',sv:'swedish',de:'german'};
async function start(d){
  let m=MODELLER[d.model];sprog=d.sprog;
  if(!T){T=await import('./transformers.min.js');let e=T.env;e.allowLocalModels=false;e.useBrowserCache=false;e.useWasmCache=false;e.useCustomCache=true;
    /* Transformers.js får kun de filer, vi selv har hentet og kontrolleret. Alt andet afvises */
    e.customCache={async match(k){k=String(k);let x=Object.entries(MODELLER).flatMap(([,q])=>q.repo?Object.entries(q.filer).map(([n,f])=>[q.repo,n,f]):[]).find(([r,n])=>k.includes(r+'/')&&k.endsWith('/'+n));if(!x)return;return new Response(await hentFil(x[2],null,true),{headers:{'content-length':String(x[2][1])}})},async put(){}};
    e.fetch=(u,o)=>String(u).startsWith(her)?fetch(u,o):Promise.resolve(new Response('',{status:404}));
    e.backends.onnx.wasm.wasmPaths=her;e.backends.onnx.wasm.numThreads=self.crossOriginIsolated?Math.min(4,Math.max(2,(navigator.hardwareConcurrency||2)-1)):1}
  if(P&&navn==d.model)return{enhed:P.enhed};
  let gpu=d.gpu&&m.gpu;P=await T.pipeline('automatic-speech-recognition',m.repo,{device:gpu?'webgpu':'wasm',dtype:m.dtype});P.enhed=gpu?'grafikkort':'processor';navn=d.model;return{enhed:P.enhed}}
/* Sproget aflæses af modellens eget første svar på den første bid med tale */
async function findSprog(lyd){
  let g=P.model.generation_config,{input_features}=await P.processor(lyd),r=await P.model({input_features,decoder_input_ids:new T.Tensor('int64',BigInt64Array.from([BigInt(g.decoder_start_token_id)]),[1,1])}),l=r.logits.data,b=null;
  for(let[k,v]of Object.entries(g.lang_to_id)){let s=k.slice(2,-2);if(s in KODE&&(b==null||l[v]>l[b[1]]))b=[s,v]}return b[0]}
async function bid(d){
  if(d.lyd.length<3200||d.top<.0022)return{ord:[],til:d.til};if(sprog=='auto')sprog=await findSprog(d.lyd);
  let sek=d.lyd.length/16000,r=await P(d.lyd,{language:KODE[sprog],task:'transcribe',return_timestamps:'word',max_new_tokens:Math.min(440,Math.ceil(40+sek*14))}),ud=[];
  for(let c of r.chunks||[]){let w=c.text.trim();if(!w)continue;let[a,b]=c.timestamp;a=Math.min(sek,a??(ud.at(-1)?.til??0));b=Math.min(sek,Math.max(b??a+.2,a+.04));if(ud.length&&!/^\s/.test(c.text)){ud.at(-1).w+=w;ud.at(-1).til=b}else for(let q of w.split(/\s+/))ud.push({w:q,fra:a,til:b})}
  ud.forEach(o=>{o.fra+=d.lydFra;o.til+=d.lydFra});
  return{ord:ud.filter(o=>{let m=(o.fra+o.til)/2;return m>=d.fra-.01&&m<d.til+(d.haard?0:1)}),til:d.til,sprog}}
onmessage=async({data:d})=>{try{postMessage({id:d.id,ok:d.type=='start'?await start(d):await bid(d)})}catch(e){postMessage({id:d.id,fejl:e?.message||String(e)})}};
