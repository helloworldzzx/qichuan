// The three traditions share a walkable plan. Distances use the same local
// units as the single courtyard, with the street on the +Z side of the lot.
const sides=[-1,1],plans=new Map()
export const estateVariant=b=>(b.style??b.id??0)&1

export function estatePlan(b){
  const n=b.merged,variant=estateVariant(b),key=n*2+variant
  if(plans.has(key))return plans.get(key)
  const side=variant?1:-1,R=n*2,edge=R-.105,gate=R-.435,screen=R-1.536,inner=R-2.72
  const large=n>=3,hall=large?R-7.22:-2.87,center=(inner+hall+(large?.734:.58))/2
  const rooms=[],gardens=[],walls=[],doors=[],blocks=[]
  // Keep collision footprints on plinths, never on projecting roofs.
  const block=(x,z,w,d)=>blocks.push([x,z,w/2+.098,d/2+.098])
  const room=(kind,x,z,w,d,h,turn=0)=>{
    rooms.push({kind,x,z,w,d,h,turn})
    const porch=kind==='hall'?.36:.2
    block(x+turn*porch/2,z+(turn?0:porch/2),turn?d+porch+.18:w+.19,turn?w+.19:d+porch+.18)
    if(kind==='hall')block(0,z+d/2+.51,1.36,.36)
  }
  const garden=(kind,x,z,size)=>{
    gardens.push({kind,x,z,size})
    const r={pond:1.89,pavilion:1.38,rock:1.02,tree:.52,flower:.39,table:1.284}[kind]*size
    block(x,z,r,r)
  }
  const wall=(x,z,w)=>{walls.push({x,z,w});block(x,z,w,.14)}
  const door=(x,z)=>{doors.push({x,z});for(const s of sides)block(x+s*.395,z,.246,.174)}
  block(0,screen,1.112,.217)
  for(const s of sides){
    block(s*(edge+.34)/2,gate,edge-.34,.62)
    block(s*(edge+.445)/2,inner,edge-.445,.43)
    garden('tree',s*1.58,screen,.84)
    garden('flower',s*(edge-.717),screen,.93)
    room('wing',s*(large?2.95:2.68),center,large?2.05:1.932,large?1.04:.91,.787,-s)
    garden('tree',s*1.396,center-.45,1.014)
    garden('flower',s*1.684,center+.8,.82)
  }
  room('hall',0,hall,large?4.15:3.86,1.18,1.005)
  if(!large){
    for(const s of sides)room('ear',s*2.965,hall,1.281,.843,.649)
  }else{
    // The reception hall interrupts the axis. A pair of side doors leads
    // around it to a private garden, a second-storey residence and a study.
    for(const s of sides){
      door(s*2.8,hall)
      wall(s*2.2,hall,.23)
      wall(s*(3.302+edge)/2,hall,edge-3.302)
      garden('flower',s*1.228,hall-2.324,.833)
    }
    room('inner',0,hall-3.69,3.778,.964,.79)
    room('study',-side*4.604,hall+.983,1.779,.78,.764)
    room('suite',-side*4.995,hall-2.736,2.57,.987,.883,side)
    room('ear',-side*3.15,hall-3.806,1.61,.732,.596)
    garden('pavilion',side*4.534,hall-3.34,1.08)
    garden('pond',side*4.613,hall-1.432,.78)
    garden('tree',side*3.089,hall-3.525,1.433)
    garden('tree',-side*3.691,hall-1.828,1.28)
    garden('rock',side*4.644,hall+.91,.831)
    garden('table',side*4.641,hall+2.834,.923)
    garden('tree',-side*4.796,hall+2.902,1.43)
    for(const s of sides)garden('tree',s*3.177,screen,1.098)
    // Larger merges add a back garden and service quarters beyond the
    // three principal courts. Retain a clear passage around the inner hall.
    for(let j=3;j<n;j++){
      const z=hall-4*j+6
      for(const s of sides){
        room('suite',s*(2.82+(j-3)*1.88),z,2.146,.912,.743,-s)
        room('study',s*(6.78+(j-3)*2),center-.65,4.56,.943,.76,-s)
        garden('tree',s*1.392,z,1.13)
      }
      if(j===3)garden('pond',0,z,.813)
      else garden('pavilion',0,z,.9)
      room(j===3?'study':'inner',0,z-1.647,3.915,.857,.751)
    }
  }
  const p={n,R,edge,gate,screen,inner,hall,center,side,large,rooms,gardens,walls,doors,blocks}
  plans.set(key,p)
  return p
}

export function walkEstate(b,x,z){
  const {edge,blocks}=estatePlan(b)
  if(Math.abs(x)>edge-.16||z<.16-edge)return false
  for(const [u,v,w,d] of blocks)if(Math.abs(x-u)<w&&Math.abs(z-v)<d)return false
  return true
}

// The axis and side paths lead all the way around the reception hall.
export function estatePaving(m,p,light,dark,trim){
  const {gate,screen,inner,center,hall,large}=p
  const walk=(x,z,w,d,across=false)=>{
    const count=Math.ceil((across?w:d)/.278)
    const y=across?.049:.047
    m.slab(x,y-.001,z,w+.046,d+.046,dark,5)
    for(let i=0;i<count;i++){
      const f=(i+.5)/count-.5
      m.slab(x+(across?f*w:0),y,z+(across?0:f*d),
        across?w/count-.014:w,across?d:d/count-.014,m.color(light,.06),5)
    }
  }
  walk(0,gate-.21,.652,1.04)
  for(const s of sides)walk(s*.856,screen,.423,1.13)
  for(const z of [screen+.648,screen-.648])walk(0,z,2.16,.344,true)
  walk(0,(screen-.834+hall+.874)/2,.719,screen-.834-hall-.874)
  walk(0,center,4.422,.496,true)
  if(large){
    walk(0,hall+1.275,5.976,.347,true)
    for(const s of sides)walk(s*2.8,hall-.196,.378,2.604)
    walk(0,hall-1.69,6.417,.389,true)
    walk(0,hall-2.478,.493,1.2)
    // Irregular stepping stones lead to the waterside pavilion and study.
    for(let j=0;j<6;j++){
      m.fan(p.side*(3.32+.037*j),.049,hall-1.81-.239*j,.128,.103,m.color(light),5,7)
      m.fan(-p.side*(3.533+.162*j),.049,hall+1.111+.052*j,.113,.091,m.color(light),5,7)
    }
  }
  for(const s of sides){
    walk(s*(p.edge+1.14)/2,inner+.421,p.edge-1.42,.263,true)
    walk(s*(p.edge+1.14)/2,inner-.421,p.edge-1.42,.263,true)
  }
  // Stone medallion. Petals share a dark ground so it reads at map zoom.
  m.fan(0,.051,center,.866,.866,dark,5,40)
  const point=(i,r)=>[r*Math.sin(i*Math.PI/16),.054,center+r*Math.cos(i*Math.PI/16)]
  for(let j=0;j<32;j++){
    const a=point(j,.76),b=point(j+1,.76)
    m.quad(point(j,.837),point(j+1,.837),b,a,j%2?trim:light,5)
    if(j%2===0)m.quad(point(j,.15),point(j-1,.384),point(j,.708),point(j+1,.384),j%4?trim:light,5)
  }
  m.fan(0,.055,center,.137,.137,trim,5,12)
}

// A game in progress under the trees. The tea service, stools and inlaid
// board use stone, lacquer or tile to match the local house.
export function gardenTable(m,stone,dark,trim){
  m.fan(0,.008,0,.747,.747,dark,5,16)
  m.fan(0,.01,0,.687,.687,stone,5,16)
  m.post(0,.008,0,.202,.204,dark,10,.136)
  m.post(0,.21,0,.348,.06,stone,12,.362)
  m.post(0,.269,0,.36,.018,trim,12)
  for(let i=0;i<4;i++){
    m.push(0,0,0,i*Math.PI/2)
    m.post(0,.005,.496,.104,.16,dark,8,.083)
    m.post(0,.156,.496,.123,.042,trim,8)
    m.post(0,.194,.496,.117,.01,stone,8)
    m.pop()
  }
  m.box(0,.299,0,.343,.022,.343,0xdba65c)
  for(let j=-4;j<=4;j++){
    m.slab(j*.036,.312,0,.005,.297,dark)
    m.slab(0,.313,j*.036,.297,.005,dark)
  }
  for(const [u,v] of [[2,1],[2,2],[3,1],[1,1],[3,2],[-2,-1],[-2,-2],[-1,-2],[0,-1]]){
    m.blob(u*.036,.32,v*.036,.02,.01,.02,(u+v)%2?0x25302d:0xf7f2d7)
  }
  for(const s of sides){
    m.post(s*.256,.286,-.074,.039,.067,stone,9,.052)
    m.fan(s*.256,.354,-.074,.044,.044,0x6b4631,0,9)
  }
}
