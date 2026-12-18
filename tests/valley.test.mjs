import test from 'node:test'
import assert from 'node:assert/strict'
import {Town,dateWeather,TERMS,date,DAY_SECONDS,YEAR} from '../src/sim.js'
import {SIZE,idx,inside,cells} from '../src/world.js'
import {staffLimit,GROW_DAYS} from '../src/farming.js'
import {stackPlan,syncYard} from '../src/yardLoads.js'
import {makeBuilding,buildingKey} from '../src/buildings.js'
import {itinerary} from '../src/paths.js'
import {feast} from '../src/festive.js'
import {travel,plot} from '../src/atlas.js'
import {pack,restore} from '../src/storage.js'
import {filled} from '../src/depots.js'

const view={x:67,z:68,zoom:.92,pitch:.8,yaw:-1.2}
const save=town=>structuredClone(pack({town,view:{goal:view}}))
const time=(t,n)=>{while(n--){if(t.s.pending)t.choice(2);assert(t.tick())}}
test('全年二十四节气，雪量区分且节日不重复收费',()=>{
  assert.equal(new Set(TERMS).size,24)
  assert.equal(YEAR*DAY_SECONDS,4320)
  for(let i=0;i<24;i++)assert.equal(date(i*15+14).term,i)
  for(let i=0;i<4;i++){
    assert.equal(dateWeather(111,285+i),'snow')
    assert.equal(dateWeather(111,300+i),'blizzard')
  }
  const t=new Town()
  time(t,4)
  assert(feast(t))
  assert(!feast(restore(save(t)).town))
})
test('跨村购地只收费一次，存档带回所有村及视角',()=>{
  const t=new Town()
  assert(!travel(t,view,1))
  t.gain('coin',1240)
  const next=travel(t,view,1).town
  assert.equal(next.s.buildings.length,0)
  assert(!next.tick())
  assert(restore(save(next)).town.s.founding)
  assert.equal(plot(next,2).cost,2100)
  assert.equal(plot(t,1).seed,next.s.seed)
  next.place('hall',22,22)
  assert.equal(next.count('hall',false),1)
  assert(!next.place('hall',16,20).ok)
  time(next,4)
  assert.equal(next.count('hall'),1)
  const original=travel(restore(save(next)).town,view,0)
  assert.equal(original.town.s.stock.coin,138)
  assert.equal(original.town.s.day,4)
  assert.equal(original.view.z,68)
  assert.equal(travel(original.town,view,1).town.s.day,4)
  const corrupt=save(next)
  corrupt.atlas.others[0].state.stock.food=-10
  assert.throws(()=>restore(corrupt))
})
test('旧版地形索引迁移，旧库超量保留，月账补齐新货物',()=>{
  const r=save(new Town())
  const s=r.state
  delete s.size
  s.cleared={[13+24*56]:1}
  for(const b of s.buildings)delete b.items
  s.stock.food=940
  for(const obj of [s.stock,s.monthIn,s.monthOut,s.yesterday]){
    delete obj.wine;delete obj.tools
  }
  const a=restore(r).town
  assert.equal(a.resources[idx(13,24)],'')
  assert.equal(a.s.stock.food,940)
  assert.equal(filled(a.stores.barn[0]),800)
  assert(a.s.unpacked.food>0)
  time(a,8)
  assert.deepEqual(restore(save(a)).town.s.stock,a.s.stock)
})
test('四片可用区域无山顶资源，新增地图远端能建造、读取',()=>{
  assert(SIZE*SIZE>=56*56*2)
  for(let n=0;n<30;n++){
    const t=new Town({rule:2,seed:100+n,map:n%3})
    assert(t.world.land.every((c,i)=>!t.resources[i]||c.ground==='grass'))
    for(const [x,z] of [[21,23],[63,24],[34,63],[63,63]]){
      const area=t.world.land.filter(c=>Math.abs(c.x-x)<9&&Math.abs(c.z-z)<9&&c.ground==='grass')
      assert(area.length>185)
    }
    assert(t.place('barn',63,63).ok)
    assert(restore(save(t)).town.at(64,64))
  }
})
test('清地、搬料、施工有先后顺序，停建不重复获得材料',()=>{
  const t=new Town()
  const b=t.place('road',13,24).b
  assert.equal(t.resources[idx(13,24)],'stone')
  assert.equal(t.info(b).phase,'清地')
  time(t,1)
  assert.equal(t.info(b).phase,'搬料')
  assert.equal(t.resources[idx(13,24)],'')
  time(t,1)
  assert.equal(t.info(b).phase,'施工')
  time(t,2)
  assert(!b.left)
  const tile=t.world.land.find(c=>t.resources[idx(c.x,c.z)]==='wood')
  assert.equal(t.sweep('cut',[tile,tile]).n,1)
  assert(t.resources[idx(tile.x,tile.z)])
  const a=restore(save(t)).town
  time(a,1)
  assert(!a.resources[idx(tile.x,tile.z)])
  const old=a.s.stock.stone
  a.sweep('dirt',[{x:16,z:23}])
  assert.equal(a.s.stock.stone,old)
})
test('村庄晋级等待里正堂扩建，可中途读档，不能重复报批',()=>{
  const t=new Town()
  t.place('house',16,23);t.place('well',18,23)
  time(t,61);t.s.day=192;t.refresh();t.holdEvent();assert(t.choice(1));time(t,1)
  assert(t.rankUp('farm'))
  assert(!t.rankUp('farm'))
  assert.equal(t.s.rank,1)
  const a=restore(save(t)).town
  time(a,8)
  assert.equal(a.s.rank,2)
  assert.equal(a.s.blessing,'farm')
})
test('果园、瓜菜、农人走入地块和冬季大棚',()=>{
  const t=new Town({rule:2})
  const a=t.place('orchard',57,60,0,0,false,{w:4,d:4,seedling:'apple'}).b
  const b=t.place('field',61,60,0,0,false,{w:4,d:4,seedling:'potato',greenhouse:true}).b
  assert.equal(a.seedling,'')
  assert.equal(t.info(a).people.length,0)
  assert.equal(t.info(a).out.food,0)
  assert.equal(restore(save(t)).town.get(a.id).seedling,'')
  assert.equal(b.seedling,'')
  t.chooseCrop(b.id,'potato')
  t.chooseCrop(a.id,'apple')
  time(t,GROW_DAYS)
  assert.equal(a.growth,GROW_DAYS)
  assert.equal(staffLimit(b),2)
  assert(t.beauty>5)
  assert(t.moodFactors.some(([k])=>k==='五谷丰登'))
  const farmer=t.info(t.groups.field[0]).people[0]
  assert(itinerary(t,farmer).some(p=>p.work&&t.at(Math.floor(p.x),Math.floor(p.z))?.type==='field'))
  t.s.day=278;t.refresh()
  assert.equal(t.info(a).reason,'休耕')
  assert(t.info(b).out.food>0)
  assert.equal(restore(save(t)).town.get(b.id).limit,2)
})
test('酒坊实际消耗对应作物，工具不足会降低工效',()=>{
  const t=new Town()
  t.s.rank=2
  t.chooseCrop(6,'potato')
  const b=t.place('brewery',16,23).b
  b.recipe='apple'
  time(t,10)
  assert.equal(t.info(b).reason,'缺苹果')
  assert(t.s.crops.potato>0)
  b.recipe='potato';t.refresh()
  time(t,1)
  assert(t.s.stock.wine>0)
  const before=t.info(b).rate
  t.gain('tools',-100);t.refresh()
  assert(t.info(b).rate<before)
  assert(t.personInfo(t.info(b).people[0]).needs.includes('缺工具'))
})
test('划料场保留原库存，伐树和采石可以撤销',()=>{
  const t=new Town()
  const capacity=t.capacity('wood'),stock={...t.s.stock}
  const yard=t.place('yard',16,23,0,0,false,{w:2,d:1})
  assert(yard.ok,yard.msg)
  assert.equal(yard.b.left,0)
  assert.equal(t.capacity('wood'),capacity+450)
  assert.deepEqual(t.s.stock,stock)
  assert.equal(filled(yard.b),0)
  for(const k of ['wood','stone','fuel']){assert.equal(t.stores.yard[0].items[k],stock[k]);t.gain(k,8,yard.b)}
  assert.equal(new Set(stackPlan(yard.b).map(([kind])=>kind)).size,3)
  for(const [tool,material] of [['cut','wood'],['mine','stone']]){
    const tile=t.world.land.find(c=>t.resources[idx(c.x,c.z)]===material)
    assert.equal(t.sweep(tool,[tile]).n,1)
    assert.equal(t.cancelClearing([tile]),1)
    time(t,1)
    assert.equal(t.resources[idx(tile.x,tile.z)],material)
  }
  assert.equal(restore(save(t)).town.at(16,23).w,2)
})
test('料场堆料按库存增减，空地只剩场地，超量有余库，拆除不丢失',()=>{
  const t=new Town({rule:2})
  const yard=t.place('yard',16,23,0,0,false,{w:1,d:1}).b
  assert.equal(filled(yard),0)
  for(const k of ['wood','stone','fuel'])t.gain(k,k==='wood'?52:30,yard)
  const model=makeBuilding(yard).mesh()
  assert(syncYard(model,yard))
  const pile=model.getObjectByName('堆料')
  assert.equal(pile.userData.id,yard.id)
  assert(pile.geometry.attributes.position.count>0)
  assert.equal(filled(yard),112)
  for(const k of ['wood','stone','fuel']){
    assert(Math.abs(yard.items[k]+t.stores.yard[0].items[k]-t.s.stock[k])<1e-6)
    t.gain(k,-t.s.stock[k])
  }
  assert(syncYard(model,yard))
  assert(!model.getObjectByName('堆料'))
  t.gain('wood',232,yard)
  assert.equal(yard.items.wood,225)
  assert(syncYard(model,yard))
  assert(t.demolish(yard.id))
  assert.equal(t.s.stock.wood,232)
  assert.equal(t.stores.yard[0].items.wood,232)
})
test('空果园需栽植，果农停工时停长，改种需重新育苗，旧果树视为成株',()=>{
  const t=new Town({rule:2})
  const a=t.place('orchard',57,60,0,0,false,{w:2,d:1}).b
  const height=()=>Math.max(...makeBuilding(a,1).pos.filter((v,i)=>i%3===1))
  const bare=height()
  t.chooseCrop(a.id,'plum')
  const sapling=height(),key=buildingKey(a)
  assert(bare<sapling)
  time(t,3)
  assert(height()>sapling)
  assert.notEqual(key,buildingKey(a))
  assert.equal(restore(save(t)).town.get(a.id).growth,3)
  a.paused=true;t.refresh();time(t,2)
  assert.equal(a.growth,3)
  a.paused=false;t.refresh();time(t,GROW_DAYS-3)
  assert(!t.s.crops.plum)
  time(t,1)
  assert(t.s.crops.plum>0)
  const old=save(t)
  delete old.state.buildings.find(b=>b.id===a.id).growth
  assert.equal(restore(old).town.get(a.id).growth,GROW_DAYS)
  t.chooseCrop(a.id,'grape')
  assert.equal(a.growth,0)
  assert.equal(t.info(a).out.food,0)
  t.s.day=278;t.refresh();time(t,2)
  assert.equal(a.growth,0)
})

test('闰荷月暑热、月结、跨年和旧档节气迁移',()=>{
  const t=new Town()
  t.s.day=899;t.refresh();time(t,1)
  assert.equal(t.now.leap,true)
  assert.equal(t.now.month,6)
  assert.equal(t.weather,'heat')
  assert.match(t.s.pending.title,/闰荷月/)
  assert.equal(restore(save(t)).town.now.leap,true)
  assert.equal(date(930).month,7)
  assert.equal(date(1110).year,4)
  const old=save(new Town())
  delete old.state.calendarV
  delete old.state.splitStores
  old.state.day=120
  old.state.fest={round:5,marks:[1],until:128}
  const a=restore(old).town
  assert.equal(a.s.day,450)
  assert.equal(restore(save(a)).town.festival,1)
})
test('三种仓储分离，住户领粮，清地后背运到料场',()=>{
  const t=new Town()
  assert.deepEqual(t.hall.items,{})
  for(const [k,kind] of [['food','barn'],['wood','yard'],['tools','warehouse']]){
    assert.equal(t.depots(k)[0].type,kind)
    assert.equal(t.depots(k)[0].items[k],t.s.stock[k])
  }
  time(t,1)
  assert(t.homes.every(b=>b.pantry.food>0))
  assert.equal(t.s.stock.food,t.stores.barn[0].items.food)
  const b=t.place('well',13,24).b
  const path=itinerary(t,t.info(b).crew[0])
  assert(path.findIndex(p=>p.load)>path.findIndex(p=>p.work))
  assert(path.at(-1).unload)
})
test('田园无需施工，幼树逐步成长，在院内工作',()=>{
  const t=new Town()
  for(const [type,x] of [['field',16],['orchard',17],['willow',18]]){
    const p=t.place(type,x,23,0,0,false,{w:1,d:1})
    assert(p.ok&&p.b.left===0)
  }
  const tree=t.at(18,23),key=buildingKey(tree)
  time(t,5)
  assert.notEqual(buildingKey(tree),key)
  const wood=t.groups.forest[0]
  assert(itinerary(t,t.info(wood).people[0]).some(p=>p.work&&t.at(Math.floor(p.x),Math.floor(p.z))===wood))
})

test('各村分摊地价，出资错误时不扣款，新地只落里正堂',()=>{
  const first=new Town()
  first.gain('coin',2790)
  const second=travel(first,view,1).town
  second.gain('coin',800)
  const wallets=()=>[second.atlas.others[0].state.stock.coin,second.s.stock.coin]
  const before=wallets()
  assert(!travel(second,view,2,{0:1000,1:1100}))
  assert(!travel(second,view,2,{0:1500,1:599}))
  assert.deepEqual(wallets(),before)
  const third=restore(save(travel(second,view,2,{0:1500,1:600}).town)).town
  assert.equal(third.atlas.others[0].state.stock.coin,before[0]-1500)
  assert.equal(third.atlas.others[1].state.stock.coin,before[1]-600)
  assert(third.place('hall',22,22).ok)
  assert.deepEqual(restore(save(third)).town.s.buildings.map(b=>b.type),['hall'])
})
test('新田等待播种，红萝卜长大，分批采完后自动续种，跨年读档保留品种',()=>{
  const t=new Town({rule:2})
  const b=t.place('field',16,23,0,0,false,{w:1,d:1}).b
  assert.equal(b.seedling,'')
  t.chooseCrop(b.id,'radish')
  const height=()=>Math.max(...makeBuilding(b,1).pos.filter((v,i)=>i%3===1))
  const low=height()
  time(t,8)
  assert(height()>low)
  time(t,3)
  assert.equal(restore(save(t)).town.get(b.id).harvest,3)
  time(t,3)
  assert.equal(b.seedling,'radish')
  assert.equal(b.growth,0)
  const first=t.s.crops.radish
  assert(first>0)
  t.s.day=359
  t.refresh()
  const next=restore(save(t)).town
  time(next,11)
  assert.equal(next.get(b.id).seedling,'radish')
  assert(next.s.crops.radish>first)
})
test('仓库满仓提示，增建不挪旧仓物资',()=>{
  const t=new Town()
  t.gain('tools',1000)
  t.gain('food',1000)
  assert(t.warnings.some(([msg])=>msg==='仓库已满'))
  assert(t.warnings.some(([msg])=>msg==='粮仓已满'))
  const w=t.place('warehouse',16,23).b
  time(t,10)
  assert.equal(filled(w),0)
})

test('每九格一人，露天农田改造大棚后冬季仍产粮',()=>{
  for(const type of ['field','orchard','ranch']){
    for(const [w,d,n] of [[3,3,1],[5,2,2],[8,8,8]])assert.equal(staffLimit({type,w,d}),n)
  }
  const t=new Town(),b=t.groups.field[0]
  t.s.day=280;t.refresh()
  assert.equal(t.info(b).out.food,0)
  const wood=t.s.stock.wood
  assert(t.retrofit(b.id))
  assert(!t.retrofit(b.id))
  assert(t.s.stock.wood<wood)
  assert(t.info(b).out.food>0)
  assert(restore(save(t)).town.get(b.id).greenhouse)
})
test('第一年秋天安置避灾家庭增加人口、劳力及耗粮',()=>{
  const t=new Town()
  t.s.day=192;t.refresh();t.holdEvent()
  const a=restore(save(t)).town,n=a.s.pending.choices[0]
  const before=[a.pop,a.available.length,a.needFood]
  assert(n.people>=16&&n.people<=25)
  assert(a.choice(0))
  assert.equal(a.pop-before[0],n.people)
  assert.equal(a.available.length-before[1],n.people-n.children)
  assert(a.needFood>before[2])
})
test('住宅四式存档一致，里正堂匾额逐层不同，仓库独立挂牌',()=>{
  const t=new Town({rule:2}),keys=new Set()
  for(let style=0;style<4;style++){
    const b=t.place('house',16,23,0,0,false,{style}).b
    keys.add(buildingKey(b))
    assert.equal(restore(save(t)).town.get(b.id).style,style)
    t.demolish(b.id)
  }
  assert.equal(keys.size,4)
  const labels=makeBuilding({...t.hall,lv:9}).labels.map(a=>a[1])
  assert.equal(new Set(labels).size,4)
  assert.equal(makeBuilding(t.stores.warehouse[0]).labels[0][1],'百货仓')
})
test('搬料从料场出发，必须先取后运，施工位在地块内',()=>{
  const t=new Town(),b=t.place('house',16,23).b
  const worker=t.info(b).crew[0],route=itinerary(t,worker)
  assert.equal(t.get(b.source).type,'yard')
  const pickup=route.find(p=>p.pickup)
  assert.equal(t.at(Math.floor(pickup.x),Math.floor(pickup.z)).id,b.source)
  assert(route.findIndex(p=>p.pickup)<route.findIndex(p=>p.load))
  assert(route.at(-1).arrived)
  t.tick(new Set())
  assert.equal(t.info(b).phase,'搬料')
  t.tick()
  assert.equal(t.info(b).phase,'施工')
  for(const p of t.info(b).crew){
    const pos=itinerary(t,p).at(-1)
    assert(pos.work&&t.at(Math.floor(pos.x),Math.floor(pos.z))===b)
  }
})
