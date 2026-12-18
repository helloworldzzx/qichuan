import * as T from 'three'
import {Stroll,arrival} from './stroll.js'
import {fitLot} from './footways.js'
import { SIZE, clamp, mix, bounds, idx, inside, smooth, cells } from './world.js'
import {isPlot,isCrop} from './farming.js'
import {plotGeometry} from './plotGeometry.js'
import {nightPhase} from './lunisolar.js'
import {rainAmount,dustAmount} from './regions.js'
import { BOOK } from './catalog.js'
import { inks } from './paint.js'
import { springFestival,streets } from './springFestival.js'
import { SEA, Lands, terrain, paving } from './land.js'
import { Brush } from './mesh.js'
import { buildingKey, makeBuilding, wheelRotor } from './buildings.js'
import { syncYard } from './yardLoads.js'
import { Life } from './life.js'
import { Air, emitters } from './air.js'
const {sin,cos,PI,round,floor}=Math
const UP=new T.Vector3(0,1,0)
export const origin=()=>({x:23.8,z:24.8,yaw:.54,pitch:.68,zoom:1})
export class Stage {
  constructor(canvas,town,settings={}) {
    this.canvas=canvas
    this.settings=settings
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:true,preserveDrawingBuffer:false})
    const ren=this.renderer
    ren.shadowMap.enabled=true
    ren.shadowMap.type=T.PCFSoftShadowMap
    ren.shadowMap.autoUpdate=false
    this.camera=new T.OrthographicCamera(-10,10,10,-10,.2,430)
    this.mirrorCamera=this.camera.clone()
    this.target=new T.Vector3()
    this.focus=origin()
    this.goal=origin()
    this.last=-1
    this.scene=new T.Scene()
    this.scene.background=new T.Color(0xc4dbd8)
    this.scene.fog=new T.Fog(this.scene.background,78,109)
    this.paint=inks()
    this.sun=new T.DirectionalLight(0xffefce,2.42)
    this.sun.castShadow=true
    this.sun.shadow.mapSize.set(3072,3072)
    this.sun.shadow.bias=-.00021
    this.sun.shadow.normalBias=.024
    this.sun.shadow.radius=2
    this.sun.shadow.camera.near=1
    this.sun.shadow.camera.far=110
    this.sky=new T.HemisphereLight(0xe4f2ff,0xffe0c6,1.995)
    this.scene.add(this.sky,this.sun,this.sun.target)
    this.camDirty=true
    this.shadowDirty=true
    this.refDirty=true
    this.quality=2
    this.time=0
    this.camPos=new T.Vector3()
    this.ray=new T.Raycaster()
    this.cache=new Map()
    this.photo='auto'
    this.fraction=0
    this.air=new Air(this)
    this.setTown(town)
    this.life=new Life(this)
    this.speed=1
    this.resize()
    this.applySettings()
  }
  setTown(town,cam=null) {
    // Icons are already rasterised. No need to keep the previous climate's
    // meshes (including harvested plants and unused placement previews) alive.
    if(this.town&&this.town.s.map!==town.s.map){
      this.previewField?.dispose()
      this.previewKey=this.previewField=null
      for(const g of this.cache.values())g.dispose()
      this.cache.clear()
      this.rotor?.dispose()
      this.rotor=null
    }
    this.town=town
    this.paint.uni.zone.value=town.world.coast?1:town.world.desert?2:0
    if(this.group) {
      this.scene.remove(this.group)
      this.group.traverse(o=>{if(o.geometry&&!o.userData.static)o.geometry.dispose()})
    }
    const root=this.group=new T.Group()
    this.scene.add(root)
    const {floor,river}=terrain(town.world,this.paint)
    this.festivalDecor=null
    this.floor=floor
    this.river=river
    root.add(floor,river)
    this.land=new Lands(root,town,this.paint)
    this.items=new T.Group()
    root.add(this.items)
    const arrival=town.world.coast?{x:26,z:24.1,zoom:.79,yaw:-.18,pitch:.64}:
      town.world.desert?{x:26.7,z:24.5,zoom:.69,yaw:.29,pitch:.65}:null
    this.focus={...origin(),...arrival,...cam}
    this.goal={...this.focus}
    this.rev=-1
    this.serial=-1
    this.lastLight=''
    this.camDirty=true
    this.sync()
  }
  geo(b,stage=0,animated=false,previous=null) {
    const map=this.town.s.map,key=buildingKey(b,stage,map)+(animated?':turn':'')
    if(!this.cache.has(key)){
      const g=isCrop(b.type)&&!b.left&&!b.clear?.length?plotGeometry(b,stage,map,previous):makeBuilding(b,stage,animated,map).geo()
      if(g===previous)this.cache.delete(g.userData.key)
      if(!g.boundingBox)g.computeBoundingBox()
      g.userData.key=key
      g.userData.plot=isPlot(b.type)
      if(g.userData.plot)this.plotsChanged=true
      this.cache.set(key,g)
    }
    return this.cache.get(key)
  }
  prunePlots(){
    if(!this.plotsChanged)return
    const live=new Set([...this.models.values()].map(o=>o.geometry))
    // A mature 8 × 8 farm is a large mesh. Retain the visible instances,
    // not an entire history of growth, picking and greenhouse conversions.
    for(const [key,g] of this.cache){
      if(!g.userData.plot||live.has(g))continue
      this.cache.delete(key)
      g.dispose()
    }
    this.plotsChanged=false
  }
  hideForAssembly(ids){
    const key=ids?.join('-')||''
    if((this.hiddenLotsKey||'')===key)return
    this.hiddenLotsKey=key
    this.hiddenLots=ids?new Set(ids):null
    this.serial=this.rev=-1
  }
  sync() {
    const town=this.town
    if(this.serial===town.serial)return
    const day=town.now.doy*96/360
    const gala=springFestival(town)
    const stage=day<12?0:day<32?1:day<48?2:day<72?3:4
    this.serial=town.serial
    // Tree growth doesn't move buildings. Keep the static scene and only
    // refresh affected vegetation, plots and piles on these days.
    if(this.rev>=town.buildingRev&&stage===this.stage&&this.gala===gala){
      const forestChange=this.rev!==town.rev
      if(forestChange||this.growthRev!==town.growthRev){
        if(this.land.sync(town))this.shadowDirty=this.refDirty=true
        if(forestChange)this.paint.shade(town,null,this.hiddenLots)
        this.rev=town.rev
        this.growthRev=town.growthRev
        for(const b of town.s.buildings)if(b.age!=null&&BOOK[b.type].plant){
          const model=this.models.get(b.id)
          if(!model)continue
          const geo=this.geo(b,stage)
          if(model.geometry!==geo){model.geometry=geo;this.shadowDirty=this.refDirty=true}
        }
      }
      for(const b of town.groups.yard||[]){
        if(syncYard(this.models.get(b.id),b))this.shadowDirty=this.refDirty=true
      }
      const plots=[...town.groups.orchard||[],...town.groups.field||[]]
      const phase=b=>b.type==='field'?stage:town.now.season+1
      // Identical plots may share a mesh. Only reuse its buffer when no
      // other plot still needs that growth/harvest stage (e.g. a paused farm).
      const needed=new Set(plots.map(b=>buildingKey(b,phase(b),town.s.map)))
      for(const b of plots){
        const model=this.models.get(b.id)
        if(!model)continue
        const old=model.geometry,key=old.userData.key
        const geo=this.geo(b,phase(b),false,needed.has(key)?null:old)
        if(geo!==old||geo.userData.key!==key){
          if(geo!==old)this.plotsChanged=true
          model.geometry=geo
          this.shadowDirty=this.refDirty=true
        }
      }
      this.prunePlots()
      return
    }
    this.rev=town.rev
    this.growthRev=town.growthRev
    this.stage=stage
    for(const item of this.items.children)item.getObjectByName('堆料')?.geometry.dispose()
    this.items.clear()
    this.land.sync(town)
    if(this.road){
      this.group.remove(this.road)
      this.road.geometry.dispose()
    }
    const road=this.road=paving(town,this.paint.mat)
    this.group.add(road)
    this.models=new Map()
    this.wheels=[]
    for(const b of town.s.buildings) {
      if(this.hiddenLots?.has(b.id)||!b.left&&['road','dirt'].includes(b.type))continue
      const rotating=b.type==='wheel'&&!b.left
      const o=new T.Mesh(this.geo(b,b.type==='orchard'?town.now.season+1:stage,rotating),this.paint.mat)
      if(rotating) {
        if(!this.rotor){const m=new Brush();wheelRotor(m,town.s.map);this.rotor=m.geo()}
        const r=new T.Mesh(this.rotor,this.paint.mat)
        r.userData={id:b.id,static:true}
        r.position.set(0,.624,.861)
        r.receiveShadow=true
        this.wheels.push(r)
        o.add(r)
      }
      const mid=bounds(b)
      o.position.set(mid.x,0,mid.z)
      o.rotation.y=b.rot*PI/2
      fitLot(o,b)
      o.castShadow=o.receiveShadow=true
      o.userData={id:b.id,static:true}
      if(b.type==='yard'&&!b.left)syncYard(o,b)
      o.name=BOOK[b.type].name
      this.models.set(b.id,o)
      this.items.add(o)
    }
    this.plotsChanged=true
    this.prunePlots()
    const {lights,smoke}=emitters(this.models)
    if(this.festivalDecor){
      this.group.remove(this.festivalDecor)
      this.festivalDecor.geometry.dispose()
      this.festivalDecor=null
    }
    this.gala=gala
    if(gala){
      const decor=streets(town,this.hiddenLots)
      this.festivalDecor=decor.mesh(this.paint.mat,false)
      this.festivalDecor.name='迎春灯彩'
      this.group.add(this.festivalDecor)
      lights.push(...decor.lights)
    }
    this.paint.shade(town,lights,this.hiddenLots)
    this.air.rebuild(lights,smoke)
    this.shadowDirty=this.refDirty=true
  }
  applySettings() {
    const q=this.settings.quality??2
    if(this.quality!==q||!this.reflect){
      this.quality=q
      const n=[1024,2048,3072][q]
      if(this.sun.shadow.mapSize.x!==n){
        this.sun.shadow.mapSize.set(n,n)
        this.sun.shadow.map?.dispose()
        this.sun.shadow.map=null
      }
      this.paint.water.uniforms.quality.value=q===0?0:1
    }
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,[1,1.3,1.75][q]))
    this.resize()
    this.lastLight=''
    this.shadowDirty=true
  }
  resize() {
    this.w=window.innerWidth;this.h=window.innerHeight
    this.renderer.setSize(this.w,this.h,false)
    this.aspect=this.w/this.h
    this.unit=Math.min(this.w/19,this.h/13.6)
    if(this.reflect)this.reflect.dispose()
    const scale=[.2,.34,.49][this.quality]
    this.reflect=new T.WebGLRenderTarget(Math.max(32,round(this.w*scale)),Math.max(32,round(this.h*scale)))
    this.paint.water.uniforms.mirror.value=this.reflect.texture
    this.camDirty=this.refDirty=true
    this.updateCam(1)
  }
  home(){
    const hall=this.town.hall
    Object.assign(this.goal,origin(),{x:hall.x+1.8,z:hall.z+2.8})
  }
  center(x,z){this.goal.x=clamp(x,.1,SIZE-.1);this.goal.z=clamp(z,.1,SIZE-.1)}
  pan(dx,dy) {
    const f=this.focus
    const a=dx/this.ppu,b=dy/(this.ppu*sin(f.pitch))
    this.center(this.goal.x+cos(f.yaw)*a+sin(f.yaw)*b,this.goal.z-sin(f.yaw)*a+cos(f.yaw)*b)
  }
  zoom(factor,pointer) {
    const cur=this.goal.zoom,next=clamp(cur*factor,.39,3.16)
    this.goal.zoom=next
    if(pointer)this.pan((pointer.x-this.w/2)*(1-cur/next),(pointer.y-this.h/2)*(1-cur/next))
  }
  startWalk(mode,court){
    const pos=arrival(this.town,this.focus,court)
    if(!pos)return false
    this.walk=new Stroll(this,pos,mode)
    this.camDirty=true
    this.updateCam(0)
    return true
  }
  updateCam(dt) {
    if(this.walk){
      if(this.camDirty){
        this.paint.uni.nearRidge.value.set(0,0,0)
        this.camera.aspect=this.aspect
        this.camera.updateProjectionMatrix()
        this.ppu=this.h/7
        this.span=this.w/this.ppu
        this.camDirty=false
      }
      this.updateShadow(13)
      return true
    }
    const a=this.focus,b=this.goal
    b.pitch=clamp(b.pitch,.366,1.395)
    b.zoom=clamp(b.zoom,.39,3.16)
    b.x=clamp(b.x,0,SIZE); b.z=clamp(b.z,0,SIZE)
    let dirty=this.camDirty
    for(const k of Object.keys(origin())) {
      if(b[k]===a[k])continue
      dirty=true
      a[k]=mix(a[k],b[k],1-Math.exp(-dt*16))
      if(Math.abs(b[k]-a[k])<.00012)a[k]=b[k]
    }
    if(!dirty)return false
    this.camDirty=false
    // At the shallowest pitch the near plane must still clear the foreground ridge.
    const c=this.camera,L=184,cp=cos(a.pitch)
    this.paint.uni.nearRidge.value.set(sin(a.yaw),cos(a.yaw),.694*smooth(.98,.366,a.pitch))
    this.ppu=Math.max(this.unit*a.zoom,this.w/90,this.h/64)
    this.span=this.w/this.ppu
    c.left=-this.span/2;c.right=this.span/2
    c.top=c.right/this.aspect;c.bottom=-c.top
    this.target.set(a.x,.207,a.z)
    c.position.set(sin(a.yaw)*cp*L,sin(a.pitch)*L,cos(a.yaw)*cp*L).add(this.target)
    c.up.copy(UP)
    c.lookAt(this.target)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    this.refDirty=true
    this.updateShadow(clamp(Math.max(this.span,this.span/this.aspect)*.886,13,43))
    return true
  }
  updateShadow(range){
    const a=this.focus
    if(!this.shadowArea||Math.hypot(a.x-this.shadowArea.x,a.z-this.shadowArea.z)>range*.21||Math.abs(range-this.shadowArea.range)>range*.25) {
      this.shadowArea={x:a.x,z:a.z,range}
      const s=this.sun.shadow.camera
      s.left=s.bottom=-range;s.top=s.right=range
      s.updateProjectionMatrix()
      this.sun.position.set(a.x-23,35,a.z+19)
      this.sun.target.position.set(a.x,0,a.z)
      this.shadowDirty=true
    }
  }
  project(x,y,z) {
    const v=this.camPos.set(x,y,z).project(this.camera)
    return {x:(v.x+1)*.5*this.w,y:(1-v.y)*.5*this.h,visible:v.z>-1&&v.z<1}
  }
  ground(x,y) {
    const f=this.focus,px=(x-this.w/2)/this.ppu,pz=((y-this.h/2)/this.ppu-.207*cos(f.pitch))/sin(f.pitch)
    return {x:f.x+cos(f.yaw)*px+sin(f.yaw)*pz,z:f.z-sin(f.yaw)*px+cos(f.yaw)*pz}
  }
  pick(x,y) {
    const ndc={x:x/this.w*2-1,y:1-y/this.h*2}
    this.ray.setFromCamera(ndc,this.camera)
    const hit=this.ray.intersectObjects(this.items.children,true)
    if(hit.length)return this.town.get(hit[0].object.userData.id)
    const p=this.ground(x,y)
    return this.town.at(floor(p.x),floor(p.z))
  }
  ghost(preview,active,move) {
    this.paint.uni.survey.value=active?1:0
    if(!preview) {
      if(this.planning)this.planning.visible=false
      return
    }
    if(!this.planning){
      const m=new T.MeshLambertMaterial({side:T.DoubleSide,transparent:true,opacity:.73,vertexColors:true})
      m.forceSinglePass=true
      this.planning=new T.Mesh(undefined,m)
      this.planning.geometry.dispose()
      this.planning.renderOrder=4
      this.scene.add(this.planning)
    }
    if(isPlot(preview.b.type)&&(preview.b.w>8||preview.b.d>8)){this.planning.visible=false;return}
    const b=preview.b,o=this.planning,c=bounds(b)
    const old=move?this.town.get(move):null
    o.visible=true
    const spec={...b,style:old?.style??b.style,lv:old?.lv||b.lv||1,id:old?.id||this.town.s.next}
    if(isPlot(b.type)){
      const stage=b.type==='orchard'?this.town.now.season+1:this.stage
      const key=buildingKey(spec,stage,this.town.s.map)
      if(key!==this.previewKey){
        this.previewField?.dispose()
        this.previewKey=key
        this.previewField=makeBuilding(spec,stage,false,this.town.s.map).geo()
      }
      o.geometry=this.previewField
    }else o.geometry=this.geo(spec,this.stage)
    o.material.color.setHex(preview.ok||preview.msg.includes('坡度')?0xc8ffcd:0xff937c)
    o.material.emissive.setHex(preview.ok?0x194830:0x8a1c0e)
    o.material.opacity=preview.msg.includes('坡度')?.16:preview.ok?.78:.58
    o.position.set(c.x,.047,c.z)
    o.rotation.y=b.rot*PI/2
    fitLot(o,spec)
  }
  light() {
    const town=this.town,u=this.paint.uni,weather=town.weather
    const cycle=this.settings.cycles&&this.photo==='auto'
    const [seconds,length]=nightPhase(town.now,town.s.day,this.fraction)
    const darkness=cycle?smooth(-4,0,seconds)*smooth(length+4,length,seconds):0
    const night=this.photo==='night'?1:darkness
    const dusk=this.photo==='sunset'?1:sin(darkness*PI)
    const s=town.now.season
    const coast=town.world.coast,dry=town.world.desert,dust=dustAmount(weather)
    const rain=rainAmount(weather)>0,mist=weather==='mist'||weather==='blizzard'||weather==='seaMist'||dust>.6
    const storm=weather==='typhoon'
    const day=(town.now.doy+this.fraction)*96/360
    const thaw=town.s.day<30||town.region?0:smooth(72,80,day)+smooth(2,0,day)
    u.spring.value=smooth(18,29,day)*(1-thaw)
    u.autumn.value=smooth(43,60,day)*smooth(79,69,day)
    u.leafFall.value=town.s.day<30?0:smooth(71,77,day)+smooth(8,0,day)
    if(town.region){
      u.autumn.value*=dry?.48:.09
      u.leafFall.value*=dry?.67:0
    }
    const key=[weather,s,this.gala,round(thaw*120),round(dusk*80),round(night*80)].join('.')
    if(this.lastLight===key)return
    this.lastLight=key
    this.refDirty=true
    u.winter.value=thaw*(weather==='blizzard'?1.17:1)
    u.sunset.value=dusk
    u.night.value=night
    u.gala.value=this.gala?1:0
    u.gust.value=storm?1:coast?.26:dust
    u.arid.value=weather==='heatwave'?1:0
    const fog=this.scene.fog,c=this.scene.background
    const tone=(color,day,dawn,evening)=>color.setHex(day).lerp(new T.Color(dawn),dusk).lerp(new T.Color(evening),night)
    tone(c,mist?0xdde1d8:s===3?0xc0d7e2:rain?0xb6c8c8:0xbcdad8,0xf6bb86,0x233854)
    if(s===0&&thaw)c.lerp(new T.Color(0xc0d7e2),thaw*(1-night))
    if(this.gala)tone(c,0xf7d2ab,0xe8926c,0x582a3c)
    if(coast)tone(c,mist?0xcddfdd:storm?0x90a9b1:rain?0xb3c9ce:0xa7dfe9,0xf9b37e,0x213854)
    if(dry)tone(c,dust>.6?0xe0a36c:dust?0xf7c58c:rain?0xd0c7bb:weather==='coldNight'?0xc5cedc:0xffdfb0,0xff9b69,0x40334a)
    fog.color.copy(c)
    fog.near=this.walk?(mist?5:rain?9:15):(mist?186:rain?189:193)
    fog.far=this.walk?(mist?24:rain?39:64):(mist?211:rain?217:228)
    if(mist&&town.region){
      fog.near=this.walk?2:180
      fog.far=this.walk?17:205
    }
    u.air.value.copy(c).convertLinearToSRGB()
    u.farFog.value.set(fog.near,fog.far)
    this.sun.intensity=mix(mix(rain?1.036:mist?1.59:s===3?1.872:2.89,2.985,dusk),.74,night)
    tone(this.sun.color,rain?0xe6edfd:0xffedce,0xffac59,0x81b8ff)
    this.sky.intensity=mix(mix(rain?2.327:s===3?1.89:1.823,1.49,dusk),.73,night)
    tone(this.sky.color,0xe3f0ff,0xffd0d0,0x749bdc)
    tone(this.sky.groundColor,0xffdfbf,0xe59984,0x7996ca)
    if(dry){
      tone(this.sun.color,dust?0xffc176:weather==='coldNight'?0xe8eeff:0xffe4b2,0xffa059,0x97b8fc)
      tone(this.sky.color,dust?0xffd29d:0xe3f0ff,0xffbc8f,0x829cec)
      tone(this.sky.groundColor,0xffc490,0xe99968,0xb48172)
    }else if(coast){
      tone(this.sun.color,rain?0xd2e4ff:0xfff2d6,0xffb15c,0x89bbff)
      tone(this.sky.groundColor,0xffefcb,0xdca989,0x7a9aae)
    }
    if(this.gala&&!town.region){
      tone(this.sun.color,0xffdbb4,0xff955b,0xff977a)
      tone(this.sky.color,0xffebd6,0xffbda2,0x9b85b3)
      tone(this.sky.groundColor,0xffbe97,0xeb7a5f,0xa44445)
    }
  }
  reflectScene() {
    this.refDirty=false
    if(!this.quality)return
    const r=this.renderer,cam=this.mirrorCamera
    cam.copy(this.camera)
    cam.position.y=SEA*2-this.camera.position.y
    cam.up.set(0,-1,0)
    cam.lookAt(this.target.x,SEA*2-this.target.y,this.target.z)
    cam.updateMatrixWorld()
    this.paint.water.uniforms.mirrorVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    this.paint.uni.mirroring.value=1
    this.river.visible=false
    const preview=this.planning?.visible
    if(preview)this.planning.visible=false
    r.setRenderTarget(this.reflect)
    r.render(this.scene,cam)
    r.setRenderTarget(null)
    this.paint.uni.mirroring.value=0
    this.river.visible=true
    if(preview)this.planning.visible=true
  }
  render(dt) {
    this.time+=dt
    this.sync()
    if(this.camDirty)this.updateCam(dt)
    this.light()
    this.life.update(dt,this.speed)
    for(const o of this.wheels)o.rotation.z=this.life.elapsed*.655
    this.air.tick()
    this.paint.uni.clock.value=this.time
    this.renderer.shadowMap.needsUpdate=this.shadowDirty
    this.shadowDirty=false
    if(this.quality&&(this.refDirty||this.time>=this.nextMirror||!this.nextMirror)){
      this.reflectScene()
      this.nextMirror=this.time+(this.quality===2?1/30:1/18)
    }
    this.renderer.render(this.scene,this.camera)
  }
}
