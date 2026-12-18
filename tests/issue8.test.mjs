import test from 'node:test'
import assert from 'node:assert/strict'
import {Town,box,date,yearStart,stamp} from '../src/sim.js'
import {pack,restore} from '../src/storage.js'
import {composition} from '../src/courtyards.js'
import {homeBeds} from '../src/catalog.js'
import {dayName,monthName} from '../src/lunisolar.js'
import {itinerary,outings,transferPath,walk,afloat} from '../src/paths.js'
import {windowAt} from '../src/trends.js'
import {springFestival,streets} from '../src/springFestival.js'
import {crest,groundY} from '../src/land.js'
import {makeBuilding} from '../src/buildings.js'
const capture=town=>structuredClone(pack({town,view:{goal:{x:22,z:25,zoom:1,yaw:0,pitch:.7}}}))
function cluster(t,type,w){
  const a=Array.from({length:4},(_,i)=>t.add(box(type,52+i%2*w,52+(i>>1)*w),true))
  a.forEach(b=>b.lv=3)
  t.refresh(true)
  return a
}
test('住宅逐级增容，只有四座满级大院能组成一进四合院',()=>{
  const t=new Town({rule:2})
  for(const [type,counts]of [['house',[4,5,6]],['court',[5,6,7]]]){
    const b=t.add(box(type,type==='court'?58:62,60),true)
    t.refresh(true)
    for(let i=0;i<counts.length;i++){
      assert.equal(t.info(b).beds,counts[i])
      assert.equal(homeBeds(b),counts[i])
      if(i!==2)assert(t.upgrade(b.id))
    }
  }
  for(const b of cluster(t,'house',2)){
    assert.equal(t.mergePlan(b),null)
    assert(!t.merge(b.id,''))
  }
  const u=new Town(),a=cluster(u,'court',3)
  a[1].lv=2
  assert.equal(u.mergePlan(a[0]),null)
  a[1].lv=3
  const p=u.mergePlan(a[3])
  assert.deepEqual(p.cost,{wood:84,stone:60,silk:12,coin:180})
  const s=structuredClone(u.s.stock)
  assert(!u.merge(a[3].id,p.signature))
  assert.deepEqual(u.s.stock,s)
  for(const [k,n] of Object.entries(p.cost))u.gain(k,n)
  const before=structuredClone(u.s.stock),request=composition(u,p.group.map(b=>b.id))
  const q=u.place('court',60,60,0,0,false,request.after)
  assert(q.ok&&q.b.left>0)
  assert(!u.info(q.b).beds)
  assert.equal(u.beds,14+28)
  assert(!u.merge(a[3].id,p.signature))
  const v=restore(capture(u)).town
  for(const [k,n] of Object.entries(p.cost))assert.equal(before[k]-v.s.stock[k],n)
  const b=v.get(q.b.id)
  for(let i=0;b.left&&i<75;i++){if(v.s.pending)v.choice(2);v.tick()}
  assert.equal(v.info(b).beds,30)
  assert.equal(v.beds,44)
  assert.equal(restore(capture(v)).town.beds,44)
  const geo=makeBuilding(v.get(b.id))
  // Count elevated roof vertices at the four outer edges, including the front wings.
  for(const edge of [0,2])for(const sign of [-1,1]){
    let n=0
    for(let i=0;i<geo.pos.length;i+=3)
      if(geo.pos[i+1]>.62&&geo.pos[i+edge]*sign>1.95&&Math.abs(geo.pos[i+2-edge])>.66)n++
    assert(n>60)
  }
})
test('旧村人数不变，暂住名额随安置收回，跨档不能刷新期限',()=>{
  const old=capture(new Town())
  delete old.state.housingV
  old.state.applicants=3
  for(const b of old.state.buildings)if(b.type==='house')b.lv=1
  const t=restore(old).town
  assert.equal(t.pop,14);assert.equal(t.beds,12);assert.equal(t.unsheltered,0)
  assert.equal(t.s.applicants,undefined)
  assert.deepEqual(t.s.lodging,{count:2,until:360})
  t.homes[0].lv=2;t.s.day=200;t.refresh(true)
  assert.equal(t.s.lodging.count,1)
  const u=restore(capture(t)).town
  assert.equal(u.s.lodging.until,360)
  u.s.day=360;u.refresh()
  assert(!u.s.lodging);assert.equal(u.unsheltered,1)
  u.refresh();assert.equal(restore(capture(u)).town.unsheltered,1)
})
test('传统月份、日期与闰月，迎春装饰只在正月初一至十四出现',()=>{
  const t=new Town()
  assert.equal(stamp(150),'1年荷月初一');assert.equal(stamp(359),'1年腊月三十')
  assert.equal(monthName(date(yearStart(3)+180)),'闰荷月')
  const names=Array.from({length:30},(_,i)=>dayName(i+1))
  assert.equal(new Set(names).size,30)
  assert(names.every(v=>v.length===2))
  const decor=streets(t)
  assert(decor.pos.every(Number.isFinite))
  assert(decor.labels.some(([,label])=>label==='迎春接福'))
  assert(decor.lights.length>10)
  for(const d of [0,13,14,15,29,30,360,373,374,375]){
    t.s.day=d
    assert.equal(springFestival(t),[0,13,360,373].includes(d))
  }
})
test('来访按年间隔且必须处理，安置空床数与消耗准确',()=>{
  const t=new Town()
  t.add(box('house',16,23),true);t.refresh(true);t.s.day=191
  assert(t.tick());assert.equal(t.s.pending.kind,'refugees')
  const {people,children}=t.s.pending.choices[0]
  assert(people>=16&&people<=25&&children>0)
  const food=t.s.stock.food
  assert(!t.tick());assert.equal(t.s.day,192)
  const v=restore(capture(t)).town
  assert.equal(v.s.pending.choices[1].people,4)
  assert(v.choice(1));assert.equal(v.s.stock.food,food-8)
  assert.equal(v.beds,v.pop);assert(!v.choice(1))
  for(let y=2;y<=15;y++){
    const due=v.s.nextArrivalYear
    v.s.day=yearStart(y)+228;v.refresh();v.holdEvent()
    assert.equal(v.s.pending?.kind==='refugees',y>=due)
    if(y>=due)assert([2,3].includes(v.s.nextArrivalYear-y))
    if(v.s.pending)assert(v.choice(2))
  }
})
test('换岗与搬运走拱桥，断桥后渡船，未完工的桥从岸上施工',()=>{
  const t=new Town(),end=t.at(35,23),bridge=t.at(31,25)
  const worker={...t.s.people[0],task:'搬料',job:end.id}
  end.source=t.groups.yard[0].id;end.material='wood'
  const trip=()=>itinerary(t,worker)
  const change=()=>transferPath(t,{x:20.35,z:15.55},{x:35.3,z:23.42})
  const onBridge=p=>t.at(Math.floor(p.x),Math.floor(p.z))===bridge
  for(const path of [trip(),change()]){
    assert(path.some(onBridge))
    assert(!path.some(p=>p.boat||afloat(t,p.x,p.z)))
  }
  t.demolish(bridge.id)
  assert(!walk(t,t.hall,end).length)
  for(const path of [trip(),change()]){
    assert(path.some(p=>p.boat))
    for(const [i,p] of path.entries()){
      if(i)assert(Math.hypot(p.x-path[i-1].x,p.z-path[i-1].z)<1.5)
      if(t.world.get(Math.floor(p.x),Math.floor(p.z)).ground==='water')
        assert(p.boat&&afloat(t,p.x,p.z))
    }
  }
  const site=t.place('bridge',31,25).b
  for(const p of t.info(site).crew){
    const path=itinerary(t,p)
    assert(path.at(-1).arrived)
    assert(path.every(o=>!afloat(t,o.x,o.z)))
  }
})
test('空闲成年人进茶楼和戏台，停业、病休和调岗会让出位置',()=>{
  const t=new Town({rule:2})
  t.s.day=91
  const tea=t.add(box('teahouse',16,23),true)
  const stage=t.add(box('theater',13,23),true)
  for(let i=0;i<6;i++)t.person(23)
  t.refresh(true)
  const plan=outings(t)
  assert.deepEqual([...new Set([...plan.values()].map(q=>q.activity))].sort(),['喝茶','看戏','唱戏'].sort())
  for(const [id,q] of plan){
    const p=t.s.people.find(o=>o.id===id)
    assert(p.age>=16&&!p.job&&!p.sick)
    const path=itinerary(t,p)
    const rest=path.filter(o=>o.activity===q.activity)
    assert(rest.length>=16)
    assert(rest.every(o=>!afloat(t,o.x,o.z)))
    if(q.activity==='唱戏')assert.equal(rest[0].height,.247)
  }
  const patient=plan.keys().next().value
  t.s.people.find(p=>p.id===patient).sick=3
  t.refresh()
  assert(!outings(t).has(patient))
  tea.paused=stage.paused=true;t.refresh()
  assert(!outings(t).size)
})
test('走势窗口以光标为中心，缩放及平移不越界',()=>{
  for(const n of [1,2,3,12,31,60,360])for(const pivot of [0,.3,1]){
    let span={first:0,count:n}
    const zoom=windowAt(0,n,n,pivot,true)
    assert.deepEqual(windowAt(zoom.first,zoom.count,n,pivot,false),span)
    for(let i=0;i<35;i++){
      span=windowAt(span.first,span.count,n,pivot,true)
      assert(span.first>=0&&span.first+span.count<=n)
    }
    assert.equal(span.count,Math.min(n,2))
    if(pivot===1)assert.equal(span.first,n-span.count)
    for(let i=0;i<35;i++)span=windowAt(span.first,span.count,n,pivot,false)
    assert.deepEqual(span,{first:0,count:n})
  }
})
test('三种地图的山顶源潭与崖沿连贯，远山让出山口',()=>{
  for(let map=0;map<3;map++){
    const w=new Town({map}).world,x=w.stream(0)
    for(let z=-4.4;z>=-10;z-=.2){
      const u=(Math.abs(z)-4.35)/6
      const center=x-1.24*Math.sin(u*Math.PI)+.69*Math.sin(u*2*Math.PI)+.13*Math.sin(21*u)
      const y=groundY(w,center,z)
      assert(y<crest&&y>crest-1.45)
    }
    for(let z=-23;z>-80;z-=1)assert(groundY(w,x,z)<crest)
    assert(groundY(w,x,-2)<-.15)
  }
})
