import {SIZE,noise,smooth,clamp,idx} from './world.js'
import {TAU,blend,shift} from './mesh.js'
import {palm,rosette,coastalTree,cactus} from './regionalPlants.js'

const {sin,cos}=Math
export function distantLand(w,x,z,h,bank){
  const out=Math.max(-x,-z,x-SIZE,z-SIZE)
  if(out<=0)return h
  const n=noise(x*.068,z*.068,w.seed+73)
  if(w.coast){
    if(bank<.48)return 0
    return h+smooth(0,9,out)*smooth(.48,6,bank)*(1.7+7*n)
  }
  const swell=.6+.4*cos(.49*z+.144*x+2.6*sin(x*.144+w.phase))
  const wall=smooth(.49,.68,n)*(4.7+3.6*n)
  const ridge=1+wall+swell*(1.8+2.9*n)
  return h+(ridge-h)*smooth(0,9,out)
}

export function regionalColor(w,x,z,h,bank){
  const n=noise(x*.29,z*.29,w.seed+6),l=noise(x*.82,z*.82,w.seed+31)
  const wash=.66*n+.34*l
  const out=Math.max(-x,-z,x-SIZE,z-SIZE)
  let c
  if(w.coast){
    const grass=blend(0x549852,0xc6cb63,wash)
    const sand=blend(0xe9b876,0xffe6ac,wash)
    c=blend(sand,grass,smooth(1.05,3.33,bank+n*1.31-.58))
    if(h>.02)c=blend(c,blend(0x415e64,0x89a954,wash),smooth(.02,1.3,h))
  }else{
    const dunes=blend(0xe49548,0xffdc8a,wash)
    const oasis=blend(0x7c9b42,0xd5bb55,wash)
    c=blend(oasis,dunes,smooth(.8,4.48,bank+1.88*l-.97))
    c=blend(c,0xffda87,smooth(.39,-.1,bank))
    if(h>.05)c=blend(c,blend(0xd0843a,0xffda85,n),smooth(.04,.82,h))
    c=blend(c,blend(0xbb5c35,0xeb9445,l),smooth(1.34,3.19,h))
  }
  if(out>0)c=blend(c,w.coast?0xb4cdc3:0xffce9b,.74*smooth(4,31,out))
  return c
}

function crag(m,x,y,z,size,desert){
  m.push(x,y-.035,z,TAU*m.r(),size)
  const c=desert?m.pick([0xb96234,0xca7234,0xb3512b,0xde8543]):m.pick([0x626769,0x54666b,0x827869])
  const n=desert?3:4
  for(let i=0;i<n;i++){
    const u=i?m.range(-.29,.29):0,v=i?m.range(-.32,.32):0
    const r=i?m.range(.13,.26):.34,h=i?m.range(.13,.38):.49
    if(!desert){
      m.blob(u,.07,v,r,h,r,m.color(c,.22),0,.29)
      continue
    }
    m.push(u,0,v,m.r())
    m.post(0,-.062,0,r,h*.7,c,6,r*.89)
    m.post(.013,h*.7-.065,0,r*.92,.055,shift(c,1.28),6,r*.89)
    m.post(-.013,h*.7-.01,0,r*.8,h*.264,shift(c,.91),6,r*.76)
    m.post(-.014,h*.957-.01,0,r*.84,.075,0xed9b52,6,r*.64)
    m.pop()
  }
  m.pop()
}

function star(m,x,y,z,r){
  m.push(x,y+.01,z,TAU*m.r())
  const c=m.pick([0xe47648,0xf59c56,0xf1ab7c])
  for(let j=0;j<5;j++){
    const a=j*TAU/5,u=cos(a)*r,v=sin(a)*r
    m.tri([-.26*v,0,.26*u],[.26*v,0,-.26*u],[u,.009,v],c)
    m.tri([-.26*v,0,.26*u],[0,.021,0],[u,.009,v],shift(c,1.17))
  }
  m.pop()
}

// Preserve the first two cell-random draws shared with footways.walkable.
export function localDetail(m,town,x,z,groundY,growth){
  const w=town.world,i=idx(x,z),t=w.land[i],dry=w.desert,r=town.resources[i]
  if(t.ground==='water')return
  const xx=x+m.range(.313,.69),zz=z+m.range(.291,.71),yy=groundY(w,xx,zz)
  const far=Math.hypot(x-25,z-24)>16
  if(t.ground==='hill'){
    if(yy>.32&&m.r()<(dry?.069:.38))crag(m,xx,yy-.13,zz,m.range(.44,1.39),dry)
    if(!dry&&m.r()<.32)coastalTree(m,xx,yy-.09,zz,m.range(.69,1.49),false,true)
    if(dry&&m.r()<.032)cactus(m,xx,yy-.065,zz,m.range(.54,1.16))
    return
  }
  if(r==='wood'){
    const h=m.range(1.56,2.47)*growth
    if(m.r()<(t.water<4?.87:dry?.23:.38))palm(m,xx,yy-.02,zz,h,dry,m.r()<.38,far)
    else coastalTree(m,xx,yy-.018,zz,h*(dry?.64:.69),dry,far)
    rosette(m,xx+.16,yy,zz+.22,m.range(.17,.33),dry?0x749038:0x5f942d)
  }else if(r==='stone')crag(m,xx,yy,zz,m.range(.79,1.18),dry)
  for(let j=0;j<(t.water<3?6:3);j++){
    const u=x+m.r(),v=z+m.r(),bank=w.bank(u,v)
    if(bank<.04)continue
    const f=m.r(),y=groundY(w,u,v)
    if(bank<1.7&&!dry){
      if(f<.033)star(m,u,y,v,m.range(.074,.15))
      else if(f<.27)m.blob(u,y,v,.059,.034,.053,m.pick([0xfff1ca,0xdda066,0xe1b988,0xc8af94]))
      else if(f>.964)crag(m,u,y,v,.46,false)
    }else if(dry&&bank>4){
      if(f<.031)rosette(m,u,y,v,m.range(.11,.27),m.pick([0x898442,0xae8b32,0x899367]))
      else if(f<.126)m.blob(u,y,v,.066,.047,.073,m.pick([0xc46e41,0xdf9041,0xbc7741]))
      else if(f<.135)cactus(m,u,y,v,m.range(.34,.69))
    }else{
      if(f<.145)rosette(m,u,y,v,m.range(.12,.33),m.pick([0x5c963b,0x708d34,0xacc34b]))
      else if(f<.21){
        m.blob(u,y+.033,v,.124,.097,.092,0x639a37,3)
        if(f>.176)m.blob(u,y+.12,v,.052,.038,.055,m.pick([0xff9539,0xffcd6b,0xf37751]))
      }
    }
  }
}

// Outlying cliffs never reserve building cells. Stacked, offset sandstone
// bands on the desert skyline contrast with the seaward volcanic stacks.
export function regionalRim(m,w,groundY){
  for(let j=0;j<314;j++){
    const d=m.range(2.5,23),u=m.range(-12,92)
    const [x,z]=[[-d,u],[SIZE+d,u],[u,-d],[u,SIZE+d]][j%4]
    const y=groundY(w,x,z)
    if(y<.6)continue
    if(w.coast){
      if(w.bank(x,z)>2.8){
        crag(m,x,y-.4,z,m.range(1.3,3.6),false)
        if(m.r()<.71)palm(m,x,y-.29,z,m.range(1.71,3.48),false,false,true)
      }
    }else if(j%3===0){
      const size=m.range(1.5,4.8)*clamp(d*.16,.5,1)
      m.push(x,y-1.1,z,m.r(),size)
      for(let k=0;k<5;k++){
        const r=.88-.066*k
        m.post(-.046*k,k*.312-.44,0,r,.327,m.color([0x995136,0xbd5d33,0xdf8542,0xbb6239,0xe5934e][k]),7,r-.027)
      }
      m.pop()
    }
  }
}
