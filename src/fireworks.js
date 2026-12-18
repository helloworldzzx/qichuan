import {rand,hash} from './world.js'
import {muzzle} from './fireworkBoxes.js'

const {sin,cos,PI,sqrt,expm1}=Math,TAU=PI*2
export const designs=['clusters','willow','peony','palm','brocade','dahlia']
export const swatches={
  gold:[1,.58,.16],amber:[1,.34,.047],silver:[.86,.93,1],cream:[1,.843,.507],
  ruby:[1,.055,.111],coral:[1,.16,.114],rose:[1,.148,.495],azure:[.199,.47,1],
  lilac:[.591,.267,1],jade:[.102,1,.64],ice:[.32,.853,1]
}
const {gold,amber,silver,cream,ruby,coral,rose,azure,lilac,jade,ice}=swatches
const themes=[[ruby,gold,cream],[jade,rose,silver],[azure,gold,ice],[lilac,rose,cream],
  [coral,cream,ruby],[rose,ice,silver],[gold,jade,cream]]

// Sample the same continuous trajectory for both the fuse and its tail.
// Launch velocity, horizontal drift and fuse time differ between shells.
export function ascent(q,t,p={}){
  p.x=q.x+q.vx*t;p.y=q.y+q.vy*t-.5*q.gravity*t*t;p.z=q.z+q.vz*t
  return p
}

// Linear air resistance for burning fragments. The vertical solution
// includes terminal velocity, so a rising ember rounds over into a fall.
export function fragment(s,t,p={}){
  const u=-expm1(-s.drag*t)/s.drag
  const drift=t-u
  p.x=s.x+s.vx*u+s.wind*drift
  p.y=s.y+s.vy*u-s.drop*drift
  p.z=s.z+s.vz*u+.048*drift
  return p
}

export function firework(b,id){
  const seed=hash(id,b.slot,4163)*2147483647|0,r=rand(seed)
  const range=(a,c)=>a+(c-a)*r(),pick=a=>a[Math.floor(r()*a.length)]
  const type=designs[(id+b.slot)%designs.length]
  const small=b.isGate&&b.size<2,scale=b.isGate?.79+b.size*.19:.82+b.size*.125
  const origin=muzzle(b,id),gravity=range(12.72,16.14)
  const rise=range(4.55,5.77)*scale
  const vy=sqrt(2*gravity*rise)
  const flight=vy/gravity*range(.856,1.017),sign=r()<.5?1:-1
  let vx=sign*range(1.22,3.56)*scale,vz=range(-1.94,1.74)*scale
  if(b.aim!=null){
    const arc=b.aim+(b.fan||sign)*range(.61,.96),speed=range(2.12,3.56)*scale
    vx=sin(arc)*speed
    vz=cos(arc)*speed
  }
  const q={...origin,vx,vy,vz,gravity,flight,id,type,seed,scale,stars:[],flashes:[],duration:0}
  const top=ascent(q,flight),wind=range(.065,.243)
  const theme=pick(themes),hue=type==='willow'?gold:theme[0]
  const radius=range(1.72,2.55)*scale,stretch=range(.82,1.13),rotation=TAU*r()
  const horizontal=range(.86,1.12)
  q.flashes.push({...top,at:0,color:hue,power:scale})
  function star(from,at,theta,up,dist,color,lifetime,trail,weight,drag=range(1.47,2.23)){
    const lateral=sqrt(Math.max(0,1-up*up))*dist
    const s={x:from.x,y:from.y,z:from.z,at,color,lifetime,trail,weight,drag,
      vx:lateral*cos(theta)*horizontal*drag+vx*.19,vy:dist*up*stretch*drag+.28,
      vz:lateral*sin(theta)*drag+vz*.17,
      wind:wind+range(-.105,.142),drop:range(1.87,2.75)/drag,phase:r()*TAU,
      blink:range(15,27),glitter:r()<.58}
    q.stars.push(s)
    q.duration=Math.max(q.duration,at+lifetime)
    return s
  }
  const count=n=>Math.round(n*(small?.54:1))
  const branch=(angle,up,length,color,n,willow)=>{
    for(let i=0;i<n;i++){
      const s=star(top,0,angle+range(-.073,.073),up+range(-.069,.069),
        length*range(.85,1.12),i?color:cream,range(1.47,willow?2.95:2.38),
        range(.62,willow?1.33:.96),i?range(.32,.86):1.24,range(1.11,1.64))
      s.drop=range(1.26,1.78)
      s.glitter=true
    }
  }
  if(type==='willow'||type==='palm'){
    const willow=type==='willow',n=willow?count(38):9
    for(let j=0;j<n;j++){
      const angle=rotation+TAU*(j+range(-.32,.32))/n
      const up=willow?range(-.22,.87):range(.115,.922)
      const c=willow?(r()<.7?gold:amber):j%3?theme[0]:gold
      branch(angle,up,radius*range(.81,1.36),c,willow?3:count(7),willow)
    }
  }else{
    const cluster=type==='clusters'||type==='brocade',dahlia=type==='dahlia'
    const n=count(cluster?62:dahlia?97:177)
    for(let j=0;j<n;j++){
      const a=r()*TAU,up=range(-.99,.99)
      const outer=r()>(cluster?.56:.33)
      const length=(outer?range(.76,1.17):range(.23,.69))*radius
      const c=cluster?pick([gold,amber,cream]):outer?theme[0]:theme[1]
      const s=star(top,0,a,up,length,c,range(1.06,cluster?1.67:2.21),
        range(.129,dahlia?.46:.34),range(.36,1.09),range(1.78,2.83))
      if(dahlia||!cluster&&j%3===1)s.finish=theme[2]
    }
    if(cluster){
      // Each relay is first a bright moving fragment. Only when its own
      // fuse runs out does a new spray start, exactly at that last point.
      const n=type==='clusters'?(small?5:8):(small?7:12)
      for(let i=0;i<n;i++){
        const angle=rotation+TAU*(i+range(-.21,.21))/n
        const delay=range(.47,.94)+.139*i/n
        const carrier=star(top,0,angle,range(-.56,.79),radius*range(.78,1.41),cream,
          delay,.317,1.42,range(1.54,2.19))
        const point=fragment(carrier,delay)
        const c=type==='brocade'?pick([gold,cream,silver]):theme[i%3]
        const burst={...point,at:delay,color:c,power:.389*scale,carrier}
        q.flashes.push(burst)
        const sub=radius*range(.196,.41)
        for(let j=0;j<(small?16:28);j++){
          const s=star(point,delay,r()*TAU,range(-.95,.94),sub*range(.57,1.21),
            j%5?c:cream,range(.55,1.27),range(.062,.247),range(.48,.947),range(2.62,3.95))
          const speed=Math.exp(-carrier.drag*delay)
          s.vx+=carrier.vx*speed*.78;s.vz+=carrier.vz*speed*.78
          s.vy+=carrier.vy*speed*.78-.22
          s.drop=range(.63,1.15)
        }
      }
    }
  }
  // Warm central pistil. Its short points burn out before the outer stars.
  for(let i=0;i<count(38);i++){
    star(top,0,r()*TAU,range(-.94,.98),radius*range(.123,.41),
      i%3?cream:hue,range(.26,.79),range(.065,.17),range(.62,1.28),range(2.71,4.19))
  }
  return q
}
