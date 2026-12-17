// node game/test.js: plays whole rooms through the API.
const assert=require('node:assert'),{api,rooms}=require('./server')

function play(size,{bot=false,leaver=false}={}){
 const first=api({type:'create',name:'P0',bot}),code=first.code,g=rooms.get(code),tokens=[first.token]
 for(let i=1;i<size&&!bot;i++)tokens.push(api({type:'join',code,name:'P'+i}).token)
 const send=(i,type,extra={})=>api({code,token:tokens[i],type,seq:g.seq,...extra})
 if(bot)send(0,'ready')
 else{
  if(size===10)assert.throws(()=>api({type:'join',code,name:'late'}),/full/)
  assert.throws(()=>send(0,'start'),/ready/)
  for(let i=1;i<size;i++)send(i,'ready')
  send(0,'start')
  assert.throws(()=>api({type:'join',code,name:'late'}),size<10?/started/:/full/)
 }
 assert.equal(g.queue.length,20*g.teams.length)
 if(leaver)send(size-1,'leave')
 let matches=0,steps=0
 while(!g.champion){
  assert(++steps<5000,'stuck in '+g.phase)
  if(g.phase==='live'){
   const lot=g.seq,i=g.teams.findIndex((t,j)=>!t.ai&&!g.passed.includes(j)&&j!==g.lead)
   if(i<0){send(0,'skip');continue}
   const s=send(i,'state')
   if(g.seq!==lot)continue
   // one buyer per lot, then everyone else passes
   if(g.lead<0&&lot%g.teams.length===i&&s.maxBid>=s.minBid)send(i,'bid',{value:s.minBid});else send(i,'pass')
  }else if(g.phase==='finish'||g.phase==='toss')send(0,'skip')
  else if(g.phase==='match')send(0,'innings',{inning:g.match.innings.length})
  else{matches++;send(0,'next')}
 }
 assert.equal(matches+1,g.teams.length-1,'knockout match count')
 for(const t of g.teams){assert.equal(t.xi.length,11);assert(t.cash>=0)}
 assert.equal(new Set(g.teams.flatMap(t=>t.xi.map(x=>x.id))).size,11*g.teams.length)
 const humans=tokens.map((t,i)=>i).filter(i=>!g.teams[i].ai)
 for(const i of humans)send(i,'ready')
 assert.equal(g.phase,'lobby')
 rooms.delete(code)
}

for(let size=2;size<=10;size++)play(size)
play(4,{leaver:true})
play(2,{bot:true})

const a=api({type:'create',name:'host'}),b=api({type:'join',code:a.code,name:'guest'})
api({...a,type:'leave'})
assert.equal(api({...b,type:'state'}).host,0,'guest becomes host')
console.log('ok')
