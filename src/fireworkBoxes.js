import {Group,InstancedMesh,Matrix4} from 'three'
import {bounds,inside,idx,hash} from './world.js'
import {Brush,TAU} from './mesh.js'

const {PI,sin,cos,floor,hypot}=Math
const SIZES=[[.255,.171,2],[.391,.264,3],[.543,.372,4]]
// 民居、深宅、一进、二进、三进。Pairs light from opposite wings,
// then a taller final shell rises through the gap between them.
const SALVOS=[
  [[0,0,0]],
  [[1,-.74,0],[0,.74,3.27]],
  [[1,-1.56,0],[1,1.56,.53],[2,0,3.48]],
  [[1,-3.18,0],[1,3.18,.34],[2,-1.17,3.19],[2,1.17,3.78]],
  [[1,-5.63,0],[1,5.63,.3],[2,-3.32,2.07],[2,3.32,2.54],[2,0,4.73]]
]

function doorway(b){
  const a=b.rot*PI/2,d=(b.rot%2?b.w:b.d)/2-.04
  return {x:b.x+b.w*.5+sin(a)*d,z:b.z+b.d*.5+cos(a)*d,rot:b.rot}
}
export const occupied=(t,b)=>!b.left&&t.info(b).residents?.length>0

// The player may have opened the calendar over an outlying settlement.
// Measure to the footprint, so the back garden of a large estate counts.
export function festivalTarget(t,focus){
  const p=bounds(t.hall)
  if(hypot(focus.x-p.x,focus.z-p.z)<8)return
  let target,nearest=9
  for(const b of t.homes){
    if(!occupied(t,b))continue
    const dist=hypot(Math.max(b.x-focus.x,focus.x-b.x-b.w,0),Math.max(b.z-focus.z,focus.z-b.z-b.d,0))
    if(dist<nearest){nearest=dist;target=doorway(b)}
  }
  return target
}

// Hall-local space is also the space used by the particle batches. A
// rotated hall must not rotate a launch through a neighbour's roof.
export function fireworkSites(t,skip){
  const origin=bounds(t.hall),r=t.hall.rot*PI/2,c=cos(r),s=sin(r)
  const boxes=[],gates=[],used=new Set()
  function place(slot,size,lx,lz,angle,isGate=false){
    const [width,height,tubes]=SIZES[size]
    const x=origin.x+lx*c+lz*s,z=origin.z+lz*c-lx*s
    let best
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
      const u=floor(x)+i,v=floor(z)+j
      if(!inside(u,v))continue
      const k=idx(u,v),b=t.byCell[k],land=t.world.land[k]
      if(land.ground!=='grass'||land.water<.48||t.resources[k]||used.has(k)||t.bridgeEnds.has(k))continue
      if(b&&(b.left||!['road','dirt'].includes(b.type)))continue
      const margin=width*.5+.18
      const px=b?u+Math.max(margin,Math.min(1-margin,x-u)):u+.5
      const pz=b?v+Math.max(margin,Math.min(1-margin,z-v)):v+.5
      const gap=hypot(px-x,pz-z)
      if(gap>(isGate?3.38:3.95))continue
      const score=gap+(b?(isGate?.12:.86):0)
      if(best?.score<=score)continue
      best={score,slot,x:px,z:pz,lx:(px-origin.x)*c-(pz-origin.z)*s,
        lz:(px-origin.x)*s+(pz-origin.z)*c,y:b?.054:.012,angle,size,width,height,tubes,isGate}
    }
    if(best){
      used.add(idx(floor(best.x),floor(best.z)))
      boxes.push(best)
    }
    return best
  }
  // Different heights and tube counts, grouped on vacant ground close
  // to the main street. Doorway strings still fire independently.
  const sites=[[1.15,3,2],[-4.22,-.04,2],[4.04,3.24,1],[-2.86,4.27,1],[2.13,3.17,0],[-5.1,.59,0]]
  sites.forEach(([x,z,n],j)=>place(j,n,x,z,(j%3-1)*.146))
  for(const b of t.homes){
    if(b.left||skip?.has(b.id))continue
    const {x,z}=doorway(b)
    const dx=x-origin.x,dz=z-origin.z,angle=b.rot*PI/2-r,lx=dx*c-dz*s,lz=dx*s+dz*c
    const tier=b.merged?Math.min(4,b.merged+1):b.type==='court'?1:0
    gates.push({x,z,lx,lz,angle,id:b.id,home:b,active:occupied(t,b),tier,
      phase:hash(b.id,6),boxes:[],shots:[]})
  }
  // Reserve one pitch per occupied home before placing extra cases.
  // A blocked frontage can use a side alley or the rear lane.
  for(let j=0;j<SALVOS[SALVOS.length-1].length;j++)for(const gate of gates){
    const {id,home,tier,angle,lx,lz}=gate,plan=SALVOS[tier][j]
    if(!gate.active||!plan)continue
    const [size,side]=plan,slot=10+id*11+j
    const pitch=(x,z)=>place(slot,size,lx+x*cos(angle)+z*sin(angle),lz+z*cos(angle)-x*sin(angle),angle,true)
    let box=pitch(tier?side:-.29,.48)
    if(!box){
      const edge=home.w/2+.44,sign=side>0?1:-1
      box=pitch(edge*sign,-home.d/2)||pitch(-edge*sign,-home.d/2)||pitch(side,-home.d-.4)
    }
    if(box)gate.boxes.push(box)
  }
  for(const gate of gates){
    if(!gate.active)continue
    const {id,home,tier}=gate
    gate.box=gate.boxes[0]
    if(!gate.box){
      // A tightly packed row can share one open street corner.
      let near=6
      for(const b of boxes){
        const gap=hypot(b.x-gate.x,b.z-gate.z)
        if(gap<near){gate.box=b;near=gap}
      }
      if(!gate.box)continue
    }
    for(const [j,[,side,delay]] of SALVOS[tier].entries()){
      const slot=10+id*11+j
      const box=gate.boxes.find(b=>b.slot===slot)||{...gate.box,slot,isGate:true}
      box.delay=delay
      // Aim away from the actual wall, including side and rear sites.
      const dx=box.x-home.x-home.w*.5,dz=box.z-home.z-home.d*.5
      const normal=Math.abs(dx)>Math.abs(dz)?Math.sign(dx)*PI/2:dz<0?PI:0
      box.aim=normal-r
      box.fan=Math.sign(side)
      gate.shots.push(box)
      // Wealthy households follow the first pair with a fan of staggered
      // shots from different tubes, without stacking boxes on the road.
      if(tier>=2&&j>=2){
        box.fan=side?Math.sign(side):-1
        gate.shots.push({...box,slot:slot+5,delay:delay+.32,fan:side?box.fan*.28:1})
        if(!side&&tier===4)gate.shots.push({...box,slot:slot+6,delay:delay+.64,fan:.14})
      }
    }
  }
  return {boxes,gates}
}

export function muzzle(b,round){
  const n=b.tubes,i=(round*5+b.slot)%(n*n),spacing=b.width*.79/n
  const u=(i%n-(n-1)*.5)*spacing,v=(floor(i/n)-(n-1)*.5)*spacing
  return {x:b.lx+u*cos(b.angle)+v*sin(b.angle),y:b.y+b.height+.018,
          z:b.lz+v*cos(b.angle)-u*sin(b.angle)}
}

export function casework(boxes,mat){
  const result=new Group(),matrix=new Matrix4(),gold=0xffc155,ink=0x2c1921
  for(const size of SIZES.keys()){
    const group=boxes.filter(b=>b.size===size)
    if(!group.length)continue
    const m=new Brush(501),[w,h,n]=SIZES[size]
    const side=[0xd33d2c,0x286b88,0xb01e1c][size],pitch=w*.79/n
    m.box(0,.014,0,w+.036,.028,w+.036,0x67352a)
    m.box(0,h*.5,0,w,h,w,side)
    for(const y of [.112,.783,.908])m.box(0,y*h,0,w+.014,.037*h,w+.014,gold)
    m.box(0,h-.007,0,w*.91,.016,w*.91,0x6f2521)
    for(let i=0;i<n*n;i++){
      const x=(i%n-(n-1)*.5)*pitch,z=(floor(i/n)-(n-1)*.5)*pitch
      m.post(x,h-.004,z,pitch*.453,.022,0xda9d60,8)
      m.fan(x,h+.0185,z,pitch*.358,pitch*.358,ink,0,8)
    }
    for(let j=0;j<4;j++){
      const a=j*PI/2,radius=w*.5+.002
      m.push(radius*sin(a),h*.46,radius*cos(a),a)
      const u=h*.295
      const diamond=(k,z,c)=>m.quad([0,-k,z],[k,0,z],[0,k,z],[-k,0,z],c)
      diamond(u,0,gold);diamond(u*.8,.002,0xc4291d)
      for(let i=0;i<8;i++){
        const pt=(a,f)=>[u*f*sin(a),u*f*cos(a),.004]
        m.tri(pt((i-.85)*TAU/8,.225),pt(i*TAU/8,.588),pt((i+.85)*TAU/8,.225),gold)
      }
      m.pop()
    }
    m.beam([w*.44,h*.88,-w*.42],[w*.63,h*1.13,-w*.35],.007,0x658051,5)
    m.kinds.fill(21)
    const mesh=new InstancedMesh(m.geo(),mat,group.length)
    group.forEach((b,i)=>mesh.setMatrixAt(i,matrix.makeRotationY(b.angle).setPosition(b.lx,b.y,b.lz)))
    result.add(mesh)
  }
  result.name='烟花箱'
  return result
}
