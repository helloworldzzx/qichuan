import {Group,Mesh} from 'three'
import {Brush,TAU,oval,roundedGeometry} from './mesh.js'

// Front is local +Z. The same proportions and joint pivots are used by the
// close camera's traveller and the crowd's instanced clothing.
const {sin,cos,PI}=Math
const both=[-1,1],ink=0x31262c,shoe=0x3a2c2a,cream=0xffedc5
export const colors=[0x2e706a,0xb94f32,0x456787,0xb6833d,0x6c8150,0xa54c59,0x357477,0x804634,0x246360]
const hem=[0x254343,0x7e3631,0x293953,0x774325,0x384d39,0x602e40,0x154e59,0x592e25,0x123f46]

// Smooth normals on the face and hair, crisp edges on the wrap, belt and hat.
function face(m,i,skin,c){
  const hair=i===7?0x62524b:i===2?0x262634:0x33252a
  const y=.349
  oval(m,0,y,0,.082,.086,.078,skin,18,12)
  for(const s of both){
    oval(m,.079*s,y-.009,0,.013,.018,.012,skin,7,4)
    oval(m,.082*s,y-.009,.009,.006,.01,.005,0xd58b66,6,4)
    // The cheeks follow the face curvature. Eyes have a dark upper lid and glint.
    oval(m,s*.044,y-.019,.062,.012,.006,.004,0xf39c80,8,4)
    oval(m,s*.0305,y-.003,.072,.0075,.0103,.0048,ink,10,6)
    oval(m,s*.0305-.001,y+.0003,.0761,.0023,.0025,.0017,0xfff5df,6,4)
    m.beam([s*.020,y+.015,.075],[s*.035,y+.017,.0705],.0025,hair,5,.0027)
    m.beam([s*.035,y+.017,.0705],[s*.045,y+.013,.064],.0027,hair,5,.0011)
    m.beam([0,y-.033,.073],[s*.0105,y-.030,.0726],.0025,0x973d35,6,.0015)
  }
  oval(m,0,y-.017,.075,.006,.0048,.0055,0xe8a078,7,4)
  oval(m,0,y+.003,-.005,.089,.093,.087,hair,20,9,a=>
    1.76-.56*cos(a)+.065*sin(a*3+i)+.045*cos(a*6))
  for(const s of both){
    oval(m,.072*s,y+.017,.031,.013,.032,.013,hair,7,5)
    if(i===1||i===5)oval(m,.082*s,y-.032,.009,.0053,.007,.0053,0xf3c45f,6,4)
  }
  if(i===0||i===3){
    m.post(0,.394,0,.145,.014,0xbc7b34,22,.138)
    m.post(0,.408,0,.138,.068,0xe5b256,22,.021)
    m.post(0,.476,0,.022,.009,hem[i],10,.017)
    for(let j=0;j<16;j++){
      const a=TAU*j/16
      m.beam([.022*sin(a),.477,.022*cos(a)],[.139*sin(a),.409,.139*cos(a)],.0024,0xffd783,4,.0016)
    }
  }else if(i===5){
    for(const s of both){
      oval(m,.063*s,.419,-.018,.038,.038,.038,hair,10,6)
      oval(m,.075*s,.418,.018,.015,.01,.007,0xf2a359,7,4)
      m.beam([.072*s,.42,.008],[.094*s,.352,-.05],.006,c,5)
    }
  }else{
    oval(m,0,.43,-.026,.041,.042,.042,hair,12,8)
    m.post(0,.423,-.026,.043,.012,i===8?0xb43f2a:c,12,.044)
    if(i%2||i===8){
      m.beam([-.067,.423,-.024],[.058,.446,-.024],.004,0xe2ae4b,6)
      oval(m,.058,.446,-.024,.011,.011,.011,i===1?0xffbea3:0xffd470,8,5)
    }
  }
}
// At less than about 32 pixels tall, keep the silhouette and blocks of colour.
// Every joint matches the close version, so changing camera scale never resets a step.
function distant(m,i,part,c,belt,skin){
  if(part==='arms'){
    m.post(0,-.088,0,.032,.107,c,6,.027)
    m.post(0,-.092,0,.034,.015,belt,6)
    m.blob(0,-.102,.004,.019,.022,.021,skin,0,0)
  }else if(part==='legs'){
    m.post(0,-.092,0,.023,.099,0x3b3d44,5)
    m.box(0,-.097,.012,.046,.03,.076,shoe)
  }else{
    const hair=i===7?0x62524b:i===2?0x262634:0x33252a
    const bottom=i===1||i===5?.071:.103
    m.post(0,bottom,0,.086,.193-bottom,c,8,.055)
    m.post(0,bottom,0,.087,.013,belt,8,.083)
    m.post(0,.191,0,.055,.086,c,8,.078)
    m.post(0,.18,0,.064,.02,belt,8)
    m.post(0,.194,0,.066,.007,0xe2bb76,8)
    for(const s of both)m.beam([s*.047,.273,.046],[0,.233,.073],.012,cream,4,.008)
    m.beam([0,.233,.073],[.046,.202,.046],.009,cream,4,.007)
    oval(m,0,.349,0,.082,.086,.078,skin,9,6)
    oval(m,0,.352,-.006,.089,.093,.087,hair,10,4,a=>1.75-.56*cos(a)+.04*sin(a*3+i))
    for(const s of both){
      m.blob(s*.03,.346,.072,.009,.012,.006,ink,0,0)
      m.blob(s*.044,.33,.062,.012,.006,.005,0xf39c80,0,0)
    }
    m.blob(0,.316,.073,.012,.003,.004,0x973d35,0,0)
    if(i===0||i===3){
      m.post(0,.394,0,.145,.013,0xbc7b34,12,.138)
      m.post(0,.407,0,.138,.073,0xe5b256,12,.02)
    }else if(i===5){
      for(const s of both){
        m.blob(s*.066,.409,-.029,.043,.041,.045,hair,0,.01)
        m.blob(s*.087,.418,.002,.016,.019,.013,0xff8f93,0,0)
      }
    }else{
      m.blob(0,.43,-.026,.042,.043,.042,hair,0,0)
      m.post(0,.423,-.026,.044,.012,c,8)
      if(i%2)m.beam([-.067,.423,-.024],[.061,.446,-.024],.006,0xe2ae4b,4)
    }
    if(i===0||i===3||i===4){
      m.post(0,.13,-.084,.044,.107,0xb47d42,8,.063)
      m.post(0,.217,-.084,.063,.016,0xe0b56b,8)
      m.blob(0,.245,-.087,.052,.028,.033,0x669447)
    }
  }
  return roundedGeometry(m)
}
export function outfit(i,part,compact=false){
  const m=new Brush(i+7),c=colors[i],belt=hem[i],skin=[0xf4b783,0xffc49a,0xf6bd8a,0xeeb47f][i%4]
  if(compact)return distant(m,i,part,c,belt,skin)
  if(part==='body'){
    // Two flared panels, a right-lapped collar, cloth ties and an embroidered hem.
    const bottom=i===1||i===5?.071:.103
    m.post(0,bottom,0,.085,.193-bottom,c,12,.055)
    m.post(0,bottom,0,.086,.011,belt,12,.082)
    m.post(0,bottom+.012,0,.082,.004,0xe8bd76,12,.081)
    m.post(0,.183,0,.057,.078,c,12,.077)
    m.post(0,.261,0,.077,.02,c,12,.047)
    m.post(0,.269,0,.033,.03,skin,10)
    m.post(0,.179,0,.063,.021,belt,12,.064)
    m.post(0,.193,0,.066,.005,0xe2bb76,12)
    m.beam([.045,.272,.047],[.001,.239,.074],.011,cream,5,.008)
    m.beam([-.05,.274,.045],[.002,.237,.075],.012,cream,6,.01)
    m.beam([.002,.237,.075],[.045,.201,.046],.01,cream,6,.008)
    m.beam([-.047,.264,.052],[.043,.201,.05],.003,belt,5)
    m.beam([.043,.181,.049],[.054,bottom+.023,.073],.009,belt,5,.006)
    oval(m,.043,.189,.05,.012,.011,.009,0xe3ae55,8,5)
    if(i===8){
      // Scarlet travelling scarf, jade toggle, bamboo tube and shoulder strap.
      m.post(0,.263,0,.078,.02,0xa53826,14,.062)
      m.beam([-.053,.275,-.046],[.044,.184,-.051],.009,0xbc8345,6)
      m.beam([-.056,.275,.04],[.05,.185,.051],.008,0x975e35,6)
      m.beam([-.056,.182,-.073],[.064,.294,-.073],.021,0xd6a15a,10)
      m.beam([.06,.29,-.073],[.075,.304,-.073],.023,belt,10)
      for(const s of both)m.beam([.03,.277,-.062],[.023+s*.047,.106,-.108],.013,0xbb4328,5,.007)
    }else if(i===0||i===3||i===4){
      m.post(0,.13,-.084,.044,.107,0xb47d42,10,.063)
      for(let j=0;j<4;j++)m.post(0,.14+.029*j,-.084,.05+.005*j,.009,0xe0b56b,10)
      for(const s of both)oval(m,.023*s,.244,-.084,.029,.026,.022,s>0?0x618545:0x91aa55,7,4)
    }
    face(m,i,skin,c)
  }else if(part==='arms'){
    oval(m,0,-.006,0,.03,.031,.032,c)
    m.post(0,-.09,0,.032,.085,c,9,.028)
    m.post(0,-.091,0,.033,.015,belt,9)
    m.post(0,-.095,0,.029,.007,cream,9)
    oval(m,0,-.103,.005,.018,.02,.021,skin,7,5)
  }else{
    m.post(0,-.097,0,.019,.1,0x3b3d44,8,.029)
    m.post(0,-.085,0,.025,.026,0xebdab5,8,.022)
    oval(m,0,-.096,.01,.025,.019,.043,shoe,9,5)
    m.box(0,-.109,.012,.041,.008,.071,0xbb9664)
  }
  return roundedGeometry(m)
}

export function traveller(material){
  const group=new Group(),parts=['body','arms','legs'].map(k=>outfit(8,k))
  const add=(i,x,y)=>{
    const m=new Mesh(parts[i],material)
    m.position.set(x,y,0);m.receiveShadow=true
    group.add(m);return m
  }
  const torso=add(0,0,0)
  const limbs=both.map(s=>[add(1,.079*s,.252),add(2,.034*s,.113)])
  group.name='入村行人'
  group.scale.setScalar(1.12)
  group.pose=(phase,pace)=>{
    const swing=sin(phase)*pace
    torso.rotation.x=pace*.052
    torso.rotation.z=.019*swing
    for(const [j,[arm,leg]] of limbs.entries()){
      arm.rotation.x=-.127+both[j]*swing*.48
      leg.rotation.x=-both[j]*swing*.61
      leg.position.y=.113-.013*Math.abs(swing)
    }
  }
  return group
}
