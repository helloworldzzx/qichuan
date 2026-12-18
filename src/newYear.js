import {Points,Group,BufferGeometry,Float32BufferAttribute,Color,ShaderMaterial,PlaneGeometry,
  MeshBasicMaterial,InstancedMesh,DoubleSide,Object3D} from 'three'
import {hash,clamp} from './world.js'
import {springFestival} from './springFestival.js'
import {fireworkSites,casework,occupied} from './fireworkBoxes.js'
import {firework,swatches} from './fireworks.js'
import {Firelight} from './firelight.js'

function puffs(){
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(new Float32Array(42*3),3))
  g.setAttribute('age',new Float32BufferAttribute(new Float32Array(42),1))
  const p=new Points(g,new ShaderMaterial({
    uniforms:{scale:{value:60}},transparent:true,depthWrite:false,
    vertexShader:`
      attribute float age;
      varying float progress;
      uniform float scale;
      void main(){
        progress=age;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        float projected=projectionMatrix[3][3]<.5?clamp(4.6/max(.1,gl_Position.w),.035,1.47):1.;
        gl_PointSize=scale*(.13+.78*age)*projected;
      }`,
    fragmentShader:`
      varying float progress;
      void main(){
        float r=length(gl_PointCoord-.5);
        float alpha=(1.-smoothstep(.09,.49,r))*(1.-progress)*.33;
        vec3 c=mix(vec3(1.,.68,.32),vec3(.7,.61,.53),smoothstep(.02,.16,progress));
        gl_FragColor=vec4(c,alpha);
        #include <colorspace_fragment>
      }`
  }))
  p.frustumCulled=false
  return p
}

export class NewYear{
  constructor(scene){
    this.root=new Group()
    scene.add(this.root)
    this.field=new Firelight(this.root)
    this.lines=this.field.lines
    this.smoke=puffs()
    this.paper=new InstancedMesh(new PlaneGeometry(.056,.031),new MeshBasicMaterial({side:DoubleSide}),120)
    this.paper.frustumCulled=false
    for(let i=0;i<120;i++)this.paper.setColorAt(i,new Color([0xaf1510,0xff381c,0xffc34d,0xe62917][i%4]))
    this.obj=new Object3D()
    this.root.add(this.paper,this.smoke)
    this.palette=[swatches.coral,swatches.gold]
    this.salvo=[]
  }
  update(v,music){
    const t=v.town
    const {bloomAt,bloomTint}=v.paint.uni
    bloomAt.value.w=0
    this.root.visible=springFestival(t)&&v.settings.effects
    if(!this.root.visible){if(this.town)music.hush();this.town=null;return}
    const a=t.hall,night=v.paint.uni.night.value
    const celebrated=t.s.holiday===Math.floor(t.s.day/15)
    const playing=v.speed>0&&!t.s.ended
    const cx=a.x+a.w/2,cz=a.z+a.d/2
    const volume=playing?clamp(1.32-Math.hypot(v.focus.x-cx,v.focus.z-cz)/21):0
    if(this.town!==t||this.celebrated!==celebrated||this.year!==t.now.year){
      this.town=t;this.celebrated=celebrated;this.year=t.now.year
      this.start=v.time;this.chime=-1;this.ids=[]
    }
    const time=v.time-this.start
    this.root.position.set(cx,0,cz)
    this.root.rotation.y=a.rot*Math.PI/2
    const field=this.field
    field.begin(v)
    const stroke=(x,y,z,dx,dy,dz,c,f)=>{
      field.line(x,y,z,x+dx,y+dy,z+dz,c,f*.411,f*.026)
      field.glow(x,y,z,c,f*.548,7)
    }
    const full=celebrated||t.now.day<=3
    const dark=night>.38
    if(!playing)music.hush()
    else if(!dark)music.hush('bloom')
    // Keep the fireworks in world space. Front gates in every neighbourhood
    // get their own firing rhythm, so turning the camera also changes the sound.
    if(this.map!==t||this.rev!==t.rev||this.hiddenLots!==v.hiddenLots||
      this.serial!==t.serial&&this.gates.some(g=>g.active!==occupied(t,g.home))){
      this.map=t;this.rev=t.rev;this.hiddenLots=v.hiddenLots
      const {boxes,gates}=fireworkSites(t,v.hiddenLots)
      this.gates=gates
      this.boxes=boxes
      if(this.cases){
        this.root.remove(this.cases)
        for(const mesh of this.cases.children){mesh.dispose();mesh.geometry.dispose()}
      }
      this.cases=casework(boxes,v.paint.mat)
      this.root.add(this.cases)
    }
    this.serial=t.serial
    const {focus}=v,cs=Math.cos(focus.yaw),sn=Math.sin(focus.yaw)
    const direction=(x,z)=>clamp(((x-focus.x)*cs-(z-focus.z)*sn)/9,-.88,.88)
    const halfWidth=v.span*.5,halfHeight=halfWidth/v.aspect
    const tilt=Math.sin(focus.pitch),rise=9*Math.cos(focus.pitch)
    const salvo=this.salvo
    salvo.length=0
    let visible=0
    // Account for the height of a shell as well as the location of the
    // launcher. A street just below the screen can still light up the sky.
    const shell=(b,clock,period,gain)=>{
      if(!dark)return
      const dx=b.x-focus.x,dz=b.z-focus.z,dist=Math.hypot(dx,dz)
      const u=dx*cs-dz*sn,w=(dx*sn+dz*cs)*tilt
      if(v.walk?dist>50:Math.abs(u)>halfWidth+6||w< -halfHeight-6||w>halfHeight+rise+6)return
      visible++
      const id=Math.floor(clock/period),age=clock-id*period
      if(age>4.36)return
      b.dist=dist;b.age=age;b.round=id;b.volume=gain
      salvo.push(b)
    }
    this.skyCount=0;this.gateCount=0
    this.childCount=0
    // A single soft, local wash lights roofs, faces and water beneath
    // the nearest burst. It follows the projectile, not the box.
    let brightness=0
    const draw=(b,stride)=>{
      const {round:id,age,volume:level}=b,pan=direction(b.x,b.z)
      if(b.shot?.id!==id)b.shot=firework(b,id)
      const q=b.shot,burst=age-q.flight
      if(burst>q.duration)return
      field.draw(q,age,stride)
      if(burst<0)return
      this.skyCount++
      for(const f of q.flashes){
        const u=burst-f.at
        if(u<0||u>1)continue
        if(f.at>0)this.childCount++
        const flash=.273*f.power*night*clamp(1-u/.625)**2
        if(!flash)continue
        const c=Math.cos(this.root.rotation.y),s=Math.sin(this.root.rotation.y)
        const x=cx+c*f.x+s*f.z,z=cz+c*f.z-s*f.x
        const power=flash/(1+.029*((v.focus.x-x)**2+(v.focus.z-z)**2))
        if(power>brightness){
          brightness=power
          bloomAt.value.set(x,f.y,z,flash)
          bloomTint.value.fromArray(f.color)
        }
      }
      if(this.ids[b.slot]!==id&&level&&burst<.37){
        this.ids[b.slot]=id
        music.burst('bloom',level,pan,q.flashes.length>1)
      }
      if(q.flashes.length>1&&burst>.526&&burst<.83&&level&&b.relay!==id){
        b.relay=id
        music.burst('bloom',level*.28,clamp(pan+q.vx*.09,-.9,.9))
      }
    }
    const main=full?5.44:6.87
    for(const b of this.boxes)if(!b.isGate)shell(b,time+b.slot*main/6,main,volume*.65)
    for(const gate of this.gates){
      if(!gate.active)continue
      const {x,z,lx,lz,id,angle}=gate
      const dist=Math.hypot(x-v.focus.x,z-v.focus.z)
      if(dark){
        const period=((full?5.68:7.22)+gate.phase*.7)*(gate.tier?1.07:1)
        const clock=time+(1+gate.phase)*period
        for(const b of gate.shots){
          const level=playing?clamp(1.17-Math.hypot(b.x-focus.x,b.z-focus.z)/19):0
          shell(b,clock-b.delay,period,level*(.47+b.size*.062))
        }
      }
      if(dist>Math.max(v.span*.84,halfHeight/tilt,23))continue
      const pan=direction(x,z),level=playing?clamp(1.17-dist/19):0
      const interval=full?14:19,clock=time+hash(id,791)*interval
      const round=Math.floor(clock/interval),age=clock-round*interval
      if(age<4.28&&field.n+246<field.l.position.count){
        this.gateCount++
        if(gate.fired!==round&&level&&age<.7){
          gate.fired=round
          music.burst('cracks',level*.62,pan)
        }
        const xx=lx+.384*Math.cos(angle),zz=lz-.384*Math.sin(angle)
        for(let i=0;i<36;i++){
          const f=(age*3.62+hash(i,id))%1,theta=i*2.4
          const rr=f*(.18+.36*hash(id,i))
          stroke(xx+rr*Math.cos(theta),.196+.33*age/4+.81*f*(1-f),zz+rr*Math.sin(theta),
            -.084*Math.cos(theta),-.066+.12*f,-.084*Math.sin(theta),this.palette[i%2],4.1*(1-f))
        }
      }
    }
    // Preserve local detail and let distant fireworks share the same
    // bounded buffers, even when the player zooms out over many streets.
    const stride=Math.max(1,Math.ceil((visible-4)/13))
    if(stride>1)salvo.sort((a,b)=>a.dist-b.dist)
    for(let i=0;i<salvo.length;i++)draw(salvo[i],i<4?1:stride)
    // Sparks follow the two strings. The torn red paper stays on the street
    // after the smoke has thinned. One field recording accompanies each round.
    const interval=full?12:17,cycle=Math.floor(time/interval),age=time-cycle*interval
    if(volume&&music.options.sound&&music.options.ambience&&music.ctx&&this.chime!==cycle&&age<1.8){
      this.chime=cycle
      music.burst('cracks',volume,direction(cx,cz))
    }
    const active=4.67,source=s=>.39+.895*clamp((age-(s>0?.38:0))/active)
    if(age<active+.4){
      for(let i=0;i<82;i++){
        const s=i%2?1:-1
        if(s===1&&age<.38)continue
        const p=(age*3.55+hash(i,cycle))%1,r=p*(.16+.48*hash(i,7)),dir=i*2.4+cycle
        const x=s*.796+r*Math.cos(dir),y=source(s)+.94*p*(1-p)-.54*p*p
        stroke(x,Math.max(.08,y),1.62+r*Math.sin(dir),-.07*Math.cos(dir),.076*p-.02,-.07*Math.sin(dir),this.palette[i%5?1:0],4*(1-p))
      }
    }
    const cloud=this.smoke.geometry.attributes
    let count=0
    for(let i=0;i<42;i++){
      const s=i%2?1:-1,p=(age*.61+hash(i,44))%1
      if(age-p/.61<0||age-p/.61>active+.26)continue
      cloud.position.setXYZ(count,s*.796+.75*p*(hash(i,34)-.22),source(s)+1.27*p,1.62+p*hash(i,5))
      cloud.age.setX(count++,p)
    }
    this.smoke.material.uniforms.scale.value=v.ppu*v.renderer.getPixelRatio()
    this.smoke.geometry.setDrawRange(0,count)
    cloud.position.needsUpdate=cloud.age.needsUpdate=true
    const o=this.obj
    this.paper.count=0
    for(let j=0;j<120;j++){
      const dt=age-hash(j,cycle,82)*active
      if(dt<0)continue
      const f=clamp(dt*1.13),angle=hash(j,21)*Math.PI*2,s=j%2?1:-1
      const spread=(.18+hash(j,67)*.76)*Math.sin(f*1.57)
      o.position.set(.796*s+Math.sin(angle)*spread,.082+(1-f)*(.83+f*1.02),1.68+spread*(.36+Math.cos(angle)*.63))
      o.rotation.set(1.57+(1-f)*angle*3,(1-f)*7,angle+f*6)
      o.updateMatrix()
      this.paper.setMatrixAt(this.paper.count++,o.matrix)
    }
    this.paper.instanceMatrix.needsUpdate=true
    field.end()
  }
}
