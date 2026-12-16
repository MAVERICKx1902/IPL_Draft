const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let sent=0,seen=0;let db,by,auth=JSON.parse(sessionStorage.room||'null'),g,last='',pending=false,offset=0,timer,query='',club='',role='',filterMode='',lastSeq
const money=n=>n>=100?'₹'+(n/100).toFixed(2).replace(/\.00$/,'')+' Cr':'₹'+n+' L'
const pic=(id,lazy=false)=>'<img '+(lazy?'loading="lazy"':'')+' src="/Deck/'+by[id].file+'?v=2" alt="'+esc(by[id].name)+'">'
function notice(msg){clearTimeout(timer);$('#toast').classList.remove('sold');motion($('#toast'),[{opacity:0,translate:'0 -16px'},{opacity:1,translate:'0 0'}],330);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',3500)}
function dialog(h){$('dialog section').innerHTML=h;if(!modal.open)modal.showModal()}
const icons={
 player:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a6 6 0 016-6h4a6 6 0 016 6v2"/>',
 cards:'<rect x="9" y="4" width="13" height="17" rx="2"/><path d="M6 18l-4-1L5 2l10 2M13 9h5m-5 4h4"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 116 0c0 2-3 2-3 5m0 3v.1"/>',
 purse:'<path d="M20 8V5H5a3 3 0 100 6h17v9H5a3 3 0 01-3-3V8m16 7h-3"/>',
 cup:'<path d="M7 3h10v6c0 8-10 8-10 0zm0 2H2q0 7 6 7m9-7h5q0 7-6 7m-4 2v6m-5 1h10"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',
 door:'<path d="M14 4h7v16h-7M3 12h13m-5-5 5 5-5 5"/>',
 cpu:'<rect x="5" y="5" width="14" height="14" rx="3"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
 left:'<path d="m15 5-7 7 7 7"/>', right:'<path d="m9 5 7 7-7 7"/>'
}
function ico(k){return '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" fill="none">'+icons[k]+'</svg>'}
const features=['208','119','227','152','262','132','67','6','261','92']
let feature=0
function fanCards(){
 const id=n=>features[(feature+n+features.length)%features.length]
 return pic(id(-1))+pic(id(1))+pic(id(0))+'<div class="orbit" aria-hidden="true"></div>'
}
function featureLabel(){
 let p=by[features[feature]]
 return '<b>'+esc(p.name)+'</b><small>'+p.team+' &nbsp; / &nbsp; '+p.role+' &nbsp; / &nbsp; '+p.ovr+' OVR</small>'
}
function slide(n){
 feature=(feature+n+features.length)%features.length
 const fan=$('.fan')
 fan.innerHTML=fanCards()
 $('#featureName').innerHTML=featureLabel()
 fan.querySelectorAll('img').forEach((img,i)=>motion(img,[{opacity:.1,translate:(n*24)+'px 0'},{opacity:1,translate:'0 0'}],320,35*i))
}
function home(){if(auth){help();return}let code=new URLSearchParams(location.search).get('room')||''
main.innerHTML=`<div class="hero"><section><span class="tag">IPL 2027 <span>Live auction</span></span><h1><span><b>Own the</b></span><span><b><em>auction.</em></b></span></h1><p>Outbid your rival. Build your XI. Win the T20.</p><div class="entry"><label for="name">Manager name</label><div class="username">${ico('player')}<input id="name" maxlength="20" placeholder="Enter your name" value="${esc(localStorage.manager||'')}"></div><button class="primary solo" onclick="solo()">${ico('cpu')}Play vs Computer <span>→</span></button><div class="row"><button onclick="enter('create')">${ico('plus')}Create room</button><button onclick="join()">${ico('door')}Join room</button></div></div></section>
<section class="showcase" aria-label="Featured players"><div class="fan">${fanCards()}</div><div class="carousel"><button aria-label="Previous player" onclick="slide(-1)">${ico('left')}</button><button id="featureName" aria-live="polite" onclick="detail(features[feature])">${featureLabel()}</button><button aria-label="Next player" onclick="slide(1)">${ico('right')}</button></div></section></div>
<div class="facts">${[['purse','₹130 Cr','Starting purse'],['player','11','Players per side'],['cup','10','Franchises'],['cards',db.length,'Player cards']].map(([icon,num,label])=>'<div>'+ico(icon)+'<div><b>'+num+'</b><small>'+label+'</small></div></div>').join('')}</div>`
fanIntro();if(code)join(code);else if(new URLSearchParams(location.search).has('solo'))solo()}
function solo(){
 dialog(`<div class="duel"><span class="tag">Single player</span><h2>Play vs Computer</h2><p>Take on Coach AI in a 40-player auction. You each get ₹130 crore to build an XI. After the toss, play a simulated T20 match.</p><label for="soloName">Manager name</label><input id="soloName" maxlength="20" placeholder="Your name" value="${esc($('#name').value)}"><button class="primary solo" onclick="startSolo(true)">Start auction now <span>→</span></button><button class="solo" onclick="startSolo(false)">Nominate players first <span>+</span></button><p class="minor gap">Nominate up to three favourites to guarantee they appear. Coach AI can bid on them too.</p><p id="err"></p></div>`)
}
async function startSolo(quick){
 $('#name').value=$('#soloName').value
 document.querySelectorAll('.duel button').forEach(b=>b.disabled=true)
 await enter('create',true,quick)
 document.querySelectorAll('.duel button').forEach(b=>b.disabled=false)
}
function join(code=''){dialog('<h2>Join a room</h2><label>Manager name</label><input id="jn" maxlength="20" value="'+esc($('#name').value)+'"><label class="gap">Six-character code</label><input id="code" maxlength="6" value="'+esc(code)+'"><button class="primary gap" onclick="enter(\'join\')">Join auction →</button><p id="err"></p>')}
async function request(body){let r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),data=await r.json();if(data.error)throw Error(data.error);return data}
async function enter(type,bot=false,quick=false){let name=$(type==='join'?'#jn':'#name').value.trim()||'Manager';localStorage.manager=name
try{auth=await request({type,name,bot,code:$('#code')?.value.trim().toUpperCase()});sessionStorage.room=JSON.stringify(auth);modal.close();history.replaceState(null,'','/');await refresh(quick?'ready':'state')}catch(e){if($('#err'))$('#err').textContent=e.message;else notice(e.message)}}
function leave(force=false){if(!force&&!confirm('Exit this room? Your seat cannot be reclaimed after leaving.'))return;auth=null;g=null;last='';sessionStorage.removeItem('room');modal.close();$('#exit').hidden=true;home()}
async function refresh(type='state',args={}){
 if(!auth||pending&&type==='state')return
 let token=auth.token,serial=++sent
 if(type!=='state')pending=true
 try{
 let s=await request({...auth,type,seq:g?.seq,...args})
 if(auth?.token!==token||serial<seen||s.seq<(g?.seq||0))return;seen=serial
 offset=s.now-Date.now();delete s.now
 let key=JSON.stringify(s);if(key===last)return
 if(g?.phase!==s.phase){window.scrollTo(0,0);modal.close();query=club=role=''}
 if(g?.seq!==s.seq&&s.log?.length&&s.phase!=='lobby'){let a=s.log[0];notice(by[a.id].name+(a.who<0?' went unsold':' → '+s.teams[a.who].name+' · '+money(a.cost)))}
 last=key;updateScreen(s)
 }catch(e){if(e.message.includes('Room not found'))leave(true);notice(e.message);if(type==='bid')setTimeout(()=>refresh(),10)}finally{if(type!=='state')pending=false}
}
function help(){dialog(`<h2>How to play</h2><h3>1 · Invite or practise</h3><p>Share the room code with someone on the same server. Each manager can nominate up to three players in secret. Both must mark ready.</p><h3>2 · Bid for your XI</h3><p>Each side has ₹130 crore for 40 lots. ₹1 crore = ₹100 lakh. The timer starts at 12 seconds. A bid restores at least 7 seconds. Passing is final for this lot. If both pass, the player goes unsold.</p><h3>3 · Balance your squad</h3><p>Pick 1–2 keepers, 3–5 batters, 1–4 all-rounders and 3–5 bowlers. Include at least five bowlers and all-rounders combined. Maximum four overseas. ₹30 lakh is reserved for each open slot. After 40 lots, take turns filling vacancies for ₹30 lakh each.</p><h3>4 · Battle in a T20</h3><p>Switch between lakh and crore for jump bids. After both squads fill, the host calls the toss. The winner chooses bat or bowl. Each side gets 20 overs or 10 wickets. A tie goes to a Super Over. The host can pause, step or skip. The simulation uses roles, ratings and chance. Ratings are game estimates using 2024–26 performance and auction value. The approved Kohli card shows skill ratings. Other cards show runs, sixes, strike rate, wickets, economy and balls faced. Missing records display dashes.</p><p>Independent fan prototype · <a href="https://www.iplt20.com/auction/2027/teams" target="_blank">IPL auction</a> · <a href="https://cricsheet.org/" target="_blank">Cricsheet</a></p>`)}
function browse(){query=club=role='';dialog('<h2>Player collection</h2><p>2027 squads · Select a card for details</p><div id="library"></div>');filters('library','view');revealGrid()}
function filters(id,mode){let box=$('#'+id);filterMode=mode
 box.innerHTML=`<div class="filters"><input placeholder="Search players" aria-label="Search players" value="${esc(query)}" oninput="query=this.value;grid()"><select aria-label="Team" onchange="club=this.value;grid()"><option value="">All teams</option>${[...new Set(db.map(p=>p.team))].sort().map(c=>'<option '+(club===c?'selected':'')+'>'+c+'</option>').join('')}</select><select aria-label="Role" onchange="role=this.value;grid()"><option value="">All roles</option>${['WK','BAT','AR','BOWL'].map(c=>'<option '+(role===c?'selected':'')+'>'+c+'</option>').join('')}</select></div><div class="catalog" id="grid-${mode}"></div>`;grid()}
function grid(){let m=filterMode,t=g?.teams[g.me],a=db.filter(p=>(!club||club===p.team)&&(!role||role===p.role)&&p.name.toLowerCase().includes(query.toLowerCase())&&(m!=='pick'||g.choices.includes(p.id)))
 $('#grid-'+m).innerHTML=a.map(p=>`<button class="${t?.noms.includes(p.id)?'selected':''}" onclick="${m==='view'?'detail':m==='nom'?'nom':'pick'}('${p.id}')">${pic(p.id,true)}<div class="minor">${m==='pick'?'Sign · ₹30 L':m==='nom'&&t.noms.includes(p.id)?'✓ Nominated':p.team+' · '+p.role+' · '+p.ovr}</div></button>`).join('')||'<p>No matching players</p>'}
function detail(id){let p=by[id],s=p.stats;dialog(`<button onclick="browse()">← Collection</button><div class="boards"><div>${pic(id).replace('<img','<img style="width:100%"')}</div><div><h2>${esc(p.name)}</h2><p>${p.team} · ${p.country} · ${p.role}</p><h3>${p.ovr} OVR</h3><p>${p.estimated?'Limited data · provisional rating':'Performance-based game rating'}</p><small>2027 squad price</small><h3>${money(Math.round(p.price*100))}</h3><small>2024–26 IPL</small><p>${p.match?(s.runs||0)+' runs · '+(s.balls||0)+' balls faced · '+(s.wickets||0)+' wickets':'No matched record'}</p><p>${p.photo?'Portrait may show prior team kit.':'Personalized jersey illustration · no verified portrait.'}</p></div></div>`)}
function nom(id){let a=g.teams[g.me].noms;if(a.length===3&&!a.includes(id))return notice('Remove a nomination first.');refresh('nom',{id})}
function pick(id){refresh('pick',{id})}
function bid(value){refresh('bid',{value})}
function roster(u,i){
 let a=u.xi.map(x=>by[x.id]);return `<section class="panel squad"><small>${i===g.me?'Your XI':'Rival XI'} · ${a.length}/11</small><h3>${esc(u.name)}</h3><div class="budgetline"><div style="width:${u.cash/130}%"></div></div><h2 class="green">${money(u.cash)}</h2><p class="minor">${a.filter(p=>p.foreign).length}/4 overseas · ${a.filter(p=>['AR','BOWL'].includes(p.role)).length}/5 bowling options</p><div class="row wrap gap">${['WK','BAT','AR','BOWL'].map((r,j)=>'<small>'+r+' '+a.filter(p=>p.role===r).length+'/'+[1,3,1,3][j]+'</small>').join('')}</div>${u.xi.map(x=>'<div class="slot">'+pic(x.id)+'<span>'+by[x.id].ovr+'</span><b>'+esc(by[x.id].name)+'</b><span>'+money(x.cost)+'</span></div>').join('')||'<p>No signings yet</p>'}</section>`}
function render(){if(modal.open&&document.querySelector('#library')&&['lobby','finish'].includes(g.phase))return;
 $('#exit').hidden=false;let {teams:t,me:i,phase}=g,u=t[i],v=t[1-i],top=`<div class="spread wrap"><span class="tag">${g.bot?'You vs Coach AI':'Room '+g.code}</span><small>${phase==='lobby'?'Private nominations':phase==='toss'?'Coin toss':phase==='match'?'T20 battle':phase==='result'?'Final scorecard':phase==='finish'?'Supplementary picks':'Lot '+g.index+' / 40'}</small></div>`
 if(phase==='lobby'){
 main.innerHTML=top+`<div class="boards">${[u,v].map((x,j)=>'<div class="panel"><small>'+(j?'Opponent':'You')+'</small><h3>'+esc(x?.name||'Waiting for a friend…')+'</h3><span class="green">'+(x?.ready||g.bot&&j?'✓ Ready':!x?'Share code '+g.code:'Choosing players')+'</span></div>').join('')}</div><div class="spread actions"><b>Nominate up to 3 · ${u.noms.length}/3</b><button class="primary" onclick="refresh('ready')">${u.ready?'Cancel ready':'Ready to play →'}</button></div><p>${u.noms.map(id=>esc(by[id].name)).join(' · ')||'Both managers can bid on your picks. Select Ready to skip nominations.'}</p><div id="pool"></div>`
 if(!u.ready)filters('pool','nom');return}
 if(phase==='toss'){main.innerHTML=top+tossScreen();return}
 if(phase==='match'||phase==='result'){main.innerHTML=top+matchScreen();return}
 if(phase==='finish'){main.innerHTML=top+'<h2 class="gap">'+(g.turn===i?'Choose a player for ₹30 lakh':'Waiting for your rival to choose')+'</h2><p>Only eligible players are shown. Fill the remaining slots in your XI.</p><div class="boards">'+roster(u,i)+roster(v,1-i)+'</div><div id="pool"></div>';if(g.turn===i)filters('pool','pick');return}
 let p=by[g.current],blocked=g.passed.includes(i)||g.lead===i,custom=$('#custom')?.value
 main.innerHTML=top+`<div class="mobilePurse"><span>You · ${u.xi.length}/11 <b>${money(u.cash)}</b></span><span>Rival · ${v.xi.length}/11 <b>${money(v.cash)}</b></span></div><div class="arena gap">${roster(u,i)}<div class="panel stage ${g.lead<0?'':g.lead===i?'winbid':'outbid'}" style="--aura:${({CSK:'#ffb000',MI:'#198aff',RCB:'#f63b43',RR:'#fa398d',PBKS:'#fb4040',KKR:'#a156fa',DC:'#226dee',GT:'#22dfed',SRH:'#ff7629',LSG:'#219fff'})[p.team]}46" ><div class="spread"><small>${p.team} · ${p.country}</small><b id="clock"></b></div><div class="meter"><div></div></div>${pic(p.id)}<h3>${esc(p.name)} · ${p.ovr}</h3><small>${g.lead<0?'Opening price':g.lead===i?'You lead':g.bot?'Coach AI leads':'Rival leads'}</small><h2>${money(g.bid||g.minBid)}</h2><div class="row"><button class="primary" ${blocked?'disabled':''} onclick="bid(${g.minBid})">Bid ${money(g.minBid)}</button><button ${blocked?'disabled':''} onclick="refresh('pass')">Pass</button></div>${units()}${blocked?'<p>'+(g.lead===i?'Waiting for your rival…':'Passed or ineligible · check roles and purse')+'</p>':`${bidBox()}`}</div>${roster(v,1-i)}</div><h3>Recent lots</h3>${g.log.slice(0,5).map(x=>'<div class="slot"><b>'+esc(by[x.id].name)+'</b><span>'+(x.who<0?'Unsold':esc(t[x.who].name)+' · '+money(x.cost))+'</span></div>').join('')}`;clock()
}
function clock(){if(!$('#clock'))return;let r=Math.max(0,g.ends-Date.now()-offset);$('#clock').textContent=Math.ceil(r/1000)+'s';$('.stage').classList.toggle('urgent',r<4000);$('.meter div').style.transform='scaleX('+Math.min(1,r/12000)+')';$('.meter div').style.background=r<4000?'#ff8357':''}
modal.addEventListener('close',()=>{if(g&&['lobby','finish','result'].includes(g.phase)){query=club=role='';render()}})
const motionPref=matchMedia('(prefers-reduced-motion: reduce)')
function motion(el,frames,duration=450,delay=0){
 if(!el||motionPref.matches)return
 return el.animate(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.18,.85,.25,1)'})
}
motionPref.addEventListener('change',()=>{if(motionPref.matches)document.getAnimations().forEach(a=>a.cancel())})
function fanIntro(){
 let fan=$('.fan')
 fan.querySelectorAll('img').forEach((el,i)=>{
  const from=['translateX(37%) rotate(-3deg) scale(.7)','translateX(-37%) rotate(3deg) scale(.7)','translateY(15%) scale(.87)'][i]
  motion(el,[{opacity:0,transform:from},{opacity:1,transform:getComputedStyle(el).transform}],850,[170,235,60][i])
 })
 fan.addEventListener('pointermove',e=>{
  if(motionPref.matches||e.pointerType!=='mouse')return
  const box=fan.getBoundingClientRect(),x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height
  for(const [k,v] of Object.entries({hx:x*100+'%',hy:y*100+'%',rx:(.5-y)*13+'deg',ry:(x-.5)*19+'deg'}))fan.style.setProperty('--'+k,v)
 })
 fan.onpointerleave=()=>{for(let key of ['hx','hy','rx','ry'])fan.style.removeProperty('--'+key)}
}
function revealGrid(){
 const cards=document.querySelectorAll('#grid-'+filterMode+' button')
 Array.from(cards).slice(0,12).forEach((el,i)=>motion(el,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],310,i*20))
}
function updateScreen(s){
 const prev=g,phase=prev?.phase!==s.phase,lot=prev?.seq!==s.seq,active=document.activeElement,typing=active?.id==='custom',value=$('#custom')?.value||''
 const focus=active?.closest('.catalog button')?.getAttribute('onclick')
 if(phase)scoreTab=-1
 const focused=active?.closest('.controls button')?.getAttribute('onclick')
 g=s;render()
 if(focused)document.querySelector('.controls button[onclick="'+focused+'"]')?.focus({preventScroll:true})
 if(s.phase==='match'&&s.match.innings.at(-1).last){
  motion($('.over .delivery:last-child'),[{transform:'scale(.5)',opacity:0},{transform:'scale(1)',opacity:1}],240)
 }
 if(!lot&&$('#custom')){$('#custom').value=value;if(typing)$('#custom').focus({preventScroll:true})}
 if(focus&&!phase){let button=[...document.querySelectorAll('main .catalog button')].find(el=>el.getAttribute('onclick')===focus);button?.focus({preventScroll:true});motion(button,[{transform:'scale(.94)'},{transform:'scale(1)'}],230)}
 if(phase){
  motion(main,[{opacity:.3,transform:'translateY(10px)'},{opacity:1,transform:'none'}],340)
  if(s.phase==='lobby'||s.phase==='finish')revealGrid()
 }
 if(s.phase==='result'&&phase){
  motion(main.querySelector('h1'),[{opacity:0,transform:'translateY(30px) skewY(2deg)'},{opacity:1,transform:'none'}],630)
  main.querySelectorAll('.slot').forEach((el,i)=>motion(el,[{opacity:0,transform:'translateX(-12px)'},{opacity:1,transform:'none'}],350,130+i%11*35))
 }
 if(lot&&s.log?.length){
  const a=s.log[0]
  if(a.who>=0){
   $('#toast').classList.add('sold')
   const panel=main.querySelectorAll('.panel:not(.stage)')[a.who===s.me?0:1]
   motion(panel?.querySelector('.slot:last-child'),[{background:'#bbfa5244',transform:'translateX(-18px)'},{background:'transparent',transform:'none'}],720)
   motion(panel?.querySelector('.green'),[{color:'#fff'},{color:'#bbfa52'}],630)
  }
 }
 if(s.phase!=='live')return
 let stage=$('.stage')
 if(!stage)return
 if(lot){
  motion(stage.querySelector('img'),[{opacity:.1,transform:'perspective(700px) translateY(12px) rotateY(-23deg) scale(.93)'},{opacity:1,transform:'none'}],460)
  motion(stage.querySelector('h3'),[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],330,70)
 }
 if(!lot&&prev.bid!==s.bid){
  const color=s.lead===s.me?'#bbfa52':'#ff996d'
  motion(stage.querySelector('h2'),[{transform:'scale(.92)',color},{transform:'scale(1.07)',color,offset:.46},{transform:'scale(1)',color:'#fff'}],460)
  motion(stage,[{boxShadow:'inset 0 0 42px '+color+'32'},{boxShadow:'inset 0 0 0 transparent'}],670)
 }
}

let unit=localStorage.bidUnit==='cr'?'cr':'l',scoreTab=-1
function switchUnit(next){
 const el=$('#custom')
 if(next===unit)return
 if(el?.validity.badInput||el?.validity.stepMismatch){notice('Use whole lakhs or up to two decimal places in crores.');return}
 const amount=el?.value?Math.round(el.valueAsNumber*(unit==='cr'?100:1)):null
 unit=localStorage.bidUnit=next
 document.querySelectorAll('.units button').forEach((btn,i)=>btn.setAttribute('aria-pressed',String((i===0?'l':'cr')===unit)))
 if(!el)return
 const scale=unit==='cr'?100:1
 el.step=1/scale;el.min=g.minBid/scale;el.max=g.maxBid/scale;el.placeholder=el.min
 el.setAttribute('aria-label',unit==='cr'?'Bid in crores':'Bid in lakhs')
 if(amount!==null)el.value=amount/scale
 $('#limits').textContent=limits()
}
function limits(){const scale=unit==='cr'?100:1;return 'Min '+g.minBid/scale+' · Max '+g.maxBid/scale+(scale===100?' crore':' lakh')}
function jumpBid(e){
 e.preventDefault()
 bid(Math.round($('#custom').valueAsNumber*(unit==='cr'?100:1)))
}
function bidBox(){
 const scale=unit==='cr'?100:1
 return `<form class="jump" onsubmit="jumpBid(event)"><input id="custom" type="number" inputmode="decimal" required step="${1/scale}" min="${g.minBid/scale}" max="${g.maxBid/scale}" placeholder="${g.minBid/scale}" aria-label="Bid in ${scale===100?'crores':'lakhs'}"><button>Jump bid</button></form><small id="limits">${limits()}</small>`
}
function units(){return `<div class="units" aria-label="Bid units"><button aria-pressed="${unit==='l'}" onclick="switchUnit('l')">Lakh</button><button aria-pressed="${unit==='cr'}" onclick="switchUnit('cr')">Crore</button></div>`}
const overs=b=>Math.floor(b/6)+'.'+b%6
const manager=i=>esc(g.teams[i].name)
const player=id=>esc(by[id].name)
const line=a=>a.r+'/'+a.w+' ('+overs(a.b)+')'
const rate=(r,b)=>b?(6*r/b).toFixed(2):'—'
function inningsName(i){return i<2?'Innings '+(i+1):'Super Over '+Math.floor(i/2)+' · '+(i%2+1)}
function balls(events){return events.map(e=>'<span class="delivery d'+e+'">'+(e===0?'•':e)+'</span>').join('')}
function tossScreen(){
 const m=g.match,called=m.winner!==undefined,won=m.winner===g.me
 let buttons=''
 if(!called&&g.me===0)buttons=`<button onclick="refresh('call',{face:'heads'})">Heads</button><button onclick="refresh('call',{face:'tails'})">Tails</button>`
 if(won)buttons=`<button onclick="refresh('choose',{choice:'bat'})">Bat first</button><button onclick="refresh('choose',{choice:'bowl'})">Bowl first</button>`
 return `<div class="panel toss"><small>Both XIs complete · 20 overs per side</small><div class="coin ${called?'flipped':''}">${called?m.face.toUpperCase():'H / T'}</div><h2>${called?(won?'You won the toss':manager(m.winner)+' won the toss'):g.me===0?'Call the toss':'Waiting for '+manager(0)+' to call'}</h2><p>${called?manager(0)+' called '+m.call+'. '+(won?'Choose how to start.':'Waiting for their decision…'):'The winner chooses whether to bat or bowl first.'}</p><div class="row">${buttons}</div></div><div class="boards">${roster(g.teams[g.me],g.me)+roster(g.teams[1-g.me],1-g.me)}</div>`
}
function scorecard(a,live){
 const name=manager(a.side),active=a.pair
 return `<div class="boards scoretables"><section class="panel"><h3>${name} · Batting</h3><table><thead><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th></tr></thead><tbody>${a.bat.map((x,i)=>`<tr class="${!x.out&&active.includes(i)?'green':''}"><td>${player(x.id)}${x.out?'<small>b. '+player(x.by)+'</small>':active.includes(i)?(live&&i===active[0]?' *':' · not out'):' '}</td><td>${x.r}</td><td>${x.b}</td><td>${x.fours}</td><td>${x.sixes}</td></tr>`).join('')}</tbody></table><div class="spread gap"><b>Extras · ${a.extra} wides</b><b>${line(a)}</b></div></section><section><div class="panel"><h3>${manager(1-a.side)} · Bowling</h3><table><thead><tr><th>Bowler</th><th>O</th><th>R</th><th>W</th><th>Eco</th></tr></thead><tbody>${a.bowl.map(x=>`<tr><td>${player(x.id)}</td><td>${overs(x.b)}</td><td>${x.r}</td><td>${x.w}</td><td>${rate(x.r,x.b)}</td></tr>`).join('')}</tbody></table></div><div class="panel gap"><h3>Over history</h3>${a.history.slice().reverse().map(o=>`<div class="slot history"><b>${overs(o.b)}</b><div>${balls(o.events)}</div><b>${o.r}/${o.w}</b></div>`).join('')||'<p>First over in progress</p>'}</div></section></div>`
}
function control(type,speed){refresh(type,{speed,inning:g.match.innings.length})}
function matchScreen(){
 const m=g.match,j=m.innings.length-1,a=m.innings[j],done=g.phase==='result',last=a.last,i=scoreTab<0?j:scoreTab
 const verdict=done?(m.victor===g.me?'You win':manager(m.victor)+' wins')+' by '+m.margin+(j>1?' in the Super Over':''):''
 let headline=done?verdict:manager(a.side)+' batting'
 let status=done?'Match complete':a.target?'Need '+(a.target-a.r)+' from '+(a.limit-a.b)+' balls · Required '+rate(a.target-a.r,a.limit-a.b):'Run rate '+rate(a.r,a.b)+' · '+(a.limit-a.b)+' balls left'
 let play=done?`<button class="primary" onclick="refresh('ready')">${g.teams[g.me].ready?'Waiting · Cancel rematch':'New auction ↗'}</button>`:g.me===1?'<p>Host controls playback · '+(m.paused?'Paused':m.speed+'×')+'</p>':`<button class="primary" onclick="control('pause')">${m.paused?'Resume':'Pause'}</button><button onclick="control('step')">Next ball</button><button onclick="control('over')">Next over</button><button onclick="control('speed',${m.speed===4?1:m.speed*2})">${m.speed}×</button><button onclick="control('innings')">Skip innings</button>`
 return `<div class="match panel"><div class="spread wrap"><span class="tag">${inningsName(j)} · ${m.paused&&!done?'Paused':done?'Final':'Live'}</span><small>${manager(m.winner)} won the toss and chose to ${m.choice}</small></div><h2>${headline}</h2><div class="scoreline">${m.innings.map((inn,n)=>`<div class="${n===j?'current':''}"><small>${manager(inn.side)} · ${inningsName(n)}</small><strong>${inn.r}/${inn.w}</strong> <b>${overs(inn.b)} ov</b></div>`).join('')}</div><p>${status}</p><div class="over">${balls(a.over)||'Waiting for the first ball'}</div><p class="lastball">${last?player(last.bow)+' to '+player(last.bat)+' · '+({W:'Wicket!',Wd:'Wide',0:'Dot ball',1:'1 run',4:'Four!',6:'Six!'}[last.event]||last.event+' runs'):'Opening pair · '+player(a.bat[0].id)+' & '+player(a.bat[1].id)}</p><div class="row wrap controls">${play}</div></div>
 <div class="row wrap gap">${m.innings.map((x,n)=>`<button class="${n===i?'primary':''}" onclick="scoreTab=${n===j?-1:n};render()">${inningsName(n)} · ${manager(x.side)}</button>`).join('')}</div>${scorecard(m.innings[i],i===j&&!done)}`
}

document.querySelector('nav button').insertAdjacentHTML('afterbegin',ico('cards'))
document.querySelector('nav button:nth-child(2)').insertAdjacentHTML('afterbegin',ico('help'))
fetch('/players.json').then(r=>r.json()).then(a=>{db=a.sort((a,b)=>b.ovr-a.ovr);by=Object.fromEntries(db.map(p=>[p.id,p]));if(auth)refresh();else home();setInterval(()=>refresh(),650);setInterval(clock,100)})


