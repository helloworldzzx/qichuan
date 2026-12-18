import test from 'node:test'
import assert from 'node:assert/strict'
import {Town} from '../src/sim.js'
import {idx} from '../src/world.js'
import {itinerary} from '../src/paths.js'
import {pack,restore} from '../src/storage.js'
import {buildingKey} from '../src/buildings.js'

const reload=town=>restore(structuredClone(pack({town,view:{goal:{x:23,z:24,yaw:.5,pitch:.68,zoom:1}}}))).town
const step=(t,n=1)=>{while(n--)assert(t.tick())}

test('选址同时接管排队中树石，清地、搬料、营建顺序正确',()=>{
  const t=new Town()
  const i=idx(13,24),j=idx(13,23)
  t.s.cleared[j]='tree'
  t.refresh(true)
  assert.equal(t.sweep('mine',[t.world.land[i]]).n,1)
  assert.equal(t.sweep('cut',[t.world.land[j]]).n,1)
  const p=t.place('house',13,23)
  assert(p.ok,p.msg)
  assert.equal(t.s.clearing.length,0)
  assert(p.wood&&p.stone)
  assert.equal(t.info(p.b).phase,'清地')
  const key=buildingKey(p.b)
  const a=reload(t),b=a.at(13,23),stone=a.s.stock.stone
  assert.equal(new Set(a.info(b).crew.map(w=>w.target)).size,a.info(b).crew.length)
  while(b.clear.length)step(a)
  assert.equal(a.s.stock.stone,stone+p.stone)
  assert.notEqual(buildingKey(b),key)
  assert.equal(a.info(b).phase,'搬料')
  step(a)
  assert.equal(a.info(b).phase,'施工')
  step(a,6)
  assert.equal(b.left,0)
  assert.equal(a.resources[i],'')
  assert.equal(a.resources[j],'')
})
test('不必先清空料场，工人可进入中间格，清完立即收料',()=>{
  const t=new Town()
  for(let z=58;z<63;z++)for(let x=58;x<63;x++)t.s.cleared[idx(x,z)]=1
  const center=idx(60,60)
  t.s.cleared[center]='tree'
  t.refresh(true)
  const {b,ok,msg}=t.place('yard',58,58,0,0,false,{w:5,d:5})
  assert(ok,msg)
  assert(!t.stores.yard.includes(b))
  const person=t.info(b).crew[0]
  assert.equal(person.target,center)
  assert(itinerary(t,person).some(p=>p.work&&Math.floor(p.x)===60&&Math.floor(p.z)===60))
  step(t)
  assert.equal(b.left,0)
  assert(t.stores.yard.includes(b)&&!b.items.wood)
  t.gain('wood',3,b)
  assert(reload(t).get(b.id).items.wood>0)
})
test('清理栽种的景观树前可撤工，读档仍可完整恢复，不覆盖住宅',()=>{
  const t=new Town(),tree=t.at(18,24)
  const p=t.place('well',18,24)
  assert(p.ok&&p.wood===1)
  const a=reload(t)
  assert(a.demolish(p.b.id))
  assert.equal(a.at(18,24).type,tree.type)
  assert.equal(a.at(18,24).id,tree.id)
  assert(!a.place('house',18,23).ok)
  assert.equal(a.at(18,24).type,tree.type)
  assert.equal(a.sweep('dirt',[{x:18,z:24}]).n,1)
  assert.equal(a.info(a.at(18,24)).phase,'清地')
  step(a,3)
  assert.equal(a.at(18,24).left,0)
})
test('新村里正堂也可在林中落址，读档后接着清地，不重复结算手动任务',()=>{
  const t=new Town({frontier:true})
  for(let x=22;x<25;x++)for(let z=22;z<25;z++)t.s.cleared[idx(x,z)]='tree'
  t.refresh(true)
  assert(t.place('hall',22,22).ok)
  assert.equal(t.hall.clear.length,9)
  assert.equal(t.info(t.hall).crew.length,9)
  t.tick(new Set(t.hall.clear.slice(0,4).map(([i])=>i)))
  const a=reload(t)
  assert.equal(a.hall.left,5)
  step(a,2)
  assert.equal(a.hall.left,0)
  assert.equal(a.s.stock.wood,168)
  assert.equal(a.stores.yard.length,0)
  assert.equal(a.s.unpacked.wood,168)
  assert.equal(a.count('hall'),1)
})
test('大地块中途停工只还原未清理的树木',()=>{
  const t=new Town()
  for(let x=60;x<63;x++)for(let z=60;z<63;z++)t.s.cleared[idx(x,z)]='tree'
  t.refresh(true)
  const p=t.place('field',60,60)
  assert(p.ok)
  const hands=t.info(p.b).crew.length
  assert(hands>3)
  step(t)
  const a=reload(t)
  assert.equal(a.get(p.b.id).clear.length,9-hands)
  assert(a.demolish(p.b.id))
  assert.equal(a.resources[idx(60,60)],'')
  assert.equal(a.resources[idx(62,62)],'wood')
})
