import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Town} from '../src/sim.js'
import {pack,restore} from '../src/storage.js'
import {manageHerd,penSize,MEAT,SHEEP_PRICE,BREED_DAYS} from '../src/herds.js'
import {Flock} from '../src/sheep.js'

const save=town=>structuredClone(pack({town,view:{goal:{x:17,z:24,zoom:1,pitch:.7,yaw:.4}}}))
const days=(t,n)=>{while(n--){if(t.s.pending)t.choice(2);assert(t.tick())}}
const pen=t=>t.place('ranch',16,23).b

test('建成空栏，购羊扣款，单羊与停工期间不繁殖，成对饲养八日添羊',()=>{
  const t=new Town(),b=pen(t)
  assert(!manageHerd(t,b,'buySheep',2))
  days(t,10)
  assert.equal(b.sheep,0)
  assert.equal(t.info(b).people.length,0)
  assert.equal(t.info(b).out.food,0)
  const coin=t.s.stock.coin
  assert(manageHerd(t,b,'buySheep',1))
  assert.equal(t.s.stock.coin,coin-SHEEP_PRICE)
  days(t,BREED_DAYS)
  assert.equal(b.bredDays,0)
  assert.equal(b.sheep,1)
  assert(manageHerd(t,b,'buySheep',1))
  assert(t.info(b).out.food>0)
  days(t,3)
  b.paused=true;t.refresh()
  days(t,3)
  assert.equal(b.bredDays,3)
  const a=restore(save(t)).town,f=a.get(b.id)
  f.paused=false;a.refresh()
  days(a,BREED_DAYS-3)
  assert.equal(f.sheep,3)
  assert.equal(f.bredDays,0)
})

test('羊群受圈舍容量约束，余羊按留养上限屠宰，仓满不损失羊只',()=>{
  const t=new Town({rule:2}),b=pen(t)
  assert(t.place('barn',14,18).ok)
  assert(manageHerd(t,b,'buySheep',2))
  assert(!manageHerd(t,b,'slaughter'))
  b.keep=penSize(b)
  days(t,5*BREED_DAYS)
  assert.equal(b.sheep,penSize(b))
  assert(!manageHerd(t,b,'buySheep',1))
  assert(manageHerd(t,b,'keepSheep',-1))
  t.gain('food',2000)
  assert(!manageHerd(t,b,'slaughter'))
  assert.equal(b.sheep,penSize(b))
  t.gain('food',-MEAT)
  assert(manageHerd(t,b,'slaughter'))
  assert.equal(b.sheep,penSize(b)-1)
  assert(manageHerd(t,b,'keepSheep',-1))
  t.gain('food',-100)
  const amount=t.s.stock.food
  assert(manageHerd(t,b,'slaughter'))
  assert.equal(b.sheep,b.keep)
  assert.equal(t.s.stock.food,amount+MEAT*(penSize(b)-1-b.keep))
  assert(!manageHerd(t,b,'slaughter'))
})

test('兼容旧存档的已养羊只，拒绝错误存栏记录和余额不足的购羊',()=>{
  const t=new Town(),b=pen(t)
  days(t,10)
  t.gain('coin',-t.s.stock.coin)
  assert(!manageHerd(t,b,'buySheep',2))
  assert.equal(b.sheep,0)
  const record=save(t),data=record.state.buildings.find(f=>f.id===b.id)
  data.sheep=-1
  assert.throws(()=>restore(structuredClone(record)))
  delete data.sheep;delete data.keep;delete data.bredDays
  const legacy=restore(record).town.get(b.id)
  assert.equal(legacy.sheep,legacy.w*legacy.d)
})

test('羊群动画随存栏更新，窄栏和最大栏不越界，空场无羊',()=>{
  const view={town:{groups:{}},project:()=>({x:100,y:100}),w:500,h:400,ppu:42}
  const flock=new Flock(new T.Group(),new T.MeshLambertMaterial())
  for(const [w,d] of [[1,1],[1,7],[8,1],[8,8]]){
    const b={id:28,x:3,z:6,w,d,sheep:0}
    view.town.groups.ranch=[b]
    b.sheep=penSize(b)
    let previous
    for(const time of [0,.5,1,3.5]){
      flock.update(view,time)
      assert.deepEqual(flock.batches.map(mesh=>mesh.count),[b.sheep,b.sheep,4*b.sheep,b.sheep,0,0])
      const data=flock.batches[0].instanceMatrix.array
      if(previous)assert.notDeepEqual(previous,data.slice(12,15))
      previous=data.slice(12,15)
      for(let i=0;i<b.sheep;i++){
        assert(data[16*i+12]>b.x&&data[16*i+12]<b.x+w)
        assert(data[16*i+14]>b.z&&data[16*i+14]<b.z+d)
      }
    }
    b.sheep=0
    flock.update(view,4)
    assert(flock.batches.every(mesh=>mesh.count===0))
  }
})
