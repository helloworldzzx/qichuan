import {passages,BASE,cornerXY,lanePort,setback,walkable} from './footways.js'
import {stackPlan} from './yardLoads.js'
import { idx, inside, rim, around, bounds, SIZE, hash } from './world.js'
import { BOOK } from './catalog.js'
import { celebrated } from './lunisolar.js'
function entrances(town,b) {
  const ports=[],mid=bounds(b)
  const dx=[0,1,0,-1][b.rot], dz=[1,0,-1,0][b.rot]
  rim(b,(x,z,i)=>{
    const t=town.world.land[i],road=town.byCell[i]
    if(b.type==='bridge'&&!!b.rot!==(z<b.z||z>=b.z+b.d))return
    if(road?.type==='bridge'&&!!road.rot!==(z<b.z||z>=b.z+b.d))return
    if((!road&&t.ground==='grass'&&town.resources[i]!=='stone')||(road&&!road.left&&BOOK[road.type].path)){
      const side=(town.roads.has(i)?5:road?3:0)
      const score=side+dx*(x+.5-mid.x)+dz*(z+.5-mid.z)-Math.hypot(x+.5-mid.x,z+.5-mid.z)*.27
      ports.push({x,z,i,score})
    }
  })
  if(!ports.length&&!b.left){
    for(const i of passages(town).ports.get(b.id)||[]){
      const {x,z}=cornerXY(i)
      ports.push({x:x-.5,z:z-.5,i,score:dx*(x-mid.x)+dz*(z-mid.z)-Math.hypot(x-mid.x,z-mid.z)*.27})
    }
  }
  return ports.sort((a,b)=>b.score-a.score)
}
function entrance(town,b){return entrances(town,b)[0]}
function enqueue(heap,v) {
  let i=heap.length
  heap.push(v)
  while(i>0) {
    const parent=(i-1)>>1
    if(heap[parent].score<=v.score)break
    heap[i]=heap[parent]
    i=parent
  }
  heap[i]=v
}
function pop(heap) {
  const v=heap[0],last=heap.pop()
  if(heap.length) {
    let i=0
    for(;;) {
      let child=i*2+1
      if(child>=heap.length)break
      if(child+1<heap.length&&heap[child+1].score<heap[child].score)child++
      if(heap[child].score>=last.score)break
      heap[i]=heap[child]
      i=child
    }
    heap[i]=last
  }
  return v
}
export function walk(town,a,b) {
  if(!a||!b||a===b)return []
  return route(town,a.port||entrance(town,a),b.port||entrance(town,b))
}
const directions=[...around,[1,1],[-1,1],[-1,-1],[1,-1]]
const estimate=(x,z,b)=>{
  const u=Math.abs(x-b.x),v=Math.abs(z-b.z)
  return Math.max(u,v)+(Math.SQRT2-1)*Math.min(u,v)
}
const openStep=(town,i,site)=>{
  const b=town.byCell[i],c=town.world.land[i]
  return c.ground==='grass'&&c.water>.45&&!town.resources[i]&&
    (!b||b===site||!b.left&&(b.type==='road'||b.type==='dirt'))
}
// Straighten unobstructed stretches of meadow. Keep steps short for the
// animation and leave all crossings, lanes, loads and alleys in place.
function shortcuts(town,path) {
  const meadow=p=>{
    if(p.alley||p.boat)return false
    const i=idx(Math.floor(p.x),Math.floor(p.z))
    return !town.byCell[i]&&openStep(town,i)
  }
  for(let i=0;i<path.length-2;i++){
    if(!meadow(path[i]))continue
    let end=i
    while(end+1<path.length&&meadow(path[end+1]))end++
    for(let j=i;j<end-1;){
      const a=path[j]
      let k=Math.min(j+10,end)
      for(;k>j+1;k--){
        const dx=path[k].x-a.x,dz=path[k].z-a.z
        if(!dx||!dz)continue
        const samples=Math.ceil(Math.hypot(dx,dz)*7)
        let clear=true
        for(let s=1;s<samples;s++){
          const x=a.x+dx*s/samples,z=a.z+dz*s/samples
          const cell=idx(Math.floor(x),Math.floor(z))
          if(town.byCell[cell]||town.resources[cell]||!walkable(town,x,z)){clear=false;break}
        }
        if(!clear)continue
        for(let n=j+1;n<k;n++)path[n]={x:a.x+dx*(n-j)/(k-j),z:a.z+dz*(n-j)/(k-j)}
        break
      }
      j=k
    }
    i=end
  }
  return path
}
function route(town,first,last,ferry=false,indoors=false,site=null) {
  if(!first||!last||ferry&&town.world.desert)return []
  // Housemates share many legs. Keep only the unmodified A* result on
  // this revision's graph, never the actor's lanes, cargo or work stops.
  const graph=passages(town)
  if(site)return search(town,graph,first,last,ferry,indoors,site)
  const routes=graph.routes??=new Map()
  const key=first.i+':'+last.i+':'+Number(ferry)+Number(indoors)
  let leg=routes.get(key)
  if(!leg){
    leg=search(town,graph,first,last,ferry,indoors,site)
    if(routes.size>=1024)routes.clear()
    routes.set(key,leg)
  }
  return leg.map(p=>({...p}))
}
function gridSteps(town,n,last,origin,target,ferry,indoors,site){
  const steps=[]
  for(const [dx,dz] of directions) {
    const x=n.x+dx,z=n.z+dz
    if(!inside(x,z))continue
    const i=idx(x,z),t=town.byCell[i]
    const land=town.world.land[i].ground,water=land==='water'
    const interior=t&&!water&&(t===site||indoors&&(t===origin||t===target))
    if(t?!interior&&(t.left||!BOOK[t.type].path):land!=='grass'&&!(water&&ferry))continue
    if((town.resources[i]==='stone'&&i!==last.i)||!town.canStep(i,n.i))continue
    const diagonal=dx&&dz
    if(diagonal){
      // Both orthogonal neighbours must be open. Never cut the bank, the
      // side of a bridge, a wall corner or the edge of a boulder.
      if(!openStep(town,n.i,site)||!openStep(town,n.i+dx,site)||
        !openStep(town,n.i+dz*SIZE,site)||i!==last.i&&!openStep(town,i,site))continue
      if(i===last.i&&!openStep(town,i,site)&&!(town.resources[i]&&land==='grass'&&(!t||t===site)))continue
    }
    const price=water&&!t?13:i===last.i&&town.resources[i]?1.82:
      t&&t===site?(town.resources[i]?5.8:2.8):t?1:town.resources[i]?6:1.82
    steps.push({x,z,i,distance:price*(diagonal?Math.SQRT2:1)})
  }
  return steps
}
const publicCell=b=>!b||!b.left&&BOOK[b.type].path
function search(town,graph,first,last,ferry,indoors,site) {
  const {edges}=graph
  const origin=town.byCell[first.i],target=town.byCell[last.i]
  // Only ordinary overland searches share edges. A work site, indoor
  // endpoint or resource destination can grant special access to a tile.
  const ordinary=!site&&!ferry&&!town.resources[last.i]&&
    (!indoors||publicCell(origin)&&publicCell(target))
  const neighbors=ordinary&&(graph.neighbors??=new Array(BASE))
  const queue=[{...first,score:0,g:0}]
  const size=edges.size?BASE+(SIZE+1)**2:BASE
  const cost=graph.cost??=new Float32Array(size)
  const parent=graph.parent??=new Int32Array(size)
  cost.fill(Infinity)
  parent[first.i]=-1
  cost[first.i]=0
  while(queue.length) {
    const n=pop(queue)
    if(n.i===last.i) {
      let p=n.i,path=[]
      while(p!==-1) {
        const v=p>=BASE?{...cornerXY(p),alley:true}:{x:p%SIZE+.5,z:Math.floor(p/SIZE)+.5}
        if(p<BASE&&town.world.land[p].ground==='water'&&!town.byCell[p])v.boat=true
        path.push(v)
        p=parent[p]
      }
      return shortcuts(town,path.reverse())
    }
    if(n.g>cost[n.i]+.0001)continue
    for(const [i,price] of edges.get(n.i)||[]){
      const g=n.g+price
      if(g>=cost[i]-.0001)continue
      parent[i]=n.i;cost[i]=g
      const pos=i>=BASE?cornerXY(i):null
      const x=pos?pos.x-.5:i%SIZE,z=pos?pos.z-.5:Math.floor(i/SIZE)
      enqueue(queue,{x,z,i,g,score:g+estimate(x,z,last)})
    }
    if(n.i>=BASE)continue
    let steps=neighbors&&neighbors[n.i]
    if(!steps){
      steps=gridSteps(town,n,last,origin,target,ferry,indoors,site)
      if(neighbors)neighbors[n.i]=steps
    }
    for(const {x,z,i,distance} of steps){
      const g=n.g+distance
      if(g>=cost[i]-.0001)continue
      parent[i]=n.i;cost[i]=g
      enqueue(queue,{x,z,i,g,score:g+estimate(x,z,last)})
    }
  }
  return []
}
// Work can continue on an isolated bank. A finished bridge always takes
// precedence over the ferry. Build the bridge itself from a dry abutment.
function journey(town,start,end) {
  const a=entrance(town,start)
  const gates=entrances(town,end)
  if(!gates.length&&end.type!=='bridge'&&town.world.get(end.x,end.z)?.ground==='grass')
    gates.push({x:end.x,z:end.z,i:idx(end.x,end.z)})
  if(!a||!gates.length)return []
  for(const ferry of [false,true]){
    for(const b of end.type==='bridge'?gates:[gates[0]]){
      const leg=route(town,a,b,ferry,true)
      if(leg.length)return leg
    }
  }
  return []
}
// Use the three visible rows of paving. Leave bridge approaches and
// shorelines centred. At a bend each corner remains inside its own tile.
const nearAlley=(p,i,path)=>p.alley||path[i-1]?.alley||path[i+1]?.alley
export function roadLanes(town,path,id){
  const lane=(id%3-1)*.254
  return path.map((p,i)=>{
    if(p.activity||p.work||p.pickup||p.unload||p.boat||nearAlley(p,i,path))return p
    const x=Math.floor(p.x),z=Math.floor(p.z),b=town.at(x,z)
    if(b?.type!=='road'||b.left||town.world.get(x,z)?.water<.66)return p
    let across=false,along=false
    for(const q of [path[i-1],path[i+1]]){
      if(!q)continue
      const dx=Math.floor(q.x)-x,dz=Math.floor(q.z)-z
      if(dx&&dz)return p
      if(dx&&Math.abs(dx)>=Math.abs(dz))across=true
      if(dz&&Math.abs(dz)>=Math.abs(dx))along=true
    }
    return {...p,x:x+.5+(along?lane:0),z:z+.5+(across?lane:0)}
  })
}
export function transferPath(town,from,to){
  const port=p=>{
    const seam=lanePort(town,p)
    if(seam)return seam
    const x=Math.floor(p.x),z=Math.floor(p.z)
    return inside(x,z)?{x,z,i:idx(x,z)}:null
  }
  const a=port(from),b=port(to)
  if(!a||!b)return []
  const foot=route(town,a,b,false,true)
  return roadLanes(town,foot.length?foot:route(town,a,b,true,true),from.id??1)
}
export function afloat(town,x,z){
  if(town.world.desert)return false
  const i=idx(Math.floor(x),Math.floor(z)),b=town.byCell[i],cell=town.world.land[i]
  if(b&&!b.left&&BOOK[b.type].path||town.bridgeEnds.has(i))return false
  return cell?.ground==='water'||cell?.water<1&&town.world.bank(x,z)<-.055
}
// Route to the assigned tree or rock, with access to this site's reserved
// cells only. Builders on different sides no longer share a notional door.
function clearingTrip(town,who,house,job,position){
  const i=who.target,target={x:i%SIZE,z:Math.floor(i/SIZE),i,w:1,d:1,rot:0}
  const site=job.clear?.some(row=>row[0]===i)?job:null
  const closest=(b,to)=>entrances(town,b).sort((a,c)=>estimate(a.x,a.z,to)-estimate(c.x,c.z,to))[0]
  const from=position&&{x:Math.floor(position.x),z:Math.floor(position.z)}
  let start
  if(from&&inside(from.x,from.z)){
    const j=idx(from.x,from.z),b=town.byCell[j]
    if(town.world.land[j].ground==='grass'&&town.resources[j]!=='stone'&&(!b||b===site||!b.left&&BOOK[b.type].path))
      start={...from,i:j}
    else start=lanePort(town,position)
  }
  const local=!!start
  start??=closest(house,target)
  const trip=(a,b)=>{
    const foot=route(town,a,b,false,false,site)
    return foot.length?foot:route(town,a,b,true,false,site)
  }
  const yard=town.depots(town.resources[i],target)[0]||town.hall
  const drop=closest(yard,target)
  const deliver=(path,leg)=>{
    path.push(...leg.map(p=>({...p,load:true})))
    for(let j=0;j<4;j++)path.push({...leg.at(-1),unload:true})
    return path
  }
  // A layout revision during a return trip must not send the carrier
  // back to the tree that has already been picked up.
  if(local&&position.target===i&&town.carried?.has(i)){
    const back=trip(start,drop)
    if(back.length)return deliver([],back)
  }
  const path=trip(start,target)
  if(path.length>1)path.pop()
  const edge=path.at(-1)||closest(target,start||target)
  const tx=target.x+.5,tz=target.z+.5
  if(!path.length)path.push(edge?{x:edge.x+.5,z:edge.z+.5}:{x:tx,z:tz})
  const last=path.at(-1),face=Math.atan2(tx-last.x,tz-last.z)
  const gap=Math.hypot(tx-last.x,tz-last.z)
  const reach=Math.max(0,gap-(town.resources[i]==='stone'?.57:.28))
  const x=last.x+Math.sin(face)*reach,z=last.z+Math.cos(face)*reach
  for(let n=0;n<6;n++)path.push({x,z,work:true,face})
  const u=Math.floor(last.x),v=Math.floor(last.z)
  const delivery=trip({x:u,z:v,i:idx(u,v)},drop)
  if(!delivery.length)delivery.push(last)
  return deliver(path,delivery)
}
function commute(town,who,position) {
  const house=town.get(who.home)||town.hall,job=town.get(who.job)
  if(job){
    if(who.target!=null)return clearingTrip(town,who,house,job,position)
    const destination=job
    const start=who.task==='搬料'?town.get(job.source)||town.hall:house
    const path=journey(town,start,destination)
    if(!path.length){
      const p=entrance(town,destination)
      if(p)path.push({x:p.x+.5,z:p.z+.5})
    }
    if(!path.length&&job.type!=='bridge'&&['施工','搬料'].includes(who.task))path.push({x:job.x+.5,z:job.z+.5})
    if(!path.length)return []
    const last=path.at(-1)
    if(who.task==='搬料'||who.task==='施工'){
      const carry=who.task==='搬料'
      if(carry){
        const first=path[0]
        const entry=entrance(town,start)
        // A blocked yard cannot be connected to the site by a direct shortcut.
        const atYard=entry&&first.x===entry.x+.5&&first.z===entry.z+.5
        const bay=Math.max(0,stackPlan(start).findIndex(([kind])=>kind===job.material))
        const pile=atYard&&start.type==='yard'?{x:start.x+((bay%(3*start.w))+.5)/3,z:start.z+Math.floor(bay/(3*start.w))+.52}:first
        const pickup=[{...first}]
        const steps=Math.max(1,Math.ceil(Math.hypot(pile.x-first.x,pile.z-first.z)))
        for(let i=1;i<=steps;i++)pickup.push({x:first.x+(pile.x-first.x)*i/steps,z:first.z+(pile.z-first.z)*i/steps})
        path.unshift(...pickup,...Array.from({length:3},()=>({...pile,pickup:true,work:true})),...pickup.reverse().map(p=>({...p,load:true})))
        for(let i=2*pickup.length+3;i<path.length;i++)path[i].load=true
      }
      const edge=(n,a,w)=>Math.max(a+.32,Math.min(n,a+w-.32))
      const crew=town.info(job)?.crew||[],staging=town.info(job)?.staging||[]
      const seat=crew.findIndex(p=>p.id===who.id)
      const index=seat>=0?seat:Math.max(0,crew.length+staging.findIndex(p=>p.id===who.id))
      const offset=(index%3-1)*.25
      const bank=job.type==='bridge'
      let x=bank?last.x+(job.rot?offset:0):edge(last.x+offset,job.x,job.w)
      let z=bank?last.z+(job.rot?0:offset):edge(last.z-offset,job.z,job.d)
      if(!bank&&!carry&&index>=3){
        const cols=Math.max(2,Math.floor(job.w*2.6)),rows=Math.max(2,Math.floor(job.d*2.6))
        const spot=(index*7+Math.floor(index/cols))%(cols*rows)
        const u=edge(job.x+(.5+spot%cols)*job.w/cols,job.x,job.w)
        const v=edge(job.z+(.5+Math.floor(spot/cols))*job.d/rows,job.z,job.d)
        const steps=Math.ceil(Math.hypot(u-x,v-z))
        for(let j=0;j<steps;j++)path.push({x:x+(u-x)*j/steps,z:z+(v-z)*j/steps})
        x=u;z=v
      }
      const face=Math.atan2(job.x+job.w/2-x,job.z+job.d/2-z)
      for(let i=0;i<7;i++)path.push({x,z,face,work:true,arrived:true})
      return path
    }
    if(BOOK[job.type].farm&&who.task==='生产'){
      let x=last.x,z=last.z
      const step=(tx,tz)=>{
        const n=Math.ceil(Math.hypot(tx-x,tz-z))
        for(let i=1;i<=n;i++)path.push({x:x+(tx-x)*i/n,z:z+(tz-z)*i/n,work:true})
        x=tx;z=tz
      }
      const d=destination
      step(Math.max(d.x+.5,Math.min(x,d.x+d.w-.5)),Math.max(d.z+.5,Math.min(z,d.z+d.d-.5)))
      step(d.x+.5+(who.id%d.w),d.z+.5)
      for(let n=0;n<3;n++){
        step(d.x+.5+((who.id+n)%d.w),d.z+(n%2?.5:d.d-.5))
        for(let j=0;j<3;j++)path.push({x,z,work:true})
      }
    }else if(who.task==='生产'){
      const a=job.rot*Math.PI/2
      const u=job.type==='theater'?.81:(who.id%3-1)*.26
      const v=job.type==='teahouse'?.455:job.type==='theater'?.13:(job.rot%2?job.w:job.d)/2-.33
      const x=job.x+job.w/2+Math.cos(a)*u+Math.sin(a)*v
      const z=job.z+job.d/2+Math.cos(a)*v-Math.sin(a)*u
      for(let j=0;j<9;j++)path.push({x,z,work:true,face:a+Math.PI,height:job.type==='theater'?.247:job.type==='teahouse'?.081:undefined})
    }else for(let j=0;j<5;j++)path.push({...last,work:true})
    path.push(...path.slice(1,-1).reverse())
    return path.map((p,i)=>nearAlley(p,i,path)||p.boat||town.world.land[idx(Math.floor(p.x),Math.floor(p.z))]?.water<.7?p:
      {...p,x:p.x+(hash(who.id,2)-.5)*.31,z:p.z+(hash(who.id,3)-.5)*.31})
  }
  const points=[house]
  const stops=['market','pavilion','school','barn','park','well','teahouse','clinic','hall','dock','theater']
    .flatMap(t=>town.groups[t]||[])
  if(job)points.push(job)
  if(stops.length)points.push(stops[(who.id*7+(job?0:1))%stops.length])
  if(!job||who.id%3===0)points.push(town.hall)
  points.push(house)
  let path=[]
  for(let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i]
    const section=walk(town,a,b)
    if(!section.length)continue
    if(path.length) {
      const p=path.at(-1)
      if(p.x!==section[0].x||p.z!==section[0].z)break
      path.pop()
    }
    path.push(...section)
  }
  if(path.length<2)return []
  if(path[0].x!==path.at(-1).x||path[0].z!==path.at(-1).z)path.push(...path.slice(0,-1).reverse())
  path.pop()
  const offset=hash(who.id,8,town.s.seed)*.287-.143
  return path.map((p,i)=>nearAlley(p,i,path)?p:{...p,x:p.x+offset,z:p.z+offset*.76})
}

// Rotate the seats once a month, and release them immediately on a job
// assignment or illness. The stool and stage marks are in building space.
export function outings(town){
  const seats=new Map(),idle=town.available.filter(p=>!p.job&&!p.task)
  if(!idle.length)return seats
  const open=b=>!b.paused&&b.limit!==0&&town.info(b)?.active
  const tea=(town.groups.teahouse||[]).filter(open)
  const stage=(town.groups.theater||[]).filter(open)
  const festival=celebrated(town)
  let n=0
  const invite=(b,activity,seat)=>{
    if(n>=idle.length)return
    const guest=idle[(n++ +town.now.month-1)%idle.length]
    seats.set(guest.id,{b,activity,seat,key:b.id+activity+seat})
  }
  for(const seat of [-1,1]){
    for(const b of tea)invite(b,'喝茶',seat)
    if(!festival)for(const b of stage)invite(b,'唱戏',seat)
  }
  for(const seat of [0,-1,1,-2,2])for(const b of stage)invite(b,'看戏',seat)
  return seats
}
function visit(town,home,{b,activity,seat}){
  const a=b.rot*Math.PI/2,s=Math.sin(a),c=Math.cos(a)
  const local=(u,v)=>({x:b.x+b.w/2+c*u+s*v,z:b.z+b.d/2+c*v-s*u})
  const front=local(0,1.5)
  const x=Math.floor(front.x),z=Math.floor(front.z),i=idx(x,z)
  const road=town.byCell[i]
  if(!inside(x,z)||town.world.land[i].ground!=='grass'||town.resources[i]==='stone'||road&&(road.left||!BOOK[road.type].path))return []
  const path=walk(town,home,{port:{x,z,i}})
  if(!path.length)return []
  const view=activity==='看戏',tea=activity==='喝茶'
  const fx=1-setback(b)*2/(b.rot%2?b.d:b.w),fz=1-setback(b)*2/(b.rot%2?b.w:b.d)
  const spot=tea?local(.36*seat*fx,.755*fz):view?local(.19*seat,1.48):local(.49*seat*fx,.47*fz)
  const height=tea?.061:view?.046:.247
  if(!view)path.push({...local(tea?.36*seat*fx:0,.975*fz),height:tea?.055:.11})
  const back=path.slice().reverse()
  const face=tea?a-seat*Math.PI/2:view?a+Math.PI:a
  const duration=tea?16:view?19:21
  for(let i=0;i<duration;i++)path.push({...spot,face,height,activity,seat,venue:b.id})
  return [...path,...back]
}
export function errands(town,who){
  const home=town.get(who.home)||town.hall
  if(town.info(home)?.residents?.find(p=>p.age>=16&&p.task!=='清地'&&p.task!=='施工'&&p.task!=='搬料')!==who)return []
  const stops=[town.depots('food',home).find(b=>b.items.food>0)]
  if(town.now.season===3)stops.push(town.depots('fuel',home).find(b=>b.items.fuel>0))
  if(home.pantry?.tea)stops.push(home.pantry.supplier==='市集'?town.groups.market?.[0]:town.depots('tea',home)[0])
  return stops.filter(Boolean)
}
export function itinerary(town,who,plans=outings(town),position,stops=errands(town,who)){
  return roadLanes(town,schedule(town,who,plans,position,stops),who.id)
}
// Timed pauses (work, seats, pickup) use repeated positions. Walking
// instead consumes the actual distance, including diagonal steps.
export function advance(path,step,amount,once){
  const n=path.length
  if(n<2)return 0
  while(amount>0){
    const j=Math.floor(step)
    if(once&&j>=n-1)return n-1
    const p=path[j],q=path[(j+1)%n]
    const length=Math.hypot(q.x-p.x,q.z-p.z)
    const duration=length<.001?1:Math.max(.16,length)
    const left=(j+1-step)*duration
    if(amount<left)return (step+amount/duration)%n
    amount-=left
    step=(j+1)%n
  }
  return step
}
function schedule(town,who,plans,position,stops){
  if(town.s.founding&&town.region){
    // Give the pioneers room around their temporary camp while choosing a site.
    const angle=who.id*2.4,r=.36+.39*(who.id%3)
    return [{x:23.5+Math.sin(angle)*r,z:24.35+Math.cos(angle)*r}]
  }
  const home=town.get(who.home)||town.hall
  const seat=plans.get(who.id)
  let path=seat?visit(town,home,seat):[]
  if(!path.length)path=commute(town,who,position)
  const port=entrance(town,home)
  if(!path.length&&port?.i>=BASE)path.push({...cornerXY(port.i),alley:true})
  if(!path.length)path.push({x:(port?.x??home.x)+.5+(hash(who.id,1)-.5)*.54,z:(port?.z??home.z)+.5+(hash(who.id,2)-.5)*.54})
  if(who.task==='清地'||who.task==='搬料'||who.task==='施工')return path
  const show=town.groups.theater?.[0]
  if(!seat&&show&&celebrated(town)&&who.id%3===0){
    const route=walk(town,home,show)
    if(route.length){
      const stop=route.at(-1)
      const spread=stop.alley?0:.62
      const crowd=Array.from({length:22},()=>({x:stop.x+(hash(who.id,1)-.5)*spread,z:stop.z+(hash(who.id,2)-.5)*spread,activity:'看戏',face:show.rot*Math.PI/2+Math.PI}))
      return [...route,...crowd,...route.reverse()]
    }
  }
  for(const stop of stops){
    const route=walk(town,home,stop)
    if(route.length)path.push(...route,...route.slice().reverse().map(p=>({...p,load:true})))
  }
  return path
}
