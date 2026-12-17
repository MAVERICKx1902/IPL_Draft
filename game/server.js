const cricket=require('./match')
const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path')
const players=require('./players.json'),byId=new Map(players.map(p=>[p.id,p])),rooms=new Map()
const port=Number(process.env.PORT||3187),host=process.env.HOST||'127.0.0.1'
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const min={WK:1,BAT:3,AR:1,BOWL:3},max={WK:2,BAT:5,AR:4,BOWL:5}
function allowed(t,p){
 if(!p||t.xi.length>=11)return false
 let a=[...t.xi.map(x=>byId.get(x.id)),p],need=0
 if(a.filter(x=>x.foreign).length>4)return false
 let bowl=0
 for(let role in min){let n=a.filter(x=>x.role==role).length;if(n>max[role])return false
 if(role=='AR'||role=='BOWL')bowl+=n
 if(role==='BAT'||role==='WK')need+=Math.max(0,min[role]-n)}
 need+=Math.max(0,5-bowl,Math.max(0,1-a.filter(x=>x.role==='AR').length)+Math.max(0,3-a.filter(x=>x.role==='BOWL').length))
 return need<=11-a.length
}
const limit=t=>t.cash-30*(10-t.xi.length)
const inc=n=>n<100?5:n<200?10:n<500?20:n<1000?25:n<2000?50:100
const base=p=>p.ovr>=87?200:p.ovr>=82?150:p.ovr>=78?100:p.ovr>=74?75:p.ovr>=70?50:30
const next=g=>g.bid?g.bid+inc(g.bid):base(byId.get(g.current))
const taken=(g,id)=>g.teams.some(t=>t.xi.some(x=>x.id==id))
function teamLogo(value){
 if(!value)return {}
 if(typeof value!=='string'||value.length>100000||!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value))throw Error('Invalid logo')
 const png=Buffer.from(value.split(',')[1],'base64')
 if(png.length<33||png.toString('hex',0,8)!=='89504e470d0a1a0a'||png.readUInt32BE(16)!==128||png.readUInt32BE(20)!==128)throw Error('Invalid PNG dimensions')
 return {logo:value,logoId:crypto.randomBytes(16).toString('hex')}
}
function team(name,custom){
 const valid=Number.isInteger(custom?.badge)&&custom.badge>=0&&custom.badge<4&&Number.isInteger(custom.color)&&custom.color>=0&&custom.color<6
 return {custom:valid?{badge:custom.badge,color:custom.color,...teamLogo(custom.logo)}:undefined,name:String(name||'Manager').trim().slice(0,valid?36:20)||'Manager',cash:13000,xi:[],token:crypto.randomUUID(),ready:false,noms:[]}}
function start(g){
 let a=[...new Set(g.teams.flatMap(t=>t.noms))],pool=shuffle(players.filter(p=>!a.includes(p.id)))
 const half=g.teams.length/2 // 20 lots per team
 for(let [r,num] of Object.entries({WK:5,BAT:9,AR:7,BOWL:10}))a.push(...pool.filter(p=>p.role===r).slice(0,Math.ceil(num*half)).map(p=>p.id))
 a.push(...pool.filter(p=>!a.includes(p.id)).sort((a,b)=>b.ovr-a.ovr).slice(0,Math.max(0,20*g.teams.length-a.length)).map(p=>p.id))
 g.queue=shuffle(a);g.index=0;g.log=[];advance(g)
}
function advance(g){
 g.seq++;g.bid=0;g.lead=-1;g.passed=[];g.current=null;g.botAt=Date.now()+1600
 if(g.teams.every(t=>t.xi.length===11)){
  cricket.toss(g);return
 }
 while(g.index<g.queue.length){
  let id=g.queue[g.index++],p=byId.get(id)
  g.passed=g.teams.flatMap((t,i)=>allowed(t,p)&&limit(t)>=base(p)?[]:[i])
  if(g.passed.length<g.teams.length){g.phase='live';g.current=id;return}
 }
 g.phase='finish';g.turn=g.teams.reduce((best,t,i)=>t.xi.length<g.teams[best].xi.length?i:best,0)
}
function settle(g){
 if(g.lead>=0){let t=g.teams[g.lead];t.cash-=g.bid;t.xi.push({id:g.current,cost:g.bid})}
 g.log.unshift({id:g.current,who:g.lead,cost:g.bid});advance(g)
}
// No clock: a lot closes once nobody but the leader is still in.
function resolve(g){
 g.teams.forEach((t,i)=>{if(i!==g.lead&&!g.passed.includes(i)&&limit(t)<next(g))g.passed.push(i)})
 if(g.passed.length>=g.teams.length-(g.lead>=0?1:0))settle(g)
}
const hostOf=g=>g.teams.findIndex(t=>!t.ai)
const pickBest=(g,i)=>act(g,i,{type:'pick',seq:g.seq,id:options(g,g.teams[i])[0].id})
function rematch(g){
 delete g.match;delete g.bracket;delete g.champion
 g.teams=g.teams.filter(t=>!t.ai||g.bot)
 for(let u of g.teams){delete u.order;Object.assign(u,team(u.name,u.custom),{token:u.token,ai:u.ai})}
 g.phase='lobby';g.seq++;g.log=[]
}
function act(g,i,a){
 let t=g.teams[i],p=byId.get(a.id)
 if(a.type==='ready'&&(g.phase==='lobby'||g.phase==='result'&&g.champion)){
  t.ready=!t.ready
  if(g.bot)g.teams[1].ready=true
  const all=g.teams.every(x=>x.ready||x.ai)
  if(all&&g.phase==='result')rematch(g)
  else if(all&&g.bot)start(g)
  return
 }
 if(a.type==='start'&&g.phase==='lobby'){
  if(i!==hostOf(g)||g.teams.length<2||!g.teams.every((x,j)=>j===i||x.ready))throw Error('The host can start once everyone else is ready.')
  start(g);return
 }
 if(g.phase==='lobby'&&!t.ready&&a.type==='nom'&&p){
  if(t.noms.includes(a.id))t.noms=t.noms.filter(x=>x!==a.id)
  else if(t.noms.length<3)t.noms.push(a.id)
  return
 }
 if(a.seq!==g.seq)throw Error('The lot changed. Check the new card.')
 if(a.type==='skip'){
  if(i!==hostOf(g))throw Error('Only the host can do that.')
  if(g.phase==='live')settle(g)
  else if(g.phase==='finish')pickBest(g,g.turn)
  else if(g.phase==='toss')cricket.auto(g)
  return
 }
 if(a.type==='next'&&g.phase==='result'&&!g.champion&&i===hostOf(g)){cricket.toss(g);g.seq++;return}
 if(['toss','match','result'].includes(g.phase))return cricket.action(g,i,a,hostOf(g))
 if(g.phase==='finish'&&i===g.turn&&a.type==='pick'&&allowed(t,p)&&!taken(g,a.id)){
  g.current=a.id;g.lead=i;g.bid=30;settle(g);return
 }
 if(g.phase!=='live'||g.passed.includes(i)||g.lead===i)throw Error('Wait for the next turn.')
 if(a.type==='pass'){g.passed.push(i);resolve(g);return}
 if(a.type!=='bid'||!Number.isSafeInteger(a.value)||a.value<next(g)||a.value>limit(t))throw Error('Bid changed or outside your available purse.')
 g.bid=a.value;g.lead=i;g.botAt=Date.now()+1200+Math.random()*1200
 resolve(g)
}
function options(g,t){return players.filter(p=>!taken(g,p.id)&&allowed(t,p)).sort((a,b)=>b.ovr-a.ovr)}
function tick(g){
 if(g.match)return cricket.tick(g)
 if(Date.now()<g.botAt)return
 if(g.phase==='finish'&&g.teams[g.turn].ai)return pickBest(g,g.turn)
 if(g.phase!=='live')return
 const i=g.teams.findIndex((t,j)=>t.ai&&j!==g.lead&&!g.passed.includes(j))
 if(i<0)return
 const t=g.teams[i]
 let p=byId.get(g.current),cap=Math.min(limit(t),Math.round((t.cash/(11-t.xi.length))*Math.pow(1.09,p.ovr-80)*.9))
 let v=next(g)
 if(g.bid&&v+200<cap)v+=200
 act(g,i,{type:v<=cap&&(g.bid||Math.random()>.24)?'bid':'pass',value:v,seq:g.seq})
}
function state(g,i){
 let t=g.teams[i],live=g.phase==='live'
 return {...g,queue:undefined,bracket:undefined,lots:g.queue?.length,host:hostOf(g),me:i,now:Date.now(),teams:g.teams.map((u,j)=>({...u,custom:u.custom?{badge:u.custom.badge,color:u.custom.color,logoPath:u.custom.logoId?'/logo/'+g.code+'/'+u.custom.logoId:undefined}:undefined,token:undefined,noms:j===i?u.noms:undefined})),minBid:live?next(g):0,maxBid:limit(t),choices:g.phase==='finish'&&g.turn===i?options(g,t).map(x=>x.id):[]}
}
function api(a){
 if(a.type==='create'){
 let code;do{code=crypto.randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code))
 let g={code,phase:'lobby',seq:0,teams:[team(a.name,a.custom)],bot:!!a.bot,updated:Date.now()}
 if(g.bot)g.teams.push({...team('Coach AI'),ai:true});rooms.set(code,g);return {code,token:g.teams[0].token}
 }
 let g=rooms.get(a.code);if(!g)throw Error('Room not found. Check the code or create another room.')
 if(a.type==='join'){
 if(g.bot||g.teams.length>=10)throw Error('Room is full.')
 if(g.phase!=='lobby')throw Error('That auction has already started.')
 const t=team(a.name,a.custom);g.teams.push(t);return {code:g.code,token:t.token}
 }
 let i=g.teams.findIndex(t=>t.token===a.token);if(i<0)throw Error('Room not found. Join again.')
 g.updated=Date.now()
 if(a.type==='leave'){
  // Before the auction the seat is freed; after that the AI takes it over so nobody is stuck.
  if(g.phase==='lobby')g.teams.splice(i,1);else g.teams[i].ai=true
  if(g.teams.every(t=>t.ai))rooms.delete(g.code)
  return {}
 }
 tick(g);if(a.type!=='state')act(g,i,a);return state(g,i)
}
setInterval(()=>{for(let [k,g] of rooms)if(Date.now()-g.updated>7200000)rooms.delete(k);else tick(g)},300).unref()
const files=new Map(players.map(p=>['/Deck/'+p.file,path.join(__dirname,'../Deck',p.file)]))
if(require.main===module)http.createServer(async(req,res)=>{
 try{
 let u=new URL(req.url,'http://localhost').pathname
 if(u==='/api'&&req.method==='POST'){
 if(req.headers['content-type']!=='application/json')throw Error('JSON required')
 let data='';for await(let b of req){data+=b;if(data.length>104000)throw Error('Request too long')}
 res.setHeader('Content-Type','application/json');res.end(JSON.stringify(api(JSON.parse(data))));return
 }
 if(u.startsWith('/logo/')){
  const [, ,code,id]=u.split('/')
  const image=id&&rooms.get(code)?.teams.find(t=>t.custom?.logoId===id)?.custom?.logo
  if(!image){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':'image/png','X-Content-Type-Options':'nosniff','Cache-Control':'private, max-age=3600'})
  res.end(Buffer.from(image.split(',')[1],'base64'));return
 }
 if(u==='/')u='/index.html'
 let file=files.get(u)||(['/index.html','/app.js','/style.css','/players.json'].includes(u)&&path.join(__dirname,u))
 if(!file||!fs.existsSync(file)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'.png':'image/png','.css':'text/css','.js':'text/javascript','.json':'application/json','.html':'text/html; charset=utf-8'})[path.extname(file)])
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
 }catch(e){res.writeHead(400);res.end(JSON.stringify({error:e.message}))}
}).listen(port,host,()=>console.log('IPL Draft listening on '+host+':'+port))
module.exports={api,rooms,allowed,options}

