/* ---------- Tekst: rene funktioner uden brugerflade, så de kan testes hver for sig ---------- */
/* Et ord er {w, fra, til, p?}. p er modellens egen sikkerhed og vises aldrig som tal. Et afsnit er {id, fra, til, taler, ord, mk, note} */
const tekstAf=ord=>ord.map(o=>o.w).join(' '),slutter=w=>/[.?!…]["')]*$/.test(w);
/* Lægger nye ord til. Nyt afsnit ved lang pause, eller efter et punktum når afsnittet er langt nok */
function medOrd(afs,ord){afs=afs.slice();let a=afs.at(-1),ny=false;for(let o of ord){let s=a?.ord.at(-1),pause=s?o.fra-s.til:0,n=a?.ord.length;
    if(!a||pause>2.5||slutter(s.w)&&(pause>.9&&n>=8||n>=45)||n>=120){a={id:'a'+o.fra.toFixed(2),fra:o.fra,til:o.til,taler:null,ord:[],mk:false,note:''};afs.push(a);ny=true}
    else if(!ny){a={...a,ord:a.ord.slice()};afs[afs.length-1]=a;ny=true}a.ord.push(o);a.til=o.til}return afs}
/* Når teksten rettes, beholder uændrede ord deres tid. Nye ord får tiden mellem naboerne */
function justerOrd(gl,tekst,fra,til){let t=tekst.split(/\s+/).filter(Boolean),i=0,j=0;while(i<t.length&&i<gl.length&&t[i]==gl[i].w)i++;while(j<t.length-i&&j<gl.length-i&&t[t.length-1-j]==gl[gl.length-1-j].w)j++;
  let m=t.slice(i,t.length-j),g=gl.slice(i,gl.length-j),ud;if(!m.length&&!g.length)return gl;
  if(m.length==g.length)ud=m.map((w,k)=>w==g[k].w?g[k]:{w,fra:g[k].fra,til:g[k].til});
  else{let a=g[0]?.fra??gl[i-1]?.til??fra,b=Math.max(a,g.at(-1)?.til??gl[gl.length-j]?.fra??til),d=(b-a)/m.length;ud=m.map((w,k)=>({w,fra:a+d*k,til:a+d*(k+1)}))}
  return[...gl.slice(0,i),...ud,...gl.slice(gl.length-j)]}
const ordVed=(ord,pos)=>{let n=0;for(let i=0;i<ord.length;i++){n+=ord[i].w.length+1;if(pos<n)return i}return ord.length};
const startAf=(ord,i)=>{let n=0;for(let k=0;k<i;k++)n+=ord[k].w.length+1;return n};
const mellem=(ord,fra,til)=>ord.filter(o=>{let m=(o.fra+o.til)/2;return m>=fra-.01&&m<=til+.01});
/* Forskelle ord for ord: [['=',w],['-',w],['+',w]] */
function forskel(a,b){let n=a.length,m=b.length,i=0,ud=[];if(n*m>4e6)return[...a.map(w=>['-',w]),...b.map(w=>['+',w])];let L=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let x=n-1;x>=0;x--)for(let y=m-1;y>=0;y--)L[x][y]=a[x]==b[y]?L[x+1][y+1]+1:Math.max(L[x+1][y],L[x][y+1]);
  let j=0;while(i<n||j<m)if(i<n&&j<m&&a[i]==b[j]){ud.push(['=',a[i++]]);j++}else if(j>=m||i<n&&L[i+1][j]>=L[i][j+1])ud.push(['-',a[i++]]);else ud.push(['+',b[j++]]);return ud}

/* Forskelle mellem to modellers tekst. Store bogstaver og tegnsætning tæller ikke */
function forskelLoes(a,b){let k=w=>ren(w).toLowerCase()||w,i=0,j=0;return forskel(a.map(k),b.map(k)).map(([t])=>t=='-'?[t,a[i++]]:t=='+'?[t,b[j++]]:(i++,[t,b[j++]]))}
/* Fordeler alle ord på afsnit efter tid, så intet falder ud mellem to afsnit */
function fordelOrd(ord,afs){let ud=afs.map(()=>[]),k=0;for(let o of ord){let m=(o.fra+o.til)/2;while(k<afs.length-1&&m>(afs[k].til+afs[k+1].fra)/2)k++;ud[k]?.push(o.w)}return ud}

/* ---------- Talere ---------- */
/* Giver hvert ord den taler, der taler midt i ordet. Meget korte skift regnes for støj. Afsnit deles, hvor taleren skifter */
function fordelTalere(afs,stk,idAf){
  let hvem=o=>{let m=(o.fra+o.til)/2,b=null,d=.6;for(let s of stk){if(s.fra>m+1)break;let x=m<s.fra?s.fra-m:m>s.til?m-s.til:0;if(x<d||x==0&&b&&s.til-s.fra<b.til-b.fra&&d==0){d=x;b=s}}return b?b.t:null},ud=[];
  for(let a of afs){if(a.fast){ud.push(a);continue}let t=a.ord.map(hvem),lob=[];t.forEach((x,i)=>{let l=lob.at(-1);if(l&&(l.t==x||x==null))l.n++;else if(l&&l.t==null){l.t=x;l.n++}else lob.push({t:x,i,n:1})});
    for(let k=0;k<lob.length&&lob.length>1;){let l=lob[k],v=a.ord[l.i+l.n-1].til-a.ord[l.i].fra;if(l.n<2&&v<.5||l.n<3&&v<.35){if(k)lob[k-1].n+=l.n;else{lob[1].i=l.i;lob[1].n+=l.n}lob.splice(k,1);if(k&&k<lob.length&&lob[k-1].t==lob[k].t){lob[k-1].n+=lob[k].n;lob.splice(k,1)}}else k++}
    lob.forEach((l,k)=>{let ord=a.ord.slice(l.i,l.i+l.n);ud.push(k?{id:'a'+ord[0].fra.toFixed(2)+'t',fra:ord[0].fra,til:ord.at(-1).til,taler:l.t==null?null:idAf(l.t),ord,mk:false,note:''}:{...a,til:ord.at(-1).til,taler:l.t==null?null:idAf(l.t),ord})})}
  return ud}

/* ---------- Lyt efter. Hvert punkt siger, om det kommer fra modellen eller fra en fast regel ---------- */
const MND='januar|februar|marts|april|maj|juni|juli|august|september|oktober|november|december',TALORD=/^(nul|to|tre|fire|fem|seks|syv|otte|ni|ti|elleve|tolv|tretten|fjorten|femten|seksten|sytten|atten|nitten|tyve|tredive|fyrre|halvtreds|tres|halvfjerds|firs|halvfems|hundrede|tusind|tusinde|million|millioner|milliard|milliarder|\w*og(tyve|tredive|fyrre|halvtreds|tres|halvfjerds|firs|halvfems))$/i;
const ren=w=>w.replace(/^["'(\[]+|[.,;:?!"')\]…]+$/g,'');
const LYT={model:['Maskinen var i tvivl','model'],tal:['Tal, beløb, procent og datoer','regel'],hul:['Lyd uden tekst','regel'],gentag:['Gentagelser','regel'],hurtig:['Mere tekst, end der er tid til','regel'],stoej:['Meget støj eller svag lyd','regel'],samtidig:['Flere taler samtidig','taler'],navn:['Navne','regel']};
function lytEfter(p){
  let ud=[],add=(type,a,i,n,tekst,hv)=>{let o=a.ord[i],q=a.ord[i+n-1];ud.push({type,af:a.id,i,n,fra:o.fra,til:q.til,tekst,hv,nogle:type+o.fra.toFixed(1)+tekst.slice(0,20)})};
  let t=p.toppe,rms=(x,y)=>{let v=[];for(let i=Math.floor(x*20);i<y*20;i++)if(t&&i*2+1<t.length)v.push((t[i*2+1]/255)**2);return v},alle=t?rms(0,t.length/40).filter(v=>v>.002).sort((a,b)=>a-b):[],tale=alle[Math.floor(alle.length*.6)]||0,sidst=null;
  let hul=(x,y)=>{if(!t||y-x<2.5)return;let v=rms(x+.3,y-.3);if(!v.length)return;let m=v.filter(q=>q>tale*.45).length/v.length;if(m>.45)ud.push({type:'hul',af:sidst?.id??p.afs[0]?.id,fra:x,til:y,tekst:'Her er lyd, men ingen tekst',hv:kortTid(y-x)+' min.',nogle:'hul'+x.toFixed(1)})};
  for(let a of p.afs){if(!a.ord.length)continue;if(sidst)hul(sidst.til,a.fra);else hul(0,a.fra);sidst=a;let W=a.ord,L=W.map(o=>ren(o.w));
    for(let i=0;i<W.length;i++){let w=L[i],o=W[i],start=!i||slutter(W[i-1].w);if(i)hul(W[i-1].til,o.fra);if(!w||/^\[/.test(o.w))continue;
      if(o.p!=null&&o.p<.5)add('model',a,i,1,w,'Modellen var selv i tvivl om ordet');
      let n=1;if(/\d/.test(w)||TALORD.test(w)){while(i+n<W.length&&(/\d/.test(L[i+n])||TALORD.test(L[i+n])||/^(procent|kroner|kr|euro|komma|og)$/i.test(L[i+n])||RegExp('^('+MND+')$','i').test(L[i+n])))n++;while(n>1&&/^(og|komma)$/i.test(L[i+n-1]))n--;add('tal',a,i,n,L.slice(i,i+n).join(' '),'Fast regel: tal');i+=n-1;continue}
      if(!start&&/^[A-ZÆØÅ]/.test(w)&&w.length>1&&!/^(I|De|Dem|Deres)$/.test(w)){while(i+n<W.length&&/^[A-ZÆØÅ]/.test(L[i+n])&&!slutter(W[i+n-1].w)&&!/,$/.test(W[i+n-1].w))n++;add('navn',a,i,n,L.slice(i,i+n).join(' '),'Fast regel: stort bogstav');i+=n-1;continue}}
    let lav=L.map(x=>x.toLowerCase());for(let k=1;k<=6;k++)for(let i=0;i+2*k<=lav.length;i++){let ens=true;for(let q=0;q<k&&ens;q++)ens=lav[i+q]&&lav[i+q]==lav[i+k+q];if(!ens)continue;let r=2;while(i+(r+1)*k<=lav.length&&lav.slice(i,i+k).join()==lav.slice(i+r*k,i+(r+1)*k).join())r++;add('gentag',a,i,r*k,L.slice(i,i+k).join(' ')+' ×'+r,r>2?'Fast regel: kan være opdigtet af maskinen':'Fast regel: samme ord igen');i+=r*k-1}
    let v=a.til-a.fra;if(W.length>12&&W.length/v>5.5)add('hurtig',a,0,W.length,tekstAf(W.slice(0,6))+' …','Fast regel: kan være opdigtet af maskinen');
    if(t&&v>3){let r=rms(a.fra,a.til).sort((x,y)=>x-y),b=r[Math.floor(r.length*.1)],h=r[Math.floor(r.length*.85)];if(h<.006||b/h>.42)add('stoej',a,0,W.length,tekstAf(W.slice(0,6))+' …',h<.006?'Fast regel: meget svag lyd':'Fast regel: næsten ingen forskel på tale og baggrund')}
    for(let[x,y]of p.overlap||[])if(y>a.fra&&x<a.til){let i=W.findIndex(o=>o.til>x);if(i>=0){let n=1;while(i+n<W.length&&W[i+n].fra<y)n++;add('samtidig',a,i,n,L.slice(i,i+n).join(' '),'Fra talerforslaget')}}}
  return ud}

/* ---------- Ordbog: forslag, aldrig automatiske rettelser ---------- */
function afstand(a,b,max){let n=a.length,m=b.length;if(Math.abs(n-m)>max)return 99;let d=Array.from({length:m+1},(_,i)=>i);for(let i=1;i<=n;i++){let p=d[0]++,lav=d[0];for(let j=1;j<=m;j++){let c=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]!=b[j-1]));p=d[j];d[j]=c;if(c<lav)lav=c}if(lav>max)return 99}return d[m]}
const lydnaer=s=>s.toLowerCase().replace(/aa/g,'å').replace(/[éè]/g,'e').replace(/ae/g,'æ').replace(/oe/g,'ø').replace(/ck|q/g,'k').replace(/x/g,'ks').replace(/z|ss/g,'s').replace(/th/g,'t').replace(/w/g,'v').replace(/(.)\1/g,'$1').replace(/nd/g,'n').replace(/hv/g,'v').replace(/[^a-zæøåü0-9]/g,'');
function ordbogForslag(afs,ordbog,nej={}){
  let O=ordbog.map(x=>x.trim()).filter(x=>x.length>2).map(x=>({x,k:x.split(/\s+/).length,l:lydnaer(x)})),kendt=new Set(O.map(o=>o.x)),led=new Set(O.flatMap(o=>o.x.split(/\s+/))),ud=new Map();if(!O.length)return[];let Kmax=Math.max(...O.map(o=>o.k));
  let V=new Map();for(let a of afs){let L=a.ord.map(o=>ren(o.w));for(let i=0;i<L.length;i++)for(let n=1;n<=Kmax+1&&i+n<=L.length;n++){if(n>1&&/[.,?!]$/.test(a.ord[i+n-2].w))break;let s=L.slice(i,i+n).join(' ');if(!s)continue;let v=V.get(s);if(!v)V.set(s,v={s,n,l:lydnaer(s),p:1,hv:[]});v.hv.push([a.id,i,n]);v.p=Math.min(v.p,...a.ord.slice(i,i+n).map(o=>o.p??1))}}
  for(let v of V.values()){if(kendt.has(v.s)||v.l.length<3)continue;let gen=/s$/.test(v.s)&&kendt.has(v.s.slice(0,-1));if(gen)continue;let b=null;
    for(let o of O){if(v.n>o.k+1||v.n<o.k-1)continue;let max=Math.floor(Math.max(o.l.length,v.l.length)*.26);if(!max&&o.l!=v.l)continue;let d=afstand(v.l,o.l,max),s='';/* Ejefald bevares: Nestveds bliver til Næstveds */if(/s$/i.test(v.s)&&!/s$/i.test(o.x)){let e=afstand(lydnaer(v.s.slice(0,-1)),o.l,max);if(e<d||e==0){d=e;s='s'}}if(d==99)continue;if(v.n==1&&led.has(v.s))continue;
      let stor=/^[A-ZÆØÅ]/.test(v.s);if(d&&!(stor||v.p<.6||o.l.length>=9))continue;if(d&&v.n!=o.k&&d>1)continue;if(!b||d<b.d||d==b.d&&Math.abs(v.n-o.k)<Math.abs(b.n-o.k))b={d,o,n:v.n,k:o.k,s}}
    if(b&&v.s!=b.o.x+b.s&&!nej[v.s+'→'+b.o.x+b.s])ud.set(v.s,{fra:v.s,til:b.o.x+b.s,hv:v.hv,d:b.d,taet:b.d==0||b.n==b.k&&b.d/b.o.l.length<=.17})}
  /* Dækker to forslag de samme ord, vinder det, der ligner mest */
  let taget=new Set();return[...ud.values()].sort((a,b)=>a.d-b.d||b.fra.length-a.fra.length).map(f=>({...f,hv:f.hv.filter(([id,i,n])=>{for(let k=i;k<i+n;k++)if(taget.has(id+k))return false;for(let k=i;k<i+n;k++)taget.add(id+k);return true})})).filter(f=>f.hv.length)}
/* Retter alle steder fra de godkendte forslag. Hvert sted kontrolleres igen, og der rettes bagfra, så pladserne passer */
function brugForslag(afs,F){let pr=new Map(),n=0;for(let f of F)for(let[id,i,k]of f.hv){if(!pr.has(id))pr.set(id,[]);pr.get(id).push([i,k,f])}return{afs:afs.map(a=>{let l=pr.get(a.id);if(!l)return a;let ord=a.ord;for(let[i,k,f]of l.sort((x,y)=>y[0]-x[0]))if(ord.slice(i,i+k).map(o=>ren(o.w)).join(' ')==f.fra){ord=skiftOrd(ord,i,k,f.til);n++}return{...a,ord}}),antal:n}}
/* Erstatter ord i til i+n og bevarer tegnsætning omkring */
function skiftOrd(ord,i,n,ny){let a=ord[i],b=ord[i+n-1],for_=a.w.match(/^["'(\[]*/)[0],eft=b.w.match(/[.,;:?!"')\]…]*$/)[0],t=ny.split(/\s+/),d=(b.til-a.fra)/t.length;return[...ord.slice(0,i),...t.map((w,k)=>({w:(k?'':for_)+w+(k==t.length-1?eft:''),fra:n==t.length?ord[i+k].fra:a.fra+d*k,til:n==t.length?ord[i+k].til:a.fra+d*(k+1)})),...ord.slice(i+n)]}

/* ---------- Renskrivning med faste regler. Ord som ikke, måske, nok og vist bliver aldrig rørt ---------- */
const FYLD=/^(øh+|øhm+|æh+|æhm+|eh|ehm|hm+|mm+|uh|uhm)$/i,SMAA=new Set('jeg du han hun den det de vi i man en et er var har at og der som på til for med af om men så når hvis fra ved kan skal vil'.split(' '));
const BESKYT=/^(ikke|ej|ingen|intet|aldrig|hverken|næppe|uden|nej|måske|nok|vist|vistnok|muligvis|formentlig|angiveligt|sikkert|cirka|omkring|næsten|knap|kun|jo|vel)$/i;
function rensForslag(ord,r){let ud=new Map(),L=ord.map(o=>ren(o.w).toLowerCase());
  if(r.fyld)L.forEach((w,i)=>{if(FYLD.test(w))ud.set(i,'fyldord')});
  if(r.gentag){let v=L.map((_,i)=>i).filter(i=>!ud.has(i));for(let k=3;k>=1;k--)for(let q=0;q+2*k<=v.length;q++){let a=v.slice(q,q+k),b=v.slice(q+k,q+2*k);if(a.every((i,x)=>L[i]==L[b[x]]&&SMAA.has(L[i])&&!BESKYT.test(L[i])&&!ud.has(i)&&!ud.has(b[x])&&!/[.?!;:]$/.test(ord[i].w)))a.forEach(i=>ud.set(i,'gentagelse'))}}
  return ud}
/* Den rensede tekst, når de valgte ord er taget ud */
function rensTekst(ord,ud,del){let s=[],stor=false;ord.forEach((o,i)=>{if(ud.has(i)){let t=(o.w.match(/[.?!]+["')]*$/)||[''])[0];if(t&&s.length&&!slutter(s.at(-1)))s[s.length-1]=s.at(-1).replace(/,$/,'')+t;if(/^[A-ZÆØÅ]/.test(o.w)&&(!s.length||slutter(s.at(-1))))stor=true;return}let w=o.w;if(stor){w=w[0].toUpperCase()+w.slice(1);stor=false}s.push(w)});
  if(del&&s.length>70){let n=0,x=[];s.forEach((w,i)=>{x.push(w);if(++n>=40&&slutter(w)&&s.length-i>12){x[x.length-1]+='\n';n=0}});return x.join(' ').replace(/\n /g,'\n')}return s.join(' ')}

/* ---------- Søgning ---------- */
function soegI(afs,q,o={}){if(!q.trim())return[];let ud=[],r=new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+'),'gi');for(let a of afs){if(o.taler&&(a.taler||'-')!=o.taler||o.fra!=null&&a.til<o.fra||o.til!=null&&a.fra>o.til)continue;let t=tekstAf(a.ord),m;r.lastIndex=0;while(m=r.exec(t)){let i=ordVed(a.ord,m.index);if(!(o.fra!=null&&a.ord[i].til<o.fra||o.til!=null&&a.ord[i].fra>o.til))ud.push({af:a.id,a:m.index,b:m.index+m[0].length,fra:a.ord[i].fra});if(!m[0].length)r.lastIndex++}}return ud}
/* Citat med kilde, uden dobbelt tegnsætning */
function citatTekst(t,navn){t=t.trim().replace(/"/g,"'");if(!navn)return'"'+t+'"';return'"'+(/[?!]$/.test(t)?t:t.replace(/[.,;:…]+$/,'')+',')+'" siger '+navn+'.'}
