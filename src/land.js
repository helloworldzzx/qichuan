import {SIZE,hash,cellRandom,noise,clamp,smooth,idx,inside,around} from './world.js'
import {Brush,TAU,blend,shift} from './mesh.js'
import {shrub,reed,tree,stone,deciduous} from './flora.js'
import {BOOK} from './catalog.js'
import * as T from 'three'
import {regionalColor,distantLand,localDetail,regionalRim} from './regionalLand.js'
import {streetTree,surface,breakwater} from './regionalStreets.js'
function treeScale(t,i){
  const planted=t.s?.sprouts?.[i]
  return planted==null?1:Math.min(1,.25+.125*Math.floor((t.s.day-planted)/5))
}
export const SEA=-.16
const {cos,sin,PI}=Math
// Keep the survey grid intact. Only the scenery beyond the valley changes.
// A high spring feeds a bedrock lip. Both the ridge and the water surface
// use the same asymmetric shoreline, including at the two ends of the pool.
export const crest=9.65
function source(up){
  const f=clamp((up-4.35)/6)
  const width=1.07-.29*sin(f*TAU)+1.16*sin(PI*f)**2-.94*smooth(.77,1,f)+.11*sin(27*f)
  return {x:-1.24*sin(PI*f)+.69*sin(f*TAU)+.13*sin(21*f),w:width}
}
function rangeHeight(world,x,z,h){
  const distance=Math.max(-x,-z,x-SIZE,z-SIZE)
  if(distance<=0)return h
  const seed=world.seed
  const warp=noise(x*.054,z*.054,seed+51)*7
  const fold=(scale,n)=>1-Math.abs(2*noise((x+warp)*scale,(z-warp)*scale,seed+n)-1)
  const mass=noise(x*.049,z*.049,seed+31)
  const summit=(.19+mass*.81)*(3+9*fold(.083,72)+2.7*fold(.24,53)+fold(.57,43))
  const relief=summit*(.42+.67*smooth(7,26,distance))
  const y=h+(relief-h)*smooth(0,4,distance)
  if(z<0){
    const up=-z,u=x-world.stream(0),dx=Math.abs(u)
    // Let the distant range fall away behind this summit, even at a low camera pitch.
    const back=y*(1-.76*smooth(11,25,up)*smooth(44,9,dx))
    if(up>24||dx>16)return back
    const stream=source(up)
    const side=Math.abs(u-stream.x)-stream.w
    const split=smooth(-.21,.59,side+.21*sin(x*4.17+z*1.2))
    const edge=.45*fold(.22,14)+.29*fold(.45,84)
    const lip=3.38+.11*sin(x*2.7)-split*(1.18+edge+.51*sin(x*1.7))
    const skirt=smooth(lip,4.21-.38*split,up)
    const span=Math.hypot(u*.85,Math.max(0,up-7))
    const spine=smooth(2.5,6,span)*(.87*sin(x*.85+z*.29)+.8*fold(.21,21)+.85*fold(.44,27))
    const top=crest-.49+split*(.71+edge)-smooth(2.4,11,span)*(7.38-1.7*fold(.18,8))+spine
    const bed=top+.92*smooth(9.6,10.7,up)
    const cut=smooth(15,6,dx)*smooth(22,12,up)*smooth(0,1.27,up)
    return back+(bed*skirt-back)*cut
  }
  return y
}
// Local +Z points into the valley. Find every open boundary of the actual
// river grid, including legacy cross streams and the occasional side branch.
const mouths=new WeakMap()
export function riverMouths(world){
  if(mouths.has(world))return mouths.get(world)
  const ports=[]
  for(let side=0;side<4;side++){
    const angle=side*PI/2,c=Math.round(cos(angle)),s=Math.round(sin(angle))
    const point=u=>[SIZE*.5*(1-s)+c*(u-SIZE*.5),SIZE*.5*(1-c)-s*(u-SIZE*.5)]
    let start=-1
    for(let i=0;i<=SIZE;i++){
      const [x,z]=point(i+.5)
      const wet=i<SIZE&&world.bank(x+s*.5,z+c*.5)<0
      if(wet&&start<0)start=i
      if(!wet&&start>=0){
        const [x,z]=point((start+i)/2),r=(i-start)*.5
        if(side||Math.abs(x-world.stream(0))>r+1.42)ports.push({x,z,r:Math.max(.94,r),angle,c,s})
        start=-1
      }
    }
  }
  mouths.set(world,ports)
  return ports
}
function channel(world,x,z){
  if(x>=0&&z>=0&&x<=SIZE&&z<=SIZE)return 9
  let edge=9
  for(const p of riverMouths(world)){
    const a=x-p.x,b=z-p.z,depth=-(a*p.s+b*p.c)
    if(depth<0||depth>5.2)continue
    const cross=Math.abs(a*p.c-b*p.s)
    edge=Math.min(edge,Math.max(cross-p.r*(1.07-.055*depth),depth-4.1))
  }
  return edge
}
// A continuous cap covers the cut in the height field all the way back to
// solid ground. The underside meets the exact vertices of the tunnel arch.
function caveRoof(m,r,h,arch){
  const rows=[],last=11
  for(let j=0;j<=last;j++){
    const row=[],depth=j/last
    for(let i=0;i<=16;i++){
      const [x,y]=arch(i),u=x/r,edge=Math.abs(u)
      const brow=-.33-.18*hash(i,8)-.12*edge
      const z=brow-(7.4+.72*sin(i*.72)+brow)*depth
      const width=.46+1.49*smooth(0,.5,depth)
      const raise=smooth(0,.53,depth)*(.64+h*.26-.7*edge)
      const fold=.35*noise(x*.77,z*.91,73)+.34*hash(i,j,79)
      const crown=y+.44+raise+fold+.39*sin(i*1.93+j*.53)*depth
      const top=crown-(crown+.78)*smooth(.66,1,depth)
      const v=[x+u**3*width,top,z]
      const tint=blend(0x3f6060,0x6b877a,clamp(fold+.14*cos(i)))
      row.push(v)
      if(i&&j)m.quad(rows[j-1][i-1],row[i-1],v,rows[j-1][i],tint,4)
    }
    rows.push(row)
  }
  for(let i=0;i<16;i++){
    const a=arch(i),b=arch(i+1),p=rows[0][i],q=rows[0][i+1]
    const lower=(v,y)=>[v[0],y-.014,v[2]-.16]
    const u=lower(p,a[1]),v=lower(q,b[1])
    m.quad(p,q,v,u,0x577367,4,0x476865,0x344d48,0x344d48)
    m.quad(u,v,b,a,0x314e4b,0,0x314e4b,0x254342,0x254342)
  }
  for(const i of [0,16])for(let j=0;j<last;j++){
    const a=rows[j][i],b=rows[j+1][i],side=i?-1:1
    const foot=v=>[v[0]+side*.83,-.78,v[2]]
    m.quad(a,b,foot(b),foot(a),0x44645a,4)
  }
}
export function karst(m,p){
  const rock=[0x476565,0x3b5d62,0x45675c,0x567969,0x6b8879]
  const r=p.r+.17,h=1.98+.32*r
  m.push(p.x,0,p.z,p.angle)
  const arch=(i,k=1,d=-1.64)=>{
    const theta=i*PI/16
    return [r*k*cos(theta),-.21+h*k*sin(theta)*(.99+.055*cos(7*theta)),d]
  }
  caveRoof(m,r,h,arch)
  for(let i=0;i<16;i++){
    const a=arch(i),b=arch(i+1),u=arch(i,.8,-3.2),v=arch(i+1,.8,-3.2)
    m.quad(a,b,v,u,0x274c4c,0,0x274347,0x112728,0x112728)
    m.tri([0,-.37,-3.22],u,v,0x193c3e,0,0x0e2529,0x0e2529)
    const top=arch(i,1.04,-1.53),q=arch(i+1,1.04,-1.53)
    m.blob((top[0]+q[0])/2,(top[1]+q[1])/2,-1.57,.29*r,.42+.12*r,.87,m.pick(rock),4,.24)
    const [x,y]=arch(i,1.52)
    m.blob(x,y,-2.22,.52*r,.88,1.29,m.pick(rock),4,.28)
    if(i>1&&i<14&&i%3!==0){
      const l=m.range(.177,.84)
      m.beam([a[0],a[1]+.2,-1.09],[a[0]+.045,a[1]-l,-1.24],.095,0x4c685b,6,.011,3)
      for(let n=0;n<3;n++)m.blob(a[0]+.045,a[1]-l*n/3,-1.14,.089,.114,.094,0x496452,3)
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<20;i++){
      const x=(.96+m.r()*.65)*r*side,z=m.range(-2.6,-.22)
      const w=m.range(.3,.98),y=m.range(0,1.42)*Math.min(1,-z)
      m.blob(x,y,z,w,w*m.range(.87,1.45),w,m.pick(rock),4,.23)
    }
    tree(m,r*side*1.18,1.716,-1.48,'pine',1.54,true)
  }
  // The recessed wall is partly hidden by uneven ledges, wet limestone,
  // hanging roots and two thin falls running into the stream.
  for(let j=0;j<13;j++){
    const t=(j-6)/6,x=t*r*.83
    const height=.13+.23*hash(j,51)+.46*t*t
    m.blob(x,SEA-.07,-2.97+.253*cos(2.43*j),r*.202,height,.51,0x24484a,4,.24)
  }
  for(const s of [-1,1]){
    const x=s*r*.54,y=h*(s<0?.66:.78)
    for(let j=0;j<3;j++){
      const u=x+.053*j,w=j===1?.041:.017
      const z=-1.77+.12*j
      m.quad([u,y,z],[u+w,y,z],[u+w+.036*s,SEA,z+.39],[u-.031+.036*s,SEA,z+.39],0x467b7a,17,0x345860,0x88beb5,0xa0cbbf)
      m.fan(u+.036*s,SEA+.029,z+.39,.14+.05*j,.081,0xa2d0c8,12,9)
    }
  }
  for(const i of [3,4,6,10,11,12,13]){
    const [x,y]=arch(i,1.01)
    const green=[0x305f48,0x52774c,0x64865b]
    for(let j=0;j<3;j++){
      const a=x+.098*(j-1),z=-.54-.063*j,len=.47+hash(i,j,117)*1.16
      const tip=a+sin(i*3.8+j)*.106
      m.beam([a,y+.22,-.96],[a,y,z],.024,0x455e3c,4,.018)
      m.beam([a,y,z],[tip,y-len,z+.068],.018,0x3c593c,4,.008)
      for(let n=0;n<6;n++){
        const t=n/6
        m.blob(a+(tip-a)*t+.043*cos(n*PI),y-len*t,z+.054*t,.089-.044*t,.116-.048*t,.063,green[(i+j+n)%3],2)
      }
    }
  }
  for(let i=0;i<13;i++){
    const u=m.range(-.81,.81),z=m.range(-1.31,-.18)
    m.fan(u*r,SEA+.013,z,.169,.036,0xa1d7cf,12,8)
  }
  m.pop()
}

export function groundY(world,x,z) {
  const bank=world.bank(x,z)
  const h=world.rock(x,z)
  if(world.coast||world.desert)return -.40+.399*smooth(-.56,.39,bank)+Math.max(0,distantLand(world,x,z,h,bank)-.072)
  const y=-.388+.387*smooth(-.54,.374,bank)+Math.max(0,rangeHeight(world,x,z,h)-.073)
  const port=channel(world,x,z)
  if(port<.55)return y+(-.43-y)*smooth(.55,-.19,port)
  if(z<0&&z>-4.1)return y+(-.39-y)*smooth(0,.55,-z)*smooth(4.1,3.42,-z)*smooth(2.48,1.42,Math.abs(x-world.stream(0)))
  return y
}
function colorAt(world,x,z,h,water) {
  const n=world.seed,a=noise(x*.219,z*.219,n+6),b=noise(x*.534,z*.534,n+8)
  const g=(a+b*.41+noise(x*1.399,z*1.399,n+5)*.32)/1.73
  let c=blend(0x5a904b,0xc9c86d,smooth(.15,.89,g))
  if(water<1.12)c=blend(0xd2ba84,c,smooth(.205,.996,water+.28*(b-.49)))
  if(h>.016) {
    const rock=blend(0x326478,0x9bb6a0,noise(x*.87,z*.87,n+9))
    const green=blend(0x276358,0x709674,b)
    c=blend(c,blend(rock,green,smooth(.27,.657,a+b*.27-h*.035)),smooth(.029,.85,h))
  }
  const distance=Math.max(-x,-z,x-SIZE,z-SIZE)
  if(distance>0){
    const crag=blend(0x255152,0x739486,.24+.65*g)
    const haze=smooth(6,32,distance)*.81+.13*smooth(8,1,h)
    c=blend(c,blend(crag,0xc1d6cd,haze),smooth(0,6,distance))
  }
  return c
}
export function terrain(world,paints) {
  const land=new Brush(),lake=new Brush()
  const pad=120
  const values=[]
  for(let i=-pad;i<-24;i+=4)values.push(i)
  for(let i=-24;i<-13;i++)values.push(i)
  for(let i=-39;i<-3;i++)values.push(i/3)
  for(let i=-3;i<=(SIZE+1)*3;i++)values.push(i/3)
  for(let i=3*SIZE+4;i<(SIZE+6)*3;i++)values.push(i/3)
  for(let i=SIZE+6;i<=SIZE+24;i++)values.push(i)
  for(let i=SIZE+28;i<=SIZE+pad;i+=4)values.push(i)
  const ledges=[]
  const regional=world.coast||world.desert
  let prev=null
  for(let i=0;i<values.length;i++){
    let row=[]
    for(let j=0;j<values.length;j++){
      const x=values[j]+(hash(j,i,1)-.5)*.156,z=values[i]+(hash(j,i,2)-.5)*.156
      const h=groundY(world,x,z),bank=regional?world.bank(x,z):Math.min(channel(world,x,z),z<0&&z>-4?Math.min(world.bank(x,z),Math.abs(x-world.stream(0))-2):world.bank(x,z))
      const c=regional?regionalColor(world,x,z,h,bank):colorAt(world,x,z,h,bank)
      const pt={xyz:[x,h,z],c,bank}
      const range=Math.max(-x,-z,x-SIZE,z-SIZE)
      if(!regional&&range>1&&range<17&&h>1&&h<12&&hash(i,j,39)<(range<6?.076:.39)){
        ledges.push(pt.xyz)
      }
      row.push(pt)
      if(!i||!j)continue
      const a=prev[j-1],b=prev[j],e=row[j-1],d=pt
      if((j+i)%2)land.quad(a.xyz,e.xyz,d.xyz,b.xyz,a.c,4,e.c,d.c,b.c)
      else land.quad(e.xyz,d.xyz,b.xyz,a.xyz,e.c,4,d.c,b.c,a.c)
      if(Math.min(a.bank,b.bank,d.bank,e.bank)<.581) {
        for(const o of [a,e,b,e,d,b])lake.vertex([o.xyz[0],SEA,o.xyz[2]],0xffffff,-o.bank)
      }
    }
    prev=row
  }
  const floor=land.mesh(paints.mat,false,true)
  const river=lake.mesh(paints.water,false,false)
  // Adjacent terrain triangles share positions but have separate color attributes.
  const {position,normal}=floor.geometry.attributes
  const normals=new Map()
  const keys=[]
  for(let i=0;i<position.count;i++){
    const key=Math.round(position.getX(i)*1000)*200000+Math.round(position.getZ(i)*1000)
    keys.push(key)
    if(!normals.has(key))normals.set(key,new T.Vector3())
    normals.get(key).add(new T.Vector3().fromBufferAttribute(normal,i))
  }
  for(const v of normals.values())v.normalize()
  keys.forEach((k,i)=>{const v=normals.get(k);normal.setXYZ(i,v.x,v.y,v.z)})
  floor.name='大地'
  river.name='碧水'
  const ridge=new Brush(world.seed+324),pines=[]
  if(regional){
    floor.name=world.coast?'白沙海岸':'流金沙丘'
    river.name=world.coast?'潮汐海湾':'绿洲泉水'
    regionalRim(ridge,world,groundY)
    floor.add(ridge.mesh(paints.mat,false,true))
    return {floor,river}
  }
  for(const [x,h,z] of ledges){
    if(z<0&&Math.abs(x-world.stream(0)-source(-z).x)<source(-z).w+1.22)continue
    if(noise(x*.26,z*.26,world.seed+61)<.46)continue
    const slope=Math.max(...around.map(([u,v])=>Math.abs(groundY(world,x+.52*u,z+.52*v)-h)))
    if(slope>.76)continue
    const r=ridge.range(.31,.69)
    ridge.blob(x,h-.17,z,r,.29,r*.84,0x375d50,3,.17)
    const first=ridge.kinds.length
    tree(ridge,x,h-.25,z,'pine',ridge.range(1.22,2.56),true)
    pines.push([first,ridge.kinds.length,h])
  }
  const spring=world.stream(0)
  for(const side of [-1,1])for(let j=0;j<105;j++){
    const x=spring+side* ridge.range(3.28,10.36),z=-ridge.range(1.2,9.77)
    const y=groundY(world,x,z)
    if(y<1.35||Math.abs(x-spring-source(-z).x)<source(-z).w+1.12)continue
    const size=ridge.range(.36,1.2)
    ridge.blob(x,y-.18,z,size,size*1.37,size*.83,ridge.pick([0x446465,0x456462,0x66856b,0x4c7667]),4,.2)
    if(j%4===0&&y<crest-1)tree(ridge,x,y+size*.71,z,'pine',ridge.range(.91,1.86),true)
  }
  waterfall(ridge,spring)
  for(const port of riverMouths(world))karst(ridge,port)
  const skyline=ridge.mesh(paints.mat,false,true)
  // Negative V marks trees on the outer slopes. Shift the entire trunk and
  // canopy by the change in ground level instead of squashing their height.
  const roots=new Float32Array(ridge.kinds.length*2)
  for(const [first,end,h] of pines)for(let j=first;j<end;j++){
    roots[j*2]=h;roots[j*2+1]=-1
  }
  skyline.geometry.setAttribute('uv',new T.BufferAttribute(roots,2))
  floor.add(skyline)
  return {floor,river}
}
function waterfall(m,x){
  m.push(x,0,0)
  const rocks=[0x325456,0x4d716c,0x4c6c61,0x748c80,0x476062]
  // Broken ledges on either side of the fall with small pines rooted in the seams.
  for(const side of [-1,1]){
    for(let i=0;i<27;i++){
      const h=m.range(.05,1),r=m.range(.43,1.12)
      const z=-1.05-2.96*h+.38*sin(i),u=side*(1.37+r*.86+m.range(.07,1.88))
      const top=h*(crest-.59)+m.range(-.5,.42)
      m.blob(u,top-r*1.5,z,r,1.96*r,r*1.18,m.pick(rocks),4,.21)
      m.blob(u,top-.41*r,z,r*.85,.36*r,r*.92,m.pick(rocks),4,.29)
      if(i%4===0){
        m.blob(u,top-.112,z,r*.7,.2*r,r*.63,0x53755b,3)
        if(i%8===0&&h<.84)tree(m,u,top-.11,z,'pine',m.range(.72,1.31),true)
      }
    }
    for(let i=0;i<39;i++){
      const up=m.range(4.29,10.57),p=source(up)
      const u=p.x+side*(p.w+m.range(.19,.65)),r=m.range(.31,.92)
      m.blob(u,crest-.1,-up,r,r*m.range(.56,1.12),r*.89,m.pick(rocks),4,.23)
      if(i%4===0)m.blob(u,crest+r*.52,-up,r*.82,.105,r*.67,0x668461,3,.19)
      if(i%12===1&&up>5.8)tree(m,u,crest+r*.43,-up,'pine',m.range(.87,1.52),true)
    }
  }
  for(let i=-3;i<=3;i++)m.blob(i*.38,crest-.09,-10.42,.53,.54,.66,m.pick(rocks),4,.22)
  const lip=(u,t)=>{
    const y=crest-(crest+.31)*t*t
    const w=1.07+.25*t*t+.061*t*cos(u*9)
    return [u*w+.098*t*t*sin(t*4.3),y,-4.35+2.68*t-.105*sin(u*6)+.24*t*sin(u*7)+.11*t*sin(t*5+u*13)]
  }
  const pool=(u,t)=>{
    if(t===0)return lip(u,0)
    const up=4.35+t*6,p=source(up)
    return [p.x+u*(p.w+.16*smooth(0,.18,t)),crest+.034*t,-up+.052*sin(u*6)]
  }
  const hue=(u,t)=>blend(0x186076,0x8acfc5,clamp(.043+.44*u*u+.88*smooth(.29,0,t)))
  for(let j=-16;j<16;j++){
    const l=j/16,r=l+1/16
    for(let i=0;i<26;i++){
      const a=i/26,b=(i+1)/26
      m.quad(pool(l,b),pool(l,a),pool(r,a),pool(r,b),hue(l,b),19,hue(l,a),hue(r,a),hue(r,b))
    }
    const c=m.pick([0x75bcca,0xc4e9df,0xa3d9db,0x94cdd1,0x669da9])
    for(let i=0;i<19;i++){
      const a=i/19,b=(i+1)/19
      m.quad(lip(l,a),lip(l,b),lip(r,b),lip(r,a),c,17)
    }
    for(let i=0;i<5;i++){
      const z=m.range(-2.32,-.94)+.17*sin(j*.26),size=m.range(.07,.234)
      m.blob(l*1.46,m.range(-.17,.066),z,size,size*.88,size*1.16,0xd4f4ed,18)
      if(i===0)m.blob(l*1.35,m.range(.05,.44),z-.22,.032,.055,.039,0xd6f7f1,18)
    }
  }
  m.pop()
}
function lilypad(m,x,z) {
  const c=m.pick([0x81a64c,0xbbc653,0x639354,0x5e8b41])
  const w=m.range(.055,.139)
  m.fan(x,SEA+m.range(.008,.019),z,w,w*.89,c,3,9)
  if(m.r()<.145) {
    m.post(x,SEA,z,.007,.067,0x5a8f56,4)
    m.blob(x,SEA+.074,z,.045,.047,.049,m.pick([0xff9c9e,0xffdbe2,0xfffcf2]),0,.157)
  }
}
function patch(m,x,z,r) {
  const c=m.pick([0xe2bb46,0xece8b6,0xffebb2,0xfdf2d1,0xffce71,0xdc7442])
  for(let i=0;i<10;i++){
    const a=m.r()*TAU,l=m.r()*r,px=x+cos(a)*l,pz=z+sin(a)*l
    const h=m.range(.071,.134)
    m.tri([px-.027,0,pz],[px+.017,0,pz+.016],[px,h,pz],0x728b3e,9)
    m.tri([px-.033,h,pz],[px+.031,h+.013,pz+.019],[px+.029,h-.034,pz-.017],c)
  }
}
function landDetail(m,town,x,z) {
  const world=town.world,i=idx(x,z),t=world.land[i]
  m.r=cellRandom(world.seed,x,z)
  if(town.carried?.has(i))return
  const res=town.resources[i],reserved=town.reservedTrees?.get(i)
  if(reserved){
    m.push(x+.5,0,z+.5,reserved.rot*PI/2)
    if(world.coast||world.desert)streetTree(m,world.coast,reserved)
    else tree(m,0,0,0,reserved.type,(['pine','ginkgo','bamboo'].includes(reserved.type)?1.942:1.563)*(.25+.125*Math.floor((reserved.age??30)/5)))
    m.pop()
    return
  }
  if(world.coast||world.desert)return localDetail(m,town,x,z,groundY,treeScale(town,i))
  if(t.ground==='water') {
    for(let j=0;j<5;j++) {
      const xx=x+m.r(),zz=z+m.r()
      if(Math.abs(world.bank(xx,zz)+.483)<.484&&m.r()<.48)lilypad(m,xx,zz)
    }
    return
  }
  const xx=x+m.range(.313,.69),zz=z+m.range(.291,.71)
  const yy=groundY(world,xx,zz),hill=t.ground==='hill'
  const rand=m.r()
  if(res==='wood'&&!hill) {
    const far=Math.hypot(x-23,z-24)>15.7
    let kind='broad'
    if(t.water<1.23&&m.r()<.58)kind='willow'
    else if(rand<.128||x===26&&z===23)kind='cherry'
    else if(rand<.264)kind='pine'
    else if(rand<.406)kind='fir'
    else if(rand<.507)kind='bamboo'
    const h=m.range(1.127,2.209)*(kind==='bamboo'?1.19:kind==='fir'?1.234:kind==='pine'?1.081:.926)
    tree(m,xx,yy-.025,zz,kind,h*treeScale(town,i),far)
    if(m.r()<.427&&!hill)shrub(m,xx+.228,yy,zz+.186,m.range(.29,.644))
  }
  if(res==='stone'&&!hill)stone(m,xx,yy,zz,m.range(.613,1.071))
  if(hill){
    if(yy>.24&&m.r()<.29)tree(m,xx,yy-.19,zz,'pine',m.range(.72,1.49),true)
    return
  }
  const sprigs=t.water<1.62?8:4
  for(let i=0;i<sprigs;i++) {
    const px=x+m.r(),pz=z+m.r(),bank=world.bank(px,pz),h=groundY(world,px,pz)
    const r=m.r()
    if(bank<-.039){
      if(bank>-.363&&r<.67)lilypad(m,px,pz)
      continue
    }
    if(bank<.615){
      if(r<.211)m.blob(px,h-.01,pz,m.range(.077,.244),m.range(.076,.226),m.range(.081,.206),m.pick([0xb8b19a,0x998e76,0xaf9c86]),0,.33)
      else if(r<.72) reed(m,px,h-.016,pz,m.range(.156,.522),m.pick([0x83a24a,0x748c46,0xccad4b,0xadac44]))
      else if(r<.82)shrub(m,px,h-.02,pz,m.range(.25,.52))
    } else if(r<.011)patch(m,px,pz,m.range(.157,.316))
    else if(r<.05)shrub(m,px,h-.012,pz,m.range(.17,.357))
    else if(r<.095)m.blob(px,h,pz,.072,.054,.067,0xacac8d)
    else if(r<.83){
      const c=m.pick(deciduous)
      if(r<.27)reed(m,px,h-.01,pz,m.range(.066,.188),c)
      else {
        for(let a=0;a<3;a++) {
          const s=m.range(.035,.074),x0=px+m.range(-.073,.073),z0=pz+m.range(-.046,.046)
          m.tri([x0-s*.49,h+.007,z0],[x0+s*.65,h+.007,z0+s*.41],[x0,h+.007,z0-s*.51],m.color(0xb3ba69,.192),4)
        }
      }
    }
  }
}
// Ground detail is seeded per cell. Keep one draw call per chunk, copying
// unchanged triangles (including normals) instead of modelling 64 cells again.
function patchChunk(geometry,old,offsets,edits){
  const size=offsets.at(-1)
  for(const [name,attr] of Object.entries(geometry.attributes)){
    const stride=attr.itemSize,prior=old.mesh.geometry.attributes[name].array
    const next=new Float32Array(size*stride)
    for(let i=0;i<edits.length;i++){
      const count=offsets[i+1]-offsets[i]
      if(!count)continue
      const source=edits[i]<0?prior:attr.array
      const start=(edits[i]<0?old.offsets[i]:edits[i])*stride
      next.set(source.subarray(start,start+count*stride),offsets[i]*stride)
    }
    geometry.setAttribute(name,new T.BufferAttribute(next,stride))
  }
  geometry.computeBoundingSphere()
}
export class Lands {
  constructor(el,town,paints) {
    this.group=el
    this.paints=paints
    this.chunks=new Map()
    this.sync(town)
  }
  sync(town) {
    const part=8
    let changed=false
    for(const i of town.carried||[])if(!town.s.clearing.includes(i)&&!town.byCell[i]?.clear?.some(row=>row[0]===i))town.carried.delete(i)
    for(let z=0;z<SIZE;z+=part)for(let x=0;x<SIZE;x+=part) {
      const key=idx(x,z),old=this.chunks.get(key),cells=[]
      let dirty=!old
      for(let v=z;v<z+part;v++)for(let u=x;u<x+part;u++){
        const i=idx(u,v),reserved=town.reservedTrees?.get(i)
        const kind=town.carried?.has(i)?'-':reserved?[reserved.type,reserved.rot,reserved.age].join(':'):
          town.resources[i]==='wood'?treeScale(town,i):town.resources[i]||(town.at(u,v)?'b':'_')
        if(!dirty&&old.cells[cells.length]!==kind)dirty=true
        cells.push(kind)
      }
      if(!dirty)continue
      changed=true
      const m=new Brush(),offsets=[0],edits=[]
      for(let j=0;j<cells.length;j++){
        if(old&&old.cells[j]===cells[j]){
          edits.push(-1)
          offsets.push(offsets[j]+old.offsets[j+1]-old.offsets[j])
        }else{
          edits.push(m.kinds.length)
          if(cells[j]!=='b'&&cells[j]!=='-')landDetail(m,town,x+j%part,z+Math.floor(j/part))
          offsets.push(offsets[j]+m.kinds.length-edits[j])
        }
      }
      const mesh=m.mesh(this.paints.mat)
      if(old){
        patchChunk(mesh.geometry,old,offsets,edits)
        this.group.remove(old.mesh)
        old.mesh.geometry.dispose()
      }
      mesh.name='草木'+key
      this.chunks.set(key,{mesh,cells,offsets})
      this.group.add(mesh)
    }
    return changed
  }
}
export function paving(town,mat) {
  const m=new Brush(1348)
  const {coast,desert}=town.world
  for(const b of town.groups.levee||[])for(const [dx,dz] of [[0,1],[1,0],[1,1],[1,-1]]){
    const other=town.at(b.x+dx,b.z+dz)
    if(other?.type!=='levee'||other.left)continue
    if(dx&&dz&&[town.at(b.x+dx,b.z),town.at(b.x,b.z+dz)].some(q=>q?.type==='levee'))continue
    m.push(b.x+.5+dx/2,0,b.z+.5+dz/2,Math.atan2(-dz,dx))
    const length=Math.hypot(dx,dz)
    if(coast||desert){breakwater(m,coast,length,true);m.pop();continue}
    for(let r=0;r<4;r++)m.box(0,.055+.115*r,0,length,.112,.718,m.color(0x89847a))
    m.box(0,.465,0,length,.045,.74,0xc5bca5)
    m.pop()
  }
  for(const b of town.s.buildings) {
    if(b.left||!['road','dirt'].includes(b.type))continue
    const x=b.x+.5,z=b.z+.5
    const [e,s,w,n]=around.map(([dx,dz])=>!!town.at(b.x+dx,b.z+dz))
    const ns=n||s,ew=e||w
    const along=ns&&!ew
    m.push(x,.014,z,along?PI/2:0)
    const prev=along?s:w,next=along?n:e,left=along?w:n,right=along?e:s
    const l=prev?-.502:-.357,r=next?.502:.361,a=left?-.501:-.341,p=right?.5:.34
    if(coast||desert){surface(m,coast,b.type==='dirt',l,r,a,p);m.pop();continue}
    if(b.type==='dirt'){
      m.slab((r+l)/2,0,(a+p)/2,r-l,p-a,0xb58652,5)
      for(const dz of [-.17,.17])m.slab((r+l)/2,.004,dz,r-l,.074,0xc99e68,5)
      m.pop();continue
    }
    m.slab((r+l)/2,0,(a+p)/2,r-l,p-a,0xa39074,11)
    const N=3
    for(let i=0;i<N;i++){
      const zz=mix1(a,p,(i+.5)/N)
      const k=m.range(.314,.697),col=i===1?0xcaba99:0xcec1a7
      for(let j=0;j<2;j++) {
        const w=(r-l)*(j===0?k:1-k),px=j===0?l+w*.5:r-w*.5
        m.box(px,.013+m.r()*.005,zz,w-.01,.029,(p-a)/N-.009,m.color(col,.068),11,.855,false)
      }
    }
    for(const [f,yes] of [[-1,left],[1,right]])if(!yes){
      const zz=f*.377
      for(let i=0;i<6;i++)m.blob(m.range(-.5,.5),-.024,zz+m.range(-.021,.032),.069,.049,.067,m.color(0xb39e7a,.1),11)
      if(m.r()<.6)reed(m,.279,-.025,zz,.098,0x97a538)
    }
    m.pop()
  }
  return m.mesh(mat,false,true)
}
const mix1=(a,b,t)=>a+(b-a)*t
