import {TAU,shift} from './mesh.js'
import {sides,gold,ivory,beam,ink,clay,rose,blue,aqua} from './regionalKit.js'
import {palm,rosette} from './regionalPlants.js'
import {estatePlan,estatePaving,gardenTable} from './estates.js'

const {PI,sin,cos,min}=Math
const roofColors=[0x197187,0xd96235,0x288e86,0xc18a45,0x315c92,0xb94626,0x29787b,0x318a9d]
const stucco=[0xf5bc81,0xce7241,0xffcd86,0xe29452,0xfad8a1,0xe9a35a,0xc8663f,0xffc689]
const domes=[0x107c8a,0x2465a3,0x339774,0x284c7a,0x1e6370,0xb95529,0x3982ac,0x008679]

// A tapered harbour beacon, with a glazed lantern room and a gallery.
export function beacon(k,x,y,z,f=1,band=rose){
  const {m,rail}=k
  m.push(x,y,z,0,f)
  m.post(0,0,0,.463,.19,0x787165,12,.41)
  for(let j=0;j<5;j++){
    const r=.402-.032*j
    m.post(0,.186+.341*j,0,r,.344,j%2?band:ivory,12,r-.032)
    for(let a=0;a<3;a++){
      m.push(0,0,0,a*TAU/3+j*.27)
      m.box(0,.34+j*.341,r-.021,.078,.135,.034,ink)
      m.box(0,.34+j*.341,r,.052,.103,.011,0xffc252,6)
      m.pop()
    }
  }
  m.post(0,1.89,0,.272,.097,beam,12,.427)
  m.post(0,1.98,0,.443,.062,ivory,12)
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    m.push(0,2.031,0,a)
    rail(0,0,.391,.325,0,.159,beam)
    m.post(.211,0,0,.023,.473,ink,6)
    m.pop()
  }
  m.post(0,2.044,0,.195,.441,0xffce68,12,.195,6)
  m.post(0,2.483,0,.336,.078,beam,12,.312)
  m.post(0,2.56,0,.393,.277,blue,12,.065,1)
  m.post(0,2.82,0,.066,.18,gold,8,.009)
  ;(m.lights??=[]).push(m.point([0,2.26,0]))
  m.pop()
}
export function spire(k,x,y,z,f=1,c=aqua){
  const {m,dome,arch}=k
  m.push(x,y,z,0,f)
  m.post(0,0,0,.383,.16,clay,8,.346)
  m.post(0,.16,0,.342,1.47,0xffce8a,8,.244)
  for(let j=0;j<3;j++){
    const h=.45+j*.492,r=.341-.033*j
    m.post(0,h,0,r,.063,c,8,r+.003)
    m.post(0,h+.06,0,r+.005,.024,ivory,8)
  }
  m.post(0,1.595,0,.257,.127,clay,8,.401)
  m.post(0,1.716,0,.411,.073,ivory,8)
  m.post(0,1.789,0,.301,.47,0xf6ae5f,8)
  for(let j=0;j<8;j++){
    m.push(0,0,0,(j+.5)*PI/4)
    m.box(0,1.826,.354,.298,.089,.05,c)
    m.box(.145,1.895,.354,.059,.172,.063,ivory)
    if(j%2===0)arch(0,1.87,.281,.179,.314,c,ivory,.026)
    m.box(0,1.163,.269,.079,.246,.034,ink)
    m.pop()
  }
  dome(0,2.19,0,.329,.438,c,12)
  m.pop()
}
export function regionalHall(k,b){
  const {m,sea,deck,steps,facade,post,gable,terrace,dome,sign,frieze,jar,rail,lamp}=k
  const level=b.lv||1,upper=level>2,palace=level>5
  deck(0,0,-.1,2.84,2.51,.177)
  steps(0,0,1.364,1.096,.178,4)
  const w=sea?2.316:1.764
  facade(0,.177,-.387,w,1.49,.977,{bays:5,light:false})
  if(sea){
    gable(0,1.156,-.347,2.701,1.91,.575,0x166c83)
    const top=upper?1.628:1.513
    facade(0,top,-.36,upper?1.55:1.06,.814,upper?.57:.409,{entry:false,color:ivory,c:rose})
    gable(0,top+(upper?.57:.409),-.36,upper?1.93:1.396,1.176,.414,0xce5935)
    const y=top+(upper?.958:.792)
    if(palace)beacon(k,0,y-.096,-.349,.51,aqua)
    else {
      m.post(0,y,-.36,.035,.664,beam,7)
      m.beam([-.47,y+.387,-.36],[.47,y+.387,-.36],.021,beam,6)
      for(const s of sides){
        m.tri([s*.128,y+.38,-.356],[s*.455,y+.38,-.356],[s*.307,y+.107,-.337],s===1?rose:aqua)
        m.beam([0,y+.62,-.36],[s*.533,y-.006,-.36],.009,gold,4)
      }
    }
    for(const s of sides){
      for(const x of [.41,1.09])post(s*x,.172,.889,.817,.061,rose)
      rail(s*.808,.179,.969,.626,0,.203,aqua)
      m.box(s*1.102,.618,.797,.034,.56,.032,ivory)
      lamp(s*1.19,.962,.99,1.08)
    }
    gable(0,1.003,.719,2.61,.77,.319,0x217e8b)
    gable(0,1.267,.832,1.154,.821,.375,rose,true)
    frieze(0,.928,1.036,2.295,.111)
    sign(0,1.16,1.267,'里正堂',.679)
  }else{
    terrace(0,1.145,-.387,w+.17,1.657,true)
    if(upper){
      facade(0,1.242,-.361,1.291,1.22,.473,{entry:false})
      terrace(0,1.713,-.36,1.345,1.254)
    }
    dome(0,upper?1.776:1.22,-.415,upper?.657:.721,palace?.98:.739,0x158699,24)
    for(const s of sides){
      spire(k,s*1.115,.172,-.53,palace?.956:.806,0x225888)
      for(const x of [.399,1.07])post(s*x,.177,.854,.906,.079,clay)
      k.arch(s*.738,.183,.844,.557,.815,0x1e7284,null,.131)
      lamp(s*.735,1.038,.718,1.024)
      k.rug(s*.854,.186,.543,.34,.713,rose)
    }
    k.arch(0,.184,.906,.681,1.061,aqua,null,.144)
    m.box(0,1.093,.692,2.398,.116,.736,clay)
    terrace(0,1.13,.694,2.339,.694,true)
    frieze(0,1.103,1.073,2.377,.125,0x196078)
    sign(0,1.286,1.094,'里正堂',.689)
    k.rug(0,.186,.754,.587,.723)
  }
  for(const s of sides){
    jar(s*1.214,.178,.993,.139,sea?rose:blue,true)
    jar(s*1.26,.178,.639,.09,ivory)
    if(level>1)k.pennant(s*1.268,.179,-1.217,1.04+.056*level,s===1?rose:aqua)
  }
  for(let i=0;i<level;i++)m.blob((i-(level-1)/2)*.071,sea?1.04:1.398,sea?1.264:1.088,.025,.025,.025,gold)
}

export function regionalHouse(k,b){
  const {m,sea,deck,steps,facade,post,gable,terrace,dome,jar,rail,lamp,cloth,windcatcher}=k
  const v=b.style??((b.id||0)%4),lv=b.lv||1,upper=lv>1,c=sea?roofColors[v]:domes[v]
  const left=v%2?1:-1,raised=sea?(.154+(v%3)*.041):.084
  const w=[1.294,1.376,1.17,1.236,1.119,1.418,1.276,1.063][v]
  const h=.654+.046*(v%3),y=h+raised
  deck(0,0,-.084,1.794,1.638,raised)
  steps(0,0,.886,.517,raised,3)
  const offset=[2,4,7].includes(v)?-.16*left:0
  facade(offset,raised,-.196,w,.974,h,{c:sea?c:aqua,color:sea?(v===2||v===6?0xf5b887:ivory):stucco[v]})
  if(sea){
    const front=[1,4,6].includes(v),grass=v===3||v===7
    let top=y
    if(upper){
      deck(offset,y,-.127,w+.143,1.262,.078)
      facade(offset,y+.075,-.246,w*.841,.811,.548,{entry:lv===3,c,light:false})
      rail(offset,y+.081,.485,w+.079,0,.154,c)
      top+=.616
      for(const s of sides)post(offset+s*w*.462,raised,.468,h,.036)
    }
    gable(offset,top,-.177,w+.261,1.289,.39+.032*(v%4),c,front,grass)
    if([0,2,5,7].includes(v)||lv===3){
      cloth(offset,y-.044,.512,w*.895,.511,v===5?rose:c,.147,false)
      for(const s of sides)post(offset+s*w*.417,raised,.726,h-.195,.027)
    }
    if(v===2||v===7){
      post(left*.656,raised,-.133,h+.146)
      gable(left*.64,y+.111,-.2,.486,.693,.241,v===2?rose:blue,true)
      lamp(left*.65,y+.089,.036,.976)
    }
    if(v===4||v===6||lv===3){
      m.box(-left*.401,top+.189,-.417,.143,.437,.143,0xb86540)
      m.box(-left*.401,top+.439,-.417,.181,.076,.171,ivory)
      m.chimney=m.point([-left*.401,top+.49,-.417])
    }
    for(const s of sides)rail(s*.579,raised,.707,.49,0,.173,c)
    if(v===1||v===5)k.pennant(left*.757,raised,-.703,1.267,rose,.795)
  }else{
    terrace(offset,y,-.196,w+.073,1.06,[1,2,6].includes(v))
    let top=y+.061
    if(upper){
      facade(-left*.12,top,-.321,.945,.667,.5,{color:shift(stucco[v],1.08),light:false,entry:false})
      terrace(-left*.12,top+.491,-.321,.974,.729,lv===3)
      top+=.551
    }
    if([0,2,3,5,6].includes(v)||lv===3)dome(-left*.142,top,-.273,upper?.318:.366,.342,c,14)
    else k.rug(offset,top+.006,-.196,w*.6,.667,c)
    if([1,2,4,7].includes(v)||lv===3)windcatcher(left*.633,raised,-.537,.336,top+.372)
    if(v===3||v===6)windcatcher(-left*.579,raised,-.501,.26,top+.185)
    if(v%3!==2){
      cloth(offset,y-.012,.513,w*.86,.513,v%2?rose:c,.137,false)
      for(const s of sides)post(offset+s*w*.398,raised,.72,h-.121,.029)
    }else{
      k.arch(offset,raised,.664,.478,h-.02,c,null,.113)
      m.box(offset,y,.497,.723,.098,.462,clay)
    }
    k.rug(offset,raised+.008,.506,.449,.411,v===1?blue:rose)
    for(const s of sides)if(v%3!==s+1)jar(offset+s*w*.354,y+.063,.131,.059,ivory)
  }
  jar(.694*left,raised,.507,.112,sea?rose:aqua,true)
  jar(-.567*left,raised,.472,.094,0xb66e33)
  if(v%2)jar(-.729*left,raised,.543,.062,ivory)
  if(lv===3)lamp(-left*.647,y,.627,.786)
}

function manorRoom(k,{x,z,w,d,h,kind,turn}){
  const {m,sea,deck,steps,post,facade,rail,frieze,sign,lamp,gable,terrace,dome,windcatcher}=k
  const hall=kind==='hall',upper=kind==='inner',wing=kind==='wing',suite=kind==='suite'
  const c=hall?blue:upper?aqua:wing?rose:suite?0x186a76:0xaf6531
  const bays=hall?7:upper||wing||suite?5:3
  const y=hall?.197:.147,porch=hall?.322:.172,face=d/2+porch
  m.push(x,0,z,turn*PI/2)
  deck(0,.044,porch/2,w+.192,d+porch+.153,y-.044)
  steps(0,.044,face+(hall?.383:.183),hall?1.293:.518,y-.044,hall?5:3)
  facade(0,y,0,w,d,h,{bays,c:sea?c:k.trim,light:false})
  const top=y+h
  if(upper||suite||hall){
    const up=hall?.688:upper?.619:.466
    deck(0,top,.079,w+.129,d+.456,.093)
    for(const s of sides){
      for(const u of [w/2,.443])post(s*u,y,face,h,.044,sea?c:clay)
      lamp(s*w*.413,top-.031,face,.921)
    }
    if(sea)rail(0,top+.106,d/2+.268,w+.104,0,.209,c)
    else{
      for(const s of sides)k.arch(s*(w/4+.178),y,face,w/2-.591,h-.118,aqua,null,.144)
      k.arch(0,y,face,.74,h-.112,blue,null,.144)
      frieze(0,top+.032,d/2+.312,w+.144,.114,c)
    }
    facade(0,top+.092,-.065,w-.435,d-.175,up,{bays:bays-2,c,entry:sea,light:false})
    const roof=top+.092+up
    if(sea){
      gable(0,roof,-.048,w+.048,d+.382,hall?.662:.499,c)
      if(hall){
        gable(0,roof+.111,.586,1.211,1.063,.545,rose,true)
        for(const s of sides)gable(s*1.364,roof+.121,.408,.711,.611,.385,aqua,true)
        k.pennant(0,roof+.602,0,.824,gold)
      }else if(upper){
        for(const s of sides)gable(s*1.204,roof+.044,.321,.961,.885,.5,rose,true)
      }
    }else{
      terrace(0,roof,-.065,w-.277,d-.034,true)
      if(hall){
        dome(0,roof+.074,-.069,.747,.924,aqua,20)
        for(const s of sides){
          dome(s*1.247,roof+.074,-.079,.312,.422,blue,12)
          windcatcher(s*(w/2-.182),top+.081,-.368,.428,1.316)
        }
      }else if(upper){
        for(const s of sides)dome(s*.801,roof+.075,-.062,.469,.55,blue,16)
      }else windcatcher(-.608,roof+.076,-.157,.452,.793)
    }
    if(!suite)sign(0,top-.066,d/2+.348,hall?'福满堂':'栖霞别苑',hall?.706:.793)
  }else if(sea){
    gable(0,top,0,w+.202,d+.236,wing?.456:.353,c,kind==='study')
    if(wing){
      k.cloth(0,top-.064,d/2+.117,w*.96,.37,aqua,.078,false)
      for(const s of sides)post(s*w*.46,y,d/2+.266,h-.134,.027)
    }
  }else{
    terrace(0,top,0,w+.074,d+.064,wing)
    k.rug(0,top+.064,0,w*.62,d*.531,c)
    if(wing)windcatcher(w*.312,top+.06,-.157,.342,.758)
    else if(kind==='study')dome(0,top+.073,0,.385,.451,aqua)
  }
  if(wing){
    for(const s of sides)k.jar(s*w*.366,y,face,.091,c,true)
    lamp(0,top,face,.737)
  }
  m.pop()
}
function manorGarden(k,{x,z,size,kind}){
  const {m,sea,post,rail,deck,lamp,arch}=k
  m.push(x,.044,z,0,size)
  if(kind==='pavilion'){
    deck(0,0,0,1.179,1.179,.131)
    for(const s of sides)for(const a of sides)post(.504*s,.129,.504*a,.872,.044)
    for(let j=0;j<4;j++){
      m.push(0,0,0,j*PI/2)
      if(sea)rail(0,.131,.504,.994,0,.19,aqua)
      else arch(0,.13,.503,.817,.738,blue,null,.134)
      lamp(.426,.952,.512,.748)
      m.pop()
    }
    if(sea){
      k.gable(0,1,0,1.385,1.415,.446,rose)
      k.pennant(0,1.427,0,.571,aqua,.61)
    }else{
      k.terrace(0,1,0,1.201,1.201)
      k.dome(0,1.067,0,.544,.586,aqua)
    }
    k.rug(0,.137,0,.773,.738)
  }else if(kind==='table'){
    gardenTable(m,ivory,sea?beam:clay,sea?aqua:blue)
  }else if(kind==='pond'){
    // Shell-edged lagoon on the coast, octagonal tiled fountain inland.
    const n=sea?18:8
    m.post(0,.003,0,.885,.126,k.stone,n,.934)
    m.post(0,.103,0,.943,.041,ivory,n)
    m.fan(0,.151,0,.834,.834,0x328995,12,n)
    for(let i=0;i<n;i++){
      const a=TAU*i/n
      m.blob(.893*cos(a),.172,.893*sin(a),.074,.067,.074,i%2?ivory:aqua)
    }
    if(sea){
      for(let j=0;j<4;j++){
        m.blob(.134*j-.474,.239,.468,.238,.171,.273,m.color(0x868c79))
        rosette(m,.134*j-.477,.322,.468,.329)
      }
      palm(m,-.388,.246,.493,1.296)
    }else{
      for(let j=0;j<2;j++){
        m.post(0,.148+j*.29,0,.113,.247,aqua,8,.071)
        m.post(0,.379+j*.29,0,.145,.098,ivory,12,.425-j*.179)
        m.post(0,.476+j*.29,0,.418-j*.179,.028,gold,12)
        m.fan(0,.509+j*.29,0,.386-j*.179,.386-j*.179,0x48c3cd,12,12)
      }
      for(let i=0;i<8;i++){
        const a=TAU*i/8
        m.beam([.39*cos(a),.508,.39*sin(a)],[.526*cos(a),.143,.526*sin(a)],.022,0x92e3da,4,.01,12)
      }
    }
  }else if(kind==='tree'){
    m.post(0,0,0,.253,.099,ivory,10,.271)
    m.fan(0,.105,0,.239,.239,0x876238,0,10)
    palm(m,0,.101,0,1.231,!sea,true)
  }else if(kind==='rock'){
    for(let j=0;j<4;j++){
      const a=j*2.4
      m.blob(.288*cos(a),.133,.288*sin(a),.257,.37,.209,m.color(k.stone))
      rosette(m,.256*cos(a),.309,.267*sin(a),.396)
    }
  }else k.jar(0,0,0,.159,sea?rose:blue,true)
  m.pop()
}
function regionalEstate(k,b,fence){
  const {m,sea,post,gable,arch,frieze,lamp}=k
  const p=estatePlan(b)
  estatePaving(m,p,ivory,sea?0x9c7653:0x9d5839,sea?aqua:blue)
  // Front rooms face inward. The second entrance is a shaded loggia.
  const w=p.edge-.651
  for(const s of sides){
    const x=s*(.562+w/2)
    m.push(x,.044,p.gate,PI)
    k.facade(0,0,0,w,.474,.591,{bays:Math.ceil(w/.568),light:false})
    m.push(0,0,-.246,PI)
    const count=Math.ceil(w/.72)
    for(let j=0;j<count;j++){
      const u=w*((j+.5)/count-.5)
      k.windowPane(u,.142,0,.277,.296,false,sea?blue:aqua)
    }
    if(!sea)frieze(0,.524,.026,w,.08,aqua)
    m.pop()
    if(sea)gable(0,.585,0,w-.125,.624,.295,aqua)
    else k.terrace(0,.591,0,w+.092,.621,true)
    m.pop()
    m.push(x,0,p.inner)
    fence(w+.112)
    for(let j=0;j<=count;j++){
      const u=w*(j/count-.5)
      post(u,.044,0,.746,.046,sea?beam:clay)
      if(j%2===0)lamp(u,.779,.213,.733)
    }
    if(sea)k.cloth(0,.821,0,w,.513,rose,.096,false)
    else{
      m.box(0,.775,0,w,.114,.445,clay)
      frieze(0,.765,.222,w,.118,aqua)
    }
    m.pop()
    k.jar(s*.551,.044,p.gate+.24,.128,sea?rose:blue,true)
  }
  for(const z of [p.gate,p.inner]){
    const front=z===p.gate
    for(const s of sides){
      post(.472*s,.044,z,.96,.071,sea?beam:clay)
      lamp(.481*s,.976,z+.226,.941)
    }
    if(sea){
      gable(0,.956,z,1.421,.731,.389,front?blue:rose)
      frieze(0,.891,z+.083,1.164,.116,aqua)
    }else{
      arch(0,.044,z,.844,.986,front?blue:aqua,null,.28)
      m.box(0,1.107,z,1.391,.146,.469,clay)
      frieze(0,1.105,z+.24,1.391,.142)
    }
    if(front)k.sign(0,sea?.89:1.121,z+.273,'福满堂',.624)
  }
  m.box(0,.389,p.screen,1.118,.689,.121,ivory)
  m.box(0,.753,p.screen,1.214,.099,.201,sea?blue:clay)
  frieze(0,.164,p.screen+.066,1.116)
  k.sign(0,.431,p.screen+.082,'福',.244)
  for(const {x,z,w} of p.walls){m.push(x,0,z);fence(w);m.pop()}
  for(const {x,z} of p.doors){
    if(sea){
      for(const s of sides)post(x+.347*s,.043,z,.778,.056)
      gable(x,.815,z,1.046,.46,.239,rose)
    }else arch(x,.044,z,.664,.835,aqua,null,.122)
  }
  for(const room of p.rooms)manorRoom(k,room)
  for(const g of p.gardens)manorGarden(k,g)
}

// Enterable compounds use the same bays as yardPoint and streetHeight.
// Keep the central path, the two side passages and the return wall aligned.
export function court(k,b){
  const {m,sea,facade,deck,steps,rail,post,arch,gable,terrace,dome,frieze,sign,lamp,jar}=k
  const n=b.merged||1,f=b.w/(4*n),edge=2*n-.107
  m.push(0,0,0,0,f)
  m.box(0,.019,0,4*n-.124,.049,4*n-.124,sea?0xd7bb88:0xe9ae70,5)
  function fence(len){
    if(sea){
      m.box(0,.182,0,len,.298,.086,ivory)
      m.box(0,.314,0,len,.06,.111,aqua)
      rail(0,.337,0,len,0,.188,blue)
    }else{
      m.box(0,.31,0,len,.55,.109,clay)
      m.box(0,.565,0,len,.086,.141,ivory)
      frieze(0,.482,.05,len,.08)
      for(let i=0;i<Math.ceil(2.4*len);i++)m.box(len*((i+.5)/Math.ceil(2.4*len)-.5),.64,0,.167,.146,.107,0xf1bf76)
    }
  }
  for(const a of [PI,-PI/2,PI/2]){
    m.push(0,0,0,a);m.push(0,0,edge);fence(2*edge);m.pop();m.pop()
  }
  if(n>1){
    regionalEstate(k,b,fence)
    m.pop()
    return
  }
  const wing=(x,z,w,d,h,main=false)=>{
    m.push(x,0,z)
    deck(0,.045,0,w+.163,d+.16,.103)
    if(main&&b.lv>1){
      facade(0,.147,0,w,d,h,{bays:5,light:false})
      m.box(0,h+.147,0,w+.148,.071,d+.143,k.stone)
      rail(0,h+.175,d/2+.056,w+.116,0,.174)
      m.push(0,h+.032,-.064)
      w-=.402;d-=.162;h=.529
    }
    facade(0,.147,0,w,d,h,{bays:main?5:3,light:false})
    if(sea){
      gable(0,h+.142,0,w+.274,d+.319,main?.481:.344,main?blue:0xc75d36)
      if(main){
        gable(0,h+.311,.321,w*.409,.654,.376,aqua,true)
        sign(0,h+.064,d/2+.062,'福满堂',.641)
      }
    }else{
      terrace(0,h+.142,0,w+.066,d+.067,true)
      if(main){
        dome(0,h+.218,0,.451,.514,aqua)
        for(const s of sides)k.windcatcher(s*.91,h+.204,-.193,.342,.647)
        sign(0,h+.129,d/2+.07,'福满堂',.615)
      }else k.rug(0,h+.213,0,w*.644,d*.66)
    }
    if(main&&b.lv>1)m.pop()
    m.pop()
  }
  wing(0,-1.177,2.781,.867,.846,true)
  steps(0,.045,-.492,.688,.111)
  for(const side of sides){
    m.push(1.399*side,0,.248,-side*PI/2)
    wing(0,0,1.493,.608,.644)
    m.pop()
    m.push((edge+.381)/2*side,0,1.715)
    fence(edge-.375)
    m.pop()
    post(side*.381,.047,1.667,.865,.063,sea?beam:clay)
    lamp(side*.525,.844,1.787,.924)
    for(let j=0;j<9;j++)m.slab(side*.69,.052,-.266+.195*j,.288,.187,j%2?ivory:0xb88a57,5)
    jar(side*.849,.052,1.126,.124,sea?rose:blue,true)
    jar(side*.945,.053,.885,.091,ivory)
    m.post(side*.765,.046,-.285,.176,.079,ivory,9,.19)
    palm(m,side*.765,.124,-.285,.84,!sea,false,true)
  }
  if(sea)gable(0,.873,1.656,1.283,.548,.301,aqua)
  else{
    arch(0,.04,1.676,.638,.877,0x247c85,null,.179)
    m.box(0,.948,1.671,1.196,.114,.328,clay)
    frieze(0,.956,1.834,1.153)
  }
  for(let j=0;j<6;j++)m.slab(0,.055,1.062+.143*j,.626,.134,ivory,5)
  k.rug(0,.054,-.079,.826,.492,sea?0x287686:rose)
  m.box(0,.35,.464,1.089,.612,.082,ivory)
  m.box(0,.662,.464,1.184,.077,.179,sea?blue:clay)
  frieze(0,.194,.505,1.08,.093)
  sign(0,.434,.519,'福满堂',.613)
  for(const s of sides)m.box(s*.531,.369,.463,.058,.619,.116,aqua)
  if(b.lv>=3)for(const s of sides)k.pennant(s*(edge-.125),.055,1.689,1.316,s===1?rose:aqua,.753)
  m.pop()
}

// Open-air classroom. A ship's bell calls the coastal pupils in, while the
// desert school shades stepped reading benches with an arched loggia.
export function academy(k,b){
  const {m,sea,trim}=k
  const level=b.lv||1,base=.146,h=1.129+.071*level
  k.deck(0,0,-.055,2.804,2.449,base)
  k.steps(0,0,1.331,.739,base)
  k.facade(-.274,base,-.75,1.987,.727,h-base,{c:sea?blue:0x1d777c,light:false,entry:false,bays:4})
  const tower=.917
  if(sea){
    k.gable(-.271,h,-.722,2.188,1.198,.492,rose)
    k.facade(tower,base,-.73,.708,.783,h+.371,{bays:1,light:false,c:blue})
    m.box(tower,h+.489,-.727,.881,.107,.91,ivory)
    for(const s of sides)for(const a of sides)k.post(tower+.308*s,h+.501,-.727+a*.316,.659,.04)
    const top=h+1.148
    m.post(tower,top-.159,-.73,.022,.162,beam,6)
    m.post(tower,top-.413,-.73,.211,.264,gold,12,.09)
    m.post(tower,top-.455,-.73,.234,.056,clay,12)
    m.blob(tower,top-.482,-.73,.055,.068,.055,gold)
    k.gable(tower,top,-.728,.951,.979,.416,blue,true)
    k.pennant(tower,top+.33,-.737,.589,rose,.78)
    k.cloth(-.269,1.008,-.014,1.952,.834,blue,.066)
  }else{
    k.terrace(-.261,h,-.762,2.017,.84,true)
    k.facade(tower,base,-.758,.756,.792,h+.488,{light:false,bays:1})
    k.terrace(tower,h+.605,-.761,.841,.85,true)
    k.dome(tower,h+.673,-.754,.425,.567,blue)
    for(const s of sides)k.windcatcher(-.255+s*.741,h+.064,-.737,.279,.52)
    for(let j=-1;j<=1;j++)k.arch(-.266+j*.716,base,.293,.586,.856,trim,null,.14)
    k.terrace(-.269,1.025,-.024,2.235,.817)
    k.frieze(-.268,1.031,.396,2.232,.117,blue)
    k.rug(-.284,base+.01,.469,1.892,1.151)
  }
  const back=-.366
  m.box(-.276,.671,back,1.296,.544,.092,beam)
  m.box(-.276,.672,back+.047,1.231,.483,.022,0x174744)
  for(let i=0;i<6;i++)for(let j=0;j<(i%2?3:4);j++)
    m.box(-.79+i*.21,.809-j*.089,back+.06,.104-.013*j,.018,.011,ivory)
  k.sign(-.263,sea?1.092:1.174,.441,'栖川书院',.706)
  for(let j=0;j<2;j++)for(let i=0;i<3;i++){
    const x=i*.532-.789,z=.124+j*.529
    m.box(x,base+.184,z,.437,.041,.209,k.wood)
    for(const s of sides)m.box(x+.164*s,base+.095,z,.031,.176,.187,beam)
    m.box(x+.02,base+.218,z,.259,.027,.165,ivory)
    m.box(x+.02,base+.234,z,.013,.012,.164,clay)
    m.box(x,base+.081,z+.208,.318,.144,.122,sea?blue:rose)
  }
  for(const s of sides){
    k.rail(s*1.315,base,.306,1.595,PI/2,.211)
    k.lamp(-.269+.922*s,.942,.384,.832)
    if(level>1)k.pennant(1.266*s,base,1.046,level===3?1.436:1.003,level===3?gold:trim,.705)
  }
  palm(m,.981,base,.483,1.38,!sea)
  k.jar(1.053,base,.927,.13,trim,true)
}

export function crate(k,x,y,z,f=1,c=k.wood){
  const {m}=k
  m.push(x,y,z,0,f)
  m.box(0,.111,0,.323,.221,.272,c)
  for(const s of sides){
    m.box(s*.107,.113,0,.022,.23,.283,ivory)
    m.box(0,.107+s*.076,.143,.33,.021,.021,beam)
  }
  m.pop()
}
function depotUnit(k,b,x,z,f=1){
  const {m,sea,deck,steps,facade,gable,terrace,post,sign,jar,frieze}=k
  const food=b.type==='barn',lv=b.lv||1
  m.push(x,0,z,0,f)
  deck(0,0,-.07,1.849,1.586,.163)
  steps(0,0,.884,.656,.168)
  if(food){
    for(const s of sides){
      const u=s*.413,h=.587+.104*lv
      if(sea){
        for(const a of sides)for(const f of sides)post(u+.25*a,.137,-.218+.252*f,.232)
        m.post(u,.362,-.22,.29,h,0xb27240,12,.363)
        for(let j=0;j<12;j++){
          const a=TAU*j/12
          m.beam([u+.287*sin(a),.362,-.22+.287*cos(a)],[u+.369*sin(a),.362+h,-.22+.369*cos(a)],.014,0xf3c884,4)
        }
        for(let j=0;j<4;j++)m.post(u,.388+h*j/4,-.22,.308+.018*j,.029,aqua,12)
        for(let j=0;j<5;j++)m.post(u,.345+h+j*.078,-.22,.443-.081*j,.098,m.color(0xd59941),12,.339-.079*j,1)
        m.post(u,.725+h,-.22,.052,.126,beam,6,.012)
      }else{
        m.post(u,.162,-.217,.39,h+.129,0xe39b54,12,.332)
        m.post(u,.264,-.217,.399,.064,ivory,12,.392)
        k.dome(u,h+.237,-.217,.346,.376,0xdb6d33,12)
        k.arch(u,.165,.175,.209,.352,beam,ink,.031)
        m.post(u,h+.203,-.217,.363,.068,blue,12)
      }
    }
    for(let i=0;i<5;i++){
      const u=(i%3-1)*.302,v=i>2?.284:.17
      m.blob(u+(i>2?.146:0),v+.081,.405,.19,.117,.141,m.color(0xe7bf76),0,.051)
    }
    for(const s of sides)post(.429*s,.16,.638,.599,.026)
    sign(0,.714,.651,'聚丰仓',.871)
  }else{
    const h=.584+.136*lv
    facade(0,.158,-.432,1.501,.574,h,{bays:5,color:sea?ivory:clay,light:false})
    for(const s of sides)post(s*.755,.158,.479,h,.059)
    if(sea)gable(0,h+.163,-.103,1.76,1.41,.384,blue)
    else{
      terrace(0,h+.158,-.089,1.731,1.404,true)
      frieze(0,h+.132,.627,1.693,.132)
      k.windcatcher(-.51,h+.207,-.393,.301,.519)
    }
    for(let i=0;i<5+lv;i++)crate(k,.416*(i%3-1),.164+.217*Math.floor(i/3),.031,1.02,m.pick([0xbb692b,0x20968d,rose]))
    for(const s of sides)jar(s*.489,.165,.451,.146,s===1?blue:rose)
    sign(0,h+.024,.595,'百货仓',.75)
  }
  for(let j=0;j<lv;j++)m.blob(.084*(j-(lv-1)/2),food?.837:.837+.136*lv,food?.658:.599,.028,.027,.028,gold)
  m.pop()
}
export function storehouse(k,b){
  if(!b.merged)return depotUnit(k,b,0,0)
  const {m,sea,post,sign,gable,frieze}=k,n=b.merged===1?2:3,size=2.04*n
  m.push(0,0,0,0,b.w/size)
  k.pad(0,-.061,0,size-.096,size-.085,.066)
  for(let z=0;z<n;z++)for(let x=0;x<n;x++)depotUnit(k,b,2.035*(x+.5-n/2),1.936*(z+.5-n/2)-.108,.937)
  const front=size/2-.227
  for(const s of sides)post(.734*s,0,front,1.074,.064)
  if(sea)gable(0,1.09,front,1.932,.377,.276,rose)
  else{
    k.arch(0,.007,front,1.33,1.119,aqua,null,.154)
    frieze(0,1.2,front+.082,1.808,.128)
  }
  sign(0,.982,front+.11,b.type==='barn'?'聚丰仓':'百货仓',.876)
  m.pop()
}
