import * as T from 'three'
import {clamp, SIZE} from './world.js'
import {walkable,canStride,laneGuide} from './footways.js'
import {streetHeight} from './life.js'
import {traveller} from './folk.js'

const {sin,cos,atan2,hypot,PI}=Math
const paved=b=>b&&!b.left&&['road','dirt','bridge'].includes(b.type)
const near=(from,to,rate,dt)=>from+(to-from)*(1-Math.exp(-rate*dt))

// Start on the nearest street and look along it, even if the map was centred
// on a roof or on the river. In the countryside, prefer a nearby clearing.
export function arrival(t,where,court){
  if(court?.merged&&!court.left&&['court','house'].includes(court.type)){
    const yaw=court.rot*PI/2
    for(const offset of [1.67,1.2,.76,.42,.18,-.19,-.44]){
      const x=court.x+court.w/2+sin(yaw)*(court.w/2+offset)
      const z=court.z+court.d/2+cos(yaw)*(court.d/2+offset)
      let clear=true
      for(let a=0;a<=offset+.45;a+=.04)if(!walkable(t,x-a*sin(yaw),z-a*cos(yaw))){clear=false;break}
      if(clear)return {x,z,yaw}
    }
  }
  let pos,best=Infinity
  for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++){
    const X=x+.5,Z=z+.5,dist=(X-where.x)**2+(Z-where.z)**2
    if(dist>=best)continue
    const score=dist+(paved(t.at(x,z))?0:20)
    if(score<best&&walkable(t,X,Z)){pos={x:X,z:Z};best=score}
  }
  if(!pos)return
  let longest=-1
  for(const yaw of [-PI*.5,0,PI*.5,PI]){
    const dx=-sin(yaw),dz=-cos(yaw)
    let length=0
    for(let i=-5;i<=16;i++){
      const d=i*.47,x=pos.x+d*dx,z=pos.z+d*dz
      if(!walkable(t,x,z)){if(i<0){length=0;continue}break}
      length+=(i<0?.43:1)*(paved(t.at(Math.floor(x),Math.floor(z)))?1.5:1)
    }
    if(length>longest){longest=length;pos.yaw=yaw}
  }
  return pos
}

export function stride(t,p,dx,dz){
  const steps=Math.ceil(hypot(dx,dz)/.032)
  if(!steps)return 0
  const x=p.x,z=p.z
  dx/=steps;dz/=steps
  for(let i=0;i<steps;i++){
    if(dx&&canStride(t,p.x,p.z,p.x+dx,p.z))p.x+=dx
    else if(Math.abs(dx)>Math.abs(dz)){
      const shift=laneGuide(t,p.x+Math.sign(dx)*.18,p.z,false)
      const next=p.z+clamp(shift,-Math.abs(dx),Math.abs(dx))
      if(shift&&canStride(t,p.x,p.z,p.x,next))p.z=next
    }
    if(dz&&canStride(t,p.x,p.z,p.x,p.z+dz))p.z+=dz
    else if(Math.abs(dz)>Math.abs(dx)){
      const shift=laneGuide(t,p.x,p.z+Math.sign(dz)*.18,true)
      const next=p.x+clamp(shift,-Math.abs(dz),Math.abs(dz))
      if(shift&&canStride(t,p.x,p.z,next,p.z))p.x=next
    }
  }
  return hypot(p.x-x,p.z-z)
}

export class Stroll {
  constructor(v,pos,mode){
    this.v=v
    this.map={focus:v.focus,camera:v.camera,mirrorCamera:v.mirrorCamera}
    v.focus={...v.focus,zoom:2.7}
    v.camera=new T.PerspectiveCamera(63,v.aspect,.014,170)
    v.mirrorCamera=v.camera.clone()
    if(!v.visitor){
      v.visitor=traveller(v.paint.mat)
      v.dome=sky(v.paint.uni)
      // The scene shadow map is cached between camera movements. A separate
      // contact patch follows the traveller's feet even while the map is paused.
      v.footShade=new T.Mesh(new T.PlaneGeometry(.38,.38),new T.ShaderMaterial({
        transparent:true,depthWrite:false,
        vertexShader:`varying vec2 st;
          void main(){st=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec2 st;
          void main(){gl_FragColor=vec4(.097,.065,.044,.34*(1.-smoothstep(.006,.248,dot(st,st))));}`
      }))
      v.scene.add(v.visitor,v.dome,v.footShade)
    }
    this.axis=new T.Vector3(0,0,1)
    this.up=new T.Vector3()
    v.dome.visible=true
    v.lastLight=''
    this.distance=1.32
    this.setMode(mode)
    this.place(pos)
  }
  setMode(mode){
    this.mode=mode===1?1:2
    this.pitch=this.mode===1?.036:.232
  }
  place(pos){
    if(!pos)return
    Object.assign(this,pos)
    this.heading=this.yaw+PI
    this.feet=streetHeight(this.v.town,this.x,this.z)
    this.gap=this.distance
    this.pace=this.phase=0
    this.tick(0,new Set())
  }
  recall(){
    const t=this.v.town,h=t.hall
    this.place(arrival(t,{x:h.x+h.w/2,z:h.z+h.d+.5}))
  }
  look(dx,dy){
    this.yaw-=dx*.0046
    this.pitch=clamp(this.pitch+dy*.0037,this.mode===1?-1.22:-.62,1.19)
  }
  zoom(direction){
    if(this.mode===2)this.distance=clamp(this.distance+Math.sign(direction)*.155,.68,3.15)
  }
  // Horizontal distance to the sight line from the lens to the traveller.
  // Allow more clearance at the lens, where even a small sleeve fills the frame.
  clearance(x,z){
    const c=this.v.camera.position,dx=this.x-c.x,dz=this.z-c.z
    const f=clamp(((x-c.x)*dx+(z-c.z)*dz)/(dx*dx+dz*dz+.0001))
    return hypot(x-c.x-f*dx,z-c.z-f*dz)-(1-f)*.159
  }
  tick(dt,keys,pad){
    const v=this.v,t=v.town
    const key=(...codes)=>codes.some(k=>keys.has(k))?1:0
    this.yaw+=(key('KeyQ')-key('KeyE'))*dt*1.87
    const x=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+(pad?.x||0)
    const z=key('KeyS','ArrowDown')-key('KeyW','ArrowUp')+(pad?.z||0)
    const fast=key('ShiftLeft','ShiftRight')||pad?.fast
    const speed=(fast?2.54:1.32)*dt/Math.max(1,hypot(x,z))
    const c=cos(this.yaw),s=sin(this.yaw)
    const ax=this.x,az=this.z
    const moved=stride(t,this,(x*c+z*s)*speed,(z*c-x*s)*speed)
    if(moved>.0001){
      const turn=atan2(this.x-ax,this.z-az)-this.heading
      this.heading=near(this.heading,this.heading+atan2(sin(turn),cos(turn)),21,dt)
      this.phase+=moved*(fast?10.8:13)
    }
    this.pace=near(this.pace,moved>.0001?(fast?1:.76):0,15,dt)
    this.feet=near(this.feet,streetHeight(t,this.x,this.z),36,dt)
    // Shorten the boom before it reaches walls, trees, banks or a bridge parapet.
    // Extend it gradually when the route behind the traveller is clear again.
    let room=this.distance,cp=cos(this.pitch)
    if(this.mode===2)for(let d=.04;d<room+.04;d+=.04){
      if(!walkable(t,this.x+s*cp*d,this.z+c*cp*d)){
        room=Math.max(0,d-.073);break
      }
    }
    this.gap=Math.min(room,near(this.gap,room,10,dt))
    const gap=this.mode===1?0:this.gap
    const player=v.visitor
    player.visible=v.footShade.visible=gap>.32
    if(player.visible){
      const {x,z}=this
      const dx=streetHeight(t,x-.04,z)-streetHeight(t,x+.04,z)
      const dz=streetHeight(t,x,z-.04)-streetHeight(t,x,z+.04)
      v.footShade.position.set(x,streetHeight(t,x,z)+.004,z)
      v.footShade.quaternion.setFromUnitVectors(this.axis,this.up.set(dx,.08,dz).normalize())
    }
    player.position.set(this.x,this.feet+.004+Math.abs(sin(this.phase))*.012*this.pace,this.z)
    player.rotation.y=this.heading
    player.pose(this.phase,this.pace)
    const eye=this.feet+(player.visible?.332:.414)+.0035*this.pace*sin(2*this.phase)
    const y=Math.max(this.feet+.104,eye+gap*sin(this.pitch))
    const cam=v.camera
    cam.position.set(this.x+s*cp*gap,y,this.z+c*cp*gap)
    v.target.set(this.x-s*cp,eye-sin(this.pitch),this.z-c*cp)
    cam.lookAt(v.target)
    cam.updateMatrixWorld()
    v.dome.position.copy(cam.position)
    Object.assign(v.focus,{x:this.x,z:this.z,pitch:this.pitch,yaw:this.yaw})
    v.refDirty=true
  }
  stop(){
    const v=this.v
    v.visitor.visible=v.footShade.visible=v.dome.visible=false
    Object.assign(v,this.map)
    v.walk=null
    v.lastLight=''
    v.camDirty=v.shadowDirty=v.refDirty=true
    v.updateCam(0)
  }
}

// Haze at the horizon matches the landscape fog. The sky is also visible in
// the river's reflection, without moving with the direction of the camera.
function sky(uniforms){
  const material=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 air;
      uniform float clock,sunset,night,zone,gust,arid;
      uniform vec2 farFog;
      float h(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        a+=dot(a,a.yxz+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float mist(vec2 p){
        vec2 f=fract(p),q=floor(p);
        f=f*f*(3.-2.*f);
        return mix(mix(h(q),h(q+vec2(1.,0.)),f.x),mix(h(q+vec2(0.,1.)),h(q+1.),f.x),f.y);
      }
      void main(){
        vec3 v=normalize(ray);
        float day=1.-night,clear=smoothstep(23.,64.,farFog.y);
        float k=smoothstep(-.02,.73,v.y);
        vec3 blue=mix(mix(vec3(.39,.68,.81),vec3(.44,.49,.66),sunset),vec3(.034,.063,.147),night);
        if(zone==1.)blue=mix(blue,vec3(.14,.51,.84),(1.-night)*(1.-sunset)*.37);
        if(zone==2.)blue=mix(blue,air,(.32*arid+.66*gust)*(1.-night));
        vec3 col=mix(air,blue,sqrt(k)*(.26+.74*clear));
        vec2 p=v.xz/max(.08,v.y+.06);
        vec2 star=p*88.;
        float dust=smoothstep(.985,1.,h(floor(star)))*(1.-smoothstep(.025,.157,length(fract(star)-.5)));
        col+=dust*night*clear*smoothstep(.05,.43,v.y);
        vec3 sun=normalize(vec3(-.66,mix(.77,.23,sunset),.74));
        float d=length(sun-v);
        vec3 tint=mix(vec3(1.,.963,.82),vec3(.83,.915,1.),night);
        col+=tint*(.074+.28*sunset+.03*day)*exp(-5.*d)*clear;
        col=mix(col,tint,(1.-smoothstep(.036,.04,d))*clear);
        p=p*vec2(1.32,2.45)+vec2(clock*(.012+.063*gust),0.);
        float cloud=.56*mist(p)+.26*mist(p*2.27)+.118*mist(p*4.7)+.062*mist(p*9.6);
        col=mix(col,mix(air,tint,.77),smoothstep(.53,.78,cloud)*smoothstep(.01,.36,v.y)*(.57-.495*night));
        gl_FragColor=vec4(col,1.);
      }`
  })
  const dome=new T.Mesh(new T.SphereGeometry(125,32,20),material)
  dome.renderOrder=-5
  return dome
}
