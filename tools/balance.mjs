import { Town,YEAR,stamp } from '../src/sim.js'
import { assess } from '../src/sights.js'
import { SIZE, idx,inside,clamp,hash,rim, line } from '../src/world.js'
import { BOOK, RANKS } from '../src/catalog.js'
import { pathToFileURL } from 'node:url'
import { restore,pack } from '../src/storage.js'

// Simple rule-based player. Only public building, trading, and time commands are used.
export function campaign(options={},verbose=false,maxDays=YEAR*9) {
  let t=new Town(options)
  // Preserve room for wood and stone in the shared starter yard.
  Object.assign(t.s.limits,{fuel:180,wood:145,stone:110,herb:70,tea:65,silk:95,tools:60,iron:40})
  t.refresh()
  let minFood=999,minMood=100,finish=0,worst=0,allQuests=0
  const print=(...args)=>{if(verbose)console.log(stamp(t.s.day),...args)}
  const first=[];let misses=0
  function building(type,spec=null) {
    const d=BOOK[type]
    if(!t.afford(d.cost)||t.s.rank<d.tier)return false
    let best=null
    for(const cell of t.world.land){
      if(cell.ground!=='grass'||t.at(cell.x,cell.z))continue
      const dist=Math.hypot(cell.x-22,cell.z-24)
      if(dist>22||!spec&&dist>10&&best?.score>1.2) continue
      const p=t.inspect(type,cell.x,cell.z,0)
      if(!p.ok)continue
      if(spec&&assess(t,spec.spec,p.b).score<=spec.score)continue
      let roads=0
      rim(p.b,(x,z,i)=>{if(t.roads.has(i))roads++})
      const score=(p.rate||1)+(p.road?.837:0)+roads*.025-dist*.032+(type==='well'&&t.nearby(p.b,'field',4)?.349:0)
      if(!best||best.score<score)best={score,b:p.b}
    }
    if(!best){misses++;return false}
    const b=best.b
    const p=t.place(b.type,b.x,b.z,b.rot)
    if(!p.ok)throw Error(p.msg)
    if(!p.road&&!spec&&d.staff)connect(p.b)
    first.push(p.b.type)
    print('build',type,b.x,b.z)
    return true
  }
  function connect(b) {
    let route
    rim(b,(x,z,i)=>{
      if(t.byCell[i])return
      for(const n of t.roads) {
        const p={x:n%SIZE,z:Math.floor(n/SIZE)}
        if(Math.hypot(p.x-x,p.z-z)>10)continue
        for(const dir of [true,false]){
          const pts=line({x,z},p,dir)
          if(route&&route.length<=pts.length)continue
          if(pts.every(a=>t.roads.has(idx(a.x,a.z))||(!t.at(a.x,a.z)&&t.world.get(a.x,a.z).ground==='grass')))route=pts
        }
      }
    })
    if(route)t.sweep('dirt',route)
  }
  function collect(k) {
    const cells=t.world.land.filter(a=>t.resources[idx(a.x,a.z)]===k).sort((a,b)=>Math.hypot(a.x-26,a.z-18)-Math.hypot(b.x-26,b.z-18))
    if(cells.length)t.sweep(k==='wood'?'cut':'mine',cells.slice(0,2))
  }
  for(let i=0;i<maxDays;i++){
    const s=t.s,a=s.stock
    for(const b of t.groups.field||[])if(!b.seedling&&t.now.season<2)t.chooseCrop(b.id,'rice')
    if(s.pending) {
      const e=s.pending
      const option=e.choices.findIndex(c=>t.afford(c.pay)&&(!c.people||t.beds-t.pop>=c.people)&&(!c.pay.food||t.daysFood>=14))
      print(e.title,option)
      t.choice(option)
    }
    if(s.ended)break
    if(t.quest?.done){print('achieved',t.quest.name);t.claim()}
    if(s.quest===9&&!allQuests)allQuests=s.day
    if(s.rank<9&&t.rankUp('farm'))print('upgrade',s.rank+1)
    if(s.rank===9&&!finish)finish=s.day
    if(t.active('market')){
      for(const [j,o] of s.orders.entries())if(!o.done&&a[o.k]>=o.qty+({food:240,fuel:220,wood:82,stone:55,silk:32,herb:15,tea:20}[o.k]))t.fulfill(j)
      if(t.daysFood<14)t.trade('food',30,false)
      if(t.now.season===3&&t.daily('fuel')<0&&a.fuel<100)t.trade('fuel',20,false)
      if(s.rank>=8&&a.fuel>400)t.trade('fuel',20,true)
      if(s.rank>=8&&a.wood<145)t.trade('wood',15,false)
      if(a.wood>260)t.trade('wood',30,true)
      if(a.tools>25)t.trade('tools',6,true)
      if(a.herb>55)t.trade('herb',8,true)
      if(a.tea>55)t.trade('tea',8,true)
      if(a.silk>85)t.trade('silk',5,true)
      if(a.stone>180)t.trade('stone',20,true)
      if(a.food>460&&a.food>t.capacity('food')*.88)t.trade('food',30,true)
      if(a.coin>240&&a.stone<48)t.trade('stone',10,false)
      if(a.coin>320&&a.wood<58)t.trade('wood',15,false)
    }
    if(i%4===0&&i<160) {
      if(a.stone<50)collect('stone')
      if(a.wood<60)collect('wood')
    }
    if(t.count('yard')>=2)Object.assign(s.limits,{fuel:380,wood:280,stone:210})
    s.builders=3
    if(!t.sites.length) {
      const n=k=>t.count(k)
      const stages=[
        ['fish',2],['house',4],['well',1],['fuel',1],['stone',1],['market',1],['iron',1],['smith',1],['barn',1],['forest',2],['field',2],['house',7],
        ['garden',1],['house',8],['gather',1],['house',9],['fuel',2],['yard',2],['fish',3],['court',1],['tea',1],
        ['weave',1],['mulberry',1],['dock',1],['clinic',1],['school',1],['stone',2],['field',3],
        ['teahouse',1],['kitchen',1],['forest',3],['hearth',2],['barn',2],['fish',4],['court',2],['park',1],['theater',1],['field',4],['court',3],['house',12],['pagoda',1],
        ['barn',3],['ranch',1],['fish',5],['court',4],['clinic',2],['barn',4],['fish',6],['court',5],['clinic',3],['house',18],['court',6]
      ]
      for(const [key,count]of stages)if(n(key)<count&&building(key))break
      if(!t.sites.length&&t.scenic.size<5){
        for(const sight of t.sights){
          if(sight.achieved||!sight.center)continue
          if(sight.rows.some(([,have,need,key])=>have<need&&building(key,sight)))break
        }
      }
    }
    if(i%8===0){
      print('pop',t.pop,'mood',Math.round(s.mood),'stock',Object.values(a).map(Math.floor).join(','),'idle',t.idle,'qs',s.quest,'short',t.short)
      t=restore(JSON.parse(JSON.stringify(pack({town:t,view:{goal:{}}})))).town
    }
    minFood=Math.min(minFood,a.food)
    minMood=Math.min(minMood,s.mood)
    worst=Math.max(worst,t.short)
    t.events.length=0
    t.tick()
    if(finish&&allQuests&&i>Math.max(finish+YEAR,YEAR*4))break
  }
  const s=t.s
  return {town:t,summary:{seed:s.seed,map:s.map,rule:s.rule,rank:s.rank,pop:t.pop,losses:s.stats.losses,quests:s.quest,finish,allQuests,minFood:Math.floor(minFood),minMood:Math.floor(minMood),worst,misses,finalDay:s.day}}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const verbose=!!process.argv.includes('--verbose')
  const results=[]
  for(const rule of [0,1])for(const map of [0,1,2]){
    const {summary}=campaign({rule,map},verbose)
    results.push(summary)
  }
  console.table(results)
  if(results.some(v=>v.rank<9||v.quests<9))process.exitCode=1
}
