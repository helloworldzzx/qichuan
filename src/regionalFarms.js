import {CROPS,GROW_DAYS,growing,winterCrop} from './farming.js'
import {TAU,shift,oval} from './mesh.js'
import {frond,palm,rosette} from './regionalPlants.js'
import {sides,ivory,aqua,blue,rose,clay,beam} from './regionalKit.js'
import {BOOK} from './catalog.js'
const {sin,cos,PI,max}=Math
const stalk=0x7c9c38

function bunch(m,x,y,z){
  for(let j=0;j<4;j++){
    for(let i=0;i<5;i++){
      const a=i*TAU/5+j*.53,u=cos(a),v=sin(a)
      m.beam([x+.024*u,y-j*.043,z+.024*v],[x+.082*u,y-j*.043+.018,z+.082*v],.024,0xf8c331,5,.023)
      m.beam([x+.082*u,y-j*.043+.018,z+.082*v],[x+.104*u,y-j*.043+.053,z+.104*v],.023,0xffdc42,5,.011)
    }
  }
}
function fruitPlant(m,b,season){
  const key=b.seedling||'coconut',apple=CROPS[key][2],f=(b.growth??8)/GROW_DAYS
  const mature=f>=1,fruit=mature&&growing(b,season)
  const bare=season===3&&!b.greenhouse&&['fig','pomegranate'].includes(key)
  m.push(0,0,0,m.r()*TAU,.25+f*.75)
  const start=m.pos.length
  if(key==='coconut'||key==='datePalm'){
    palm(m,0,0,0,key==='coconut'?1.281:1.169,key==='datePalm',fruit)
  }else if(key==='banana'){
    m.post(0,0,0,.084,.688,0x86a541,8,.058)
    for(let i=0;i<8;i++)frond(m,0,.553+.021*i,0,i*2.4,.406,.118,.55,.676-.069*i,m.color(0x66a93a),6,.077)
    if(fruit){
      m.beam([0,.68,0],[.24,.602,0],.031,stalk)
      bunch(m,.24,.6,0)
      m.blob(.24,.394,0,.043,.094,.048,0x983553)
    }
    rosette(m,-.161,0,.111,.244,0x7cac3f)
  }else{
    const fig=key==='fig',mango=key==='mango'
    const h=mango?.826:fig?.647:.734,c=fig?0x4f904d:mango?0x438438:0x79a12c
    m.post(0,0,0,.064,.543,beam,6,.039)
    for(let i=0;i<5;i++){
      const a=i*2.4,u=cos(a),v=sin(a),r=i?.221:0,y=h+(i?-.034:.158)
      m.beam([0,.274,0],[u*r,y,v*r],.037,beam,5,.013)
      if(bare){
        for(const s of sides)m.beam([u*r*.71,y*.81,v*r*.71],[u*r+s*.133,y+.113,v*r-.056*s],.014,beam,4,.004)
        continue
      }
      m.blob(u*r,y,v*r,.273,fig?.144:mango?.275:.221,.254,m.color(c,.16),3)
      for(const s of sides){
        const x=.366*cos(a+.29*s),z=.366*sin(a+.29*s),fy=y-.112+.055*s
        if(!i)continue
        if(fruit){
          m.beam([x*.79,y,z*.79],[x,fy,z],.011,stalk,4)
          m.blob(x,fy,z,fig?.05:.076,mango?.108:fig?.068:.084,.074,m.color(apple),0,.072)
          if(!mango&&!fig)m.post(x,fy+.069,z,.015,.046,rose,6,.032)
          if(fig)m.post(x,fy+.041,z,.031,.038,apple,6,.011)
        }else if(season===0&&mature)m.blob(x,fy+.086,z,.046,.048,.042,fig?0xeddfae:0xff8774)
      }
    }
  }
  m.plants?.push([start,m.pos.length,...m.t.slice(0,3),Infinity])
  m.pop()
}
function plant(m,key,ripe){
  const color=m.color(CROPS[key][2],.055),leaf=m.color(0x639538,.126)
  // Slender stems do not need end faces under every crossing leaf or joint.
  const stem=(a,b,r,c,rt=r,n=4)=>m.beam(a,b,r,c,n,rt,0,false)
  switch(key){
    case 'cane':
      for(const s of sides){
        m.push(.06*s,0,.024*s,1.9*s,m.range(.85,1.11))
        stem([0,0,0],[0,.576,0],.029,ripe?color:stalk,.027,5)
        for(let i=0;i<5;i++)stem([0,i*.115+.095,0],[0,i*.115+.114,0],.032,0x946237,.032,5)
        for(let i=0;i<5;i++)frond(m,0,.47+.026*i,0,i*2.4,.146,.036,.213,.308-.052*i,leaf,3,0)
        m.pop()
      }
      break
    case 'pineapple':
      rosette(m,0,0,0,.206,0x467c47,12)
      if(ripe){
        for(let j=0;j<4;j++)stem([0,.127+j*.044,0],[0,.179+j*.044,0],.073+sin(j*.975)*.018,j%2?color:shift(color,.86),.076,7)
        for(let j=0;j<7;j++){
          const a=j*TAU/7
          stem([.077*cos(a),.149,.077*sin(a)],[.084*cos(a+.87),.26,.084*sin(a+.87)],.009,0xffd258,.009,3)
        }
        rosette(m,0,.299,0,.092,0x678d36,9)
      }
      break
    case 'sweetPotato':
      for(let j=0;j<5;j++){
        const a=TAU*j/5,u=.121*cos(a),v=.121*sin(a)
        stem([0,.03,0],[u,.069,v],.012,0x7f4633)
        m.blob(u,.071,v,.094,.038,.079,leaf,3)
      }
      if(ripe){
        m.blob(.018,.051,.046,.061,.039,.104,color)
        m.post(.039,.074,-.061,.012,.083,0xf39cb9,6,.058)
      }
      break
    case 'samphire':
      for(let i=0;i<5;i++){
        const x=.065*cos(i*2.4),z=.065*sin(i*2.4),h=m.range(.136,.287)
        stem([0,0,0],[x,h,z],.021,leaf,.017)
        for(const s of sides)stem([x*.68,h*.61,z*.68],[x+.048*s,h+.053,z+.02*s],.019,ripe?(i===1?0xcf5d40:color):leaf,.008)
      }
      break
    case 'millet':
      for(let i=0;i<4;i++){
        const x=.086*cos(i*2.4),z=.094*sin(i*2.4),h=m.range(.321,.49)
        stem([x*.67,0,z*.78],[x,h,z],.011,ripe?0xc8ac35:leaf,.011,3)
        for(const s of sides)m.tri([x,h*.36,z],[x+.044,h*.56,z],[x+.133*s,h*.707,z+.099*s],leaf,3)
        if(ripe){
          stem([x,h-.025,z],[x+.043,h+.096,z],.013,color,.043)
          stem([x+.043,h+.096,z],[x+.102,h+.131,z+.033],.042,0xffcd53,.006)
        }
      }
      break
    case 'hami':
      m.beam([-.218,.042,0],[.193,.035,.011],.015,leaf,5)
      for(const s of sides)m.blob(-.122*s,.064,.107*s,.109,.044,.092,leaf,3)
      if(ripe){
        oval(m,.036,.129,0,.171,.126,.118,color,9,5)
        for(let i=0;i<7;i++){
          const a=TAU*i/7
          const p=(v,d)=>[.036+.174*cos(a+d)*sin(v),.128+.135*cos(v),.12*sin(a+d)*sin(v)]
          for(let j=0;j<3;j++){
            const u=.525*j,v=u+.525
            m.quad(p(u,0),p(u,.067),p(v,.067),p(v,0),0xffe797)
          }
        }
        m.beam([0,.224,0],[-.032,.284,.012],.015,leaf,4)
      }
      break
    case 'cumin':
      for(let j=0;j<5;j++){
        const x=.098*cos(j*2.4),z=.098*sin(j*2.4),h=m.range(.237,.39)
        stem([0,.016,0],[x,h,z],.01,leaf,.006,3)
        if(ripe)for(let a=0;a<4;a++){
          const u=x+.038*cos(a*1.57),v=z+.038*sin(a*1.57)
          m.tri([x,h-.046,z],[u+.007,h+.037,v],[u-.007,h+.037,v],stalk)
          m.fan(u,h+.037,v,.037,.023,a%2?ivory:color,0,4)
        }
      }
      break
    case 'chickpea':
      for(let j=0;j<3;j++){
        const x=.093*cos(j*2.1),z=.093*sin(j*2.1)
        stem([0,0,0],[x,.267,z],.012,leaf,.01,3)
        for(let i=0;i<5;i++){
          const u=x*(i+2)/6+(i%2?.046:-.046)
          const y=.103+i*.042
          for(const s of sides)m.quad([u-.064,y-.012,z],[u,y+.017,z],[u+.064,y+.007,z],[u,y-.004,z+s*.064],leaf,3)
        }
        if(ripe)m.blob(x+.027,.13,z+.034,.042,.078,.043,color)
      }
      break
  }
}

function shelter(k,w,d,h){
  const {m,sea,trim,wood}=k
  for(let j=0;j<=d;j++){
    const z=(j-d*.5)*.971
    for(const s of sides)m.post(s*w*.466,.033,z,.022,h,wood,6)
    const pt=i=>[w*.466*cos(i*PI/10),h+.027+.224*sin(i*PI/10),z]
    for(let i=0;i<10;i++)m.beam(pt(i),pt(i+1),.018,sea?ivory:0xcda056,5)
  }
  for(const s of [-1,0,1])m.box(s*w*.442,h+(s?.112:.251),0,.038,.034,d-.022,trim)
  // Leave the growing beds visible between slender shade-cloth runners.
  for(const s of sides){
    m.box(s*w*.286,h+.21,0,.06*w,.017,d-.032,sea?0x9cced2:ivory)
    m.box(s*w*.286,h+.222,0,.017,.01,d-.032,trim)
  }
}
export function regionalField(k,b,stage){
  const {m,sea,rail}=k,w=b.w,d=b.d,orchard=b.type==='orchard'
  const key=b.seedling??(orchard?(sea?'coconut':'datePalm'):(sea?'pineapple':'millet'))
  const season=orchard?max(0,stage-1):stage===4?3:stage===3?2:stage===2?1:0
  const winter=season===3&&!b.greenhouse&&!winterCrop({...b,seedling:key})
  m.box(0,.019,0,w-.056,.072,d-.05,sea?0x8e5d34:0xb6703a,5)
  for(let x=0;x<w;x++)for(let z=0;z<d;z++){
    m.push(x+.5-w/2,.054,z+.5-d/2)
    if(orchard){
      m.fan(0,.004,0,.371,.375,sea?0x65783b:0x986035,5,12)
      if(key)fruitPlant(m,{...b,seedling:key},season)
    }else{
      const broad=w*d>24,rows=broad||['hami','sweetPotato','cane'].includes(key)?2:3,count=broad?2:3
      for(let i=0;i<rows;i++){
        const u=(i+.5)*.88/rows-.44
        m.box(u,.017,0,.75/rows,.045,.97,m.color(sea?0x70432d:0x8f4e28),5)
        if(key&&!winter)for(let j=0;j<count;j++){
          if((i*count+j+.5)*6<rows*count*(b.harvest||0))continue
          const f=(b.growth??GROW_DAYS)/GROW_DAYS
          m.push(u,.038,(j+.5)/count-.5,m.range(-.167,.167),(.23+.77*f)*(broad?1.12:1))
          const start=m.pos.length
          plant(m,key,f>=.875)
          m.plants?.push([start,m.pos.length,...m.t.slice(0,3),(i*count+j+.5)*6/(rows*count)])
          m.pop()
        }
      }
    }
    for(const s of sides)m.box(.471*s,.027,0,.049,.073,.999,sea?0xba8c57:0xe6a865)
    if(!sea)m.slab(.429,.007,0,.042,.996,0x4bafa5,12)
    m.pop()
  }
  if(b.greenhouse)shelter(k,w,d,orchard?1.382:.831)
  if(b.lv>1)for(const s of sides)rail(s*(w*.5-.034),.056,0,d-.064,PI/2,b.lv===3?.308:.195)
}

export function perennial(k,b,stage){
  const {m,sea,rail,post,jar}=k,{w,d}=BOOK[b.type],mul=b.type==='mulberry',tea=b.type==='tea'
  m.box(0,.024,0,w-.033,.075,d-.03,sea?0x8e603f:0xb26c38,5)
  const rows=w*2
  for(let j=0;j<rows;j++){
    const x=.463*(j-(rows-1)/2)
    m.box(x,.087,0,.393,.071,1.687,0x804830,5)
    m.slab(x+.21,.075,0,.053,1.674,0x50a69d,12)
    for(let i=0;i<(mul?3:5);i++){
      const z=mul?(i-1)*.502:(i-2)*.316
      if(mul){
        m.post(x,.094,z,.034,.416,beam,5,.024)
        for(const s of sides){
          m.beam([x,.269,z],[x+.14*s,.489,z],.019,beam,4,.011)
          if(stage!==4)m.blob(x+.109*s,.486,z,.172,.182,.226,m.color(0x698d39),3)
        }
      }else if(tea){
        m.blob(x,.207,z,.234,stage===4?.105:.218,.211,m.color(0x52802d),3,.091)
        if(stage!==4)m.blob(x+.033,.352,z-.038,.16,.126,.184,m.color(0x94ba41),3,.076)
      }else if(stage!==4){
        rosette(m,x,.121,z,.218,sea?0x4b9346:0x608858)
        m.blob(x,.349,z,.077,.055,.068,sea?0xe95646:0xb27aca)
      }
    }
  }
  for(const s of sides){
    rail(0,.061,.911*s,w-.141,0,.177)
    post(s*(w/2-.068),.05,-.915,.831)
  }
  k.cloth(0,.931,-.73,w-.132,.377,sea?blue:rose,.111,false)
  if(b.lv>1)jar(w/2-.151,.062,.708,.145,aqua,true)
  if(b.lv===3)k.pennant(-w/2+.072,.043,.878,1,clay)
}
