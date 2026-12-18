import {SIZE,idx,inside,around,rim,bounds} from './world.js'

const cell=i=>({x:i%SIZE+.5,z:Math.floor(i/SIZE)+.5})
const length=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function mainStreet(t,min){
  const hall=t.hall,center=bounds(hall),r=hall.rot*Math.PI/2
  const gate={x:center.x+2*Math.sin(r),z:center.z+2*Math.cos(r)}
  const near=(a,b)=>length(cell(a),gate)-length(cell(b),gate)
  // Follow two arms meeting at the hall. A new settlement may have only
  // one or two paving stones, so a short parade can also use dry open land.
  const trace=(start,open,avoid=new Set())=>{
    const queue=[start],prev=new Map([[start,null]])
    for(const i of queue){
      const x=i%SIZE,z=Math.floor(i/SIZE)
      for(const [dx,dz] of around){
        const u=x+dx,v=z+dz,j=idx(u,v)
        if(!inside(u,v)||prev.has(j)||avoid.has(j)||!open(j)||!t.canStep(i,j))continue
        queue.push(j);prev.set(j,i)
      }
    }
    const result=[]
    for(let i=queue.at(-1);i!=null;i=prev.get(i))result.push(i)
    return result
  }
  function axis(start,open){
    const a=trace(start,open)
    const b=trace(start,open,new Set(a))
    return [...b.slice(0,-1).slice(-9),...a.reverse().slice(0,22)]
  }
  const roads=[...t.roads].sort(near)
  let path=roads.length?axis(roads[0],i=>t.roads.has(i)):[]
  if(path.length<min){
    const open=i=>{
      if(t.roads.has(i))return true
      const o=t.world.land[i],b=t.byCell[i]
      return o.ground==='grass'&&o.water>.5&&!t.resources[i]&&
        (!b||!b.left&&['road','dirt'].includes(b.type))&&length(cell(i),gate)<7
    }
    const starts=[]
    rim(hall,(_,__,i)=>{if(open(i))starts.push(i)})
    starts.sort(near)
    for(const i of starts){
      const trail=axis(i,open)
      if(trail.length>path.length)path=trail
      if(path.length>=min)break
    }
  }
  return {path:path.map(cell),gate}
}

// Round each bend before offsetting the two directions, then connect them
// with semicircles. Arc length, not sample index, controls body spacing.
export function paradeRoute(t){
  const {path,gate}=mainStreet(t,Math.ceil(4+t.s.rank*.85))
  if(path.length<3)return null
  const middle=[],points=[],lane=.258,r=.47
  const direction=(a,b)=>({x:b.x-a.x,z:b.z-a.z})
  for(let i=0;i<path.length;i++){
    const p=path[i],a=i?direction(path[i-1],p):direction(p,path[1])
    const b=i<path.length-1?direction(p,path[i+1]):a
    if(a.x===b.x&&a.z===b.z){middle.push({...p,dx:a.x,dz:a.z});continue}
    for(let j=0;j<=8;j++){
      const theta=Math.PI*j/16,c=Math.cos(theta),s=Math.sin(theta)
      middle.push({x:p.x+r*(a.x*(s-1)+b.x*(1-c)),z:p.z+r*(a.z*(s-1)+b.z*(1-c)),
        dx:a.x*c+b.x*s,dz:a.z*c+b.z*s})
    }
  }
  let span=0,start=0,best=Infinity
  const add=(x,z)=>{
    if(points.length)span+=length(points.at(-1),{x,z})
    points.push({x,z,at:span})
  }
  for(const sign of [1,-1]){
    const track=sign===1?middle:middle.slice().reverse()
    for(const p of track){
      add(p.x-sign*p.dz*lane,p.z+sign*p.dx*lane)
      const gap=length(p,gate)
      if(gap<best){start=span;best=gap}
    }
    const p=track.at(-1)
    for(let j=1;j<16;j++){
      const theta=Math.PI*j/16,c=Math.cos(theta),s=Math.sin(theta)
      add(p.x+sign*lane*(-p.dz*c+p.dx*s),p.z+sign*lane*(p.dx*c+p.dz*s))
    }
  }
  add(points[0].x,points[0].z)
  return {points,span,start,spine:path}
}
function onTrack(route,d){
  const {points,span}=route,u=(d%span+span)%span
  let lo=0,hi=points.length-1
  while(hi-lo>1){
    const mid=(hi+lo)>>1
    if(points[mid].at<=u)lo=mid
    else hi=mid
  }
  const a=points[lo],b=points[hi],f=(u-a.at)/(b.at-a.at)
  return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f}
}
export function mark(route,d){
  const p=onTrack(route,d),a=onTrack(route,d-.081),b=onTrack(route,d+.081)
  return {...p,yaw:Math.atan2(b.x-a.x,b.z-a.z)}
}
export function processionSize(rank,span=Infinity){
  const step=.296
  const sections=Math.min(15+(rank-1)*3,Math.max(6,3*Math.floor((span-2.18)/(step*3))))
  const room=Math.floor((span-2.12-sections*step)/.73)
  const followers=Math.max(0,Math.min(room,rank>=2?1+2*Math.floor((rank-1)/2):0))
  return {sections,step,followers,bearers:sections/3,ornament:Math.floor((rank-1)/2)}
}
