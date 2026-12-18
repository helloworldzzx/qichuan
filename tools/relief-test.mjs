import { Town,stamp } from '../src/sim.js'
import { RELIEF,DEADLINE,reliefGoals } from '../src/heritage.js'
import { idx } from '../src/world.js'
import {pathToFileURL} from 'node:url'
export function reliefPlay(policy='active',verbose=false) {
  const t=new Town({rule:3}),s=t.s
  const print=(...args)=>{if(verbose)console.log(stamp(s.day),...args)}
  const repaired=[]
  const reserves={food:300,wood:65,silk:4,coin:180,stone:18,herb:10,tea:12,fuel:200}
  const collect=k=>{
    const cells=t.world.land.filter(a=>t.resources[idx(a.x,a.z)]===k)
    t.sweep(k==='wood'?'cut':'mine',cells.slice(0,3))
  }
  function build(type,x,z,rot=0) {
    const r=t.place(type,x,z,rot)
    if(!r.ok)throw Error(type+': '+r.msg)
    return r.b
  }
  if(policy==='active'){
    collect('stone');collect('wood');collect('stone')
    for(const kind of ['fish','field','weave','market','hearth'])for(const b of t.groups[kind])if(t.repair(b.id))repaired.push(kind)
    build('bamboo',33,18)
    build('pine',33,23)
    build('ginkgo',26,16)
    // Queue the stonework after the first clearing crews return.
  }
  for(let i=s.day;i<DEADLINE;i++){
    if(s.pending){
      const n=s.pending.choices.findIndex(c=>t.afford(c.pay)&&!c.people)
      t.choice(policy==='active'?(s.pending.kind==='refugees'?0:n):2)
    }
    if(policy==='active'){
      const elapsed=i-90+24
      if(elapsed===30)build('corridor',26,15)
      if(elapsed===32||elapsed===41){collect('wood');collect('stone')}
      if(elapsed===34)build('fish',28,31,2)
      if(elapsed===44){
        const b=t.groups.weave[0]
        t.upgrade(b.id)
      }
      if(elapsed===53||elapsed===81) {
        const b=t.groups.field[elapsed===53?0:1]
        t.upgrade(b.id)
      }
      if(t.active('market')){
        for(const [j,o]of s.orders.entries())if(!o.done&&s.stock[o.k]>o.qty+reserves[o.k])t.fulfill(j)
        if(t.daysFood<10&&s.stock.coin>70)t.trade('food',30,false)
        if(s.stock.coin>240&&s.stock.wood<125)t.trade('wood',15,false)
        if(s.stock.tools<8&&s.stock.coin>150)t.trade('tools',6,false)
        if(s.stock.stone>95)t.trade('stone',10,true)
        if(s.stock.tea>56)t.trade('tea',8,true)
        if(s.stock.herb>111)t.trade('herb',8,true)
      }
      for(const k of Object.keys(RELIEF)){
        const spare=k==='silk'||k==='coin'?reserves[k]:k==='food'&&t.now.season===2?300:reserves[k]
        if(s.stock[k]>spare+(k==='coin'?200:k==='food'?30:20))t.donate(k)
      }
    }
    if(i%8===0)print('pop',t.pop,'mood',Math.round(s.mood),'stock',Object.values(s.stock).map(Math.floor),'paid',Object.values(s.heritage.paid),'idle',t.idle,'deals',s.stats.deals)
    if(s.ended||s.heritage.result)break
    t.tick()
  }
  return {policy,day:s.day,result:s.heritage.result,goals:reliefGoals(t),repaired,paid:s.heritage.paid,losses:s.stats.losses}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(reliefPlay('active',true))
  console.log(reliefPlay('idle'))
}
