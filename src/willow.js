import { TAU, blend, shift, lerp3 } from './mesh.js'
import { mix } from './world.js'

const {sin,cos}=Math
// Keep each frond attached to its bough. The fractional part of the material
// number is the bend weight; the same weight is shared by stalk and leaf base.
const leaf=15,twig=16
function veil(m,tip,angle,green,drop,far){
  const ux=cos(angle),uz=sin(angle)
  const spread=m.range(.122,.252),lift=m.range(.18,.335)
  const drift=m.range(-.064,.052),curl=m.range(-.061,-.012)
  const n=far?4:6
  const point=t=>{
    const f=1-t,r=spread*(1-f**5)+curl*t*t,off=drift*t
    return [tip[0]+ux*r-uz*off,tip[1]+lift*4*t*f**3-drop*t**1.57,tip[2]+uz*r+ux*off]
  }
  const rim=(p,w)=>[[p[0]+uz*w,p[1],p[2]-ux*w],[p[0]-uz*w,p[1],p[2]+ux*w]]
  const color=m.color(green,.116)
  let a=tip,k=far?leaf:twig
  let [left,right]=rim(a,far?.041:.005)
  for(let j=1;j<=n;j++){
    const t=(j/n)**1.33,b=point(t),weight=t*t*.91
    const end=(far?leaf:twig)+weight
    const [l,r]=rim(b,far?.035*(1-t)+.003:.0038*(1-t)+.0012)
    const c=far?shift(color,1.14-t*.21):0x746538
    m.vertex(left,c,k);m.vertex(right,c,k);m.vertex(l,c,end)
    m.vertex(l,c,end);m.vertex(right,c,k);m.vertex(r,c,end)
    // Alternate the narrow blades along the drooping shoots.
    if(!far)for(let side=-1;side<=1;side+=2){
      const f=side===1?.62:.16
      const p=lerp3(a,b,f),w=leaf+mix(k-twig,weight,f)
      const tilt=angle+side*m.range(.7,1.45)
      const flare=m.range(.028,.054)*(1.32-.72*t)
      const length=m.range(.073,.127)*(1.28-.57*t)
      const reach=Math.max(0,.52-t)
      const q=[p[0]+cos(tilt)*flare+ux*.16*reach,p[1]-length*(1-reach*2),p[2]+sin(tilt)*flare+uz*.16*reach]
      const mid=lerp3(p,q,.42)
      mid[0]+=ux*.012;mid[1]+=reach*.055;mid[2]+=uz*.012
      const width=m.range(.009,.018)*(1.42-.82*t)
      const u=cos(tilt+.6)*width,v=sin(tilt+.6)*width
      const high=shift(color,1.23-t*.19),low=shift(color,.84)
      m.quad(p,[mid[0]+u,mid[1],mid[2]+v],q,[mid[0]-u,mid[1],mid[2]-v],low,w,color,high,high)
    }
    a=b;left=l;right=r;k=end
  }
}

export function willow(m,bark,far){
  const lean=m.range(.06,.126)
  const trunk=[[0,-.03,0],[-.012,.11,.014],[lean*.73,.283,-.021],[lean,.424,.006],[lean*.57,.584,.029],[lean*.47,.735,0]]
  const girth=[.076,.047,.043,.036,.028,.014]
  for(let j=1;j<trunk.length;j++)
    m.beam(trunk[j-1],trunk[j],girth[j-1],m.color(bark,.05),far?3:7,girth[j],0,false)
  if(!far)for(let j=0;j<5;j++){
    const a=j*TAU/5+.34,d=m.range(.108,.18)
    m.beam(trunk[1],[cos(a)*d,-.014,sin(a)*d],.031,m.color(bark),4,.012,0,false)
  }
  const phase=m.r()*TAU
  const count=far?5:7
  for(let j=0;j<count;j++){
    const f=j/(count-1),a=phase+j*2.4
    const base=trunk[j===count-1?5:j<2?2:j<4?3:4]
    const radius=mix(.253,.076,f)*m.range(.78,1.18)
    const tip=[lean*.72+cos(a)*radius,.603+.32*f+m.range(-.032,.036),sin(a)*radius]
    const crotch=lerp3(base,tip,.57)
    crotch[1]-=.036;crotch[0]-=.042*sin(a);crotch[2]+=.042*cos(a)
    if(far)m.beam(base,tip,.021,bark,3,.008,0,false)
    else{
      m.beam(base,crotch,.025,bark,4,.018,0,false)
      m.beam(crotch,tip,.018,shift(bark,1.12),4,.007,0,false)
    }
    const green=blend(0x619242,0xa7bf52,f)
    const n=far?6:11
    for(let u=0;u<n;u++){
      const angle=a+((u+m.r()*.52)/n-.5)*(j===count-1?TAU:4.78)
      const fall=mix(.432,.298,f)*m.range(.68,1.17)
      if(far&&u%3===0){
        const p=[tip[0]+cos(angle)*.123,tip[1]+.045,tip[2]+sin(angle)*.123]
        const q=[p[0]+cos(angle)*.046,p[1]-fall*.84,p[2]+sin(angle)*.046]
        m.beam(tip,p,.009,bark,3,.005,0,false)
        m.beam(p,q,.005,bark,3,0,0,false)
      }
      veil(m,tip,angle,green,fall,far)
    }
  }
}
