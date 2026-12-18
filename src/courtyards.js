import {homeBeds,BOOK} from './catalog.js'
import {depotSize,filled} from './depots.js'
import {cells} from './world.js'

export const residence=b=>b?.type==='court'||b?.type==='house'&&!!b.merged
export const isWarehouse=b=>b?.type==='warehouse'||b?.type==='barn'
export const assemblyCost=(w,type='court')=>type==='court'?{wood:28*w,stone:20*w,silk:4*w,coin:60*w}:{wood:18*w,stone:13*w,coin:38*w}
export function compatible(t,b,first=b){
  return !!b&&b.type===first?.type&&(isWarehouse(b)||b.type==='court'&&b.lv===3)&&
    b.lv===first.lv&&!b.left&&!b.expansion&&!t.committed?.has(b.id)&&
    b.w===first.w&&b.d===first.d&&(b.merged||0)===(first.merged||0)
}
export function composition(t,ids){
  if(!Array.isArray(ids)||ids.length!==4||new Set(ids).size!==4)return null
  const group=ids.map(id=>t.get(id)),first=group[0]
  if(group.some(b=>!compatible(t,b,first)))return null
  const {type,w,lv}=first,home=type==='court'
  const after={type,w:w*2,d:w*2,lv,merged:(first.merged||0)+1,assembly:[...ids]}
  return {group,after,home,cost:assemblyCost(w,type),work:w*(home?20:12),cap:home?homeBeds(after):depotSize(after),signature:ids.join('-')}
}
export function temporaryBeds(b){
  return 4*homeBeds({type:'court',lv:3,merged:b.merged-1})
}

// The preview is reversible. Only after a valid placement do we exchange
// all four lots for one site. The snapshots contain no spendable inventory.
export function startAssembly(t,b){
  const s=t.s,group=b.assembly.map(id=>s.buildings.find(q=>q.id===id))
  const home=b.type==='court',goods=home?'pantry':'items'
  b[goods]=home?{food:0,tea:0,fuel:0,supplier:'仓库'}:{}
  b.parts=group.map(q=>{
    const {x,z,rot,work,priority}=q
    const part={x,z,rot,work,priority,order:s.buildings.indexOf(q),allocation:{}}
    if(home){
      if(q.pantry?.supplier)part.supplier=q.pantry.supplier
      part.residents=s.people.filter(p=>p.home===q.id).map(p=>p.id)
      for(const p of s.people)if(p.home===q.id)p.home=b.id
    }
    for(const [k,v] of Object.entries(q[goods]||{}))if(typeof v==='number'){
      part.allocation[k]=v
      b[goods][k]=(b[goods][k]||0)+v
    }
    for(const o of s.buildings)if(o.source===q.id)o.source=b.id
    return part
  })
  const at=Math.min(...b.parts.map(p=>p.order))
  s.buildings=s.buildings.filter(q=>q!==b&&!group.includes(q))
  s.buildings.splice(at,0,b)
}
export function canUndoAssembly(t,b){
  if(!b?.parts)return true
  let clear=true
  for(const p of b.parts)cells({x:p.x,z:p.z,w:b.w/2,d:b.d/2},(x,z,i)=>{
    if(t.byCell[i]&&t.byCell[i]!==b||t.bridgeEnds.has(i)||t.resources[i])clear=false
  })
  return clear
}
export function undoAssembly(t,b){
  const home=b.type==='court',s=t.s,goods=home?'pantry':'items'
  s.buildings=s.buildings.filter(q=>q!==b)
  // Return the CURRENT stock. Spending or harvesting while building cannot
  // change the total when cancelling, including after a save and reload.
  const old=b.parts.map((p,i)=>{
    const q={id:b.assembly[i],type:b.type,lv:b.lv,w:b.w/2,d:b.d/2,x:p.x,z:p.z,rot:p.rot,
      priority:p.priority,work:p.work,left:0,damage:0,limit:0,crop:0,paused:false,clear:[],haul:0}
    if(b.merged>1)q.merged=b.merged-1
    q[goods]=home?{food:0,fuel:0,tea:0,supplier:p.supplier||b.pantry?.supplier||'仓库'}:{}
    if(home)for(const person of s.people)if(person.home===b.id&&p.residents.includes(person.id))person.home=q.id
    return {q,order:p.order}
  })
  // Restore each original allocation when possible. If a resource was spent,
  // scale it down proportionally. Distribute newly acquired stock only after
  // that, so it cannot crowd existing goods out of their original warehouse.
  const extra={}
  for(const [k,v] of Object.entries(b[goods]))if(typeof v==='number'){
    const total=b.parts.reduce((sum,p)=>sum+(p.allocation?.[k]||0),0)
    for(let i=0;i<4;i++){
      const share=b.parts[i].allocation?.[k]||0
      if(share)old[i].q[goods][k]=share*Math.min(1,v/total)
    }
    if(v>total)extra[k]=v-total
  }
  for(const [k,v] of Object.entries(extra)){
    let left=v
    for(const {q} of old){
      const add=home?v/4:Math.min(left,Math.max(0,depotSize(q)-filled(q)))
      if(add>0)q[goods][k]=(q[goods][k]||0)+add
      left-=add
    }
  }
  for(const {q,order} of old.sort((a,c)=>a.order-c.order))s.buildings.splice(order,0,q)
  for(const o of s.buildings)if(o.source===b.id)o.source=old[0].q.id
}
export function handover(t,b){
  delete b.assembly
  delete b.parts
  t.log(b.type==='court'?'四合院落成，可住 '+homeBeds(b)+' 人。':
    BOOK[b.type].name+'联仓落成，容量增至 '+depotSize(b)+(b.type==='barn'?' 担。':' 份。'),'good')
}
