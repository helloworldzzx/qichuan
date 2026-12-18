import {GROW_DAYS} from './farming.js'
import {regions} from './regions.js'
import {makeBuilding,buildingKey} from './buildings.js'

// Plant shapes only change at flowering/fruiting. Between those dates the
// existing models scale uniformly around their roots. Keep soil and fences
// fixed, and avoid rebuilding/renormalising hundreds of thousands of vertices.
function size(b,map){
  const age=b.growth??GROW_DAYS
  if(b.type==='field')return .23+.77*age/GROW_DAYS
  if(regions[map])return .25+.75*age/GROW_DAYS
  return age>=GROW_DAYS?1:.25+.085*age
}
function update(geo,b,map){
  const {roots,base,scale}=geo.userData.crop
  const pos=geo.attributes.position,arr=pos.array
  const growth=size(b,map)/scale,cut=b.harvest||0
  for(const [start,end,x,y,z,order] of roots){
    const f=order<cut?0:growth
    for(let j=start;j<end;j+=3){
      arr[j]=x+(base[j]-x)*f
      arr[j+1]=y+(base[j+1]-y)*f
      arr[j+2]=z+(base[j+2]-z)*f
    }
  }
  pos.needsUpdate=true
}
export function plotGeometry(b,stage,map,previous){
  const age=b.growth??GROW_DAYS
  // Local annuals fruit one day before harvest. Orchards flower at maturity.
  const ripe=b.type==='orchard'?GROW_DAYS:regions[map]?GROW_DAYS-1:0
  const full={...b,growth:age>=ripe?GROW_DAYS:ripe-1,harvest:0}
  const shape=buildingKey(full,stage,map)
  if(previous?.userData.crop?.shape===shape){
    update(previous,b,map)
    return previous
  }
  const roots=[]
  const g=makeBuilding(full,stage,false,map,roots).geo()
  // Compute bounds once using the largest model of this phase.
  g.computeBoundingBox()
  g.userData.crop={shape,roots,base:g.attributes.position.array.slice(),scale:size(full,map)}
  if(age!==full.growth||b.harvest)update(g,b,map)
  return g
}
