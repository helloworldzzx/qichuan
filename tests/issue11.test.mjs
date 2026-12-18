import test from 'node:test'
import assert from 'node:assert/strict'
import {Town,box} from '../src/sim.js'
import {Archive,pack,restore,summary} from '../src/storage.js'
import {travel,plot,living,balance} from '../src/atlas.js'
import {BOOK,CATEGORIES} from '../src/catalog.js'
import {idx,Valley,pondEdge} from '../src/world.js'
import {itinerary,walk,advance,afloat} from '../src/paths.js'
import {walkable} from '../src/footways.js'
import {Brush} from '../src/mesh.js'
import {DoubleSide,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {karst,riverMouths,SEA} from '../src/land.js'
import {skiffPose,shoals,fishPose,ferrySeat} from '../src/waterLife.js'
import {feast} from '../src/festive.js'
import {springFestival} from '../src/springFestival.js'
import {celebrated,date,feastIndex,lanternDay,leapMonth,yearStart} from '../src/lunisolar.js'
import {paradeRoute,processionSize,mark} from '../src/procession.js'
import {fireworkSites,muzzle} from '../src/fireworkBoxes.js'
import {firework,ascent,fragment,designs} from '../src/fireworks.js'

const goal={x:29.2,z:14.4,yaw:.8,pitch:.73,zoom:1.7}
const record=town=>structuredClone(pack({town,view:{goal}}))
const reload=town=>restore(record(town)).town
const go=(t,i,pay)=>travel(t,goal,i,pay).town
function abandon(t){
  while(t.pop)t.loss('离村')
  t.refresh()
}
test('全境只写一个自动档，切换村名和地块不会改变整局统计',()=>{
  const data=new Map(),archive=new Archive({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)})
  const home=new Town()
  home.s.playSeconds=30
  const sea=go(home,9)
  sea.s.playSeconds=900
  sea.s.name='临海'
  const desert=go(sea,10)
  desert.s.playSeconds=88
  const before=summary(record(desert))
  assert.deepEqual(before,{rule:0,day:0,villages:3,lost:0,people:34,seconds:1018})
  for(const t of [desert,go(desert,0),go(desert,9)]) {
    assert(archive.save({town:t,view:{goal}}))
    assert.deepEqual(summary(archive.read('auto')),before)
    assert.equal(plot(archive.load().town,9).name,'临海')
  }
  assert.deepEqual([...data.keys()],['qichuan.v1.auto'])
})
test('没有舆图的单村记录沿用真实地块，跨区往返后仍可恢复',()=>{
  for(const [map,slot] of [[0,0],[3,9],[4,10]]){
    const t=new Town({map})
    if(t.s.founding)assert(t.place('hall',22,22).ok)
    const old=record(t)
    delete old.atlas
    const home=reload(restore(old).town)
    assert.equal(home.atlas.current,slot)
    const next=go(home,slot===9?10:9)
    const back=reload(go(reload(next),slot))
    assert.equal(back.s.map,map)
    assert.deepEqual(back.s.buildings,t.s.buildings)
    const bad=record(next)
    delete bad.atlas.others[slot]
    assert.throws(()=>restore(bad))
  }
})
test('写入失败时继续读到上次成功记录，手记与自动档互相独立',()=>{
  const data=new Map()
  let full=false
  const archive=new Archive({getItem:k=>data.get(k),setItem:(k,v)=>{
    if(full)throw Error('空间不足')
    data.set(k,v)
  }})
  const t=new Town(),g={town:t,view:{goal}}
  assert(archive.save(g));t.s.day=2
  assert(archive.save(g,'2'))
  full=true;t.s.day=4
  assert(!archive.save(g))
  assert.equal(archive.load('auto').town.s.day,0)
  assert.equal(archive.load('2').town.s.day,2)
})
test('鸣沙泉散村后只可回到原村，重购须足额确认，只清空该地且保留日期和时长',()=>{
  const home=new Town()
  home.s.stock.coin=1050
  const base=record(home).state
  const sea=go(home,9)
  assert(sea.place('hall',22,22).ok)
  sea.s.stock.coin=230
  const coast=record(sea).state
  const desert=go(sea,10)
  assert(desert.place('hall',22,22).ok)
  desert.s.playSeconds=592
  desert.s.stock.coin=10000
  desert.s.day=55
  abandon(desert)
  const lost=reload(desert)
  assert.equal(balance(lost),1280)
  assert.deepEqual(living(lost).map(([id])=>id),[0,9])
  assert(!travel(lost,goal,1))
  const back=travel(lost,goal,0)
  assert.deepEqual(back.view,goal)
  const t=reload(back.town),p=plot(t,10)
  assert.deepEqual(t.s.buildings,base.buildings)
  assert.deepEqual(t.s.stock,base.stock)
  assert.deepEqual(plot(t,9).state.buildings,coast.buildings)
  assert.equal(p.cost,1200)
  assert(p.reclaim)
  for(const pay of [null,{}, {0:1010}, {0:1200}, {0:1020,9:179}, {0:1020,9:180,10:1}]){
    assert(!travel(t,goal,10,pay))
    assert.equal(balance(t),1280)
    assert.equal(plot(t,10).state.buildings.length,1)
  }
  const fresh=reload(go(t,10,{0:1000,9:200}))
  assert(fresh.s.founding&&!fresh.s.ended&&fresh.s.buildings.length===0)
  assert.equal(fresh.s.seed,desert.s.seed)
  assert.equal(fresh.s.playSeconds,592)
  assert.equal(fresh.s.day,55)
  assert.equal(plot(fresh,0).state.stock.coin,50)
  assert.equal(plot(fresh,9).state.stock.coin,30)
  assert(fresh.place('hall',25,24).ok)
  const again=reload(go(go(fresh,9),10))
  assert(!again.s.founding&&again.hall.x===25)
  assert.equal(plot(again,10).cost,0)
  assert.deepEqual(plot(again,0).state.buildings,base.buildings)
  assert.equal(summary(record(again)).lost,0)
})
test('本乡散村也能从存续的村庄购回，自在营造重建仍需确认',()=>{
  const t=go(go(new Town({rule:2}),10),0)
  abandon(t)
  const other=go(t,10)
  assert(!travel(other,goal,0))
  assert.equal(plot(other,0).cost,0)
  const next=reload(go(other,0,{}))
  assert(next.s.founding&&next.free&&next.atlas.current===0)
  assert.equal(plot(next,10).state.people.length,10)
})
test('旧版全境存档迁移两村的伐木场，库存、收支与历年月账补齐铁料',()=>{
  const t=new Town()
  t.s.day=29;t.refresh();t.tick()
  const next=go(t,9)
  assert(next.place('hall',22,22).ok)
  next.add(box('forest',18,21),true);next.refresh(true)
  const r=record(next)
  for(const s of [r.state,r.atlas.others[0].state]){
    const b=s.buildings.find(o=>o.type==='forest')
    b.type='wood';b.lv=2;b.paused=true
    for(const stock of [s.stock,s.monthIn,s.monthOut,s.yesterday,...s.stats.months.flatMap(m=>[m.stock,m.in,m.out])])delete stock.iron
  }
  const current=restore(r).town
  for(const [,s] of living(current)){
    assert(s.buildings.some(b=>b.type==='forest'&&b.lv===2&&b.paused))
    assert(!s.buildings.some(b=>b.type==='wood'))
    assert.equal(s.stock.iron,0)
    assert(s.stats.months.every(m=>m.stock.iron===0&&m.in.iron===0&&m.out.iron===0))
  }
  const tools=CATEGORIES.flatMap(c=>c[2])
  assert(tools.includes('iron')&&tools.includes('forest')&&!tools.includes('wood'))
})
test('打铁确实耗铁和柴，生产限量、入仓、耗竭及复工互相独立',()=>{
  const t=new Town()
  const forge=t.add(box('smith',16,23),true),mine=t.add(box('iron',15,19),true)
  t.s.limits.iron=2
  t.refresh(true)
  assert.equal(t.info(forge).reason,'缺铁料')
  const stone=t.s.stock.stone
  assert(t.active('iron')&&!t.active('smith'))
  t.tick()
  assert(t.active('smith')&&t.s.stock.iron>0)
  assert.equal(t.groups.warehouse[0].items.iron,t.s.stock.iron)
  mine.paused=true;t.refresh()
  const before={...t.s.stock}
  t.tick()
  assert.equal(t.s.stock.stone,stone)
  assert.equal(t.s.stock.iron,before.iron-BOOK.smith.input.iron)
  assert.equal(t.s.stock.fuel,before.fuel-BOOK.smith.input.fuel)
  assert(t.s.stock.tools>before.tools)
  assert.equal(mine.minedDays,1)
  mine.paused=false;forge.paused=true;t.refresh()
  for(let i=0;i<4;i++)t.tick()
  assert.equal(t.s.stock.iron,2)
  assert.equal(t.info(mine).reason,'已达生产上限')
  mine.minedDays=t.quarryLife
  const persisted=reload(t)
  assert.equal(persisted.info(mine).reason,'矿脉已尽')
  const bad=record(t)
  bad.state.stock.iron=-1
  assert.throws(()=>restore(bad))
})
function meadow(){
  const t=new Town()
  for(let z=54;z<70;z++)for(let x=54;x<70;x++)t.s.cleared[idx(x,z)]=1
  t.refresh(true)
  return t
}
const port=(x,z)=>({port:{x,z,i:idx(x,z)}})
test('空地可沿任意斜率抄近路，墙边不能抹角穿墙',()=>{
  const t=meadow()
  const a=port(57,57),b=port(65,62)
  const path=walk(t,a,b)
  assert.equal(path.length,9)
  for(const [i,p] of path.entries())assert(Math.abs(p.z-(57.5+i*5/8))<.001)
  t.add(box('wall',58,57),true);t.add(box('wall',57,58),true);t.refresh(true)
  const detour=walk(t,a,b)
  assert(detour.length>path.length)
  for(let i=1;i<detour.length;i++){
    const p=detour[i-1],q=detour[i]
    for(let j=0;j<=20;j++)assert(walkable(t,p.x+(q.x-p.x)*j/20,p.z+(q.z-p.z)*j/20))
  }
})
test('清地可从四面八方进入各自的目标格，交料不会跳回固定角落',()=>{
  const t=meadow()
  for(const dx of [-1,0,1])for(const dz of [-1,0,1])if(dx||dz)t.s.cleared[idx(61+dx*2,61+dz*2)]='tree'
  t.refresh(true)
  const {b}=t.place('yard',59,59,0,0,false,{w:5,d:5})
  for(const [i] of b.clear){
    const x=i%80,z=Math.floor(i/80),dx=(x-61)/2,dz=(z-61)/2
    const actor={x:x+.5+dx*3,z:z+.5+dz*3}
    const path=itinerary(t,{id:1,job:b.id,target:i,task:'清地'},new Map(),actor)
    const n=path.findIndex(q=>q.work)
    assert.equal(n,3)
    assert.equal(Math.floor(path[n].x),x)
    assert.equal(Math.floor(path[n].z),z)
    assert(path.at(-1).unload)
    for(let j=1;j<path.length;j++)assert(Math.hypot(path[j].x-path[j-1].x,path[j].z-path[j-1].z)<1.6)
    const mid=path.find(p=>p.load&&!p.boat&&!p.alley&&!t.byCell[idx(Math.floor(p.x),Math.floor(p.z))])
    assert(mid)
    t.carried=new Set([i])
    const again=itinerary(t,{id:1,job:b.id,target:i,task:'清地'},new Map(),{...mid,target:i})
    assert(again.every(p=>(p.load||p.unload)&&!p.work))
    assert(again.at(-1).unload)
  }
})
test('斜向与直行速度一致，原地停留、施工完成和循环行走不越界',()=>{
  const path=[{x:0,z:0},{x:1,z:1},{x:2,z:1},{x:2,z:1}]
  assert(Math.abs(advance(path,0,1)-Math.SQRT1_2)<1e-6)
  const s=advance(path,0,Math.SQRT2+.7)
  assert(Math.abs(s-1.7)<1e-6)
  assert.equal(advance(path,2,.5),2.5)
  assert.equal(advance(path,2.5,25,true),3)
  assert(Math.abs(advance(path,3,Math.sqrt(5)+.5)-.5*Math.SQRT1_2)<1e-6)
})
test('春节与元宵分别庆贺，非闰正月十五才开放龙灯，旧雨水节日标记不复用',()=>{
  const t=new Town()
  assert(feast(t)&&springFestival(t)&&celebrated(t))
  for(const day of [13,14,15,24,29]){
    t.s.day=day;t.refresh()
    if(day===14){
      assert(!celebrated(t)&&lanternDay(t.now)&&!springFestival(t))
      assert.equal(feastIndex(t.now),1)
      assert(feast(t)&&!feast(t))
      assert(celebrated(reload(t)))
    }else if(day>=15){
      t.s.holiday=1
      assert(!celebrated(t)&&!lanternDay(t.now)&&!springFestival(t)&&!feast(t))
    }else assert(springFestival(t)&&celebrated(t)&&!feast(t))
  }
  const leap=Array.from({length:200},(_,i)=>i+1).find(i=>leapMonth(i)===1)
  assert(isLanternFestival(yearStart(leap)+14))
  assert(!isLanternFestival(yearStart(leap)+44))
  function isLanternFestival(d){return lanternDay(date(d))&&feastIndex(date(d))===1}
})
test('龙灯随等级增加长度、举杆人和秧歌队，两向转弯在空地和主街均错开',()=>{
  for(const map of [0,3,4]){
    const t=new Town({map})
    if(t.s.founding)assert(t.place('hall',22,22).ok)
    let previous
    for(let level=1;level<=9;level++){
      t.s.rank=level
      const route=paradeRoute(t),size=processionSize(level,route.span)
      if(previous){
        assert(size.sections>previous.sections&&size.bearers>previous.bearers)
        assert(size.followers>=previous.followers&&size.ornament>=previous.ornament)
      }
      previous=size
      if(level!==9)continue
      assert.equal(size.bearers,13);assert.equal(size.followers,9)
      for(let d=0;d<route.span;d+=.074){
        const head=mark(route,d)
        assert(Number.isFinite(head.yaw))
        for(let i=3;i<size.sections;i++){
          const p=mark(route,d-i*size.step)
          assert(Math.hypot(head.x-p.x,head.z-p.z)>.4)
        }
        const twin=mark(route,d+route.span)
        assert(Math.hypot(twin.x-head.x,twin.z-head.z)<1e-6)
      }
    }
  }
})
test('顺流、逆流行船沿河湾错开，同行的渡客共乘，鸣沙泉没有航线',()=>{
  for(const [map,seed] of [[0,318],[1,687],[2,22],[3,103],[4,435]]){
    const world=new Valley(seed,map)
    let meetings=0
    for(let j=0;j<7300;j++){
      const boats=[0,1,2].map(i=>skiffPose(world,i,j*.048)).filter(Boolean)
      if(world.desert){assert.equal(boats.length,0);continue}
      for(let i=0;i<boats.length;i++){
        const a=boats[i]
        for(const l of [-.64,0,.64])assert(world.bank(a.x+Math.cos(a.yaw)*l,a.z-Math.sin(a.yaw)*l)<-.16)
        for(const b of boats.slice(i+1)){
          const gap=Math.hypot(a.x-b.x,a.z-b.z)
          assert(gap>1.33)
          if(gap<1.47)meetings++
        }
      }
    }
    if(!world.desert)assert(meetings>12)
    else assert(!afloat({world},34.5,24))
  }
  const fleet=[]
  const seats=[0,.3,.67].map(d=>ferrySeat(fleet,0,4+d,0))
  assert.equal(fleet.length,1)
  assert.equal(new Set(seats.map(p=>p.z)).size,3)
})
test('天然塘内锦鲤沿岸线游动，避开填平区和建筑，另给建成的荷塘放鱼',()=>{
  for(const [map,seed] of [[0,318],[0,128],[1,604],[2,903],[3,318],[4,318]]){
    const t=new Town({seed,map}),w=t.world,fish=shoals(t,SEA)
    if(seed===318)assert(fish.length>=5)
    if(seed===128)assert.equal(fish.length,0)
    for(const f of fish)for(let i=0;i<180;i++){
      const p=fishPose(f,i*.413)
      assert(w.ponds.some(o=>pondEdge(o,p.x,p.z)<-.28))
      assert(w.bank(p.x,p.z)<-.3)
      assert(!t.at(Math.floor(p.x),Math.floor(p.z)))
    }
    if(seed===318){
      const first=fish[0]
      const b=box('pool',18,21)
      t.add(b,true)
      t.add(box('bridge',Math.floor(first.x),Math.floor(first.z)),true)
      t.refresh(true)
      const all=shoals(t,SEA)
      assert.equal(all.filter(f=>f.garden).length,3)
      for(const f of all)for(let j=0;j<72;j++){
        const p=fishPose(f,j*.37)
        if(f.garden)assert(Math.hypot(p.x-19,p.z-22)<.506)
        else assert(!t.at(Math.floor(p.x),Math.floor(p.z)))
      }
    }
  }
})
test('从上方沿溶洞水道逐点投射都命中岩顶，正面仍能看到洞深处',()=>{
  const material=new MeshBasicMaterial({side:DoubleSide})
  let tested=0
  for(const w of [new Valley(318),new Valley(136,2,true)]){
    for(const p of riverMouths(w)){
      const m=new Brush(6)
      karst(m,p)
      const rock=m.mesh(material),ray=new Raycaster()
      const position=(u,y,d)=>new Vector3(p.x+p.c*u+p.s*d,y,p.z-p.s*u+p.c*d)
      for(let i=-7;i<=7;i++)for(const d of [-.73,-1.05,-1.51,-2.16,-2.94,-3.65,-4.1]){
        ray.set(position(p.r*i/8,24,d),new Vector3(0,-1,0))
        const nearest=ray.intersectObject(rock)[0]
        assert(nearest?.point.y>.29)
      }
      ray.set(position(0,.569,1.8),new Vector3(-p.s,0,-p.c))
      const hit=ray.intersectObject(rock)[0]
      assert(hit?.distance>3.61)
      rock.geometry.dispose()
      tested++
    }
  }
  material.dispose()
  assert(tested>=3)
})
test('六种焰火由不同大小的箱口发射，升空轨迹为斜抛，子花在母花落点继续展开',()=>{
  const t=new Town()
  const {boxes,gates}=fireworkSites(t)
  assert.equal(gates.length,t.homes.length)
  assert.deepEqual([...new Set(boxes.map(b=>b.tubes))].sort(),[2,3,4])
  let relays=0
  for(const b of boxes){
    assert.equal(t.world.get(Math.floor(b.x),Math.floor(b.z)).ground,'grass')
    const site=t.at(Math.floor(b.x),Math.floor(b.z))
    assert(!site||['road','dirt'].includes(site.type))
    const types=new Set()
    for(let id=0;id<6;id++){
      const q=firework(b,id)
      types.add(q.type)
      const a=ascent(q,0),m=ascent(q,q.flight*.5),z=ascent(q,q.flight)
      assert.deepEqual(a,muzzle(b,id))
      assert(Math.abs(a.x-z.x)>.38)
      assert(Math.abs(m.x*2-a.x-z.x)<1e-6&&m.y*2>a.y+z.y)
      assert(Math.abs(2*m.y-z.y-a.y-q.gravity*q.flight**2/4)<1e-6)
      const radii=q.stars.filter(s=>!s.at).map(s=>{
        const p=fragment(s,.43)
        return Math.hypot(p.x-z.x,p.y-z.y,p.z-z.z)
      })
      assert(Math.max(...radii)>Math.min(...radii)*1.65)
      for(const f of q.flashes.slice(1)){
        assert(f.at>.43&&f.carrier.lifetime===f.at)
        const p=fragment(f.carrier,f.at)
        assert.deepEqual({x:f.x,y:f.y,z:f.z},p)
        const children=q.stars.filter(s=>s.at===f.at)
        assert(children.length>=12)
        for(const s of children)assert.deepEqual(fragment(s,0),p)
        relays++
      }
    }
    assert.equal(types.size,designs.length)
  }
  assert(relays>70)
})
