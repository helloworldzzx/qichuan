import { TAU, shift, blend } from './mesh.js'
import { mix } from './world.js'
import { willow } from './willow.js'
const {sin,cos}=Math
const bark=[0x634939,0x654932,0x534a3e,0x473d34,0x65523c]
export const deciduous=[0x82a742,0x608f48,0xa5b749,0x83a93b,0x6e9f47,0x97ae49,0x7ea269,0x4c854f,0x9dae42]
const greens=[0x397153,0x456d4d,0x387461,0x5b7e49,0x4c8163,0x487452]
const bloom=[0xf9cabb,0xffede0,0xffc3b6,0xea8d86,0xf5ada1,0xe98e90]
export function shrub(m,x,y,z,scale=.5,c=m.pick(deciduous),k=2) {
  m.blob(x,y+scale*.26,z,scale*.51,scale*.4,scale*.47,c,k,.19,.6)
  m.blob(x+scale*.23,y+scale*.16,z+scale*.2,scale*.38,scale*.28,scale*.3,m.color(c,.12),k,.23,.62)
}
export function reed(m,x,y,z,h,c) {
  const a=m.r()*TAU
  for(let i=0;i<4;i++) {
    const ang=a+i*2.4,l=h*m.range(.32,.72),w=h*.13,bx=x+cos(ang)*h*.24,bz=z+sin(ang)*h*.24
    const base=[bx-w*sin(ang),y,bz+w*cos(ang)]
    const b=[bx+w*sin(ang),y,bz-w*cos(ang)]
    const tip=[x+l*cos(ang),y+h*m.range(.58,1.16),z+l*sin(ang)]
    m.tri(base,b,tip,shift(c,.65),9,shift(c,.72),shift(c,1.29))
  }
}
export function stone(m,x,y,z,s,c=0x8a8c80) {
  m.blob(x,y+s*.14,z,s*.62,s*m.range(.39,.75),s*.57,m.color(c,.11),0,.3,.65)
  for(let j=0;j<3;j++) {
    const a=m.r()*TAU,r=s*m.range(.15,.41)
    m.blob(x+cos(a)*s*.52,y+r*.19,z+sin(a)*s*.56,r,r*.78,r*.89,m.color(c,.14),0,.27,.71)
  }
}
export function tree(m,x,y,z,kind='broad',h=1.7,lod=false) {
  m.push(x,y,z,m.r()*TAU,h)
  const barkC=m.pick(bark)
  const pink=kind==='cherry',fir=kind==='fir'
  if(kind==='willow') willow(m,barkC,lod)
  else if(fir) {
    const green=m.pick(greens)
    m.post(0,0,0,.04,.62,barkC,5,.022)
    for(let i=0;i<4;i++){
      const r=.281-i*.047,base=.31+i*.16
      const c=shift(green,.86+i*.097)
      m.blob(0,base,0,r,.18,r,c,3,.072,.75)
      if(!lod)for(let j=0;j<4;j++){
        const a=i*1.9+j*TAU/4
        m.blob(r*.61*cos(a),base-.044,r*.61*sin(a),r*.52,.095,r*.48,m.color(c,.08),3,.092)
      }
    }
  } else if(kind==='bamboo') {
    for(let i=0;i<(lod?3:6);i++){
      const x0=m.range(-.17,.17),z0=m.range(-.16,.16),ht=m.range(.54,1)
      const end=[x0*1.6,ht,z0*1.6]
      m.beam([x0,0,z0],end,.013,0x809344,4,.007)
      if(!lod)for(let j=1;j<6;j++){
        const f=j/6
        m.post(x0*(1+.6*f),ht*f,z0*(1+.6*f),.015,.009,0xb1b974,6)
      }
      for(let j=0;j<4;j++) {
        const a=m.r()*TAU,b=ht*(.53+j*.14),xx=x0*(1+b*.6),zz=z0*(1+b*.6)
        const e=[xx+cos(a)*.19,b+.03,zz+sin(a)*.19]
        m.beam([xx,b,zz],e,.006,0x6d873d,3,.003)
        for(let u=-1;u<=1;u++){
          const d=a+u*.85,l=.135+.028*m.r(),c=m.pick(deciduous)
          const tip=[e[0]+cos(d)*l,b-.036,e[2]+sin(d)*l]
          const mid=[(e[0]+tip[0])/2,b+.046,(e[2]+tip[2])/2]
          m.quad(e,[mid[0]+.024*sin(d),mid[1],mid[2]-.024*cos(d)],tip,[mid[0]-.024*sin(d),mid[1],mid[2]+.024*cos(d)],c,3)
        }
      }
    }
  } else {
    const pine=kind==='pine'
    const c=pink?m.pick(bloom):pine?m.pick(greens):kind==='ginkgo'?0xe1b635:kind==='maple'?0xd75432:m.pick(deciduous)
    const k=pink?8:pine?3:2,dx=m.range(-.067,.067)
    m.beam([0,-.035,0],[dx,.46,0],.061,barkC,lod?4:6,.034)
    if(!lod)for(let i=0;i<4;i++){
      const a=i*1.67
      m.beam([dx*.25,.15,0],[cos(a)*.135,.002,sin(a)*.135],.038,barkC,4,.016,0,false)
    }
    m.beam([dx,.44,0],[dx*1.6,.88,.035],.038,barkC,5,.015)
    const n=lod?3:pine?7:6
    const a0=m.r()*TAU
    for(let i=0;i<n;i++) {
      const f=i/n,a=a0+i*2.4
      const rad=(pine?.33:.265)*(1-f*.61)*m.range(.78,1.11)
      const bx=dx+cos(a)*rad,bz=sin(a)*rad
      const by=(pine?.39:.57)+f*(pine?.55:.36)+m.range(-.04,.04)
      if(!pine||!lod)m.beam([dx,by-.232,0],[bx,by,bz],.025,barkC,4,.013,0,false)
      if(!pine&&!lod)for(const a of [-1,1])m.beam([bx,by,bz],[bx+a*.074,by+.121,bz+.05],.012,barkC,4,.002)
      const cc=shift(c,m.range(.91,1.11)*(.92+.15*f))
      const w=m.range(.18,.265)*(lod?1.37:1)
      m.blob(bx,by,bz,w,pine?.092:w*.9,w*.94,cc,k,.08,.81)
      if(!lod) {
        m.blob(bx+w*.45,by-.015,bz+w*.18,w*.72,w*(pine?.32:.69),w*.69,m.color(cc,.1),k,.21,.73)
        if(pink||pine)m.blob(bx-w*.4,by+.043,bz-w*.36,w*.68,w*(pine?.26:.56),w*.68,m.color(cc,.09),k,.21,.79)
      }
    }
    if(!lod&&!pine) {
      for(let i=0;i<(pink?26:15);i++){
        const a=m.r()*TAU,r=m.range(.19,.394),bx=dx+cos(a)*r,bz=sin(a)*r
        const by=.68+m.r()*.363-r*.358
        const q=m.range(.065,.133)
        m.blob(bx,by,bz,q,q*.798,q*.989,pink?m.pick(bloom):m.color(c,.16),k,.086,.803)
      }
    }
  }
  m.pop()
}
