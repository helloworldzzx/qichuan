import { BOOK, KEYS } from './catalog.js'
import { distance } from './world.js'

export const materials=['wood','stone','fuel']
export const depotKind=k=>materials.includes(k)?'yard':k==='food'?'barn':'warehouse'
export const depotSize=b=>b.type==='yard'?225*b.w*b.d:BOOK[b.type].storage*(b.lv||1)*(b.parts?4*5**(b.merged-1):5**(b.merged||0))
export function filled(b,kind=b.type) {
  let n=0
  for(const [k,v] of Object.entries(b.items||{}))if(depotKind(k)===kind)n+=v
  return n
}
const remaining=(b,kind)=>Math.max(0,depotSize(b)-filled(b,kind))
export function storesFor(t,k,origin) {
  const stores=t.stores[depotKind(k)]
  if(!origin||stores.length<2)return stores
  return stores.slice().sort((a,b)=>distance(a,origin)-distance(b,origin)||Number(a.type==='hall')-Number(b.type==='hall')||a.id-b.id)
}
export function capacity(t,k) {
  if(k==='coin')return Infinity
  const kind=depotKind(k)
  return t.s.stock[k]+t.stores[kind].reduce((n,b)=>n+remaining(b,kind),0)
}
export function canRemoveDepot(t,b) {
  if(!['yard','barn','warehouse'].includes(b.type)||b.left)return true
  return t.stores[b.type].reduce((space,item)=>item===b?space:space+remaining(item,b.type),0)+1e-7>=filled(b)
}
function distribute(t,k,qty,origin) {
  const kind=depotKind(k)
  const stores=storesFor(t,k,origin)
  for(const b of stores){
    const before=b.items[k]||0
    const amount=qty>0?Math.min(qty,remaining(b,kind)):Math.max(qty,-before)
    if(!amount)continue
    b.items[k]=before+amount
    qty-=amount
    if(!qty)break
  }
  return qty
}
export function indexDepots(t) {
  const {s}=t
  t.stores={yard:[],barn:[],warehouse:[]}
  for(const b of s.buildings) {
    if((b.left&&!b.parts)||!BOOK[b.type].storage)continue
    b.items??={}
    if(b.type!=='hall')t.stores[b.type].push(b)
  }
  // Migrate old global inventories without discarding goods over the new physical limit.
  // Also relocate goods after removing a depot. Leave unaffected stores untouched.
  s.unpacked={}
  for(const k of KEYS)if(k!=='coin'){
    const amount=storesFor(t,k).reduce((sum,b)=>sum+(b.items[k]||0),0)
    if(Math.abs(s.stock[k]-amount)<1e-8)continue
    const left=distribute(t,k,s.stock[k]-amount)
    if(left>1e-8)s.unpacked[k]=left
  }
  if(t.hall)t.hall.items={}
}
export function moveGoods(t,k,qty,origin) {
  if(k==='coin')return qty
  if(qty>0&&!t.stores[depotKind(k)].length&&t.s.frontier){
    t.s.unpacked[k]=(t.s.unpacked[k]||0)+qty
    return qty
  }
  const loose=t.s.unpacked[k]||0
  const used=qty<0?Math.min(-qty,loose):0
  if(used)t.s.unpacked[k]-=used
  return qty-distribute(t,k,qty+used,origin)
}
