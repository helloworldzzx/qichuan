import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,MeshLambertMaterial,Vector3,Vector4} from 'three'
import {Town,box} from '../src/sim.js'
import {bounds,idx} from '../src/world.js'
import {COAST,DESERT} from '../src/regions.js'
import {fireworkSites,festivalTarget,muzzle} from '../src/fireworkBoxes.js'
import {firework,designs} from '../src/fireworks.js'
import {NewYear} from '../src/newYear.js'

function town(map=0){
  const t=new Town({map,seed:318,frontier:true,rule:2})
  t.s.founding=false
  t.add(box('hall',21,22,1),true)
  const [x,z,n]=map===COAST?[38,67,8]:map===DESERT?[65,68,8]:[50,50,26]
  for(let i=x;i<x+n;i++)for(let j=z;j<z+n;j++)t.s.cleared[idx(i,j)]=1
  return t
}
function residence(t,x,z,tier,rot=0){
  const w=[2,3,6,12,24][tier]
  const b=t.add({...box(tier?'court':'house',x,z,rot),w,d:w},true)
  if(tier>=2){b.merged=tier-1;b.lv=3}
  return b
}
function scene(t){
  const uni={night:{value:1},bloomAt:{value:new Vector4()},bloomTint:{value:new Vector3()}}
  const n=new NewYear(new Group()),audio=[]
  const music={options:{},burst:(...args)=>audio.push(args),hush(){}}
  const v={town:t,paint:{uni,mat:new MeshLambertMaterial()},speed:1,settings:{effects:true},
    focus:{x:63,z:66,yaw:.19,pitch:.75},span:32,aspect:1.6,ppu:60,renderer:{getPixelRatio:()=>1}}
  function step(time){v.time=time;n.update(v,music)}
  step(0)
  return {n,v,step,uni,audio}
}

test('住户从民居到三进院落逐级添箱、加发，轮换六种花型，四向宅门都能取景',()=>{
  const t=town()
  let previous=0
  for(let tier=0;tier<=4;tier++){
    const b=residence(t,51,51,tier)
    for(let rot=0;rot<4;rot++){
      b.rot=rot;t.refresh(true)
      const {gates,boxes}=fireworkSites(t),g=gates[0]
      assert(g.active)
      assert.equal(g.tier,tier)
      assert.equal(g.boxes.length,tier+1)
      assert(g.shots.length>previous)
      assert.equal(new Set(g.shots.map(q=>q.slot)).size,g.shots.length)
      assert.equal(new Set(boxes.map(q=>idx(Math.floor(q.x),Math.floor(q.z)))).size,boxes.length)
      assert.deepEqual(festivalTarget(t,bounds(b)),{x:g.x,z:g.z,rot})
      assert.equal(festivalTarget(t,bounds(t.hall)),undefined)
      if(rot===3)previous=g.shots.length
      if(tier<2)continue
      const [left,right]=g.shots
      assert(left.fan<0&&right.fan>0&&left.delay<right.delay)
      assert(g.boxes.some(q=>q.tubes===4))
      for(const q of g.shots){
        const u=Math.floor(q.x),v=Math.floor(q.z)
        assert(!t.at(u,v)&&!t.resources[idx(u,v)])
        assert.equal(t.world.get(u,v).ground,'grass')
        const shot=firework(q,0),start=muzzle(q,0)
        assert.deepEqual({x:shot.x,y:shot.y,z:shot.z},start)
        assert.equal(new Set(designs.map((_,i)=>firework(q,i).type)).size,designs.length)
      }
    }
    t.s.buildings.pop()
  }
})

test('山村、听潮湾、鸣沙泉均在有人住的远处院落独立燃放，关闭特效或过节后退场',()=>{
  for(const [map,x,z] of [[0,68,68],[COAST,38,67],[DESERT,65,68]]){
    const t=town(map),b=residence(t,x+1,z+1,2)
    t.refresh(true)
    const {n,v,step,uni,audio}=scene(t)
    Object.assign(v.focus,bounds(b))
    v.span=17
    const fired=new Set()
    let peak=0,children=0,flash=0
    for(let i=1;i<=80;i++){
      step(i*.125)
      for(const q of n.salvo){
        assert(q.isGate)
        if(q.age>=q.shot.flight)fired.add(q.slot)
      }
      peak=Math.max(peak,n.skyCount)
      children+=n.childCount
      flash=Math.max(flash,uni.bloomAt.value.w)
    }
    assert.equal(fired.size,4)
    assert(peak>=2&&children>0&&flash>0)
    assert(audio.some(([k])=>k==='bloom'))
    assert(n.cases.children.length<=3)
    assert.equal(n.cases.children.reduce((s,m)=>s+m.count,0),n.boxes.length)
    uni.night.value=0;step(11)
    assert.equal(n.skyCount,0)
    v.settings.effects=false;step(12)
    assert(!n.root.visible&&uni.bloomAt.value.w===0)
    v.settings.effects=true;t.s.day=14;step(13)
    assert(!n.root.visible)
  }
})

test('空宅不放烟花，住户搬家后即使街道不变也能切换，迁建预览不出现旧址',()=>{
  const t=town(),old=residence(t,54,57,2),next=residence(t,63,57,2)
  t.refresh(true)
  const {n,v,step}=scene(t)
  const active=()=>n.gates.filter(g=>g.active&&g.shots.length).map(g=>g.id)
  assert.deepEqual(active(),[old.id])
  assert.equal(n.gates[1].boxes.length,0)
  const rev=t.rev
  for(const p of t.s.people)p.home=next.id
  t.refresh();step(1)
  assert.equal(t.rev,rev)
  assert.deepEqual(active(),[next.id])
  assert.equal(n.gates[0].boxes.length,0)
  v.hiddenLots=new Set([next.id]);step(2)
  assert(!n.gates.some(g=>g.id===next.id))
  assert(!n.boxes.some(b=>b.isGate))
})

test('门前拥堵时借后巷一处空地多管错峰，不占用屋顶和树石',()=>{
  const t=town()
  residence(t,55,58,2)
  t.refresh(true)
  for(let x=48;x<69;x++)for(let z=50;z<72;z++)if(!t.at(x,z))t.resources[idx(x,z)]='stone'
  t.resources[idx(59,57)]=''
  const {gates:[g]}=fireworkSites(t)
  assert.equal(g.boxes.length,1)
  assert.equal(g.shots.length,4)
  assert(g.shots.every(q=>q.x===59.5&&q.z===57.5))
  assert.equal(new Set(g.shots.map(q=>q.delay)).size,g.shots.length)
})

test('相邻两家只剩一个安全街角时共用烟花箱，保留各自独立的发射时机',()=>{
  const t=town()
  residence(t,55,58,0)
  residence(t,57,58,0)
  t.refresh(true)
  for(let x=48;x<69;x++)for(let z=50;z<72;z++)if(!t.at(x,z))t.resources[idx(x,z)]='stone'
  t.resources[idx(57,60)]=''
  const {gates:[left,right]}=fireworkSites(t)
  assert(left.active&&right.active&&left.box)
  assert.equal(left.box,right.box)
  assert.notEqual(left.shots[0].slot,right.shots[0].slot)
  assert.notEqual(left.phase,right.phase)
})

test('整片民居同时庆岁，烟花箱共用三种模型且粒子缓冲区保持在上限内',()=>{
  const t=town()
  for(let i=0;i<64;i++){
    const b=residence(t,51+3*(i%8),51+3*Math.floor(i/8),0)
    if(i>=t.pop)t.person(24)
    t.s.people[i].home=b.id
  }
  t.refresh(true)
  const {n,step}=scene(t)
  assert.equal(n.gates.filter(g=>g.box).length,64)
  const fired=new Set()
  for(let i=0;i<40;i++){
    step(i*.2)
    assert(n.field.n<34000&&n.field.dots<14900)
    for(const q of n.salvo)if(q.isGate&&q.age>=q.shot.flight)fired.add(q.slot)
  }
  assert.equal(fired.size,64)
})
