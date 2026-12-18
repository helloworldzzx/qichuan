import * as T from 'three'
import {Brush,TAU} from './mesh.js'
import {hash} from './world.js'
import {animalParts} from './livestock.js'

// Body and head pivots, leg spread, turning radius and adult scale.
const animals={
  sheep:[.27,.126,.142,.071,.116,.325,1],
  pig:[.25,.13,.14,.077,.119,.349,1.02],
  cow:[.341,.215,.214,.098,.166,.481,1.05],
  chicken:[.178,.085,.072,.032,0,.247,.72],
  duck:[.16,.079,.072,.034,0,.279,.81],
  goose:[.179,.086,.072,.034,0,.319,.947]
}
const {sin,cos,max,min}=Math
export class Flock {
  constructor(group,material){
    this.group=group
    this.material=material
    this.obj=new T.Object3D()
    this.bounds=new T.Sphere()
    const shadow=new Brush()
    shadow.fan(0,0,0,.166,.236,0x222222)
    this.parts=[...animalParts('sheep'),shadow.geo(),...animalParts('pig')]
    this.indices={sheep:[0,1,2],pig:[4,5,2]}
    this.shade=new T.MeshBasicMaterial({color:0x221c12,opacity:.26,transparent:true,depthWrite:false,side:T.DoubleSide})
    this.batches=[]
  }
  // Allocate on demand. All pens of the same kind share three draw calls.
  reserve(pens){
    const amount=[0,0,0,0,0,0]
    for(const b of pens){
      const k=b.animal||'sheep'
      if(!b.sheep)continue
      if(!this.indices[k]){
        const j=this.parts.length
        this.parts.push(...animalParts(k))
        this.indices[k]=[j,j+1,j+2]
      }
      const [body,head,legs]=this.indices[k]
      for(const j of [body,head,3,legs])amount[j]=(amount[j]||0)+b.sheep*(j===legs?(animals[k][4]?4:2):1)
    }
    if(!amount[3])return
    for(let j=0;j<amount.length;j++){
      const old=this.batches[j]
      if(old&&old.instanceMatrix.count>=amount[j])continue
      if(old){this.group.remove(old);old.dispose()}
      const capacity=2**Math.ceil(Math.log2(max(8,amount[j])))
      const o=new T.InstancedMesh(this.parts[j],j===3?this.shade:this.material,capacity)
      o.instanceMatrix.setUsage(T.DynamicDrawUsage)
      o.count=0
      o.frustumCulled=false
      o.receiveShadow=j!==3
      this.group.add(o)
      this.batches[j]=o
    }
  }
  put(part,x,y,z,yaw,size,pitch=0,roll=0){
    const obj=this.obj,o=this.batches[part]
    obj.position.set(x,y,z)
    obj.rotation.set(pitch,yaw,roll,'YXZ')
    obj.scale.setScalar(size)
    obj.updateMatrix()
    o.setMatrixAt(o.count++,obj.matrix)
  }
  update(view,time,frustum){
    for(const o of this.batches)o.count=0
    const pens=view.town.groups.ranch
    if(!pens?.length)return
    this.reserve(pens)
    for(const b of pens){
      if(!b.sheep)continue
      if(view.walk&&frustum){
        this.bounds.center.set(b.x+b.w*.5,0,b.z+b.d*.5)
        this.bounds.radius=Math.hypot(b.w,b.d)*.5+.72
        if(!frustum.intersectsSphere(this.bounds))continue
      }else if(!view.walk){
        const p=view.project(b.x+b.w/2,.2,b.z+b.d/2),r=Math.hypot(b.w,b.d)*view.ppu*.55
        if(p.x<-r||p.x>view.w+r||p.y<-r||p.y>view.h+r)continue
      }
      const k=b.animal||'sheep'
      const [body,head,legs]=this.indices[k]
      const [neck,forward,height,spread,base,radius,adult]=animals[k]
      const w=b.w-.245,d=b.d-.245,small=!base
      const cols=min(b.sheep,max(1,Math.round(Math.sqrt(b.sheep*w/d))))
      const rows=Math.ceil(b.sheep/cols),dz=d/rows
      for(let i=0;i<b.sheep;i++){
        const row=Math.floor(i/cols),dx=w/min(cols,b.sheep-row*cols)
        const h=hash(i,b.id,19),size=min(adult,min(dx,dz)/radius*.58)*(.84+.16*h)
        const rx=max(.011,dx/2-radius*size*.91),rz=max(.011,dz/2-radius*size*.91)
        const u=time*(.17+.1*h)*(small?1.33:1)/max(.32,rx,rz)+TAU*hash(i,b.id,75)
        const phase=u-.8*sin(u)+TAU*h,co=cos(phase),si=sin(phase)
        const x=b.x+.1225+(i%cols+.5)*dx+rx*co,z=b.z+.1225+(row+.5)*dz+rz*si
        const speed=(1-.8*cos(u))*Math.hypot(rx*si,rz*co)/max(.24,rx,rz)
        const yaw=Math.atan2(-rx*si,rz*co),sn=sin(yaw)*size,cs=cos(yaw)*size
        const stride=sin(time*((small?12:7)+3*h)+i)*.43*min(1,speed)
        const y=.052+.017*size*Math.abs(stride)
        const graze=max(0,1-speed*1.24),nod=small?max(0,sin(7.64*time+6*h))**3:1
        const tilt=small?(k==='goose'?1.67:1.62)*graze*nod:graze*(k==='cow'?1.03:1.09)
        this.put(body,x,y,z,yaw,size,0,small?stride*.18:0)
        this.put(head,x+forward*sn,y+neck*size,z+forward*cs,yaw+.121*sin(time*2.74+i),size,tilt+.055*sin(5*time+i))
        this.put(3,x,.056,z,yaw,size*(small?.624:k==='cow'?1.46:1))
        for(const a of small?[1]:[-1,1])for(const side of [-1,1]){
          this.put(legs,x+cs*spread*side+sn*base*a,y+height*size,z-sn*spread*side+cs*base*a,yaw,size,stride*a*side)
        }
      }
    }
    for(const o of this.batches)if(o.count)o.instanceMatrix.needsUpdate=true
  }
}
