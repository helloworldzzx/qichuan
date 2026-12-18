import test from 'node:test'
import assert from 'node:assert/strict'
import {Town,box} from '../src/sim.js'
import {pack,restore} from '../src/storage.js'
import {fitBatch} from '../src/production.js'

const copy=t=>structuredClone(pack({town:t,view:{goal:{x:23,z:24,yaw:.54,zoom:1,pitch:.68}}}))
test('同村多家作坊共用上限，达到后闲置，消耗后重新分配',()=>{
  const t=new Town()
  const extra=t.add(box('forest',16,23,0),true)
  t.refresh(true)
  const idle=t.idle,b=t.groups.forest[0]
  assert(t.info(extra).active&&t.info(b).active)
  t.s.limits.wood=t.s.stock.wood+1
  t.refresh()
  assert.equal(t.production.wood,1)
  t.tick()
  assert.equal(t.s.stock.wood,t.s.limits.wood)
  assert.equal(t.idle,idle+4)
  assert.equal(t.info(b).reason,'已达生产上限')
  assert.equal(t.active('forest'),false)
  const reloaded=restore(copy(t)).town
  assert.equal(reloaded.s.limits.wood,t.s.limits.wood)
  assert.equal(reloaded.active('forest'),false)
  reloaded.pay({wood:6})
  reloaded.refresh()
  assert(reloaded.active('forest'))
  assert.equal(reloaded.idle,idle)
})
test('两种产物可分别限量，保留手动停工，旧存档默认不限产',()=>{
  const t=new Town()
  const b=t.add(box('gather',16,23,0),true)
  t.s.limits.food=0
  t.refresh(true)
  assert.equal(t.info(b).out.food,0)
  assert(t.info(b).out.herb>0)
  t.s.limits.herb=0
  t.refresh()
  assert.equal(t.info(b).active,false)
  b.paused=true
  t.s.limits={}
  t.refresh()
  assert.equal(t.info(b).active,false)
  const old=copy(t)
  delete old.state.limits
  assert.deepEqual(restore(old).town.s.limits,{})
  for(const limits of [{stone:-1},{tools:.5},{random:1},[]]){
    const data=copy(t)
    data.state.limits=limits
    assert.throws(()=>restore(data))
  }
})
test('最后一批按实际产量扣原料，食材加工按净增量结算',()=>{
  const v={out:{tools:2},input:{iron:.34,fuel:.28}}
  fitBatch(v,{tools:9},{tools:10},false)
  assert.deepEqual(v,{out:{tools:1},input:{iron:.17,fuel:.14}})
  const food={out:{food:6},input:{food:2,fuel:1}}
  fitBatch(food,{food:99},{food:100},false)
  assert.deepEqual(food,{out:{food:1.5},input:{food:.5,fuel:.25}})
})
