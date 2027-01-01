/* ORDRET: de modeller, appen kan hente. Hver fil har fast version, størrelse og kontrolsum (SHA-256), så indholdet ikke kan skifte uden at blive opdaget.
   Bruges både af siden og af arbejderne (workers). */
'use strict';
const MODELLER={
 "dansk": {
  "navn": "Dansk",
  "rigtig": "ekko-v1-tiny og ekko-pnc (RyeAI)",
  "motor": "tale",
  "sprog": [
   "da"
  ],
  "tekst": "Den bedste af appens modeller til dansk. Viser også steder, hvor maskinen selv er i tvivl.",
  "filer": {
   "encoder": [
    "https://huggingface.co/RyeAI/ekko-v1-tiny/resolve/3658535e7b2fa98d5d9aad8114573c0fab1e6203/onnx-sherpa/encoder.int8.onnx",
    131201109,
    "e7ee366cb92cbf5b14beee01f04245293185ec3b271bb12acd7715e94d1f4cf2"
   ],
   "decoder": [
    "https://huggingface.co/RyeAI/ekko-v1-tiny/resolve/3658535e7b2fa98d5d9aad8114573c0fab1e6203/onnx-sherpa/decoder.int8.onnx",
    3328663,
    "09beaa741719190c0052566a0785de0de212f1b89b0e8e8293fe08e1d0ebb352"
   ],
   "joiner": [
    "https://huggingface.co/RyeAI/ekko-v1-tiny/resolve/3658535e7b2fa98d5d9aad8114573c0fab1e6203/onnx-sherpa/joiner.onnx",
    3071309,
    "7b51320e78eb4bc57f4fdc32783be4deeba1a6ecdbaf006681fc0a30e732c0c2"
   ],
   "tegn": [
    "https://huggingface.co/RyeAI/ekko-pnc/resolve/db9277e4fad23054585999053b38338353d26fc5/pnc.int8.onnx",
    22424745,
    "3ddf403a56d5df2e0d334e1ebd6e5518eb24d60fdbf69b61016a8f7a8ee5b231"
   ],
   "ordbog": [
    "https://huggingface.co/RyeAI/ekko-pnc/resolve/db9277e4fad23054585999053b38338353d26fc5/tokenizer.json",
    2301084,
    "a1e0d43ee307ad7a1ccc23e6e5398d877a68ca7f576067ac507625a0d50e9502"
   ]
  }
 },
 "base": {
  "navn": "Fremmedsprog, hurtig",
  "rigtig": "Whisper base (OpenAI)",
  "motor": "whisper",
  "repo": "onnx-community/whisper-base_timestamped",
  "sprog": [
   "en",
   "no",
   "sv",
   "de"
  ],
  "dtype": "q8",
  "tekst": "Hurtig, men med flere fejl. Bedst til tydelig engelsk.",
  "filer": {
   "config.json": [
    "https://huggingface.co/onnx-community/whisper-base_timestamped/resolve/608c49e61301901684bc36cac8f74b95ff6b5a8e/config.json",
    2243,
    "f4d0608f7d918166da7edb3e188de5ef1bfe70d9802e785d271fd88111e9cf4b"
   ],
   "generation_config.json": [
    "https://huggingface.co/onnx-community/whisper-base_timestamped/resolve/608c49e61301901684bc36cac8f74b95ff6b5a8e/generation_config.json",
    3832,
    "61070cf8de25b1e9256e8e102ded49d8d24a8369ed36ef84fdf21549e68125a0"
   ],
   "preprocessor_config.json": [
    "https://huggingface.co/onnx-community/whisper-base_timestamped/resolve/608c49e61301901684bc36cac8f74b95ff6b5a8e/preprocessor_config.json",
    339,
    "a6a76d28c93edb273669eb9e0b0636a2bddbb1272c3261e47b7ca6dfdbac1b8d"
   ],
   "tokenizer.json": [
    "https://huggingface.co/onnx-community/whisper-base_timestamped/resolve/608c49e61301901684bc36cac8f74b95ff6b5a8e/tokenizer.json",
    2480466,
    "27fc476bfe7f17299480be2273fc0608e4d5a99aba2ab5dec5374b4482d1a566"
   ],
   "tokenizer_config.json": [
    "https://huggingface.co/onnx-community/whisper-base_timestamped/resolve/608c49e61301901684bc36cac8f74b95ff6b5a8e/tokenizer_config.json",
    282682,
    "2e036e4dbacfdeb7242c7d4ec4149f4a16e86026048f94d1637e3a8ee9c6a573"
   ],
   "onnx/encoder_model_quantized.onnx": [
    "https://huggingface.co/onnx-community/whisper-base_timestamped/resolve/608c49e61301901684bc36cac8f74b95ff6b5a8e/onnx/encoder_model_quantized.onnx",
    23159167,
    "2714484ebe1bae7c1646e8eadb768bb9d415cf11763466d21f23039a29c62e6f"
   ],
   "onnx/decoder_model_merged_quantized.onnx": [
    "https://huggingface.co/onnx-community/whisper-base_timestamped/resolve/608c49e61301901684bc36cac8f74b95ff6b5a8e/onnx/decoder_model_merged_quantized.onnx",
    53712708,
    "cf9a8d5bcddc0917a0078135b484cedcaf44f28909cd91910abd29dced9171db"
   ]
  }
 },
 "small": {
  "navn": "Fremmedsprog, grundig",
  "rigtig": "Whisper small (OpenAI)",
  "motor": "whisper",
  "repo": "onnx-community/whisper-small_timestamped",
  "sprog": [
   "da",
   "en",
   "no",
   "sv",
   "de",
   "auto"
  ],
  "dtype": "q8",
  "tekst": "Færre fejl, men langsom. Kan også finde sproget selv.",
  "dansk": "Laver mange fejl på dansk. Vælg den kun, hvis der bliver talt flere sprog.",
  "filer": {
   "config.json": [
    "https://huggingface.co/onnx-community/whisper-small_timestamped/resolve/65caa70f294b46e1c33ff820aae6b16d048ab818/config.json",
    2227,
    "457854d452f17661e197d74aee12b8e74fb75ba30ebfaa7426d0d61ea1e08a18"
   ],
   "generation_config.json": [
    "https://huggingface.co/onnx-community/whisper-small_timestamped/resolve/65caa70f294b46e1c33ff820aae6b16d048ab818/generation_config.json",
    3893,
    "f538b28220c6a6d6f1af1458d4141cacb4ef4963df3de98a19490440c412ddf0"
   ],
   "preprocessor_config.json": [
    "https://huggingface.co/onnx-community/whisper-small_timestamped/resolve/65caa70f294b46e1c33ff820aae6b16d048ab818/preprocessor_config.json",
    339,
    "a6a76d28c93edb273669eb9e0b0636a2bddbb1272c3261e47b7ca6dfdbac1b8d"
   ],
   "tokenizer.json": [
    "https://huggingface.co/onnx-community/whisper-small_timestamped/resolve/65caa70f294b46e1c33ff820aae6b16d048ab818/tokenizer.json",
    2480466,
    "27fc476bfe7f17299480be2273fc0608e4d5a99aba2ab5dec5374b4482d1a566"
   ],
   "tokenizer_config.json": [
    "https://huggingface.co/onnx-community/whisper-small_timestamped/resolve/65caa70f294b46e1c33ff820aae6b16d048ab818/tokenizer_config.json",
    282683,
    "2a4c4281cf9f51ac6ccc406fdc711a087afe6530f671fa7b80953edc498275ce"
   ],
   "onnx/encoder_model_quantized.onnx": [
    "https://huggingface.co/onnx-community/whisper-small_timestamped/resolve/65caa70f294b46e1c33ff820aae6b16d048ab818/onnx/encoder_model_quantized.onnx",
    92240498,
    "9f5635b596e6084045c7426ca6f6f99db8ce606ea895397c3b4a3c0aa3f9b070"
   ],
   "onnx/decoder_model_merged_quantized.onnx": [
    "https://huggingface.co/onnx-community/whisper-small_timestamped/resolve/65caa70f294b46e1c33ff820aae6b16d048ab818/onnx/decoder_model_merged_quantized.onnx",
    156795750,
    "c831996a6d5a535cf17447b0d7ecc36da6b72696e6fb906852ba6136b9199abb"
   ]
  }
 },
 "talere": {
  "navn": "Forslag til talere",
  "rigtig": "pyannote segmentation 3.0 og WeSpeaker ResNet34-LM",
  "motor": "talere",
  "sprog": [],
  "tekst": "Deler udskriften op efter stemmer. Forslaget skal altid kontrolleres.",
  "filer": {
   "del": [
    "https://huggingface.co/onnx-community/pyannote-segmentation-3.0/resolve/733a93b6473d019a773298e08cefa686894b1854/onnx/model.onnx",
    5986908,
    "057ee564753071c0b09b5b611648b50ac188d50846bff5f01e9f7bbf1591ea25"
   ],
   "stemme": [
    "https://huggingface.co/onnx-community/wespeaker-voxceleb-resnet34-LM/resolve/6a61a1833ff2583aabeba044f5c8221f00b67ceb/onnx/model.onnx",
    26535549,
    "3955447b0499dc9e0a4541a895df08b03c69098eba4e56c02b5603e9f7f4fcbb"
   ]
  }
 }
};
const MODELLAGER='ordret-modeller-1';
const modelStr=id=>Object.values(MODELLER[id].filer).reduce((s,f)=>s+f[1],0);
async function modelKlar(id){try{let l=await caches.open(MODELLAGER);for(let f of Object.values(MODELLER[id].filer))if(!await l.match(f[0]))return false;return true}catch{return false}}
async function sletModel(id){let l=await caches.open(MODELLAGER);for(let f of Object.values(MODELLER[id].filer))await l.delete(f[0])}
/* Henter én fil. Kontrolleres, før den gemmes. Giver bytes, når behold er sand */
async function hentFil(f,frem,behold){
  let[url,str,sum]=f,l=null;try{l=await caches.open(MODELLAGER);let r=await l.match(url);if(r){frem?.(str);return behold?new Uint8Array(await r.arrayBuffer()):null}}catch{}
  let r;try{r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer'})}catch{throw Error('net')}if(!r.ok||!r.body)throw Error('net');
  let b=new Uint8Array(str),n=0,q=r.body.getReader();try{for(;;){let{done,value}=await q.read();if(done)break;if(n+value.length>str)throw Error('sum');b.set(value,n);n+=value.length;frem?.(n)}}catch(e){throw Error(e.message=='sum'?'sum':'net')}
  let h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');if(n!=str||h!=sum)throw Error('sum');
  try{await l.put(url,new Response(b,{headers:{'content-type':'application/octet-stream'}}))}catch{throw Error('plads')}
  return behold?b:null}
async function hentModel(id,frem){let ialt=modelStr(id),f=0;for(let x of Object.values(MODELLER[id].filer)){await hentFil(x,n=>frem?.((f+n)/ialt));f+=x[1]}}
