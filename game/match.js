const {randomInt}=require('node:crypto')
const players=new Map(require('./players.json').map(p=>[p.id,p]))
const batting=p=>p.ovr-({BOWL:29,AR:5,WK:0,BAT:0})[p.role]
const bowling=p=>p.ovr-(p.role==='AR'?6:0)
const side=(g,s)=>g.teams[g.match.pair[s]]
// Single elimination. With an odd count the team left over plays first in the next round.
function toss(g){
 if(!g.bracket){
  const alive=g.teams.map((t,i)=>i)
  for(let i=alive.length-1;i>0;i--){const j=randomInt(i+1);[alive[i],alive[j]]=[alive[j],alive[i]]}
  g.bracket={alive,next:[]}
  for(const t of g.teams){
   t.ready=false
   t.order=t.xi.map(x=>players.get(x.id)).sort((a,b)=>batting(b)-batting(a)).map(p=>p.id)
  }
 }
 const b=g.bracket,pair=b.alive.splice(0,2).sort((x,y)=>x-y)
 g.phase='toss'
 g.match={pair,final:!b.alive.length&&!b.next.length,innings:[],speed:1,paused:false,next:Date.now()+1500}
}
function advanceBracket(g){
 const b=g.bracket
 b.next.push(g.match.pair[g.match.victor])
 if(b.alive.length<2){b.alive.push(...b.next);b.next=[]}
 if(b.alive.length===1&&!b.next.length)g.champion=g.teams[b.alive[0]].name
}
function begin(g,side){
 const m=g.match,idx=m.innings.length
 const attack=g.teams[m.pair[1-side]].order.map(id=>players.get(id)).filter(p=>['AR','BOWL'].includes(p.role)).sort((a,b)=>bowling(b)-bowling(a)).slice(0,5)
 const bat=g.teams[m.pair[side]].order.map(id=>({id,r:0,b:0,fours:0,sixes:0,out:false}))
 const bowl=attack.map(p=>({id:p.id,b:0,r:0,w:0}))
 m.innings.push({side,bat,bowl,r:0,w:0,b:0,extra:0,pair:[0,1],over:[],history:[],limit:idx<2?120:6,target:idx%2?m.innings.at(-1).r+1:0})
 g.phase='match';m.next=Date.now()+1350
}
function decision(g,choice){
 const m=g.match
 m.choice=choice
 begin(g,choice==='bat'?m.winner:1-m.winner)
}
function ball(g,random=Math.random){
 const m=g.match,a=m.innings.at(-1),bat=a.bat[a.pair[0]],over=Math.floor(a.b/6)
 // Five bowlers rotate. The top two return for overs 19 and 20.
 const bow=a.bowl[[0,1,2,3,4,1,2,3,4,0,2,3,4,0,1,3,4,2,1,0][over]]
 const diff=batting(players.get(bat.id))-bowling(players.get(bow.id))
 const chase=a.target?(a.target-a.r)/(a.limit-a.b):0
 const risk=(a.limit===6||over>=16?.06:over<6?.016:0)+Math.max(0,Math.min(.05,(chase-1.6)*.04))
 const edge=Math.max(-.095,Math.min(.065,diff*.003))
 const wicket=.047+risk*.37-edge*.32
 const six=Math.max(.018,.063+edge*.52+risk*.65)
 const four=Math.max(.06,.129+edge*.57+risk*.45)
 let x=random(),event
 if(a.b%6===0&&a.over.at(-1)!=='Wd')a.over=[]
 if(x<.032&&a.over.filter(e=>e==='Wd').length<3){
  event='Wd';a.extra++;a.r++;bow.r++
 }else{
  x=(x-.032)/.968
  a.b++;bow.b++;bat.b++
  if(x<wicket){
   event='W';bat.out=true;bat.by=bow.id;bow.w++;a.w++
   if(a.w<(a.limit===6?2:10))a.pair[0]=a.w+1
  }else{
   x-=wicket
   event=x<six?6:x<six+four?4:x<six+four+.081?2:x<six+four+.087?3:x<six+four+.087+.37?1:0
   if(event===4)bat.fours++
   if(event===6)bat.sixes++
   bat.r+=event;bow.r+=event;a.r+=event
   if(event%2)a.pair.reverse()
  }
  if(a.b%6===0)a.pair.reverse()
 }
 a.over.push(event)
 a.last={bat:bat.id,bow:bow.id,event}
 const end=a.b===a.limit||a.w===(a.limit===6?2:10)||(a.target&&a.r>=a.target)
 if(end||(event!=='Wd'&&a.b%6===0))a.history.push({b:a.b,r:a.r,w:a.w,events:[...a.over]})
 if(!end)return
 if(!a.target){begin(g,1-a.side);return}
 if(a.r===a.target-1){begin(g,a.side);return}
 m.victor=a.r>=a.target?a.side:1-a.side
 const wickets=a.limit===6?2:10
 let n=m.victor===a.side?wickets-a.w:a.target-1-a.r
 m.margin=n+' '+(m.victor===a.side?'wicket':'run')+(n===1?'':'s')
 g.phase='result';m.paused=true;advanceBracket(g)
}
function tick(g){
 const m=g.match,now=Date.now()
 if(g.phase==='toss'&&now>=m.next&&side(g,m.winner??0).ai)auto(g)
 if(g.phase!=='match'||m.paused)return
 for(let i=0;i<12&&g.phase==='match'&&now>=m.next;i++){
  m.next+=1200/m.speed;ball(g)
 }
}
// Takes the pending toss step for an absent or AI manager.
function auto(g){
 const m=g.match
 if(m.winner===undefined)call(g,'heads')
 else decision(g,randomInt(2)?'bat':'bowl')
}
function call(g,face){
 const m=g.match
 m.call=face;m.face=randomInt(2)?'heads':'tails';m.winner=Number(m.call!==m.face);m.next=Date.now()+3000
}
function action(g,i,a,host){
 const m=g.match,s=m.pair.indexOf(i)
 if(g.phase==='toss'){
  if(a.type==='call'&&s===0&&m.winner===undefined&&['heads','tails'].includes(a.face)){
   call(g,a.face);return
  }
  if(a.type==='choose'&&m.winner===s&&['bat','bowl'].includes(a.choice)){decision(g,a.choice);return}
  throw Error('Waiting for the toss winner.')
 }
 if(g.phase!=='match'||i!==host)throw Error('The room host controls playback.')
 let inn=m.innings.at(-1)
 if(a.type==='pause')m.paused=!m.paused
 else if(a.type==='speed'&&[1,2,4].includes(a.speed))m.speed=a.speed
 else if(['step','over','innings'].includes(a.type)){
  if(a.inning!==m.innings.length)return
  const start=Math.floor(inn.b/6)
  do{ball(g)}while(g.phase==='match'&&inn===m.innings.at(-1)&&(a.type==='innings'||a.type==='over'&&Math.floor(inn.b/6)===start))
  if(a.type==='step')m.paused=true
 }else throw Error('Invalid match action.')
 m.next=Date.now()+1200/m.speed
}
module.exports={toss,tick,action,auto,ball}
