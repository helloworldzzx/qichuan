import {handover} from './courtyards.js'
import {BOOK,LEVELS} from './catalog.js'
import {hash} from './world.js'
const roles={orchard:'果农',field:'农人',fish:'渔夫',hunter:'猎户',forest:'护林人',iron:'矿工',stone:'石匠',garden:'药农',tea:'茶农',mulberry:'蚕农',market:'商贩',clinic:'郎中',school:'先生',dock:'船工',smith:'铁匠',ranch:'牧人',brewery:'酿酒师',weave:'织工',fuel:'劈柴工',hearth:'炭工',theater:'伶人',gather:'采集人',kitchen:'厨师',teahouse:'茶博士'}
export function biography(t,p){
  const b=t.get(p.job),needs=[]
  if(!p.home)needs.push(t.s.lodging&&t.s.people.filter(who=>!who.home).indexOf(p)<t.s.lodging.count?'暂借宿里正堂':'无家可归')
  if(t.s.hunger)needs.push('饥饿')
  if(t.s.chill)needs.push('受寒')
  if(p.sick)needs.push('养病 '+p.sick+' 日')
  if(p.job&&!t.free&&t.s.stock.tools<.1)needs.push('缺工具')
  return {needs,role:p.age<16?'孩童':p.sick?'休养':p.task==='搬料'?'搬运工':p.task==='清地'?'清理工':p.task==='施工'?(b?.haul?'工地整备':'工匠'):roles[b?.type]||'闲人'}
}
export function prepare(t,b,cost){
  if(t.free)return
  const materials=(cost.wood||0)+(cost.stone||0)
  b.haul=Math.ceil(materials/12)
  const k=cost.wood?'wood':'stone'
  b.material=k
  b.source=t.depots(k,b).find(d=>d.items[k])?.id||t.hall.id
}
export function assign(t,jobs) {
  const s=t.s,slots=[],limit=t.available.length
  t.workers=[]
  // Decide how many people each task needs before choosing who goes. Pick
  // one worker for each site first, including across the production pass.
  const sites=t.sites.map(b=>{
    const v=t.info(b)
    v.crew=[];v.staging=[]
    const phase=v.phase=b.clear?.length?'清地':b.haul?'搬料':'施工'
    const work=b.expansion||b
    const capacity=b.clear?.length||b.haul||Math.max(1,Math.ceil(work.left/dailyWork(t,b,1)))
    return {b,phase,capacity,count:0}
  })
  const dispatch=(max,extra=false)=>{
    let pool=extra?sites.filter(h=>h.phase==='施工'):sites
    for(let round=0;slots.length<max&&pool.length;round++){
      const next=[]
      for(const h of pool){
        if(!extra&&h.count>=h.capacity)continue
        if(extra||h.count<=round){
          slots.push({b:h.b,task:h.phase,target:h.b.clear?.[h.count]?.[0]})
          h.count++
        }
        if(slots.length>=max)return
        if(extra||h.count<h.capacity)next.push(h)
      }
      pool=next
    }
  }
  dispatch(Math.min(s.builders,limit))
  const posts=limit-(s.clearing.length&&!sites.length?1:0)
  for(const pr of [1,0,-1])for(let post=0;post<32&&slots.length<posts;post++){
    for(const b of jobs){
      if(b.priority!==pr||post>=b.limit||slots.length>=posts)continue
      slots.push({b,task:'生产'})
    }
  }
  dispatch(limit)
  for(let i=0;i<s.clearing.length&&slots.length<limit;i++)
    slots.push({b:t.hall,task:'清地',target:s.clearing[i],manual:true})
  // Walk to cleared sites while carriers fetch the last materials. Only the
  // carriers consume outstanding loads. Staged workers stay for construction.
  const staging=sites.filter(h=>h.phase==='搬料')
  for(let i=0;slots.length<limit&&staging.length;i++)
    slots.push({b:staging[i%staging.length].b,task:'施工',staged:true})
  dispatch(limit,true)
  t.idle=limit-slots.length

  // A delivery at one site must not send a worker at a different site back
  // to the depot. Match identical destinations first, then the same job site.
  const assigned=new Set()
  if(sites.length||s.clearing.length){
    const key=(id,task,target)=>id+'/'+task+'/'+(target??'')
    for(const exact of [true,false]){
      const queues=new Map()
      for(let i=limit-1;i>=0;i--){
        const who=t.available[i]
        if(!who.job||assigned.has(who))continue
        const id=exact?key(who.job,who.task,who.target):who.job
        if(!queues.has(id))queues.set(id,[])
        queues.get(id).push(who)
      }
      for(const slot of slots)if(!slot.who){
        const id=exact?key(slot.b.id,slot.task,slot.target):slot.b.id
        const who=queues.get(id)?.pop()
        if(who){slot.who=who;assigned.add(who)}
      }
    }
  }
  for(const p of s.people){p.job=0;p.task='';delete p.target}
  let cursor=0
  for(const slot of slots){
    while(cursor<limit&&assigned.has(t.available[cursor]))cursor++
    const {b,task,target}=slot,p=slot.who||t.available[cursor++],v=t.info(b)
    p.job=b.id;p.task=task
    if(target!=null)p.target=target
    if(slot.manual)continue
    if(task==='生产'){v.people.push(p);v.active=true;continue}
    t.workers.push(p)
    if(slot.staged)v.staging.push(p)
    else{
      v.crew.push(p)
      if(b.left)v.people.push(p)
    }
  }
}
export function dailyWork(t,b,n=t.info(b).crew.length){
  const s=t.s
  return n*(t.info(b).connected?1:.74)*[.85,1,1.18][s.policy.labor]*(t.scenic.has('school')?1.25:1)*(s.stock.tools<.1?.65:1)
}
export function work(t,ready) {
  const s=t.s
  let layout=false
  for(const p of t.available)if((!ready||ready.has(p.target))&&p.task==='清地'&&p.job===t.hall.id&&s.clearing.includes(p.target)){
    const i=p.target,k=t.resources[i],cell=t.world.land[i]
    if(k)t.gain(k,(k==='wood'?5:4)+Math.floor(hash(cell.x,cell.z,s.seed)*4),{...cell,w:1,d:1})
    s.cleared[i]=1
    s.clearing.splice(s.clearing.indexOf(i),1)
    layout=true
  }
  for(const b of t.sites) {
    const v=t.info(b),job=b.expansion||b
    const n=!ready||b.clear?.length?v.crew.length:v.crew.filter(p=>ready.has(p.task+':'+b.id+':'+p.id)).length
    if(!n)continue
    if(b.clear?.length){
      const done=new Set(v.crew.filter(p=>!ready||ready.has(p.target)).map(p=>p.target))
      if(!done.size)continue
      const removed=b.clear.filter(([i])=>done.has(i))
      b.clear=b.clear.filter(([i])=>!done.has(i))
      for(const [i,k] of removed){
        t.gain(k,k==='wood'?2:1,b)
        s.cleared[i]=1
      }
      layout=true
      if(!['yard','hall','field','orchard'].includes(b.type)&&!BOOK[b.type].plant)continue
      // These two sites are usable as soon as their footprint is clear.
      b.left=b.clear.length
      if(b.left)continue
    }
    if(b.haul){
      b.haul=Math.max(0,b.haul-n)
      // Keep unfinished loads with the people already carrying them.
      if(ready)for(const p of v.crew)if(ready.has('搬料:'+b.id+':'+p.id))p.task=''
      continue
    }
    job.left=Math.max(0,job.left-dailyWork(t,b,n))
    if(job.left<.00001){
      job.left=0
      delete b.movedFrom;delete b.relocated
      layout=true
      const expand=!!b.expansion
      if(expand){
        delete b.expansion
        b.lv++
        if(b.type==='hall'){
          s.rank++;s.promoted=s.day+1
          s.blessing=job.blessing
          b.lv=s.rank
          t.log(s.name+'已升为'+LEVELS[s.rank-1]+'！','good')
          t.event('rank')
          continue
        }
      }else s.stats.built++
      if(b.assembly){
        handover(t,b)
        t.event('built',{b})
        continue
      }
      t.log(BOOK[b.type].name+(expand?'扩建完成。':'落成。'),'good',!BOOK[b.type].path)
      t.event('built',{b})
    }
  }
  if(!t.free)t.gain('tools',-(t.available.length-t.idle)*.012)
  return layout
}
