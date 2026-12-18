import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {Town,box,dateWeather,yearStart} from '../src/sim.js'
import {termStart} from '../src/lunisolar.js'
import {BOOK,WEATHER} from '../src/catalog.js'
import {COAST,DESERT,regions,expansions,unlockPrices,weatherNotes,rainAmount,dustAmount} from '../src/regions.js'
import {Valley,SIZE,MAPS} from '../src/world.js'
import {travel,plot,villages,balance} from '../src/atlas.js'
import {restore,pack} from '../src/storage.js'
import {cropsFor,CROPS,RECIPES,recipesFor,GROW_DAYS} from '../src/farming.js'
import {makeBuilding,buildingKey,wheelRotor,archHeight} from '../src/buildings.js'
import {Brush,SIGNS} from '../src/mesh.js'
import {walkable} from '../src/footways.js'
import {streetHeight} from '../src/life.js'
import {survey,mapLayer} from '../src/survey.js'

const goal={x:24.71,z:23.6,pitch:.67,yaw:-.11,zoom:1.31}
const packTown=t=>structuredClone(pack({town:t,view:{goal}}))
const onward=(t,id,payment)=>travel(t,goal,id,payment).town
const home=(rule=0)=>{
  const t=new Town({seed:812,rule})
  t.s.regionSeed=852
  return t
}
function settle(slot,rule=0){
  const t=onward(home(rule),slot)
  const p=t.place('hall',22,22)
  assert(p.ok&&!p.b.left)
  return t
}
const days=(t,n)=>{
  for(let i=0;i<n;i++){
    if(t.s.pending)t.choice(2)
    assert(t.tick())
  }
}
const has=(t,b,key)=>t.modifiers(b,true).factors.find(([k])=>k===key)?.[1]
const seed=(t,type,key,x=18,z=21)=>{
  const p=t.place(type,x,z,0,0,false,{w:3,d:3})
  assert.equal(p.ok,true,p.msg)
  assert.equal(p.b.seedling,'')
  assert.equal(t.info(p.b).reason,'等待栽植')
  assert(t.chooseCrop(p.b.id,key))
  return p.b
}

test('全境在原九地后增加两个地契，普通经营零文可进入，两地都不影响旧地价',()=>{
  assert.equal(villages.length,11)
  assert.deepEqual(expansions.map(r=>[r.slot,r.name,r.map]),[[9,'听潮湾',3],[10,'鸣沙泉',4]])
  assert.deepEqual(expansions.map(r=>MAPS[r.map][0]),['椰风海岸','沙海绿洲'])
  const t=home()
  t.s.stock.coin=0
  const baseline=plot(t,1)
  assert.equal(baseline.cost,1200)
  assert(!travel(t,goal,1))
  assert(!travel(t,goal,11))
  assert.equal(plot(t,9).cost,0)
  assert.equal(plot(t,10).cost,0)
  const coast=onward(t,9)
  assert(!coast.free&&coast.s.founding&&!coast.tick())
  assert.equal(coast.s.map,COAST)
  assert.equal(coast.atlas.others[0].state.stock.coin,0)
  assert.deepEqual(plot(coast,1),baseline)
  coast.s.stock.coin=0
  assert.equal(balance(coast),0)
  const desert=onward(coast,10)
  assert(!desert.free&&desert.s.founding&&!desert.tick())
  assert.equal(desert.s.map,DESERT)
  assert.equal(desert.atlas.others[9].state.stock.coin,0)
  assert.deepEqual(plot(desert,1),baseline)
  desert.gain('coin',1200)
  const ordinary=onward(restore(packTown(desert)).town,1)
  assert.equal(plot(ordinary,2).cost,2100)
  for(const slot of [0,1,9,10])assert.equal(plot(ordinary,slot).cost,0)
  assert.equal(plot(onward(ordinary,10),2).cost,2100)
})
test('以后设价时按两地独立价格分摊，一次扣款，旧地契永不补款',()=>{
  const t=home(),owned=onward(t,9)
  const before=balance(owned)
  try{
    unlockPrices[COAST]=127
    unlockPrices[DESERT]=143
    assert.equal(plot(t,9).cost,127)
    assert.equal(plot(t,10).cost,143)
    assert(!travel(t,goal,10))
    assert.equal(plot(onward(owned,0),9).cost,0)
    for(const plan of [{0:100,9:43},{0:44,9:98},{0:45.5,9:97.5},{0:-1,9:144}]){
      assert(!travel(owned,goal,10,plan))
      assert.equal(balance(owned),before)
    }
    const next=onward(owned,10,{0:45,9:98})
    assert.equal(next.atlas.others[0].state.stock.coin,53)
    assert.equal(next.atlas.others[9].state.stock.coin,0)
    const restored=restore(packTown(next)).town
    const again=onward(onward(onward(restored,0),9),10)
    assert.equal(balance(again),balance(restored))
    assert.equal(plot(again,1).cost,1200)
    assert.equal(plot(home(2),10).cost,0)
  }finally{
    unlockPrices[COAST]=unlockPrices[DESERT]=0
  }
})
test('原版记录无须重开，跨区保留作物、工坊、镜头和时间，未激活村落不空耗',()=>{
  const old=packTown(home())
  delete old.atlas
  const restored=restore(old).town
  assert.equal(restored.at(22,22).type,'hall')
  const sea=onward(restored,9)
  assert(sea.place('hall',22,22).ok)
  assert(sea.place('barn',25,24).ok)
  const plotA=seed(sea,'field','pineapple')
  const tree=seed(sea,'orchard','mango',18,24)
  days(sea,9)
  assert.equal(plotA.harvest,1)
  assert.equal(tree.growth,8)
  assert(sea.s.crops.pineapple>0&&sea.s.crops.mango>0)
  const stock={...sea.s.stock}
  const desert=onward(restore(packTown(sea)).town,10)
  assert.equal(desert.s.day,9)
  assert(desert.place('hall',22,22).ok)
  seed(desert,'field','hami')
  days(desert,5)
  const saved=packTown(desert)
  const back=travel(restore(saved).town,goal,9)
  assert.deepEqual(back.view,goal)
  assert.deepEqual(back.town.s.stock,stock)
  assert.equal(back.town.s.day,14)
  assert.equal(back.town.at(18,21).seedling,'pineapple')
  assert.equal(back.town.at(18,24).seedling,'mango')
  assert.equal(onward(back.town,10).at(18,21).growth,5)
  const base=onward(back.town,0)
  assert.deepEqual(cropsFor(base.s.map,'orchard'),['grape','apple','pear','plum'])
  assert.equal(base.s.buildings.length,old.state.buildings.length)
})
test('拒绝地契错位、种子跨区、果苗错栽、异地库存和酒方写入存档',()=>{
  const sea=settle(9)
  seed(sea,'field','pineapple')
  sea.add(box('brewery',25,22),true)
  sea.refresh(true)
  assert.doesNotThrow(()=>restore(packTown(sea)))
  for(const damage of [
    a=>a.atlas.current=10,
    a=>a.state.map=0,
    a=>a.state.buildings[1].seedling='millet',
    a=>a.state.buildings[1].seedling='banana',
    a=>a.state.buildings[2].recipe='millet',
    a=>a.state.crops.rice=1,
    a=>a.atlas.others[10]=structuredClone(a.atlas.others[0]),
    a=>a.atlas.others[0].state.map=COAST
  ]){
    const r=packTown(sea)
    damage(r)
    assert.throws(()=>restore(r),/存档/)
  }
})
test('平原与两种新地貌的作物、配方相互独立，每种作物都能育苗和入仓',()=>{
  assert.equal(cropsFor(0,'field').length,7)
  assert.equal(recipesFor(1).length,6)
  assert.equal(new Set(expansions.flatMap(r=>[...r.fields,...r.fruit])).size,14)
  for(const {slot,map,fruit,fields} of expansions){
    assert.deepEqual(cropsFor(map,'field'),fields)
    assert.deepEqual(cropsFor(map,'orchard'),fruit)
    assert.equal(recipesFor(map).length,4)
    const t=settle(slot),b=seed(t,'field',fields[0]),c=seed(t,'orchard',fruit[0],18,24)
    assert(!t.chooseCrop(b.id,'rice')&&!t.chooseCrop(b.id,fruit[0])&&!t.chooseCrop(c.id,fields[0]))
    const other=regions[map===COAST?DESERT:COAST]
    assert(!t.chooseCrop(c.id,other.fruit[0])&&!t.chooseCrop(b.id,other.fields[0]))
    for(const key of [...fields,...fruit]){
      const v=settle(slot)
      assert(v.place('barn',25,24).ok)
      v.s.day=95
      v.refresh()
      const crop=seed(v,fields.includes(key)?'field':'orchard',key)
      days(v,GROW_DAYS)
      assert.equal(crop.growth,GROW_DAYS)
      assert(!v.s.crops[key])
      assert(v.info(crop).out.food>0,CROPS[key][0])
      days(v,1)
      assert(v.s.crops[key]>0,CROPS[key][0])
      assert.equal(restore(packTown(v)).town.get(crop.id).seedling,key)
      if(crop.type==='field'){
        days(v,5)
        assert.equal(crop.growth,0)
        assert.equal(crop.harvest,0)
        assert.equal(crop.seedling,key)
      }else assert.equal(crop.growth,GROW_DAYS)
    }
  }
})
test('新村有成熟果实但没有粮仓时指出缺少的建筑，完工后自动恢复',()=>{
  const t=settle(9)
  const b=seed(t,'orchard','mango')
  days(t,8)
  assert.equal(t.info(b).reason,'待建粮仓')
  assert.equal(t.info(b).needsDepot,'barn')
  assert(t.place('barn',25,24).ok)
  days(t,9)
  assert(t.s.crops.mango>0)
  assert(t.info(b).active)
})
test('酒厂只吃当地酒方指定的原料，普通经营实扣果粮和柴薪',()=>{
  for(const {slot,map} of expansions){
    const t=settle(slot)
    const b=t.add(box('brewery',18,22),true)
    t.add(box('warehouse',18,25),true)
    t.refresh(true)
    assert.equal(b.recipe,recipesFor(map)[0])
    assert(!t.chooseRecipe(b.id,'rice'))
    assert.equal(t.info(b).reason,'缺'+CROPS[b.recipe][0])
    for(const recipe of t.recipes){
      assert(RECIPES[recipe])
      if(b.recipe!==recipe)assert(t.chooseRecipe(b.id,recipe))
      t.s.crops[recipe]=5
      t.refresh()
      const {wine,fuel}=t.s.stock
      assert(t.info(b).active)
      days(t,1)
      assert(t.s.stock.wine>wine&&t.s.stock.fuel<fuel)
      assert(Math.abs(t.s.crops[recipe]-3.6)<1e-6)
      assert.equal(restore(packTown(t)).town.get(b.id).recipe,recipe)
    }
  }
})
test('两地节气预报跨年、闰月和读档保持一致，旧村天气不变',()=>{
  const sea=['breeze','seaMist','squall','typhoon','warmSun']
  const sand=['drySun','heatwave','dust','sandstorm','springRain','coldNight']
  for(const year of [1,2,3,8,51]){
    for(const [map,kinds] of [[COAST,sea],[DESERT,sand]]){
      const seen=new Set()
      for(let d=yearStart(year);d<yearStart(year+1);d+=15){
        const w=dateWeather(861676,d,map)
        seen.add(w)
        assert(WEATHER[w]&&weatherNotes[w])
        assert.equal(dateWeather(861676,d+14,map),w)
        for(let m=0;m<3;m++)assert.equal(dateWeather(861676,d,m),dateWeather(861676,d))
      }
      assert.deepEqual(seen,new Set(kinds))
    }
    assert.equal(dateWeather(8,termStart(year,10),COAST),'typhoon')
    assert.equal(dateWeather(8,termStart(year,14),DESERT),'sandstorm')
  }
  assert(rainAmount('typhoon')>rainAmount('squall')&&rainAmount('springRain')>0)
  assert(dustAmount('sandstorm')>dustAmount('dust')&&dustAmount('dust')>0)
  assert.equal(rainAmount('sandstorm')+dustAmount('typhoon'),0)
  const t=settle(10)
  t.s.day=termStart(3,11)+4
  assert.equal(restore(packTown(t)).town.weather,'heatwave')
})
test('海风、海雾、台风和暖阳实算增减产，护岸堤和大棚能挡台风',()=>{
  const t=settle(9,2),b=seed(t,'field','pineapple',25,23)
  const fish=box('fish',24,18,1),dock=box('dock',25,20,1)
  assert.equal(has(t,fish,'近海渔场'),1.35)
  assert.equal(has(t,fish,'顺风'),1.15)
  assert.equal(has(t,dock,'海运'),1.2)
  t.s.day=30
  for(const v of [fish,dock])assert.equal(has(t,v,'海雾'),.8)
  t.s.day=75
  assert.equal(has(t,b,'海雨'),1.18)
  t.s.day=150
  for(const v of [fish,dock])assert.equal(has(t,v,'台风'),.5)
  assert.equal(has(t,b,'台风'),.65)
  b.greenhouse=true
  assert.equal(has(t,b,'台风'),undefined)
  b.greenhouse=false
  const p=t.place('levee',28,23)
  assert.equal(p.ok,true,p.msg)
  assert.equal(has(t,b,'护岸堤挡风'),1)
  assert.equal(has(t,b,'台风'),undefined)
  assert.equal(has(t,box('field',14,22),'台风'),.65)
  t.s.day=300
  assert.equal(has(t,box('orchard',16,22),'日照'),1.12)
  assert.equal(has(t,fish,'冬捕'),undefined)
})
test('沙漠靠水井和筒车抗热浪，围墙限距挡风，大棚不会被沙暴减产',()=>{
  const t=settle(10,2),b=seed(t,'field','hami')
  assert.equal(has(t,box('stone',20,18),'赤岩'),1.2)
  t.s.day=45
  assert.equal(has(t,b,'甘霖'),1.3)
  t.s.day=165
  assert.equal(has(t,b,'热浪'),.55)
  assert(t.place('well',21,22).ok)
  assert.equal(has(t,b,'热浪'),undefined)
  assert.equal(has(t,b,'绿洲引水'),1.3)
  const c=box('field',25,26)
  assert(t.place('wheel',27,25,1).ok)
  assert.equal(has(t,c,'热浪'),undefined)
  assert.equal(has(t,c,'筒车'),1.12)
  t.s.day=105
  assert.equal(has(t,b,'风沙'),.85)
  t.s.day=210
  assert.equal(has(t,b,'沙暴'),.55)
  assert.equal(has(t,box('dock',27,21,1),'沙暴'),.7)
  b.greenhouse=true
  assert.equal(has(t,b,'沙暴'),undefined)
  b.greenhouse=false
  assert(t.place('wall',15,22).ok)
  assert.equal(has(t,b,'围墙挡风'),1)
  assert.equal(has(t,c,'沙暴'),.55)
})
test('暖冬保留三类露天作物，沙漠寒夜增加燃料，大棚全年生产',()=>{
  for(const {slot,map,fields,fruit} of expansions){
    const t=settle(slot)
    t.add(box('barn',25,24),true)
    t.refresh(true)
    const b=seed(t,'field',fields[0]),c=seed(t,'orchard',fruit[0],18,24)
    t.s.day=300
    b.growth=c.growth=8
    t.refresh()
    assert(Math.abs(t.needFuel-t.pop*.105*t.hard*(map===COAST?.5:1.3))<1e-6)
    for(const [plot,keys] of [[b,fields],[c,fruit]]){
      for(const key of keys){
        plot.seedling=key
        plot.greenhouse=false
        t.refresh()
        assert.equal(t.info(plot).out.food>0,['cane','sweetPotato','coconut'].includes(key),key)
        plot.greenhouse=true
        t.refresh()
        assert(t.info(plot).out.food>0,key)
      }
    }
  }
})
test('风灾图层与田园实际减产共用防护范围，不计在建的设施',()=>{
  for(const {map,slot,shelter,radius,fields} of expansions){
    const sea=map===COAST,t=settle(slot,2),b=seed(t,'field',fields[0],sea?25:18,sea?23:21)
    const index=b.x+b.z*SIZE
    assert.equal(mapLayer(t,5).name,'防风')
    assert.equal(survey(t,5)[index].group,3)
    const wall=t.place(shelter,sea?28:15,sea?23:22).b
    const plane=survey(t,5)
    assert.equal(plane[wall.x+wall.z*SIZE].group,0)
    assert.equal(plane[index].group,1)
    assert(t.windShield({x:wall.x-radius,z:wall.z,w:1,d:1}))
    assert(!t.windShield({x:wall.x-radius-1,z:wall.z,w:1,d:1}))
    wall.left=1
    t.refresh(true)
    assert.equal(survey(t,5)[index].group,3)
    b.greenhouse=true
    assert.equal(survey(t,5)[index].group,4)
  }
})
test('各地形种子可落下里正堂、开田、取材、捕鱼、建临水筒车及架桥',()=>{
  for(const {map} of expansions)for(const seed of [1,6,318,812,12287,282451,861676,999999,2147483647]){
    const t=new Town({seed,map,rule:2})
    assert.equal(t.world.land.length,SIZE**2)
    assert(t.s.founding&&t.place('hall',22,22).ok)
    assert(t.inspect('field',18,21).ok)
    assert(t.inspect('barn',18,24).ok)
    const area=t.panorama(t.hall,12)
    assert(area.wood>0&&area.stone>0&&area.water>0)
    const water=t.world.land.filter(p=>p.ground==='water')
    assert(water.length>(map===COAST?2000:200))
    const bank=t.world.land.filter(p=>p.ground==='grass'&&p.water<2.6&&Math.hypot(p.x-23,p.z-23)<15)
    for(const k of ['wheel','fish','dock'])assert(bank.some(({x,z})=>t.inspect(k,x,z,1).ok),[seed,map,k].join('/'))
    assert(water.some(({x,z})=>t.inspect('bridge',x,z).ok))
    const same=new Valley(seed,map)
    assert.deepEqual(same.initial,t.world.initial)
  }
})

function fingerprint(m){
  assert.equal(m.transforms.length,0)
  assert(m.pos.length>0&&m.pos.every(Number.isFinite))
  assert(m.rgb.length===m.pos.length&&m.rgb.every(Number.isFinite))
  assert.equal(m.kinds.length*3,m.pos.length)
  assert(m.labels?.every(([i,s])=>m.kinds[i]===14&&SIGNS.includes(s))??true)
  assert((m.lights||[]).flat().every(Number.isFinite))
  return createHash('sha256').update(new Float32Array(m.pos)).digest('hex')
}
test('57 个可建项目的两套模型都具有独立几何、预览缓存键和可解析的牌匾',()=>{
  const catalog=Object.entries(BOOK).filter(([,v])=>!v.tool)
  assert.equal(catalog.length,57)
  for(const [type] of catalog){
    const b={...box(type,0,0,1),id:21,lv:1,left:0}
    if(type==='bridge')b.d=4
    const models=new Set(),keys=new Set()
    for(const map of [0,COAST,DESERT]){
      models.add(fingerprint(makeBuilding(b,3,false,map)))
      keys.add(buildingKey(b,3,map))
    }
    assert.equal(models.size,3,type)
    assert.equal(keys.size,3,type)
    assert.equal(buildingKey(b,3,2),buildingKey(b,3))
  }
  const wheels=[0,COAST,DESERT].map(map=>{
    const m=new Brush()
    wheelRotor(m,map)
    return fingerprint(m)
  })
  assert.equal(new Set(wheels).size,3)
})
test('八款住宅、升级、合院、联仓、施工阶段都能生成当地模型',()=>{
  for(const {map} of expansions){
    const homes=new Set()
    for(let style=0;style<8;style++)for(const lv of [1,2,3]){
      const b={...box('house',0,0),style,lv}
      homes.add(fingerprint(makeBuilding(b,0,false,map)))
    }
    assert.equal(homes.size,24)
    for(const type of ['house','court','barn','warehouse']){
      const b={...box(type,0,0),id:2,lv:3}
      for(let j=1;j<=2;j++){
        b.merged=j;b.w*=2;b.d*=2
        fingerprint(makeBuilding(b,0,false,map))
        fingerprint(makeBuilding({...b,left:3},0,false,map))
        fingerprint(makeBuilding({...b,left:1,clear:[[1,'wood']]},0,false,map))
      }
    }
    for(let lv=1;lv<=9;lv++)fingerprint(makeBuilding({...box('hall',0,0),lv},0,false,map))
  }
})
test('14 种作物均有独立生长模型和成熟模型，采收会减少田中植株',()=>{
  const grown=new Set()
  for(const {map,fields,fruit} of expansions){
    for(const seedling of [...fields,...fruit]){
      const b={...box(fruit.includes(seedling)?'orchard':'field',0,0),seedling,w:2,d:2,lv:1}
      const early=makeBuilding({...b,growth:1},3,false,map)
      const full=makeBuilding({...b,growth:8},3,false,map)
      const ripe=fingerprint(full)
      assert.notEqual(ripe,fingerprint(early),seedling)
      grown.add(ripe)
      assert.notEqual(ripe,fingerprint(makeBuilding({...b,growth:8,greenhouse:true},3,false,map)))
      if(b.type==='field'){
        const picked=makeBuilding({...b,growth:8,harvest:5},3,false,map)
        assert(picked.pos.length<full.pos.length)
      }
    }
  }
  assert.equal(grown.size,14)
})
test('合院可由入口绕开照壁，跨桥行走与两地拱桥曲面同高',()=>{
  for(const {slot,map} of expansions){
    const t=settle(slot,2)
    const lot=t.add({...box('court',15,21),w:6,d:6,merged:1},true)
    lot.lv=3
    t.refresh(true)
    const f=(lot.w-.316)/4,step=(u,v)=>walkable(t,lot.x+3+u*f,lot.z+3+v*f)
    assert(step(0,1.83)&&step(0,1.11))
    assert(!step(0,.464))
    for(let i=0;i<=10;i++)assert(step(.725,.976-.091*i))
    assert(step(0,.051))
    const w=t.world.land.find(({x,z})=>t.world.get(x,z).ground==='water'&&t.bridge(x,z)?.w>=3&&t.inspect('bridge',x,z).ok)
    assert(w)
    const bridge=t.place('bridge',w.x,w.z).b
    const model=makeBuilding(bridge,0,false,map)
    const y=archHeight(.5,bridge.w)
    assert.equal(streetHeight(t,bridge.x+bridge.w*.5,bridge.z+.5),y)
    assert(model.pos.some((v,i)=>i%3===1&&Math.abs(v-y)<.001))
    assert(walkable(t,bridge.x+bridge.w*.5,bridge.z+.5))
  }
})
