import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Town,MONTH,SEASON,YEAR,date,box,stamp,dateWeather} from '../src/sim.js'
import {BOOK,GOODS,KEYS,CATEGORIES,upgradeCost} from '../src/catalog.js'
import {idx,inside,Valley,SIZE,line,cells} from '../src/world.js'
import {assess,SIGHTS} from '../src/sights.js'
import {survey} from '../src/survey.js'
import {makeBuilding,archHeight} from '../src/buildings.js'
import {streetHeight} from '../src/life.js'
import {walk,itinerary} from '../src/paths.js'
import {Archive,pack,restore} from '../src/storage.js'
import {campaign} from '../tools/balance.mjs'
import {reliefPlay} from '../tools/relief-test.mjs'

function tick(t,n=1) {
  for(let i=0;i<n;i++){
    if(t.s.pending)t.choice(2)
    assert.equal(t.tick(),true)
  }
}
function layout(t) {
  const used=new Set()
  for(const b of t.s.buildings)cells(b,(x,z,i)=>{
    assert(inside(x,z))
    assert(!used.has(i),'no overlapping tiles')
    used.add(i)
    assert.equal(t.world.land[i].ground,b.type==='bridge'?'water':'grass',b.type+' at '+x+','+z)
    assert.equal(t.at(x,z),b)
    assert.equal(t.resources[i],'')
  })
  assert(t.hall.type==='hall')
  for(const k of KEYS)assert(t.s.stock[k]>=0&&Number.isFinite(t.s.stock[k]),k)
  const assigned=t.s.people.filter(p=>p.job)
  assert.equal(assigned.length+t.idle,t.available.length)
  assert(assigned.every(p=>p.age>=16&&!p.sick))
}
const capture=t=>JSON.parse(JSON.stringify(pack({town:t,view:{goal:{x:24,z:24,zoom:1,yaw:-4.64,pitch:.43}}})))
test('地图种子稳定，初始聚落无重叠和违法占用',()=>{
  for(let n=1;n<=75;n++) {
    const t=new Town({seed:13+n*4621,map:n%3,rule:n%3})
    layout(t)
    assert.equal(t.count('bridge'),1)
    assert(t.roads.has(idx(34,25)))
    assert.equal(t.beds,14)
  }
  const a=new Valley(5),b=new Valley(5)
  assert.deepEqual(a.initial,b.initial)
  assert.notDeepEqual(a.initial,new Valley(6).initial)
})
test('月与四季跨界正确，天气随存档确定',()=>{
  assert.equal(stamp(7),'1年正月初八')
  assert.equal(date(90).season,1)
  assert.equal(date(270).season,3)
  assert.equal(stamp(360),'2年正月初一')
  assert.equal(dateWeather(8,0),'sun')
  const t=new Town()
  tick(t,MONTH)
  assert.equal(t.pop,14)
  assert(!t.s.applicants)
  assert.equal(t.s.stats.months.length,1)
  assert.equal(t.s.stats.months[0].day,MONTH)
})
test('营造不能越界、重叠、跨水或绕过等级和物资',()=>{
  const t=new Town()
  const before=capture(t).state
  for(const [k,x,z]of [['house',-1,4],['house',SIZE-1,SIZE-1],['hall',15,19],['well',22,22],['house',30,25],['fish',17,23],['pagoda',22,17],['bridge',17,23]]){
    assert(!t.place(k,x,z).ok,k)
  }
  assert.deepEqual(capture(t).state,before)
  t.s.stock.wood=0
  const stone=t.s.stock.stone
  assert(!t.place('house',16,23).ok)
  assert.equal(t.s.stock.stone,stone)
  assert(!t.demolish(t.hall.id))
  assert(!t.rankUp('farm'))
})
test('报批、建造、扩建、迁居和拆除一致',()=>{
  const t=new Town()
  const start={...t.s.stock}
  const first=t.place('house',16,23)
  assert(first.ok&&first.road)
  assert.equal(start.wood-t.s.stock.wood,14)
  assert.equal(t.info(first.b).people.length,2)
  assert.equal(t.beds,14)
  assert(t.demolish(first.b.id))
  assert.deepEqual(t.s.stock,start)
  const b=t.place('house',16,23).b
  tick(t,5)
  assert.equal(t.beds,18)
  assert.equal(t.info(b).beds,4)
  const price=upgradeCost(b)
  const old=t.s.stock.coin
  assert(t.upgrade(b.id))
  assert.equal(t.info(b).beds,4)
  assert.equal(t.s.stock.coin,old-price.coin)
  tick(t,4)
  assert.equal(t.info(b).beds,5)
  const beforeMove=t.s.stock.coin
  const result=t.place('house',16,26,1,b.id)
  assert(result.ok)
  assert.equal(t.at(16,23),null)
  assert.equal(t.at(16,26).lv,2)
  assert.equal(t.s.stock.coin,beforeMove-5)
  tick(t,5)
  const w=t.s.stock.wood
  assert(t.demolish(b.id))
  assert.equal(t.s.stock.wood,w+7)
  layout(t)
})
test('粮仓可扩容且专储粮食，入库就近，料场另计，满仓不可拆',()=>{
  const t=new Town()
  const h=t.place('barn',16,23).b
  assert.equal(t.depots('food').length,1)
  tick(t,9)
  assert.equal(t.depots('food').length,2)
  assert(t.upgrade(h.id));tick(t,8);assert.equal(h.lv,2)
  const origin={x:16,z:22,w:1,d:1}
  t.gain('tea',100,origin)
  assert.equal(t.stores.warehouse[0].items.tea,100)
  t.gain('food',1800,origin)
  assert.equal(h.items.food,1600)
  assert.equal(t.gain('herb',3),3)
  assert(t.gain('wood',3)>0)
  assert(!t.demolish(h.id))
  layout(t)
})
test('劳力不足时，用工优先级和人数上限生效',()=>{
  const t=new Town({rule:2})
  for(const [x,z] of [[15,19],[13,20],[16,23],[10,18],[9,26]])assert(t.place('stone',x,z).ok)
  const last=t.s.buildings.at(-1)
  assert(t.short>0)
  last.priority=1;t.refresh()
  assert.equal(t.info(last).people.length,BOOK[last.type].staff)
  last.limit=0;t.refresh()
  assert(!t.info(last).active)
  layout(t)
})
test('圈采和道路不重复结算同一棵树或散石',()=>{
  const t=new Town()
  for(const k of ['wood','stone']){
    const cell=t.world.land[t.resources.indexOf(k)],old=t.s.stock[k],op=k==='wood'?'cut':'mine'
    const total=t.sweep(op,[cell,cell])
    assert.equal(total.n,1)
    assert.equal(t.s.stock[k],old+total.amount)
    assert.equal(t.sweep(op,[cell]).amount,0)
    assert.equal(t.sweep('road',[cell,cell]).n,1)
    assert.equal(t.sweep('remove',[cell,cell]).n,1)
    assert.equal(t.sweep(op,[cell]).amount,0)
  }
  assert.equal(line({x:1,z:7},{x:3,z:5}).length,5)
  assert.equal(t.wall(line({x:16,z:26},{x:17,z:26})),2)
  assert(!t.place('house',16,26).ok)
})
test('桥梁断开后重新连通，行人不会在无桥水面上行走',()=>{
  const t=new Town(),bridge=t.at(31,25),east=t.at(35,23)
  assert(t.links(east))
  const path=walk(t,t.hall,east)
  assert(path.length>0)
  assert(path.some(p=>t.at(Math.floor(p.x),Math.floor(p.z))?.type==='bridge'))
  assert.equal(streetHeight(t,31,25.5),archHeight(.5,4))
  t.demolish(bridge.id)
  assert(!t.links(east))
  assert(!walk(t,t.hall,east).length)
  const p=t.inspect('bridge',31,25)
  assert.equal(p.b.w,4)
  assert.deepEqual(p.cost,{wood:16,stone:12})
  const b=t.place('bridge',31,25).b
  assert(!t.links(east))
  tick(t,9)
  assert.equal(b.left,0)
  assert(t.links(east))
  layout(t)
  for(const p of t.s.people)for(const v of itinerary(t,p)){
    const x=Math.floor(v.x),z=Math.floor(v.z)
    if(t.world.get(x,z).ground==='water')assert.equal(t.at(x,z).type,'bridge')
  }
})
test('桥头可铺路，普通建筑和连续筑墙不能阻断桥头',()=>{
  const t=new Town()
  t.demolish(t.at(28,25).id)
  assert.equal(t.inspect('well',28,25).ok,false)
  assert.equal(t.wall([{x:28,z:25}]),0)
  assert.equal(t.sweep('road',[{x:28,z:25}]).n,1)
  assert(!t.links(t.at(35,23)))
  tick(t,3)
  assert(t.links(t.at(35,23)))
  t.demolish(t.at(29,25).id)
  t.demolish(t.at(28,25).id)
  assert(t.place('well',28,25).ok)
  assert.equal(t.inspect('bridge',31,25).msg,'桥头被建筑占用')
})
test('舆图与灌溉、道路和汛情判定一致',()=>{
  const t=new Town({rule:2}),f=idx(18,19),fish=idx(27,23)
  assert.equal(survey(t,1)[f].desc,'地力 '+Math.floor(t.world.land[f].fertility*100)+'%')
  assert.equal(survey(t,2)[f].group,3)
  assert(t.place('well',18,23).ok)
  assert.equal(survey(t,2)[f].group,1)
  assert.equal(survey(t,3)[fish].group,2)
  assert.equal(survey(t,4)[fish].group,3)
  assert(t.place('levee',28,22).ok)
  assert.equal(survey(t,4)[fish].group,1)
  const h=t.place('house',10,18).b
  assert(!t.links(h))
  assert.equal(survey(t,3)[idx(h.x,h.z)].group,3)
})
test('路径可升级为牌坊、画廊和月洞门',()=>{
  const t=new Town({rule:2})
  assert(t.place('gate',16,25).ok)
  assert(t.place('corridor',19,25).ok)
  assert(t.place('moon',21,25).ok)
  assert(t.roads.has(idx(15,25)))
  layout(t)
})
test('接通里正堂与水利设施提高田园效益',()=>{
  const t=new Town({rule:2})
  const f=t.groups.field[0],rate=()=>t.info(f).rate
  const start=rate()
  const w=t.place('well',18,23).b
  assert(rate()>start)
  t.demolish(w.id)
  assert(Math.abs(rate()-start)<1e-7)
  const b=t.place('wheel',22,29)
  assert(b.ok)
  const field=t.place('field',18,29).b
  const first=t.info(field).rate
  assert(t.info(field).factors.some(pair=>pair[0]==='筒车'))
  t.demolish(b.b.id)
  assert(t.info(field).rate<first)
})
test('耕作、秋收入仓、休耕，冬季严寒可以导致损失',()=>{
  const t=new Town()
  tick(t,2*SEASON)
  const b=t.groups.field[0]
  assert(b.crop>100)
  assert.equal(t.s.stats.harvest,0)
  assert.equal(t.info(b).people.length,1)
  tick(t,SEASON)
  assert(t.s.stats.harvest>90)
  assert(b.crop<.0001)
  assert(t.needFuel>0)
  tick(t,SEASON)
  assert(t.s.stats.losses>0)
  assert.equal(t.needFuel,0)
  assert.equal(t.s.stats.saved,1)
})
test('交付商单是一次性的；买入、卖出和定期交易有实际额度',()=>{
  const t=new Town()
  assert(!t.trade('wood',15,true))
  assert(t.place('market',15,23).ok)
  tick(t,8)
  assert(t.active('market'))
  const i=t.s.orders.findIndex(o=>o.k==='herb')
  assert(t.fulfill(i))
  const earned=t.s.stock.coin
  assert(!t.fulfill(i))
  assert.equal(t.s.stock.coin,earned)
  assert(t.trade('wood',15,true))
  assert(t.trade('wood',15,false))
  assert(t.s.stock.coin<earned)
  assert(t.trade('wood',15,true))
  assert.equal(t.remaining('wood'),0)
  assert(!t.trade('wood',15,true))
  tick(t,MONTH)
  assert.equal(t.remaining('wood'),45)
})
test('地形、乡约、商埠叠加时也不能当场倒卖套利',()=>{
  const t=new Town({rule:2,map:2})
  assert(t.place('market',15,23).ok)
  assert(t.place('dock',25,20).ok)
  assert(t.active('dock'))
  t.s.blessing='trade'
  for(let d=0;d<YEAR*3;d+=MONTH) {
    t.s.day=d
    for(const k of KEYS.slice(0,-1))assert(t.price(k,true)<t.price(k,false))
  }
  const u=new Town({rule:3})
  u.s.auto.tea=-160
  tick(u,MONTH)
  assert(u.s.shipments.tea>0)
})
test('在事件中停止推进，选择生效且不重复支付',()=>{
  const t=new Town()
  tick(t,12)
  assert(t.s.pending)
  assert(!t.tick())
  assert(!t.choice(37))
  const old=t.s.stock.food
  assert(t.choice(0))
  assert.equal(t.s.stock.food,old-22)
  assert(!t.choice(0))
  assert(t.tick())
  assert.equal(t.s.people.length,t.beds)
  tick(t,SEASON-1)
  assert(t.s.pending?.choices[2].damage?.length>0)
  t.choice(2)
  const b=t.built.find(b=>b.damage)
  assert(t.repair(b.id))
  assert.equal(b.damage,0)
  assert(!t.repair(b.id))
})
test('八景记录永久保留，生产加成只在景物齐全时存在',()=>{
  const t=new Town(),b=t.groups.fish[0],old=t.info(b).rate
  assert(!t.scenic.has('willows'))
  const p=t.inspect('willow',33,24)
  assert(assess(t,SIGHTS[0],p.b).achieved)
  const tree=t.place('willow',33,24).b
  tick(t,3)
  assert.equal(t.info(b).rate,old*1.12)
  assert(t.s.earned.includes('willows'))
  t.demolish(tree.id)
  assert.equal(t.info(b).rate,old)
  assert(t.s.earned.includes('willows'))
  assert.equal(t.s.earned.length,1)
})
test('断粮后仍可通过存档载入，失败不会再继续结算',()=>{
  const t=new Town()
  for(const b of t.built)if(BOOK[b.type].staff)b.paused=true
  t.s.stock.food=0;t.refresh()
  for(let i=0;i<180&&!t.s.ended;i++){if(t.s.pending)t.choice(2);t.tick()}
  assert(t.s.ended)
  assert.equal(t.pop,0)
  const r=restore(capture(t)).town
  assert(!r.tick())
})
test('手动存档不与运行实例共享引用，事件和进度可确定性恢复',()=>{
  const data=new Map(),store=new Archive({setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)})
  const a=new Town()
  tick(a,12)
  const g={town:a,view:{goal:{x:4,z:8,yaw:1.1,pitch:.667,zoom:.9}}}
  assert(store.save(g,'1'))
  const {town:b,view}=store.load('1')
  assert.equal(view.pitch,.667)
  assert.notEqual(a.s,b.s)
  tick(a,22)
  assert.equal(b.s.day,12)
  tick(b,22)
  assert.deepEqual(a.s,b.s)
  assert.equal(store.load('1').town.s.day,12)
  const c=new Town({rule:3})
  const first=restore(capture(c)).town
  assert.equal(first.s.heritage.paid.food,0)
  assert.equal(first.s.day,90)
})
test('错误的尺寸、重叠地块、资源或存档结构不可导入',()=>{
  const t=new Town()
  for(const change of [
    r=>r.state.stock.food=-1,r=>r.state.buildings[4].x=-3,r=>r.state.buildings[4].type='invalid',
    r=>r.state.buildings.push({...r.state.buildings[3],id:r.state.next++}),r=>r.state.buildings[5].w=65,
    r=>r.state.people.push({}),r=>r.state.orders[0].k='bad',r=>r.state.v=400
  ]){
    const r=capture(t)
    change(r)
    assert.throws(()=>restore(r))
  }
})
test('建造栏可到达所有玩家建筑，模型无异常顶点',()=>{
  const keys=CATEGORIES.flatMap(c=>c[2])
  assert.equal(new Set(keys).size,keys.length)
  for(const [k,d]of Object.entries(BOOK)){
    if(k!=='hall')assert(keys.includes(k),k)
    if(d.tool)continue
    const b={...box(k,4,4),lv:1,id:2}
    for(const form of [b,{...b,lv:3,id:3},{...b,left:5}]) {
      const g=makeBuilding(form,3).geo()
      for(const a of ['position','normal','kind','color'])assert(g.attributes[a].array.every(Number.isFinite),k+' '+a)
      assert(g.boundingSphere.radius>0)
      assert(g.attributes.position.count%3===0)
      g.dispose()
    }
  }
})
test('安居和砥砺的三类地图可以完成九章、升为名邑并度过六年',()=>{
  for(const map of [0,1,2])for(const rule of [0,1]){
    const {town:t,summary:s}=campaign({map,rule})
    layout(t)
    assert.equal(s.quests,9)
    assert.equal(s.rank,9)
    assert.equal(s.losses,0)
    assert(s.finalDay>6*YEAR)
  }
})
test('限期重建可胜利，放置不管理到期会进入自由经营',()=>{
  assert.equal(reliefPlay('active').result,'won')
  assert.equal(reliefPlay('idle').result,'time')
})
