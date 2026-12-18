import test from 'node:test'
import assert from 'node:assert/strict'
import {DoubleSide,MeshBasicMaterial,Vector3,Raycaster} from 'three'
import {makeBuilding,buildingKey} from '../src/buildings.js'
import {Town,box} from '../src/sim.js'
import {composition} from '../src/courtyards.js'
import {estatePlan,walkEstate} from '../src/estates.js'
import {walkable,setback} from '../src/footways.js'
import {streetHeight} from '../src/life.js'
import {stride} from '../src/stroll.js'
import {COAST,DESERT} from '../src/regions.js'

const lot=(n,id=90)=>({...box('court',47,9),id,lv:3,merged:n,w:3<<n,d:3<<n})
const route=(p,s)=>[
  [0,p.R],[0,p.screen+.648],[.856*s,p.screen+.648],[.856*s,p.screen-.648],
  [0,p.screen-.648],[0,p.center],...(p.large?[
    [.941*s,p.center],[.941*s,p.hall+1.275],[2.8*s,p.hall+1.275],[2.8*s,p.hall-1.69],
    [0,p.hall-1.69],[0,p.hall-2.51]
  ]:[])
]

test('合建三进再旋转迁建，正门、绕影壁、二门与两侧花园门都可实走',()=>{
  const t=new Town({seed:318,rule:2})
  const ids=[0,1,2,3].map(j=>{
    const b=t.add({...lot(2),x:47+12*(j%2),z:9+12*Math.floor(j/2)},true)
    b.lv=3
    return b.id
  })
  t.refresh(true)
  const plan=composition(t,ids)
  assert.equal(plan.after.merged,3)
  const placed=t.place('court',47,9,0,0,false,plan.after)
  assert(placed.ok,placed.msg)
  const b=placed.b,key=buildingKey(b),p=estatePlan(b)
  const unit=(b.w-2*setback(b))/(4*b.merged)
  for(let rot=0;rot<4;rot++){
    if(rot)assert(t.place('court',47,9,rot,b.id).ok)
    assert.equal(buildingKey(b),key)
    const world=(u,v)=>[b.x+b.w/2+unit*[u,v,-u,-v][rot],b.z+b.d/2+unit*[v,-u,-v,u][rot]]
    for(const {x,z} of [...p.rooms,...p.gardens,...p.walls])assert(!walkable(t,...world(x,z)))
    assert(!walkable(t,...world(0,p.screen)))
    assert(!walkable(t,...world(1,p.inner)))
    for(const s of [-1,1]){
      const [start,...path]=route(p,s).map(q=>world(...q))
      const pos={x:start[0],z:start[1]}
      for(const [x,z] of path){
        stride(t,pos,x-pos.x,z-pos.z)
        assert(Math.hypot(x-pos.x,z-pos.z)<1e-6,JSON.stringify({rot,s,x,z,pos}))
        assert.equal(streetHeight(t,x,z),.098)
      }
    }
  }
})

test('二进和三进以双厢围合主庭，三进增设独立内宅、书房和水榭',()=>{
  for(const id of [90,91]){
    const a=estatePlan(lot(2,id)),b=estatePlan(lot(3,id))
    for(const p of [a,b]){
      const wings=p.rooms.filter(r=>r.kind==='wing')
      assert.equal(wings.length,2)
      for(const r of wings)assert(r.x*r.turn<0)
      assert.equal(p.rooms.filter(r=>r.kind==='hall').length,1)
      assert(walkEstate(lot(p.n,id),0,p.inner))
      assert(p.screen>p.inner&&p.inner>p.center&&p.center>p.hall)
    }
    assert.equal(a.doors.length,0)
    assert.equal(b.doors.length,2)
    for(const kind of ['study','suite','inner'])assert(b.rooms.some(r=>r.kind===kind))
    for(const kind of ['pond','pavilion','table'])assert(b.gardens.some(r=>r.kind===kind))
    assert(!walkEstate(lot(3,id),b.side*4.613,b.hall-1.432))
    assert(walkEstate(lot(3,id),b.side*4.613,b.hall+.278))
  }
  for(const map of [0,COAST,DESERT]){
    assert.notEqual(buildingKey(lot(3,90),0,map),buildingKey(lot(3,91),0,map))
    assert.notEqual(buildingKey(lot(3),0,map),buildingKey(lot(2),0,map))
  }
})

test('本乡、听潮湾和鸣沙泉的院落都留有实体通路，身高处射线不会撞上装饰或墙面',()=>{
  for(const n of [2,3])for(const map of [0,COAST,DESERT]){
    const b=lot(n),p=estatePlan(b),unit=b.w/(4*n)
    const m=makeBuilding(b,0,false,map)
    assert.equal(m.transforms.length,0)
    assert(m.labels.some(([,label])=>label==='福'))
    assert.equal(m.labels.some(([,label])=>label==='栖霞别苑'),n===3)
    assert(m.lights.length>=12)
    assert(m.pos.length/9<180000)
    const mesh=m.mesh(new MeshBasicMaterial({side:DoubleSide}))
    mesh.geometry.computeBoundingBox()
    const dims=mesh.geometry.boundingBox
    for(const axis of ['x','z']){
      const extent=Math.max(Math.abs(dims.min[axis]),Math.abs(dims.max[axis]))
      assert(extent*(1-2*setback(b)/b.w)<b.w/2)
    }
    for(const s of [-1,1]){
      const path=route(p,s).map(([x,z])=>new Vector3(x*unit,.049*unit+.366,z*unit))
      for(let i=1;i<path.length;i++){
        const v=path[i].clone().sub(path[i-1]),ray=new Raycaster(path[i-1],v.clone().normalize(),0,v.length())
        assert.equal(ray.intersectObject(mesh).length,0,'地图 '+map+' 第 '+n+' 进，第 '+i+' 段')
      }
    }
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
})
