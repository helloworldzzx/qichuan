import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Town,box} from '../src/sim.js'
import {idx,SIZE,cells} from '../src/world.js'
import {pack,restore} from '../src/storage.js'
import {composition,compatible,canUndoAssembly} from '../src/courtyards.js'
import {depotSize} from '../src/depots.js'
import {walkable,passages} from '../src/footways.js'
import {walk,itinerary,roadLanes,transferPath,afloat} from '../src/paths.js'
import {streetHeight} from '../src/life.js'
import {arrival,stride} from '../src/stroll.js'
import {stockOf,species,penSize,dailyFeed,dailyYield,manageHerd} from '../src/herds.js'
import {Flock} from '../src/sheep.js'
import {animalParts} from '../src/livestock.js'
import {outfit} from '../src/folk.js'
import {makeBuilding} from '../src/buildings.js'

const capture=town=>structuredClone(pack({town,view:{goal:{x:23,z:25,yaw:0,pitch:.65,zoom:1}}}))
const reload=t=>restore(capture(t)).town
const near=(a,b,d=.00001)=>assert(Math.abs(a-b)<d,a+' 应接近 '+b)
function clean(t){
  for(let z=52;z<70;z++)for(let x=52;x<70;x++)t.s.cleared[idx(x,z)]=1
  t.refresh(true)
}
function lots(type,apart=false){
  const t=new Town({rule:2}),w=type==='court'?3:2,ids=[]
  t.s.day=102
  clean(t)
  for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){
    const b=t.place(type,58+i*(w+Number(apart)),58+j*(w+Number(apart))).b
    assert(b.id)
    b.lv=type==='court'?3:2
    ids.push(b.id)
  }
  t.s.rule=0
  t.refresh(true)
  const p=composition(t,ids)
  assert(p)
  for(const [k,v] of Object.entries(p.cost))t.gain(k,v)
  return {t,w,ids,p}
}
function days(t,n){
  for(let i=0;i<n;i++){
    if(t.s.pending)t.choice(2)
    assert(t.tick())
  }
}

test('四宅就地合院，旋转预览不扣物资，开工清空旧建筑，撤工能恢复原址',()=>{
  const {t,w,ids,p}=lots('court')
  const before={...t.s.stock}
  const beds=t.beds
  for(let rot=0;rot<4;rot++)assert(t.inspect('court',58,58,rot,0,p.after).ok)
  assert.deepEqual(t.s.stock,before)
  const placed=t.place('court',58,58,3,0,false,p.after)
  assert(placed.ok,placed.msg)
  const b=placed.b
  assert.equal(t.beds,beds)
  assert.equal(b.rot,3)
  assert(ids.every(id=>!t.get(id)))
  cells(b,(x,z)=>assert.equal(t.at(x,z),b))
  assert.equal(t.info(b).tempBeds,28)
  const u=reload(t)
  assert(u.demolish(b.id))
  assert.equal(u.at(58+w,58+w).id,ids[3])
  assert(ids.every(id=>u.get(id).lv===3))
  assert.deepEqual(u.s.stock,before)
  assert.equal(u.beds,beds)
})

test('选址可盖旧宅但不可压路，旧址能立即另用，撤工不覆盖新建筑',()=>{
  const {t,p,ids}=lots('court',true)
  t.add(box('road',61,59),true)
  t.refresh(true)
  assert(!t.inspect('court',58,58,0,0,p.after).ok)
  const {b,ok}=t.place('court',52,53,0,0,false,p.after)
  assert(ok)
  assert(!t.at(58,58))
  assert(ids.every(id=>!t.get(id)))
  const lot=t.place('road',58,58)
  assert(lot.ok,lot.msg)
  assert(!canUndoAssembly(t,b))
  const u=reload(t)
  assert(!u.demolish(b.id))
  assert.equal(u.at(58,58).id,lot.b.id)
  assert(u.demolish(lot.b.id))
  assert(u.demolish(b.id))
  assert.equal(u.at(58,58).id,ids[0])
  assert.equal(u.at(61,59).type,'road')
})

test('兼容旧版仍有四栋原宅的在建存档，迁入时不重复计算住户、存粮和床位',()=>{
  const {t,p,ids}=lots('court',true)
  const old=capture(t)
  for(const b of old.state.buildings)if(ids.includes(b.id))b.pantry={food:9,tea:1,fuel:2,supplier:'仓库'}
  const {b}=t.place('court',52,53,0,0,false,p.after)
  const site=structuredClone(b)
  delete site.parts;delete site.pantry
  old.state.next=t.s.next
  old.state.buildings.push(site)
  const v=restore(old).town
  assert.equal(v.get(b.id).parts.length,4)
  assert.equal(v.get(b.id).pantry.food,36)
  assert.equal(v.beds,t.beds)
  assert(ids.every(id=>!v.get(id)))
  assert.equal(reload(v).get(b.id).pantry.food,36)
})

for(const type of ['barn','warehouse'])test(type+' 任选同级四仓，施工保留存货，撤工不复制，交付才扩容',()=>{
  const {t,p,ids}=lots(type,true)
  const k=type==='warehouse'?'silk':'food',first=t.get(ids[0]),last=t.get(ids[3])
  const base=depotSize(first)
  last.lv=1
  assert(!compatible(t,last,first))
  assert(!composition(t,ids))
  last.lv=2
  t.gain(k,278,first)
  const cap=t.capacity(k),total=t.s.stock[k]
  const {ok,b}=t.place(type,58,58,1,0,false,p.after)
  assert(ok)
  assert.equal(b.work,24)
  assert.equal(depotSize(b),4*base)
  assert.equal(t.capacity(k),cap)
  assert.equal(t.s.stock[k],total)
  assert.equal(t.at(58,58).id,b.id)
  assert.equal(t.at(62,62),null)
  assert(ids.every(id=>!t.get(id)))
  const u=reload(t)
  u.gain(k,-60,u.get(b.id))
  assert(u.demolish(b.id))
  assert.equal(u.s.stock[k],total-60)
  assert.equal(u.capacity(k),cap)
  assert(ids.every(id=>u.get(id).lv===2))
  const v=reload(t),q=v.get(b.id)
  for(let j=0;j<100&&q.left;j++)days(v,1)
  assert.equal(q.left,0)
  assert(!q.parts&&!q.assembly)
  assert.equal(depotSize(q),5*base)
  assert.equal(depotSize(reload(v).get(b.id)),5*base)
})

test('撤工按原仓分配剩余存货，新货不重复，合建前后的总量一致',()=>{
  const {t,p,ids}=lots('warehouse',true)
  const first=t.get(ids[0])
  t.gain('tea',380,first)
  t.gain('silk',75,t.get(ids[1]))
  const before={...t.s.stock}
  const {b}=t.place('warehouse',58,58,0,0,false,p.after)
  const u=reload(t)
  assert(u.demolish(b.id))
  near(u.get(ids[0]).items.tea,380)
  near(u.get(ids[1]).items.silk,75)
  assert(!u.get(ids[2]).items.tea&&!u.get(ids[3]).items.silk)
  const v=reload(t)
  v.gain('tea',-91,v.get(b.id))
  v.gain('tools',197,v.get(b.id))
  assert(v.demolish(b.id))
  near(v.s.stock.tea,before.tea-91)
  near(v.get(ids[0]).items.tea,289)
  near(v.s.stock.tools,before.tools+197)
  const invalid=capture(t)
  invalid.state.buildings.find(q=>q.id===b.id).parts[1].allocation.silk=-100
  assert.throws(()=>restore(invalid))
})

test('四个朝向的月洞门、画廊、牌坊可以走中轴，门柱和栏杆会挡路',()=>{
  for(const type of ['gate','moon','corridor'])for(let rot=0;rot<4;rot++){
    const t=new Town({rule:2})
    clean(t)
    const b=t.place(type,56,56,rot).b
    const point=(u,v)=>walkable(t,b.x+b.w/2+(rot%2?v:u),b.z+b.d/2+(rot%2?u:v))
    assert(point(0,0))
    if(type==='corridor'){
      assert(point(.81,.04))
      assert(!point(.43,.25))
    }else{
      assert(!point(.373,0))
      if(type==='gate')assert(point(.75,.01))
    }
  }
})

test('步行可从里正堂跨河，桥侧栏杆和临水地块不会放人下河',()=>{
  const t=new Town({seed:318,rule:2})
  const p=arrival(t,{x:23.8,z:24.8}),bridge=t.groups.bridge[0]
  assert.equal(p.z,25.5)
  assert.equal(p.yaw,-Math.PI/2)
  near(stride(t,p,10,0),10)
  near(p.x,33.5)
  const mid=bridge.x+bridge.w/2
  assert(streetHeight(t,mid,p.z)>.48)
  assert(!afloat(t,p.x,p.z))
  assert(!walkable(t,mid,p.z+.36))
  assert(!walkable(t,mid,p.z+1))
  p.x=mid
  assert(stride(t,p,0,3)<.31)
  assert(!walkable(t,-.2,2))
  assert(!walkable(t,SIZE-.06,SIZE-.06))
})

const port=(x,z)=>({port:{x,z,i:idx(x,z)}})
test('村民路径和玩家共享相邻建筑间的小巷，不穿房间、不获得道路加成',()=>{
  const t=new Town({rule:2})
  clean(t)
  const left=t.place('house',56,56).b,right=t.place('house',58,56).b
  const a=port(57,55),b=port(57,58)
  const path=walk(t,a,b)
  assert.equal(path.length,5)
  assert.equal(path.filter(p=>p.alley&&p.x===58).length,3)
  for(const step of path)assert(walkable(t,step.x,step.z))
  assert.deepEqual(roadLanes(t,path,2),path)
  assert(!t.links(left)&&!t.links(right))
  assert(transferPath(t,{x:58,z:57.5},{x:57.5,z:55.5}).some(q=>q.alley))
  const p={x:57.825,z:55.5}
  stride(t,p,0,3)
  assert(p.z>58)
  assert(!walkable(t,57,57))
  assert(!walkable(t,58.21,57))
  const home=t.place('house',57,53).b,shop=t.place('smith',57,59,2).b
  const route=itinerary(t,{id:99,home:home.id,job:shop.id,task:'生产'},new Map())
  const seam=route.filter(p=>p.alley)
  assert(seam.length>=6)
  assert(seam.every(p=>p.x===58&&walkable(t,p.x,p.z)))
  const cache=passages(t)
  assert(t.demolish(left.id))
  assert.notEqual(passages(t),cache)
  assert(!walk(t,a,b).some(q=>q.alley))
})

test('四个方向的院门都能入内，影壁挡路，可循两旁进到正房前',()=>{
  const t=new Town({rule:2})
  clean(t)
  const b=t.add({...box('court',57,57),lv:3,merged:1,w:6,d:6},true)
  b.lv=3
  t.refresh(true)
  for(let rot=0;rot<4;rot++){
    b.rot=rot
    const p=arrival(t,{x:25,z:25},b),s=Math.sin(p.yaw),c=Math.cos(p.yaw)
    const step=(x,z)=>stride(t,p,c*x+s*z,-s*x+c*z)
    assert(step(0,-6)>3.5)
    assert(step(0,-.33)<.01)
    const side=rot%2?1:-1
    near(step(side*1.005,0),1.005)
    // Past the screen, the low stone planter stops the straight line.
    const aroundScreen=step(0,-1.22)
    assert(aroundScreen>.9&&aroundScreen<1.07)
    assert(step(-side,0)>.9)
    assert(step(0,-.38)>.37)
    assert(walkable(t,p.x,p.z))
  }
  const m=makeBuilding(b)
  assert(m.labels.some(([n,x])=>x==='福')&&m.labels.some(([n,x])=>x==='福满堂'))
  assert(m.pos.every(Number.isFinite))
})

test('六种牲畜的购入、饲料、产出、繁殖、出售、换种、读档均按当前圈舍计算',()=>{
  for(const [i,kind] of species.entries()){
    const t=new Town({rule:2})
    const b=t.place('ranch',58,58).b
    assert(manageHerd(t,b,'animal',i))
    assert.equal(b.animal,kind)
    const a=stockOf(b)
    t.s.rule=0
    t.refresh()
    t.gain('coin',200)
    const money=t.s.stock.coin
    assert(manageHerd(t,b,'buySheep',2))
    assert.equal(t.s.stock.coin,money-2*a.price)
    assert(!manageHerd(t,b,'animal',(i+1)%6))
    near(t.info(b).input.food,dailyFeed(b))
    near(t.info(b).out.food,dailyYield(b)*t.info(b).rate)
    assert(kind==='pig'?dailyYield(b)===0:dailyYield(b)>0)
    b.keep=penSize(b)
    t.s.rule=2
    t.refresh()
    days(t,a.days-1)
    const u=reload(t),q=u.get(b.id)
    assert.equal(q.animal,kind)
    assert.equal(q.sheep,2)
    assert.equal(q.bredDays,a.days-1)
    days(u,1)
    assert.equal(q.sheep,3)
    q.keep=2
    const old=u.s.stock.food
    assert(manageHerd(u,q,'slaughter'))
    near(u.s.stock.food-old,a.meat)
    u.s.rule=0;u.refresh()
    const before=u.s.stock.coin
    for(let n=0;n<2;n++)assert(manageHerd(u,q,'sellAnimal'))
    near(u.s.stock.coin-before,2*Math.floor(a.price*.5))
    assert(!manageHerd(u,q,'sellAnimal'))
    assert(manageHerd(u,q,'animal',(i+1)%6))
    assert.equal(q.bredDays,0)
    assert(q.keep<=penSize(q))
    const record=capture(u)
    record.state.buildings.find(a=>a.id===b.id).animal='wolf'
    assert.throws(()=>restore(record))
  }
})
test('同一场景可同时绘制六种满栏牲畜，禽类双足，牛羊猪四足，空栏无残影',()=>{
  const flock=new Flock(new T.Group(),new T.MeshLambertMaterial())
  const view={town:{groups:{}},project:()=>({x:100,y:100}),w:480,h:320,ppu:45}
  for(const [w,d] of [[1,1],[1,8],[8,1],[8,8]]){
    const pens=view.town.groups.ranch=species.map((animal,i)=>{
      const b={id:11+i,x:i*10,z:5,w,d,animal}
      return {...b,sheep:penSize(b)}
    })
    for(const time of [0,1.6,7.33]){
      flock.update(view,time)
      const counts=new Map()
      for(const b of pens){
        const [body,head,leg]=flock.indices[b.animal]
        for(const n of [body,head,leg,3])counts.set(n,(counts.get(n)||0)+b.sheep*(leg!==n?1:['cow','pig','sheep'].includes(b.animal)?4:2))
        const array=flock.batches[body].instanceMatrix.array
        for(let i=0;i<b.sheep;i++){
          assert(array[i*16+12]>b.x&&array[i*16+12]<b.x+b.w)
          assert(array[i*16+14]>b.z&&array[i*16+14]<b.z+b.d)
        }
      }
      for(const [i,n] of counts){
        const part=flock.batches[i]
        assert.equal(part.count,n)
        assert(part.count<=part.instanceMatrix.count)
        assert(part.instanceMatrix.array.every(Number.isFinite))
      }
    }
    for(const b of pens)b.sheep=0
    flock.update(view,8)
    assert(flock.batches.every(o=>!o.count))
  }
})

test('人物近景模型和禽畜造型均有可用的顶点、法线及不同轮廓',()=>{
  const check=g=>{
    g.computeBoundingBox()
    assert(g.attributes.position.array.every(Number.isFinite))
    assert(g.attributes.normal.array.every(Number.isFinite))
    return g.boundingBox.getSize(new T.Vector3())
  }
  for(let i=0;i<9;i++){
    const dim=check(outfit(i,'body'))
    assert(dim.y>.3&&dim.x>.145)
    check(outfit(i,'arms'));check(outfit(i,'legs'))
    const compact=outfit(i,'body',true)
    if(i<8)near(check(compact).y,dim.y,.039)
    assert(compact.attributes.position.count<outfit(i,'body').attributes.position.count*.55)
  }
  const heads=new Set(species.map(k=>check(animalParts(k)[1]).y.toFixed(4)))
  assert.equal(heads.size,6)
})
