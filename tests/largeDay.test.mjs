import test from 'node:test'
import assert from 'node:assert/strict'
import {Town} from '../src/sim.js'
import {Life} from '../src/life.js'
import {idx} from '../src/world.js'
import {walk,itinerary} from '../src/paths.js'

function village(){
  const town=new Town({seed:318})
  while(town.pop<200)town.person(25)
  town.refresh(true)
  const life=Object.assign(Object.create(Life.prototype),{view:{town},actors:new Map(),carp:[],batches:[]})
  life.refreshRoutes()
  return {town,life}
}

test('两百人村庄种树与间伐只更新附近的行程和转场，改变布局仍重新寻路',()=>{
  const {town,life}=village()
  const before=new Map(life.actors)
  const [near,via,far]=before.values()
  const i=idx(60,60)
  town.s.cleared[i]=1
  town.refresh(false,true)
  life.refreshRoutes()
  near.path.push({x:59.5,z:59.5})
  via.via.push({x:60.5,z:60.5})
  far.step=.37
  town.s.cleared[i]='tree'
  town.refresh(false,true)
  town.s.cleared[idx(65,65)]='tree'
  town.refresh(false,true)
  life.refreshRoutes()
  const changed=()=>[...before].filter(([id,a])=>life.actors.get(id)!==a).length
  assert.equal(changed(),2)
  for(const a of [near,via]){
    const who=town.s.people.find(p=>p.id===a.id)
    assert.deepEqual(life.actors.get(a.id).path,itinerary(town,who))
  }
  assert.equal(life.actors.get(far.id).step,.37)
  const current=life.actors.get(near.id)
  current.path.push({x:60.5,z:60.5})
  town.s.cleared[i]=1
  town.refresh(false,true)
  life.refreshRoutes()
  assert.notEqual(life.actors.get(near.id),current)
  town.refresh(true)
  life.refreshRoutes()
  assert.equal(changed(),200)
})

test('换月保留日常路线，入冬只给需要领柴的住户增加行程',()=>{
  const {town,life}=village()
  const before=new Map(life.actors)
  town.s.day=30
  town.refresh()
  life.refreshRoutes()
  for(const [id,a] of before)assert.equal(life.actors.get(id),a)
  town.s.day=270
  town.refresh()
  life.refreshRoutes()
  const depot=town.depots('fuel').find(b=>b.items.fuel>0)
  assert(depot)
  assert([...life.actors.values()].some(a=>a.stops.includes(depot)))
  assert([...before].filter(([id,a])=>life.actors.get(id)===a).length>150)
})

test('共用的路线不串货，树木变化后重新检查斜向通行',()=>{
  const t=new Town({seed:318})
  const port=(x,z)=>({port:{x,z,i:idx(x,z)}})
  const a=port(58,58),b=port(60,60)
  for(let x=57;x<=61;x++)for(let z=57;z<=61;z++)t.s.cleared[idx(x,z)]=1
  t.refresh(true)
  const path=walk(t,a,b)
  assert.equal(path.length,3)
  path[1].load=true
  path.pop()
  const next=walk(t,a,b)
  assert.equal(next.length,3)
  assert(!next.some(p=>p.load))
  t.s.cleared[idx(59,58)]='tree'
  t.refresh(false,true)
  assert(walk(t,a,b).length>3)
})
