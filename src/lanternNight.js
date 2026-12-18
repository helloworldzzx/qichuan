import {Group,MeshBasicMaterial,Sprite,SpriteMaterial,CanvasTexture,AdditiveBlending} from 'three'
import {Brush,TAU} from './mesh.js'
import {hash,clamp,idx} from './world.js'
import {SEA} from './land.js'
import {lanternDay} from './lunisolar.js'

function glow(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#fff5aa')
  g.addColorStop(.23,'#ff842162')
  g.addColorStop(1,'#ff450000')
  c.fillStyle=g;c.fillRect(0,0,64,64)
  return new SpriteMaterial({map:new CanvasTexture(canvas),transparent:true,blending:AdditiveBlending,depthWrite:false})
}
function lamp(flower,mat,light){
  const m=new Brush()
  if(flower){
    m.fan(0,0,0,.185,.179,0x479679,0,10)
    for(let j=0;j<12;j++){
      m.push(0,0,0,j*TAU/12)
      m.beam([0,.01,.046],[0,j%2?.102:.066,j%2?.109:.164],.049,j%2?0xffaf77:0xff5360,6,.006)
      m.pop()
    }
  }else{
    m.post(0,.02,0,.105,.224,0xff6829,10,.169)
    m.post(0,.244,0,.169,.059,0xff9848,10,.129)
    m.post(0,0,0,.108,.023,0x993920,10)
    for(let j=0;j<5;j++){
      m.push(0,0,0,j*TAU/5)
      m.beam([0,.021,.106],[0,.246,.17],.006,0xffbd65)
      m.pop()
    }
  }
  m.blob(0,flower?.087:.004,0,.059,.081,.059,0xfff3a1)
  const o=m.mesh(mat,false,false),halo=new Sprite(light)
  halo.scale.setScalar(flower?.92:1.38)
  halo.position.y=flower?.139:.094
  o.add(halo)
  return o
}
export class LanternNight{
  constructor(scene){
    this.root=new Group()
    scene.add(this.root)
    const mat=new MeshBasicMaterial({vertexColors:true}),light=glow()
    const sky=lamp(false,mat,light),lotus=lamp(true,mat,light)
    this.sky=Array.from({length:68},()=>sky.clone())
    this.flowers=Array.from({length:125},()=>lotus.clone())
    const arch=new Brush()
    for(const side of [-1,1]){
      arch.post(.44*side,0,0,.022,1.02,0x813929)
      arch.beam([.46*side,1,0],[.22*side,1,0],.018,0xc87836)
      arch.blob(.285*side,.845,0,.096,.122,.096,0xff4a19)
      arch.post(.285*side,.704,0,.058,.036,0xffce59)
      arch.post(.285*side,.606,0,.015,.103,0xff8321)
    }
    const pair=arch.mesh(mat,false,false)
    for(const side of [-1,1]){
      const halo=new Sprite(light)
      halo.position.set(.285*side,.845,0)
      halo.scale.setScalar(.79)
      pair.add(halo)
    }
    this.pairs=Array.from({length:24},()=>pair.clone())
    this.root.add(...this.sky,...this.flowers,...this.pairs)
  }
  update(v){
    const t=v.town,time=v.time
    this.root.visible=lanternDay(t.now)&&!t.s.founding&&!t.s.ended&&v.paint.uni.night.value>.08
    if(!this.root.visible)return
    if(this.town!==t||this.rev!==t.rev){
      this.town=t;this.rev=t.rev
      const lanes=t.world.land.filter(({x,z,ground})=>ground==='grass'&&t.roads.has(idx(x,z))&&
        (x%3===0&&t.roads.has(idx(x-1,z))&&t.roads.has(idx(x+1,z))||
         z%3===0&&t.roads.has(idx(x,z-1))&&t.roads.has(idx(x,z+1))))
      this.pairs.forEach((o,i)=>{
        const c=lanes[i]
        o.visible=!!c
        if(!c)return
        o.position.set(c.x+.5,.016,c.z+.5)
        o.rotation.y=t.roads.has(idx(c.x+1,c.z))?Math.PI/2:0
      })
      const cells=t.world.land.filter(c=>c.water<-.82&&!t.at(c.x,c.z))
      this.flowers.forEach((o,i)=>{
        const c=cells[Math.floor(i*cells.length/this.flowers.length)]
        o.visible=!!c
        if(c)o.position.set(c.x+.5,SEA+.024,c.z+.5)
      })
    }
    this.flowers.forEach((o,i)=>{
      if(!o.visible)return
      const p=o.position
      p.x=Math.floor(p.x)+.5+.212*Math.sin(time*.6+i)
      p.z=Math.floor(p.z)+.5+.24*Math.cos(time*.43+i)
      p.y=SEA+.023+.009*Math.sin(time*2+i)
      o.rotation.y=time*.32+i
    })
    this.sky.forEach((o,i)=>{
      const age=(hash(i,12)+time*(.021+.012*hash(i,7)))%1
      const x=i<42?t.hall.x+t.hall.w/2:40,z=i<42?t.hall.z+t.hall.d/2:40,r=i<42?24:73
      o.position.set(x+(hash(i,4)-.5)*r+age*4+Math.sin(time*.6+i)*.32,
        1.54+age*10,z+(hash(i,9)-.5)*r+age*1.6)
      o.rotation.z=.123*Math.sin(time*1.32+i)
      o.scale.setScalar((.76+hash(i,15)*.65)*clamp(Math.min(age,1-age)*10))
    })
  }
}
