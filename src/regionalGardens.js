import {TAU,shift} from './mesh.js'
import {sides,gold,ivory,beam,ink,blue,aqua,clay,rose} from './regionalKit.js'
import {palm,rosette,coastalTree} from './regionalPlants.js'
import {beacon,spire} from './regionalHomes.js'

const {PI,sin,cos}=Math

function lotus(m,x,y,z,f,white){
  m.push(x,y,z,m.r()*TAU,f)
  for(let j=0;j<3;j++){
    const u=.087*cos(j*2.4),v=.088*sin(j*2.4),h=.008+j*.005
    const c=m.color(0x53954a,.145)
    for(let i=0;i<9;i++){
      const p=a=>[u+.09*cos(a),h+.012,v+.081*sin(a)]
      m.tri([u,h,v],p(TAU*i/10),p(TAU*(i+1)/10),c,3,shift(c,1.17),c)
    }
  }
  if(f>.78){
    m.post(0,0,0,.008,.083,0x738931,5)
    for(let i=0;i<9;i++){
      const a=i*TAU/9,s=sin(a),c=cos(a)
      const col=white?ivory:i%2?0xf87582:0xffb4b5
      m.quad([0,.064,0],[.04*c-.027*s,.084,.04*s+.027*c],[.079*c,.131,.079*s],[.04*c+.027*s,.084,.04*s-.027*c],col)
    }
    m.blob(0,.099,0,.031,.032,.031,gold)
  }
  m.pop()
}
function pool(k,x,y,z,f,fountain=false){
  const {m,sea}=k,n=sea?20:8
  m.push(x,y,z,.5*PI/n,f)
  m.post(0,-.026,0,.943,.115,k.stone,n,.966)
  m.fan(0,.091,0,.9,.9,sea?0x348e90:0x299aaf,12,n)
  for(let i=0;i<n;i++){
    const a=(i+.5)*TAU/n
    m.push(0,0,0,a)
    if(sea){
      m.blob(0,.093,.895,.181,m.range(.071,.172),.122,m.color(0xb1aaa0),0,.163)
      if(i%3===0)rosette(m,.053,.136,.832,.246,0x739437)
    }else{
      m.box(0,.118,.835,.718,.112,.122,i%2?clay:0xd18e52)
      k.frieze(0,.117,.899,.698,.062)
      m.box(0,.182,.836,.726,.028,.146,ivory)
      if(!(i%2))k.jar(.286,.188,.822,.074,blue,true)
    }
    m.pop()
  }
  for(let i=0;i<13;i++){
    const u=m.range(.383,.694)
    lotus(m,u*cos(i*2.4),.096,u*sin(i*2.4),m.range(.53,1.063),!sea)
  }
  if(!fountain&&sea){
    for(const j of [-1,0,1])m.blob(j*.148,.181,-.165*j,.161,j?.133:.221,.16,m.color(0xac9784))
    rosette(m,.021,.334,-.022,.237)
  }else{
    m.post(0,.085,0,.138,.367,ivory,8,.09)
    m.post(0,.418,0,.119,.122,aqua,12,.311)
    m.post(0,.531,0,.318,.046,gold,12)
    m.fan(0,.578,0,.287,.287,0x64b9b4,12)
    m.post(0,.566,0,.064,.148,ivory,8,.028)
    for(let j=0;j<6;j++){
      const a=j*TAU/6
      const p=t=>[(.261+.125*t)*cos(a),.573+.117*t-.589*t*t,(.261+.125*t)*sin(a)]
      for(let i=0;i<5;i++)m.beam(p(i/5),p((i+1)/5),.012,0xaee9de,4,.012,12,false)
    }
  }
  m.pop()
}
function pavilion(k,x,y,z,f){
  const {m,sea}=k,n=6,r=.683
  m.push(x,y,z,0,f)
  m.post(0,-.018,0,.824,.133,k.stone,n)
  m.post(0,.113,0,.756,.044,ivory,n)
  for(let j=0;j<n;j++){
    m.push(0,0,0,j*TAU/n)
    k.post(r*.5,.141,r*.866,.841,.046,sea?rose:clay)
    if(j!==0&&j!==3)k.rail(0,.154,r*.866,r,0,.188)
    if(sea){
      m.box(0,.925,r*.866,r+.063,.107,.086,aqua)
      for(const s of sides)m.beam([s*.317,.68,r*.866],[s*.102,.926,r*.866],.029,beam)
    }else k.arch(0,.15,r*.866,.553,.745,aqua,null,.099)
    if(!(j%2))k.lamp(.248,.926,r*.74,.891)
    m.pop()
  }
  m.post(0,.154,0,.079,.211,beam,8)
  m.post(0,.348,0,.282,.063,ivory,8)
  if(sea){
    for(let j=0;j<6;j++){
      m.push(0,0,0,j*TAU/6)
      for(let i=0;i<11;i++){
        const p=(i,t)=>[(i/11-.5)*t*.943,1.536-.498*t-.061*sin(PI*t),.818*t]
        const col=m.color(i%2?0xeaa850:0xca863a)
        for(let h=0;h<3;h++){
          const a=h/3,b=(h+1)/3
          m.quad(p(i,a),p(i+1,a),p(i+1,b),p(i,b),col,1)
        }
        m.tri(p(i,1),p(i+1,1),[(i/11-.46)*.942,m.range(.934,1.013),.831],col,1)
      }
      m.beam([0,1.546,0],[.471,1.038,.818],.024,ivory,5)
      m.pop()
    }
    m.post(0,1.517,0,.086,.146,aqua,6,.021)
  }else{
    m.post(0,.917,0,.831,.108,clay,6)
    m.post(0,1.021,0,.867,.051,ivory,6)
    k.dome(0,1.067,0,.676,.521,blue,18)
  }
  k.steps(0,0,.818,.557,.156,2)
  m.pop()
}
function rockery(k){
  const {m,sea}=k
  pool(k,.089,0,.117,.82)
  for(const [x,z,h] of [[-.53,-.234,.883],[.121,-.476,1.146],[.533,-.129,.689],[-.667,.299,.522]]){
    for(let i=0;i<4;i++){
      if(sea)m.blob(x+.043*sin(i),i*h*.219+.075,z,.326-i*.028,h*.212,.264,m.color(0x8a9391),0,.243)
      else m.post(x+.037*sin(i),.041+i*h*.228,z,.301-i*.036,.241*h,m.color(i%2?0xcd653b:0xe49152),7,.289-i*.034)
    }
    rosette(m,x+.124,h*.894,z,.201)
  }
  if(sea)coastalTree(m,-.511,.671,-.365,.941)
  else palm(m,.123,.883,-.494,.999,true)
}
function garden(k,t){
  const {m,sea}=k,royal=t==='royalGarden',big=t==='lotusCourt',w=royal?5:big?4:3
  k.pad(0,0,0,w-.159,w-.171,.049,sea?0xd7b981:0xdfa755)
  const z=w/2-.17
  for(const s of sides){
    k.rail(z*s,.048,0,w-.354,PI/2,.248)
    k.rail(s*(w*.25+.107),.049,z,w*.5-.561,0,.187)
    k.jar(s*.544,.053,z-.054,.121,sea?rose:aqua,true)
    for(const a of sides){
      const x=s*(z-.188),v=a*(z-.238)
      if(a===1&&s===1)coastalTree(m,x,.049,v,royal?1.41:.969,!sea)
      else palm(m,x,.049,v,royal?2.116:1.37,!sea,true)
    }
  }
  k.rail(0,.048,-z,w-.37,0,.237)
  const r=royal?1.503:big?1.147:.831
  pool(k,big?-.274:0,.047,big?.226:.19,r,!big)
  const len=royal?3.279:big?2.867:1.769
  const back=royal?-1.442:big?-1.116:-.873
  k.deck(0,.05,back,len,.61,.113)
  for(const s of sides){
    k.post(s*(len/2-.063),.164,back,.714)
    k.rail(s*len*.486,.16,back,.582,PI/2,.196)
    k.lamp(s*len*.373,.826,back+.257,.811)
    for(let j=0;j<6;j++){
      const a=.39+j*.314
      const x=s*(r+.157)*sin(a),v=(r+.122)*cos(a)+.19
      m.push(x,.053,v,a*s)
      m.box(0,.012,0,r*.288,.038,r*.172,j%2?ivory:clay,11)
      m.pop()
    }
  }
  if(sea)k.gable(0,.856,back,len+.094,.741,.273,blue)
  else{
    k.terrace(0,.847,back,len+.049,.637,true)
    const n=royal?4:3
    for(let j=0;j<n;j++)k.arch(len*((j+.5)/n-.5),.163,back+.219,len*.79/n,.633,aqua,null,.087)
  }
  if(royal){
    for(const s of sides)pavilion(k,1.524*s,.054,-1.475,.914)
    k.sign(0,.822,back+.397,'栖霞别苑',.661)
  }else if(big){
    pavilion(k,1.044,.059,.021,.852)
    for(let j=0;j<4;j++){
      m.push(1.068+.166*sin(j*2.09),.047,.75+j*.254,j%2?.431:-.328)
      k.deck(0,0,0,.552,.359,.101)
      m.pop()
    }
  }else{
    k.jar(-.812,.049,.817,.169,clay,true)
    for(let i=0;i<3;i++)m.blob(-.874+.059*i,.135+i*.185,-.317,.324-i*.033,.235,.218,m.color(sea?0x918777:0xd87543))
  }
}

function lookout(k,t){
  const {m,sea}=k,drum=t==='drumTower',tall=t==='pagoda',N=tall?7:drum?2:3
  k.deck(0,0,-.097,2.597,2.295,.179)
  k.steps(0,0,1.244,.893,.18)
  for(const s of sides){
    k.jar(s*1.098,.181,.839,.134,sea?blue:clay,true)
    if(tall)palm(m,s*1.057,.19,-.864,1.41,!sea)
  }
  let y=.176
  const center=-.133
  for(let j=0;j<N;j++){
    const last=j===N-1
    const w=(tall?1.61:1.919)*(1-.456*j/N),h=drum&&last?1.203:tall?.391:.596
    const color=sea?j%2?rose:blue:j%2?aqua:blue
    if(drum&&last){
      for(const s of sides)for(const z of sides)k.post(.691*s,y,center+z*.592,h,.077,sea?rose:clay)
      m.box(0,y+.426,center,1.69,.115,.121,beam)
      m.beam([0,y+.533,center-.341],[0,y+.533,center+.279],.412,0xb33222,18)
      for(const s of sides){
        m.beam([0,y+.533,center+.266*s],[0,y+.533,center+.351*s],.446,beam,18)
        m.beam([0,y+.533,center+.351*s],[0,y+.533,center+.374*s],.398,ivory,18)
        m.beam([.26*s,y+.035,center+.456],[.469*s,y+.717,center+.488],.024,k.wood)
        m.blob(.469*s,y+.717,center+.488,.063,.063,.063,rose)
      }
      for(let i=0;i<16;i++)m.blob(.414*cos(i*PI/8),y+.533+.414*sin(i*PI/8),center+.365,.019,.019,.021,gold)
      if(!sea)k.arch(0,y+.053,center+.62,1.251,1.075,aqua,null,.123)
    }else if(tall){
      m.post(0,y,center,w*.481,h,sea?j%2?0xe18c62:ivory:k.wall,8,w*.443)
      for(let i=0;i<8;i++){
        m.push(0,y,center,i*PI/4)
        k.windowPane(0,h*.146,w*.431,.163,h*.705,i===0&&!j,color)
        m.pop()
      }
    }else k.facade(0,y,center,w,w*.738,h,{entry:j===0,bays:3,c:color,light:false})
    y+=h
    if(tall){
      m.post(0,y-.044,center,w*.502,.112,beam,8,w*.694)
      m.post(0,y+.061,center,w*.733,.074,color,8,w*.677,1)
      m.post(0,y+.13,center,w*.681,.026,ivory,8)
      for(let i=0;i<8;i++){
        m.push(0,y,center,i*PI/4)
        if(sea)k.rail(0,.158,w*.603,w*.488,0,.126,beam)
        else{
          m.box(0,.182,w*.588,w*.468,.073,.06,color)
          for(const s of sides)m.box(s*w*.165,.241,w*.586,.054,.112,.061,gold)
        }
        if(j%2===0&&i%2===0)k.lamp(0,.062,w*.675,.751)
        m.pop()
      }
      y+=.154
    }else{
      if(sea){
        k.gable(0,y,center,w+.569,w*.744+.52,last?.53:.308,color)
        if(!last)m.box(0,y+.203,center,w+.329,.109,w*.75+.337,k.wood)
      }else k.terrace(0,y,center,w+.378,w*.792+.37,true)
      for(const s of sides)k.lamp(s*w*.448,y-.019,center+w*.379+.149,.922)
      if(!j)k.sign(0,y-.124,center+w*.37+.039,drum?'暮鼓楼':'摘星阁',.572)
      y+=sea?last?.468:.251:.061
    }
  }
  if(tall){
    k.sign(0,.584,.979,'凌云阁',.559)
    if(sea)beacon(k,0,y,center,.611,blue)
    else k.dome(0,y,center,.449,.543,aqua,20)
  }else if(drum){
    if(sea)k.pennant(0,y-.016,center,.819,rose)
    else k.dome(0,y,center,.613,.504,aqua)
  }else{
    if(!sea){k.dome(0,y,center,.588,.451,blue);y+=.676}
    // Armillary sphere and its inclined ecliptic ring.
    m.post(0,y-.062,center,.167,.269,beam,8,.099)
    for(const a of [0,PI/2,.7]){
      const p=i=>{
        const b=TAU*i/28,u=.403*cos(b),v=.403*sin(b)
        return a===.7?[u,y+.576+v*.377,center+v*.927]:[u*cos(a),y+.576+v,center+u*sin(a)]
      }
      for(let j=0;j<28;j++)m.beam(p(j),p(j+1),.025,a===.7?rose:gold,5,.025,0,false)
    }
    m.blob(0,y+.576,center,.139,.139,.139,gold,6,.034)
    ;(m.lights??=[]).push(m.point([0,y+.576,center]))
    m.beam([-.248,y+.124,center],[.248,y+1.028,center],.021,ink,6)
  }
}
function palace(k){
  const {m,sea}=k
  k.deck(0,0,-.135,3.723,3.407,.223)
  k.steps(0,0,1.818,1.332,.228,5)
  k.deck(0,.219,-.361,2.541,2.213,.239)
  k.steps(0,.222,1.013,.897,.242,5)
  for(const s of sides){
    if(sea)beacon(k,1.427*s,.224,-.957,1.165,s>0?blue:rose)
    else spire(k,1.427*s,.221,-.957,1.314)
    k.rail(1.692*s,.221,.537,1.775,PI/2,.33)
    k.rail(1.234*s,.221,1.474,.987,0,.283)
    k.jar(s*1.157,.222,1.207,.198,sea?rose:aqua,true)
    for(let j=0;j<2;j++)k.post(s*(.456+.598*j),.454,.654,1.095,.076,sea?rose:clay)
    k.lamp(.812*s,1.511,.758,1.368)
  }
  k.facade(0,.457,-.462,2.176,1.41,1.136,{bays:5})
  k.frieze(0,1.502,.717,2.391,.151,sea?blue:aqua)
  if(sea){
    k.gable(0,1.571,-.284,2.869,2.322,.59,blue)
    k.gable(0,1.971,.52,1.448,1.022,.47,rose,true)
    k.facade(0,1.963,-.588,1.777,1.177,.884,{bays:5,entry:false})
    k.gable(0,2.836,-.582,2.182,1.607,.586,0xd39426)
    k.gable(0,3.167,-.145,1.026,.966,.472,blue,true)
    k.pennant(0,3.579,-.554,.721,rose)
    for(const s of sides)k.pennant(s*1.641,.212,.551,1.834,gold)
  }else{
    k.terrace(0,1.585,-.327,2.52,2.132,true)
    for(let i=-1;i<=1;i++)k.arch(i*.713,.451,.679,.656,.978,aqua,null,.181)
    k.facade(0,1.649,-.427,1.649,1.418,.757,{entry:false})
    k.terrace(0,2.405,-.427,1.817,1.632,true)
    k.dome(0,2.474,-.427,.82,.91,0xdd8e1f,24)
    for(const s of sides)k.dome(s*.975,1.649,.279,.339,.288,blue)
    k.rug(0,.237,1.294,.769,.464)
  }
  k.sign(0,1.526,.791,'云阙',.612)
}
export function gardens(k,t){
  if(t==='pavilion')pavilion(k,0,0,0,1.012)
  else if(t==='pool')pool(k,0,0,0,.989)
  else if(t==='rockery')rockery(k)
  else if(['park','royalGarden','lotusCourt'].includes(t))garden(k,t)
  else if(['drumTower','starHall','pagoda'].includes(t))lookout(k,t)
  else if(t==='skyPalace')palace(k)
  else return false
  return true
}
