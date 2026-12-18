import {BOOK} from './catalog.js'
import {SIZE,idx,inside,cellRandom} from './world.js'
import {walkEstate} from './estates.js'

const solid=new Set(['hall','house','court','barn','warehouse','well','theater','market','school',
  'teahouse','clinic','kitchen','weave','brewery','smith','hearth','fuel','iron','gather','stone',
  'hunter','forest','pavilion','pagoda','park','wheel','drumTower','starHall','skyPalace','royalGarden','lotusCourt'])
// Model walls have an actual setback from the surveyed lot. Keep a shoulder's
// width clear on each side so avatars and villagers can follow the same seam.
export const setback=b=>b&&!b.left&&solid.has(b.type)?.158:0
export function fitLot(o,b){
  const gap=setback(b)
  const w=b.rot%2?b.d:b.w,d=b.rot%2?b.w:b.d
  o.scale.set(1-2*gap/w,1,1-2*gap/d)
}
const radius=.097
// Local coordinates use the same axis, lot margin and module width as estate().
export function yardPoint(b,x,z){
  const scale=4*b.merged/(b.w-2*setback(b)),dx=x-b.x-b.w/2,dz=z-b.z-b.d/2
  const u=[dx,-dz,-dx,dz][b.rot]*scale,v=[dz,dx,-dz,-dx][b.rot]*scale
  return {u:Math.abs(u),v:v-2*b.merged+2,x:u,z:v}
}
function openCourt(b,x,z){
  const p=yardPoint(b,x,z)
  if(b.merged>1)return walkEstate(b,p.x,p.z)
  const {u,v}=p
  if(v>1.235)return u<.257
  if(u>.881||v<-.468||Math.abs(v-.464)<.184&&u<.628)return false
  for(const [a,d,r] of [[.765,-.285,.267],[.849,1.126,.184],[.945,.885,.164]])
    if(Math.hypot(u-a,v-d)<r)return false
  return true
}
export function walkable(t,x,z){
  if(x<radius||z<radius||x>=SIZE-radius||z>=SIZE-radius)return false
  for(let u=Math.floor(x-radius);u<=Math.floor(x+radius);u++)for(let v=Math.floor(z-radius);v<=Math.floor(z+radius);v++){
    const i=idx(u,v),b=t.byCell[i],cell=t.world.land[i]
    // The visible bridge deck and its approaches can extend past the natural bank.
    if(!b||b.left||!BOOK[b.type].path){
      if(cell.ground!=='grass'||!t.bridgeEnds.has(i)&&cell.water<.65&&t.world.bank(x,z)<.045)return false
    }
    if(b&&!b.left&&BOOK[b.type].path){
      const dx=x-b.x-b.w/2,dz=z-b.z-b.d/2
      const u=Math.abs(b.rot%2?dz:dx),v=Math.abs(b.rot%2?dx:dz)
      if(b.type==='bridge'&&v>.305)return false
      if(b.type==='moon'&&u>.229&&v<.18)return false
      if(b.type==='corridor'&&v>.193&&u<1.036)return false
      if(b.type==='gate'&&v<.237&&(Math.abs(u-.373)<.208||Math.abs(u-1.119)<.208))return false
      continue
    }
    if(t.resources[i]||b&&!b.left&&BOOK[b.type].plant){
      const r=t.resources[i]&&!t.reservedTrees?.has(i)?cellRandom(t.world.seed,u,v):null
      const cx=u+(r ? .313+.377*r() : .5),cz=v+(r ? .291+.419*r() : .5)
      if(Math.hypot(x-cx,z-cz)<(t.resources[i]==='stone'?.462:.215))return false
      if(!b||!b.left)continue
    }
    if(!b)continue
    if(!b.left&&b.merged&&(b.type==='court'||b.type==='house')&&openCourt(b,x,z))continue
    const g=setback(b)-radius
    if(x>b.x+g&&x<b.x+b.w-g&&z>b.z+g&&z<b.z+b.d-g)return false
  }
  return true
}
export function canStride(t,a,b,x,z){
  if(!walkable(t,x,z))return false
  const i=idx(Math.floor(a),Math.floor(b)),j=idx(Math.floor(x),Math.floor(z))
  return i===j||t.canStep(i,j)
}
export const BASE=SIZE*SIZE
const corner=(x,z)=>BASE+x+(SIZE+1)*z
export const cornerXY=i=>({x:(i-BASE)%(SIZE+1),z:Math.floor((i-BASE)/(SIZE+1))})
// Existing road cells keep their original A* coordinates. Add vertices at the
// corners of touching structures. The new links do not confer road bonuses.
export function passages(t){
  if(t.passages?.rev===t.rev)return t.passages
  const edges=new Map(),ports=new Map(),points=new Set()
  const connect=(a,b,cost)=>{
    if(!edges.has(a))edges.set(a,[])
    if(!edges.has(b))edges.set(b,[])
    edges.get(a).push([b,cost]);edges.get(b).push([a,cost])
  }
  const test=(b,other,x,z,u,v)=>{
    if(!setback(other)||b===other||!walkable(t,x,z)||!walkable(t,u,v))return
    const a=corner(x,z),c=corner(u,v)
    connect(a,c,2.35)
    points.add(a);points.add(c)
    for(const q of [b,other]){
      if(!ports.has(q.id))ports.set(q.id,new Set())
      ports.get(q.id).add(a);ports.get(q.id).add(c)
    }
  }
  for(const b of t.s.buildings){
    if(!setback(b))continue
    const X=b.x+b.w,Z=b.z+b.d
    for(let x=b.x;x<X;x++)test(b,t.at(x,Z),x,Z,x+1,Z)
    for(let z=b.z;z<Z;z++)test(b,t.at(X,z),X,z,X,z+1)
  }
  for(const i of points){
    const {x,z}=cornerXY(i)
    for(const dx of [-1,0])for(const dz of [-1,0]){
      const u=x+dx,v=z+dz
      if(!inside(u,v))continue
      const j=idx(u,v),b=t.byCell[j]
      if(b&&(b.left||!BOOK[b.type].path||b.type==='bridge'))continue
      if(t.resources[j]||t.world.land[j].ground!=='grass')continue
      if(!walkable(t,(x+u+.5)/2,(z+v+.5)/2))continue
      connect(i,j,b?1.18:1.94)
    }
  }
  return t.passages={rev:t.rev,edges,ports}
}
export function laneGuide(t,x,z,vertical){
  const across=vertical?x:z,along=vertical?z:x
  const seam=Math.round(across),at=Math.floor(along)
  if(Math.abs(seam-across)>.196)return 0
  const {edges}=passages(t)
  const id=v=>vertical?corner(seam,v):corner(v,seam)
  return edges.get(id(at))?.some(([i])=>i===id(at+1))?seam-across:0
}
export function lanePort(t,p){
  const x=Math.round(p.x),z=Math.round(p.z),i=corner(x,z)
  if(Math.hypot(p.x-x,p.z-z)>.519||!passages(t).edges.has(i))return
  return {x:x-.5,z:z-.5,i}
}
