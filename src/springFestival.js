import { Brush } from './mesh.js'
import { lantern } from './buildings.js'
import { SIZE } from './world.js'

const red=0xbc271b, gold=0xf5be54, lacquer=0x81211a, silk=0xeb3424
const sides=[-1,1]
export const springFestival=t=>t.now.month===1&&t.now.day<15&&!t.now.leap&&!t.s.founding&&!t.s.ended

function lettering(m,x,y,z,w,h,label){
  ;(m.labels??=[]).push([m.kinds.length,label])
  m.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],gold,14)
}
function knot(m,x,y,z,s){
  m.push(x,y,z,0,s)
  const diamond=(r,v,c)=>m.quad([-r,0,v],[0,-r,v],[r,0,v],[0,r,v],c)
  diamond(.225,0,gold)
  diamond(.209,.004,red)
  lettering(m,0,0,.01,.192,.196,'福')
  m.post(0,-.277,0,.022,.087,gold,6)
  for(let j=-1;j<=1;j++)m.post(.024*j,-.437+.016*Math.abs(j),0,.014,.178,silk,6,.009,7)
  m.pop()
}
function crackers(m,x,y,z,s){
  m.push(x,y,z,0,s)
  m.post(0,-1.02,0,.009,1.17,red,5)
  for(let j=0;j<11;j++)for(const side of sides){
    const d=-.078*j-.124,dx=side*(.087+.014*Math.sin(j*7)),v=.021*Math.sin(j*13+side)
    const at=p=>[dx*p,d-p*.123,v*p]
    m.beam(at(.03),at(1),.029,j%3?silk:red,7,.03)
    m.beam(at(.77),at(.92),.031,gold,7)
    m.beam(at(.1),at(.21),.03,gold,6)
  }
  knot(m,0,.04,.02,.56)
  m.pop()
}
// One static mesh per town. Lamps also feed the local light map and night halos.
export function streets(t,skip){
  const m=new Brush(t.s.seed+913),a=t.hall
  m.push(a.x+a.w/2,0,a.z+a.d/2,a.rot*Math.PI/2)
  for(const s of sides){
    const x=s*1.04
    m.post(x,.04,1.435,.069,1.55,lacquer,9,.06)
    m.post(x,.04,1.435,.111,.133,0x756351,8)
    m.post(x,1.48,1.435,.081,.114,gold,9)
    m.beam([x,1.564,1.435],[s*1.49,1.603,1.435],.038,red,7)
    lantern(m,s*1.33,1.581,1.435,1.66)
    m.box(x,.831,1.514,.169,1.112,.015,red)
    const words=s===1?'岁岁平安':'年年有余'
    for(let j=0;j<4;j++)lettering(m,x,1.213-j*.25,1.526,.145,.179,words[j])
    crackers(m,s*.796,1.304,1.61,1)
    for(let j=0;j<6;j++){
      const u=j/6,v=(j+1)/6
      const curve=p=>[s*1.08*p,1.63-.32*Math.sin(Math.PI*p),1.428]
      m.beam(curve(u),curve(v),.045,silk,6)
    }
    for(let j=0;j<7;j++){
      const b=j*Math.PI*2/7
      m.blob(x+.094*Math.cos(b),1.59+.089*Math.sin(b),1.492,.071,.068,.061,silk,7,.054)
    }
    m.blob(x,1.59,1.56,.053,.052,.047,gold)
  }
  m.box(0,1.642,1.42,1.017,.281,.064,gold)
  m.box(0,1.642,1.459,.982,.25,.021,lacquer)
  lettering(m,0,1.642,1.474,.947,.216,'迎春接福')
  knot(m,0,1.313,1.478,.91)
  m.pop()
  for(const b of t.built){
    if(skip?.has(b.id))continue
    if(!['house','court','teahouse','market','theater','school','dock','kitchen'].includes(b.type))continue
    const r=b.rot*Math.PI/2,depth=(b.rot%2?b.w:b.d)/2
    const small=b.type==='house',u=small?.41:b.merged?1.22:.69
    m.push(b.x+b.w/2,0,b.z+b.d/2,r)
    const z=depth-.061,y=small?.811:1.054
    for(const s of sides){
      m.post(s*u,.045,z,.024,y,lacquer,5)
      m.post(s*u,y,z,.04,.072,gold,7)
      lantern(m,s*u,y,z+.016,small?1.03:1.32)
    }
    if(b.type==='house'||b.type==='court')crackers(m,.384,y-.06,z+.06,small?.52:.68)
    if(b.type!=='theater'){
      m.beam([-u,y+.019,z],[u,y+.019,z],.022,red,6)
      knot(m,0,y-.075,z+.02,small?.512:.664)
    }
    m.pop()
  }
  const road=i=>t.roads.has(i)&&['road','dirt'].includes(t.byCell[i]?.type)
  for(const i of t.roads){
    if(!road(i))continue
    const x=i%SIZE,z=Math.floor(i/SIZE)
    const across=road(i-1)&&road(i+1),along=road(i-SIZE)&&road(i+SIZE)
    if(across===along||(across?x:z)%4||Math.hypot(x-a.x-1,z-a.z-1)<2.68)continue
    m.push(x+.5,0,z+.5,across?Math.PI/2:0)
    for(const s of sides){
      m.post(s*.47,0,0,.022,1.34,lacquer,6)
      m.post(s*.47,1.31,0,.04,.083,gold,8)
      m.beam([0,1.19,0],[s*.472,1.347,0],.017,red,4)
      lantern(m,s*.328,1.303,0,1.07)
    }
    lantern(m,0,1.202,0,1.27)
    m.pop()
  }
  return m
}
