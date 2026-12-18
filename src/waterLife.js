import {SIZE,pondEdge,hash,rand,bounds} from './world.js'
import {Brush,TAU} from './mesh.js'

const {hypot,cos,sin,atan2,floor}=Math

// Offset in the normal direction of the stream so the two lanes keep
// their separation through bends, even on a steep diagonal.
export function skiffPose(w,i,time){
  if(w.desert)return null
  const reverse=i===1,dir=reverse?-1:1
  const along=(time*(reverse?.48:.582)+27+i*21)%(SIZE+4)
  const u=reverse?SIZE+2-along:along-2
  const slope=(w.stream(u+.14)-w.stream(u-.14))/.28,len=hypot(1,slope)
  const side=.721*dir/len
  const x=w.stream(u)+side,z=u-slope*side
  if(z<-1.24||z>SIZE+1.24||x<.72||x>SIZE-.72)return null
  // Allow for the bow and stern at both banks of a tight bend.
  for(const d of [-.64,0,.64]){
    if(w.bank(x+d*slope/len,z+d/len)>-.163)return null
  }
  return {x,z,yaw:atan2(-1,slope)}
}

// Fellow passengers on the same crossing sit in a single punt. The
// presentation never changes a worker's actual route or delivery times.
export function ferrySeat(fleet,x,z,angle){
  const close=fleet.find(o=>hypot(o.x-x,o.z-z)<1.28)
  if(!close){
    const hull={x,z,angle,seats:1}
    fleet.push(hull)
    return {hull,x,z}
  }
  const n=close.seats++,d=(n%2?1:-1)*(n<=2?.267:.44)
  const across=n<=4?0:(n%4<2?-.103:.103)
  return {x:close.x+d*sin(close.angle)+across*cos(close.angle),
          z:close.z+d*cos(close.angle)-across*sin(close.angle)}
}

// The nominal basin can be partly covered by a settlement clearing or a
// bridge. Choose a disk inside the actual shore, with room for a tail.
function poolCenter(town,pond){
  const [cx,cz,r,sx,sz]=pond
  let best
  const obstacles=[]
  for(const b of town.s.buildings){
    if(b.x+b.w<cx-r/sx-1||b.x>cx+r/sx+1||b.z+b.d<cz-r/sz-1||b.z>cz+r/sz+1)continue
    obstacles.push(b)
  }
  for(let x=floor(cx-r/sx)+.5;x<cx+r/sx;x++)for(let z=floor(cz-r/sz)+.5;z<cz+r/sz;z++){
    const edge=-pondEdge(pond,x,z)/Math.max(sx,sz)
    if(edge<.68||town.world.bank(x,z)>-.63)continue
    let radius=Math.min(3.85,edge-.64,x-.52,z-.52,SIZE-x-.52,SIZE-z-.52)
    for(const b of obstacles){
      const dx=Math.max(0,b.x-x,x-b.x-b.w),dz=Math.max(0,b.z-z,z-b.z-b.d)
      radius=Math.min(radius,hypot(dx,dz)-.27)
    }
    if(radius<.32||radius<=best?.radius)continue
    // In particular, the three reserved settlement basins can remove
    // parts of the original lake. Check the inside as well as its rim.
    for(let a=0;a<32;a++){
      const u=cos(TAU*a/32),v=sin(TAU*a/32)
      for(let d=.25;d<=radius+.42;d+=.25){
        if(town.world.bank(x+d*u,z+d*v)>-.41){radius=d-.44;break}
      }
    }
    if(radius>=.32&&(!best||best.radius<radius))best={x,z,radius}
  }
  return best
}

export function shoals(town,level){
  const fish=[]
  function stock(p,y,seed,garden=false){
    const rng=rand(seed),count=garden?3:Math.min(10,3+Math.round(2*p.radius))
    for(let j=0;j<count;j++){
      const r=p.radius*(garden?.76+.21*rng():.42+.55*rng())
      const spin=(!garden&&j%4===3?-1:1)*(rng()*.4+.77)
      fish.push({x:p.x,z:p.z,y,garden,kind:j%3,rx:r,rz:r*(garden?.9:.59+.32*rng()),
        size:(garden?.52:1.07)*(.78+.4*rng()),turn:TAU*hash(j,10,seed),
        phase:TAU*(j+.27*rng())/count,rate:spin*(garden?.68:.46/Math.max(.68,r))})
    }
  }
  town.world.ponds.forEach((pond,i)=>{
    const p=poolCenter(town,pond)
    if(p)stock(p,level,town.s.seed+11*i)
  })
  for(const b of town.groups.pool||[]){
    if(b.left)continue
    stock({...bounds(b),radius:.503},town.world.coast||town.world.desert?.09:.073,b.id*13,true)
  }
  return fish
}

export function fishPose(p,time){
  const beat=p.phase+time*p.rate
  const a=beat+.23*sin(beat*2+p.turn)+.062*sin(beat*5)
  const b=p.turn+.081*sin(beat)
  const x=p.rx*cos(a),z=p.rz*sin(a)
  const yaw=atan2(-p.rx*sin(a),p.rz*cos(a))+b+(p.rate<0?Math.PI:0)
  return {x:p.x+x*cos(b)+z*sin(b),z:p.z+z*cos(b)-x*sin(b),
    y:p.y+(p.garden?.004:.009),yaw:yaw+.074*sin(time*9.8+p.phase)}
}

export function carp(i){
  const m=new Brush(319+i)
  const [belly,spot,fin]=[[0xff9538,0xd73417,0xf75d26],[0xffedd4,0xe13e17,0xffbe83],
    [0xffc63f,0xffef9c,0xef852a]][i]
  // Submerged silhouette, tapering body and separate forked fins.
  m.fan(.022,-.003,-.03,.049,.132,0x326e6e,0,10)
  m.blob(0,.004,.019,.05,.014,.124,belly,0,.023)
  m.blob(0,.002,-.063,.029,.011,.066,belly,0,.015)
  m.blob(0,.016,.071,.034,.005,.039,spot,0,.04)
  m.blob(.011,.017,-.024,.028,.004,.023,spot,0,.03)
  for(const s of [-1,1]){
    m.tri([s*.019,.001,.031],[s*.078,.001,-.019],[s*.024,.001,-.034],fin)
    m.quad([0,.002,-.085],[s*.017,.002,-.113],[s*.065,.003,-.201],
      [0,.002,-.162],fin,0,fin,belly,belly)
    m.blob(s*.025,.012,.087,.008,.005,.009,0x432c27)
  }
  m.kinds.fill(22)
  return m.geo()
}
