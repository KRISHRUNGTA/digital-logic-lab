{
const $=(q,e=document)=>e.querySelector(q), $$=(q,e=document)=>[...e.querySelectorAll(q)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rich=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/[⊕⊙]/g,'<span class="op">$&</span>');
const UNITS={2:'Combinational logic',3:'Sequential logic',4:'Registers and counters',5:'Memory, programmable logic and codes'};
const byId=Object.fromEntries(TOPICS.map(t=>[t.id,t]));
const PLAY=typeof Playground!=='undefined', main=$('#main');
const day=(n=0)=>{const d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};

/* ---------- saved progress: database first, this browser as a fallback ---------- */
const S={topics:{},days:{}}; let db=null, pend=[], ready={topics:false,days:false}, chain={};
try{const o=JSON.parse(localStorage.getItem('dlab')||'{}');Object.assign(S.topics,o.topics);Object.assign(S.days,o.days)}catch(e){}
const local=()=>{try{localStorage.setItem('dlab',JSON.stringify(S))}catch(e){}};
const push=(c,id)=>{const k=c+'/'+id;if(chain[k]?.queued)return;const prev=chain[k]?.p||Promise.resolve(),job={queued:true};
  job.p=prev.then(()=>{job.queued=false;return db.doc(k).set({...S[c][id]})}).catch(()=>note('Could not save. Check your connection.'));chain[k]=job};
function mutate(c,id,fn){S[c][id]=fn({...(S[c][id]||{})});local();if(db&&ready[c])push(c,id);else if(Account.name)Account.keep(c+'/'+id,{...S[c][id]});else pend.push([c,id,fn])}
const note=m=>{$('#note').textContent=m;$('#note').hidden=!m};
(async()=>{
  db=await labStore();
  if(!db){note(Account.guestNote());return}
  for(const c of['topics','days'])db.collection(c).onSnapshot(s=>{
    if(!ready[c]){ if(s.metadata?.fromCache&&!s.docs.length)return;
      S[c]={};s.docs.forEach(d=>S[c][d.id]={...d.data()});ready[c]=true;
      const mine=pend.filter(p=>p[0]==c);pend=pend.filter(p=>p[0]!=c);
      mine.forEach(([,id,fn])=>S[c][id]=fn({...(S[c][id]||{})}));new Set(mine.map(p=>p[1])).forEach(id=>push(c,id));
    } else s.docs.forEach(d=>{if(!s.metadata?.hasPendingWrites&&!chain[c+'/'+d.id]?.queued)S[c][d.id]={...d.data()}});
    local();refresh();
  },()=>note('Could not load saved progress. Changes stay in this browser.'));
})();
const isDone=t=>!!S.topics[t.id]?.done, cards=t=>S.topics[t.id]?.cards||{}, isWeak=t=>Object.values(cards(t)).includes('again');
const doneList=()=>TOPICS.filter(isDone);
const nextTopic=()=>TOPICS.find(t=>!isDone(t));

const SEG=[126,48,109,121,51,91,95,112,127,123];
const POLY=['12,4 48,4 43,11 17,11','51,7 51,47 44,42 44,15','51,53 51,93 44,85 44,58','12,96 48,96 43,89 17,89','9,53 9,93 16,85 16,58','9,7 9,47 16,42 16,15','14,50 19,46 41,46 46,50 41,54 19,54'];
const digit=v=>`<svg viewBox="0 0 60 100" aria-hidden="true">${POLY.map((p,i)=>`<polygon points="${p}" class="${v>>(6-i)&1?'on':''}"/>`).join('')}</svg>`;
/* ---------- time on the website: counted while the page is visible and in use ---------- */
let used=Date.now(), beat=Date.now(), idle=0;
for(const e of['pointerdown','pointermove','keydown','scroll','touchstart'])addEventListener(e,()=>used=Date.now(),{passive:true});
function bankSite(){const n=Date.now(),d=Math.min(30,(n-beat)/1000);beat=n;if(!document.hidden&&n-used<180000)idle+=d;if(idle>=30){const a=idle;idle=0;mutate('days',day(),x=>({...x,site:Math.round((x.site||0)+a)}))}}
setInterval(bankSite,10000);
const siteSec=k=>(S.days[k]?.site||0)+(k==day()?idle:0);
const dur=s=>{const m=Math.round(s/60);return m<60?m+' min':(m/60|0)+' h'+(m%60?' '+m%60+' min':'')};

/* ---------- my progress ---------- */
const PERKS=[['Same progress everywhere','Start on the laptop, continue on the phone.'],['Your history','See what you studied on each day and which topics are done.'],['Time spent','Time on the website, day by day.'],['Your weak questions','Everything you marked "Revise again" is kept in one list.']];
const perks=()=>`<div class="perks">${PERKS.map(([a,b])=>`<div><b>${a}</b><p>${b}</p></div>`).join('')}</div>`;
function streak(){const on=k=>siteSec(k)>=300||Object.values(S.topics).some(t=>t.done&&t.on==k);let n=0;for(let i=on(day())?0:1;on(day(i));i++)n++;return n}
function progress(){
  document.title='My progress · Digital Logic Lab';
  const keys=[...new Set([...Object.keys(S.days),...Object.values(S.topics).flatMap(t=>[t.on,t.seen])])].filter(k=>/^\d{4}-/.test(k||'')).sort().reverse();
  const n=streak();
  const total=f=>Object.keys(S.days).reduce((a,k)=>a+f(k),0)+0, weak=TOPICS.flatMap(t=>Object.values(cards(t))).filter(m=>m=='again').length;
  const nice=k=>{const[y,m,d]=k.split('-').map(Number);return k==day()?'Today':new Date(y,m-1,d).toLocaleDateString('en',{weekday:'short',day:'numeric',month:'short'})};
  const last=Array.from({length:14},(_,i)=>day(13-i)), top=Math.max(3600,...last.map(siteSec));
  const names=l=>l.map(t=>`<a href="#${t.id}" data-tab="learn">${esc(t.t)}</a>`).join(', ');
  main.innerHTML=`<section class="hero"><div class="wrap"><h1>${Account.name?esc(Account.name.split(' ')[0])+', here is your progress':'My progress'}</h1>
    <div class="figs"><div><b>${doneList().length}<small> / ${TOPICS.length}</small></b>topics done</div><div><b>${dur(total(siteSec))}</b>on the website</div><div><b>${weak}</b>${weak==1?'question':'questions'} to revise</div><div><b>${n}</b>${n==1?'day':'days'} in a row</div></div></div></section>
  <section class="wrap">${Account.canLogin?`<div class="join"><h2>Log in to keep this</h2><p>Right now your progress lives only in this browser.</p>${perks()}<button class="red" data-login>Log in or sign up</button></div>`:''}
   <div class="cols"><div><h2>Last 14 days</h2><div class="fort" role="img" aria-label="Minutes on the website, last 14 days">${last.map(k=>`<div title="${nice(k)}: ${dur(siteSec(k))}"><i><u style="height:${siteSec(k)/top*100}%"></u></i>${+k.slice(8)}</div>`).join('')}</div><p class="cap">Time on the website. Full height = ${dur(top)}.</p>
     ${weak?`<p><a class="btn" href="#interview" id="weak">${weak} question${weak>1?'s':''} to revise again</a></p>`:''}</div>
    <div><h2>By unit</h2>${Object.entries(UNITS).map(([u,l])=>{const a=TOPICS.filter(t=>t.u==u),d=a.filter(isDone).length;return `<div class="unit"><span>${l}</span><span>${d} of ${a.length}</span><i><u style="width:${d/a.length*100}%"></u></i></div>`}).join('')}</div></div>
   <h2>History</h2>${keys.length?Tables.text('his',['Day','Time on website','Topics done','Last opened'],keys.slice(0,60).map(k=>{const d=TOPICS.filter(t=>isDone(t)&&S.topics[t.id].on==k),o=TOPICS.filter(t=>S.topics[t.id]?.seen==k&&!d.includes(t));return [`<b>${nice(k)}</b>`,dur(siteSec(k)),names(d)||'<span class="nil">None</span>',names(o)||'<span class="nil">None</span>']})):'<p class="empty">Nothing yet. Open a topic and your history starts here.</p>'}</section>`;
  $('#weak')?.addEventListener('click',()=>qf='again');
}
document.addEventListener('click',e=>{if(e.target.closest('[data-login]'))Account.open()});

/* ---------- home ---------- */
let filter='all', term='';
function home(){
  document.title='Digital Logic Lab';
  const n=nextTopic(), d=doneList().length, back=[6,5,4,3,2,1,0].map(day), top=Math.max(1800,...back.map(siteSec)), run=streak();
  main.innerHTML=`<section class="hero"><div class="wrap two">
    <div><h1>Digital Logic Lab</h1><p>Digital System Design and Verilog, made for second-semester students. Pick any topic from half adder to Hamming code. Learn it, write it in three Verilog styles, revise it or practise interview questions.</p>
      ${n?`<a class="next" href="#${n.id}" data-tab="learn"><small>${d?'Next topic':'Start here'}</small><b>${esc(n.t)}</b></a>`:'<p><b>All topics done.</b> Use Revise and Interview to stay sharp.</p>'}${PLAY?'<p class="alt"><a href="#playground">Open the Verilog playground</a></p>':''}<p class="alt"><a href="#exams">See previous-year exam questions</a></p></div>
    <div class="panel"><div class="tot"><b>${d}<small> / ${TOPICS.length}</small></b><span>topics done</span><b>${run}</b><span>${run==1?'day':'days'} in a row</span></div>
      <div class="all" role="img" aria-label="${d} of ${TOPICS.length} topics done"><u style="width:${d/TOPICS.length*100}%"></u></div>
      <div class="week" role="img" aria-label="Time on the website, last 7 days">${back.map((k,i)=>`<div title="${dur(siteSec(k))}"><i><u style="height:${siteSec(k)/top*100}%"></u></i>${i==6?'Today':new Date(k+'T12:00').toLocaleDateString('en',{weekday:'short'})}</div>`).join('')}</div><a class="plink" href="#progress">See my progress</a></div>
  </div></section>
  ${Account.canLogin?`<section class="wrap"><div class="join"><h2>Log in and keep your progress</h2>${perks()}<button class="red" data-login>Log in or sign up</button></div></section>`:''}
  <section class="wrap list"><div class="bar"><h2><span id="cnt">${d}</span> of ${TOPICS.length} topics done</h2>
    <a class="btn" href="#exams">Exam questions</a><a class="btn" href="#interview">All interview questions</a>${LAB.SHOW_PDF?'<button class="btn" data-pdf="1">Whole PDF</button>':''}<button class="btn" id="mix">Mixed round</button></div>
    <div class="bar"><input id="search" type="search" placeholder="Search topics" aria-label="Search topics" value="${esc(term)}">
    <div class="seg" role="group" aria-label="Filter">${[['all','All'],['todo','To do'],['done','Done'],['weak','Revise again']].map(([k,l])=>`<button data-f="${k}" aria-pressed="${filter==k}">${l}</button>`).join('')}</div></div>
    <div id="topics"></div></section>`;
  $('#mix').onclick=()=>mixed();
  $('#search').oninput=e=>{term=e.target.value;listTopics()};
  $$('[data-f]').forEach(b=>b.onclick=()=>{filter=b.dataset.f;$$('[data-f]').forEach(x=>x.setAttribute('aria-pressed',x==b));listTopics()});
  listTopics();
}
function listTopics(){
  const q=term.trim().toLowerCase();
  const pick=TOPICS.filter(t=>(filter=='all'||(filter=='done'&&isDone(t))||(filter=='todo'&&!isDone(t))||(filter=='weak'&&isWeak(t)))&&(!q||(t.t+' '+t.k.join(' ')).toLowerCase().includes(q)));
  $('#topics').innerHTML=pick.length?Object.entries(UNITS).map(([u,l])=>{const a=pick.filter(t=>t.u==u);return a.length?`<h3>${l}</h3><ul class="topics">${a.map(t=>`<li><a class="name" href="#${t.id}" data-tab="learn"><i class="led ${isDone(t)?'on':''}"></i><span>${esc(t.t)}<small>${LAB.SHOW_PDF?'PDF p. '+t.pg:UNITS[t.u]}${isDone(t)?' · done':''}${isWeak(t)?' · revise again':''}</small></span></a>
    <span class="acts"><a href="#${t.id}" data-tab="code">Code</a><a href="#${t.id}" data-tab="revise">Revise</a><a href="#${t.id}" data-tab="ask">Interview</a></span></li>`).join('')}</ul>`:''}).join(''):
    `<p class="empty">${filter=='weak'?'Nothing here yet. Questions you mark "Revise again" bring their topic to this list.':filter=='done'?'No topic done yet. Open one and press "Mark as done".':'No topic matches.'}</p>`;
}

/* ---------- topic page ---------- */
let tab='learn', style='s', I={}, st;
const TABS=[['learn','Learn'],['code','Code'],['revise','Revise'],['ask','Interview'],['exam','Exam']];
function topic(t){
  document.title=t.t+' · Digital Logic Lab';
  I=Object.fromEntries(t.sim.in.map(([k])=>[k,0]));Object.assign(I,t.sim.init);st=t.sim.s0;if(t.sim.level)st=t.sim.next(I,st);
  const n=TOPICS.indexOf(t); if(S.topics[t.id]?.seen!=day())mutate('topics',t.id,x=>({...x,seen:day()}));
  main.innerHTML=`<section class="hero"><div class="wrap"><h1>${esc(t.t)}</h1><div id="sim" class="sim"></div><p id="hint"></p></div></section>
  <section class="wrap"><div class="tabs" role="tablist">${TABS.map(([k,l])=>`<button role="tab" data-t="${k}" aria-selected="${tab==k}">${l}</button>`).join('')}${LAB.SHOW_PDF?`<button id="openpdf" data-pdf="${pagesOf(t)[0]}">PDF pages</button>`:''}</div><div id="body"></div>
  <nav class="pn">${n?`<a href="#${TOPICS[n-1].id}" data-tab="learn">← ${esc(TOPICS[n-1].t)}</a>`:'<span></span>'}${TOPICS[n+1]?`<a href="#${TOPICS[n+1].id}" data-tab="learn">${esc(TOPICS[n+1].t)} →</a>`:''}</nav></section>`;
  $$('[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;$$('[data-t]').forEach(x=>x.setAttribute('aria-selected',x==b));body(t)});
  sim(t);body(t);if(!$("#pdf").hidden)pdf(pagesOf(t)[0],"none");
}
function sim(t){
  const s=t.sim, valid=!s.ok||s.ok(I), o=s.seq?s.f(I,st):s.f(I);
  const bits=(v,w)=>[...Array(w).keys()].reverse().map(b=>v==='x'?'x':(v>>b)&1);
  const val=(v,w)=>w>1&&v!=='x'?`<em>= ${v}</em>`:'';
  $('#sim').innerHTML=`<div class="pins">${s.in.map(([k,w])=>`<div><label>${k}${val(I[k],w)}</label><span>${bits(I[k],w).map((b,n)=>`<button class="bit ${b?'on':''}" id="b-${k}-${w-1-n}" data-k="${k}" data-b="${w-1-n}" aria-label="${k} bit ${w-1-n}, now ${b}">${b}</button>`).join('')}</span></div>`).join('')}
    ${s.seq&&!s.level?`<div class="ck"><button class="red" id="clk">Clock pulse ${s.edge=='falling'?'↓':'↑'}</button>${s.rst?'<button id="rst">Reset</button>':''}</div>`:''}</div>
   <div class="chip"><b>${esc(t.t.replace(/^(Designing |Asynchronous |Synchronous )/,''))}</b></div>
   <div class="pins outs">${s.out.map(([k,w],n)=>`<div><label>${k}${val(o[n],w)}</label><span>${bits(o[n],w).map(b=>`<i class="bit led2 ${b===1?'on':''}">${b}</i>`).join('')}</span></div>`).join('')}${s.seg?`<div class="d7">${digit(valid?o[0]:0)}</div>`:''}</div>`;
  $('#hint').textContent=!valid?'Careful: '+s.okt+'.':s.level?'Tap the inputs. This latch reacts while en = 1.':s.seq?`Set the inputs, then press the clock. Output changes on the ${s.edge} edge.`:'Tap the inputs and watch the outputs.';
  mark(t);
  const again=id=>{sim(t);document.getElementById(id)?.focus({preventScroll:true})};
  $$('[data-k]',$('#sim')).forEach(b=>b.onclick=()=>{I[b.dataset.k]^=1<<b.dataset.b;if(s.level)st=s.next(I,st);again(b.id)});
  if($('#clk'))$('#clk').onclick=()=>{st=s.next(I,st);again('clk')};
  if($('#rst'))$('#rst').onclick=()=>{st=s.s0;again('rst')};
}
/* where the results start in the hand-made tables, and what the two halves are */
const CUT={encoder:1,'priority-encoder':1,mux:2,'sr-latch':3,'d-latch':2,'sr-ff':3,'d-ff':2,'jk-ff':2,'t-ff':1,'siso-sipo':2,pipo:2,piso:1,'universal-shift':2,ram:2,'hamming-decoder':2,'ff-conversion':1,'master-slave-jk':1,'moore-fsm':1,'mealy-fsm':1,'state-reduction':1,'serial-adder':1,'ripple-counter':1,'decade-counter':1,'sync-updown':1,'mod-n':1,lockout:1,'freq-divider':1,'ring-counter':1,'johnson-counter':1,'hamming-encoder':1};
const HALVES={'ff-conversion':['Change','Inputs needed'],'moore-fsm':null,'mealy-fsm':null,'state-reduction':null,'master-slave-jk':null,'serial-adder':null,'ripple-counter':null,'decade-counter':null,'sync-updown':null,'mod-n':null,lockout:null,'freq-divider':null,'ring-counter':null,'johnson-counter':null,'hamming-encoder':null};
function table(t){
  const s=t.sim, n=s.in.reduce((a,x)=>a+x[1],0), bin=(v,w)=>v.toString(2).padStart(w,0), io=(a,b)=>[[a>1?'Inputs':'Input',a],[b>1?'Outputs':'Output',b]];
  const split=v=>{const i={};for(const[k,w]of[...s.in].reverse()){i[k]=v%(2**w);v=Math.floor(v/2**w)}return i};
  const row=i=>[...s.in.map(([k,w])=>bin(i[k],w)),...s.f(i).map((v,j)=>bin(v,s.out[j][1]))], head=[...s.in,...s.out].map(x=>x[0]);
  if(t.tt){const c=CUT[t.id]||t.tt.h.length,h=HALVES[t.id];return `<h2>${s.seq?'State table':'Truth table'}</h2>`+Tables.values({head:t.tt.h,rows:t.tt.r,cut:c,groups:h===null?null:h?[[h[0],c],[h[1],t.tt.h.length-c]]:[[c>1?'Inputs':'Input',c],['Result',t.tt.h.length-c]],label:'State table'})}
  if(s.seq)return '';
  if(n<=4){const r=[];for(let v=0;v<1<<n;v++){const i=split(v);if(!s.ok||s.ok(i))r.push([v,row(i)])}
    return '<h2>Truth table</h2>'+Tables.values({head,rows:r.map(x=>x[1]),cut:s.in.length,groups:io(s.in.length,s.out.length),attr:(_,k)=>`data-v="${r[k][0]}"`,label:'Truth table'})+'<p class="cap under">The marked row is what the circuit above shows now.</p>'}
  const r=[];for(let v=2**n-1,k=0;k<400&&r.length<6;k++,v=(v*7+37)%2**n){const i=split(v);if(!s.ok||s.ok(i))r.push(row(i))}
  return `<h2>Sample values</h2><p class="cap">The full table has ${(2**n).toLocaleString('en')} rows, so here are six of them.</p>`+Tables.values({head,rows:r,cut:s.in.length,groups:io(s.in.length,s.out.length),label:'Sample values'});
}
function mark(t){const v=t.sim.in.reduce((a,[k,w])=>a*2**w+I[k],0);$$('tr[data-v]').forEach(r=>{const on=+r.dataset.v===v;r.classList.toggle('now',on);on?r.setAttribute('aria-current','true'):r.removeAttribute('aria-current')})}
/* K-maps and timing diagrams are worked out from the same model as the live circuit */
function kmaps(t){
  const s=t.sim, n=s.in.reduce((a,x)=>a+x[1],0); if(s.seq||n<2||n>4||['decoder','demux'].includes(t.id))return '';
  const G={1:['0','1'],2:['00','01','11','10']}, rb=n>>1, cb=n-rb, names=s.in.flatMap(([k,w])=>w>1?[...Array(w).keys()].reverse().map(b=>k+b):[k]);
  const at=v=>{let x=v;const i={};for(const[k,w]of[...s.in].reverse()){i[k]=x&((1<<w)-1);x>>=w}return s.ok&&!s.ok(i)?null:s.f(i)};
  return `<h2>K-map${s.out.length+s.out[0][1]>2?'s':''}</h2><p class="cap">Small number = minterm.${s.ok?' X = don\'t care.':''} Group the 1s in 1, 2, 4 or 8 to get the formulas.</p><div class="kms">${s.out.flatMap(([k,w],j)=>[...Array(w).keys()].reverse().map(b=>`<div class="kmw"><table class="km"><caption>${s.seg?'segment '+'gfedcba'[b]:k+(w>1?b:'')}</caption><tr><th><span>${names.slice(0,rb).join(' ')}</span> \\ <span>${names.slice(rb).join(' ')}</span></th>${G[cb].map(c=>`<th>${c}</th>`).join('')}</tr>${G[rb].map(r=>`<tr><th>${r}</th>${G[cb].map(c=>{const m=parseInt(r+c,2),o=at(m),v=o?(o[j]>>b)&1:'X';return `<td class="${v===1?'one':''}">${v}<sub>${m}</sub></td>`}).join('')}</tr>`).join('')}</table></div>`)).join('')}</div>`;
}
function wave(t){
  const s=t.sim; if(!s.seq)return ''; const W=LEARN[t.id].wave||{}, N=Object.values(W)[0]?.length||{'decade-counter':11,'ripple-counter':9,'johnson-counter':9}[t.id]||7;
  let q=s.s0; const R=[...(s.level?[]:['clk']),...s.in.map(x=>x[0]),...s.out.map(x=>x[0])], w=Object.fromEntries([...s.in,...s.out]), D=Object.fromEntries(R.map(k=>[k,[]]));
  for(let c=0;c<N;c++){const i=Object.fromEntries(s.in.map(([k])=>[k,W[k][c]])), put=()=>{s.in.forEach(([k])=>D[k].push(i[k]));s.f(i,q).forEach((v,j)=>D[s.out[j][0]].push(v))};
    if(s.level){q=s.next(i,q);put();put()}else{const f=s.edge=='falling';D.clk.push(f?1:0,f?0:1);put();q=s.next(i,q);put()}}
  const X=62,U=24,H=38,tw=X+N*2*U+8;
  const line=(k,y)=>{const d=D[k];if((w[k]||1)>1){let o='',a=0;for(let x=1;x<=d.length;x++)if(x==d.length||d[x]!==d[a]){const l=X+a*U,e=X+x*U;o+=`<path d="M${l+3} ${y+22}L${e-3} ${y+22}L${e} ${y+12}L${e-3} ${y+2}L${l+3} ${y+2}L${l} ${y+12}Z"/><text x="${(l+e)/2}" y="${y+17}" text-anchor="middle">${d[a]}</text>`;a=x}return o}
    return `<path d="M${d.map((v,x)=>{const h=v===1?y+3:v===0?y+22:y+12;return `${X+x*U} ${h}L${X+(x+1)*U} ${h}`}).join('L')}"/>`};
  const ed=s.level?'':[...Array(N).keys()].map(c=>`<line x1="${X+(c*2+1)*U}" x2="${X+(c*2+1)*U}" y1="6" y2="${R.length*H}"/>`).join('');
  return `<h2>Timing diagram</h2><p class="cap">${s.level?'Q follows the inputs only while en = 1.':`Dashed lines are the active (${s.edge}) clock edges. Read the inputs just before each line.`}</p><div class="scroll"><svg class="wv" width="${tw}" height="${R.length*H+4}" role="img" aria-label="Timing diagram for ${esc(t.t)}">${ed}${R.map((k,r)=>`<g class="${k=='clk'?'c':s.out.some(x=>x[0]==k)?'o':'i'}"><text x="0" y="${r*H+25}">${k}</text>${line(k,r*H+8)}</g>`).join('')}</svg></div>`;
}

/* ---------- PDF pages ---------- */
const LAST=217, pagesOf=t=>t.pg.split(',').flatMap(p=>{const[a,b]=p.trim().split('–').map(Number);return Array.from({length:(b||a)-a+1},(_,i)=>a+i)});
/* five PDF pages per image file, stacked top to bottom */
const page=(n,alt)=>`<span class="pgi"><img src="pg/s${String((n-1)/5|0).padStart(2,'0')}.jpg" alt="${alt}" style="transform:translateY(-${(n-1)%5*20}%)"></span>`;
const thumbs=t=>!LAB.SHOW_PDF?'':`<h2>PDF pages for this topic</h2><div class="th">${pagesOf(t).map(n=>`<button data-pdf="${n}" aria-label="Open PDF page ${n}">${page(n,"")}<span class="no">${n}</span></button>`).join('')}</div>`;
let pg=0, big=false;
function pdf(n,focus){
  pg=Math.min(LAST,Math.max(1,n|0||1)); const a=$('#pdf'), t=byId[route()], mine=t?pagesOf(t):[], was=!a.hidden;
  a.hidden=false; document.body.classList.add('split');
  a.innerHTML=`<div class="ph"><b>PDF page</b><input id="pno" inputmode="numeric" value="${pg}" aria-label="Page number"><span>of ${LAST}</span><button id="pzoom" aria-pressed="${big}">Zoom</button><button id="pclose">Close</button></div>
   ${mine.length?`<div class="chips">${mine.map(m=>`<button data-pdf="${m}" aria-pressed="${m==pg}">${m}</button>`).join('')}</div>`:''}
   <div class="pic ${big?'big':''}" tabindex="0">${page(pg,"Handwritten notes, PDF page "+pg)}</div>
   <div class="pf"><button id="pprev" ${pg==1?'disabled':''}>← Previous</button><button id="pnext" ${pg==LAST?'disabled':''}>Next →</button></div>`;
  $('#pno').onchange=e=>pdf(parseInt(e.target.value)); $('#pclose').onclick=shut; $('#pzoom').onclick=()=>{big=!big;pdf(pg,'pzoom')};
  $('#pprev').onclick=()=>pdf(pg-1,'pprev'); $('#pnext').onclick=()=>pdf(pg+1,'pnext');
  if(focus)document.getElementById(focus)?.focus(); else if(!was)$('#pclose').focus({preventScroll:true});
}
function shut(){$('#pdf').hidden=true;document.body.classList.remove('split');$('#openpdf')?.focus({preventScroll:true})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pdf]');if(b)pdf(+b.dataset.pdf)});
addEventListener('keydown',e=>{if($('#pdf').hidden||e.target.matches('input,select'))return;if(e.key=='Escape')shut();if(e.key=='ArrowLeft')pdf(pg-1);if(e.key=='ArrowRight')pdf(pg+1)});

const eqs=t=>`<h2>Formulas</h2>${Tables.equations(t.eq)}`;
const mem=t=>`<h2>Remember</h2><ul class="k rl">${t.mem.map(e=>`<li>${rich(e)}</li>`).join('')}</ul>`;
const hl=c=>esc(c).replace(/(\/\/[^\n]*)|\b(module|endmodule|input|output|wire|reg|assign|always|initial|begin|end|if|else|case|casez|endcase|default|posedge|negedge|for|integer|localparam|parameter|generate|endgenerate|genvar)\b|\b(and|or|not|xor|xnor|nand|buf)\b/g,(m,a,b,g)=>a?`<i>${a}</i>`:b?`<b>${b}</b>`:`<u>${g}</u>`);
const WHY={s:'Structural: connect gates and smaller modules, like wiring a circuit.',d:'Dataflow: write the logic equations with assign.',b:'Behavioral: describe what it does inside always.',t:'Testbench: works with any of the three codes. Put one code and this in the same project and run.'};
function body(t){
  const b=$('#body');
  if(tab=='learn'){
    const L=LEARN[t.id], ul=a=>`<ul class="k">${a.map(x=>`<li>${rich(x)}</li>`).join('')}</ul>`;
    b.innerHTML=`<div class="cols"><div><h2>In simple words</h2><p class="lead">${rich(L.w)}</p><h2>Key points</h2>${ul(t.k)}
      <h2>How it works, step by step</h2><ol class="steps">${L.how.map(x=>`<li><span>${rich(x)}</span></li>`).join('')}</ol>${eqs(t)}
      <h2>Solved example</h2>${Tables.example(L.ex)}</div>
     <div>${thumbs(t)}${table(t)}${wave(t)}${kmaps(t)}</div></div>
     <div class="cols"><div><h2>Common mistakes</h2>${ul(L.bad).replace('"k"','"k rl no"')}</div><div>${mem(t)}</div></div><h2>Where it is used</h2><p class="lead">${esc(L.use)}</p>
     <div class="bar end"><button class="red" id="done">${isDone(t)?'Mark as not done':'Mark as done'}</button><button class="btn" id="tocode">See the code</button></div>`;
    $('#tocode').onclick=()=>$('[data-t=code]').click();
    $('#done').onclick=()=>{const was=isDone(t);mutate('topics',t.id,x=>({...x,done:!was,on:was?'':day()}));
      if(was)return body(t); const n=doneList().length;
      if(n%5==0)mixed(doneList().sort((a,b)=>(S.topics[a.id].on||'')<(S.topics[b.id].on||'')?-1:1).slice(-5),`${n} topics done. Time for a mixed round`);
      else{$('[data-t=ask]').click();$('.tabs').scrollIntoView({block:'start'})}};
  } else if(tab=='code'){
    const c=style=='t'?testbench(t):t.code[style];
    b.innerHTML=`<div class="bar"><div class="seg" role="group" aria-label="Modeling style">${[['s','Structural'],['d','Dataflow'],['b','Behavioral'],['t','Testbench']].map(([k,l])=>`<button data-s="${k}" aria-pressed="${style==k}">${l}</button>`).join('')}</div><button class="btn" id="copy">Copy</button>${PLAY?`<a class="btn" href="#playground/code/${t.id}/${style=='t'?'b':style}">Run in playground</a><a class="btn" href="#playground/try/${t.id}">Write it yourself</a>`:''}</div>
     <p>${WHY[style]}${style=='d'&&t.sim.seq&&/always/.test(c)?' The next-state logic is dataflow. The flip-flop itself still needs an always block.':''}</p><pre class="num" tabindex="0"><code>${c.replace(/\n$/,'').split('\n').map(l=>`<span>${hl(l)}\n</span>`).join('')}</code></pre>
     ${style=='t'?'':`<h2>Why it is written this way</h2><p class="lead">${rich(IDEA[t.id][style])}</p>`}
     <h2>Line by line</h2>${Tables.text('lbl',['Line','Code','What it does'],explain(t,style,c).map(x=>[x.from==x.to?x.from:`${x.from}–${x.to}`,`<code>${hl(x.code)}</code>`,rich(x.why)]))}
     <h2>Keywords and symbols in this code</h2>${Tables.text('kw',['Keyword','Meaning'],keysOf(c).map(([,n,d])=>[`<code>${esc(n)}</code>`,rich(d)]))}`;
    $$('[data-s]').forEach(x=>x.onclick=()=>{style=x.dataset.s;body(t)});
    $('#copy').onclick=async e=>{const x=e.currentTarget;try{await navigator.clipboard.writeText(c);x.textContent='Copied'}catch(_){getSelection().selectAllChildren($('pre code'));x.textContent='Selected, now copy'}setTimeout(()=>x.textContent='Copy',1800)};
  } else if(tab=='revise') b.innerHTML=`<div class="cols"><div>${eqs(t)}${mem(t)}</div><div>${table(t)}${wave(t)}${kmaps(t)}</div></div>`;
  else if(tab=='exam'){const l=EXAMS.q.filter(q=>q[1].includes(t.id)).sort((x,y)=>(y[1][0]==t.id)-(x[1][0]==t.id));
    b.innerHTML=l.length?`<p class="cap under">Asked in VIT exams, shown as printed in the paper. Tap a question to zoom.</p><div class="qs">${l.map(q=>exam(q,t.id)).join('')}</div><div class="bar end"><a class="btn" href="#exams">All exam questions</a></div>`:`<p class="empty">No question on this topic in the papers so far.</p><div class="bar end"><a class="btn" href="#exams">All exam questions</a></div>`}
  else {b.innerHTML=`<div class="qs">${t.qa.map((q,i)=>card(t,i)).join('')}</div>`}
  mark(t);
}

/* ---------- interview questions ---------- */
const open=new Set();
function card(t,i,name){const[q,a,r]=t.qa[i],k=t.id+'.'+i,m=cards(t)[i],o=open.has(k);
  return `<article class="q" id="q-${k.replace('.','-')}"><div class="qt"><h3>${esc(q)}</h3><p class="meta">${name?`<a href="#${t.id}" data-tab="learn">${esc(t.t)}</a>`:''}${r?'<span>Common in interviews</span>':''}${m?`<span class="${m}">${m=='ok'?'You knew this':'Revise again'}</span>`:''}</p></div>
   ${o?`<div class="ansb"><p class="ans">${esc(a)}</p><div class="row"><button class="btn" data-q="${k}" data-m="ok">Got it</button><button class="btn" data-q="${k}" data-m="again">Revise again</button></div></div>`:`<button class="btn" data-q="${k}">Show answer</button>`}</article>`}
main.addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(!b)return;const[id,i]=b.dataset.q.split('.'),t=byId[id];
  if(b.dataset.m){const m=b.dataset.m;mutate('topics',id,x=>({...x,cards:{...x.cards,[i]:m}}));open.delete(b.dataset.q)}else open.add(b.dataset.q);
  const el=b.closest('.q');el.outerHTML=card(t,+i,!byId[route()]);$(`#q-${id}-${i} button`)?.focus({preventScroll:true})});
let qf='all';
function interview(){
  document.title='Interview questions · Digital Logic Lab';
  const all=TOPICS.flatMap(t=>t.qa.map((q,i)=>[t,i])), F={all:()=>1,often:([t,i])=>t.qa[i][2],again:([t,i])=>cards(t)[i]=='again',...Object.fromEntries(Object.keys(UNITS).map(u=>[u,([t])=>t.u==u]))};
  const l=all.filter(F[qf]);
  main.innerHTML=`<section class="hero"><div class="wrap"><h1>Interview questions</h1><p>Say your answer aloud first, then check it.</p></div></section><section class="wrap"><div class="bar"><label for="qf">Show</label><select id="qf">${[['all','All questions'],['often','Common in interviews'],['again','Marked "Revise again"'],...Object.entries(UNITS)].map(([k,v])=>`<option value="${k}" ${qf==k?'selected':''}>${esc(v)}</option>`).join('')}</select><span>${l.length} questions</span></div>
   <div class="qs">${l.map(([t,i])=>card(t,i,1)).join('')||'<p class="empty">Nothing marked yet.</p>'}</div></section>`;
  $('#qf').onchange=e=>{qf=e.target.value;interview()};
}
/* ---------- previous-year exam questions ---------- */
const xname=k=>byId[k]?byId[k].t:EXAMS.extra[k], xopen=new Set();
const xwave=(n,S)=>{const X=66,U=44,H=38,k=Object.keys(S);return `<div class="scroll"><svg class="wv" width="${X+n*U+8}" height="${k.length*H+4}" role="img" aria-label="Input waves: ${k.join(', ')}">${k.map((s,r)=>{const[v0,...ch]=S[s],y=r*H+8,h=v=>v?y+3:y+22;let v=v0,p=`M${X} ${h(v)}`;for(const c of ch){p+=`L${X+c*U} ${h(v)}`;v^=1;p+=`L${X+c*U} ${h(v)}`}return `<g class="${s=='clk'?'c':'i'}"><text x="0" y="${r*H+25}">${s}</text><path d="${p}L${X+n*U} ${h(v)}"/></g>`}).join('')}</svg></div>`};
const xdata=b=>b.map(x=>x[0]=='c'?`<pre class="num" tabindex="0"><code>${x[1].split('\n').map(l=>`<span>${hl(l)}\n</span>`).join('')}</code></pre>`:x[0]=='e'?`<ul class="xe">${x[1].map(l=>`<li>${rich(l)}</li>`).join('')}</ul>`:x[0]=='w'?xwave(x[1],x[2]):x[2].every(r=>r.every(c=>c.length<9))||x[1].length>5?Tables.values({head:x[1],rows:x[2],label:'Question data'}):Tables.text('xt',x[1].map(esc),x[2].map(r=>r.map(rich)))).join('');
/* the question as printed: one picture per paper, moved so that only this question shows */
const xshot=(q)=>{const[f,sw,sh,y,w,h]=q[8];return `<button class="shot" aria-expanded="false" aria-label="Question as printed in the paper. Press to zoom."><span style="aspect-ratio:${w}/${h}"><img loading="lazy" decoding="async" src="papers/${f}.webp" width="${sw}" height="${sh}" style="width:${sw/w*100}%;top:${-y/h*100}%" alt="${esc(q[2])}"></span></button>`};
function exam(q,here){const[id,tags,text,data,ans,paper,no,marks,pic]=q,o=xopen.has(id);
  return `<article class="q xq" id="x-${id}"><div class="qt">${pic?`<h3 class="xh">${esc(paper)}, Q${esc(no)}</h3>${xshot(q)}${pic[6]?`<p class="cap">Data for this question, written clearly:</p>${xdata(data)}`:''}`:`<h3 class="xh">${esc(paper)}, Q${esc(no)}</h3><p class="xt">${rich(text)}</p>${xdata(data)}`}<p class="meta"><span>${esc(marks)} marks</span>${tags.filter(k=>k!=here).map(k=>byId[k]?`<a href="#${k}" data-tab="exam">${esc(xname(k))}</a>`:`<a href="#exams/${k}">${esc(xname(k))}</a>`).join('')}</p>
   ${!ans?'':o?`<div class="ansb"><p class="ans">${rich(ans)}</p></div>`:`<button class="btn" data-x="${id}" data-here="${here||''}">Show answer</button>`}</div></article>`}
main.addEventListener('click',e=>{const s=e.target.closest('.shot');if(s)s.setAttribute('aria-expanded',s.classList.toggle('zoom'))});
main.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;const id=+b.dataset.x;xopen.add(id);b.closest('.q').outerHTML=exam(EXAMS.q.find(q=>q[0]==id),b.dataset.here)});
let xterm='', xans=false;
function exams(){
  document.title='Exam questions · Digital Logic Lab';
  const pick=route().split('/')[1]||'', order=[...TOPICS.map(t=>t.id),...Object.keys(EXAMS.extra)], used=order.filter(k=>EXAMS.q.some(q=>q[1].includes(k)));
  const opt=l=>l.map(k=>`<option value="${k}" ${k==pick?'selected':''}>${esc(xname(k))} (${EXAMS.q.filter(q=>q[1].includes(k)).length})</option>`).join('');
  main.innerHTML=`<section class="hero"><div class="wrap"><h1>Exam questions</h1><p>${EXAMS.q.length} questions from ${new Set(EXAMS.q.map(q=>q[5])).size} VIT papers of BECE102L and BEEE206L, sorted by topic. ${EXAMS.q.filter(q=>q[4]).length} have an answer.</p></div></section>
  <section class="wrap"><div class="bar"><label for="xt">Topic</label><select id="xt"><option value="">All topics</option><optgroup label="Topics on this site">${opt(used.filter(k=>byId[k]))}</optgroup><optgroup label="More exam topics">${opt(used.filter(k=>!byId[k]))}</optgroup></select></div>
  <div class="bar"><input id="search" type="search" placeholder="Search questions" aria-label="Search questions" value="${esc(xterm)}"><button class="btn" id="xa" aria-pressed="${xans}">Only with answer</button><span id="xn" role="status"></span></div>
  <p class="cap">Questions are shown as printed in the paper. Tap a question to zoom. Answers come from the paper's own key, with mistakes corrected.</p><div id="xl"></div></section>`;
  const list=()=>{const w=xterm.trim().toLowerCase(), f=EXAMS.q.filter(q=>(!pick||q[1].includes(pick))&&(!xans||q[4])&&(!w||(q[2]+' '+JSON.stringify(q[3])+' '+q[4]+' '+q[5]+' '+q[1].map(xname).join(' ')).toLowerCase().includes(w)));
    $('#xn').textContent=f.length+(f.length==1?' question':' questions');
    $('#xl').innerHTML=!f.length?'<p class="empty">No question matches.</p>':(pick?[pick]:order).map(k=>{const l=pick?f:f.filter(q=>q[1][0]==k);return l.length?`<h2>${byId[k]?`<a href="#${k}" data-tab="learn">${esc(xname(k))}</a>`:esc(xname(k))} <small>${l.length}</small></h2><div class="qs">${l.map(q=>exam(q,k)).join('')}</div>`:''}).join('')};
  $('#xt').onchange=e=>location.hash='exams'+(e.target.value?'/'+e.target.value:'');
  $('#search').oninput=e=>{xterm=e.target.value;list()};
  $('#xa').onclick=e=>{xans=!xans;e.currentTarget.setAttribute('aria-pressed',xans);list()};
  list();
}
let mix=null;
function mixed(from,title){
  const src=from||(doneList().length>=2?doneList():TOPICS.slice(0,5)), l=src.flatMap(t=>t.qa.map((q,i)=>[t,i]));
  for(let i=l.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]]}
  l.forEach(([t,i])=>open.delete(t.id+'.'+i)); mix={l:l.slice(0,8),title:title||'Mixed round',src:from?'the last 5 topics':doneList().length>=2?'topics you have done':'the first 5 topics'};
  if(route()=='mixed')showMix();else location.hash='mixed';
}
function showMix(){if(!mix)return mixed();document.title='Mixed round · Digital Logic Lab';
  main.innerHTML=`<section class="hero"><div class="wrap"><h1>${esc(mix.title)}</h1><p>${mix.l.length} questions from ${mix.src}.</p></div></section><section class="wrap"><div class="qs">${mix.l.map(([t,i])=>card(t,i,1)).join('')}</div><div class="bar end"><button class="btn" id="re">New round</button><a class="btn" href="#">All topics</a></div></section>`;
  $('#re').onclick=()=>mixed()}

/* ---------- routing ---------- */
function route(){return decodeURIComponent(location.hash.slice(1))}
function render(){const r=route();if(PLAY&&/^playground(\/|$)/.test(r)){if($('#pdf')&&!$('#pdf').hidden)shut();return Playground.open(main,r)}if(PLAY)Playground.close();byId[r]?topic(byId[r]):r=='interview'?interview():/^exams(\/|$)/.test(r)?exams():r=='progress'?progress():r=='mixed'?showMix():home()}
function refresh(){const r=route();if(!r){if(document.activeElement?.id!='search')home()}else if(r=='progress')progress();else if(byId[r]&&tab!='code')body(byId[r])}
document.addEventListener('click',e=>{const a=e.target.closest('a[data-tab]');if(a){tab=a.dataset.tab;if(a.getAttribute('href')=='#'+route())render()}
  const h=e.target.closest('a[href="#"]');if(h){e.preventDefault();if(route())location.hash='';else scrollTo(0,0)}});
addEventListener('hashchange',()=>{render();scrollTo(0,0)});
render();
}
