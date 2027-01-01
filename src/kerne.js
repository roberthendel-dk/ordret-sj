'use strict';
/* ---------- Små hjælpere ---------- */
const VERSION='1.4';
/* Udgaven til tools.roberthendel.dk/SJ/ har den fælles navigation. tools/byg.py sætter klassen sj på siden */
const SJ=document.body.classList.contains('sj');
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const klem=(x,a,b)=>Math.max(a,Math.min(b,x));
const to=n=>String(Math.floor(n)).padStart(2,'0');
const tid=s=>{s=Math.max(0,s||0);return to(s/3600)+':'+to(s/60%60)+':'+to(s%60)};
const kortTid=s=>{s=Math.max(0,Math.round(s||0));return s>=3600?Math.floor(s/3600)+':'+to(s/60%60)+':'+to(s%60):Math.floor(s/60)+':'+to(s%60)};
const laesTid=t=>{t=String(t).trim();if(!t)return null;let d=t.split(/[:.]/).map(Number);return d.some(isNaN)?null:d.reduce((s,x)=>s*60+x,0)};
const str=b=>b>=1e9?(b/1e9).toFixed(1).replace('.',',')+' GB':b>=1e6?Math.round(b/1e6)+' MB':Math.max(1,Math.round(b/1e3))+' kB';
const dato=d=>d?new Date(d).toLocaleDateString('da-DK',{day:'numeric',month:'long',year:'numeric'}):'';
const ental=(n,a,b)=>n+' '+(n==1?a:b);
const sen=(f,ms)=>{let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>f(...a),ms)}};
const MAC=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent),ALT=MAC?'⌥':'Alt+',CMD=MAC?'⌘':'Ctrl+';
/* Kun smag og indstillinger må ligge her. Interviewmateriale ligger i IndexedDB */
const husk={hent(k,d){try{let v=localStorage.getItem('ordret-'+k);return v==null?d:JSON.parse(v)}catch{return d}},gem(k,v){try{localStorage.setItem('ordret-'+k,JSON.stringify(v))}catch{}}};

let beskedUr;
function besked(t,o={}){let m=$('msg');m.innerHTML='<span></span>';m.firstChild.textContent=t;let r=document.createElement('span');r.className='rk';for(let[n,f]of o.knapper||[]){let b=document.createElement('button');b.textContent=n;b.onclick=()=>{m.hidden=true;f()};r.append(b)}let l=document.createElement('button');l.textContent='Luk';l.onclick=()=>m.hidden=true;r.append(l);m.append(r);m.hidden=false;clearTimeout(beskedUr);if(!o.bliv&&!o.knapper)beskedUr=setTimeout(()=>m.hidden=true,o.ms||6000)}
/* Dialog. knapper: [[tekst, værdi, klasse]]. Giver værdien, eller null når der lukkes */
function dialog(html,knapper=[['Luk',null]],klar){return new Promise(ok=>{let d=$('dlg');d.innerHTML='<form method="dialog"><button type="button" class="kryds" aria-label="Luk"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'+html+'<div class="rk slut">'+knapper.map(([t,,k],i)=>`<button type="button" data-k="${i}" class="${k||''}">${esc(t)}</button>`).join('')+'</div></form>';let svar=null;d.querySelector('.kryds').onclick=()=>d.close();
  d.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{let v=knapper[b.dataset.k][1];if(typeof v=='function')v=v(d);if(v===false)return;svar=v;d.close()});d.querySelector('form').onsubmit=e=>e.preventDefault();d.onclose=()=>{d.innerHTML='';ok(svar)};d.showModal();klar?.(d)})}
const spoerg=(titel,tekst,ja,farlig)=>dialog(`<h2>${esc(titel)}</h2><p>${esc(tekst)}</p>`,[['Annullér',null],[ja,true,farlig?'fare':'hoved']]);
function gemFil(blob,navn){let a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=navn;a.click();setTimeout(()=>URL.revokeObjectURL(u),6e4)}
const filnavn=s=>(s||'interview').replace(/[^\wæøåÆØÅéü .-]+/g,' ').replace(/\s+/g,' ').trim().slice(0,80)||'interview';
async function kopier(t){try{await navigator.clipboard.writeText(t);return true}catch{let a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();let ok=document.execCommand('copy');a.remove();return ok}}

/* ---------- Arbejdere (workers) ---------- */
let hemmelig=false;
function arbejder(navn){let w=new Worker('lib/'+navn+'.js'+(hemmelig?'?spaer':'')+(window.UDEN?'?uden':'')),n=0,v=new Map(),doed=null;
  w.onmessage=({data:d})=>{let q=v.get(d.id);if(!q)return;if('frem'in d)return q.frem?.(d.frem);v.delete(d.id);'fejl'in d?q.nej(Error(d.fejl)):q.ok(d.ok)};
  w.onerror=e=>{e.preventDefault?.();doed=Error(e.message||'arbejder');for(let q of v.values())q.nej(doed);v.clear()};
  let f=(type,x={},frem)=>new Promise((ok,nej)=>{if(doed)return nej(doed);v.set(++n,{ok,nej,frem});w.postMessage({id:n,type,...x},x.lyd?[x.lyd.buffer]:[])});f.luk=()=>{w.terminate();doed=Error('stoppet');for(let q of v.values())q.nej(doed);v.clear()};return f}

const FEJL={net:'Filen kunne ikke hentes. Tjek forbindelsen, og prøv igen.',sum:'Den hentede fil er ikke den rigtige, så den er ikke gemt. Prøv igen senere.',plads:'Der er ikke plads i browseren. Slet en model eller et gammelt projekt, og prøv igen.',spaer:'Fortrolig tilstand spærrer for nettet. Modellen skal hentes, før tilstanden slås til.',
  format:'Filen kan ikke læses. Gem den som MP3, WAV eller M4A, og prøv igen.',ingenlyd:'Der er ingen lyd i filen.',codec:'Denne browser kan ikke læse lyden i filen. Prøv i Chrome eller Edge, eller gem filen som MP3 eller WAV.',stoppet:'Arbejdet blev stoppet.'};
const fejltekst=e=>FEJL[e?.message]||(/memory|alloc|RangeError/i.test(e?.message||'')?'Computeren løb tør for hukommelse. Luk andre faner, eller vælg en mindre model.':'Noget gik galt: '+(e?.message||e));
