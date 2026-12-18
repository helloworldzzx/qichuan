import {syncCalendar} from './lunisolar.js'
import {Town} from './sim.js'
import {hash} from './world.js'
import {expansions,regionMap,regions,unlockPrices} from './regions.js'

export const villages=[
  ['本乡',0],['鹿鸣涧',160],['白鹭汀',220],
  ['松风坳',280],['锦溪',360],['莲花渡',440],
  ['晚照湾',580],['云岩里',720],['千帆埠',960],
  ...expansions.map(r=>[r.name,0])
]
export function atlasOf(town){
  if(town.atlas)return town.atlas
  // A standalone region record has no base village to invent. Retain
  // its real slot when the player later visits a second village.
  const current=regions[town.s.map]?.slot??0
  const a={seed:town.s.regionSeed??town.s.seed,current,others:{}}
  if(current)a.origin=current
  return a
}
export function plot(town,i){
  const a=atlasOf(town),current=i===a.current
  const s=current?town.s:a.others[i]?.state
  const [name]=villages[i]
  const map=s?.map??regionMap(i)??(i+1)%3
  const purchased=[a.current,...Object.keys(a.others).map(Number)].filter(n=>n!==0&&regionMap(n)==null).length
  const reclaim=!!s?.ended
  // Free first visits to the coast and oasis do not waive a lost deed.
  // Older records have no paid price, so use the original base price.
  const cost=reclaim?s.deedCost||unlockPrices[map]||1200:
    unlockPrices[map]??Math.round(1200*1.75**purchased/50)*50
  return {current,state:s,reclaim,cost:town.free||s&&!reclaim?0:cost,name:s?.name??name,map,region:regions[map],
    seed:s?.seed??1+Math.floor(hash(a.seed,i,803)*999999)}
}
export function accounts(town){
  const a=atlasOf(town)
  return [[a.current,town.s],...Object.entries(a.others).map(([id,o])=>[+id,o.state])]
}
export const living=t=>accounts(t).filter(([,s])=>!s.ended)
export const balance=t=>living(t).reduce((sum,[,s])=>sum+Math.floor(s.stock.coin),0)
export function travel(town,goal,i,payment=null) {
  const a=atlasOf(town)
  if(!Number.isInteger(i)||!villages[i]||i===a.current||town.s.pending)return null
  const {cost,state,reclaim,name,map,seed}=plot(town,i)
  const purchase=!state||reclaim
  if((purchase&&town.s.ended)||(reclaim&&!payment))return null
  const sources=living(town)
  if(purchase&&payment&&Object.keys(payment).some(id=>!sources.some(([n])=>String(n)===id)))return null
  let remaining=cost
  const charges=sources.map(([id,s])=>{
    const n=!purchase?0:payment?Number(payment[id]??0):Math.min(remaining,Math.floor(s.stock.coin))
    remaining-=n
    return [id,s,n]
  })
  if(purchase&&(remaining!==0||charges.some(([,s,n])=>!Number.isSafeInteger(n)||n<0||n>s.stock.coin)))return null
  // Paused villages are plain save records. Never nest atlases or run inactive simulations.
  const next=!purchase?new Town({save:structuredClone(state)}):
    new Town({frontier:true,name,map,seed,rule:town.s.rule===3?0:town.s.rule})
  // The calendar advances everywhere. Only the active village runs production.
  const day=Math.max(town.s.day,...sources.map(([,s])=>s.day))
  if(next.s.day<day){
    syncCalendar(next.s,day)
    next.refresh(true)
  }
  const view=purchase?null:a.others[i]?.view
  if(purchase){
    next.s.deedCost=cost
    if(reclaim)next.s.playSeconds=state.playSeconds||0
    for(const [id,s,n] of charges)if(n){
      if(id===a.current)town.pay({coin:n})
      else {s.stock.coin-=n;s.monthOut.coin+=n}
    }
    town.log(cost?'以 '+cost+' 文'+(reclaim?'重新购下':'置下')+'「'+name+'」的地契。':'免费开辟「'+name+'」。','good',false)
    if(regions[map])next.log(regions[map].tip,'info',false)
  }
  const others={...a.others,[a.current]:{state:structuredClone(town.s),view:{...goal}}}
  delete others[i]
  next.atlas={...a,current:i,others}
  return {town:next,view}
}
