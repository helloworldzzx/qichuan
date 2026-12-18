import {BOOK} from './catalog.js'
import {bounds,clamp,distance} from './world.js'
export const SIGHTS=[
  {id:'willows',name:'烟柳画桥',center:'bridge',r:5,need:[['willow',1,-1],['willow',1,1],['pavilion',1]],effect:'渔舍产量 +12%',poem:'桥上过行人，水下行乌篷。'},
  {id:'peach',name:'桃源人家',center:'well',r:4,need:[['house',3],['cherry',3],['lantern',1]],effect:'民心 +4',poem:'共饮一井水，桃花落几家。'},
  {id:'rice',name:'水转千畴',center:'wheel',r:6,need:[['field',2],['barn',1],['willow',1]],effect:'水田产量 +12%',poem:'竹轮引水来，一片稻花白。'},
  {id:'silk',name:'桑陌织云',center:'weave',r:4,need:[['mulberry',2],['court',1],['wall',3]],effect:'绢帛产量 +18%',poem:'桑阴遮粉壁，隔巷听机杼。'},
  {id:'tea',name:'茶烟松风',center:'teahouse',r:5,need:[['tea',2],['pine',2],['pavilion',1]],effect:'茶楼收入 +25%',poem:'松风入小亭，一盏春山青。'},
  {id:'school',name:'竹院书声',center:'school',r:4,need:[['moon',1],['pool',1],['bamboo',3]],effect:'施工速度 +25%',poem:'月门框修竹，池影动书窗。'},
  {id:'market',name:'灯市长街',center:'theater',r:5,need:[['market',1],['gate',1],['lantern',4]],effect:'市集、商埠收入 +25%',poem:'灯影照长街，曲声过远桥。'},
  {id:'pagoda',name:'古塔秋钟',center:'pagoda',r:5,need:[['park',1],['maple',2],['ginkgo',2],['corridor',2]],effect:'每月游资 +65 文',poem:'金叶映丹枫，钟声出画廊。'}
]
function find(t,spec,extra,ignore) {
  const candidates=k=>{
    const out=t.groups[k]||[]
    if(!extra&&!ignore)return out
    const a=out.filter(b=>b.id!==ignore)
    if(k===extra?.type)a.push(extra)
    return a
  }
  const target=1+spec.need.reduce((sum,q)=>sum+q[1],0)
  const best={spec,target,score:0,rows:[[BOOK[spec.center].name,0,1,spec.center]],members:[],center:null,achieved:false}
  for(const [kind,n,side] of spec.need)best.rows.push([title(kind,side),0,n,kind])
  for(const b of candidates(spec.center)) {
    const rows=[[BOOK[b.type].name,1,1,b.type]],members=[b]
    let score=1
    for(const [kind,n,side] of spec.need) {
      const matches=[]
      for(const other of candidates(kind)) {
        if(distance(b,other)>=spec.r)continue
        if(side) {
          const key=b.rot?'z':'x',span=b.rot?b.d:b.w
          if(side<0&&other[key]>=b[key])continue
          if(side>0&&other[key]<b[key]+span)continue
        }
        matches.push(other)
        if(matches.length>=n)break
      }
      members.push(...matches)
      score+=matches.length
      rows.push([title(kind,side,b),matches.length,n,kind])
    }
    if(score>best.score)Object.assign(best,{score,members,center:b,rows,achieved:score===target})
    if(best.achieved)break
  }
  return best
}
function title(kind,side,b) {
  if(!side)return BOOK[kind].name
  return ((b?.rot?['北','南']:['西','东'])[side<0?0:1])+'岸'+BOOK[kind].name
}
export function assess(town,spec,extra=null,ignore=null) {
  return find(town,spec,extra,ignore)
}
export function scenery(town,notify) {
  const s=town.s
  town.sights=SIGHTS.map(q=>assess(town,q))
  town.scenic=new Set(town.sights.filter(a=>a.achieved).map(a=>a.spec.id))
  if(!Array.isArray(s.earned))s.earned=[]
  for(const a of town.sights) {
    if(!a.achieved||s.earned.includes(a.spec.id))continue
    s.earned.push(a.spec.id)
    if(notify) {
      town.log('新景入卷 · '+a.spec.name+'，'+a.spec.effect+'。','good')
      if(s.earned.length===SIGHTS.length)town.log('八景收齐！一川山水，尽入长卷。','good')
      town.event('scenic',{index:SIGHTS.indexOf(a.spec)})
    }
  }
}
export function scenicView(a) {
  if(!a.center)return null
  const xs=a.members.flatMap(b=>[b.x,b.x+b.w]),zs=a.members.flatMap(b=>[b.z,b.z+b.d])
  const W=Math.max(...xs)-Math.min(...xs),D=Math.max(...zs)-Math.min(...zs)
  const c=bounds(a.center)
  const x=(Math.min(...xs)+Math.max(...xs))*.375+c.x*.25
  const z=(Math.min(...zs)+Math.max(...zs))*.375+c.z*.25
  return {x,z:z-.56,pitch:a.spec.id==='pagoda'?.53:.573,yaw:.324+a.center.rot*Math.PI*.5,zoom:clamp(15/(.97*Math.hypot(W,D)+2),.773,1.55)}
}
