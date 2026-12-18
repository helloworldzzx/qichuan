import {TAU} from './mesh.js'
import {pitHead} from './mining.js'
import {sides,gold,ivory,beam,ink,clay,rose,blue,aqua} from './regionalKit.js'
import {palm} from './regionalPlants.js'
import {crate,beacon,spire} from './regionalHomes.js'

const {PI,cos,sin,ceil}=Math
const iron=0x423438

function timber(k,x,y,z,len=.69,n=3){
  const {m,sea}=k
  m.push(x,y,z)
  for(let row=0;row<n;row++)for(let i=0;i<=row;i++){
    const h=.063+.105*(n-row-1),u=.127*(i-row*.5),a=len/2+m.range(-.04,.032)
    m.beam([-len/2,h,u],[a,h,u],.061,m.color(sea?0x99532d:0x663819),7)
    m.beam([a,h,u],[a+.012,h,u],.051,0xebb067,7,.05)
    m.beam([-len/2-.014,h,u],[-len/2,h,u],.051,0xe6ac67,7)
  }
  m.pop()
}
function hearth(k,x,y,z,high,hot=true){
  const {m,sea}=k
  m.push(x,y,z)
  const c=sea?0x99432c:0xc46737
  m.post(0,0,0,.316,.321,c,10,.306)
  m.post(0,.31,0,.323,.217,sea?0xb35a39:0xd7804f,10,.184)
  m.post(0,.51,0,.174,high-.51,c,8,.121)
  for(let j=0;j<4;j++){
    const r=.18-j*.016
    m.post(0,.53+(high-.55)*j/3,0,r,.039,ivory,8)
  }
  m.post(0,high,0,.143,.056,beam,8)
  m.fan(0,high+.057,0,.102,.102,ink)
  m.chimney=m.point([0,high+.06,0])
  k.arch(0,.014,.298,.272,.268,sea?beam:ivory,ink,.058)
  if(hot){
    m.box(0,.067,.309,.215,.067,.014,0xff7921,6)
    for(let i=-1;i<=1;i++)m.post(i*.071,.071,.317,.043,.097-.035*i*i,0xffc242,5,.004,6)
  }
  m.pop()
}
function bench(k,x,y,z,w=.656,d=.308){
  const {m,wood}=k
  for(const s of sides)for(const a of sides)m.box(x+s*w*.411,y+.102,z+a*d*.368,.036,.211,.034,beam)
  m.box(x,y+.215,z,w,.048,d,wood)
}
function tray(k,x,y,z,c,f=1){
  const {m}=k
  m.push(x,y,z,0,f)
  m.post(0,0,0,.063,.063,0xcf8f42,10,.142)
  m.post(0,.062,0,.146,.019,ivory,10)
  for(let j=0;j<7;j++){
    const a=j*TAU/6
    m.blob(j?.075*sin(a):0,j?.101:.14,j?.075*cos(a):0,.041,.053,.043,m.color(c),0,.066)
  }
  m.pop()
}
function textile(k,x,y,z,f,c){
  const {m,sea}=k
  m.push(x,y,z,0,f)
  for(const s of sides)m.post(s*.295,0,0,.019,.774,beam,6)
  m.box(0,.733,0,.718,.03,.029,gold)
  m.box(0,.438,.015,.497,.619,.012,c)
  for(const s of sides)m.box(s*.21,.442,.024,.023,.6,.012,ivory)
  for(const h of [.201,.67])k.frieze(0,h,.029,.491,.067,sea?blue:ink)
  for(let j=0;j<11;j++)m.box((j-5)*.043,.104,.019,.018,.059,.012,gold)
  const diamond=(z,r,color)=>m.quad([0,.434+r,z],[-r,.434,z],[0,.434-r,z],[r,.434,z],color)
  diamond(.03,.178,gold);diamond(.034,.112,sea?0x1d656f:0x177979);diamond(.038,.059,ivory)
  m.pop()
}
function rack(k,x,y,z){
  const {m,sea}=k
  m.push(x,y,z)
  for(const s of sides){
    m.post(.293*s,0,0,.023,.674,beam,6)
    m.beam([.298*s,.691,0],[.425*s,.816,0],.023,ivory,5,.009)
    m.beam([.338*s,.731,0],[.355*s,.839,0],.019,ivory,5,.006)
  }
  m.box(0,.656,0,.726,.033,.033,beam)
  for(let i=0;i<3;i++){
    const x=(i-1)*.149
    m.beam([x,.66,0],[x,.501,.025],.008,ivory)
    m.blob(x,.436,.025,.062,.144,.032,sea?0x6c9092:0xc57946)
    m.tri([x,.319,.025],[x-.056,.245,.025],[x+.056,.245,.025],sea?0x507787:clay)
  }
  m.pop()
}
function yardProps(k,t,y){
  const {m,sea,stone,jar}=k
  if(t==='fuel'||t==='forest'){
    m.push(.475,y,.503,.15)
    timber(k,0,0,0,.661,3)
    m.pop()
    if(t==='forest'){
      for(let i=0;i<3;i++){
        const x=-.756+i*.235
        m.post(x,y,.552,.088,.131,0xb2522a,7,.108)
        palm(m,x,y+.115,.552,.4+i*.135,!sea,false,true)
      }
    }else{
      m.post(-.487,y,.526,.187,.253,beam,10,.162)
      m.post(-.487,y+.251,.526,.164,.017,gold,10)
      m.beam([-.574,y+.289,.546],[-.284,y+.655,.526],.021,beam,6)
      m.beam([-.602,y+.322,.552],[-.488,y+.25,.552],.044,iron,5,.085)
    }
  }else if(t==='stone'){
    for(let i=0;i<5;i++){
      const x=i%3*.259-.682,h=i>2?.237:0
      m.box(x,y+.114+h,.591,.246,.222,.332,m.color(sea?0xb9b8a5:0xcf9066))
    }
    m.post(.559,y,.524,.053,1.151,beam,8)
    m.beam([.559,y+.458,.525],[-.028,y+1.115,.525],.038,beam)
    m.beam([.681,y+1.11,.525],[-.162,y+1.11,.525],.044,k.wood)
    m.beam([-.079,y+1.096,.525],[-.079,y+.711,.525],.014,ivory)
    m.box(-.079,y+.595,.525,.245,.201,.298,0xb9a88a)
    for(const s of sides)m.box(-.079+s*.086,y+.595,.525,.019,.209,.315,beam)
  }else if(t==='smith'){
    m.post(.453,y,.628,.152,.195,beam,8,.136)
    m.box(.453,y+.225,.628,.261,.071,.173,iron)
    m.post(.453,y+.262,.628,.075,.077,iron,6,.088)
    m.box(.453,y+.369,.628,.284,.085,.137,iron)
    m.beam([.321,y+.375,.628],[.172,y+.375,.628],.067,iron,6,.004)
    m.beam([.418,y+.423,.591],[.591,y+.449,.788],.017,beam)
    m.box(.42,y+.435,.568,.137,.061,.071,0x74655d)
    for(let i=0;i<4;i++)m.box(-.062,y+.034+i*.052,.697,.294,.043,.087,0x756961)
  }else if(t==='hearth'){
    timber(k,-.441,y,.636,.704)
    for(let j=0;j<13;j++)m.blob(.247+m.r()*.49,y+.084+m.r()*.074,.676+m.r()*.139,.101,.099,.092,iron)
  }else if(t==='brewery'){
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.409
      jar(x,y,.573,.182,i%2?0x824127:0xb66138)
      m.post(x,y+.262,.573,.137,.045,0xb8311d,9,.081)
      m.post(x,y+.301,.573,.091,.019,gold,9)
    }
    if(!sea)k.rug(.071,y+.007,.789,.581,.161)
  }else if(t==='weave'){
    textile(k,-.479,y,.513,1,sea?0x36a6ac:0xae2720)
    bench(k,.435,y,.571,.787,.393)
    for(let i=0;i<4;i++)m.beam([.157+i*.178,y+.318,.397],[.157+i*.178,y+.318,.774],.081,[rose,blue,ivory,gold][i],9)
  }else if(t==='hunter'){
    rack(k,-.476,y,.479)
    crate(k,.469,y,.582,1.303)
    m.beam([.569,y+.036,.74],[.361,y+.812,.47],.018,beam)
    m.beam([.361,y+.812,.47],[.326,y+.946,.426],.051,iron,5,.002)
  }else if(t==='gather'||t==='clinic'){
    bench(k,.449,y,.573,.786,.391)
    for(let i=-1;i<=1;i++)tray(k,.449+.246*i,y+.239,.574,[aqua,rose,gold][i+1],.867)
    if(t==='gather'){
      for(let j=0;j<3;j++)tray(k,-.667+j*.217,y,.5+(j%2)*.2,sea?gold:rose,1.162)
    }else{
      jar(-.663,y,.624,.151,blue,true)
      jar(-.378,y,.532,.118,ivory,true)
      for(let i=0;i<4;i++){
        m.box(.499,y+.198+i*.119,.103,.565,.113,.162,k.wood)
        for(let j=-1;j<=1;j++)m.box(.499+.165*j,y+.198+i*.119,.192,.042,.023,.021,gold)
      }
    }
  }else if(t==='kitchen'){
    bench(k,.304,y,.583,1.061,.433)
    for(let i=-1;i<=1;i++)tray(k,.302+i*.317,y+.239,.583,[gold,rose,0x6f9d44][i+1])
    m.post(-.462,y,.66,.182,.141,iron,10,.238)
    m.post(-.462,y+.138,.66,.249,.048,0x928175,10,.156)
    m.post(-.462,y+.182,.66,.056,.036,beam,8)
  }else if(t==='teahouse'){
    // The diners' seats in the street simulation straddle this counter.
    for(const s of sides){
      m.post(.36*s,y,.755,.088,.135,k.wood,9)
      m.post(.36*s,y+.121,.755,.123,.036,sea?blue:rose,9)
      jar(s*.763,y,.416,.127,stone,true)
    }
    m.post(0,y,.688,.057,.211,beam,8)
    m.post(0,y+.204,.688,.224,.036,k.wood,12)
    jar(0,y+.243,.635,.058,ivory)
    for(const s of sides)m.post(.115*s,y+.242,.723,.026,.044,aqua,8,.038)
  }
}
export const workshops=['iron','fuel','stone','forest','smith','hearth','brewery','weave','hunter','gather','clinic','kitchen','teahouse']
export function workshop(k,b){
  const {m,sea,facade,gable,terrace,cloth,sign,trim,wall,frieze,post}=k
  const t=b.type,lv=b.lv||1,fire=['fuel','smith','hearth','kitchen'].includes(t)
  const wild=['forest','hunter','gather'].includes(t),lofty=['teahouse','clinic','weave'].includes(t)
  const lean=['iron','stone','smith','hearth'].includes(t),tea=t==='teahouse'
  const col=({brewery:rose,clinic:aqua,weave:0xa53148,kitchen:0xd86426,teahouse:blue,hunter:0xab7237,gather:0x5f9544,forest:0x377866})[t]||trim
  const base=tea?.055:sea?.126:.085,off=fire?.243:0,w=fire?1.021:1.516
  const h=base+(lofty?.698:wild?.555:.593)+(lv-1)*.087
  k.deck(0,0,-.013,1.872,1.891,base)
  if(!tea)k.steps(0,0,.936,.614,base,2)
  if(!lean)facade(off,base,-.371,w,.793,h-base,{bays:fire?2:3,c:col,color:sea?wall:wild?0xe29c5b:0xf7bf75})
  else{
    for(const s of sides){
      post(off+s*w*.477,base,-.042,h-base,.049)
      post(off+s*w*.477,base,-.725,h-base,.052)
    }
    m.box(off,(h+base)/2,-.732,w,h-base,.105,wall)
    m.box(off,h-.041,-.036,w+.053,.096,.083,beam)
    if(t==='stone'||t==='iron')timber(k,off,base,-.488,w*.777)
    if(t==='smith')bench(k,off,base,-.259,.716)
  }
  const two=tea||lofty&&lv>=2||lv===3&&!fire&&!lean
  const H=h+(two?.515:0)
  if(two){
    m.box(off,h,-.304,w+.165,.064,1.022,k.stone)
    facade(off,h+.031,-.424,w-.103,.693,.483,{entry:false,bays:3,c:col,light:false})
    k.rail(off,h+.029,.182,w+.116,0,.165)
  }
  if(sea){
    gable(off,H,-.349,w+.246,1.103,wild?.407:lean?.224:.351,wild?0xc58a39:col,t==='hunter'||t==='brewery'||t==='weave',wild)
    if(t==='teahouse'||t==='clinic')gable(off,H+.101,-.038,.706,.743,.297,0xd56237,true)
    if(t==='brewery'){
      m.post(.584,H+.175,-.424,.197,.301,0xb1592b,10)
      for(const y of [.218,.428])m.post(.584,H+y,-.424,.209,.034,iron,10)
    }
  }else{
    terrace(off,H,-.342,w+.108,.976,lofty||t==='brewery')
    if(tea||t==='clinic'||t==='brewery')k.dome(off-.078,H+.061,-.359,.382,.373,col,12)
    if(t==='weave')textile(k,.011,H+.063,-.445,.812,blue)
    if(wild||t==='stone')k.rug(off,H+.068,-.339,.711,.638,rose)
    if(!lean&&t!=='weave')k.windcatcher(off+w*.334,H+.064,-.551,.244,wild?.359:.49)
    if(t==='smith'||t==='hearth')frieze(off,H+.02,.165,w+.097,.083)
  }
  if(fire)hearth(k,-.547,base,t==='kitchen'?-.337:-.152,H+.593,t!=='fuel')
  const shade=lofty||t==='kitchen'||t==='gather'||!sea&&t==='brewery'
  if(shade)cloth(off,h+.019,.36,w+.143,.772,sea?col:t==='clinic'?aqua:rose,tea?.092:.113)
  const label={kitchen:'食为天',weave:'织云坊',teahouse:'当垆茶',clinic:'广济堂'}[t]
  if(label)sign(off,h-.142,.785,label)
  if(t==='brewery'||t==='hunter'||lv>1)k.pennant(-.849,base,.164,lv===3?1.68:1.276,lv===3?gold:col,.904)
  if(lv>=2){
    k.rail(.907,base,0,1.817,PI/2,.224)
    k.rail(-.907,base,0,1.817,PI/2,.224)
    if(lv===3){
      k.post(.866,base,.839,1.027)
      m.box(.764,base+1.018,.84,.317,.037,.038,beam)
      k.lamp(.657,base+1,.838)
    }
  }
  if(t==='iron')pitHead(m,base,k.wood,sea?aqua:gold,lv)
  else yardProps(k,t,base)
}

function stall(k,x,y,z,c,index,angle=0){
  const {m,sea,cloth}=k
  m.push(x,y,z,angle)
  bench(k,0,0,0,.79,.417)
  k.frieze(0,.164,.211,.783,.106,c)
  for(const s of sides)k.post(.338*s,0,-.217,.833,.036)
  cloth(0,.839,.033,.847,.61,c,.151)
  m.box(0,.839,-.254,.878,.039,.048,beam)
  if(index===2){
    for(let i=-1;i<=1;i++)k.jar(i*.242,.245,0,.111,[aqua,clay,ivory][i+1],i===0)
  }else for(let i=-1;i<=1;i++){
    const col=(sea?[gold,0x68a138,0xf89839]:[0xab281a,0xc58330,0x65ac5a])[i+1]
    if(index===1)tray(k,.244*i,.241,0,col,.879)
    else{
      m.post(.229*i,.237,0,.079,.112,ivory,9,.102)
      m.post(.229*i,.347,0,.103,.09,col,10,.004)
    }
  }
  m.pop()
}
export function market(k,b){
  const {m,sea}=k
  const f=sea?.102:.065
  k.deck(0,0,-.017,2.857,1.847,f)
  k.steps(0,0,.935,.74,f,2)
  if(sea){
    k.facade(0,f,-.567,2.409,.391,.592,{bays:5,light:false})
    for(const s of [-1,0,1])k.gable(s*.812,.69,-.466,.816,.959,.411,s===0?rose:blue,true)
    k.sign(0,.811,.041,'四时集',.536)
  }else{
    k.facade(0,f,-.57,2.574,.518,.841,{bays:5,light:false})
    k.terrace(0,.905,-.55,2.64,.627,true)
    k.dome(0,.96,-.519,.409,.397)
    k.sign(0,.962,-.212,'四时集',.564)
    for(const s of sides)k.windcatcher(.986*s,.967,-.518,.29,.468)
    k.rug(0,f+.009,.575,.826,.563)
  }
  stall(k,-.927,f,.394,sea?0xf38433:0xb92e27,1,.23)
  stall(k,.927,f,.394,sea?aqua:0x237496,2,-.23)
  stall(k,0,f,sea?-.072:-.027,sea?rose:0xcd7135,0)
  for(const s of sides){
    k.lamp(.41*s,.711,.667,.8)
    m.beam([s*.412,.723,.303],[s*.412,.724,.683],.019,k.wood)
    if(b.lv>=2)k.pennant(s*1.335,f,-.189,b.lv===3?1.587:1.238,rose,.722)
    if(b.lv===3)k.jar(s*.42,f,.762,.112,aqua,true)
  }
}
export function theater(k,b){
  const {m,sea,post}=k
  k.deck(0,0,-.025,2.879,1.815,.247)
  k.steps(0,0,.944,.872,.247)
  m.box(0,.68,-.685,2.573,.917,.119,sea?0x318391:0xf1ae6f)
  for(const s of sides){
    for(const z of [-.685,.559])post(s*1.24,.245,z,1.037,.066,sea?rose:aqua)
    for(let i=0;i<7;i++){
      const x=s*(.753+i*.072)
      m.post(x,.244,.549,.064,1.003,m.color(0xa32c20,.121),7,.091)
      m.post(x,.641,.549,.073,.06,gold,7,.075)
    }
    k.rail(1.319*s,.247,-.013,1.317,PI/2)
    k.lamp(s*1.014,1.199,.732,1.2)
    if(b.lv>1)k.pennant(s*1.317,.247,-.642,b.lv===3?2.036:1.677,b.lv===3?gold:rose,.716)
  }
  k.rug(0,.253,.16,1.716,1.182,sea?rose:blue)
  k.frieze(0,1.226,.581,2.651,.164,sea?0x176d79:rose)
  if(sea){
    k.gable(0,1.29,-.035,2.945,1.71,.542,blue)
    k.gable(0,1.49,.429,1.344,.801,.428,0xc7492a,true)
    // Ascending sun against layered waves on the backdrop.
    m.beam([0,.919,-.614],[0,.919,-.593],.196,0xf2b34c,18)
    for(let i=-4;i<=4;i++)m.blob(i*.222,.624-.042*cos(i*2),-.565,.197,.108,.043,i%2?aqua:ivory)
  }else{
    k.terrace(0,1.298,-.053,2.848,1.629,true)
    k.dome(0,1.359,-.061,.58,.451,blue)
    for(const s of sides)k.dome(s*.944,1.361,.031,.253,.232,aqua,10)
    for(let i=-1;i<=1;i++)k.arch(i*.749,.257,-.603,.581,.796,aqua,0x62251e)
  }
  k.sign(0,1.247,.739,'戏台',.469)
}

// The tender is a shallow timber hull on a cradle inside the lot. It can
// face any bank, even when a road or a second pier borders its front.
function tender(k,x,y,z,scale){
  const {m,sea}=k
  m.push(x,y,z,-.042,scale)
  const col=sea?0x146087:0x935033
  for(const s of sides){
    m.box(.369*s,.071,0,.039,.117,.306,beam)
    const p=(i,h)=>[(i/6-1)*.817,.049+h*.207+(i/6-1)**4*.203,Math.sin(PI*i/12)*(.096+h*.088)*s]
    for(let i=0;i<12;i++){
      m.quad(p(i,0),p(i+1,0),p(i+1,.738),p(i,.738),col)
      m.quad(p(i,.738),p(i+1,.738),p(i+1,1),p(i,1),sea?ivory:gold)
      m.beam(p(i,1),p(i+1,1),.014,beam,4,.014,0,false)
    }
  }
  for(const j of [-1,0,1])m.box(j*.377,.209,0,.098,.041,j?.263:.342,k.wood)
  m.box(0,.148,0,1.343,.036,.227,beam)
  m.beam([-.585,.289,-.132],[.561,.269,.175],.011,ivory,6)
  m.beam([.421,.269,.146],[.646,.261,.199],.031,ivory,5,.04)
  m.pop()
}
function liftNet(k,x,y,z){
  const {m}=k
  m.push(x,y,z)
  k.post(-.402,0,0,1.126)
  m.beam([-.556,.785,0],[.204,1.394,0],.029,beam,6,.017)
  m.beam([.18,1.361,0],[.18,1.067,0],.009,beam)
  const p=(x,z)=>[.18+x*.27,.535+(x*x+z*z)*.084,z*.239]
  for(const s of sides)for(const a of sides){
    m.beam([.18,1.067,0],p(s,a),.012,beam,4)
    m.blob(...p(s,a),.034,.047,.038,rose)
  }
  for(let i=-4;i<=4;i++){
    for(let j=-4;j<4;j++){
      const color=i%4?0xd3c292:beam
      m.beam(p(i/4,j/4),p(i/4,(j+1)/4),.005,color,3,.005,0,false)
      m.beam(p(j/4,i/4),p((j+1)/4,i/4),.005,color,3,.005,0,false)
    }
  }
  m.pop()
}
export function wharf(k,b){
  const {m,sea}=k
  const merchant=b.type==='dock',w=merchant?2.854:1.885,h=.154,lv=b.lv||1
  k.deck(0,0,-.113,w,1.642,h)
  for(const s of sides){
    for(const z of [-.841,.637]){
      m.post(s*(w*.5-.086),-.265,z,.062,.591,k.wood,8)
      m.post(s*(w*.5-.086),.241,z,.074,.038,ivory,8)
      m.post(s*(w*.5-.086),.306,z,.067,.039,k.trim,8)
    }
    k.rail((w*.5-.068)*s,h,-.109,1.447,PI/2)
  }
  const u=merchant?-.357:-.238,W=merchant?1.589:1.013,H=merchant?.869:.686
  k.facade(u,h,-.405,W,.714,H-h,{bays:merchant?3:2})
  if(sea){
    k.gable(u,H,-.386,W+.245,.957,merchant?.423:.337,merchant?blue:0xcf8e3c,!merchant,!merchant)
    if(merchant){
      beacon(k,.916,h,-.469,.634+.076*(lv-1))
      k.gable(u,H+.139,-.123,.774,.599,.314,0xd95435,true)
    }else liftNet(k,.444,h,.243)
  }else{
    k.terrace(u,H,-.394,W+.084,.84,merchant)
    if(merchant){
      spire(k,.907,h,-.461,.602+.084*(lv-1))
      k.dome(u,H+.063,-.377,.351,.368,blue)
    }else k.windcatcher(-.503,H+.064,-.506,.314,.47)
    k.cloth(u,H,.136,W+.096,.479,merchant?rose:aqua,.099)
    if(!merchant)rack(k,.57,h,-.404)
  }
  if(merchant){
    k.sign(u,H-.043,sea?.186:.418,'商埠',.443)
    k.pennant(-1.274,h,.203,1.472,sea?rose:aqua)
    for(let i=0;i<4;i++)crate(k,.366+.354*(i%3),h+.225*(i>=3),.261)
    for(let j=0;j<3;j++)k.jar(-1.061+j*.25,h,.449,.117,j%2?ivory:clay)
    if(sea)tender(k,.136,h-.024,.769,1.073)
    else for(let i=0;i<3;i++)crate(k,-.386+i*.312,h,.527,.78)
  }else{
    k.jar(-.641,h,.336,.119,blue)
    if(sea)rack(k,-.233,h,.187)
    else k.jar(.662,h,.394,.137,clay)
    if(sea)tender(k,.017,h-.025,.735,.926)
    else for(let j=0;j<3;j++)k.jar(-.28+.222*j,h,.431,.099,j===1?blue:ivory)
  }
  if(lv>=2)k.pennant(-w*.47,h,-.695,1.38,lv===3?gold:k.trim,.736)
  if(lv===3)k.lamp(u,H-.096,sea?.121:.35,.883)
}

export function regionalRotor(k){
  const {m,sea,wood,trim}=k
  const n=sea?20:16
  const p=(i,r,z)=>[cos(TAU*i/n)*r,sin(TAU*i/n)*r,z]
  m.beam([0,0,-.431],[0,0,.283],.067,beam,10)
  for(const s of sides){
    m.beam([0,0,.065*s],[0,0,.156*s],.142,trim,10,.108)
    m.beam([0,0,.156*s],[0,0,.174*s],.087,gold,10)
    for(let i=0;i<n;i++){
      for(const r of [.559,.651])m.beam(p(i,r,.122*s),p(i+1,r,.122*s),.026,r>.6?trim:wood,5,.026,0,false)
      if(i%2===0)m.beam(p(0,0,s*.071),p(i,.681,s*.121),.024,wood,5,.019,0,false)
      if(!sea||i%2===0)m.beam(p(i,.601,s*.122),p(i+1,.619,s*.122),.022,ivory,5,.021,0,false)
    }
  }
  for(let i=0;i<n;i++){
    m.beam(p(i,.61,-.136),p(i,.61,.136),.028,beam,6)
    if(sea){
      m.quad(p(i,.559,-.153),p(i,.559,.153),p(i+.268,.72,.153),p(i+.268,.72,-.153),m.color(0xcd8442))
      m.beam(p(i+.268,.72,.153),p(i+.268,.72,-.153),.019,ivory,5)
    }else{
      m.beam(p(i-.335,.628,0),p(i+.163,.652,0),.065,clay,8,.091)
      m.beam(p(i+.16,.652,0),p(i+.343,.676,0),.093,0xb14e29,8,.053)
      m.beam(p(i+.326,.674,0),p(i+.411,.68,0),.064,ivory,8)
      m.beam(p(i+.409,.68,0),p(i+.421,.68,0),.046,ink,8)
    }
  }
}
export function waterworks(k,b,animated){
  const {sea,m}=k
  k.deck(0,0,-.19,1.866,1.479,.11)
  k.facade(-.143,.111,-.484,1.213,.597,.515)
  if(sea)k.gable(-.143,.622,-.446,1.498,.849,.316,blue)
  else{
    k.terrace(-.143,.626,-.475,1.344,.743)
    k.windcatcher(-.539,.692,-.562,.27,.476)
    k.cloth(-.164,.715,-.03,1.221,.434,0xb64425,.13)
  }
  for(const s of sides){
    m.beam([s*.445,.084,.493],[0,.637,.607],.052,beam)
    m.beam([s*.449,-.188,1.091],[0,.626,1.066],.043,k.wood)
    m.post(.76,.104,-.129+s*.498,.047,.442,sea?beam:clay,7)
  }
  m.box(.77,.55,-.114,.191,.099,1.396,k.wood)
  m.box(.371,.55,.507,.782,.103,.151,k.wood)
  m.slab(.77,.602,-.114,.129,1.396,0x438e9f,12)
  m.slab(.342,.604,.505,.725,.092,0x6bc5c4,12)
  if(!animated){
    m.push(0,.624,.861)
    regionalRotor(k)
    m.pop()
  }
  if(b.lv>1)k.pennant(-.844,.117,.214,b.lv===3?1.519:1.14,b.lv===3?gold:rose)
}
export function enclosure(k,b){
  const {m,sea}=k,{w,d}=b
  const stock=b.type==='yard',height=stock?.189:.203+.058*((b.lv||1)-1)
  m.box(0,.021,0,w-.036,.06,d-.036,stock?sea?0xc19159:0xca813b:sea?0x889840:0xbba45a,5)
  for(const s of sides){
    k.rail(0,.05,s*(d/2-.047),w-.09,0,height)
    k.rail(s*(w/2-.047),.05,0,d-.092,PI/2,height)
    for(const a of sides)k.post((w/2-.061)*s,.051,(d/2-.061)*a,height+.084,.037)
  }
  if(stock){
    for(let i=1;i<w;i++)m.box(i-w/2,.055,0,.018,.012,d-.15,ivory)
    for(let i=1;i<d;i++)m.box(0,.055,i-d/2,w-.15,.012,.018,ivory)
    k.pennant(.076-w/2,.05,.075-d/2,.888,sea?blue:rose)
  }else{
    for(let i=0;i<w*d*4;i++){
      const x=(m.r()-.5)*(w-.267),z=(m.r()-.5)*(d-.291)
      m.fan(x,.052,z,.074+m.r()*.071,.051,m.color(sea?0x93aa53:0xb39954),5,6)
    }
    // Only perimeter posts. The whole floor stays clear for moving sheep.
    const span=(w-.16)/ceil(w/2),x=-w/2+.081+span/2,z=-d/2+.264
    for(const s of sides)k.post(x+s*(span/2-.033),.052,-d/2+.074,.858,.033)
    k.cloth(x,.941,z,span,.49,sea?blue:rose,.138,false)
    for(const s of sides)m.beam([x+s*(span/2-.033),.786,z+.239],[x+s*(span/2-.033),.482,z-.2],.018,beam)
    if(b.lv>1)k.pennant(.067-w/2,.051,d/2-.054,b.lv===3?1.011:.741,sea?rose:aqua)
  }
}
