import {validRound,occasion} from './diversions.js'
import {syncCalendar,daySeconds} from './lunisolar.js'
import { Town, box,date } from './sim.js'
import { BOOK, KEYS } from './catalog.js'
import { isPlot,isCrop,localCrop,recipesFor,staffLimit,isFruit,GROW_DAYS } from './farming.js'
import { villages,atlasOf } from './atlas.js'
import {isLocalMap,regionMap,regions} from './regions.js'
import { depotKind, filled, depotSize } from './depots.js'
import { SIZE, MAPS, inside, cells, clamp } from './world.js'
import {RELIEF} from './heritage.js'
import {penSize,species,stockOf} from './herds.js'
const prefix='qichuan.v1.'
// Existing keys stay in place. Each old record can continue independently,
// even on a profile too full to make a temporary copy during migration.
const legacy={auto:'原自动档',1:'原手记壹',2:'原手记贰',3:'原手记叁',last:'原备份'}
const runKey=/^run-(\d{1,9})-[a-z0-9]+$/
const isSlot=key=>Object.hasOwn(legacy,key)||runKey.test(key)
export const slotTitle=key=>legacy[key]||'第 '+runKey.exec(key)?.[1]+' 局'
export const originName=r=>r?.atlas?.others?.[r.atlas.origin??0]?.state?.name||r?.state?.name||'未命名'
export const defaultSettings={quality:2,sound:false,music:52,ambience:48,cycles:true,effects:true,fps:60,keys:true}
export class Archive {
  constructor(local) {
    this.memory={}
    try{this.local=local||window.localStorage}catch{this.local=null}
    this.persist=!!this.local
  }
  raw(key){
    try{if(this.local)return this.local.getItem(prefix+key)}catch{this.persist=false}
    return this.memory[key]
  }
  read(key){
    const value=this.raw(key)
    if(!value)return null
    try{return JSON.parse(value)}catch{return null}
  }
  write(key,obj) {
    const value=JSON.stringify(obj)
    try{
      if(!this.local){this.memory[key]=value;return this.persist=false}
      this.local.setItem(prefix+key,value)
      this.memory[key]=value
      this.persist=true
      return true
    }catch{return this.persist=false}
  }
  settings() {
    const s=this.read('options')||{},v={...defaultSettings}
    for(const k in v)if(typeof v[k]===typeof s[k])v[k]=s[k]
    if(![0,1,2].includes(v.quality))v.quality=2
    if(![30,60,120].includes(v.fps))v.fps=60
    v.music=clamp(v.music,0,100);v.ambience=clamp(v.ambience,0,100)
    return v
  }
  keys(){
    const names=new Set([...Object.keys(legacy),...Object.keys(this.memory)])
    try{
      if(this.local)for(let i=0;i<this.local.length;i++){
        const name=this.local.key(i)
        if(name?.startsWith(prefix))names.add(name.slice(prefix.length))
      }
    }catch{this.persist=false}
    return [...names].filter(k=>isSlot(k)&&this.raw(k)!=null)
  }
  list(){
    return this.keys().map(key=>({key,record:this.read(key)}))
      .sort((a,b)=>(b.record?.time||0)-(a.record?.time||0)||b.key.localeCompare(a.key,'en',{numeric:true}))
  }
  create(g){
    const n=1+this.keys().reduce((m,k)=>Math.max(m,Number(runKey.exec(k)?.[1]||0)),0)
    // The suffix distinguishes two simultaneous new games with the same
    // village name, map seed and display number. No separate index to lose.
    const key='run-'+n+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,10)
    if(!isSlot(key)||this.raw(key)!=null)return null
    return this.write(key,pack(g))||!this.local?key:null
  }
  remove(key){
    if(!isSlot(key))return false
    try{
      if(this.local)this.local.removeItem(prefix+key)
      delete this.memory[key]
      return true
    }catch{this.persist=false;return false}
  }
  save(g,slot='auto'){
    if(!isSlot(slot))return false
    return this.write(slot,pack(g))
  }
  load(slot='auto'){
    const record=this.read(slot)
    return record?restore(record):null
  }
}
export function pack(g) {
  return {format:'栖川志',version:1,time:Date.now(),elapsed:g.elapsed??0,state:g.town.s,atlas:atlasOf(g.town),view:g.view?.goal?{...g.view.goal}:null}
}
export function summary(record){
  const others=record.atlas?.others||{}
  const states=[record.state,...Object.values(others).map(v=>v?.state)]
  const home=others[record.atlas?.origin??0]?.state||record.state
  const lost=states.filter(s=>s?.ended).length
  return {rule:home.rule,day:record.state.day,villages:states.length-lost,lost,
    people:states.reduce((n,s)=>n+(s?.people?.length||0),0),
    seconds:states.reduce((n,s)=>n+(Number(s?.playSeconds)||0),0)}
}
function valid(condition) {
  if(!condition)throw new Error('存档格式错误或数据不完整')
}
const int=(n,lo=0,hi=1e7)=>Number.isInteger(n)&&n>=lo&&n<=hi
const num=(n,lo=0,hi=1e12)=>Number.isFinite(n)&&n>=lo&&n<=hi
const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o)
const goods=(o,lo=0,all=false)=>{
  valid(plain(o)&&(!all||KEYS.every(k=>k in o)))
  for(const [k,v] of Object.entries(o))valid(KEYS.includes(k)&&num(v,lo))
}
const text=(s,n=512)=>typeof s==='string'&&s.length<=n
export function restore(record) {
  valid(record?.format==='栖川志'&&record.version===1)
  const current=readVillage(record)
  const a=record.atlas
  if(a!=null){
    const index=i=>int(i,0,villages.length-1)
    valid(plain(a)&&plain(a.others)&&index(a.current)&&int(a.seed,0,0x7fffffff))
    const origin=a.origin??0
    valid(index(origin)&&(!origin||regionMap(origin)!=null))
    valid((a.current===origin||Object.hasOwn(a.others,origin))&&isLocalMap(a.current,current.town.s.map))
    const others={}
    for(const [key,entry] of Object.entries(a.others)){
      valid(index(+key)&&String(+key)===key&&+key!==a.current&&plain(entry)&&!entry.atlas&&isLocalMap(+key,entry.state?.map))
      const {town,view}=readVillage(entry)
      others[key]={state:town.s,view}
    }
    const day=Math.max(current.town.s.day,...Object.values(others).map(o=>o.state.day))
    for(const o of Object.values(others))syncCalendar(o.state,day)
    if(current.town.s.day<day){
      syncCalendar(current.town.s,day)
      current.town.refresh(true)
    }
    current.town.atlas={seed:a.seed,current:a.current,others}
    if(origin)current.town.atlas.origin=origin
  }
  valid(record.elapsed==null||num(record.elapsed,0,daySeconds(current.town.now)))
  current.elapsed=record.elapsed??0
  return current
}
function readVillage(record){
  const s=record.state
  valid(s?.v===1&&text(s.name,12)&&int(s.day)&&int(s.seed,0,0x7fffffff)&&int(s.map,0,MAPS.length-1)&&int(s.rule,0,5)&&int(s.rank,1,9))
  if(s.playSeconds!=null)valid(num(s.playSeconds))
  if(s.deedCost!=null)valid(int(s.deedCost))
  if(s.dragonDay!=null)valid(int(s.dragonDay,0,s.day)&&!date(s.dragonDay).leap&&date(s.dragonDay).doy===14)
  if(s.ended!=null)valid(typeof s.ended==='boolean')
  const legacy=s.size==null
  if(legacy){
    valid(plain(s.cleared)&&Object.keys(s.cleared).every(k=>int(+k,0,3135)))
    s.cleared=Object.fromEntries(Object.keys(s.cleared).map(k=>[+k%56+Math.floor(+k/56)*SIZE,1]))
    s.legacy=true
    s.size=SIZE
    if(s.rule===2)s.rank=9
  }
  if(s.housingV!=null)valid(s.housingV===2)
  if(s.lodging!=null)valid(s.housingV===2&&plain(s.lodging)&&int(s.lodging.count,1,8000)&&int(s.lodging.until,0,s.day+360))
  if(s.applicants!=null)valid(int(s.applicants,1,4))
  if(s.nextArrivalYear!=null)valid(int(s.nextArrivalYear,1,date(s.day).year+4))
  valid(s.size===SIZE&&(s.legacy==null||typeof s.legacy==='boolean'))
  if(s.limits!=null)valid(plain(s.limits)&&Object.entries(s.limits).every(([k,n])=>KEYS.includes(k)&&int(n)))
  if(s.clearing!=null)valid(Array.isArray(s.clearing)&&s.clearing.length<=SIZE*SIZE&&s.clearing.every(i=>int(i,0,SIZE*SIZE-1)))
  const inventory=(o,low=0)=>{
    if(plain(o)&&!('iron' in o))o.iron=0
    if(legacy&&plain(o))for(const k of ['tools','wine'])o[k]??=k==='tools'&&o===s.stock?22:0
    goods(o,low,true)
  }
  if(s.fest!=null){
    const {round,marks,until}=s.fest
    valid(int(round,-1,Math.floor(s.day/24))&&int(until,0,s.day+30))
    valid(Array.isArray(marks)&&marks.length<=4&&new Set(marks).size===marks.length&&marks.every(n=>int(n,0,3)))
    valid(round===-1?until===0&&marks.length===0:marks.includes(round%4)&&(until>=30&&date(until-30).round===round||!s.splitStores&&until>=24*round+8&&until<24*(round+1)+8))
  }
  if(s.heritage||s.rule===3) {
    valid(plain(s.heritage)&&plain(s.heritage.paid)&&['','won','time'].includes(s.heritage.result))
    for(const [k,n] of Object.entries(RELIEF))valid(int(s.heritage.paid[k],0,n))
  }
  valid(Array.isArray(s.buildings)&&(s.founding===true?s.buildings.length===0:s.buildings[0]?.type==='hall')&&s.buildings.length<=SIZE*SIZE)
  valid(Array.isArray(s.people)&&s.people.length<=8000)
  valid((s.people.length===0)===(s.ended===true))
  const ids=new Set(),occupied=new Set()
  for(const b of s.buildings) {
    if(b.type==='wood')b.type='forest'
    valid(Object.hasOwn(BOOK,b.type)&&!BOOK[b.type].tool&&int(b.id,1)&&!ids.has(b.id)&&b.id<s.next)
    ids.add(b.id)
    valid(int(b.x)&&int(b.z)&&int(b.rot,0,3)&&int(b.lv,1,b.type==='hall'?9:3)&&int(b.w,1,SIZE)&&int(b.d,1,SIZE))
    if(b.type==='hall')valid(b===s.buildings[0]&&(!b.left||b.left===b.clear?.length&&plain(b.items)))
    const shape=box(b.type,b.x,b.z,b.rot)
    if(b.operated!=null)valid(['hearth','weave','kitchen'].includes(b.type)&&typeof b.operated==='boolean')
    if(b.minedDays!=null)valid(BOOK[b.type].ore&&int(b.minedDays))
    if(b.merged!=null){
      valid(int(b.merged,1,5)&&(!b.left||b.assembly||['house','court'].includes(b.type)&&b.relocated===true)&&(['warehouse','barn'].includes(b.type)||['court','house'].includes(b.type)&&b.lv===3))
      shape.w*=2**b.merged;shape.d*=2**b.merged
    }
    if(b.parts!=null)valid(b.assembly&&b.merged&&Array.isArray(b.parts)&&b.parts.length===4)
    if(b.movedFrom!=null){
      const from=b.movedFrom
      valid(b.relocated===true&&b.left>0&&b.merged&&!b.assembly&&['court','house'].includes(b.type)&&plain(from)&&
        int(from.x)&&int(from.z)&&inside(from.x+b.w-1,from.z+b.d-1)&&int(from.rot,0,3)&&num(from.work,0,1000))
    }
    if(b.pantry!=null)valid(plain(b.pantry)&&num(b.pantry.food)&&num(b.pantry.fuel)&&num(b.pantry.tea??0)&&(!b.pantry.tea||['仓库','市集'].includes(b.pantry.supplier))&&!!BOOK[b.type].beds)
    if(b.age!=null)valid(int(b.age,0,30))
    if(b.items!=null) {
      valid(!!BOOK[b.type].storage)
      goods(b.items)
      valid(Object.keys(b.items).every(k=>k!=='coin'&&(b.type==='hall'||b.type==='barn'&&!s.splitStores||depotKind(k)===b.type)))
      for(const kind of ['barn','yard','warehouse'])valid(filled(b,kind)<=depotSize(b)+1e-6)
    }
    if(b.expansion&&b.type==='hall')valid(s.rank<9&&['','farm','craft','trade'].includes(b.expansion.blessing))
    if(b.expansion)valid(plain(b.expansion)&&num(b.expansion.left,0,1000)&&num(b.expansion.work,b.expansion.left,1000))
    if(b.haul!=null)valid(num(b.haul))
    if(b.source!=null)valid(int(b.source))
    valid(isPlot(b.type)?b.w<=8&&b.d<=8:b.type==='bridge'?((b.rot===1&&b.w===1)||(b.rot===0&&b.d===1)):b.w===shape.w&&b.d===shape.d)
    valid(inside(b.x+b.w-1,b.z+b.d-1))
    cells(b,(x,z,i)=>{valid(!occupied.has(i));occupied.add(i)})
    if(b.seedling!=null)valid(isCrop(b.type)&&(b.seedling===''||localCrop(s.map,b.seedling)))
    if(b.type==='orchard'){
      valid(b.seedling==null||b.seedling===''||isFruit(b.seedling))
      valid(b.growth==null||int(b.growth,0,b.seedling===''?0:GROW_DAYS))
    }else if(regions[s.map]&&b.seedling)valid(!isFruit(b.seedling))
    if(b.greenhouse!=null)valid(typeof b.greenhouse==='boolean')
    if(b.recipe!=null)valid(b.type==='brewery'&&recipesFor(s.map).includes(b.recipe))
    if(b.animal!=null)valid(b.type==='ranch'&&species.includes(b.animal))
    if(b.type==='field')valid(int(b.growth??8,0,8)&&int(b.harvest??0,0,6))
    if(b.type==='ranch'&&['sheep','keep','bredDays'].some(k=>k in b)){
      valid(int(b.sheep,0,penSize(b))&&int(b.keep,2,penSize(b))&&int(b.bredDays,0,stockOf(b).days-1))
    }
    if(b.clear!=null){
      valid(Array.isArray(b.clear)&&b.clear.length<=b.w*b.d)
      const pending=new Set()
      for(const item of b.clear){
        valid(Array.isArray(item)&&[2,3].includes(item.length)&&b.left>0)
        const [i,k,tree]=item,x=i%SIZE,z=Math.floor(i/SIZE)
        valid(int(i,0,SIZE*SIZE-1)&&!pending.has(i)&&x>=b.x&&x<b.x+b.w&&z>=b.z&&z<b.z+b.d&&['wood','stone'].includes(k))
        pending.add(i)
        if(tree!=null){
          valid(k==='wood'&&plain(tree)&&(tree.age==null||int(tree.age,0,30))&&BOOK[tree.type]?.plant&&int(tree.id,1,s.next-1)&&!ids.has(tree.id)&&int(tree.rot,0,3))
          ids.add(tree.id)
        }
      }
    }
    if(b.style!=null)valid(b.type==='house'&&int(b.style,0,7))
    if(!s.singleFarmer&&(b.type==='ranch'||b.type==='field'||b.type==='orchard')&&int(b.limit,0,Math.ceil(b.w*b.d/(b.type==='ranch'?2:5))))b.limit=Math.min(b.limit,staffLimit(b))
    valid(int(b.limit,0,staffLimit(b))&&int(b.priority,-1,1)&&num(b.left,0,1000)&&num(b.work,b.left)&&num(b.crop)&&int(b.damage))
  }
  const reserved=new Set()
  const index=new Map(s.buildings.map(b=>[b.id,b]))
  for(const b of s.buildings)if(b.assembly!=null){
    valid((b.type==='court'&&b.lv===3||['warehouse','barn'].includes(b.type)&&b.parts)&&b.merged>0&&b.left>0&&!b.relocated&&!b.expansion&&Array.isArray(b.assembly)&&b.assembly.length===4)
    if(b.parts){
      const lots=new Set(),assigned=new Set()
      for(const [i,p] of b.parts.entries()){
        const id=b.assembly[i]
        valid(int(id,1,s.next-1)&&!ids.has(id)&&plain(p)&&int(p.x)&&int(p.z)&&inside(p.x+b.w/2-1,p.z+b.d/2-1)&&
          int(p.rot,0,3)&&int(p.priority,-1,1)&&num(p.work,0,1000)&&int(p.order,1,SIZE*SIZE))
        ids.add(id)
        cells({x:p.x,z:p.z,w:b.w/2,d:b.d/2},(x,z,j)=>{valid(!lots.has(j));lots.add(j)})
        if(p.allocation!=null){
          goods(p.allocation)
          valid(Object.keys(p.allocation).every(k=>b.type==='court'?['food','fuel','tea'].includes(k):k!=='coin'&&depotKind(k)===b.type))
        }
        if(p.supplier!=null)valid(b.type==='court'&&['市集','仓库'].includes(p.supplier))
        if(b.type==='court'){
          valid(Array.isArray(p.residents)&&p.residents.length<=8000)
          for(const person of p.residents){valid(int(person,1,s.nextPerson-1)&&!assigned.has(person));assigned.add(person)}
        }
      }
      continue
    }
    for(const id of b.assembly){
      const home=index.get(id)
      valid(home?.type==='court'&&home.lv===3&&!home.left&&!home.expansion&&!reserved.has(id)&&
        home.w*2===b.w&&(home.merged||0)===b.merged-1)
      reserved.add(id)
    }
  }
  valid(int(s.next,1)&&int(s.nextPerson,1))
  const people=new Set()
  for(const p of s.people){
    valid(text(p.name,16)&&int(p.id,1)&&!people.has(p.id)&&p.id<s.nextPerson&&int(p.age)&&int(p.sick))
    people.add(p.id)
  }
  for(const k of ['stock','monthIn','monthOut','yesterday'])inventory(s[k],k==='yesterday'?-1e12:0)
  if(s.crops!=null)valid(plain(s.crops)&&Object.entries(s.crops).every(([k,v])=>localCrop(s.map,k)&&num(v))&&Object.values(s.crops).reduce((a,b)=>a+b,0)<=s.stock.food+1e-6)
  goods(s.auto,-100000)
  if(s.shipments!=null)goods(s.shipments)
  valid(s.dues==null||int(s.dues))
  valid(Array.isArray(s.earned)&&s.earned.length<=8&&s.earned.every(a=>text(a,16)))
  for(const k of ['mood','health','hunger','chill','winterWear','morale'])valid(num(s[k],-100))
  valid(plain(s.policy)&&['ration','taxes','labor'].every(k=>int(s.policy[k],0,2))&&int(s.builders,1,9))
  valid(plain(s.stats)&&['deals','harvest','built','births','losses','saved','trade'].every(k=>num(s.stats[k])))
  for(const list of [s.stats.days,s.stats.years])if(list!=null){
    valid(Array.isArray(list)&&list.length<=30)
    for(const v of list){valid(int(v.day)&&int(v.pop));inventory(v.stock)}
  }
  if(s.sprouts!=null)valid(plain(s.sprouts)&&Object.entries(s.sprouts).every(([k,v])=>int(+k,0,SIZE*SIZE-1)&&int(v,0,s.day)))
  valid(Array.isArray(s.stats.months)&&s.stats.months.length<=24)
  for(const m of s.stats.months) {
    for(const k of ['stock','in','out'])inventory(m[k])
    valid(int(m.day)&&int(m.pop)&&num(m.mood))
  }
  valid(plain(s.cleared)&&Object.keys(s.cleared).every(k=>int(+k,0,SIZE*SIZE-1)))
  valid(int(s.quest,0,9)&&['','farm','craft','trade'].includes(s.blessing))
  valid(Array.isArray(s.orders)&&s.orders.length<=3)
  for(const o of s.orders)valid(KEYS.includes(o.k)&&text(o.patron,20)&&int(o.qty)&&int(o.coin))
  valid(Array.isArray(s.notices)&&s.notices.length<=100)
  for(const n of s.notices)valid(text(n.msg)&&int(n.day)&&['info','bad','good'].includes(n.kind))
  if(s.pending){
    const e=s.pending
    valid(text(e.title)&&text(e.story)&&Array.isArray(e.choices)&&e.choices.length===3)
    if(e.trial!=null)valid(validRound(e.trial)&&occasion({s,now:date(s.day)})===e.trial.kind)
    if(e.kind!=null)valid(e.kind==='refugees'&&int(e.choices[0]?.people,10,29)&&int(e.choices[0]?.children,0,e.choices[0].people))
    for(const c of e.choices){
      valid(text(c.text));goods(c.pay);goods(c.reward)
      for(const k of ['people','children','ill','mood','health'])valid(c[k]==null||int(c[k],k==='people'||k==='children'?0:-25,k==='people'?29:25))
      if(c.damage)valid(Array.isArray(c.damage)&&c.damage.length<=SIZE*SIZE&&c.damage.every(x=>int(x)))
    }
  }
  const t=new Town({save:s})
  const v=record.view
  const view=v&&num(v.x)&&num(v.z)&&num(v.pitch)&&num(v.zoom)&&num(v.yaw,-1e7)?{
    x:clamp(v.x,0,SIZE),z:clamp(v.z,0,SIZE),yaw:v.yaw,pitch:clamp(v.pitch,.366,1.395),zoom:clamp(v.zoom,.39,3.16)
  }:null
  return {town:t,view}
}
export function download(blob,name){
  const url=URL.createObjectURL(blob),a=document.createElement('a')
  a.download=name;a.href=url
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),15000)
}
