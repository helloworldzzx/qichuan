import * as T from 'three'
import { Brush,TAU } from './mesh.js'
import { lantern } from './buildings.js'
import { SEA } from './land.js'
import { idx, hash, SIZE } from './world.js'
const {cos,sin}=Math

// Wood poles stand just inside the road kerbs. Skip junctions, gates and bridges.
function streetLights(t) {
  const m=new Brush(915)
  const road=(x,z)=>t.at(x,z)?.type==='road'
  for(const b of t.groups.road||[]){
    const {x,z}=b
    if(!t.roads.has(idx(x,z)))continue
    const east=road(x+1,z)&&road(x-1,z),south=road(x,z+1)&&road(x,z-1)
    if(east===south||((east?x:z)+1)%3)continue
    m.push(x+.5,0,z+.5,east?Math.PI/2:0)
    for(const i of [-1,1]){
      m.post(.44*i,.035,0,.069,.125,0x766a5f,6,.056)
      m.post(.44*i,.14,0,.021,1.065,0x963928,6,.016)
      m.post(.44*i,1.204,0,.044,.082,0xf5bf62,6,.013)
      m.post(.44*i,.965,0,.028,.027,0xedb344,6)
    }
    const h=x=>1.055+.664*x*x
    for(let n=-4;n<4;n++){
      const a=n*.11,p=a+.11
      m.beam([a,h(a),0],[p,h(p),0],.008,0xe59437,4)
    }
    for(let i=-1;i<=1;i++)lantern(m,i*.279,h(i*.279),0,i===0?1.17:.954)
    m.pop()
  }
  return m
}
function lotus() {
  const m=new Brush(221)
  m.fan(0,.016,0,.172,.147,0x458461,0,9)
  for(let i=0;i<8;i++){
    m.push(0,.019,0,i*TAU/8)
    const p=[0,0,.022],a=[-.063,.025,.088],b=[0,.122,.16],c=[.063,.025,.088]
    m.tri(p,a,b,0xffb446,7,0xff7447,0xe82740)
    m.tri(p,b,c,0xffb446,7,0xe82740,0xff7447)
    m.pop()
  }
  m.post(0,.039,0,.055,.066,0xffcb67,8,.051,6)
  m.blob(0,.13,0,.034,.061,.033,0xffec7d,6,.019)
  return m.geo()
}
const AMOUNT=124
export class Lamps {
  constructor(view) {
    this.view=view
    this.stage=new T.Group()
    view.scene.add(this.stage)
    this.stage.visible=false
  }
  init(){
    const lots=this.flowers=new T.InstancedMesh(lotus(),this.view.paint.mat,AMOUNT)
    lots.instanceMatrix.setUsage(T.DynamicDrawUsage)
    lots.frustumCulled=false
    this.stage.add(lots)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(new Float32Array(AMOUNT*3),3).setUsage(T.DynamicDrawUsage))
    const glow=this.glow=new T.Points(geo,new T.ShaderMaterial({
      uniforms:{...this.view.paint.uni,scale:{value:1}},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
      vertexShader:`uniform float scale;void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        float projected=projectionMatrix[3][3]<.5?clamp(4.2/max(.1,gl_Position.w),.025,1.25):1.;
        gl_PointSize=max(1.,scale*.918*projected);
      }`,
      fragmentShader:`uniform float night,sunset;void main(){
        vec2 q=gl_PointCoord-.5;
        float flame=max(0.,1.-2.*length(q));
        float shine=max(0.,1.-2.1*length((q-vec2(0.,.119))*vec2(1.42,.93)));
        float warm=(.23+night+.64*sunset)*(flame*flame+.35*shine*shine);
        gl_FragColor=vec4(1.,.458,.061,warm);
      }`
    }))
    glow.frustumCulled=false
    glow.renderOrder=5
    this.stage.add(glow)
    this.obj=new T.Object3D()
  }
  rebuild(town,active) {
    this.stage.visible=active
    if(this.street){
      this.stage.remove(this.street)
      this.street.geometry.dispose()
      this.street=null
    }
    if(!active)return []
    if(!this.flowers)this.init()
    const m=streetLights(town)
    this.street=m.mesh(this.view.paint.mat,false,true)
    this.stage.add(this.street)
    return m.lights||[]
  }
  tick() {
    if(!this.stage.visible)return
    const v=this.view,w=v.town.world,obj=this.obj,now=v.time
    const p=this.glow.geometry.attributes.position
    this.glow.material.uniforms.scale.value=v.ppu*v.renderer.getPixelRatio()
    for(let i=0;i<AMOUNT;i++){
      const j=hash(i,12,754)
      let z=(i/AMOUNT*(SIZE+6)+now*.166+j*.268)%(SIZE+6)-3
      const sign=i%2===0?1:-1
      let x=w.stream(z)+sign*(.457+j*.64+.135*sin(now*.34+i*8))
      if(w.desert){
        const a=i/AMOUNT*Math.PI*2+now*.045,r=1.5+j*3.1
        x=(sign<0?34.4:49)+r*cos(a)
        z=(sign<0?24:58)+r*sin(a)
      }
      if(w.coast&&w.bank(x,z)>-.1)x=w.stream(z)
      const y=SEA+.012+.008*sin(now*2.13+i)
      obj.position.set(x,y,z)
      obj.rotation.set(.062*cos(now+i),i*.27+now*.181,.07*sin(i+now))
      obj.scale.setScalar(.65+.59*j)
      obj.updateMatrix()
      this.flowers.setMatrixAt(i,obj.matrix)
      p.setXYZ(i,x,y+.104,z)
    }
    this.flowers.instanceMatrix.needsUpdate=p.needsUpdate=true
  }
}
