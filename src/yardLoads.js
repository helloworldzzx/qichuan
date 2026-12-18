import {materials} from './depots.js'
import {Brush} from './mesh.js'

// Three bays per square. Reserve a visible stack for each material present,
// even when several small lots share the final square of a full yard.
export function stackPlan(b) {
  const lots=materials.map(k=>({kind:k,rows:Math.ceil(((b.items?.[k]||0)-1e-7)/25),bays:1})).filter(v=>v.rows>0)
  for(let n=lots.length;n<3*b.w*b.d;n++){
    let next=null
    for(const lot of lots)if(lot.rows>lot.bays*3&&(!next||lot.rows/lot.bays>next.rows/next.bays))next=lot
    if(!next)break
    next.bays++
  }
  const stacks=[]
  for(const lot of lots)while(lot.bays){
    const height=Math.ceil(lot.rows/lot.bays)
    lot.rows-=height
    lot.bays--
    stacks.push([lot.kind,Math.min(5,height)])
  }
  return stacks
}

function stack(m,k,height){
  for(let j=0;j<height;j++){
    const y=.06+j*.121
    if(k==='wood'){
      for(const x of [-.062,.062]){
        const z=m.range(.32,.38)
        m.beam([x,y,-.36],[x,y,z],.063,m.color(0x7c4020),7)
        m.beam([x,y,z],[x,y,z+.007],.049,0xe6b471,7)
      }
    }else if(k==='stone'){
      for(let q=-1;q<=1;q++)m.box(0,y,q*.25,.243,.117,.237,m.color(0x8f979b,.2))
    }else{
      for(const z of [-.18,.18]){
        for(let q=-1;q<=1;q++)m.box(q*.077,y,z,.072,.111,m.range(.28,.337),m.color(0xd68b43,.16))
        m.box(0,y,z,.244,.12,.037,0x65472f)
      }
    }
  }
}

export function syncYard(model,b){
  const stacks=stackPlan(b),key=stacks.join('|')
  if(model.userData.loads===key)return false
  model.userData.loads=key
  const old=model.getObjectByName('堆料')
  if(old){old.geometry.dispose();model.remove(old)}
  if(stacks.length){
    const m=new Brush(b.id)
    stacks.forEach(([kind,height],n)=>{
      m.push(((n%(3*b.w))+.5)/3-b.w/2,.062,Math.floor(n/(3*b.w))+.5-b.d/2)
      stack(m,kind,height)
      m.pop()
    })
    const pile=m.mesh(model.material)
    pile.name='堆料'
    pile.userData.id=b.id
    model.add(pile)
  }
  return true
}
