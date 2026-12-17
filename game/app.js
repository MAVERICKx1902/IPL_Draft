const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let sent=0,seen=0;let db,by,auth=JSON.parse(sessionStorage.room||'null'),g,last='',pending=false,watch,timer,query='',club='',role='',filterMode='',lastSeq
const money=n=>n>=100?'₹'+(n/100).toFixed(2).replace(/\.00$/,'')+' Cr':'₹'+n+' L'
const pic=(id,lazy=false)=>'<img '+(lazy?'loading="lazy"':'')+' src="/Deck/'+by[id].file+'?v=grey4" alt="'+esc(by[id].name)+'">'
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
const franchises={CSK:['Chennai Super Kings','#ffd04a'],DC:['Delhi Capitals','#4292ff'],GT:['Gujarat Titans','#59e0e6'],KKR:['Kolkata Knight Riders','#bd88ff'],LSG:['Lucknow Super Giants','#60d4ff'],MI:['Mumbai Indians','#479aff'],PBKS:['Punjab Kings','#ff686f'],RCB:['Royal Challengers Bengaluru','#ff4858'],RR:['Rajasthan Royals','#fe72b3'],SRH:['Sunrisers Hyderabad','#ff8836']}
const teamsList=Object.keys(franchises)
let identity=JSON.parse(sessionStorage.draftProfile||'null')
let chosen=0
const logos={}
function emblem(team){
 if(!Object.hasOwn(franchises,team))return ''
 if(!logos[team])logos[team]=URL.createObjectURL(new Blob([Uint8Array.from(atob($('#crests').content.textContent.trim().split('|')[teamsList.indexOf(team)]),c=>c.charCodeAt(0))],{type:'image/svg+xml'}))
 return '<img class="emblem" draggable="false" alt="" src="'+logos[team]+'">'
}
const badgePaths=[
'M28 5 10 28h11l-6 17 24-27H27z',
'M5 12l10 9 9-14 9 14 10-9-5 24H10zm6 27h26v4H11z',
'M24 4 30 17 45 19 34 29 37 44 24 36 11 44 14 29 3 19 18 17z',
'M3 8 21 17 24 26 27 17 45 8 38 23 31 25 39 26 24 43 9 26 17 25 10 23z'
]
const clubColors=['#bbfa52','#ffc04c','#ff607c','#51e6ff','#ab93ff','#f5f8ff']
function badge(c){
 if(c.logo&&/^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(c.logo))return '<img class="emblem crest ownLogo" alt="Team logo" src="'+c.logo+'">'
 if(c.logoPath&&/^\/logo\/[A-F0-9]{6}\/[a-f0-9]{32}$/.test(c.logoPath))return '<img class="emblem crest ownLogo" alt="Team logo" src="'+c.logoPath+'">'
 const ink=clubColors[c.color]||clubColors[0],path=badgePaths[c.badge]||badgePaths[0]
 return `<svg class="emblem crest" aria-hidden="true" viewBox="0 0 56 64"><path fill="#0b1120" stroke="${ink}" stroke-width="3" d="M28 2 53 10V32Q52 48 28 61 4 48 3 32V10Z"/><path transform="translate(4 5)" fill="${ink}" d="${path}"/></svg>`
}
function myBadge(){return identity.custom?badge(identity.custom):emblem(identity.team)}
function customTeam(){
 const old=identity?.custom?identity:JSON.parse(localStorage.customDraft||'null')
 const c={badge:0,color:0,...old?.custom}
 dialog(`<form id="customClub"><h2>${identity?.custom?'Edit team':'Create custom team'}</h2>
 <div id="previewClub"></div>
 <div class="logoRow"><input id="logoFile" type="file" accept="image/png,image/jpeg,image/webp"><label for="logoFile" id="uploadLabel">Upload logo</label><button type="button" id="clearLogo">Remove</button></div>
 <div id="logoStatus" role="status">PNG, JPEG or WebP · up to 5 MB</div>
 <label for="customManager">Manager name</label><input required maxlength="13" id="customManager" placeholder="Your name" value="${esc($('#coach')?.value||old?.name||'')}">
 <label for="customName">Team name</label><input required maxlength="20" id="customName" placeholder="e.g. Bengaluru Falcons" value="${esc(old?.team||'')}">
 <label>Team badge</label><div class="pickBadge">${['Lightning','Crown','Star','Wings'].map((n,i)=>`<button type="button" aria-label="${n}" data-badge="${i}"></button>`).join('')}</div>
 <label>Team color</label><div class="pickColor">${clubColors.map((color,i)=>`<button type="button" aria-label="${['Lime','Gold','Coral','Aqua','Violet','White'][i]}" style="--ink:${color}" data-color="${i}"></button>`).join('')}</div>
 <button class="primary solo" type="submit">${identity?.custom?'Save changes':'Create Team'} <span>→</span></button></form>`)
 const form=$('#customClub')
 const input=$('#logoFile'),status=$('#logoStatus'),save=form.querySelector('[type=submit]')
 input.onchange=async()=>{
  const file=input.files[0]
  if(!file)return
  save.disabled=input.disabled=true
  let image
  try{
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024)throw Error('Choose a PNG, JPEG or WebP file up to 5 MB.')
   image=await createImageBitmap(file)
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=128
   const ctx=canvas.getContext('2d'),scale=128/Math.max(image.width,image.height)
   const w=image.width*scale,h=image.height*scale
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(image,(128-w)/2,(128-h)/2,w,h)
   c.logo=canvas.toDataURL('image/png')
   status.textContent='Logo ready. Save your team to use it.'
   preview()
  }catch(err){status.textContent=err.message.startsWith('Choose')?err.message:'Unable to open that image. Try another file.'}
  finally{image?.close();input.value='';input.disabled=save.disabled=false}
 }
 $('#clearLogo').onclick=()=>{delete c.logo;status.textContent='Using the selected badge.';preview()}

 function preview(){
  $('#uploadLabel').textContent=c.logo?'Replace logo':'Upload logo'
  $('#clearLogo').hidden=!c.logo
  $('#previewClub').innerHTML=badge(c)+'<b>'+esc($('#customName').value.trim()||'Your team')+'</b>'
  form.querySelectorAll('[data-badge]').forEach((b,i)=>{b.innerHTML=badge({color:c.color,badge:i});b.setAttribute('aria-pressed',!c.logo&&i===c.badge)})
  form.querySelectorAll('[data-color]').forEach((b,i)=>b.setAttribute('aria-pressed',i===c.color))
 }
 form.onclick=e=>{let el=e.target.closest('[data-badge],[data-color]');if(!el)return;if(el.hasAttribute('data-badge')){delete c.logo;status.textContent='Using the selected badge.'}Object.assign(c,el.hasAttribute('data-color')?{color:+el.dataset.color}:{badge:+el.dataset.badge});preview()}
 form.oninput=e=>{e.target.setCustomValidity('');preview()}
 form.onsubmit=e=>{
  e.preventDefault()
  for(const el of [$('#customManager'),$('#customName')])if(!el.value.trim()){el.setCustomValidity('Please enter a name.');el.reportValidity();return}
  identity={name:$('#customManager').value.trim(),team:$('#customName').value.trim(),custom:c}
  localStorage.customDraft=sessionStorage.draftProfile=JSON.stringify(identity)
  localStorage.manager=identity.name;modal.close();home()
 }
 preview()
}

function teamTitle(team){
 if(team?.custom)return badge(team.custom)+esc(team.name)
 const name=team?.name||'Waiting for a friend…'
 return emblem(name.split(' · ')[0])+esc(name)
}
function setup(){
 const prior=identity||{name:localStorage.manager||'',team:localStorage.franchise||'RCB'}
 main.innerHTML=`<form id="setup"><div class="tag">Manager profile</div><h1>Choose your <em>team.</em></h1>
 <label for="coach">Manager name</label><div class="username"><input id="coach" placeholder="Enter your name" required autocomplete="nickname" maxlength="13" value="${esc(prior.name)}">${ico('player')}</div>
 <div class="choose"><button type="button" aria-label="Previous team" onclick="moveTeam(-1)">${ico('left')}</button><div class="reel" role="group" aria-label="IPL teams">${teamsList.map((t,i)=>`<button type="button" aria-label="${franchises[t][0]}" onclick="selectTeam(${i})">${emblem(t)}</button>`).join('')}</div><button type="button" aria-label="Next team" onclick="moveTeam(1)">${ico('right')}</button></div>
 <div id="choice" aria-live="polite"></div><div class="dots">${teamsList.map((t,i)=>`<button type="button" aria-label="Select ${t}" onclick="selectTeam(${i})"></button>`).join('')}</div>
 <button class="primary solo" type="submit">Create Team <span>→</span></button><button class="customBtn" type="button" onclick="customTeam()">${ico('plus')} Create Custom Team</button><p class="minor">Your team badge follows you into the auction.</p></form>`
 const reel=$('.reel')
 reel.onscroll=()=>{let mid=reel.scrollLeft+reel.clientWidth/2,nearest=0,d=Infinity
 Array.from(reel.children).forEach((b,i)=>{let dx=Math.abs(b.offsetLeft+b.offsetWidth/2-mid);if(dx<d){d=dx;nearest=i}})
 if(chosen!==nearest)markTeam(nearest)}
 let lastWheel=-Infinity
 reel.onwheel=e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return;e.preventDefault();if(performance.now()-lastWheel>220){moveTeam(Math.sign(e.deltaY));lastWheel=performance.now()}}
 $('#setup').onkeydown=e=>{if(e.target.id!=='coach'&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();moveTeam(e.key==='ArrowLeft'?-1:1)}}
 $('#coach').oninput=e=>e.target.setCustomValidity('')
 $('#setup').onsubmit=e=>{
  e.preventDefault()
  const field=$('#coach'),name=field.value.trim()
  if(!name){field.setCustomValidity('Enter a manager name.');field.reportValidity();return}
  identity={name,team:teamsList[chosen]};sessionStorage.draftProfile=JSON.stringify(identity)
  localStorage.manager=name;localStorage.franchise=identity.team;home()
 }
 selectTeam(Math.max(0,teamsList.indexOf(prior.team)),true)
}
function markTeam(i){
 chosen=i;const t=teamsList[i]
 $('#setup').style.setProperty('--club',franchises[t][1])
 $('#choice').textContent=franchises[t][0]
 document.querySelectorAll('.reel button').forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)))
 document.querySelectorAll('.dots button').forEach((b,k)=>b.classList.toggle('on',k===i))
}
function moveTeam(n){selectTeam((chosen+n+teamsList.length)%teamsList.length)}
function selectTeam(i,instant=false){
 let reel=$('.reel'),b=reel.children[i]
 markTeam(i)
 reel.scrollTo({left:b.offsetLeft+(b.offsetWidth-reel.clientWidth)/2,behavior:instant||motionPref.matches?'instant':'smooth'})
}

function home(){if(auth){help();return}if(!identity){setup();return}let code=new URLSearchParams(location.search).get('room')||''
main.innerHTML=`<div class="hero"><section><span class="tag">IPL 2027 <span>Live auction</span></span><h1><span><b>Own the</b></span><span><b><em>auction.</em></b></span></h1><p>Outbid your rival. Build your XI. Win the T20.</p><div class="entry"><button class="editTeam" onclick="setup()">${myBadge()}<b>${esc(identity.name)} · ${esc(identity.team)}</b><small>Change</small></button>${identity.custom?'<button class="profileLogo" onclick="customTeam()">Edit team &amp; logo</button>':''}<button class="primary solo" onclick="solo()">${ico('cpu')}Play vs Computer <span>→</span></button><div class="row"><button onclick="enter('create')">${ico('plus')}Create room</button><button onclick="join()">${ico('door')}Join room</button></div></div></section>
<section class="showcase" aria-label="Featured players"><div class="fan">${fanCards()}</div><div class="carousel"><button aria-label="Previous player" onclick="slide(-1)">${ico('left')}</button><button id="featureName" aria-live="polite" onclick="detail(features[feature])">${featureLabel()}</button><button aria-label="Next player" onclick="slide(1)">${ico('right')}</button></div></section></div>
<div class="marquee" aria-hidden="true"><div>${[...new Set(db.map(p=>p.team))].sort().map(c=>'<span>'+c+'</span>').join('').repeat(4)}</div></div>
<div class="facts">${[['purse','₹130 Cr','Starting purse'],['player','11','Players per side'],['cup','10','Franchises'],['cards',db.length,'Player cards']].map(([icon,num,label])=>'<div>'+ico(icon)+'<div><b>'+num+'</b><small>'+label+'</small></div></div>').join('')}</div>`
fanIntro();if(code)join(code);else if(new URLSearchParams(location.search).has('solo'))solo()}
function solo(){
 dialog(`<div class="duel"><span class="tag">Single player</span><h2>Play vs Computer</h2><p>Take on Coach AI in a 40-player auction. You each get ₹130 crore to build an XI. After the toss, play a simulated T20 match.</p><h3>${myBadge()} ${esc(identity.team)} · ${esc(identity.name)}</h3><button class="primary solo" onclick="startSolo(true)">Start auction now <span>→</span></button><button class="solo" onclick="startSolo(false)">Nominate players first <span>+</span></button><p class="minor gap">Nominate up to three favourites to guarantee they appear. Coach AI can bid on them too.</p><p id="err"></p></div>`)
}
async function startSolo(quick){

 document.querySelectorAll('.duel button').forEach(b=>b.disabled=true)
 await enter('create',true,quick)
 document.querySelectorAll('.duel button').forEach(b=>b.disabled=false)
}
function join(code=''){dialog('<h2>Join a room</h2><h3>'+myBadge()+esc(identity.team+' · '+identity.name)+'</h3><label class="gap">Six-character code</label><input id="code" maxlength="6" value="'+esc(code)+'"><button class="primary gap" onclick="enter(\'join\')">Join auction →</button><p id="err"></p>')}
async function request(body){let r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),data=await r.json();if(data.error)throw Error(data.error);return data}
async function enter(type,bot=false,quick=false){let name=identity.team+' · '+identity.name
try{auth=await request({type,name,bot,custom:identity.custom,code:$('#code')?.value.trim().toUpperCase()});sessionStorage.room=JSON.stringify(auth);modal.close();history.replaceState(null,'','/');await refresh(quick?'ready':'state')}catch(e){if($('#err'))$('#err').textContent=e.message;else notice(e.message)}}
function leave(force=false){if(!force){if(!confirm('Exit this room? Your seat cannot be reclaimed after leaving.'))return;request({...auth,type:'leave'}).catch(()=>{})}auth=null;g=null;last='';sessionStorage.removeItem('room');modal.close();$('#exit').hidden=true;home()}
async function refresh(type='state',args={}){
 if(!auth||pending&&type==='state')return
 let token=auth.token,serial=++sent
 if(type!=='state')pending=true
 try{
 let s=await request({...auth,type,seq:g?.seq,...args})
 if(auth?.token!==token||serial<seen||s.seq<(g?.seq||0))return;seen=serial
 if(s.host===undefined){
  s.legacy=true;s.host=0;s.lots=40
  if(s.match){s.match.pair=[0,1];if(s.phase==='result')s.champion=true}
 }
 if(identity?.custom&&s.teams[s.me]&&!s.teams[s.me].custom){
  Object.assign(s.teams[s.me],{name:identity.team+' · '+identity.name,custom:identity.custom})
 }
 delete s.now
 let key=JSON.stringify(s);if(key===last)return
 if(g?.phase!==s.phase){window.scrollTo(0,0);modal.close();query=club=role=''}
 if(g&&s.log?.length>(g.log?.length||0)){let a=s.log[0];notice(by[a.id].name+(a.who<0?' went unsold':' → '+s.teams[a.who].name+' · '+money(a.cost)))}
 last=key;updateScreen(s)
 }catch(e){if(e.message.includes('Room not found'))leave(true);notice(e.message);if(type==='bid')setTimeout(()=>refresh(),10)}finally{if(type!=='state')pending=false}
}
function help(){dialog(`<h2>How to play</h2><h3>1 · Invite or practise</h3><p>Share the room code with up to nine others. Each manager can nominate up to three players in secret. When everyone else is ready, the host starts.</p><h3>2 · Bid for your XI</h3><p>Each side has ₹130 crore, with 20 lots per manager. ₹1 crore = ₹100 lakh. There is no timer: a lot closes when everyone except the top bidder has passed. Passing is final for this lot. If everyone passes, the player goes unsold. The host can close a stuck lot.</p><h3>3 · Balance your squad</h3><p>Pick 1–2 keepers, 3–5 batters, 1–4 all-rounders and 3–5 bowlers. Include at least five bowlers and all-rounders combined. Maximum four overseas. ₹30 lakh is reserved for each open slot. After the last lot, take turns filling vacancies for ₹30 lakh each.</p><h3>4 · Battle in a T20</h3><p>Switch between lakh and crore for jump bids. After all squads fill, teams play a knockout. One manager in each match calls the toss. The winner chooses bat or bowl. Each side gets 20 overs or 10 wickets. A tie goes to a Super Over. The host can pause, step or skip. The simulation uses roles, ratings and chance. Ratings are game estimates using 2024–26 performance and auction value. The approved Kohli card shows skill ratings. Other cards show runs, sixes, strike rate, wickets, economy and balls faced. Missing records display dashes.</p><p>Independent fan prototype · <a href="https://www.iplt20.com/auction/2027/teams" target="_blank">IPL auction</a> · <a href="https://cricsheet.org/" target="_blank">Cricsheet</a></p>`)}
function browse(){query=club=role='';dialog('<h2>Player collection</h2><p>2027 squads · Select a card for details</p><div id="library"></div>');filters('library','view');revealGrid()}
function filters(id,mode){let box=$('#'+id);filterMode=mode
 box.innerHTML=`<div class="filters"><input placeholder="Search players" aria-label="Search players" value="${esc(query)}" oninput="query=this.value;grid()"><select aria-label="Team" onchange="club=this.value;grid()"><option value="">All teams</option>${[...new Set(db.map(p=>p.team))].sort().map(c=>'<option '+(club===c?'selected':'')+'>'+c+'</option>').join('')}</select><div class="chips" role="group" aria-label="Role">${['','WK','BAT','AR','BOWL'].map(c=>'<button type="button" aria-pressed="'+(role===c)+'" onclick="pickRole(this,\''+c+'\')">'+(c||'All')+'</button>').join('')}</div></div><div class="catalog" id="grid-${mode}"></div>`;grid()}
function pickRole(btn,next){role=next;for(const b of btn.parentNode.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===btn));grid()}
function grid(){let m=filterMode,t=g?.teams[g.me],a=db.filter(p=>(!club||club===p.team)&&(!role||role===p.role)&&p.name.toLowerCase().includes(query.toLowerCase())&&(m!=='pick'||g.choices.includes(p.id)))
 $('#grid-'+m).innerHTML=a.map(p=>`<button class="${t?.noms.includes(p.id)?'selected':''}" onclick="${m==='view'?'detail':m==='nom'?'nom':'pick'}('${p.id}')">${pic(p.id,true)}<div class="minor">${m==='pick'?'Sign · ₹30 L':m==='nom'&&t.noms.includes(p.id)?'✓ Nominated':p.illustration?p.ovr+' OVR':p.team+' · '+p.role+' · '+p.ovr}</div></button>`).join('')||'<p>No matching players</p>'}
function detail(id){let p=by[id],s=p.stats;if(p.illustration)return dialog(`<button onclick="browse()">← Collection</button><div class="anonymous">${pic(id)}</div>`);dialog(`<button onclick="browse()">← Collection</button><div class="boards"><div>${pic(id).replace('<img','<img style="width:100%"')}</div><div><h2>${esc(p.name)}</h2><p>${p.team} · ${p.country} · ${p.role}</p><h3>${p.ovr} OVR</h3><p>${p.estimated?'Limited data · provisional rating':'Performance-based game rating'}</p><small>2027 squad price</small><h3>${money(Math.round(p.price*100))}</h3><small>2024–26 IPL</small><p>${p.match?(s.runs||0)+' runs · '+(s.balls||0)+' balls faced · '+(s.wickets||0)+' wickets':'No matched record'}</p><p>${p.photo?'Portrait may show prior team kit.':'Anonymous newcomer'}</p></div></div>`)}
function nom(id){let a=g.teams[g.me].noms;if(a.length===3&&!a.includes(id))return notice('Remove a nomination first.');refresh('nom',{id})}
function pick(id){refresh('pick',{id})}
function bid(value){refresh('bid',{value})}
function roster(u,i){
 let a=u.xi.map(x=>by[x.id]);return `<section class="panel squad"><small>${i===g.me?'Your XI':'Rival XI'} · ${a.length}/11</small><h3>${teamTitle(u)}</h3><div class="budgetline"><div style="width:${u.cash/130}%"></div></div><h2 class="green">${money(u.cash)}</h2><p class="minor">${a.filter(p=>p.foreign).length}/4 overseas · ${a.filter(p=>['AR','BOWL'].includes(p.role)).length}/5 bowling options</p><div class="row wrap gap">${['WK','BAT','AR','BOWL'].map((r,j)=>'<small>'+r+' '+a.filter(p=>p.role===r).length+'/'+[1,3,1,3][j]+'</small>').join('')}</div>${u.xi.map(x=>'<div class="slot">'+pic(x.id)+'<span>'+by[x.id].ovr+'</span><b>'+esc(by[x.id].name)+'</b><span>'+money(x.cost)+'</span></div>').join('')||'<p>No signings yet</p>'}</section>`}
function watchTeam(k){watch=k;render()}
function rivalTabs(){
 if(g.teams.length<3)return ''
 return '<div class="tabs gap">'+g.teams.map((x,k)=>k===g.me?'':'<button aria-pressed="'+(k===watch)+'" onclick="watchTeam('+k+')">'+esc(x.name)+' · '+x.xi.length+'/11 · '+money(x.cash)+(g.phase!=='live'?'':g.lead===k?' · leads':g.passed.includes(k)?' · out':'')+'</button>').join('')+'</div>'
}
const skipButton=label=>!g.legacy&&g.me===g.host?'<button class="gap" onclick="refresh(\'skip\')">'+label+'</button>':''
function render(){if(modal.open&&document.querySelector('#library')&&['lobby','finish'].includes(g.phase))return;
 $('#exit').hidden=false;let {teams:t,me:i,phase}=g,u=t[i]
 if(watch===i||!t[watch])watch=i?0:1
 let v=t[watch],top=`<div class="spread wrap"><span class="tag">${g.bot?'You vs Coach AI':'Room '+g.code}</span><small>${phase==='lobby'?'Private nominations':phase==='toss'?'Coin toss':phase==='match'?'T20 battle':phase==='result'?'Final scorecard':phase==='finish'?'Supplementary picks':'Lot '+g.index+' / '+g.lots}</small></div>`
 if(phase==='lobby'){
 const seats=g.bot?t:[...t,...(t.length<2?[null]:[])],canStart=t.length>1&&t.every((x,j)=>j===i||x.ready)
 main.innerHTML=top+`<div class="boards">${seats.map((x,j)=>'<div class="panel"><small>'+(j===i?'You':'Manager '+(j+1))+(j===g.host?' · Host':'')+'</small><h3>'+teamTitle(x)+'</h3><span class="green">'+(!x?'Share code '+g.code:x.ready||x.ai?'✓ Ready':'Choosing players')+'</span></div>').join('')}</div>${g.bot?'':'<p>'+t.length+' of 10 joined · code '+g.code+'</p>'}<div class="spread actions"><b>Nominate up to 3 · ${u.noms.length}/3</b><div class="row">${!g.legacy&&!g.bot&&i===g.host?'<button class="primary" '+(canStart?'':'disabled')+' onclick="refresh(\'start\')">Start auction →</button>':'<button class="primary" onclick="refresh(\'ready\')">'+(u.ready?'Cancel ready':'Ready to play →')+'</button>'}</div></div><p>${u.noms.map(id=>esc(by[id].name)).join(' · ')||'Everyone can bid on your picks. Nominations are optional.'}</p><div id="pool"></div>`
 if(!u.ready)filters('pool','nom');return}
 if(phase==='toss'){main.innerHTML=top+tossScreen();return}
 if(phase==='match'||phase==='result'){main.innerHTML=top+matchScreen();return}
 if(phase==='finish'){main.innerHTML=top+'<h2 class="gap">'+(g.turn===i?'Choose a player for ₹30 lakh':'Waiting for '+esc(t[g.turn].name)+' to choose')+'</h2><p>Only eligible players are shown. Fill the remaining slots in your XI.</p>'+(g.turn===i?'':skipButton('Pick for them'))+rivalTabs()+'<div class="boards">'+roster(u,i)+roster(v,watch)+'</div><div id="pool"></div>';if(g.turn===i)filters('pool','pick');return}
 let p=by[g.current],blocked=g.passed.includes(i)||g.lead===i,custom=$('#custom')?.value
 main.innerHTML=top+`<div class="mobilePurse"><span>You · ${u.xi.length}/11 <b>${money(u.cash)}</b></span><span>${esc(v.name)} · ${v.xi.length}/11 <b>${money(v.cash)}</b></span></div>${rivalTabs()}<div class="arena gap">${roster(u,i)}<div class="panel stage ${g.lead<0?'':g.lead===i?'winbid':'outbid'}" style="--aura:${({CSK:'#ffb000',MI:'#198aff',RCB:'#f63b43',RR:'#fa398d',PBKS:'#fb4040',KKR:'#a156fa',DC:'#226dee',GT:'#22dfed',SRH:'#ff7629',LSG:'#219fff'})[p.team]}46" ><div class="spread"><small>${p.illustration?p.role:p.team+' · '+p.country}</small><small>${t.length-g.passed.length} of ${t.length} still in</small></div>${pic(p.id)}<h3>${p.illustration?p.ovr+' OVR':esc(p.name)+' · '+p.ovr}</h3><small>${g.lead<0?'Opening price':g.lead===i?'You lead':esc(t[g.lead].name)+' leads'}</small><h2>${money(g.bid||g.minBid)}</h2><div class="row"><button class="primary" ${blocked?'disabled':''} onclick="bid(${g.minBid})">Bid ${money(g.minBid)}</button><button ${blocked?'disabled':''} onclick="refresh('pass')">Pass</button></div>${units()}${blocked?'<p>'+(g.lead===i?'Waiting for the others to bid or pass…':'Passed or ineligible · check roles and purse')+'</p>':`${bidBox()}`}${skipButton('Close lot now')}</div>${roster(v,watch)}</div><h3>Recent lots</h3>${g.log.slice(0,5).map(x=>'<div class="slot"><b>'+esc(by[x.id].name)+'</b><span>'+(x.who<0?'Unsold':esc(t[x.who].name)+' · '+money(x.cost))+'</span></div>').join('')}`
}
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
   const panel=main.querySelectorAll('.panel:not(.stage)')[a.who===s.me?0:a.who===watch?1:-1]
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
const manager=s=>teamTitle(g.teams[g.match.pair[s]])
const player=id=>esc(by[id].name)
const line=a=>a.r+'/'+a.w+' ('+overs(a.b)+')'
const rate=(r,b)=>b?(6*r/b).toFixed(2):'—'
function inningsName(i){return i<2?'Innings '+(i+1):'Super Over '+Math.floor(i/2)+' · '+(i%2+1)}
function balls(events){return events.map(e=>'<span class="delivery d'+e+'">'+(e===0?'•':e)+'</span>').join('')}
function tossScreen(){
 const m=g.match,me=m.pair.indexOf(g.me),called=m.winner!==undefined,won=m.winner===me
 let buttons=''
 if(!called&&me===0)buttons=`<button onclick="refresh('call',{face:'heads'})">Heads</button><button onclick="refresh('call',{face:'tails'})">Tails</button>`
 if(won)buttons=`<button onclick="refresh('choose',{choice:'bat'})">Bat first</button><button onclick="refresh('choose',{choice:'bowl'})">Bowl first</button>`
 return `<div class="panel toss"><small>${g.teams.length<3?'Both XIs complete':(m.final?'Final':'Knockout')+' · '+manager(0)+' v '+manager(1)} · 20 overs per side</small><div class="coin ${called?'flipped':''}">${called?m.face.toUpperCase():'H / T'}</div><h2>${called?(won?'You won the toss':manager(m.winner)+' won the toss'):me===0?'Call the toss':'Waiting for '+manager(0)+' to call'}</h2><p>${called?manager(0)+' called '+m.call+'. '+(won?'Choose how to start.':'Waiting for their decision…'):'The winner chooses whether to bat or bowl first.'}</p><div class="row">${buttons||skipButton('Toss for them')}</div></div><div class="boards">${m.pair.map(k=>roster(g.teams[k],k)).join('')}</div>`
}
function scorecard(a,live){
 const name=manager(a.side),active=a.pair
 return `<div class="boards scoretables"><section class="panel"><h3>${name} · Batting</h3><table><thead><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th></tr></thead><tbody>${a.bat.map((x,i)=>`<tr class="${!x.out&&active.includes(i)?'green':''}"><td>${player(x.id)}${x.out?'<small>b. '+player(x.by)+'</small>':active.includes(i)?(live&&i===active[0]?' *':' · not out'):' '}</td><td>${x.r}</td><td>${x.b}</td><td>${x.fours}</td><td>${x.sixes}</td></tr>`).join('')}</tbody></table><div class="spread gap"><b>Extras · ${a.extra} wides</b><b>${line(a)}</b></div></section><section><div class="panel"><h3>${manager(1-a.side)} · Bowling</h3><table><thead><tr><th>Bowler</th><th>O</th><th>R</th><th>W</th><th>Eco</th></tr></thead><tbody>${a.bowl.map(x=>`<tr><td>${player(x.id)}</td><td>${overs(x.b)}</td><td>${x.r}</td><td>${x.w}</td><td>${rate(x.r,x.b)}</td></tr>`).join('')}</tbody></table></div><div class="panel gap"><h3>Over history</h3>${a.history.slice().reverse().map(o=>`<div class="slot history"><b>${overs(o.b)}</b><div>${balls(o.events)}</div><b>${o.r}/${o.w}</b></div>`).join('')||'<p>First over in progress</p>'}</div></section></div>`
}
function control(type,speed){refresh(type,{speed,inning:g.match.innings.length})}
function matchScreen(){
 const m=g.match,me=m.pair.indexOf(g.me),j=m.innings.length-1,a=m.innings[j],done=g.phase==='result',last=a.last,i=scoreTab<0?j:scoreTab
 const verdict=done?(m.victor===me?'You win':manager(m.victor)+' wins')+' by '+m.margin+(j>1?' in the Super Over':''):''
 let headline=done?verdict:manager(a.side)+' batting'
 let status=done?'Match complete':a.target?'Need '+(a.target-a.r)+' from '+(a.limit-a.b)+' balls · Required '+rate(a.target-a.r,a.limit-a.b):'Run rate '+rate(a.r,a.b)+' · '+(a.limit-a.b)+' balls left'
 const again=g.champion?`<button class="primary" onclick="refresh('ready')">${g.teams[g.me].ready?'Waiting · Cancel rematch':'New auction ↗'}</button>`:g.me===g.host?`<button class="primary" onclick="refresh('next')">Next match →</button>`:'<p>Waiting for the host to start the next match</p>'
 let play=done?(g.champion&&g.teams.length>2?'<h3>🏆 '+esc(g.champion)+' are champions</h3>':'')+again:g.me!==g.host?'<p>Host controls playback · '+(m.paused?'Paused':m.speed+'×')+'</p>':`<button class="primary" onclick="control('pause')">${m.paused?'Resume':'Pause'}</button><button onclick="control('step')">Next ball</button><button onclick="control('over')">Next over</button><button onclick="control('speed',${m.speed===4?1:m.speed*2})">${m.speed}×</button><button onclick="control('innings')">Skip innings</button>`
 return `<div class="match panel"><div class="spread wrap"><span class="tag">${inningsName(j)} · ${m.paused&&!done?'Paused':done?'Final':'Live'}</span><small>${manager(m.winner)} won the toss and chose to ${m.choice}</small></div><h2>${headline}</h2><div class="scoreline">${m.innings.map((inn,n)=>`<div class="${n===j?'current':''}"><small>${manager(inn.side)} · ${inningsName(n)}</small><strong>${inn.r}/${inn.w}</strong> <b>${overs(inn.b)} ov</b></div>`).join('')}</div><p>${status}</p><div class="over">${balls(a.over)||'Waiting for the first ball'}</div><p class="lastball">${last?player(last.bow)+' to '+player(last.bat)+' · '+({W:'Wicket!',Wd:'Wide',0:'Dot ball',1:'1 run',4:'Four!',6:'Six!'}[last.event]||last.event+' runs'):'Opening pair · '+player(a.bat[0].id)+' & '+player(a.bat[1].id)}</p><div class="row wrap controls">${play}</div></div>
 <div class="tabs gap">${m.innings.map((x,n)=>`<button aria-pressed="${n===i}" onclick="scoreTab=${n===j?-1:n};render()">${inningsName(n)} · ${manager(x.side)}</button>`).join('')}</div>${scorecard(m.innings[i],i===j&&!done)}`
}

document.querySelector('nav button').insertAdjacentHTML('afterbegin',ico('cards'))
document.querySelector('nav button:nth-child(2)').insertAdjacentHTML('afterbegin',ico('help'))
fetch('/players.json').then(r=>r.json()).then(a=>{let rookie=0;for(const p of a)if(p.illustration){p.name='Newcomer '+(++rookie);p.match=''}db=a.sort((a,b)=>b.ovr-a.ovr);by=Object.fromEntries(db.map(p=>[p.id,p]));if(auth)refresh();else home();setInterval(()=>refresh(),650)})



// Magnetic buttons, pointer spotlight and card tilt. Delegated, so re-renders need no rebinding.
const finePointer=matchMedia('(hover:hover) and (pointer:fine)')
const magnets='.primary,.entry button,.carousel button:not(#featureName),nav button,.controls button,.toss button,.stage .row button,.close'
let magnet
function release(){if(magnet)magnet.style.translate='';magnet=null}
const local=(el,e)=>{const r=el.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top,r.width,r.height]}
document.addEventListener('pointermove',e=>{
 if(!finePointer.matches||motionPref.matches)return release()
 const el=e.target.closest(magnets)
 if(el!==magnet)release()
 if(el&&!el.disabled){const [x,y,w,h]=local(el,e),pull=v=>Math.max(-7,Math.min(7,v*.2))+'px';magnet=el;el.style.translate=pull(x-w/2)+' '+pull(y-h/2)}
 const lit=e.target.closest('.panel,.facts>div,.catalog button')
 if(lit){const [x,y,w,h]=local(lit,e);for(const [k,v] of [['mx',x+'px'],['my',y+'px'],['rx',(.5-y/h)*10+'deg'],['ry',(x/w-.5)*12+'deg']])lit.style.setProperty('--'+k,v)}
})
document.documentElement.addEventListener('pointerleave',release)

// Gliding pill behind the active (or, in the nav, hovered) item. Last position is kept per group so it survives re-renders.
const pills={},nav=$('nav')
function glide(group,target,key){
 let pill=group.querySelector(':scope>.glide')
 if(!pill){pill=document.createElement('span');pill.className='glide';pill.setAttribute('aria-hidden','true');group.prepend(pill)}
 pill.style.opacity=target?1:0
 if(!target)return delete pills[key]
 const next={translate:target.offsetLeft+'px '+target.offsetTop+'px',width:target.offsetWidth+'px',height:target.offsetHeight+'px'},prev=pills[key]
 Object.assign(pill.style,next);pills[key]=next
 if(prev&&(prev.translate!==next.translate||prev.width!==next.width))motion(pill,[prev,next],420)
}
function syncPills(){for(const key of ['units','tabs','chips'])for(const group of document.querySelectorAll('.'+key))glide(group,group.querySelector('[aria-pressed=true]'),key)}
for(const type of ['pointerover','focusin'])nav.addEventListener(type,e=>{const b=e.target.closest('button');if(b)glide(nav,b,'nav')})
for(const type of ['pointerleave','focusout'])nav.addEventListener(type,()=>glide(nav,null,'nav'))
const watcher=new MutationObserver(syncPills)
for(const el of [main,modal])watcher.observe(el,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-pressed','open']})
addEventListener('resize',syncPills)
document.fonts.ready.then(syncPills)
