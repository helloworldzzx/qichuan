import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,MeshBasicMaterial} from 'three'
import {Town} from '../src/sim.js'
import {idx} from '../src/world.js'
import {Lands} from '../src/land.js'
import {Stage} from '../src/view.js'
import {makeBuilding} from '../src/buildings.js'
import {plotGeometry} from '../src/plotGeometry.js'
import {COAST,DESERT} from '../src/regions.js'

test('护林场种树会更新通行条件，幼苗长高只更新外观，布局变动仍更新建筑',()=>{
  const town=new Town({seed:318}),rev=town.rev
  const willow=town.groups.willow[0]
  willow.age=0
  for(let day=0;day<4;day++)town.tick()
  assert(town.rev>rev)
  assert.equal(town.buildingRev,rev)
  const planted=Object.keys(town.s.sprouts)[0]
  assert.equal(town.resources[planted],'wood')
  const routes=town.rev
  town.tick()
  assert.equal(willow.age,5)
  assert(town.growthRev>0)
  assert.equal(town.rev,routes)
  town.refresh(true)
  assert.equal(town.rev,town.buildingRev)
  assert(town.rev>routes)
})

test('草木局部更新与整图重画的顶点、颜色及法线一致',()=>{
  const t=new Town({seed:318}),paint={mat:new MeshBasicMaterial()}
  const scene=new Group(),land=new Lands(scene,t,paint)
  const cells=t.world.land.filter(v=>v.ground==='grass'&&!t.at(v.x,v.z)&&v.x>=16&&v.x<24&&v.z>=16&&v.z<24)
  const first=cells.find(v=>!t.resources[idx(v.x,v.z)])
  const i=idx(first.x,first.z)
  t.s.cleared[i]='tree'
  t.s.sprouts={ [i]:0 }
  t.refresh(true)
  assert(land.sync(t))
  assert(!land.sync(t))
  const check=()=>{
    const all=new Lands(new Group(),t,paint)
    assert.equal(scene.children.length,all.chunks.size)
    for(const [key,{mesh}] of all.chunks){
      const actual=land.chunks.get(key).mesh.geometry
      for(const [name,attr] of Object.entries(mesh.geometry.attributes)){
        assert.deepEqual(actual.attributes[name].array,attr.array)
      }
      mesh.geometry.dispose()
    }
  }
  t.s.day=5
  assert(land.sync(t))
  check()
  t.s.cleared[i]=1
  t.refresh(true)
  assert(land.sync(t))
  check()
  scene.traverse(o=>o.geometry?.dispose())
  paint.mat.dispose()
})

test('田地和果园逐日长大，位置与独立生成的模型相符，采收后可复种',()=>{
  for(const [map,seedling,type] of [[0,'melon','field'],[0,'rice','field'],[COAST,'cane','field'],[DESERT,'hami','field'],[0,'apple','orchard'],[COAST,'banana','orchard']]){
    const b={type,id:12,w:2,d:1,lv:2,seedling,greenhouse:true,growth:0,harvest:0}
    let geo=plotGeometry(b,1,map)
    for(const growth of [1,4,6,7,8]){
      b.growth=growth
      const next=plotGeometry(b,1,map,geo)
      if(growth<7)assert.equal(geo,next)
      if(next!==geo)geo.dispose()
      geo=next
      const expected=makeBuilding(b,1,false,map).pos,actual=geo.attributes.position.array
      assert.equal(expected.length,actual.length)
      let error=0
      for(let j=0;j<actual.length;j++)error=Math.max(error,Math.abs(expected[j]-actual[j]))
      assert(error<1e-5,seedling+' '+growth+' '+error)
    }
    if(type==='field'){
      const full=geo.attributes.position.array.slice()
      b.harvest=4
      assert.equal(plotGeometry(b,1,map,geo),geo)
      const p=geo.attributes.position.array
      assert.notDeepEqual(p,full)
      for(const [start,end,x,y,z,order] of geo.userData.crop.roots){
        if(order>=4)assert.deepEqual(p.subarray(start,end),full.subarray(start,end))
        else for(let i=start;i<end;i+=3)assert(Math.hypot(p[i]-x,p[i+1]-y,p[i+2]-z)<1e-6)
      }
      b.harvest=0
      plotGeometry(b,1,map,geo)
      assert.deepEqual(p,full)
    }
    geo.dispose()
  }
})

test('共用同种田地模型时，停工一块不影响另一块生长',()=>{
  const stage=Object.create(Stage.prototype),town=new Town({seed:318})
  const a=town.groups.field[0],b={...a,id:234}
  a.growth=b.growth=1
  town.groups.field.push(b)
  Object.assign(stage,{town,cache:new Map(),models:new Map(),stage:0,gala:true,rev:town.rev,growthRev:town.growthRev})
  town.groups.yard=[]
  for(const plot of [a,b])stage.models.set(plot.id,{geometry:stage.geo(plot)})
  const mesh=id=>stage.models.get(id).geometry
  assert.equal(mesh(a.id),mesh(b.id))
  const first=mesh(a.id).attributes.position.array.slice()
  a.growth=2
  stage.sync()
  assert.notEqual(mesh(a.id),mesh(b.id))
  assert.deepEqual(mesh(b.id).attributes.position.array,first)
  assert.notDeepEqual(mesh(a.id).attributes.position.array,first)
  town.serial++
  b.growth=2
  stage.sync()
  assert.equal(mesh(a.id),mesh(b.id))
  assert.equal(stage.cache.size,1)
})
