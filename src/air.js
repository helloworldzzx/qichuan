import * as T from 'three'
import { rand, SIZE, bounds } from './world.js'
import {rainAmount,dustAmount} from './regions.js'
// Seed the valley itself, including the mountain rim. Keep this buffer separate
// from the village emitters so adding a chimney never reshuffles falling snow.
function snowField(seed){
  const r=rand(seed+307),pad=20,span=SIZE+2*pad,count=span*span*3
  const pos=new Float32Array(count*3),params=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    const x=span*r()-pad,z=span*r()-pad
    pos[i*3]=x
    // Fall from higher up above the ridges.
    pos[i*3+1]=9+Math.min(7,Math.max(0,-x,-z,x-SIZE,z-SIZE))
    pos[i*3+2]=z
    params[i*4]=r()
    params[i*4+1]=r()
    params[i*4+2]=r()
    params[i*4+3]=5
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('params',new T.BufferAttribute(params,4))
  return geo
}
export function emitters(models) {
  const lights=[],smoke=[]
  const point=new T.Vector3()
  for(const m of models.values()){
    const data=m.geometry.userData
    const world=arr=>point.fromArray(arr).multiply(m.scale).applyQuaternion(m.quaternion).add(m.position).toArray()
    for(const p of data.lights)lights.push(world(p))
    if(data.chimney)smoke.push(world(data.chimney))
  }
  return {lights,smoke}
}
export class Air {
  constructor(stage) {
    this.v=stage
    const u=this.uni={...stage.paint.uni,scale:{value:100},rain:{value:0},snow:{value:0},dust:{value:0},focus:{value:new T.Vector3(25,25,26)},strength:{value:1}}
    const data=`
      uniform float night,sunset,clock,scale,rain,snow,winter,spring,autumn,strength,gala,dust,gust,arid,zone;
      uniform vec3 focus;
      varying vec4 shade;
      varying float kind;
      varying float rotate;
    `
    const shader=glow=>new T.ShaderMaterial({
      uniforms:u,transparent:true,depthWrite:false,
      blending:glow?T.AdditiveBlending:T.NormalBlending,
      vertexShader:data+`
        attribute vec4 params;
        void main(){
          vec3 p=position;
          float size=.0;
          float i=params.x,t=params.y,j=params.z,k=params.w;
          bool street=projectionMatrix[3][3]<.5;
          kind=k;
          rotate=0.;
          float phase=clock*(.76+t*.46);
          shade=vec4(1.);
          if(k==1.){
            // Expanding white cooking smoke drifting east.
            float age=fract(i+phase*.147);
            p.y+=age*1.137;
            p.x+=age*age*.589+age*.146*sin(phase+i*3.);
            p.z+=.089*sin(phase*.89+i*6.);
            shade=vec4(.992,.962,.874,(1.-age)*.263*(1.-night*.62));
            size=.171+.62*age;
          } else if(k==2.){
            float intensity=night+.52*sunset+.032;
            shade=vec4(1.,.447-.353*gala,.087-.057*gala,(.51+.054*sin(phase*4.+j))*intensity);
            size=1.074+.054*cos(phase*3.1+i*2.);
          } else if(k==3.){
            // Airborne blossom and dry leaves.
            float age=fract(i+phase*.109);
            p.x+=age*1.943+sin(phase*.948+i*4.)*.408;
            p.y+=(1.-age)*1.729+sin(phase*1.492+i*25.)*.092;
            p.z+=cos(phase*.95+i*12.)*.509;
            float f=sin(age*3.14159)*(1.-night*.63);
            shade=vec4(mix(vec3(1.,.83+j*.15,.817),vec3(.961,.502,.093),autumn),f*max(spring,autumn)*.968);
            rotate=phase*1.98+i;
            size=(.041+.064*t)*(.78+.22*cos(rotate));
          } else if(k==4.){
            float u=fract(i+clock*(.67+.071*t));
            p.xz=focus.xy+(position.xz-.5)*focus.z;
            p.x-=(1.-u)*(.944+gust*5.);
            p.y=position.y+(1.-u)*10.;
            shade=vec4(.753,.908,.978,rain*.297*(1.-night*.37));
            size=.13+.254*t;
          } else if(k==5. && zone==2.){
            float progress=fract(i+clock*(.052+.072*t+.15*dust));
            p.xz=focus.xy+(vec2(progress,position.z)-.5)*focus.z;
            p.y=.079+j*j*(.95+3.*dust)+.18*sin(phase*2.+i*23.);
            p.z+=sin(phase*.85+11.*t)*.63;
            float visibility=smoothstep(0.,.09,progress)*(1.-smoothstep(.84,1.,progress));
            shade=vec4(1.,.84,.47,(dust*.74+arid*.112)*visibility*(1.-night*.46));
            size=t<.12?1.42:.028+.089*j;
            kind=t<.12?8.:7.;
          } else if(k==5.){
            // The lens changes visibility only. At any instant each flake
            // occupies the same world point in a walk, a map and a reflection.
            float u=fract(i+phase*(1.04+.22*sin(i*31.))/position.y);
            p.x+=u*(.84+1.68*t)+sin(phase+i*6.28)*.47;
            p.z+=cos(phase*.767+i*6.28)*.51;
            p.y=(1.-u)*position.y-.25;
            float alpha=step(t,snow)*(.51+.45*t)*smoothstep(.0,.1,u)*(1.-smoothstep(.962,1.,u));
            if(street){
              alpha*=1.-smoothstep(8.,21.,length(cameraPosition-p));
            }else{
              // Thin distant views gradually without moving surviving flakes.
              float detail=min(9.5*projectionMatrix[0][0],7.*projectionMatrix[1][1]);
              alpha*=1.-smoothstep(.84,1.16,j/max(.06,detail*detail));
            }
            shade=vec4(1.,.998,.968,alpha);
            size=.038+.074*t+.024*(.5+.5*sin(i*47.))+.026*smoothstep(.4,1.,snow);
          } else if(k==6.){
            p.y+=.327+sin(phase*1.31+j*11.)*.223;
            p.x+=sin(phase*.71+i*10.)*.52;
            p.z+=cos(phase*.819+j*7.)*.42;
            shade=vec4(1.,.932,.378,smoothstep(-.35,.7,sin(phase*1.37+j*8.))*night*(1.-winter));
            size=.095+.081*j;
          }
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          if(k==2.)gl_Position.z-=street?min(.003,.00245/max(.05,gl_Position.w)):.00079;
          if(k>2.)shade.a*=strength;
          if(shade.a<.004)gl_Position=vec4(2.,2.,2.,1.);
          float projected=street?clamp(4.4/max(.07,gl_Position.w),.045,k==2.?1.45:1.87):1.;
          if(street&&k==2.)shade.a*=.68;
          if(street&&k>=3.)shade.a*=smoothstep(.09,.58,gl_Position.w);
          gl_PointSize=clamp(size*scale*projected,1.21,179.);
        }
      `,
      fragmentShader:data+`
        void main(){
          vec2 p=gl_PointCoord.xy-.5;
          float t=dot(p,p);
          if(t>=.25)discard;
          float alpha=shade.a;
          float particle=floor(kind+.5);
          if(particle==4.)alpha*=1.-smoothstep(.012,.096,abs(p.x+p.y*.102));
          if(particle==1.)alpha*=1.-smoothstep(.0,.214,t);
          if(particle==2.||particle==6.)alpha*=pow(1.-sqrt(t)*2.,1.82);
          if(particle==3.){
            vec2 q=mat2(cos(rotate),sin(rotate),-sin(rotate),cos(rotate))*p;
            alpha*=1.-smoothstep(.24,.486,length(q*vec2(1.,1.952)));
          }
          if(particle==5.)alpha*=1.-smoothstep(.045,.24,t);
          if(particle==7.)alpha*=1.-smoothstep(.013,.126,abs(p.y-.14*p.x));
          if(particle==8.)alpha*=.174*(1.-smoothstep(.001,.25,dot(p*vec2(1.,2.6),p*vec2(1.,2.6))));
          gl_FragColor=vec4(shade.rgb,alpha);
        }`
    })
    this.particles=new T.Points(new T.BufferGeometry(),shader(false))
    this.flakes=new T.Points(new T.BufferGeometry(),this.particles.material)
    this.glows=new T.Points(new T.BufferGeometry(),shader(true))
    for(const o of [this.particles,this.flakes,this.glows]){
      o.frustumCulled=false
      o.renderOrder=6
      stage.scene.add(o)
    }
  }
  rebuild(lights,smoke) {
    const town=this.v.town,random=rand(town.s.seed+269)
    let pos=[],params=[]
    const add=(p,k,i=random())=>{pos.push(...p);params.push(i,random(),random(),k)}
    const set=o=>{
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      geo.setAttribute('params',new T.Float32BufferAttribute(params,4))
      o.geometry.dispose()
      o.geometry=geo
      pos=[];params=[]
    }
    for(const p of lights)add(p,2)
    for(let i=0;i<348;i++)add([random()*SIZE,0,random()*SIZE],6)
    set(this.glows)
    for(const p of smoke)for(let i=0;i<9;i++)add(p,1,i/9)
    for(const b of town.s.buildings)if(b.type==='cherry'||b.type==='willow'){
      const c=bounds(b)
      for(let j=0;j<(b.type==='cherry'?15:5);j++)add([c.x,0,c.z],3)
    }
    if(!town.region)for(let i=0;i<town.resources.length;i++){
      if(town.resources[i]==='wood'&&random()<.2) {
        const p=town.world.land[i]
        for(let j=0;j<6;j++)add([p.x+.5,0,p.z+.5],3)
      }
    }
    for(let i=0;i<1418;i++)add([random(),-.25,random()],4)
    if(town.world.desert)for(let i=0;i<3640;i++)add([random(),-.25,random()],5)
    set(this.particles)
  }
  tick() {
    const v=this.v,u=this.uni
    const w=v.town.weather
    u.scale.value=v.ppu*v.renderer.getPixelRatio()
    u.focus.value.set(v.focus.x,v.focus.z,Math.min(84,Math.max(24,v.span*1.76)))
    u.rain.value=rainAmount(w)
    u.dust.value=dustAmount(w)
    u.snow.value=w==='snow'?.44:w==='blizzard'?1:w==='frost'?.046:0
    this.particles.visible=!!v.settings.effects
    this.flakes.visible=this.particles.visible&&u.snow.value>0&&!v.town.region
    if(this.flakes.visible&&this.snowSeed!==v.town.s.seed){
      this.snowSeed=v.town.s.seed
      this.flakes.geometry.dispose()
      this.flakes.geometry=snowField(this.snowSeed)
    }
    u.strength.value=v.settings.effects?1:0
    this.glows.visible=u.night.value+u.sunset.value>.007
  }
}
