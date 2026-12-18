import * as T from 'three'
import { hash, clamp, mix, idx, rand, bounds, smooth, SIZE } from './world.js'
import { Brush,TAU } from './mesh.js'
import { archHeight,skiff,paddle } from './buildings.js'
import { SEA } from './land.js'
import { itinerary,transferPath,afloat,outings,advance,errands } from './paths.js'
import { player } from './players.js'
import { Flock } from './sheep.js'
import {skiffPose,carp,shoals,fishPose,ferrySeat} from './waterLife.js'
import { celebrated } from './lunisolar.js'
import {yardPoint} from './footways.js'
import {colors,outfit} from './folk.js'
const { PI,sin,cos,atan2,floor }=Math

// Reindex replaces the resource grid. Compare against the last rendered
// revision, even if multiple forest updates happened between two frames.
function forestFootprint(before,after){
  const nearby=new Uint8Array(SIZE*SIZE)
  for(let i=0;i<after.length;i++){
    if(before[i]===after[i])continue
    const x=i%SIZE,z=floor(i/SIZE)
    // Include diagonal clearance, offset lanes and smoothed meadow steps.
    for(let v=Math.max(0,z-1);v<=Math.min(SIZE-1,z+1);v++)
      for(let u=Math.max(0,x-1);u<=Math.min(SIZE-1,x+1);u++)nearby[idx(u,v)]=1
  }
  return p=>nearby[idx(floor(p.x),floor(p.z))]
}
function sail(m,red){
  const c=red?0xbb5631:0xfce7ac
  m.post(0,.13,0,.021,1.32,0x653b24,6,.012)
  const at=(i,j)=>{
    const f=i/6,t=j/5,l=.64-.25*t
    return [.04-f*l,.41+t*.93-.08*f+.061*sin(f*PI),.13*sin(f*PI)+.025*sin(t*PI)]
  }
  for(let j=0;j<5;j++){
    for(let i=0;i<6;i++)m.quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),m.color(c,.033))
    m.beam(at(0,j),at(6,j),.009,0x774226,4)
  }
  m.tri([.072,1.08,0],[.16,.44,.01],[.501,.47,.038],0xffdf9e)
  m.tri([0,1.445,0],[0,1.334,0],[.335,1.399,.049],red?0xffda67:0xdd3924)
}
function batch(group,geo,material,max) {
  const im=new T.InstancedMesh(geo,material,max)
  im.instanceMatrix.setUsage(T.DynamicDrawUsage)
  im.count=0
  im.castShadow=false
  im.receiveShadow=true
  im.frustumCulled=false
  group.add(im)
  return im
}
export function streetHeight(town,x,z) {
  let b=town.at(floor(x),floor(z))
  if(b?.type==='bridge'&&!b.left){
    const t=b.rot?(z-b.z+.14)/(b.d+.28):(x-b.x+.14)/(b.w+.28)
    return archHeight(clamp(t),Math.max(b.w,b.d))
  }
  if(!b?.left&&b?.merged&&(b.type==='court'||b.type==='house')){
    const {v,u,z:depth}=yardPoint(b,x,z),unit=b.w/(b.merged*4)
    if(b.merged>1&&Math.max(u,Math.abs(depth))<2*b.merged-.08)return unit*.049
    if(u<1&&v<1.99&&v>-.56)return unit*(.054+.029*smooth(1.75,1.94,v)+.057*smooth(-.368,-.521,v))
  }
  return b&&['road','dirt','gate','corridor','moon'].includes(b.type)?.046:.018
}
export class Life {
  constructor(view) {
    this.view=view
    this.mat=view.paint.mat
    this.group=new T.Group()
    view.scene.add(this.group)
    const m=new Brush()
    m.fan(0,0,0,.118,.086,0x112116)
    this.shadow=batch(this.group,m.geo(),new T.MeshBasicMaterial({color:0x1d1715,transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false}),168)
    const cargo=new Brush()
    for(const x of [-.052,.052])cargo.beam([x,.164,-.13],[x,.359,-.13],.045,0xb58043,7)
    cargo.box(0,.246,-.131,.199,.043,.097,0x745132)
    this.load=batch(this.group,cargo.geo(),this.mat,168)
    const ferry=new Brush()
    skiff(ferry,0,0,0,-PI/2,.79,false,false)
    ferry.box(0,.103,0,.249,.035,.493,0xac7848)
    for(const side of [-1,1]){
      ferry.beam([side*.132,.144,-.05],[side*.28,.035,-.38],.014,0x653f2a)
      ferry.beam([side*.28,.035,-.38],[side*.31,.008,-.464],.027,0xa47852)
    }
    this.ferry=batch(this.group,ferry.geo(),this.mat,16)
    const cup=new Brush()
    cup.post(0,0,0,.019,.032,0xf9f2da,10,.03)
    cup.post(0,.031,0,.03,.005,0x3e8789,10)
    cup.post(0,.036,0,.024,.002,0xad7338,10)
    this.cup=batch(this.group,cup.geo(),this.mat,16)
    this.singers=[]
    this.batches=[this.load,this.cup,this.ferry]
    this.projection=new T.Matrix4()
    this.frustum=new T.Frustum()
    this.actorSpace=new T.Sphere()
    this.small=false
    this.details=[]
    const clothing=(i,part,capacity)=>{
      const close=outfit(i,part)
      const mesh=batch(this.group,close,this.mat,capacity)
      this.details.push({mesh,close,far:outfit(i,part,true)})
      return mesh
    }
    this.body=colors.slice(0,-1).map((_,i)=>{
      const body=clothing(i,'body',32)
      const arm=clothing(i,'arms',64)
      this.batches.push(body,arm)
      return [body,arm]
    })
    this.leg=clothing(0,'legs',332)
    this.batches.push(this.leg,this.shadow)
    this.carp=[0,1,2].map(i=>batch(this.group,carp(i),this.mat,24))
    this.ships=[]
    for(let i=0;i<3;i++){
      const boat=new Brush()
      skiff(boat,0,0,0,i===1?PI:0,.794,i!==1,'moving')
      for(const s of [-1,1]) {
        for(let j=0;j<4;j++){
          const a=-.126-j*.267,b=a-.323
          const r=i===1?-1:1
          boat.tri([a*r,.022,.164*s],[b*r,.022,.196*s],[b*r,.022,.243*s],0xb3e2dc,12)
        }
      }
      const obj=boat.mesh(this.mat,false)
      const m=new Brush(),dir=i===1?-1:1
      paddle(m)
      const oar=m.mesh(this.mat,false)
      oar.position.set(.443*.794*dir,.347*.794,.103*.794*dir)
      oar.scale.setScalar(.794)
      oar.name='摇橹'
      obj.add(oar)
      const cloth=new Brush(41+i)
      sail(cloth,i===1)
      const mast=cloth.mesh(this.mat,false)
      mast.scale.setScalar(.79)
      mast.rotation.y=i===1?PI:0
      mast.name='风帆'
      mast.visible=false
      obj.add(mast)
      this.ships.push(obj)
      this.group.add(obj)
    }
    this.birds=[]
    for(let i=0;i<6;i++) {
      const m=new Brush()
      m.blob(0,.04,0,.196,.057,.081,0xfffdef,0,.056)
      m.beam([.067,.053,0],[.166,.164,0],.026,0xf8f3ed)
      m.blob(.189,.16,0,.068,.054,.049,0xfdf6ee)
      m.beam([.207,.151,0],[.331,.141,0],.027,0xefad42,4,0)
      const body=m.mesh(this.mat,false,false)
      const wings=[]
      for(const s of [-1,1]){
        const g=new Brush(),a=[.105,.071,0],b=[-.112,.057,0],c=[-.162,.125,.271*s],d=[.027,.154,.261*s]
        g.quad(a,b,c,d,0xfffbed)
        g.tri(c,d,[-.183,.021,.491*s],0x343c43)
        const wing=g.mesh(this.mat,false,false)
        body.add(wing)
        wings.push(wing)
      }
      this.birds.push({body,wings})
      this.group.add(body)
    }
    this.elapsed=0
    this.flock=new Flock(this.group,this.mat)
    this.actors=new Map()
    this.delivered=new Set()
    this.obj=new T.Object3D()
  }
  refreshRoutes() {
    const town=this.view.town
    const newMap=this.town!==town
    if(newMap){this.town=town;this.actors.clear()}
    const show=celebrated(town)
    const layout=newMap||this.rev<town.buildingRev
    const nearTree=!layout&&this.rev!==town.rev&&forestFootprint(this.routeResources,town.resources)
    this.routeResources=town.resources
    const newMonth=this.month!==town.now.month
    const showChanged=this.show!==show&&town.groups.theater?.length
    if(layout){
      this.fish=shoals(town,SEA)
      for(const school of this.carp)if(school.instanceMatrix.count<this.fish.length/3){
        school.instanceMatrix=new T.InstancedBufferAttribute(new Float32Array(Math.ceil(this.fish.length/3)*16),16).setUsage(T.DynamicDrawUsage)
      }
    }
    this.month=town.now.month;this.show=show
    for(const mesh of this.batches){
      const size=2*town.s.people.length
      if(mesh.instanceMatrix.count<size)mesh.instanceMatrix=new T.InstancedBufferAttribute(new Float32Array(size*16),16).setUsage(T.DynamicDrawUsage)
    }
    this.rev=town.rev;this.serial=town.serial
    const ids=new Set(),plans=outings(town)
    this.delivered=new Set()
    town.carried??=new Set()
    for(const i of town.carried)if(!town.resources[i]||!town.s.clearing.includes(i)&&!town.byCell[i]?.clear?.some(row=>row[0]===i))town.carried.delete(i)
    for(const p of town.s.people) {
      // Children and resting villagers remain visible near home.
      ids.add(p.id)
      let a=this.actors.get(p.id)
      const remaining=p.task==='搬料'?town.get(p.job)?.haul:0
      const nextTrip=a&&remaining>0&&remaining<a.remaining&&a.path[Math.floor(a.step)]?.arrived
      const plan=plans.get(p.id)?.key
      // Seats rotate monthly, but only household shoppers may need a new depot.
      const stops=newMonth?errands(town,p):null
      const changedStops=stops&&a&&(stops.length!==a.stops.length||stops.some((b,i)=>b!==a.stops[i]))
      const scale=p.age<16?.74:1
      if(layout||nextTrip||!a||a.plan!==plan||p.task!==a.task||p.target!==a.target||p.job!==a.job||p.home!==a.home||
        changedStops||showChanged&&!plan&&p.id%3===0||
        nearTree&&(a.path.some(nearTree)||a.via.some(nearTree))) {
        const visits=stops??errands(town,p)
        const path=itinerary(town,p,plans,p.task==='清地'?a:null,visits)
        const sameJob=!nextTrip&&a?.job===p.job&&a.task===p.task
        let current=['搬料','施工','清地'].includes(p.task)?0:hash(p.id,2,69)*path.length
        if(a&&a.x&&path.length&&p.task!=='清地'&&(!['搬料','施工'].includes(p.task)||sameJob)) {
          let best=Infinity
          path.forEach((pos,j)=>{
            const dist=(a.x-pos.x)**2+(a.z-pos.z)**2
            if(dist<best){best=dist;current=j}
          })
        }
        if(sameJob&&['搬料','施工'].includes(p.task))current=Math.min(path.length-1,a.step)
        if(p.task==='施工'&&p.job===a?.job&&a.task==='搬料'&&a.path[Math.floor(a.step)]?.arrived)current=path.length-1
        if(a?.target===p.target&&p.task==='清地'&&a?.job===p.job){
          const old=a.path[Math.floor(a.step)]
          if(old?.unload)current=path.length-1
          else if(old?.load)current=Math.max(0,path.findIndex(q=>q.load))
          else if(old?.work)current=Math.max(0,path.findIndex(q=>q.work)+a.step-a.path.findIndex(q=>q.work))
        }
        if(town.carried.has(p.target)&&!path[Math.floor(current)]?.unload)current=Math.max(current,path.findIndex(q=>q.load))
        const dest=path[floor(current)]
        const moving=a&&dest&&Number.isFinite(a.x)&&Math.hypot(a.x-dest.x,a.z-dest.z)>.35
        // Preserve both cell centres, especially at bridge ends. A missing
        // path must never turn into a long straight walk across the river.
        const via=moving?transferPath(town,a,dest):[]
        const transfer=via.length>0
        this.actors.set(p.id,{x:a?.x,z:a?.z,via,transfer,plan,stops:visits,remaining,id:p.id,task:p.task,target:p.target,job:p.job,home:p.home,path,step:current,speed:.574+hash(8,p.id,71)*.414,scale})
      }else a.scale=scale
    }
    for(const id of this.actors.keys())if(!ids.has(id))this.actors.delete(id)
  }
  pick(x,y){
    let id=0,closest=Infinity
    for(const a of this.actors.values()){
      if(!Number.isFinite(a.x))continue
      const p=this.view.project(a.x,a.y+.21*a.scale,a.z)
      const dx=(x-p.x)/Math.max(6,this.view.ppu*.145),dy=(y-p.y)/Math.max(9,this.view.ppu*.26)
      const d=dx*dx+dy*dy
      if(d<1&&d<closest){closest=d;id=a.id}
    }
    return this.town.s.people.find(p=>p.id===id)
  }
  update(dt,speed=1) {
    const town=this.view.town
    if(town!==this.town||this.serial!==town.serial)this.refreshRoutes()
    this.elapsed+=Math.sqrt(speed)*dt
    const now=this.elapsed,obj=this.obj
    const {walk,camera,ppu}=this.view
    const small=!walk&&ppu<(this.small?77:70)
    if(small!==this.small){
      for(const part of this.details)part.mesh.geometry=small?part.far:part.close
      this.small=small
    }
    this.frustum.setFromProjectionMatrix(this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    this.flock.update(this.view,now,this.frustum)
    for(const batch of this.batches)batch.count=0
    const put=(arr,x,y,z,a,f,w=0)=>{
      obj.scale.setScalar(f)
      obj.rotation.set(w,a,0,'YXZ')
      obj.position.set(x,y,z)
      obj.updateMatrix()
      if(arr.count<arr.instanceMatrix.count)arr.setMatrixAt(arr.count++,obj.matrix)
    }
    const ferries=[]
    let singing=0
    for(const a of this.actors.values()) {
      const n=a.path.length
      if(!n)continue
      const inc=dt*speed*(a.task==='清地'||a.task==='搬料'?1.08:a.speed)
      if(!a.transfer)a.step=advance(a.path,a.step,inc,['清地','搬料','施工'].includes(a.task))
      const cur=floor(a.step),p=a.path[cur],q=a.path[(cur+1)%n],t=a.step-cur
      if(!a.transfer&&p.arrived)this.delivered.add(a.task+':'+a.job+':'+a.id)
      if(!a.transfer&&a.task==='清地'&&(p.load||p.unload)){
        if(!town.carried.has(a.target)){
          town.carried.add(a.target)
          this.view.land.sync(town)
          this.view.shadowDirty=this.view.refDirty=true
        }
        if(p.unload)this.delivered.add(a.target)
      }
      let x=mix(p.x,q.x,t),z=mix(p.z,q.z,t)
      let angle=p.face??atan2(q.x-p.x,q.z-p.z)
      if(t<.24){
        const prev=a.path[(cur+n-1)%n],a0=prev.face??atan2(p.x-prev.x,p.z-prev.z)
        angle=a0+atan2(sin(angle-a0),cos(angle-a0))*smooth(0,.24,t)
      }
      if(a.transfer){
        if(a.via.length){
          x=a.via[0].x;z=a.via[0].z
          if(Math.hypot(x-a.x,z-a.z)<=inc)a.via.shift()
        }
        const distance=Math.hypot(x-a.x,z-a.z)
        if(distance>inc&&distance>.002){
          angle=atan2(x-a.x,z-a.z)
          x=mix(a.x,x,inc/distance);z=mix(a.z,z,inc/distance)
        }else a.transfer=x!==mix(p.x,q.x,t)||z!==mix(p.z,q.z,t)
      }
      const boat=afloat(town,x,z)
      const activity=!boat&&!a.transfer?p.activity:''
      const tea=activity==='喝茶',opera=activity==='唱戏'
      const stationary=boat||!!activity||(!a.transfer&&!p.work&&p.x===q.x&&p.z===q.z)
      const sway=stationary?0:sin(now*a.speed*14.52+a.id)*.64
      const [body,arm]=this.body[a.id%this.body.length]
      const y0=boat?SEA+.122+.009*sin(now*2+a.id):a.transfer?streetHeight(town,x,z):
        mix(p.height??streetHeight(town,x,z),q.height??streetHeight(town,x,z),t)
      const f=a.scale*1.08,y=y0+(.005+Math.abs(sway)*.021)*f-(tea?.044:0)
      a.x=x;a.y=y;a.z=z;a.activity=activity;a.boat=boat
      // Cull meshes only after advancing every route, task and delivery.
      if(!boat&&!activity){
        this.actorSpace.center.set(x,0,z)
        this.actorSpace.radius=y+.93
        if(!this.frustum.intersectsSphere(this.actorSpace))continue
      }
      // Let a passer-by cross close to the lens without filling the screen
      // or eclipsing the third-person traveller. Their trip still progresses.
      if(walk&&!boat&&walk.clearance(x,z)<.253)continue
      if(opera){
        let actor=this.singers[singing]
        const costume=p.seat>0?1:0
        if(!actor){
          actor=[player(this.mat,0),player(this.mat,1)]
          this.group.add(...actor)
          this.singers.push(actor)
        }
        singing++
        actor[1-costume].visible=false
        const lead=actor[costume],phase=now*1.16+a.id
        lead.visible=true;lead.pose(phase)
        lead.position.set(x+.05*sin(phase)*cos(angle),y+.013*Math.abs(sin(phase*3)),z-.05*sin(phase)*sin(angle))
        lead.scale.setScalar(.83)
        lead.rotation.set(.022*sin(phase),angle+.46*sin(phase*1.38),.068*cos(phase*2))
        continue
      }
      if(boat){
        const seat=ferrySeat(ferries,x,z,angle)
        if(seat.hull)put(this.ferry,x,y0-.118,z,angle,1)
        x=seat.x;z=seat.z
      }
      const sip=tea?smooth(-.4,.78,sin(now*1.84+a.id)):0
      put(body,x,y,z,angle,f,tea?.053*sip:p.work?.35+.24*sway:0)
      if(p.load&&!a.transfer)put(this.load,x,y,z,angle,f)
      if(!boat)put(this.shadow,x,y0+.009,z,angle,f)
      for(const s of [-1,1]) {
        const dx=cos(angle)*s*f,dz=-sin(angle)*s*f
        const lift=tea?(s===1?-1.23-.88*sip:-.68):p.work?-1.02+.73*sway:s*sway*.71
        put(arm,x+dx*.079,y+.251*f,z+dz*.079,angle,f,lift)
        put(this.leg,x+dx*.038,y+.113*f,z+dz*.038,angle,f,tea?-1.17:-s*sway)
        if(tea&&s===1)put(this.cup,x+dx*.069-sin(angle)*sin(lift)*.107*f,
          y+(.247-.093*cos(lift))*f,z+dz*.069-cos(angle)*sin(lift)*.107*f,angle,f)
      }
    }
    for(let i=singing;i<this.singers.length;i++)for(const o of this.singers[i])o.visible=false
    for(const b of this.batches)b.instanceMatrix.needsUpdate=true
    for(const b of this.carp)b.count=0
    for(const fish of this.fish){
      const {x,y,z,yaw}=fishPose(fish,now)
      this.actorSpace.center.set(x,y,z)
      this.actorSpace.radius=.34
      if(this.frustum.intersectsSphere(this.actorSpace))put(this.carp[fish.kind],x,y,z,yaw,fish.size)
    }
    for(const b of this.carp)if(b.count)b.instanceMatrix.needsUpdate=true
    this.ships.forEach((boat,i)=>{
      const w=town.world
      const pose=skiffPose(w,i,now)
      boat.visible=!!pose&&town.weather!=='typhoon'
      if(!boat.visible)return
      const {x,z,yaw}=pose
      const bridge=town.at(floor(x),floor(z))?.type==='bridge'
      boat.visible=!ferries.some(o=>Math.hypot(o.x-x,o.z-z)<1.29)
      boat.children[1].visible=w.coast&&!bridge
      const stroke=now*2.54+i
      boat.children[0].rotation.set(.28*cos(stroke),(i===1?PI:0)+.64*sin(stroke),.062*cos(stroke),'YXZ')
      boat.position.set(x,SEA+.009+.008*sin(now*1.7+i),z)
      boat.rotation.set(.02*sin(now*1.4),yaw,.015*cos(now*1.2),'YXZ')
    })
    this.birds.forEach(({body,wings},i)=>{
      body.visible=!['typhoon','sandstorm'].includes(town.weather)&&(!town.world.desert||i<3)
      const step=now*.106
      const x=27+cos(step)*11.4+(i%2?1:-1)*i*.502,z=26+sin(step)*7.94-i*.66
      body.position.set(x,3.719+i*.167+.475*sin(now*.419+i),z)
      body.rotation.y=atan2(-cos(step)*7.94,-sin(step)*11.4)
      body.scale.setScalar(.672)
      wings[0].rotation.x=.2+.518*sin(now*5.12+i*.23)
      wings[1].rotation.x=-wings[0].rotation.x
    })
  }
}
