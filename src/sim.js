import {playRound} from './diversions.js'
import {residence,composition,compatible,handover,assemblyCost,startAssembly,undoAssembly,canUndoAssembly,temporaryBeds} from './courtyards.js'
import { SIZE, Valley, idx, clamp, hash, inside, distance, cells, around, rim, line } from './world.js'
import { BOOK, KEYS, GOODS, RANKS, LEVELS, SEASONS, WEATHER, POLICIES, FESTIVALS, homeBeds, upgradeCost } from './catalog.js'
import {isPlot,isCrop,isFruit,staffLimit,fieldCost,growing,cultivate,CROPS,trimCrops,tendForest,GROW_DAYS,raising,fruitTree,cropsFor,recipesFor,winterCrop} from './farming.js'
import {COAST,DESERT,regions,localWeather} from './regions.js'
import {prepare,assign,work,biography} from './labor.js'
import {initHerd,breed,trimHerd,dailyFeed,dailyYield} from './herds.js'
import { reached,fitBatch } from './production.js'
import * as depot from './depots.js'
import { scenery } from './sights.js'
import { DEADLINE, RELIEF, oldTown, reliefGoals } from './heritage.js'

export const MONTH = 30, YEAR = 12 * MONTH, SEASON = 3 * MONTH
export {DAY_SECONDS} from './lunisolar.js'
export const TERM=YEAR/24
export const TERMS='立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至 小寒 大寒'.split(' ')
import {date,yearStart,syncCalendar,monthName,dayName} from './lunisolar.js'
export {date,yearStart}
export const stamp = day => {
  const d = date(day)
  return `${d.year}年${monthName(d)}${dayName(d.day)}`
}
export const number = n => Math.floor(n + .00001)
export const pct = n => Math.round(n * 100) + '%'
export const list = (obj,op='') => Object.entries(obj||{}).map(([k,v])=>`${GOODS[k].name}${op}${Number(v.toFixed(2))}`).join('、')
export const times = (obj,m) => Object.fromEntries(Object.entries(obj || {}).map(([k,v])=>[k,v*m]))
export const sum = (array, fn) => array.reduce((a,b)=>a+fn(b),0)
const names = ['闻舟','南枝','秋白','怀山','知夏','小满','石头','林泉','春禾','长宁','晚晴','文远','平安','云生','荷香','书仪','庭松','喜儿','望舒','若谷','桂兰','锦绣','云岫','柏年','兰溪','青竹','玉衡','有余','星野','玉梅','三娘','子庚','采薇','清和']
const surnames = '沈顾周钱柳陈余叶陶苏谢杜林宋江徐钟赵陆李孟方程吴杨张王韩唐秦花许朱'
const zeros = () => Object.fromEntries(KEYS.map(k=>[k,0]))
export function box(type,x,z,rot=0) {
  const d = BOOK[type]
  return {type,x,z,rot,w:rot%2?d.d:d.w,d:rot%2?d.w:d.d}
}
export function dateWeather(seed, day, map=0) {
  const d = date(day), r = hash(seed, Math.floor(day/TERM), 14)
  if(regions[map])return localWeather(map,d,r)
  if(d.leap&&d.season===1)return 'heat'
  const fixed={1:'shower',5:'rain',11:'heat',17:'frost',18:'frost',19:'snow',20:'blizzard',23:'blizzard'}
  if(d.term in fixed)return fixed[d.term]
  if(day<TERM)return 'sun'
  return [
    r<.23?'mist':r<.55?'shower':'sun',
    r<.3?'rain':r<.65?'heat':'sun',
    r<.22?'shower':r<.42?'mist':'sun',
    r<.18?'blizzard':r<.56?'snow':'frost'
  ][d.season]
}

export class Town {
  constructor(options={}) {
    const {seed=318, map=0, rule=0, name='柳溪渡', save} = options
    this.s = save || {
      v:1, calendarV:2, terrainV:2, size:SIZE, seed, map, rule, name, day:0, rank:rule===2?9:1, next:1, nextPerson:1, people:[], buildings:[],
      stock: rule===1 ? {food:135,wood:43,stone:16,fuel:16,herb:4,tea:0,silk:0,coin:45}
        : {food:215,wood:86,stone:38,fuel:32,herb:10,tea:0,silk:0,coin:98},
      mood:71, health:92, hunger:0, chill:0, winterWear:0, morale:0, cleared:{},
      policy:{taxes:1,ration:1,labor:1}, builders:2, notices:[], quest:0, earned:[],
      stats:{deals:0,harvest:0,built:0,births:0,losses:0,saved:0,trade:0,months:[]},
      monthIn:zeros(),monthOut:zeros(),yesterday:zeros(), orders:[], auto: {}, pending:null, ended:false,
      blessing:'', shipments:{}, dues:0
    }
    this.s.singleFarmer=true
    // Old monthly invitations did not represent enrolled residents.
    delete this.s.applicants
    const adapting=save&&!save.housingV
    this.s.housingV=2
    if(save&&!save.calendarV){
      const convert=d=>yearStart(1+Math.floor(d/96))+Math.floor(d%96*30/8)
      if(save.holiday!=null)save.holiday=Math.floor(convert(save.holiday*4)/TERM)
      if(save.fest?.round>=0)save.fest.until=convert(save.fest.until-8)+MONTH
      for(const e of [...save.stats.months,...save.notices])e.day=convert(e.day)
      save.day=convert(save.day)
      save.calendarV=2
    }
    if(!save&&rule===3){
      this.s.seed=318
      this.s.map=0
      if(!options.name)this.s.name='长汀县'
    }
    if(!save&&rule===4)Object.assign(this.s.stock,{food:300,wood:132,stone:68,fuel:70,coin:185})
    if(!save&&rule===5)Object.assign(this.s.stock,{food:165,wood:65,stone:26,fuel:25,coin:70})
    for(const k of KEYS)this.s.stock[k]??=k==='tools'?(rule===1?10:rule===4?36:22):0
    this.world = new Valley(this.s.seed, this.s.map, !!this.s.legacy,this.s.terrainV===2)
    if(!save)this.s.regionSeed=Math.floor(Math.random()*0x7fffffff)
    this.camp={...box('hall',22,22),id:0,items:{}}
    this.s.limits??={}
    this.s.clearing??=[]
    for(const b of this.s.buildings)if(b.type==='ranch')initHerd(b,true)
    this.s.crops??={}
    this.recipes=recipesFor(this.s.map)
    for(const b of this.s.buildings)if(isCrop(b.type)){
      b.seedling??=regions[this.s.map]?cropsFor(this.s.map,b.type)[0]:b.type==='orchard'?'apple':'rice'
      if(isFruit(b.seedling))b.type='orchard'
      // A planted orchard in an older village already bore fruit.
      if(b.type==='orchard')b.growth??=b.seedling?GROW_DAYS:0
    }else if(b.type==='brewery')b.recipe??=this.recipes[0]
    this.s.shipments??={}
    this.s.fest??={until:0,round:-1,marks:[]}
    this.s.dues??=0
    this.resources = this.world.initial.slice()
    this.rev = 1
    this.growthRev = 0
    this.serial = 1
    this.events = []
    this.byCell = []
    if (!save) {
      if(options.frontier||regions[this.s.map]){
        this.s.founding=true;this.s.splitStores=true;this.s.frontier=true
        for(let i=0;i<10;i++)this.person(20+i)
        Object.assign(this.s.stock,{food:300,wood:150,stone:75,fuel:65})
      }else this.found()
      if(rule===3){
        this.refresh(true)
        oldTown(this)
      }
      this.makeOrders()
    }
    if(!this.s.founding&&!this.s.splitStores)this.startStores()
    for(const site of this.s.buildings)if(site.assembly&&!site.parts)startAssembly(this,site)
    this.refresh(true)
    if(adapting&&!this.s.founding&&!this.free&&this.pop>this.beds){
      const count=this.pop-this.beds
      this.s.lodging={count,until:this.s.day+YEAR}
      this.log('住宅定额已调整。'+count+' 位乡亲暂借宿里正堂，360 日内请补足床位。','info',false)
      this.refresh()
    }
  }
  get unsheltered(){return Math.max(0,this.pop-this.beds-(this.s.lodging?.count||0))}
  startStores(){
    const s=this.s
    for(const b of s.buildings)if(b.type==='barn'&&b.items)b.items={food:b.items.food||0}
    this.reindex()
    const h=this.hall
    for(const type of ['barn','yard','warehouse']){
      if(s.buildings.some(b=>b.type===type&&!b.left))continue
      const candidates=this.world.land.filter(p=>p.ground==='grass').sort((a,b)=>
        Math.hypot(a.x-h.x+4,a.z-h.z+8)-Math.hypot(b.x-h.x+4,b.z-h.z+8))
      for(const {x,z} of candidates){
        const plan=box(type,x,z)
        let ok=true
        cells(plan,(u,v,i)=>{if(!inside(u,v)||this.byCell[i]||this.resources[i]||this.world.land[i].ground!=='grass'||this.bridgeEnds.has(i))ok=false})
        if(!ok)continue
        this.add(plan,true)
        this.reindex()
        break
      }
    }
    s.splitStores=true
  }
  get now() { return date(this.s.day) }
  get weather() { return dateWeather(this.s.seed, this.s.day,this.s.map) }
  get region() {return regions[this.s.map]}
  get quarryYears(){return [50,25,Infinity,40,80,35][this.s.rule]}
  get quarryLife(){return this.free?Infinity:yearStart(1+this.quarryYears)}
  get free() { return this.s.rule===2 }
  get festival() {
    const {day,fest}=this.s
    return day<fest.until?fest.round%4:-1
  }
  festivalPlan() {
    const s=this.s,f=FESTIVALS[this.now.season]
    const goals=Object.entries(f.sites).map(([k,n])=>[BOOK[k].name,this.count(k),n,k])
    const reason=s.ended?'乡人已离去':this.festival>=0?'节会进行中':s.fest.round===this.now.round?'本季已举办':
      !this.free&&goals.some(([,v,n])=>v<n)?'尚缺场地':!this.afford(f.cost)?this.shortage(f.cost):''
    return {f,goals,reason}
  }
  celebrate() {
    const {f,reason}=this.festivalPlan()
    if(reason||this.s.pending)return false
    const {fest,day}=this.s,i=this.now.season
    this.pay(f.cost)
    fest.round=this.now.round
    fest.until=day+MONTH
    if(!fest.marks.includes(i)){
      fest.marks.push(i)
      if(fest.marks.length===4)this.log('四时节印已齐，此后每月另得游资 40 文。','good')
    }
    if(i===2)this.gain('coin',this.scenic.size*30)
    if(i===3)this.s.health=Math.min(100,this.s.health+10)
    this.log(f.name+'开场，乡亲们入席庆贺。','good')
    this.event('festival')
    this.refresh()
    return true
  }
  get pop() { return this.s.people.length }
  get built() { return this.s.buildings.filter(b=>!b.left) }
  get(id) { return this.s.buildings.find(b=>b.id===id) }
  at(x,z) { return inside(x,z)?this.byCell[idx(x,z)]:null }
  count(type,done=true) {return this.s.buildings.filter(b=>b.type===type&&(!done||!b.left)).length}
  info(b) {return this.biz[b.id]||{}}
  event(type, props={}) {this.events.push({type,...props})}
  log(msg,kind='info',pop=true) {
    this.s.notices.unshift({day:this.s.day,msg,kind})
    this.s.notices.length = Math.min(this.s.notices.length,100)
    if (pop) this.event('note',{msg,kind})
  }
  found() {
    const set = (t,x,z,r=0) => this.add(box(t,x,z,r),true)
    set('hall',22,22)
    set('house',19,23).lv=2
    set('house',19,26,1).lv=2
    set('house',22,26,2)
    set('forest',14,26,2)
    set('field',18,19,1)
    set('fish',27,23,1)
    set('cherry',18,24)
    set('willow',26,27)
    set('lantern',25,24)
    set('lantern',24,27)
    set('pine',21,17)
    const span = this.bridge(30,25,0)
    if(span) this.add(span,true)
    this.reindex()
    const path = (x,z,a,b) => {
      for(const p of line({x,z},{x:a,z:b})) if(!this.at(p.x,p.z)&&this.world.get(p.x,p.z).ground==='grass') {
        const r=set('road',p.x,p.z)
        this.byCell[idx(p.x,p.z)]=r
      }
    }
    path(14,25,36,25)
    path(21,18,21,29)
    path(16,22,21,22)
    path(21,28,24,28)
    path(26,22,26,25)
    path(34,21,34,28)
    if (this.world.get(35,23).ground==='grass'&&this.world.get(36,24).ground==='grass') set('pavilion',35,23,3)
    for(const age of [34,32,30,22,28,19,45,46,37,23,16,13,8,5]) this.person(age)
    this.log('乡亲携粮入谷，在两岸架起第一座石拱桥。','good',false)
    this.log('春水初生，入秋前备好空屋和口粮，以便安置难民。','info',false)
  }
  person(age) {
    const id=this.s.nextPerson++, n=this.s.seed
    const name=surnames[Math.floor(hash(n,id,147)*surnames.length)]+names[Math.floor(hash(n,id,93)*names.length)]
    this.s.people.push({id, name, age, home:0, job:0, sick:0})
  }
  add(spec,done=false) {
    const d=BOOK[spec.type]
    if(spec.type==='ranch')initHerd(spec)
    if(spec.type==='field')spec.seedling??=cropsFor(this.s.map,'field')[0]
    if(spec.type==='brewery')spec.recipe??=this.recipes[0]
    if(spec.type==='orchard'){spec.seedling='';spec.growth=0}
    const work=(isCrop(spec.type)?spec.w*spec.d:spec.type==='ranch'?Math.ceil(spec.w*spec.d*2.25):Math.max(1,d.work))+(spec.type==='bridge'?Math.max(spec.w,spec.d):0)
    const b={...spec,id:this.s.next++,left:done||this.free?0:work,work,lv:1,limit:staffLimit(spec),priority:0,paused:false,crop:0,damage:0}
    this.s.buildings.push(b)
    return b
  }
  reindex(forestOnly=false) {
    this.byCell = new Array(SIZE*SIZE).fill(null)
    this.resources=this.world.initial.slice()
    this.reservedTrees=new Map()
    this.committed=new Map()
    for(const b of this.s.buildings)if(b.assembly)for(const id of b.assembly)this.committed.set(id,b.id)
    for(const i in this.s.cleared) this.resources[+i]=this.s.cleared[i]==='tree'?'wood':''
    for(const b of this.s.buildings) {
      cells(b,(x,z,i)=>{this.byCell[i]=b; this.resources[i]=''; this.s.cleared[i]=1})
      for(const [i,k,tree] of b.clear||[]){
        this.resources[i]=k
        if(tree)this.reservedTrees.set(i,tree)
      }
    }
    this.roads=new Set()
    this.bridgeEnds=new Set()
    for(const b of this.s.buildings)if(b.type==='bridge'){
      this.bridgeEnds.add(b.rot?idx(b.x,b.z-1):idx(b.x-1,b.z))
      this.bridgeEnds.add(b.rot?idx(b.x,b.z+b.d):idx(b.x+b.w,b.z))
    }
    const queue=[]
    const visit=(x,z,i)=>{
      const b=this.byCell[i]
      if(b&&!b.left&&BOOK[b.type].path&&!this.roads.has(i)) {
        this.roads.add(i)
        queue.push([x,z])
      }
    }
    rim(this.hall,visit)
    for (let p=0;p<queue.length;p++) {
      const [x,z]=queue[p]
      for (const [dx,dz] of around) if(inside(x+dx,z+dz)) {
        const j=idx(x+dx,z+dz)
        if(this.canStep(idx(x,z),j))visit(x+dx,z+dz,j)
      }
    }
    this.rev++
    // Adding/removing a tree affects movement, but not houses, lights or roads.
    if(!forestOnly)this.buildingRev=this.rev
  }
  get hall(){ return this.s.buildings[0]||this.camp }
  canStep(i,j) {
    const a=this.byCell[i],b=this.byCell[j],vertical=Math.abs(i-j)===SIZE
    return (a?.type!=='bridge'||!!a.rot===vertical)&&(b?.type!=='bridge'||!!b.rot===vertical)
  }
  links(b) {
    let okay=b.type==='hall'
    rim(b,(x,z,i)=>{
      if(!this.roads.has(i))return
      const road=this.byCell[i]
      if(road.type==='bridge'&&!!road.rot!==(z<b.z||z>=b.z+b.d))return
      okay=true
    })
    if(BOOK[b.type].path) cells(b,(x,z,i)=>{if(this.roads.has(i))okay=true})
    return okay
  }
  bridge(x,z,rot=0) {
    if(this.world.get(x,z)?.ground!=='water')return null
    for(const dir of [rot%2,(rot+1)%2]) {
      const dx=dir?0:1,dz=dir?1:0
      let a=0,c=0
      while(this.world.get(x-dx*a,z-dz*a)?.ground==='water') a++
      while(this.world.get(x+dx*c,z+dz*c)?.ground==='water') c++
      const len=a+c-1
      if(len>10||[this.world.get(x-dx*a,z-dz*a),this.world.get(x+dx*c,z+dz*c)].some(t=>t?.ground!=='grass')) continue
      return {type:'bridge',x:x-dx*(a-1),z:z-dz*(a-1),w:dir?1:len,d:dir?len:1,rot:dir}
    }
    return null
  }
  quote(b) {
    const def=BOOK[b.type]
    if (b.type==='bridge') {
      const n=Math.max(b.w,b.d)
      return {wood:8+2*n,stone:8+n}
    }
    if(b.type==='ranch')return {wood:Math.ceil(b.w*b.d*4.5),stone:b.w*b.d}
    return isCrop(b.type)?fieldCost(b):def.cost
  }
  afford(cost) {return this.free||Object.entries(cost||{}).every(([k,v])=>this.s.stock[k]+.00001>=v)}
  shortage(cost) {
    return Object.entries(cost||{}).filter(([k,v])=>this.s.stock[k]+.00001<v).map(([k,v])=>GOODS[k].name+'缺'+Math.ceil(v-this.s.stock[k])).join('、')
  }
  depots(k,origin){return depot.storesFor(this,k,origin)}
  canRemoveDepot(b){return depot.canRemoveDepot(this,b)}
  gain(k,qty,origin) {
    if(!qty)return 0
    const s=this.s
    const change=depot.moveGoods(this,k,Math.max(-s.stock[k],qty),origin)
    s.stock[k]=Math.max(0,s.stock[k]+change)
    if(k==='food'&&change<0)trimCrops(s)
    if(change>0)s.monthIn[k]+=change
    else s.monthOut[k]-=change
    return change
  }
  earn(obj,f=1,origin) {for(const [k,v] of Object.entries(obj||{})) this.gain(k,v*f,origin)}
  pay(cost,origin) {if(!this.free)this.earn(cost,-1,origin)}
  capacity(k) {return depot.capacity(this,k)}
  personInfo(p){return biography(this,p)}
  inspect(type,x,z,rot=0,move=0,plan={}) {
    const d=BOOK[type]
    const b=(type==='bridge'?this.bridge(x,z,rot):null)||box(type,x,z,rot)
    const old=move?this.get(move):null
    if(move&&(!this.movable(old)||old.type!==type))return {ok:false,b,msg:'这处建筑暂时不能迁建'}
    if(old?.merged)Object.assign(b,{w:old.w,d:old.d,merged:old.merged,lv:old.lv})
    const project=plan.assembly&&!move?composition(this,plan.assembly):null
    if(plan.assembly&&project?.after.type!==type)return {ok:false,b,msg:'请重选四座同类、同级、同尺寸的建筑'}
    if(project)Object.assign(b,project.after)
    if(type==='house'&&!move&&Number.isInteger(plan.style))b.style=plan.style&7
    if(isPlot(type)){
      const source=move?this.get(move):plan
      const w=source?.w??d.w,depth=source?.d??d.d
      Object.assign(b,{w,d:depth,rot:0})
      if(![w,depth].every(n=>Number.isInteger(n)&&n>=1&&n<=8))return {ok:false,b,msg:'地块边长限 1 至 8 格'}
      if(isCrop(type)){
        b.greenhouse=!!source?.greenhouse
        if(type==='orchard'){
          b.seedling=move?source?.seedling||'':''
          b.growth=move?source?.growth||0:0
        }else{
          b.seedling=move?source.seedling:''
          if(b.seedling&&(!Object.hasOwn(CROPS,b.seedling)||isFruit(b.seedling)))return {ok:false,b,msg:'果树和葡萄请在果园栽植'}
        }
      }
    }
    const cost=move?{coin:5}:project?.cost||this.quote(b)
    const ret={b,cost,ok:false,road:false,wood:0,stone:0,replace:[],obstacles:[]}
    const fail=msg=>({...ret,msg})
    if(this.s.ended)return fail('此地已无人居住')
    if(!inside(b.x,b.z)||!inside(b.x+b.w-1,b.z+b.d-1))return fail('超出聚落地界')
    if(!!this.s.founding!==(type==='hall')||d.tool)return fail('请选择其他地块')
    if(!move&&!project&&d.tier>this.s.rank)return fail('升为'+LEVELS[d.tier-1]+'后开放')
    if(type==='bridge'&&!this.bridge(x,z,rot))return fail('请在两岸相距十格以内的水面架桥')
    let hit='',water=0,hill=false
    cells(b,(cx,cz,i)=>{
      const there=this.byCell[i]
      if(!d.path&&this.bridgeEnds.has(i))hit='桥头'
      if(there&&there.id!==move&&!project?.group.includes(there)) {
        if(['gate','moon','corridor'].includes(type)&&['road','dirt'].includes(there.type)&&!there.left)ret.replace.push(there.id)
        else if(BOOK[there.type].plant&&!there.left&&!d.plant){
          ret.replace.push(there.id)
          ret.obstacles.push([i,'wood',{type:there.type,id:there.id,rot:there.rot,age:there.age??30}])
          ret.wood++
        }else hit=BOOK[there.type].name
      }
      const t=this.world.land[i]
      if(t.ground==='water')water++
      if(t.ground==='hill')hill=true
      const r=this.resources[i]
      if(r){
        ret.obstacles.push([i,r])
        ret[r]++
      }
    })
    if(hit)return fail(hit==='桥头'?'请为桥头留出通路':'已有'+hit+'占地')
    if(hill)return fail('坡度过陡，请另选平地')
    if(type==='bridge'){
      if(water!==b.w*b.d)return fail('请指向水面')
      for(const [ax,az] of b.rot?[[b.x,b.z-1],[b.x,b.z+b.d]]:[[b.x-1,b.z],[b.x+b.w,b.z]]) {
        const t=this.at(ax,az)
        if(t&&!BOOK[t.type].path)return fail('桥头被建筑占用')
      }
    }
    else if(water)return fail(d.shore?'请在紧贴水面的陆地上建造':'水面只能架桥')
    if(type==='levee'&&!this.panorama(b,1).water)return fail('请沿岸修筑')
    if(type!=='levee'&&d.shore&&!this.shore(b))return fail('需有一侧紧贴水面')
    if(type==='wheel'){
      const sides=[0,0,0,0]
      rim(b,(x,z,i)=>{
        if(this.world.land[i].ground==='water')sides[z>=b.z+b.d?0:x>=b.x+b.w?1:z<b.z?2:3]++
      })
      if(!sides[rot]||sides[rot]<Math.max(...sides))b.rot=sides.indexOf(Math.max(...sides))
    }
    ret.road=this.links(b)
    if(d.staff) {
      const m=this.modifiers(b,ret.road)
      ret.rate=m.site
      ret.factors=m.siteFactors
    }
    if(!this.afford(cost))return fail(this.shortage(cost))
    return {...ret,ok:true,msg:move?'点击迁入新址':'可在此营建'}
  }
  shore(b) {
    let found=0
    rim(b,(x,z,i)=>{if(this.world.land[i].ground==='water')found++})
    return found
  }
  place(type,x,z,rot=0,move=0,quiet=false,plan={}) {
    const p=this.inspect(type,x,z,rot,move,plan)
    if(!p.ok)return p
    const old=move?this.get(move):null
    if(move&&(!old||old.type!==type||!this.movable(old)))return {ok:false,msg:'不可迁建'}
    const job={...p.b}
    prepare(this,job,p.cost)
    this.pay(p.cost,p.b)
    if(p.replace.length)this.s.buildings=this.s.buildings.filter(b=>!p.replace.includes(b.id))
    const instant=type==='yard'||type==='hall'||isCrop(type)||BOOK[type].plant
    if(old?.merged&&!this.free)old.movedFrom={x:old.x,z:old.z,rot:old.rot,work:old.work}
    const b=move?Object.assign(old,p.b):this.add(p.b,instant)
    if(b.assembly){
      b.lv=p.b.lv
      b.work=b.w*(type==='court'?10:6)
      b.left=this.free?0:b.work
      startAssembly(this,b)
    }
    if(type==='hall'){
      delete this.s.founding
      this.log(this.region?'里正堂落址，先盖民居和粮仓，再开田、捕鱼。':'里正堂落址，请先建民居和粮食产业。','good')
    }

    if(move&&!this.free){b.relocated=true;b.left=b.work=Math.max(1,Math.ceil((b.merged?b.w*10:type==='field'?b.w*b.d:BOOK[type].work)/2));if(BOOK[type].storage)b.items={}}
    if(!this.free){b.haul=job.haul;b.source=b.assembly?.includes(job.source)?b.id:job.source;b.material=job.material}
    // Reserve the entire footprint once. A prior manual order must not pay twice.
    b.clear=this.free?[]:p.obstacles
    if(type==='field'&&!move)b.growth=0
    if(BOOK[type].plant&&!move)b.age=0
    if(instant){
      b.haul=0;b.left=b.clear.length
      b.work=Math.max(1,b.left)
      if(type==='hall'){b.items??={}}
    }
    cells(b,(x,z,i)=>{
      const j=this.s.clearing.indexOf(i)
      if(j>=0)this.s.clearing.splice(j,1)
    })
    if(b.assembly&&!b.left)handover(this,b)
    if(!move&&!b.left&&type!=='road')this.s.stats.built++
    if(type!=='road')this.log((b.merged&&residence(b)?'四合院':BOOK[type].name)+(move?'迁建动工。':b.left?'动工。':'落成。'),'info',false)
    if(quiet==='batch')cells(b,(x,z,i)=>this.byCell[i]=b)
    else this.refresh(true)
    if(!quiet)this.event('place',{b})
    return {...p,b}
  }
  movable(b){return b&&(!b.merged||residence(b))&&!this.committed.has(b.id)&&!b.left&&!b.expansion&&!['hall','bridge','road','dirt'].includes(b.type)&&this.canRemoveDepot(b)}
  canReturn(b){
    if(!b?.left||!b.movedFrom)return false
    let clear=true
    cells({...b,...b.movedFrom},(x,z,i)=>{
      if(this.byCell[i]&&this.byCell[i]!==b||this.resources[i]||this.bridgeEnds.has(i)||this.world.land[i]?.ground!=='grass')clear=false
    })
    return clear
  }
  demolish(id) {
    const b=this.get(id)
    if(!b||this.committed.has(id)||b.type==='hall'||!this.canRemoveDepot(b)||!canUndoAssembly(this,b))return false
    for(const [i,k,tree] of b.clear||[]){
      if(tree){
        const saved=this.add(box(tree.type,i%SIZE,Math.floor(i/SIZE),tree.rot),true)
        saved.id=tree.id;saved.age=tree.age??30
      }else if(this.world.initial[i]===k)delete this.s.cleared[i]
      else this.s.cleared[i]='tree'
    }
    const refund=this.refund(b)
    if(b.parts){
      undoAssembly(this,b)
      this.refresh(true)
      if(!this.free)this.earn(refund)
      this.log('已撤销合建，四处建筑恢复原址。')
      return true
    }
    if(this.canReturn(b)){
      Object.assign(b,b.movedFrom,{left:0,clear:[],haul:0})
      delete b.movedFrom;delete b.relocated
      this.refresh(true)
      this.earn(refund)
      this.log('已取消迁建，四合院恢复原址。')
      return true
    }
    if(b.pantry&&!this.free)this.earn({food:b.pantry.food,fuel:b.pantry.fuel,tea:b.pantry.tea||0},1,b)
    this.s.buildings=this.s.buildings.filter(t=>t.id!==id)
    this.refresh(true)
    if(!this.free)this.earn(refund)
    if(b.type!=='road')this.log(BOOK[b.type].name+(b.left?'已停建。':'已拆除。'))
    return true
  }
  refund(b) {
    if(b.left&&b.relocated)return {coin:5}
    if(b.assembly)return assemblyCost(b.w/2,b.type)
    return Object.fromEntries(Object.entries(this.quote(b)).map(([k,v])=>[k,Math.floor(v*(b.left?1:.5))]))
  }
  cancelClearing(points){
    const keys=new Set(points.map(p=>idx(p.x,p.z))),before=this.s.clearing.length
    this.s.clearing=this.s.clearing.filter(i=>!keys.has(i))
    this.refresh()
    return before-this.s.clearing.length
  }
  sweep(mode,points,rot=0) {
    if(this.s.founding)return {n:0}
    let n=0,amount=0
    const k=mode==='mine'?'stone':'wood',queue=new Set(this.s.clearing)
    for(const [j,{x,z}] of points.entries()) {
      if(!inside(x,z))continue
      const i=idx(x,z),b=this.byCell[i]
      if(['road','dirt','wall','levee'].includes(mode)){
        const other=points[j+1]||points[j-1]
        if((!b||BOOK[b.type].plant)&&this.place(mode,x,z,other?+(other.x===x):rot,0,'batch').ok)n++
      }else if(mode==='remove'){
        if(['road','dirt'].includes(b?.type)&&this.demolish(b.id))n++
      }else if(!b&&this.resources[i]===k&&!queue.has(i)){
        if(this.free){this.s.cleared[i]=1;amount+=this.gain(k,5)}
        else this.s.clearing.push(i)
        queue.add(i);n++
      }
    }
    if(n)this.refresh(true)
    return {n,k,amount}
  }
  wall(points,rot=0){return this.sweep('wall',points,rot).n}
  retrofitCost(b){
    const full=fieldCost({...b,greenhouse:true})
    full.wood-=fieldCost({...b,greenhouse:false}).wood
    return full
  }
  retrofit(id){
    const b=this.get(id)
    if(!b||!isCrop(b.type)||b.left||b.expansion||b.greenhouse)return false
    const price=this.retrofitCost(b)
    if(!this.afford(price))return false
    if(b.crop>this.capacity('food')-this.s.stock.food+1e-6)return false
    this.pay(price,b)
    if(b.seedling==='rice'&&b.crop>0){
      const qty=this.gain('food',b.crop,b)
      this.s.crops.rice=(this.s.crops.rice||0)+qty
      this.s.stats.harvest+=qty
      b.crop=0
    }
    b.greenhouse=true
    this.refresh(true)
    return true
  }
  chooseCrop(id,key){
    const b=this.get(id)
    if(!isCrop(b?.type)||b.left||!cropsFor(this.s.map,b.type).includes(key)||key===b.seedling)return false
    b.growth=0;b.harvest=0
    b.seedling=key;b.crop=0
    this.refresh(true)
    return true
  }
  chooseRecipe(id,key){
    const b=this.get(id)
    if(b?.type!=='brewery'||b.left||!this.recipes.includes(key))return false
    b.recipe=key
    this.refresh()
    return true
  }
  panorama(b,r) {
    const count={wood:0,stone:0,hill:0,water:0,grass:0}
    for(let z=Math.max(0,b.z-r);z<Math.min(SIZE,b.z+b.d+r);z++)
      for(let x=Math.max(0,b.x-r);x<Math.min(SIZE,b.x+b.w+r);x++) {
        if(x>=b.x&&x<b.x+b.w&&z>=b.z&&z<b.z+b.d)continue
        if(distance(b,{x,z,w:1,d:1})>r-.5)continue
        const i=idx(x,z)
        count[this.resources[i]||this.world.land[i].ground]++
      }
    return count
  }
  nearby(b,t,r,active=false) {
    return (this.groups[t]||[]).some(o=>o!==b&&o.id!==b.id&&distance(b,o)<r&&(!active||this.info(o).active))
  }
  irrigated(b) {
    return this.nearby(b,'well',5)||this.nearby(b,'wheel',7)
  }
  windShield(b){
    const r=this.region
    return !!r&&(!!b.greenhouse||this.nearby(b,r.shelter,r.radius))
  }
  floodRisk(b) {
    return this.panorama(b,2).water>0&&!this.nearby(b,'levee',6)
  }
  modifiers(b,connected=this.links(b)) {
    const d=BOOK[b.type],factors=[]
    let f=1
    const factor=(name,t)=>{
      f*=t
      factors.push([name,t])
    }
    if(!connected)factor('未通主路',.72)
    if(!this.free&&this.s.stock.tools<.1&&b.type!=='smith')factor('缺工具',.65)
    if(d.woods) {
      const n=this.panorama(b,5).wood
      factor('林木 '+n+' 株',clamp(.38+n*.026,.38,1.52))
    }
    if(d.ore) {
      const p=this.panorama(b,4)
      factor('山岩 '+(p.stone+p.hill)+' 处',clamp(.66+p.stone*.09+p.hill*.057,.66,1.55))
      if(this.s.map===1)factor('青屏岭',1.35)
      if(this.s.map===DESERT)factor('赤岩',1.2)
    }
    if(d.farm) {
      const p=this.panorama(b,2)
      let fert=0
      cells(b,(x,z,i)=>fert+=this.world.land[i].fertility)
      factor('地力',.36+.73*fert/(b.w*b.d))
      if(p.water||this.irrigated(b))factor('灌溉便利',1.21)
      if(b.type==='field'&&this.nearby(b,'wheel',7))factor('筒车',1.12)
      if(b.type==='tea'&&p.hill)factor('山岚',1.25)
      if(b.type==='field'&&this.s.map===0)factor('烟柳汀',1.15)
      if(this.s.map===DESERT&&this.irrigated(b))factor('绿洲引水',1.3)
    }
    if(b.type==='weave'&&this.nearby(b,'mulberry',5))factor('桑园',2)
    if(b.type==='fish') {
      if(this.nearby(b,'dock',6,true))factor('商埠',1.25)
      if(this.s.map===2)factor('双溪浦',1.2)
      if(this.s.map===COAST)factor('近海渔场',1.35)
    }
    if(b.type==='dock'&&this.s.map===COAST)factor('海运',1.2)
    if(['market','teahouse'].includes(b.type)&&this.nearby(b,'theater',7,true))factor('戏台',1.35)
    const buffs={fish:['willows','烟柳画桥',1.12],field:['rice','水转千畴',1.12],weave:['silk','桑陌织云',1.18],
      mulberry:['silk','桑陌织云',1.18],teahouse:['tea','茶烟松风',1.25],market:['market','灯市长街',1.25],dock:['market','灯市长街',1.25]}
    const bonus=buffs[b.type]
    if(bonus&&this.scenic?.has(bonus[0]))factor(bonus[1],bonus[2])
    const site=f,siteFactors=factors.slice()
    if(this.festival===0&&d.farm)factor('花朝游春',1.25)
    if(this.festival===1&&['teahouse','market','dock'].includes(b.type))factor('荷灯夜市',1.8)
    const season=this.now.season, weather=this.weather
    if(d.farm&&weather==='heat'&&!this.irrigated(b))factor('旱热',.65)
    if(d.farm&&(weather==='shower'||weather==='rain'))factor('雨水',1.12)
    if(d.farm&&!b.greenhouse){
      if(weather==='squall')factor('海雨',1.18)
      if(weather==='springRain')factor('甘霖',1.3)
      if(weather==='heatwave'&&!this.irrigated(b))factor('热浪',.55)
      if(weather==='typhoon'){
        const shield=this.windShield(b)
        factor(shield?'护岸堤挡风':'台风',shield?1:.65)
      }
      if(weather==='sandstorm'||weather==='dust'){
        const shield=this.windShield(b)
        factor(shield?'围墙挡风':WEATHER[weather],shield?1:weather==='dust'?.85:.55)
      }
    }
    if(['warmSun','drySun'].includes(weather)&&b.type==='orchard')factor('日照',1.12)
    if(b.type==='fish'&&weather==='breeze')factor('顺风',1.15)
    if(['fish','dock'].includes(b.type)){
      if(weather==='typhoon')factor('台风',.5)
      if(weather==='seaMist')factor('海雾',.8)
    }
    if(b.type==='dock'&&weather==='sandstorm')factor('沙暴',.7)
    if(b.type==='fish'&&season===3&&this.s.map!==COAST)factor('冬捕',.46)
    if(b.type==='gather'&&season===3)factor('冬藏',.38)
    if(b.type==='tea'&&season===0)factor('春茶',1.5)
    if(b.damage>0)factor('水患待修',.45)
    if((b.lv||1)>1)factor('扩建',1+(b.lv-1)*.55)
    if(this.active('school'))factor('开蒙',1.1)
    if(this.s.blessing==='farm'&&d.farm)factor('劝农',1.22)
    if(this.s.blessing==='craft'&&['forest','stone','iron','fuel','hearth','weave','smith'].includes(b.type))factor('匠作',1.25)
    if(this.s.policy.labor!==1)factor('劳役',[.85,1,1.18][this.s.policy.labor])
    if(this.s.mood>=80)factor('同心',1.08)
    if(this.s.mood<45)factor('疲惫',.8)
    return {site,siteFactors,factors,rate:f}
  }
  active(t){return (this.groups[t]||[]).some(b=>this.info(b).active)}
  refresh(layout=false,forestChange=false) {
    if(layout||forestChange)this.reindex(!layout)
    const s=this.s, season=this.now.season
    this.serial++
    this.biz={}
    this.groups={}
    if(layout||!this.stores)depot.indexDepots(this)
    this.beds=0
    this.beauty=0
    this.adults=s.people.filter(p=>p.age>=16)
    this.available=this.adults.filter(p=>p.sick<=0)
    this.sites=[]
    this.homes=[]
    const jobs=[]
    for(const b of s.buildings) {
      const d=BOOK[b.type], v=this.biz[b.id]={people:[],connected:this.links(b),active:false}
      if(b.left||b.expansion)this.sites.push(b)
      if(b.parts&&b.type==='court'){
        v.tempBeds=temporaryBeds(b)
        this.beds+=v.tempBeds
        this.homes.push(b)
      }
      if(b.left)continue
      if(fruitTree(b))this.beauty+=Math.min(5,b.w*b.d/4)
      ;(this.groups[b.type]??=[]).push(b)
      if(d.beds) {
        v.beds=homeBeds(b)
        this.beds+=v.beds
        this.homes.push(b)
      }
      if(d.beauty)this.beauty+=d.beauty*(b.type==='pavilion'&&this.panorama(b,2).water?2:1)
      if(!d.staff)continue
      if(b.paused||b.limit<=0)v.reason='已停工'
      else if(d.ore&&b.minedDays>=this.quarryLife)v.reason='矿脉已尽'
      else if(b.type==='ranch'&&!b.sheep)v.reason='待购牲畜'
      else if(isCrop(b.type)&&!b.seedling)v.reason='等待栽植'
      else if(reached(s,d.out))v.reason='已达生产上限'
      else if(d.farm&&(isCrop(b.type)?!growing(b,season):season===3))v.reason='休耕'
      else if(b.type==='brewery'&&!this.free&&(s.crops[b.recipe]||0)<1.4)v.reason='缺'+CROPS[b.recipe][0]
      else if(b.type==='ranch'&&!this.afford({food:dailyFeed(b)}))v.reason='缺饲粮'
      else if(b.type!=='ranch'&&d.input&&!this.afford(d.input))v.reason='缺'+Object.keys(d.input).filter(k=>s.stock[k]<d.input[k]).map(k=>GOODS[k].name).join('、')
      else if(d.out&&b.type!=='field'&&b.type!=='ranch'&&!raising(b)&&Object.keys(d.out).every(k=>s.stock[k]>=this.capacity(k)-.001)){
        const missing=Object.keys(d.out).map(depot.depotKind).find(kind=>!this.stores[kind].length)
        v.reason=missing?'待建'+BOOK[missing].name:'库满'
        if(missing)v.needsDepot=missing
      }
      else jobs.push(b)
    }
    if(layout||!this.scenic)scenery(this,!!this.scenic)
    // Keep households together across a handover, even if the four old
    // residences weren't consecutive in the building list.
    for(const b of this.homes)this.info(b).residents=[]
    const waiting=[]
    for(const who of s.people){
      const v=this.biz[who.home]
      if(v?.residents&&v.residents.length<(v.beds||v.tempBeds))v.residents.push(who)
      else{who.home=0;waiting.push(who)}
    }
    let placed=0
    for(const b of this.homes){
      const v=this.info(b)
      while(v.residents.length<(v.beds||v.tempBeds)&&placed<waiting.length){
        const who=waiting[placed++]
        who.home=b.id;v.residents.push(who)
      }
    }
    const p=this.pop-waiting.length+placed
    // Retire borrowed places as beds open. They are never a source of new capacity.
    if(s.lodging){
      s.lodging.count=Math.min(s.lodging.count,this.pop-p)
      if(s.lodging.count<=0||s.day>=s.lodging.until)delete s.lodging
    }
    jobs.sort((a,b)=>b.priority-a.priority||a.id-b.id)
    this.sites.sort((a,b)=>b.priority-a.priority||a.id-b.id)
    assign(this,jobs)
    this.short=sum(jobs,b=>b.limit-this.info(b).people.length)
    this.production=zeros()
    this.consumption=zeros()
    const projected=Object.keys(s.limits).length?{...s.stock}:null
    for(const b of this.built) {
      const v=this.info(b),d=BOOK[b.type]
      if(!d.staff)continue
      Object.assign(v,this.modifiers(b,v.connected))
      if(!v.reason&&!v.active)v.reason='缺人手'
      const m=v.people.length/staffLimit(b)
      v.out=times(d.out,m*v.rate)
      v.input=times(d.input,m)
      if(b.type==='ranch'){
        v.out.food=m*v.rate*dailyYield(b)
        v.input.food=m*dailyFeed(b)
      }
      if(isCrop(b.type))cultivate(b,v,season,this.now.doy)
      if(projected&&v.active){
        fitBatch(v,projected,s.limits,this.free)
        if(!this.free)for(const k in v.input)projected[k]-=v.input[k]
        for(const k in v.out)projected[k]+=v.out[k]
      }
      for(const k in v.out)this.production[k]+=v.out[k]
      for(const k in v.input)this.consumption[k]+=v.input[k]
    }
    this.hard=[1,1.2,1,1.08,.7,1.1][s.rule]
    this.needFood=this.free?0:this.hard*.292*this.pop*[.76,1,1.25][s.policy.ration]*(this.active('kitchen')?.9:1)
    const cold=s.map===COAST?.5:this.weather==='coldNight'?1.3:this.weather==='blizzard'?1.4:1
    this.needFuel=season===3&&!this.free?this.pop*.105*this.hard*(1-s.winterWear*.42)*cold*(this.festival===3?.6:1):0
    if(!this.free)this.consumption.tools+=(this.available.length-this.idle)*.012
    this.consumption.food+=this.needFood
    this.consumption.fuel+=this.needFuel
    this.tax=Math.floor(this.adults.length*s.policy.taxes*(this.s.blessing==='trade'?1.25:1))
    const wages=sum(this.built.filter(b=>BOOK[b.type].staff),b=>b.lv*(.48+BOOK[b.type].tier*.37))
    this.expenses=this.free?0:Math.ceil((wages+(s.rank-1)**2*.59)*[1,1.35,0,1,.65,1.15][s.rule])
    this.feeOwed=s.dues
    this.visitors=(this.scenic.has('pagoda')?65:0)+(s.fest.marks.length===4?40:0)
    this.healthReach=sum(this.homes,b=>this.nearby(b,'well',5)?this.info(b).residents.length:0)
    this.clinics=sum(this.groups.clinic||[],b=>this.info(b).active?b.lv:0)
    this.healthDelta=this.free?0:clamp(.26+this.clinics*.54-Math.max(0,this.pop-this.healthReach-this.clinics*32-15)*.019,-.88,1.64)
    this.spoilage=this.free?0:([.013,.032,.012,.006][season])*(this.count('barn')?.32:1)*this.hard
    this.moodFactors=this.happiness()
    this.target=clamp(sum(this.moodFactors,t=>t[1]),0,100)
  }
  happiness() {
    const s=this.s, factors=[['乡情',58]]
    function add(name,amount){if(amount)factors.push([name,amount])}
    add('五谷丰登',Math.min(8,Math.max(0,new Set(this.built.filter(b=>isCrop(b.type)&&b.seedling&&!raising(b)).map(b=>b.seedling)).size-1)*2))
    add('佳酿',s.stock.wine>=3?3:0)
    add('口粮',[-10,0,7][s.policy.ration])
    add('税赋',[6,0,-10][s.policy.taxes])
    add('劳役',[6,0,-9][s.policy.labor])
    add('景致',Math.min(12,Math.floor(this.beauty)))
    add('桃源人家',this.scenic.has('peach')?4:0)
    add('四时节会',this.festival>=0?8:0)
    const covered=(type,r,live=true)=>sum(this.homes,b=>this.nearby(b,type,r,live)?this.info(b).residents.length:0)/Math.max(1,this.pop)
    add('井水',Math.round(covered('well',5,false)*5))
    add('市集',Math.round(covered('market',6)*5))
    add('热食',Math.round(covered('kitchen',5)*5))
    add('茶楼',Math.round(covered('teahouse',6)*5))
    add('医馆',this.active('clinic')?4:0)
    add('戏台',this.active('theater')?5:0)
    add('饱食',s.stock.food>=this.needFood*15?5:0)
    add('饥馑',-Math.min(42,s.hunger*9))
    add('寒冷',-Math.min(36,s.chill*8))
    add('无家可归',-Math.round(this.unsheltered/Math.max(1,this.pop)*55))
    add('疾病',-Math.floor(Math.max(0,80-s.health)/3))
    add('欠付工钱',this.feeOwed?-8:0)
    add('乡事',Math.round(s.morale))
    return factors
  }
  daily(k){return this.production[k]-this.consumption[k]}
  get daysFood(){return number(this.s.stock.food/Math.max(.01,this.needFood))}
  mergePlan(b){
    if(!b||b.left||b.expansion||!['warehouse','barn','court'].includes(b.type))return null
    const home=!!BOOK[b.type].beds
    if(home&&!compatible(this,b))return null
    const w=b.w,depth=b.merged||0
    for(const x of [b.x,b.x-w])for(const z of [b.z,b.z-w]){
      const group=[this.at(x,z),this.at(x+w,z),this.at(x,z+w),this.at(x+w,z+w)]
      if(group.some((a,i)=>!a||a.x!==x+(i%2)*w||a.z!==z+(i>>1)*w||a.type!==b.type||
          a.w!==w||a.d!==w||a.lv!==b.lv||a.left||a.expansion||(a.merged||0)!==depth))continue
      if(home&&group.some(q=>!compatible(this,q,b)))continue
      const cost=home?assemblyCost(w):{wood:18*w,stone:13*w,coin:38*w}
      const after={...group[0],w:w*2,d:w*2,merged:depth+1,rot:0}
      const cap=home?homeBeds(after):depot.depotSize(after)
      return {group,cost,after,cap,home,signature:group.map(a=>a.id).join('-')}
    }
    return null
  }
  merge(id,signature){
    const plan=this.mergePlan(this.get(id))
    if(!plan||plan.signature!==signature||this.s.ended||!this.afford(plan.cost))return false
    // Only the free-build shortcut can replace four adjacent homes instantly.
    if(plan.home&&!this.free)return false
    const {group,cost,after,home}=plan
    this.pay(cost,group[0])
    const key=home?'pantry':'items',stock=home?{food:0,fuel:0,tea:0,supplier:'仓库'}:{}
    for(const a of group)for(const [k,value] of Object.entries(a[key]||{})){
      if(typeof value==='number')stock[k]=(stock[k]||0)+value
    }
    after[key]=stock
    if(home)for(const person of this.s.people)if(group.some(q=>q.id===person.home))person.home=after.id
    this.s.buildings=this.s.buildings.filter(a=>!group.includes(a)||a===group[0]).map(a=>a===group[0]?after:a)
    for(const a of this.s.buildings)if(group.some(p=>p.id===a.source))a.source=after.id
    this.refresh(true)
    this.log(home?'合建'+after.merged+'进四合院，可住 '+plan.cap+' 人。':'四仓合建，容量增至 '+plan.cap+' 份。','good')
    this.event('reward')
    return after
  }
  upgrade(id) {
    const b=this.get(id)
    if(!b||b.left||b.lv>=3||b.type==='hall')return false
    const d=BOOK[b.type]
    if(b.expansion||!(d.beds||d.out||['barn','warehouse'].includes(b.type))||!this.afford(upgradeCost(b)))return false
    const cost=upgradeCost(b)
    prepare(this,b,cost)
    this.pay(cost,b)
    if(this.free)b.lv++
    else {const work=Math.max(4,Math.ceil(b.work*.7));b.expansion={work,left:work}}
    this.refresh(true)
    this.log(d.name+(this.free?'扩建完成。':'开始扩建。'),'good')
    return true
  }
  rankStatus() {
    const r=RANKS[this.s.rank-1]
    if(!r)return []
    const result=[['人口',this.pop,r.pop],['民心',Math.floor(this.s.mood),r.mood]]
    if(this.s.promoted!=null)result.push(['晋升后经过天数',Math.max(0,this.s.day-this.s.promoted),30*(this.s.rank-1)])
    for(const k of r.need){
      const industry=['kitchen','hearth','weave'].includes(k)
      const count=industry?(this.groups[k]||[]).filter(b=>b.operated).length:this.count(k)
      result.push([BOOK[k].name+(industry?'开工生产过':''),count,1,k])
    }
    if(r.beauty)result.push(['景致',number(this.beauty),r.beauty,'park'])
    if(r.harvest)result.push(['累计收成',number(this.s.stats.harvest),r.harvest,'field'])
    if(r.sights)result.push(['现存八景',this.scenic.size,r.sights,'sights'])
    if(r.winters)result.push(['平安越冬',this.s.stats.saved,r.winters,'calendar'])
    if(r.deals)result.push(['完成商单',this.s.stats.deals,r.deals])
    return result
  }
  rankUp(blessing) {
    const s=this.s,r=RANKS[s.rank-1]
    if(!r||this.hall.left||this.hall.expansion||this.rankStatus().some(t=>t[1]<t[2])||!this.afford(r.cost))return false
    if(s.rank===1&&!['farm','craft','trade'].includes(blessing))return false
    prepare(this,this.hall,r.cost)
    this.pay(r.cost,this.hall)
    const work=6+s.rank*2
    this.hall.expansion={work,left:work,blessing:s.rank===1?blessing:s.blessing}
    this.log('里正堂开始扩建，完工后升为'+LEVELS[s.rank]+'。','good')
    this.refresh(true)
    return true
  }
  setPolicy(k,v) {
    if(!POLICIES[k]||![0,1,2].includes(v))return
    this.s.policy[k]=v
    this.refresh()
  }
  get maxBatches(){return 3+(this.active('dock')?3:0)}
  remaining(k){return Math.max(0,this.maxBatches*GOODS[k].pack-(this.s.shipments[k]||0))}
  price(k,sell) {
    const t=Math.floor(this.s.day/MONTH)
    const fluct=.85+hash(t,KEYS.indexOf(k),this.s.seed)*.3
    const advantage=this.active('dock')
    const seasonal=k==='food'?[1.07,1.16,.78,1.12][this.now.season]:k==='fuel'?[.9,.8,1.16,1.4][this.now.season]:1
    const markup=sell?(advantage?.884:.766)*(this.s.map===2?1.2:1)*(this.s.blessing==='trade'?1.12:1):(advantage?1.22:1.34)
    return GOODS[k].price*fluct*markup*seasonal
  }
  tradeQuote(k,n,sell) {
    if(!GOODS[k]?.pack||!Number.isInteger(n)||n<1||n>5000)return null
    const price=Math.max(1,(sell?Math.floor:Math.ceil)(this.price(k,sell)*n))
    const cost=sell?{[k]:n}:{coin:price}
    const gain=sell?{coin:price}:{[k]:n}
    const why=!this.active('market')?'需要在营的市集':n>this.remaining(k)?'本月余量不足':!sell&&this.s.stock[k]+n>this.capacity(k)?'库容不足':Object.entries(cost).some(([item,q])=>this.s.stock[item]+.00001<q)?this.shortage(cost):''
    return {price,cost,gain,why}
  }
  trade(k,n,sell,silent=false) {
    const q=this.tradeQuote(k,n,sell)
    if(!q||q.why)return false
    this.earn(q.cost,-1)
    this.earn(q.gain)
    this.s.shipments[k]=(this.s.shipments[k]||0)+n
    this.s.stats.trade+=q.price
    if(!silent){
      this.log((sell?'卖出':'购入')+n+GOODS[k].unit+GOODS[k].name+'，'+(sell?'得':'用')+q.price+' 文。','good')
      this.refresh()
    }
    return true
  }
  makeOrders() {
    const s=this.s
    const patrons=['乌篷船队','兰亭茶行','青州布庄','鹤鸣书院','松陵粮行','永安客栈','云岫药局','临江货栈']
    const keys=s.rank>1?KEYS.filter(k=>GOODS[k].pack):KEYS.slice(0,5)
    const pos=Math.floor(hash(s.seed,s.day,982)*keys.length)
    s.orders=[]
    for(let i=0;i<3;i++) {
      const k=keys[(pos+i*2)%keys.length]
      const qty=GOODS[k].pack*(1+Math.floor(hash(s.day,i+8,s.seed)*Math.min(s.rank,4))+i%2)
      s.orders.push({k,qty,coin:Math.round(GOODS[k].price*qty*(1.56+.4*hash(i,s.day,399))),done:false,patron:patrons[(this.now.round*3+i)%patrons.length]})
    }
  }
  fulfill(i) {
    const o=this.s.orders[i]
    if(!o||o.done||!this.active('market')||!this.afford({[o.k]:o.qty}))return false
    this.pay({[o.k]:o.qty})
    this.gain('coin',o.coin)
    this.s.stats.deals++
    this.s.stats.trade+=o.coin
    o.done=true
    this.log(o.patron+'收货，付来 '+o.coin+' 文。','good')
    this.refresh()
    return true
  }
  repair(id) {
    const b=this.get(id),cost={wood:7,stone:4}
    if(!b?.damage||!this.afford(cost))return false
    this.pay(cost)
    b.damage=0
    this.log(BOOK[b.type].name+'已修复，恢复正常生产。','good')
    this.refresh(true)
    return true
  }
  donate(k,all=false) {
    const s=this.s,h=s.heritage
    if(!h||h.result||!Object.hasOwn(RELIEF,k))return false
    const part=k==='coin'?200:GOODS[k].pack
    const can=Math.min(RELIEF[k]-h.paid[k],number(s.stock[k]))
    if(can<=0)return false
    const qty=all?can:Math.min(can,part)
    this.pay({[k]:qty})
    h.paid[k]+=qty
    this.log('向下游调运'+qty+GOODS[k].unit+GOODS[k].name+'。','good',false)
    this.refresh()
    this.assessRelief()
    return true
  }
  assessRelief() {
    const s=this.s,h=s.heritage
    if(!h||h.result||s.ended)return
    if(reliefGoals(this).every(([,v,n])=>v>=n))h.result='won'
    else if(s.day>=DEADLINE)h.result='time'
    if(h.result){
      this.log(h.result==='won'?'渡头百业复兴，下游亦传来好消息。':'重建之期已至。远处炊烟初起，仍需继续休养生息。','info')
      this.event('relief')
    }
  }
  get quest() {
    const s=this.s,t=s.stats
    if(s.heritage)return null
    const rows=[
      ['给新户安家','建一座民居，再在宅旁凿井。井边的田园也能受益。',[['民居',this.count('house'),4,'house'],['水井',this.count('well'),1,'well']],{wood:20,stone:10}],
      ['备柴过冬','入冬前让柴坊开工。木材短缺时，可圈选林木采伐。',[['柴坊',this.count('fuel')+this.count('hearth'),1,'fuel'],['储备柴薪',number(s.stock.fuel),60]],{coin:40,food:48}],
      ['集市初开','铺路通往市集，试着接下一份行商委托。',[['市集',this.count('market'),1,'market'],['交付商单',t.deals,1,'trade']],{wood:24,coin:48}],
      ['稻花香里','春夏蓄积收成，入秋后自动入仓。记得留足库容。',[['累计收成',number(t.harvest),160,'field'],['粮仓',this.count('barn'),1,'barn']],{stone:35,coin:50}],
      ['一方水土','在里正堂扩建为县城，选定一项长久施行的乡约。',[['人口',this.pop,20,'house'],['景致',number(this.beauty),10,'park']],{wood:35,tea:15}],
      ['水陆通商','从溪畔商埠运出丝茶。桑园和织坊相邻可以增产。',[['商埠',this.count('dock'),1,'dock'],['织坊',this.count('weave'),1,'weave'],['商贸额',number(t.trade),250,'trade']],{silk:8,coin:100}],
      ['书香济世','医馆照看病患，书院让孩童早成材。',[['书院',this.count('school'),1,'school'],['医馆',this.count('clinic'),1,'clinic']],{wood:45,stone:45,coin:80}],
      ['檐影入云','为百姓建一处能登高远望的去处。',[['凌云塔',this.count('pagoda'),1,'pagoda'],['民心',number(s.mood),78,'mood']],{silk:15,coin:160}],
      ['名动四方','通商兴学，修园架台，让柳岸人家世代相传。',[['人口',this.pop,90,'court'],['现存八景',this.scenic.size,5,'sights']],{coin:888}]
    ]
    if(this.region){
      rows[0][1]=this.region.tip
      rows[3][0]=s.map===COAST?'椰风果香':'绿洲丰收'
      rows[3][1]='田地与果园分批收获，及时建粮仓。酒厂可取用入库的当地收成。'
      rows[5][1]='从商埠运出丝茶。桑园和织坊相邻可以增产。'
    }
    if(this.free)return null
    const q=rows[s.quest]
    if(q)q[2].push([LEVELS[s.quest],s.rank,s.quest+1,'rank'])
    return q?{name:q[0],text:q[1],goals:q[2],reward:q[3],done:q[2].every(t=>t[1]>=t[2]),total:rows.length}:null
  }
  claim() {
    const q=this.quest
    if(!q?.done)return false
    this.s.quest++
    this.earn(q.reward)
    this.log('《'+q.name+'》达成，获赠'+list(q.reward)+'。','good')
    this.event('reward')
    this.refresh()
    return true
  }
  get warnings() {
    const s=this.s, a=[]
    if(this.free)return [['food','粮仓','barn'],['tools','仓库','warehouse'],['wood','料场','yard']].filter(([k,,kind])=>this.stores[kind].length&&this.capacity(k)-s.stock[k]<.01).map(([,name,kind])=>[name+'已满',kind])
    if(this.groups.smith?.some(b=>this.info(b).reason?.includes('铁料'))&&!this.active('iron'))
      a.push(['打铁缺铁料，需采矿或购买','iron'])
    else if(s.stock.tools<2)a.push(['工具将尽','smith'])
    if(s.hunger>0)a.push(['断粮！请购粮或恢复渔猎','trade'])
    else if(this.daysFood<10&&this.daily('food')<0)a.push(['口粮不足十日','fish'])
    if(s.chill>0)a.push(['缺柴受寒，请尽快添柴','fuel'])
    else if(this.now.doy>=165&&s.stock.fuel<this.pop*.105*(YEAR-this.now.doy)*this.hard*(s.map===COAST?.5:1)&&this.daily('fuel')<1)a.push(['越冬柴薪不足','fuel'])
    if(this.unsheltered)a.push([this.unsheltered+' 人无处安家','house'])
    if(s.lodging)a.push([s.lodging.count+' 人借宿里正堂 · 余 '+(s.lodging.until-s.day)+' 日','house'])
    if(s.dues)a.push(['欠付工钱 '+s.dues+' 文','stock'])
    if(!this.free&&s.health<75&&this.healthDelta<0)a.push(['饮水不便，健康下降','well'])
    if(s.people.some(p=>p.sick>0))a.push(['有村民卧病','clinic'])
    if(this.short)a.push(['尚缺 '+this.short+' 名工人','workers'])
    if(this.sites.length&&!this.workers.length)a.push(['工地无人施工','workers'])
    for(const [kind,key] of [['barn','food'],['warehouse','tools'],['yard','wood']]){
      if(!this.stores[kind].length)a.unshift(['待建'+BOOK[kind].name,kind])
      else if(this.capacity(key)-s.stock[key]<.01)a.unshift([BOOK[kind].name+'已满',kind])
    }
    if(this.built.some(b=>b.damage>0))a.push(['水患影响生产','repair'])
    return a
  }
  holdEvent() {
    const s=this.s,yr=this.now.year,select=hash(s.seed,yr,this.now.season)
    if(s.pending)return
    if(!this.now.leap&&this.now.season===2&&yr>=(s.nextArrivalYear||1)){
      // One delegation per village every two or three years, regardless of the monthly ledger.
      const n=s.heritage&&!s.heritage.result?26:16+Math.floor(hash(s.seed,yr,911)*10)
      const kids=Math.floor(n/4),spare=Math.max(0,this.beds-this.pop)
      const part=spare>0&&spare<n?spare:Math.floor(n/2)
      const welcome=(people,children,mood,text)=>({text,pay:this.free?{}:{food:people*2},reward:{},people,children,mood})
      const story='邻县遭了水患，'+n+' 名难民携家带口抵达渡口。领头的老者递来一册名帖，恳请在村里安家。'
      s.pending={title:'难民申请落户',kind:'refugees',story,choices:[
        welcome(n,kids,6,'全部接纳'),
        welcome(part,Math.floor(part/4),2,part===spare?'按空床安置':'接纳其中一部分'),
        {text:'送往邻县',pay:{},reward:{}}
      ]}
      s.nextArrivalYear=yr+2+(yr>=5&&hash(s.seed,yr,472)>.5?1:0)
      this.event('decision')
      return
    }
    if(this.free||s.rule===4)return
    const cost=(text,pay,reward,change={})=>({text,pay,reward,...change})
    const event=(title,story,choices)=>({title,story,choices})
    const flood=this.built.filter(b=>BOOK[b.type].staff&&this.floodRisk(b))
    const events=[
      [
        event('溪上来客','暮色里，一叶扁舟靠岸。邻乡的蚕农带来桑枝，想换几袋新米。',[
          cost('赠米换桑枝',{food:22},{wood:8},{mood:3}),
          cost('赠粮送行',{food:10},{herb:5},{mood:5}),
          cost('指路往邻村',{},{} )
        ]),
        event('春社祈年','春耕正忙，乡亲们想在社树下摆几桌春宴。',[
          cost('开仓设宴',{food:26},{},{mood:12}),
          cost('备几壶新茶',{tea:5},{},{mood:9}),
          cost('先顾农时',{},{wood:6})
        ])
      ],
      [
        event('山雨欲来',flood.length?'上游连日大雨，溪水将涨。沿岸有 '+flood.length+' 处产业未受护岸堤保护，恐怕要减产十二日。':'山雨将至，护岸无虞。邻村派人来借料修堤。',[
          cost('以木石护堤',{wood:14,stone:8},{},{mood:6}),
          cost('雇船分流',{coin:42},{},{mood:3}),
          cost('守住家宅',{}, {},{damage:flood.map(b=>b.id)})
        ]),
        event('暑气侵人','山中湿热，已有几人倦怠不思饮食。郎中提议分发草药。',[
          cost('煮消暑汤',{herb:7},{},{mood:6,health:10}),
          cost('请外乡郎中',{coin:30},{},{health:10}),
          cost('在家静养',{},{},{ill:3,health:-8})
        ])
      ],
      [
        event('秋市开锣','收获的季节，邻县商队捎来了一批布匹和砖石，愿换些口粮。',[
          cost('换取绢帛',{food:40},{silk:10}),
          cost('换取石料',{food:30},{stone:22}),
          cost('婉谢商队',{},{} )
        ]),
        event('雁渡寒汀','归雁过江，云游匠人经过村庄，愿意拿石料或烧炭手艺换些盘缠。',[
          cost('买下石料',{coin:30},{stone:8}),
          cost('请教烧炭',{wood:10},{fuel:36}),
          cost('送客过桥',{},{} )
        ])
      ],
      [
        event('围炉话雪','冬夜漫长，有人提议办一场灯会，在檐下挂彩灯，给孩童添冬衣。',[
          cost('张灯结彩',{silk:5,fuel:8},{},{mood:14,health:8}),
          cost('煮粥贺岁',{food:22},{},{mood:7}),
          cost('节俭过冬',{},{} )
        ]),
        event('雪中送炭','山寺僧人赶在雪前下山，愿把今冬多出的柴炭换作斋粮。',[
          cost('以粮易柴',{food:18},{fuel:30},{mood:3}),
          cost('奉上香火钱',{coin:25},{fuel:25}),
          cost('请饮热水',{},{} )
        ])
      ]
    ]
    if(this.region){
      const sea=s.map===COAST
      Object.assign(events[0][0],sea?{title:'远帆归港',story:'一艘帆船载着桑枝进港，船上的蚕农想换些口粮。'}:
        {title:'驼铃来客',story:'商队穿过沙海，在泉边歇脚。领队想拿桑枝换几袋干粮。'})
      events[0][0].choices[0].text='赠粮换桑枝'
      Object.assign(events[1][0],{title:sea?'潮涨堤岸':'泉渠漫溢',story:(sea?'风浪将至，潮水上涨。':'山口突降大雨，泉渠水位上涨。')+
        (flood.length?'沿岸有 '+flood.length+' 处产业未受护岸堤保护，恐怕要减产十二日。':'堤岸无虞，邻村派人来借料修堤。')})
      events[1][0].choices[1].text='请人疏渠'
      events[1][1].story=(sea?'海边闷热':'沙海酷热')+'，已有几人倦怠不思饮食。郎中提议分发草药。'
      events[3][0].title=sea?'渔火迎冬':'围炉听风'
      Object.assign(events[3][1],{title:'寒夜送炭',story:'行商赶在入夜前抵达，愿把多出的柴炭换作口粮。'})
      events[3][1].choices[1].text='付钱购炭'
    }
    const which=this.now.season
    s.pending=this.now.leap?{...events[which][1],title:monthName(this.now)+' · '+events[which][1].title}:events[which][yr===1&&which<2?0:Math.floor(select*2)]
    this.event('decision')
  }
  choice(i) {
    const s=this.s,e=s.pending,c=e?.choices[i]
    if(!c||!this.afford(c.pay))return false
    this.pay(c.pay)
    this.earn(c.reward)
    s.morale=clamp(s.morale+(c.mood||0),-20,25)
    s.health=clamp(s.health+(c.health||0),0,100)
    for(let n=0;n<(c.people||0);n++)this.person(c.children!=null?(n<c.children?6+n:18+Math.floor(hash(n,s.day,s.seed)*28)):n===2?9:23+n*4)
    const trial=e.trial&&playRound(e.trial)
    if(trial?.won){
      this.earn(trial.reward)
      this.log('乡事办妥，另得 '+list(trial.reward)+'。','good')
    }
    if(c.damage&&!(trial?.won&&trial.kind===0))for(const id of c.damage){const b=this.get(id);if(b)b.damage=12}
    if(c.ill&&!this.active('clinic'))for(const p of this.available.slice(-c.ill))p.sick=6
    this.log(e.title+' · '+c.text+'。')
    s.pending=null
    this.refresh(true)
    return true
  }
  loss(why) {
    const s=this.s
    if(!this.pop)return
    const n=Math.floor(hash(s.seed,s.day,this.pop)*this.pop)
    const [who]=s.people.splice(n,1)
    this.log(who.name+why+'。','bad')
    s.stats.losses++
    s.morale=Math.max(-20,s.morale-5)
    if(!this.pop){s.ended=true;this.event('end')}
  }
  settleMonth() {
    const s=this.s
    s.shipments={}
    if(this.active('dock')&&this.active('market')) {
      for(const [k,a] of Object.entries(s.auto)) {
        if(!a)continue
        const n=a>0?Math.floor(s.stock[k]-a):Math.ceil(-a-s.stock[k])
        if(n>0)this.trade(k,Math.min(n,GOODS[k].pack*2),a>0,true)
      }
    }
    this.gain('coin',this.tax+this.visitors)
    const fees=this.expenses+this.feeOwed
    const paid=Math.min(fees,number(s.stock.coin))
    this.pay({coin:paid})
    s.dues=fees-paid
    this.pay({food:s.stock.food*this.spoilage})
    const months=s.stats.months
    months.push({day:s.day,pop:this.pop,mood:Math.round(s.mood),stock:{...s.stock},in:s.monthIn,out:s.monthOut})
    if(months.length>24)months.shift()
    s.monthIn=zeros()
    s.monthOut=zeros()
    if(!this.free&&s.mood<26&&this.pop>3)this.loss('举家离乡')
    if(!this.free&&this.pop<this.beds&&!this.now.leap&&this.now.doy%SEASON===0&&s.mood>60&&s.health>65&&this.daysFood>=10) {
      this.person(0)
      s.stats.births++
      this.log('村里添了新丁，取名'+s.people.at(-1).name+'。','good')
    }
    if(!this.now.leap&&this.now.doy===0&&!this.free) {
      for(const p of s.people) {
        p.age++
        if(p.age<16&&this.active('school'))p.age=Math.min(16,p.age+2)
      }
      const eldest=s.people.find(p=>p.age>=75&&hash(p.id,s.day,12)<.32)
      if(eldest&&this.pop>1) {
        s.people=s.people.filter(p=>p!==eldest)
        s.stats.losses++
        this.log(eldest.name+'寿终正寝，享年'+eldest.age+'岁。')
      }
      s.stats.saved++
    }
    if(this.now.season===3&&!this.free){
      const start=!this.now.leap&&this.now.doy===270
      const want=Math.max(1,Math.ceil(this.pop/(start?3:9)))
      const n=Math.min(number(s.stock.silk),want)
      this.pay({silk:n})
      s.winterWear=start?n/want:Math.min(1,.8*s.winterWear+.4*n/want)
      this.log((start?'立冬制棉衣':'补制棉衣')+'用绢帛 '+n+' 匹，取暖耗柴减少 '+pct(s.winterWear*.42)+'。')
    }
    if(!this.now.leap&&this.now.doy%SEASON===0) {
      this.makeOrders()
      const season=this.now.season
      if(season===2&&!this.region) {
        const harvest=sum(this.groups.field||[],b=>b.crop)
        this.log('稻穗金黄，预计秋收 '+number(harvest)+' 担，将在本季陆续入仓。','good')
      } else if(season===3) {
        for(const b of this.groups.field||[])if(!b.greenhouse&&!winterCrop(b)){
          b.crop=0;b.harvest=0;b.growth=0
        }
        if(!this.region)this.log('露天农田收垄过冬，来春会照旧播种。','info',false)
      } else if(season===0) {
        for (const b of this.groups.field||[])if(!b.greenhouse)b.crop=0
        if(!this.region)this.log('新春到了，乡亲们已下田插秧。','good')
      } else if(season===1&&!this.region)this.log('入夏，留意旱热与水患。')
      if(this.region)this.log(this.region.seasons[season])
      this.event('season')
    }
  }
  tick(ready) {
    const s=this.s
    if(s.pending||s.ended||s.founding)return false
    const record=key=>{
      const series=s.stats[key]??=[]
      series.push({day:s.day,pop:this.pop,stock:{...s.stock}})
      if(series.length>30)series.shift()
    }
    record('days')
    if(!this.now.leap&&this.now.doy===0)record('years')
    for(const i in s.sprouts){
      if(this.resources[i]!=='wood'||s.day-s.sprouts[i]>=30)delete s.sprouts[i]
      else if((s.day+1-s.sprouts[i])%5===0)this.growthRev++
    }
    const before={...s.stock}
    const layout=work(this,ready)
    let forestChange=false
    for(const b of this.built) {
      const d=BOOK[b.type],v=this.info(b)
      if(b.age!=null&&b.age<30){b.age++;if(b.age%5===0)this.growthRev++}
      if(b.damage>0)b.damage--
      if(!d.staff||!v.out)continue
      // Clearing can add material after today's forecast was prepared.
      if(v.active&&!fitBatch(v,s.stock,s.limits,this.free))continue
      if(isCrop(b.type)){
        if(v.active&&(raising(b)||b.type==='field'&&b.growth<8))b.growth++
        b.crop+=v.rice
        if(v.out.food>0) {
          const g=this.gain('food',v.out.food,b)
          s.crops[b.seedling]=(s.crops[b.seedling]||0)+g
          s.stats.harvest+=g
          b.crop=Math.max(0,b.crop-v.out.food)
          if(b.type==='field'){
            const rice=b.seedling==='rice'&&!b.greenhouse
            b.harvest=rice?Math.floor((this.now.doy%90+1)/15):(b.harvest||0)+1
            if(b.harvest>=6)b.growth=b.harvest=b.crop=0
          }
        }
      } else if(v.active&&this.afford(v.input)) {
        if(b.type==='brewery'&&!this.free){
          const k=b.recipe
          if(!(s.crops[k]>=v.input.food))continue
          s.crops[k]-=v.input.food
        }
        this.pay(v.input,b)
        if(['kitchen','hearth','weave'].includes(b.type)&&Object.values(v.out).some(n=>n>0))b.operated=true
        const previousOre=d.ore?s.stock[b.type]:0
        this.earn(v.out,1,b)
        if(d.ore&&!this.free&&s.stock[b.type]>previousOre){
          b.minedDays=(b.minedDays||0)+1
          if(b.minedDays===this.quarryLife)this.log(d.name+'矿脉已尽，需另选新址。','bad')
        }
        if(b.type==='ranch')breed(this,b)
        if(b.type==='forest'&&s.day%4===3&&tendForest(this,b))forestChange=true
      }
    }
    for(const b of this.groups.ranch||[])if(!b.paused&&b.sheep>b.keep)trimHerd(this,b)
    if(!this.free) {
      const consume=(k,amount)=>{
        let remainder=amount,missing=0
        for(const b of this.homes){
          const n=this.info(b).residents.length
          if(!n)continue
          const need=amount*n/Math.max(1,this.pop)
          remainder-=need
          const pantry=b.pantry??={food:0,fuel:0}
          if(pantry[k]<need){
            const qty=Math.min(this.s.stock[k],need*2-pantry[k])
            pantry[k]-=this.gain(k,-qty,b)
          }
          missing+=Math.max(0,need-pantry[k])
          pantry[k]=Math.max(0,pantry[k]-need)
        }
        if(remainder>1e-7)missing+=remainder+this.gain(k,-remainder)
        return missing>1e-6
      }
      const hungry=consume('food',this.needFood),cold=consume('fuel',this.needFuel)
      // Households buy tea at market or draw it directly from the warehouse.
      // Keep a public reserve for remedies, trades and festivals.
      if(s.day%30===0)for(const b of this.homes){
        const n=this.info(b).residents.length
        if(!n)continue
        const pantry=b.pantry
        const source=this.groups.market?.find(m=>this.info(m).active)||b
        const qty=Math.min(Math.max(0,s.stock.tea-20),n*.1)
        pantry.tea=-this.gain('tea',-qty,source)
        pantry.supplier=source===b?'仓库':'市集'
      }
      s.hunger=hungry?s.hunger+1:Math.max(0,s.hunger-2)
      s.chill=cold?s.chill+1:Math.max(0,s.chill-2)
      s.health=clamp(s.health+this.healthDelta-(hungry?1:0)-(cold?1:0)-(this.unsheltered?.6:0),0,100)
      if(s.hunger===1)this.log('粮仓已空，快去市集购粮或采集捕鱼。','bad')
      if(s.chill===1)this.log('柴火不足，村民正受冻。','bad')
      if(s.hunger>=12&&s.hunger%10===2)this.loss('因饥饿去世')
      else if(s.chill>=16&&s.chill%14===2)this.loss('没能熬过寒冬')
      for(const who of s.people)who.sick=Math.max(0,who.sick-(this.active('clinic')?3:1))
      if(s.health<50&&s.day%4===0){
        const citizen=this.available[Math.floor(hash(s.seed,s.day,81)*this.available.length)]
        if(citizen)citizen.sick=5
      }
    }
    s.mood=clamp(s.mood+(this.target-s.mood)*.16,0,100)
    s.morale*=.95
    s.day++
    if(this.atlas)for(const entry of Object.values(this.atlas.others))syncCalendar(entry.state,s.day)
    if(s.day===s.fest.until)this.log(FESTIVALS[s.fest.round%4].name+'散场，河岸重归宁静。')
    if(!s.ended&&s.day%MONTH===0)this.settleMonth()
    if(!s.ended&&(!this.now.leap&&this.now.doy%SEASON===12||this.now.leap&&this.now.day===1))this.holdEvent()
    for(const k of KEYS)s.yesterday[k]=s.stock[k]-before[k]
    this.refresh(layout,forestChange)
    this.assessRelief()
    if(!s.ended&&s.day%MONTH===0)this.event('month')
    return true
  }
  }
