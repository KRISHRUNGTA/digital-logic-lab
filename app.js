{
const $=(q,e=document)=>e.querySelector(q), $$=(q,e=document)=>[...e.querySelectorAll(q)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rich=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
const UNITS={2:'Combinational logic',3:'Sequential logic',4:'Registers and counters',5:'Memory, programmable logic and codes'};
const byId=Object.fromEntries(TOPICS.map(t=>[t.id,t]));
const GOAL=3600, main=$('#main');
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

/* ---------- one-hour session ---------- */
let run=0; const base=()=>S.days[day()]?.sec||0, spent=()=>base()+(run?(Date.now()-run)/1000:0);
function bank(){if(!run)return;const d=(Date.now()-run)/1000;run=Date.now();if(d>=1)mutate('days',day(),x=>({...x,sec:Math.round((x.sec||0)+d)}))}
function toggle(){if(run){bank();run=0;Account.soon()}else run=Date.now();tick();if(!route())home()}
setInterval(()=>{if(run&&(Date.now()-run)>30000)bank();tick()},500);
addEventListener('visibilitychange',()=>document.hidden&&bank());addEventListener('pagehide',bank);
const SEG=[126,48,109,121,51,91,95,112,127,123];
const POLY=['12,4 48,4 43,11 17,11','51,7 51,47 44,42 44,15','51,53 51,93 44,85 44,58','12,96 48,96 43,89 17,89','9,53 9,93 16,85 16,58','9,7 9,47 16,42 16,15','14,50 19,46 41,46 46,50 41,54 19,54'];
const digit=v=>`<svg viewBox="0 0 60 100" aria-hidden="true">${POLY.map((p,i)=>`<polygon points="${p}" class="${v>>(6-i)&1?'on':''}"/>`).join('')}</svg>`;
let shown='';
function tick(){
  const left=Math.max(0,Math.ceil(GOAL-spent())), m=String(left/60|0).padStart(2,'0'), s=String(left%60).padStart(2,'0');
  $('#mini').textContent=m+':'+s; $('#play').textContent=run?'Pause':'Start'; $('#play').setAttribute('aria-label',(run?'Pause':'Start')+' today\'s session');
  const c=$('#clock'); if(c&&shown!==m+s+!!run+c.dataset.n){shown=m+s+!!run+c.dataset.n;c.innerHTML=[...m].map(x=>digit(SEG[x])).join('')+'<i></i>'+[...s].map(x=>digit(SEG[x])).join('');c.setAttribute('aria-label',`${m} minutes ${s} seconds left`);
    $('#go').textContent=run?'Pause session':spent()>5?(left?'Continue session':'Keep going'):'Start 1-hour session';
    $('#left').textContent=left?`${Math.ceil(left/60)} min left today`:'Today\'s hour is complete'}
}

/* ---------- time on the website: counted while the page is visible and in use ---------- */
let used=Date.now(), beat=Date.now(), idle=0;
for(const e of['pointerdown','pointermove','keydown','scroll','touchstart'])addEventListener(e,()=>used=Date.now(),{passive:true});
function bankSite(){const n=Date.now(),d=Math.min(30,(n-beat)/1000);beat=n;if(!document.hidden&&(run||n-used<180000))idle+=d;if(idle>=30){const a=idle;idle=0;mutate('days',day(),x=>({...x,site:Math.round((x.site||0)+a)}))}}
setInterval(bankSite,10000);
const siteSec=k=>(S.days[k]?.site||0)+(k==day()?idle:0);
const dur=s=>{const m=Math.round(s/60);return m<60?m+' min':(m/60|0)+' h'+(m%60?' '+m%60+' min':'')};

/* ---------- my progress ---------- */
const PERKS=[['Same progress everywhere','Start on the laptop, continue on the phone.'],['Your history','See what you studied on each day and which topics are done.'],['Time spent','Time on the website and in your one-hour sessions, day by day.'],['Your weak questions','Everything you marked "Revise again" is kept in one list.']];
const perks=()=>`<div class="perks">${PERKS.map(([a,b])=>`<div><b>${a}</b><p>${b}</p></div>`).join('')}</div>`;
function progress(){
  document.title='My progress · Digital Logic Lab';
  const keys=[...new Set([...Object.keys(S.days),...Object.values(S.topics).flatMap(t=>[t.on,t.seen])])].filter(k=>/^\d{4}-/.test(k||'')).sort().reverse();
  const on=k=>siteSec(k)>=300||(S.days[k]?.sec||0)>=60||Object.values(S.topics).some(t=>t.done&&t.on==k);
  let streak=0;for(let i=on(day())?0:1;on(day(i));i++)streak++;
  const total=f=>Object.keys(S.days).reduce((a,k)=>a+f(k),0)+0, weak=TOPICS.flatMap(t=>Object.values(cards(t))).filter(m=>m=='again').length;
  const nice=k=>{const[y,m,d]=k.split('-').map(Number);return k==day()?'Today':new Date(y,m-1,d).toLocaleDateString('en',{weekday:'short',day:'numeric',month:'short'})};
  const last=Array.from({length:14},(_,i)=>day(13-i)), top=Math.max(3600,...last.map(siteSec));
  const names=l=>l.map(t=>`<a href="#${t.id}" data-tab="learn">${esc(t.t)}</a>`).join(', ');
  main.innerHTML=`<section class="hero"><div class="wrap"><h1>${Account.name?esc(Account.name.split(' ')[0])+', here is your progress':'My progress'}</h1>
    <div class="figs"><div><b>${doneList().length}<small> / ${TOPICS.length}</small></b>topics done</div><div><b>${dur(total(siteSec))}</b>on the website</div><div><b>${dur(total(k=>S.days[k]?.sec||0))}</b>in study sessions</div><div><b>${streak}</b>${streak==1?'day':'days'} in a row</div></div></div></section>
  <section class="wrap">${Account.canLogin?`<div class="join"><h2>Log in to keep this</h2><p>Right now your progress lives only in this browser.</p>${perks()}<button class="red" data-login>Log in or sign up</button></div>`:''}
   <div class="cols"><div><h2>Last 14 days</h2><div class="fort" role="img" aria-label="Minutes on the website, last 14 days">${last.map(k=>`<div title="${nice(k)}: ${dur(siteSec(k))}"><i><u style="height:${siteSec(k)/top*100}%"></u></i>${+k.slice(8)}</div>`).join('')}</div><p class="cap">Time on the website. Full height = ${dur(top)}.</p>
     ${weak?`<p><a class="btn" href="#interview" id="weak">${weak} question${weak>1?'s':''} to revise again</a></p>`:''}</div>
    <div><h2>By unit</h2>${Object.entries(UNITS).map(([u,l])=>{const a=TOPICS.filter(t=>t.u==u),d=a.filter(isDone).length;return `<div class="unit"><span>${l}</span><span>${d} of ${a.length}</span><i><u style="width:${d/a.length*100}%"></u></i></div>`}).join('')}</div></div>
   <h2>History</h2>${keys.length?`<ul class="hist">${keys.slice(0,60).map(k=>{const d=TOPICS.filter(t=>isDone(t)&&S.topics[t.id].on==k),o=TOPICS.filter(t=>S.topics[t.id]?.seen==k&&!d.includes(t));return `<li><b>${nice(k)}</b><div>${dur(siteSec(k))} on the website, ${dur(S.days[k]?.sec||0)} in sessions${d.length?`<p>Done: ${names(d)}</p>`:''}${o.length?`<p>Last opened: ${names(o)}</p>`:''}</div></li>`}).join('')}</ul>`:'<p class="empty">Nothing yet. Open a topic and your history starts here.</p>'}</section>`;
  $('#weak')?.addEventListener('click',()=>qf='again');
}
document.addEventListener('click',e=>{if(e.target.closest('[data-login]'))Account.open()});

/* ---------- home ---------- */
let filter='all', term='';
function home(){
  document.title='Digital Logic Lab';
  const n=nextTopic(), d=doneList().length, week=[6,5,4,3,2,1,0].map(k=>{const dt=new Date();dt.setDate(dt.getDate()-k);return[dt.toLocaleDateString('en',{weekday:'short'}),Math.min(1,(k?S.days[day(k)]?.sec||0:spent())/GOAL),k]});
  main.innerHTML=`<section class="hero"><div class="wrap two">
    <div><h1>Digital Logic Lab</h1><p>Digital System Design and Verilog, made for second-semester students. Pick any topic from half adder to Hamming code. Learn it, write it in three Verilog styles, revise it or practise interview questions.</p>
      ${n?`<a class="next" href="#${n.id}" data-tab="learn"><small>${d?'Next topic':'Start here'}</small><b>${esc(n.t)}</b></a>`:'<p><b>All topics done.</b> Use Revise and Interview to stay sharp.</p>'}</div>
    <div class="panel"><div id="clock" role="timer" data-n="${Date.now()}"></div><div class="row"><button id="go" class="red"></button><span id="left"></span></div>
      <div class="week" aria-label="Study time, last 7 days">${week.map(([l,p,k])=>`<div title="${Math.round(p*60)} min"><i><u style="height:${p*100}%"></u></i>${k?l:'Today'}</div>`).join('')}</div></div>
  </div></section>
  ${Account.canLogin?`<section class="wrap"><div class="join"><h2>Log in and keep your progress</h2>${perks()}<button class="red" data-login>Log in or sign up</button></div></section>`:''}
  <section class="wrap list"><div class="bar"><h2><span id="cnt">${d}</span> of ${TOPICS.length} topics done</h2>
    <a class="btn" href="#interview">All interview questions</a>${LAB.SHOW_PDF?'<button class="btn" data-pdf="1">Whole PDF</button>':''}<button class="btn" id="mix">Mixed round</button></div>
    <div class="bar"><input id="search" type="search" placeholder="Search topics" aria-label="Search topics" value="${esc(term)}">
    <div class="seg" role="group" aria-label="Filter">${[['all','All'],['todo','To do'],['done','Done'],['weak','Revise again']].map(([k,l])=>`<button data-f="${k}" aria-pressed="${filter==k}">${l}</button>`).join('')}</div></div>
    <div id="topics"></div></section>`;
  $('#go').onclick=toggle; $('#mix').onclick=()=>mixed();
  $('#search').oninput=e=>{term=e.target.value;listTopics()};
  $$('[data-f]').forEach(b=>b.onclick=()=>{filter=b.dataset.f;$$('[data-f]').forEach(x=>x.setAttribute('aria-pressed',x==b));listTopics()});
  listTopics(); shown='';tick();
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
const TABS=[['learn','Learn'],['code','Code'],['revise','Revise'],['ask','Interview']];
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
  const again=id=>{sim(t);document.getElementById(id)?.focus({preventScroll:true})};
  $$('[data-k]',$('#sim')).forEach(b=>b.onclick=()=>{I[b.dataset.k]^=1<<b.dataset.b;if(s.level)st=s.next(I,st);again(b.id)});
  if($('#clk'))$('#clk').onclick=()=>{st=s.next(I,st);again('clk')};
  if($('#rst'))$('#rst').onclick=()=>{st=s.s0;again('rst')};
}
function table(t){
  let h,r; const s=t.sim, n=s.in.reduce((a,x)=>a+x[1],0);
  if(t.tt)({h,r}=t.tt); else if(!s.seq&&n<=4){
    h=[...s.in,...s.out].map(x=>x[0]);r=[];
    for(let v=0;v<1<<n;v++){let x=v;const i={};for(const[k,w]of[...s.in].reverse()){i[k]=x&((1<<w)-1);x>>=w}if(s.ok&&!s.ok(i))continue;const o=s.f(i);r.push([...s.in.map(([k,w])=>i[k].toString(2).padStart(w,0)),...s.out.map(([,w],j)=>o[j].toString(2).padStart(w,0))])}
  } else return '';
  const cut=t.tt?h.length:s.in.length;
  return `<h2>${s.seq?'State table':'Truth table'}</h2><div class="scroll"><table><thead><tr>${h.map((x,i)=>`<th class="${i==cut?'out':''}">${esc(x)}</th>`).join('')}</tr></thead><tbody>${r.map(a=>`<tr>${a.map((x,i)=>`<td class="${i>=cut?'out':''}">${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
/* K-maps and timing diagrams are worked out from the same model as the live circuit */
function kmaps(t){
  const s=t.sim, n=s.in.reduce((a,x)=>a+x[1],0); if(s.seq||n<2||n>4||['decoder','demux'].includes(t.id))return '';
  const G={1:['0','1'],2:['00','01','11','10']}, rb=n>>1, cb=n-rb, names=s.in.flatMap(([k,w])=>w>1?[...Array(w).keys()].reverse().map(b=>k+b):[k]);
  const at=v=>{let x=v;const i={};for(const[k,w]of[...s.in].reverse()){i[k]=x&((1<<w)-1);x>>=w}return s.ok&&!s.ok(i)?null:s.f(i)};
  return `<h2>K-map${s.out.length+s.out[0][1]>2?'s':''}</h2><p class="cap">Small number = minterm.${s.ok?' X = don\'t care.':''} Group the 1s in 1, 2, 4 or 8 to get the formulas.</p><div class="kms">${s.out.flatMap(([k,w],j)=>[...Array(w).keys()].reverse().map(b=>`<div class="scroll"><table class="km"><caption>${s.seg?'segment '+'gfedcba'[b]:k+(w>1?b:'')}</caption><tr><th>${names.slice(0,rb).join('')} \\ ${names.slice(rb).join('')}</th>${G[cb].map(c=>`<th>${c}</th>`).join('')}</tr>${G[rb].map(r=>`<tr><th>${r}</th>${G[cb].map(c=>{const m=parseInt(r+c,2),o=at(m),v=o?(o[j]>>b)&1:'X';return `<td class="${v===1?'one':''}">${v}<sub>${m}</sub></td>`}).join('')}</tr>`).join('')}</table></div>`)).join('')}</div>`;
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

const eqs=t=>`<h2>Formulas</h2><div class="eq">${t.eq.map(e=>`<div>${esc(e)}</div>`).join('')}</div>`;
const mem=t=>`<h2>Remember</h2><ul class="k">${t.mem.map(e=>`<li>${rich(e)}</li>`).join('')}</ul>`;
const hl=c=>esc(c).replace(/(\/\/[^\n]*)|\b(module|endmodule|input|output|wire|reg|assign|always|initial|begin|end|if|else|case|casez|endcase|default|posedge|negedge|for|integer|localparam|parameter|generate|endgenerate|genvar)\b|\b(and|or|not|xor|xnor|nand|buf)\b/g,(m,a,b,g)=>a?`<i>${a}</i>`:b?`<b>${b}</b>`:`<u>${g}</u>`);
const WHY={s:'Structural: connect gates and smaller modules, like wiring a circuit.',d:'Dataflow: write the logic equations with assign.',b:'Behavioral: describe what it does inside always.',t:'Testbench: works with any of the three codes. Put one code and this in the same project and run.'};
function body(t){
  const b=$('#body');
  if(tab=='learn'){
    const L=LEARN[t.id], ul=a=>`<ul class="k">${a.map(x=>`<li>${rich(x)}</li>`).join('')}</ul>`;
    b.innerHTML=`<div class="cols"><div><h2>In simple words</h2><p class="lead">${rich(L.w)}</p><h2>Key points</h2>${ul(t.k)}
      <h2>How it works, step by step</h2><ol class="k">${L.how.map(x=>`<li>${rich(x)}</li>`).join('')}</ol>${eqs(t)}
      <h2>Solved example</h2><div class="ex"><b>${esc(L.ex[0])}</b><ol>${L.ex.slice(1).map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div></div>
     <div>${thumbs(t)}${table(t)}${wave(t)}${kmaps(t)}</div></div>
     <div class="cols"><div><h2>Common mistakes</h2>${ul(L.bad)}</div><div>${mem(t)}</div></div><h2>Where it is used</h2><p class="lead">${esc(L.use)}</p>
     <div class="bar end"><button class="red" id="done">${isDone(t)?'Mark as not done':'Mark as done'}</button><button class="btn" id="tocode">See the code</button></div>`;
    $('#tocode').onclick=()=>$('[data-t=code]').click();
    $('#done').onclick=()=>{const was=isDone(t);mutate('topics',t.id,x=>({...x,done:!was,on:was?'':day()}));
      if(was)return body(t); const n=doneList().length;
      if(n%5==0)mixed(doneList().sort((a,b)=>(S.topics[a.id].on||'')<(S.topics[b.id].on||'')?-1:1).slice(-5),`${n} topics done. Time for a mixed round`);
      else{$('[data-t=ask]').click();$('.tabs').scrollIntoView({block:'start'})}};
  } else if(tab=='code'){
    const c=style=='t'?testbench(t):t.code[style];
    b.innerHTML=`<div class="bar"><div class="seg" role="group" aria-label="Modeling style">${[['s','Structural'],['d','Dataflow'],['b','Behavioral'],['t','Testbench']].map(([k,l])=>`<button data-s="${k}" aria-pressed="${style==k}">${l}</button>`).join('')}</div><button class="btn" id="copy">Copy</button></div>
     <p>${WHY[style]}${style=='d'&&t.sim.seq&&/always/.test(c)?' The next-state logic is dataflow. The flip-flop itself still needs an always block.':''}</p><pre class="num" tabindex="0"><code>${c.replace(/\n$/,'').split('\n').map(l=>`<span>${hl(l)}\n</span>`).join('')}</code></pre>
     ${style=='t'?'':`<h2>Why it is written this way</h2><p class="lead">${rich(IDEA[t.id][style])}</p>`}
     <h2>Line by line</h2><ol class="lines">${explain(t,style,c).map(x=>`<li><div><small>${x.from==x.to?'Line '+x.from:`Lines ${x.from}–${x.to}`}</small><code>${hl(x.code)}</code></div><p>${rich(x.why)}</p></li>`).join('')}</ol>
     <h2>Keywords and symbols in this code</h2><dl class="keys">${keysOf(c).map(([,n,d])=>`<div><dt>${esc(n)}</dt><dd>${rich(d)}</dd></div>`).join('')}</dl>`;
    $$('[data-s]').forEach(x=>x.onclick=()=>{style=x.dataset.s;body(t)});
    $('#copy').onclick=async e=>{const x=e.currentTarget;try{await navigator.clipboard.writeText(c);x.textContent='Copied'}catch(_){getSelection().selectAllChildren($('pre code'));x.textContent='Selected, now copy'}setTimeout(()=>x.textContent='Copy',1800)};
  } else if(tab=='revise') b.innerHTML=`<div class="cols"><div>${eqs(t)}${mem(t)}</div><div>${table(t)}${wave(t)}</div></div>`;
  else {b.innerHTML=`<div class="qs">${t.qa.map((q,i)=>card(t,i)).join('')}</div>`}
}

/* ---------- interview questions ---------- */
const open=new Set();
function card(t,i,name){const[q,a,r]=t.qa[i],k=t.id+'.'+i,m=cards(t)[i],o=open.has(k);
  return `<article class="q" id="q-${k.replace('.','-')}"><h3>${esc(q)}</h3><p class="meta">${name?`<a href="#${t.id}" data-tab="learn">${esc(t.t)}</a>`:''}${r?'<span>Common in interviews</span>':''}${m?`<span>${m=='ok'?'You knew this':'Revise again'}</span>`:''}</p>
   ${o?`<p class="ans">${esc(a)}</p><div class="row"><button class="btn" data-q="${k}" data-m="ok">Got it</button><button class="btn" data-q="${k}" data-m="again">Revise again</button></div>`:`<button class="btn" data-q="${k}">Show answer</button>`}</article>`}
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
function render(){const r=route();byId[r]?topic(byId[r]):r=='interview'?interview():r=='progress'?progress():r=='mixed'?showMix():home();tick()}
function refresh(){const r=route();if(!r){if(document.activeElement?.id!='search')home()}else if(r=='progress')progress();else if(byId[r]&&tab!='code')body(byId[r])}
document.addEventListener('click',e=>{const a=e.target.closest('a[data-tab]');if(a){tab=a.dataset.tab;if(a.getAttribute('href')=='#'+route())render()}
  const h=e.target.closest('a[href="#"]');if(h){e.preventDefault();if(route())location.hash='';else scrollTo(0,0)}});
addEventListener('hashchange',()=>{render();scrollTo(0,0)});
$('#play').onclick=toggle;
render();
}
