import {TAU,shift} from './mesh.js'

const {sin,cos,PI}=Math
// A folded frond is built along a curved midrib. Gaps at the tips of
// neighbouring leaflets give the palms a broken silhouette against the sky.
export function frond(m,x,y,z,a,l,w,rise,sag,color,n=5,split=.18){
  m.push(x,y,z,a)
  const mid=t=>[l*t,rise*t-sag*t*t,.065*l*sin(t*3.1)]
  const side=(t,s,k=1)=>{
    const p=mid(t),d=w*k*Math.max(0,sin((.02+.96*t)*PI))**.61
    return [p[0]+d*.38,p[1]-d*.4,p[2]+s*d]
  }
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n
    for(const s of [-1,1]){
      const c=shift(color,(s<0?.87:1.03)*(.91+.16*b))
      m.quad(mid(a),mid(b),side(b,s),side(a+split/n,s,.92),c,3,shift(c,1.07),shift(c,1.17),c)
    }
  }
  m.pop()
}
export function palm(m,x,y,z,h,date=false,fruit=false,far=false){
  const angle=m.r()*TAU,bend=date?.065:m.range(.09,.188)
  m.push(x,y,z,angle,h)
  const trunk=t=>[bend*(t*t*1.3-t*.3),t*.805,.038*sin(4*t)]
  const N=far?4:10
  for(let j=0;j<N;j++){
    const f=j/N,r=(date?.059:.046)*(1.1-.39*f)
    m.beam(trunk(f),trunk((j+1)/N),r,m.color(date?0x94603a:0x996342,.12),far?4:6,r*.83,0,false)
  }
  const [tx,ty,tz]=trunk(1)
  const count=far?8:date?14:12
  for(let i=0;i<count;i++){
    const u=i/(count-1),a=i*2.4+m.range(-.19,.19)
    const l=(date?.34:.405)*(.76+.31*sin(u*4.1))*m.range(.88,1.14)
    const c=date?[0x467747,0x5a8748,0x92a540,0x719338]:[0x317248,0x4f9136,0x66a339,0x9eb73c]
    frond(m,tx,ty-.041+u*.046,tz,a,l,date?.073:.093,.14+u*.38,.36-.10*u,c[Math.floor(u*3.99)],far?3:7,date?.34:.22)
  }
  if(!far){
    for(let i=0;i<4;i++){
      const a=i*1.58,u=cos(a),v=sin(a)
      m.beam([tx,ty-.072,tz],[tx+.087*u,ty-.02,tz+.087*v],.036,0x766934,5,.012)
      if(!fruit)continue
      if(date){
        m.beam([tx,ty,tz],[tx+.129*u,ty-.087,tz+.129*v],.012,0xb38532,4)
        for(let j=0;j<6;j++)m.blob(tx+.132*u+.024*cos(j*2.4),ty-.088-j*.017,tz+.132*v+.024*sin(j*2.4),.027,.045,.026,m.color(0xdb591e,.18))
      }else for(let j=0;j<2;j++)m.blob(tx+.09*u+.058*j*v,ty-.079-.04*j,tz+.09*v-.058*j*u,.054,.066,.055,m.pick([0xbec740,0xd5ab42,0x9eb233]))
    }
  }
  m.pop()
}
export function rosette(m,x,y,z,h,green=0x69924e,n=9){
  m.push(x,y,z,m.r()*TAU,h)
  for(let i=0;i<n;i++){
    const f=i/n,a=2.4*i,r=.74-.44*f,u=cos(a),v=sin(a)
    const c=m.color(green,.17),p=[r*u,.36+.74*f,r*v]
    for(const s of [-1,1])m.tri([0,0,0],[u*.29-v*.146*s,.14+.28*f,v*.29+u*.146*s],p,shift(c,.67),3,c,shift(c,1.29))
  }
  m.pop()
}
export function coastalTree(m,x,y,z,h,desert=false,far=false){
  m.push(x,y,z,m.r()*TAU,h)
  const bark=desert?0x71452d:0x65442f
  m.beam([0,0,0],[.049,.46,.045],.072,bark,6,.039)
  for(let i=0;i<(far?4:6);i++){
    const a=i*2.413,r=i?.29:0
    const u=cos(a)*r,v=sin(a)*r,k=(desert?.79:.84)-(i?.145:0)+m.range(-.074,.07)
    const c=m.pick(desert?[0x9ca044,0x889441,0xac9d37,0x6b873f]:[0x377b4c,0x559343,0x579838,0x86ad42])
    m.beam([.04,.32,.043],[u,k-.21,v],.033,bark,4,.018)
    m.beam([u,k-.21,v],[u*1.27,k,v*1.27],.022,bark,4,.008)
    m.blob(u,k,v,desert?.348:.294,desert?.128:.254,desert?.318:.267,c,3,.19)
    if(!far)m.blob(u+.13,k+.058,v+.049,.172,desert?.089:.18,.18,shift(c,1.14),3)
  }
  m.pop()
}
export function cactus(m,x,y,z,h){
  m.push(x,y,z,TAU*m.r(),h)
  m.post(0,0,0,.085,.87,0x668349,7,.073,3)
  m.blob(0,.878,0,.079,.105,.079,0x7c9b4f,3)
  for(const s of [-1,1]){
    const base=.35+.134*s
    m.beam([0,base,0],[.204*s,base+.059,0],.054,0x5b7f50,6,.061,3)
    m.post(.207*s,base+.05,0,.064,.27,0x628949,7,.053,3)
    m.blob(.207*s,base+.32,0,.056,.08,.056,0x80a351,3)
    if(s>0)m.blob(.207*s,base+.393,0,.053,.056,.056,0xff6459)
  }
  m.pop()
}
