import test from 'node:test'
import assert from 'node:assert/strict'
import {Town,box,date,yearStart} from '../src/sim.js'
import {pack,restore} from '../src/storage.js'
import {makeBuilding,buildingKey} from '../src/buildings.js'
import {depotSize} from '../src/depots.js'
import {travel} from '../src/atlas.js'
import {MEAT} from '../src/herds.js'
import {Music} from '../src/music.js'

const goal={x:24,z:23,yaw:.1,zoom:1,pitch:.65}
const load=town=>restore(structuredClone(pack({town,view:{goal}}))).town
function square(t,type,x,z,w,level){
  const a=[]
  for(let i=0;i<4;i++){
    const b=t.add(box(type,x+i%2*w,z+(i>>1)*w),true)
    b.lv=level
    a.push(b)
  }
  t.refresh(true)
  return a
}
test('联仓保留原货和占地，四座合建后容量为五座，可再次读档',()=>{
  for(const type of ['warehouse','barn']){
    const t=new Town({rule:2})
    const a=square(t,type,58,58,2,1)
    const k=type==='barn'?'food':'tea'
    t.gain(k,488,a[0])
    const stock=t.s.stock[k]
    const p=t.mergePlan(a[3])
    assert(!t.merge(a[3].id,'wrong'))
    const b=t.merge(a[3].id,p.signature)
    assert.equal(b.items[k],488)
    assert.equal(depotSize(b),4000)
    assert.equal(t.s.stock[k],stock)
    const u=load(t)
    assert.equal(u.at(61,61).id,b.id)
    assert.equal(u.at(61,61).items[k],488)
    assert(!u.movable(u.at(61,61)))
    assert.notEqual(buildingKey(b),buildingKey(a[0]))
    assert(makeBuilding(b).pos.every(Number.isFinite))
  }
})
test('满级大院合为一进、二进，保留床位与家庭余粮',()=>{
  const t=new Town({rule:2}),initial=t.beds
  for(let i=0;i<4;i++){
    const a=square(t,'court',52+i%2*6,52+(i>>1)*6,3,3)
    a[1].pantry={food:2,fuel:1}
    const p=t.mergePlan(a[0])
    assert(t.merge(a[0].id,p.signature))
  }
  const a=t.at(52,52)
  const b=t.merge(a.id,t.mergePlan(a).signature)
  assert.equal(b.merged,2)
  assert.equal(b.pantry.food,8)
  assert.equal(load(t).beds,initial+122)
  assert(makeBuilding(b).pos.every(Number.isFinite))
})
test('农历闰月随年份变化，全境切换共用日期',()=>{
  for(const [y,m] of [[3,6],[6,4],[9,2],[14,5],[19,11]]){
    const d=date(yearStart(y)+m*30)
    assert(d.leap&&d.month===m&&d.year===y)
    assert.equal(date(yearStart(y+1)).year,y+1)
  }
  const t=new Town({rule:2})
  t.s.day=498
  const a=travel(t,goal,1).town
  assert.equal(a.s.day,498)
  a.s.day+=8
  assert.equal(travel(a,goal,0).town.s.day,506)
})
test('落户需批准，可拒绝，可随存档保留申请',()=>{
  const t=new Town()
  t.s.day=191
  t.tick()
  assert.equal(t.s.pending.kind,'refugees')
  const u=load(t)
  assert(u.choice(2))
  assert.equal(u.pop,14)
  assert(!u.choice(0))
  assert.equal(u.s.nextArrivalYear,3)
})
test('开采按工日计，停工不损耗，耗尽停采',()=>{
  const t=new Town(),b=t.add(box('stone',16,23),true)
  assert.equal(t.quarryLife,yearStart(51))
  b.minedDays=t.quarryLife-1;b.paused=true;t.refresh(true)
  t.tick()
  assert.equal(b.minedDays,t.quarryLife-1)
  b.paused=false;t.refresh()
  t.tick()
  assert.equal(load(t).info(b).reason,'矿脉已尽')
  assert(new Town({rule:1}).quarryLife<t.quarryLife)
})
test('养殖超额时尊重粮仓空位，腾仓后自动处理',()=>{
  const t=new Town({rule:2}),b=t.add(box('ranch',56,58),true)
  b.sheep=4;b.keep=2;b.animal='pig'
  t.refresh(true);t.gain('food',10000);t.tick()
  assert.equal(b.sheep,4)
  t.gain('food',-MEAT);t.tick()
  assert.equal(b.sheep,3)
  t.gain('food',-MEAT);t.tick()
  assert.equal(b.sheep,2)
})
test('八景各有音高，连续达成有独立起音',()=>{
  const music=new Music({sound:true,ambience:50}),notes=[]
  music.ctx={currentTime:1}
  music.pluck=(n,d)=>notes.push([n,d]);music.sound=()=>{}
  for(let i=0;i<8;i++)music.scenic(i)
  assert.equal(notes.length,56)
  assert.equal(new Set(notes.filter((_,i)=>i%7===0).map(([n])=>n)).size,8)
  assert(notes[7][1]>notes[6][1])
})
test('八种民居升级后可区分，里正堂高层保留堂名',()=>{
  for(const lv of [1,2,3]){
    const models=new Set()
    for(let style=0;style<8;style++){
      const b={...box('house',0,0),style,lv}
      const m=makeBuilding(b)
      assert(m.pos.every(Number.isFinite))
      models.add(JSON.stringify(m.pos))
    }
    assert.equal(models.size,8)
  }
  const hall=makeBuilding({...box('hall',0,0),lv:9})
  assert.deepEqual(hall.labels.map(([,s])=>s),['勤政爱民','清正廉明','里正堂','政通人和'])
})
test('立冬和冬月自动制衣，棉衣降低柴薪消耗',()=>{
  const t=new Town()
  t.s.day=269;t.gain('silk',30);t.refresh()
  t.tick()
  assert.equal(t.s.stock.silk,30-Math.ceil(t.pop/3))
  assert.equal(t.s.winterWear,1)
  const warm=t.needFuel
  t.s.winterWear=0;t.refresh()
  assert(warm<t.needFuel)
  const prior=t.s.stock.silk
  t.s.day=299;t.refresh();t.tick()
  assert.equal(t.s.stock.silk,prior-Math.ceil(t.pop/9))
})
