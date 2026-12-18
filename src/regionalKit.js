import {TAU,shift} from './mesh.js'
import {rosette} from './regionalPlants.js'

const {PI,sin,cos,ceil,max,min}=Math
export const sides=[-1,1]
export const gold=0xe8a842,ivory=0xffe9bb,beam=0x733f26,ink=0x392728,
  clay=0xe2924d,rose=0xbc4a2d,blue=0x246a8b,aqua=0x22877e

// Coordinates are local to a lot, with +Z at the entrance. The two
// construction traditions share fittings but use different structural shells.
export function regionalKit(m,sea){
  const trim=sea?0x20667b:0x18776e,stone=sea?0xe2d7b4:0xe8ac69
  const wood=sea?0x995933:0x834228,wall=sea?0xffedcd:0xecaf6e
  function pad(x,y,z,w,d,h=.08,c=stone){
    m.box(x,y+h*.5-.026,z,w,h+.052,d,shift(c,.78),5)
    m.box(x,y+h-.011,z,w+.014,.029,d+.014,c,5)
    for(let i=0;i<ceil(2*w);i++)m.box(x+w/2-(i+.5)*w/ceil(2*w),y+h*.48,z+d/2,w/ceil(2*w)-.014,h*.66,.018,m.color(c))
  }
  function steps(x,y,z,w,h,n=3,c=stone){
    for(let i=0;i<n;i++)m.box(x,y+h*(i+1)*.5/n,z-.087*i,w-i*.018,h*(i+1)/n,.131,m.color(c,.049),11)
  }
  function post(x,y,z,h,r=.044,c=wood){
    m.post(x,y,z,r,h,c,sea?8:6,r*.84)
    for(const f of [0,.88]){
      m.post(x,y+f*h,z,r*1.41,.092*h,f?trim:stone,8,r*1.19)
      m.post(x,y+(.071+f)*h,z,r*1.37,.032*h,gold,8)
    }
  }
  function lamp(x,y,z,f=1){
    m.push(x,y,z,0,f)
    ;(m.lights??=[]).push(m.point([0,-.154,0]))
    m.post(0,-.09,0,.009,.09,ink,5)
    m.post(0,-.121,0,.088,.065,trim,sea?8:6,.025)
    if(sea){
      m.post(0,-.232,0,.067,.116,0xffdd8c,8,.067,6)
      for(const a of sides)for(const b of sides)m.box(.05*a,-.178,.05*b,.011,.124,.011,beam)
    }else{
      m.post(0,-.18,0,.096,.068,0xffaf37,6,.064,6)
      m.post(0,-.237,0,.042,.061,0xffcb6b,6,.096,6)
      m.post(0,-.188,0,.098,.017,gold,6)
    }
    m.post(0,-.255,0,.048,.028,trim,8,.081)
    m.post(0,-.293,0,.012,.046,gold,6,.025)
    m.pop()
  }
  function sign(x,y,z,text,w=.51){
    m.push(x,y,z)
    m.box(0,0,0,w,.173,.04,gold)
    m.box(0,0,.015,w-.021,.149,.024,sea?0x134458:0x55311e)
    ;(m.labels??=[]).push([m.kinds.length,text])
    const a=w*.438
    m.quad([-a,-.061,.031],[a,-.061,.031],[a,.061,.031],[-a,.061,.031],gold,14)
    m.pop()
  }
  function jar(x,y,z,r=.092,c=0xb25932,plant=false){
    m.push(x,y,z,0,r)
    m.post(0,0,0,.58,.89,c,9,1)
    m.post(0,.88,0,1,.44,c,9,.56)
    m.post(0,1.29,0,.6,.22,shift(c,.87),9,.65)
    m.post(0,.82,0,1.02,.11,ivory,9)
    m.fan(0,1.517,0,.51,.51,ink,0,9)
    if(plant)rosette(m,0,1.44,0,1.97,sea?0x669736:0x718b46)
    m.pop()
  }
  function pennant(x,y,z,h,c=rose,f=1){
    m.push(x,y,z)
    m.post(0,0,0,.019,h,beam,6,.012)
    m.post(0,h,0,.043,.078,gold,7,.001)
    const p=(u,top)=>[u*.415*f,h-.049-.053*u-(top?0:.19*(1-.89*u)*f),.059*sin(6*u)]
    for(let j=0;j<6;j++)m.quad(p(j/6,0),p(j/6,1),p((j+1)/6,1),p((j+1)/6,0),j===1?ivory:c)
    m.pop()
  }
  function rail(x,y,z,w,a=0,h=.195,c=wood){
    m.push(x,y,z,a)
    const n=max(1,ceil(w/(sea?.457:.236)))
    for(let i=0;i<=n;i++){
      const u=w*(i/n-.5)
      m.box(u,h*.54,0,.038,h*1.13,.038,c)
      m.box(u,h*1.11,0,.048,.026,.048,sea?ivory:trim)
      if(i<n&&sea)for(const f of [.49,.99]){
        const d=w/n
        m.beam([u,f*h,0],[u+d/2,f*h-.033,0],.012,0xf4db9b,4)
        m.beam([u+d/2,f*h-.033,0],[u+d,f*h,0],.012,0xf4db9b,4)
      }
    }
    if(!sea){
      m.box(0,h*.91,0,w,.046,.056,ivory)
      m.box(0,h*.225,0,w,.083,.051,c)
    }
    m.pop()
  }
  function deck(x,y,z,w,d,h=.18){
    if(!sea){pad(x,y,z,w,d,h);return}
    const n=ceil(d/.149)
    for(const s of sides){
      for(let i=0;i<=ceil(w);i++){
        const u=x+(w-.16)*(i/ceil(w)-.5)
        m.post(u,y-.24,z+s*(d/2-.095),.051,h+.24,beam,7)
      }
      m.box(x,y+h-.066,z+s*(d/2-.092),w,.051,.09,beam)
    }
    for(let i=0;i<n;i++)m.box(x,y+h-.024,z+(i+.5)*d/n-d/2,w,.049,d/n-.006,m.color(0xbb8050,.078),11)
  }
  // A striped canvas held under tension. Scallops are geometry, not decals.
  function cloth(x,y,z,w,d,c=trim,drop=.126,supported=true){
    m.push(x,y,z)
    const n=max(3,2*Math.round(w/.34)+1)
    for(let j=0;j<n;j++){
      const left=w*(j/n-.5),right=left+w/n,color=j%2?ivory:c
      const at=(u,v)=>[u,-drop*v-.067*sin(PI*v),d*(v-.5)]
      for(let i=0;i<4;i++)m.quad(at(left,i/4),at(right,i/4),at(right,(i+1)/4),at(left,(i+1)/4),color)
      m.quad(at(left,1),at(right,1),[right,-drop-.056,d/2],[left,-drop-.056,d/2],shift(color,.88))
      m.tri([right,-drop-.055,d/2],[left,-drop-.055,d/2],[(left+right)*.5,-drop-.096,d/2],shift(color,.88))
    }
    m.box(0,-drop-.022,d/2-.017,w+.046,.038,.043,beam)
    if(supported)for(const s of sides)m.post((w/2-.04)*s,-y,d/2-.033,.023,y-drop,beam,6)
    m.pop()
  }
  function rug(x,y,z,w,d,c=rose){
    m.slab(x,y,z,w,d,c)
    m.slab(x,y+.002,z,w*.86,d*.88,ivory)
    m.slab(x,y+.004,z,w*.76,d*.77,trim)
    const diamond=(r,h,color)=>m.quad([x,y+h,z-r*d],[x-r*w,y+h,z],[x,y+h,z+r*d],[x+r*w,y+h,z],color)
    diamond(.34,.006,gold);diamond(.22,.008,c)
    for(let i=0;i<8;i++)m.slab(x+((i+.5)/8-.5)*w,y,z+d*.5+.021,w*.057,.061,ivory)
  }
  function frieze(x,y,z,w,h=.098,c=trim){
    m.box(x,y,z,w,h,.024,c)
    const n=max(2,Math.round(w/.168))
    for(let j=0;j<n;j++){
      const u=x+w*((j+.5)/n-.5),v=z+.013,r=w/n*.35
      m.quad([u,y+.43*h,v],[u-r,y,v],[u,y-.43*h,v],[u+r,y,v],j%2?ivory:gold)
    }
    for(const s of sides)m.box(x,y+h*.5*s,z,w,.012,.029,gold)
  }
  // Pointed reveals, recessed doors and casements in adobe. A null fill
  // leaves the centre open for the playable gateways and arcades.
  function arch(x,y,z,w,h,c=trim,fill=null,depth=.065){
    m.push(x,y,z)
    const r=w*.5,leg=h-min(w*.64,h*.54),n=14
    const curve=(i,k,v)=>{
      const a=PI*i/n
      return [r*k*cos(a),leg+(h-leg)*k*(1-Math.pow(1-sin(a),.73)),v]
    }
    if(fill!=null)m.box(0,leg*.5,-.018,w,leg+.004,.032,fill,fill===ivory?6:0)
    for(const s of sides){
      m.box(s*r*1.085,leg/2,0,w*.092,leg,depth,c)
      m.box(s*r*1.085,leg,0,w*.147,.043,depth+.018,gold)
    }
    for(let i=0;i<n;i++){
      const a=curve(i,1,depth/2),b=curve(i+1,1,depth/2),cc=i%2?c:shift(c,1.19)
      m.quad(a,b,curve(i+1,1.185,depth/2),curve(i,1.185,depth/2),cc)
      m.quad(a,b,curve(i+1,1,-depth/2),curve(i,1,-depth/2),shift(c,.75))
      m.quad(curve(i,1.185,depth/2),curve(i+1,1.185,depth/2),curve(i+1,1.185,-depth/2),curve(i,1.185,-depth/2),c)
      if(fill!=null)m.tri([0,leg-.002,0],curve(i,1,0),curve(i+1,1,0),fill,fill===ivory?6:0)
      else m.quad(curve(i,1,-depth/2),curve(i+1,1,-depth/2),curve(i+1,1.185,-depth/2),curve(i,1.185,-depth/2),c)
    }
    m.pop()
  }
  function windowPane(x,y,z,w,h,door,c){
    m.push(x,y,z)
    const glass=door?0x59382b:ivory
    if(!sea){
      arch(0,0,0,w,h,c,glass,.04)
      if(!door){
        m.box(0,.31*h,.009,w,.025,.018,wood)
        for(const s of [-1,0,1])m.box(s*w*.24,.354*h,.012,.014,.68*h,.021,wood)
      }
    }else{
      m.box(0,h*.5,0,w,h,.03,ink)
      m.box(0,h*.5,.014,w-.032,h-.035,.017,glass,door?0:6)
      for(const s of sides){
        m.box(0,.5*h*(1+s),.012,w+.066,.025,.06,ivory)
        m.box(s*w*.5,h*.5,.019,.031,h,.038,c)
        if(!door){
          m.box(s*w*.693,h*.5,.026,.28*w,h*.96,.025,c)
          for(let j=1;j<6;j++)m.box(s*w*.693,h*j/6,.04,.28*w,.013,.019,shift(c,1.34))
        }
      }
      if(!door){
        m.box(0,h/2,.031,.016,h,.019,c)
        m.box(0,h*.62,.031,w,.02,.019,c)
      }
    }
    if(door){
      for(let j=-2;j<=2;j++)m.box(j*w*.176,h*.345,.033,.012,h*.68,.014,wood)
      for(const s of sides){
        m.box(0,h*(.375+.216*s),.032,w*.95,.024,.019,wood)
        m.blob(.067*s,.342*h,.059,.017,.021,.017,gold)
      }
    }
    if(!door)m.box(0,.007,.017,w+.072,.036,.1,stone)
    m.pop()
  }
  function facade(x,y,z,w,d,h,{color=wall,c=trim,entry=true,bays=3,light=true}={}){
    m.push(x,y,z)
    m.box(0,h*.5,0,w,h,d,color)
    m.box(0,.037,0,w+.014,.074,d+.014,stone)
    m.box(0,h-.04,0,w+.067,.079,d+.063,sea?c:shift(color,.86))
    if(sea){
      for(let j=1;j<h/.115;j++)m.box(0,j*.11,0,w+.008,.009,d+.008,shift(color,.85))
      for(const a of sides)for(const b of sides)m.box(a*w/2,h*.5,b*d/2,.056,h+.016,.052,c)
    }else{
      const n=ceil(w/.236)
      for(let i=0;i<n;i++)m.box(w*((i+.5)/n-.5),h-.072,0,.047,.05,d+.154,wood)
      for(let j=0;j<ceil(h/.144);j++)for(const a of sides)
        m.box(a*(w/2-.037),.073+j*.144,d/2,.098,.091,.018,shift(color,1.07))
    }
    const bay=w/bays
    for(let i=0;i<bays;i++){
      const u=bay*(i+.5)-w/2,door=entry&&i===Math.floor(bays/2)
      windowPane(u,door?.003:.22*h,d/2+.012,min(door?.45:.299,bay*(door?.71:sea?.44:.57)),h*(door?.79:.48),door,c)
    }
    for(const s of sides){
      m.push(s*(w/2+.011),0,0,s*PI/2)
      if(d>.48)windowPane(0,h*.22,0,min(.244,d*.45),.45*h,false,c)
      m.pop()
    }
    if(light&&w>.82)lamp(w*.5-.103,h-.038,d*.5+.087,.75)
    m.pop()
  }
  // Ridge tiles run parallel to the quay. Each course has a stepped lower
  // edge, with exposed rafters and a triangular louvred gable at either end.
  function gable(x,y,z,w,d,h,c=blue,front=false,thatch=false){
    m.push(x,y,z,front?PI/2:0)
    if(front)[w,d]=[d,w]
    const n=max(5,ceil(w/(thatch?.068:.103))),rows=max(3,ceil(h/.106))
    const p=(s,u,v)=>[w*(u-.5),h*(1-v)-.035*sin(PI*v),s*v*d/2]
    for(const s of sides){
      for(let i=0;i<n;i++){
        const u=i/n,v=(i+1)/n,col=m.color(c,thatch?.138:.071)
        for(let j=0;j<rows;j++){
          const a=j/rows,b=(j+1)/rows
          const l=p(s,u,a),r=p(s,v,a),q=p(s,v,b),t=p(s,u,b)
          const edge=thatch?m.range(.003,.042):.012
          q[1]-=edge;t[1]-=edge
          m.quad(l,r,q,t,col,1,col,shift(col,.92),shift(col,.92))
          m.quad(q,t,p(s,u,b),p(s,v,b),shift(c,.7),1)
        }
        if(!thatch){
          const a=p(s,u,0),b=p(s,u,.5),e=p(s,u,1)
          m.beam(a,b,.012,shift(col,1.26),4,.013,1,false)
          m.beam(b,e,.013,shift(col,1.26),4,.016,1,false)
        }
      }
      m.box(0,-.019,s*(d*.5-.014),w+.04,.043,.058,thatch?beam:ivory)
      const u=s*(w*.5-.063)
      m.tri([u,-.024,-d*.47],[u,h,0],[u,-.024,d*.47],sea?trim:wall)
      for(let j=1;j<5;j++)m.box(u+.009*s,h*j/6,0,.018,.021,d*(1-j/6)*.5,ivory)
      for(const f of sides){
        m.beam([s*w/2,h,0],[s*w/2,-.022,f*d/2],.033,ivory,5,.037)
        m.beam([s*w/2,-.014,f*d*.49],[s*w/2,.031,f*d*.56],.04,wood,5,.015)
      }
    }
    m.box(0,-.026,0,w-.04,.034,d-.04,beam)
    m.beam([-w*.53,h,0],[w*.53,h,0],.038,thatch?0xe9b566:shift(c,1.22),8)
    m.pop()
  }
  function terrace(x,y,z,w,d,merlons=false,c=stone){
    m.push(x,y,z)
    m.box(0,.029,0,w+.046,.058,d+.046,c)
    m.slab(0,.059,0,w-.056,d-.056,shift(c,.86))
    for(let i=0;i<4;i++){
      m.push(0,0,0,i*PI/2)
      const l=i%2?d:w,v=(i%2?w:d)*.5-.024
      m.box(0,.096,v,l,.09,.064,c)
      m.box(0,.146,v,l+.01,.025,.072,ivory)
      if(merlons)for(let j=0;j<ceil(4*l);j++){
        const u=l*((j+.5)/ceil(4*l)-.5)
        m.box(u,.188,v,.102,.095,.074,c)
        m.box(u,.238,v,.109,.016,.081,ivory)
      }
      m.pop()
    }
    m.pop()
  }
  function dome(x,y,z,r,h,c=trim,ribs=16){
    m.push(x,y,z)
    m.post(0,0,0,r*.93,.09,ivory,ribs,r*.97)
    m.post(0,.068,0,r,.057,c,ribs,r)
    m.post(0,.121,0,r*1.023,.033,gold,ribs)
    const at=(i,k,f=1)=>{
      const a=i*TAU/ribs,t=k/8
      const R=r*f*(1+.114*sin(PI*t)-t**2.23)
      return [R*cos(a),.15+h*(t-.054*sin(2*PI*t)),R*sin(a)]
    }
    for(let j=0;j<ribs;j++){
      const col=shift(c,j%2?1.08:.96)
      for(let k=0;k<8;k++){
        const a=at(j,k),b=at(j,k+1),d=at(j+1,k+1),e=at(j+1,k)
        const cc=shift(col,1.14-.21*k/8)
        m.quad(a,b,d,e,cc,1)
        if(j%2===0)m.quad(at(j,k,1.02),at(j,k+1,1.02),at(j+.109,k+1,1.02),at(j+.109,k,1.02),gold)
      }
    }
    m.post(0,h+.12,0,.061,.099,gold,8,.039)
    m.post(0,h+.217,0,.037,.119,gold,8,.001)
    m.pop()
  }
  function windcatcher(x,y,z,w,h){
    m.push(x,y,z)
    m.box(0,h/2,0,w,h,w,clay)
    for(let j=0;j<4;j++){
      m.push(0,0,0,PI*j/2)
      m.box(0,h*.713,w/2,w*.74,h*.373,.018,ink)
      for(let k=-1;k<=1;k++)m.box(k*w*.205,h*.713,w/2+.013,w*.073,h*.422,.036,stone)
      m.pop()
    }
    m.box(0,h*.945,0,w+.046,.057,w+.046,trim)
    m.box(0,h,0,w+.063,.048,w+.063,ivory)
    m.pop()
  }
  return {m,sea,trim,stone,wood,wall,pad,steps,post,lamp,sign,jar,pennant,rail,deck,cloth,rug,frieze,
    arch,facade,windowPane,gable,terrace,dome,windcatcher}
}
