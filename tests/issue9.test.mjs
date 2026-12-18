import test from 'node:test'
import assert from 'node:assert/strict'
import {Town,box} from '../src/sim.js'
import {composition} from '../src/courtyards.js'
import {pack,restore} from '../src/storage.js'
import {dailyWork} from '../src/labor.js'
import {roadLanes} from '../src/paths.js'
import {makeBuilding,buildingKey} from '../src/buildings.js'
import {riverMouths,groundY} from '../src/land.js'
import {scoreFor,songs} from '../src/scores.js'
import {newRound,playRound,moveRound,occasion,validRound} from '../src/diversions.js'
import {solution} from './puzzleSteps.mjs'

const capture=town=>structuredClone(pack({town,view:{goal:{x:23,z:25,zoom:1,yaw:0,pitch:.7}}}))
const reload=t=>restore(capture(t)).town
const advance=(t,b)=>{
  let days=0
  while(b.left&&days++<160){
    if(t.s.pending)t.choice(2)
    t.tick()
  }
  assert(!b.left)
  return days
}
function project(occupied=false){
  const t=new Town({rule:2})
  t.s.day=100
  const ids=[]
  for(const [x,z]of [[58,58],[62,58],[58,62],[62,62]]){
    const b=t.place('court',x,z).b
    b.lv=3;ids.push(b.id)
    if(ids.length===1)t.place('house',66,58)
  }
  for(let z=58;z<=64;z++)assert(t.place('road',61,z).ok)
  t.s.rule=0;t.refresh(true)
  if(occupied){
    for(let i=0;i<26;i++)t.person(24)
    t.refresh()
    for(const n of ids)t.get(n).pantry={food:10,tea:1,fuel:4,supplier:'仓库'}
    assert.equal(new Set(t.s.people.filter(p=>ids.includes(p.home)).map(p=>p.home)).size,4)
  }
  const p=composition(t,ids)
  assert.equal(t.mergePlan(t.get(ids[0])),null)
  assert(!composition(t,ids.slice(1)))
  assert(!composition(t,[ids[0],...ids.slice(0,3)]))
  assert(!composition(t,[...ids.slice(1),t.hall.id]))
  assert(!t.inspect('court',52,51,0,0,p.after).ok)
  for(const [k,v] of Object.entries(p.cost))t.gain(k,v)
  const old={...t.s.stock}
  assert(!t.place('court',60,58,0,0,false,p.after).ok)
  assert.deepEqual(t.s.stock,old)
  const result=t.place('court',52,51,0,0,false,p.after)
  assert(result.ok,result.msg)
  const b=result.b
  assert.equal(b.left,60)
  assert.equal(b.haul,12)
  assert.equal(b.w,6)
  assert.equal(b.d,6)
  assert.equal(t.committed.size,4)
  for(const id of ids){
    assert(!t.movable(t.get(id)))
    assert(!t.demolish(id))
  }
  assert(!t.movable(b))
  assert(!composition(t,ids))
  return {t,old,ids,id:b.id}
}
test('隔街合院工程读档后仍保留原宅快照，拒绝重复占用，撤工退料',()=>{
  const {t,old,ids,id}=project()
  const record=capture(t)
  const b=record.state.buildings.find(q=>q.id===id)
  b.assembly[1]=ids[0]
  assert.throws(()=>restore(record))
  const u=reload(t)
  assert.equal(u.committed.size,4)
  assert(u.demolish(id))
  assert.equal(u.committed.size,0)
  for(const k of ['wood','stone','silk','coin'])assert.equal(u.s.stock[k],old[k])
  for(const n of ids)assert(u.movable(u.get(n)))
  assert(composition(u,ids))
})
test('非连续住户在开工时携存粮入住，街道保留，成院可带着进数和余粮迁建',()=>{
  const {t,id,ids}=project(true)
  const u=reload(t),b=u.get(id)
  const original=u.s.people.filter(p=>p.home===id)
  const neighbours=u.s.people.filter(p=>p.home!==id)
  assert(original.length)
  assert.equal(u.info(b).tempBeds,28)
  assert.equal(b.pantry.food,40)
  assert.equal(b.pantry.fuel,16)
  assert(ids.every(n=>!u.get(n)))
  const addresses=neighbours.map(p=>p.home)
  b.clear=[];b.haul=0;b.left=.01
  u.refresh(true)
  assert(advance(u,b)===1)
  assert(original.every(p=>p.home===id))
  assert.deepEqual(neighbours.map(p=>p.home),addresses)
  assert(b.pantry.food>0&&b.pantry.fuel>0)
  assert(ids.every(n=>!u.get(n)))
  assert.equal(u.at(61,59).type,'road')
  assert.equal(u.info(b).beds,30)
  assert(u.movable(b))
  const {food}=b.pantry
  const before=u.s.stock.coin
  const r=u.place('court',58,66,1,id)
  assert(r.ok,r.msg)
  assert.equal(b.pantry.food,food)
  assert.equal(before-u.s.stock.coin,5)
  assert.equal(b.left,30)
  const cancel=reload(u)
  assert(cancel.canReturn(cancel.get(id)))
  assert(cancel.demolish(id))
  assert.equal(cancel.at(52,51).id,id)
  assert.equal(cancel.info(cancel.get(id)).beds,30)
  assert.equal(cancel.get(id).pantry.food,food)
  assert.equal(cancel.s.stock.coin,before)
  const v=reload(u),c=v.get(id)
  assert.equal(c.merged,1)
  assert.equal(c.w,6)
  assert.equal(c.rot,1)
  advance(v,c)
  assert.equal(v.info(c).beds,30)
  assert(v.movable(c))
  assert.equal(c.movedFrom,undefined)
})
test('空闲成年人增援所有工地，优先人数不再限制总数，人多工期缩短',()=>{
  const run=n=>{
    const t=new Town()
    for(const b of t.built)b.paused=true
    for(let i=0;i<n;i++)t.person(32)
    t.s.builders=1
    const jobs=[t.add(box('house',56,56)),t.add(box('house',59,56))]
    for(const b of jobs){b.left=b.work=70;b.clear=[];b.haul=0}
    t.refresh(true)
    assert.equal(t.idle,0)
    assert.equal(t.workers.length,t.available.length)
    const crews=jobs.map(b=>t.info(b).crew.length)
    assert(Math.min(...crews)>3&&Math.abs(crews[0]-crews[1])<=1)
    const rate=dailyWork(t,jobs[0])
    t.tick()
    assert(Math.abs(70-jobs[0].left-rate)<1e-6)
    return advance(t,jobs[0])
  }
  assert(run(10)<run(0))
})
test('预留工匠和自动增派跨批次分配，三处工地各先得一人',()=>{
  const t=new Town()
  for(const b of t.built)b.paused=true
  for(const p of t.available.slice(3))p.sick=3
  const sites=[52,56,60].map(x=>t.add(box('house',x,58)))
  t.s.builders=1;t.refresh(true)
  assert.deepEqual(sites.map(b=>t.info(b).crew.length),[1,1,1])
  assert.equal(t.idle,0)
})
test('运输途中不因别处交货而换岗，提前到场者不重复计算搬料',()=>{
  const t=new Town()
  for(const b of t.built)b.paused=true
  const a=t.place('house',16,23).b
  const b=t.add(box('house',55,60))
  b.haul=2
  t.s.builders=1;t.refresh(true)
  const carriers=t.info(a).crew.concat(t.info(b).crew)
  const early=t.info(a).staging.concat(t.info(b).staging)
  assert.equal(t.idle,0)
  assert.equal(carriers.length,4)
  assert.equal(early.length,t.available.length-4)
  const busy=carriers.slice(1).map(p=>[p.id,p.job])
  t.tick(new Set(['搬料:'+a.id+':'+carriers[0].id,...early.map(p=>'施工:'+p.job+':'+p.id)]))
  assert.equal(a.haul,1);assert.equal(b.haul,2)
  assert.equal(a.left,a.work)
  assert.deepEqual(t.info(a).crew.concat(t.info(b).crew).map(p=>[p.id,p.job]),busy)
  assert.equal(new Set(t.workers.map(p=>p.id)).size,t.available.length)
})
test('同一路段分三排走，窄桥、登船和工作点不偏移',()=>{
  const t=new Town({rule:2})
  for(let x=54;x<59;x++)t.place('road',x,57)
  const path=Array.from({length:5},(_,i)=>({x:54.5+i,z:57.5}))
  path[4].boat=true
  const lanes=[3,4,5].map(id=>roadLanes(t,path,id))
  assert.deepEqual(lanes.map(l=>l[2].z),[57.246,57.5,57.754])
  for(const l of lanes){assert.equal(l[4].z,57.5);assert.equal(l[2].x,56.5)}
  assert.equal(path[2].z,57.5)
})
test('立冬露天作物收垄，保留偏好，暖棚例外，冬季果树无鲜果',()=>{
  const t=new Town(),b=t.groups.field[0]
  b.growth=8;b.crop=11;b.harvest=4
  const key=b.seedling
  t.s.day=269;t.refresh(true);t.tick()
  assert.equal(t.now.season,3)
  assert.equal(b.seedling,key)
  assert.equal(b.growth+b.harvest+b.crop,0)
  assert.equal(t.info(b).reason,'休耕')
  const maxY=m=>m.pos.reduce((h,y,i)=>i%3===1?Math.max(h,y):h,0)
  assert(maxY(makeBuilding(b,4))<.16)
  const covered=makeBuilding({...b,greenhouse:true},4)
  assert(maxY(covered)>.22)
  assert(!covered.kinds.includes(3)&&!covered.kinds.includes(5))
  for(const type of ['tea','garden','mulberry','orchard']){
    const p={...box(type,60,60),lv:1,id:981,growth:99,seedling:'apple',harvest:20}
    assert.notEqual(buildingKey(p,2),buildingKey(p,4))
    const cold=makeBuilding(p,4),warm=makeBuilding(p,2)
    if(type==='orchard'){
      const apple=m=>m.rgb.some((r,i)=>i%3===0&&r>.5&&m.rgb[i+1]<.10&&m.rgb[i+2]<.04)
      assert(warm.kinds.includes(2)&&apple(warm))
      assert(!cold.kinds.includes(2)&&!apple(cold))
    }else assert(cold.pos.length<warm.pos.length,type)
  }
})
test('第二处河口开洞，与水面相接，主瀑布不重复建洞',()=>{
  for(const map of [0,1,2])for(const seed of [318,19,6093,41386]){
    const {world}=new Town({seed,map})
    const portals=riverMouths(world)
    assert(portals.length>0)
    for(const p of portals){
      assert(p.angle||Math.abs(p.x-world.stream(0))>p.r)
      assert(groundY(world,p.x-p.s*1.5,p.z-p.c*1.5)<0)
    }
  }
})
test('初仓、升级和联仓均有独立牌匾，门内影壁有福字',()=>{
  for(const [type,label] of [['barn','聚丰仓'],['warehouse','百货仓']])for(const lv of [1,2,3])for(const merged of [0,1]){
    const b={...box(type,60,60),w:2<<merged,d:2<<merged,lv,merged}
    const m=makeBuilding(b)
    assert(m.labels.some(a=>a[1]===label))
    assert(m.pos.every(Number.isFinite))
  }
  const m=makeBuilding({type:'court',merged:1,lv:3,w:6,d:6,id:91})
  assert(m.labels.some(a=>a[1]==='福'))
})
test('四季和年节可听到十六首不同曲目，音符与时值有效',()=>{
  const played=new Set()
  for(const term of [0,1,3,8,14,19])for(let i=0;i<8;i++){
    const s=scoreFor({now:{term:term===1?0:term,month:Math.floor(term/2)+1,day:term===1?15:1,season:Math.floor(term/6)}},i,false)
    assert.equal(s.notes.length,32)
    assert(s.notes.every(n=>n===null||Number.isFinite(n))&&s.beat>0)
    played.add(s.name)
  }
  assert(played.size>=16)
  assert.equal(played.size,songs.length)
})
test('三种小游戏的随机局面均可解，非法操作无效，胜利后锁定',()=>{
  for(let kind=0;kind<3;kind++)for(let seed=0;seed<190;seed++){
    const q=newRound(kind,seed)
    assert(!moveRound(q,-1)&&!moveRound(q,99))
    assert(!playRound(q).won)
    for(const i of solution(q))moveRound(q,i)
    assert(playRound(q).won)
    assert(!moveRound(q,0))
    assert(validRound(q))
    assert(!validRound({...q,moves:[1.05]}))
    assert(!validRound({...q,moves:Array(513).fill(0)}))
  }
})
test('议事存档续玩，水渠抵消水灾，三种奖励均只结算一次',()=>{
  for(const [day,kind] of [[12,1],[102,0],[192,2]]){
    const t=new Town()
    t.s.day=day;t.refresh(true);t.holdEvent()
    assert.equal(occasion(t),kind)
    const b=t.groups.field[0]
    if(!kind)t.s.pending.choices[2].damage=[b.id]
    const q=t.s.pending.trial=newRound(kind,318)
    const moves=solution(q)
    for(const i of moves.slice(0,3))moveRound(q,i)
    const u=reload(t),current=u.s.pending.trial
    assert.deepEqual(playRound(current),playRound(q))
    for(const i of moves.slice(3))moveRound(current,i)
    const v=reload(u),reward=playRound(current).reward
    const key=kind===2?'food':'coin',before=v.s.stock[key]
    assert(v.choice(2))
    assert.equal(v.s.stock[key],before+reward[key])
    assert(!v.get(b.id).damage)
    assert(!v.choice(2))
    assert.equal(v.s.stock[key],before+reward[key])
    const bad=capture(t)
    bad.state.pending.trial.moves=[-1]
    assert.throws(()=>restore(bad))
  }
})
