import {BufferGeometry,BufferAttribute,DynamicDrawUsage,LineSegments,Points,ShaderMaterial,AdditiveBlending} from 'three'
import {clamp,hash,smooth} from './world.js'
import {ascent,fragment,swatches} from './fireworks.js'

const {cream,gold,amber,silver}=swatches
const {sin,cos,max,min}=Math
const glsl=String.raw

// Two fixed-size dynamic buffers cover the entire town, regardless of the
// number of houses. Only rewritten vertices are transferred to the GPU.
function particles(maximum,point){
  const g=new BufferGeometry()
  const add=(name,n)=>g.setAttribute(name,new BufferAttribute(new Float32Array(maximum*n),n).setUsage(DynamicDrawUsage))
  add('position',3);add('light',4)
  if(point)add('diameter',1)
  const m=new ShaderMaterial({
    uniforms:{ratio:{value:1}},transparent:true,depthWrite:false,blending:AdditiveBlending,
    defines:point?{SPARK:1}:{},
    vertexShader:glsl`
      attribute vec4 light;
      varying vec4 tint;
      #ifdef SPARK
        uniform float ratio;
        attribute float diameter;
      #endif
      void main(){
        tint=light;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        #ifdef SPARK
          float nearScale=projectionMatrix[3][3]<.5?clamp(5./max(.2,gl_Position.w),.02,1.62):1.;
          gl_PointSize=clamp(diameter*ratio*nearScale,1.,184.);
        #endif
      }`,
    fragmentShader:glsl`
      varying vec4 tint;
      void main(){
        #ifdef SPARK
          vec2 p=gl_PointCoord*2.-1.;
          float d=dot(p,p);
          if(d>1.)discard;
          float core=exp(-d*112.);
          float haze=exp(-d*12.)*.355+exp(-d*4.)*.081;
          vec3 heat=tint.rgb+vec3(.31,.263,.143)*core;
          gl_FragColor=vec4(heat,clamp(tint.a*(core+haze),0.,1.));
        #else
          gl_FragColor=tint;
        #endif
      }`
  })
  const mesh=point?new Points(g,m):new LineSegments(g,m)
  mesh.frustumCulled=false
  return mesh
}
function upload(mesh,n){
  const g=mesh.geometry
  g.setDrawRange(0,n)
  for(const a of Object.values(g.attributes)){
    a.clearUpdateRanges()
    if(n){a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
  }
}

export class Firelight{
  constructor(root){
    this.lines=particles(34000,false)
    this.sparks=particles(14900,true)
    root.add(this.lines,this.sparks)
    this.l=this.lines.geometry.attributes
    this.p=this.sparks.geometry.attributes
    this.a={};this.b={};this.tint=[0,0,0]
  }
  begin(view){
    this.n=this.dots=0
    this.sparks.material.uniforms.ratio.value=view.renderer.getPixelRatio()*clamp(Math.sqrt(view.ppu/62),.5,1.69)
  }
  end(){
    upload(this.lines,this.n)
    upload(this.sparks,this.dots)
  }
  glow(x,y,z,c,power,size){
    if(power<.015||y<.024||this.dots>=this.p.position.count)return
    const i=this.dots++
    this.p.position.setXYZ(i,x,y,z)
    this.p.light.setXYZW(i,c[0],c[1],c[2],power)
    this.p.diameter.setX(i,size)
  }
  line(x,y,z,u,v,w,c,power,tail){
    if(this.n+2>this.l.position.count||power<.008||y<.029||v<.029)return
    const i=this.n
    this.l.position.setXYZ(i,x,y,z)
    this.l.position.setXYZ(i+1,u,v,w)
    this.l.light.setXYZW(i,c[0],c[1],c[2],power)
    this.l.light.setXYZW(i+1,c[0],c[1],c[2],tail)
    this.n+=2
  }
  fuse(q,age,stride){
    const {flight,seed}=q
    if(age>flight+.78)return
    let a=this.a,b=this.b
    const current=min(age,flight)
    ascent(q,current,a)
    if(age<flight){
      this.glow(a.x,a.y,a.z,cream,1.8,20)
      this.glow(a.x,a.y,a.z,gold,.42,43)
    }
    if(age<.32){
      this.glow(q.x,q.y,q.z,gold,1.45*(1-age/.32),37)
      for(let i=0;i<12;i++){
        const f=age/.32,v=i*2.4
        this.glow(q.x+cos(v)*f*.23,q.y+f*(1-f)*1.28,q.z+sin(v)*f*.23,amber,1.4*(1-f),7)
      }
    }
    const start=max(0,age-.672),n=Math.ceil((current-start)*41/stride)
    for(let j=0;j<n;j++){
      const time=current-(j+1)*(current-start)/n
      ascent(q,time,b)
      const u=(age-time)/.672,f=(1-u)*(1-u)
      this.line(a.x,a.y,a.z,b.x,b.y,b.z,u<.21?cream:gold,.984*f,.84*f)
      this.glow(b.x,b.y,b.z,gold,.5*f,11)
      ;[a,b]=[b,a]
    }
    // Persistent embers are born at fixed times on the actual flight arc.
    for(let i=0;i<74;i+=stride){
      const t=flight*(i+hash(i,3,seed))*.01351,life=.28+.48*hash(i,19,seed)
      const dt=age-t
      if(dt<0||dt>life)continue
      const p=ascent(q,t,a),d=dt*(.07+.34*hash(i,7,seed))
      const u=dt/life
      this.glow(p.x+cos(i*2.4)*d,p.y-.74*dt*dt,p.z+sin(i*2.4)*d,
        u<.32?cream:gold,(1-u)*(.87+.34*sin(i*31+age*24)),3.4+hash(i,4,seed)*4.3)
    }
  }
  draw(q,age,stride=1){
    this.fuse(q,age,stride)
    const clock=age-q.flight
    if(clock<0||clock>q.duration)return
    for(const flash of q.flashes){
      const u=clock-flash.at
      if(u<0||u>.79)continue
      const {x,y,z,color,power}=flash
      const f=(1-u/.79)**2
      this.glow(x,y,z,color,.57*f,164*power)
      if(u<.162){
        this.glow(x,y,z,cream,1.49*(1-u/.162),84*power)
        this.glow(x,y,z,silver,2.2*(1-u/.162),28*power)
      }
    }
    for(let j=0;j<q.stars.length;j+=stride){
      const s=q.stars[j]
      const u=clock-s.at
      if(u<0||u>s.lifetime)continue
      let a=fragment(s,u,this.a),b=this.b
      if(a.y<.17)continue
      const progress=u/s.lifetime,phase=s.phase+u*s.blink
      const long=s.trail>.52
      const flicker=s.glitter?.756+.276*cos(phase)+.156*sin(phase*2.37):.942+.065*cos(phase)
      const strength=s.weight*(1-smooth(.32,1,progress))*flicker*smooth(.12,.56,a.y)
      let c=s.color
      if(s.finish&&progress>.312){
        const t=smooth(.312,.784,progress)
        for(let k=0;k<3;k++)this.tint[k]=c[k]+(s.finish[k]-c[k])*t
        c=this.tint
      }
      const head=(long?1.16:1.45)*strength
      this.glow(a.x,a.y,a.z,c,head,6.5+s.weight*4.6)
      this.glow(a.x,a.y,a.z,c,head*.235,17+s.weight*4.2)
      const trail=min(u,s.trail)
      const n=max(1,Math.ceil(trail*(long?15:12)))
      for(let i=1;i<=n;i++){
        const k=i/n,t=u-trail*k
        fragment(s,t,b)
        const falloff=(1-(i-1)/n)**1.56
        const flux=long?.89+.18*sin(s.phase+t*64):.655
        const opacity=strength*flux*falloff
        this.line(a.x,a.y,a.z,b.x,b.y,b.z,c,opacity,opacity*(i===n?.028:.783))
        if(long||s.glitter&&i===1){
          const sparkle=.5+.5*cos(phase-t*43)
          const jitter=.014*k*sin(s.phase+7*i)
          this.glow(b.x+jitter,b.y,b.z-jitter,long&&k>.46?gold:c,
            opacity*(.39+sparkle**3*1.13),long?7:5)
        }
        ;[a,b]=[b,a]
      }
    }
  }
}
