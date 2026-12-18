import {CROPS,isPlot,isCrop,GROW_DAYS,growing} from './farming.js'
import { Brush, TAU, lin, shift, lerp3, plus } from './mesh.js'
import { shrub,tree,stone,reed } from './flora.js'
import { mix,clamp } from './world.js'
import { BOOK } from './catalog.js'
import {regions,COAST} from './regions.js'
import {localBuilding} from './regionalBuildings.js'
import {regionalKit} from './regionalKit.js'
import {regionalRotor} from './regionalTrade.js'
import {pitHead} from './mining.js'
import {estatePlan,estatePaving,estateVariant,gardenTable} from './estates.js'
const {PI,sin,cos,abs,pow,max,round}=Math
const plank=0x9d6038,wood=0x603c2b, dark=0x452e26, cedar=0x8c4427, red=0x9e3121,
  vermilion=0xc74325, gold=0xe0a554, wall=0xfff3dd, paper=0xffcf83, gray=0x999489,
  step=0xc8bfa9, slate=0x3f4a54, tile=0x505e64, pale=0xbab4a8, iron=0x3b4444, lanternRed=0xf24629
const both=[-1,1]
export function lantern(m,x,y,z,f=1) {
  m.push(x,y,z,0,f)
  ;(m.lights??=[]).push(m.point([0,-.15,0]))
  m.post(0,-.15,0,.009,.15,dark,5)
  m.post(0,-.32,0,.008,.12,0xcd2816,4)
  m.post(0,-.34,0,.017,.06,0xf3b643,5,.01)
  m.blob(0,-.15,0,.087,.111,.087,lanternRed,7,.01,.85)
  for(const i of [-.24,-.069])m.post(0,i,0,.045,.023,gold,8)
  m.pop()
}
function screen(m,x,y,z,w,h,door=false,frame=wood,lit=true) {
  m.push(x,y,z)
  m.box(0,h*.5,0,w,h,.026,frame)
  const hh=h*(door?.41:.77)
  const yy=h-.032-hh/2
  m.box(0,yy,.016,w-.049,hh,.013,lit?paper:0x5a655c,lit?6:0)
  for(let i=1;i<5;i++)m.box(w*(i/5-.5),yy,.027,.011,hh,.012,frame)
  for(let i=1;i<4;i++)m.box(0,yy+hh*(i/4-.5),.027,w-.044,.012,.013,frame)
  if(door){
    m.box(0,h*.5,.026,.016,h,.012,dark)
    for(const a of both) {
      m.box(a*w*.228,h*.237,.018,w*.386,h*.37,.015,shift(frame,1.22))
      m.blob(a*.052,h*.456,.037,.018,.021,.018,gold,0,.01)
    }
  }
  m.box(0,h+.006,.024,w+.043,.031,.056,frame)
  m.box(0,.002,.018,w+.036,.037,.051,frame)
  m.pop()
}
function block(m,x,y,z,w,d,h,opt={}) {
  m.push(x,y,z)
  const {fancy=false,light=true,n=3,back=true,col=fancy?red:wood,bg=wall,story=false,porch=0,blank=false}=opt
  m.box(0,h*.5,0,w,h,d,bg,0,.89)
  m.box(0,h*.058,0,w+.023,h*.116,d+.022,story?col:0x726c62)
  m.box(0,h*.181,0,w+.029,.036,d+.032,col)
  m.box(0,h-.057,0,w+.07,.103,d+.07,col)
  m.box(0,h+.01,0,w+.093,.046,d+.097,fancy?gold:0x925332)
  for(let i=0;i<4;i++) {
    const wide=i%2?d:w,front=i===0
    const count=i%2?Math.max(1,Math.round(n*.59)):n
    m.push(0,0,0,i*PI/2)
    m.push(0,0,(i%2?w:d)*.5)
    for(let j=0;j<=count;j++) {
      const xx=wide*(j/count-.5)
      const big=fancy?.059:.041
      m.box(xx,h*.48,.009,big,h*.96,big,col)
      if(fancy||front)m.box(xx,h-.107,.03,big*2.2,.049,.076,shift(col,1.16))
      if(j===count||blank||(!front&&!back&&i===2))continue
      const mid=xx+wide/count/2,door=front&&j===Math.floor(count/2)&&!story
      if(door||i%2===0||j%2===0)screen(m,mid,door?.015:.256*h,.008,wide/count*(door?.91:.67),door?h*.79:h*.51,door,col,light)
    }
    m.pop()
    m.pop()
  }
  if(porch){
    const zz=d/2+porch
    m.box(0,.022,zz-porch/2,w+.08,.053,porch+.094,plank)
    for(let i=0;i<=n;i++) {
      const xx=w*(i/n-.5)
      m.post(xx,0,zz,.037,h-.019,col,8,.032)
      m.post(xx,0,zz,.054,.068,pale,7)
      m.box(xx,h-.086,zz,.138,.056,.075,col)
      m.box(xx,h-.048,zz,.071,.049,.127,fancy?gold:wood)
    }
    m.box(0,h-.01,zz,w+.137,.058,.073,col)
    if(!story&&w>1.15)for(const dx of both)railing(m,dx*w*.335,.032,zz,w*.275,0,col,3)
    if(story)railing(m,0,.036,zz,w,0,col,Math.ceil(w*6))
  }
  m.pop()
}
function home(m,x,y,z,w,d,h,opt={}) {
  const f=opt.fancy,extra=opt.porch||0
  block(m,x,y,z,w,d,h,opt)
  roof(m,x,y+h+.052,z+extra*.36,w+(opt.over||.4),d+.36+extra*1.25,opt.rise||.44,
    {ornate:f,c:opt.tile||slate,hip:opt.hip??.62,trim:opt.col||(f?red:wood),lite:!!opt.lite})
  if(opt.plaque) sign(m,x,y+h-.071,z+d/2+extra+.06,Math.min(w*.49,.56),f?0x23534b:dark)
  if(opt.lamps)for(const a of both)lantern(m,x+a*w*.41,y+h-.019,z+d/2+extra+.106,f?1.08:.82)
}
function courtyard(m,x,y,z,len,rot=0,h=.3,gate=0) {
  m.push(x,y,z,rot)
  const part=(xx,w)=>{
    if(w<.01)return
    m.box(xx,h/2,0,w,h,.064,wall)
    m.box(xx,.044,0,w+.007,.09,.076,0x80786a)
    m.box(xx,h+.027,0,w+.046,.054,.121,slate,1)
    m.box(xx,h+.055,0,w+.045,.025,.083,tile,1)
    for(const s of both)m.box(xx+s*(w/2-.037),h/2,0,.074,h+.05,.081,0xefe3cd)
  }
  if(!gate)part(0,len)
  else {
    const w=(len-gate)*.5
    for(const a of both)part(a*(len+gate)*.25,w)
    for(const a of both)m.box(a*gate*.52,h*.77,0,.063,h*1.54,.098,wood)
    roof(m,0,h*1.52,0,gate+.29,.34,.113,{lite:true,hip:.72})
  }
  m.pop()
}
function fence(m,x,y,z,w,rot=0,h=.197) {
  m.push(x,y,z,rot)
  m.box(0,h*.31,0,w,.032,.032,plank)
  m.box(0,h*.81,0,w,.03,.03,0xbd8650)
  const num=Math.ceil(w/.22)
  for(let i=0;i<=num;i++)m.box(w*(i/num-.5),h/2,0,.032,h*m.range(.94,1.18),.032,0x996430)
  m.pop()
}
function flowerPot(m,x,y,z) {
  jar(m,x,y,z,.078,m.pick([0x784133,0xa25632,0x446064]))
  shrub(m,x,y+.127,z,.22)
  for(let i=0;i<4;i++)m.blob(x+m.range(-.097,.097),y+m.range(.221,.285),z+m.range(-.097,.097),.032,.026,.029,m.pick([0xe37a55,0xffdddd,0xf5c547]))
}
function logpile(m,x,y,z,w=.67,count=3) {
  for(let i=0;i<count;i++) {
    for(let j=0;j<count-i;j++) {
      const zz=z+(j-(count-i-1)/2)*.137,yy=y+.068+i*.117,xx=x+m.range(-.04,.04)
      const a=[xx-w*.5,yy,zz],b=[xx+w*.5,yy,zz]
      m.beam(a,b,.069,m.color(0x885030),7)
      m.beam(plus(b,[.001,0,0]),plus(b,[.008,0,0]),.056,0xe8b576,7)
      m.beam(plus(a,[-.001,0,0]),plus(a,[-.008,0,0]),.056,0xe8b576,7)
    }
  }
}
function horsehead(m,x,z,peak){
  m.push(x,.08,z,PI*.5)
  for(let j=0;j<3;j++){
    const h=peak+.066-j*.13
    const w=1.382-.438*(2-j)
    m.box(0,h*.5,0,w,h,.079,wall)
    m.box(0,h+.007,0,w+.044,.042,.109,0x747471)
    m.box(0,h+.041,0,w+.087,.04,.128,slate,1)
    m.box(0,h+.064,0,w+.08,.021,.079,0x6c7778,1)
    for(const dx of both)m.box(dx*(w*.5-.012),h+.065,0,.068,.069,.102,tile,1)
  }
  m.box(0,.061,0,1.388,.116,.086,gray)
  for(const a of both){
    m.box(0,.504,.04*a,.214,.181,.023,wood)
    for(const dx of both)m.box(dx*.039,.51,.052*a,.058,.112,.011,paper,6)
  }
  m.pop()
}
function house(m,b,variant) {
  const lv=b.lv,more=lv>1
  if(variant>=4){
    const c=[0x376b6a,0x515c49,0x8b3d36,0x434863][variant-4]
    const rich=lv===3
    const east=variant===5||variant===7
    const x=east?.186:-.13
    base(m,0,0,1.87,1.86,1,.055)
    const h=.481+.087*lv
    home(m,x,.058,-.352,1.098,.664,h,{tile:c,porch:.123,lamps:true,plaque:more,fancy:rich,rise:.341})
    if(rich||variant===6&&more)home(m,x,.273+h,-.35,variant===6?1.052:.772,.551,.482,{tile:c,story:true,porch:.107,lamps:true,rise:.349})
    if(variant===4){
      m.push(.091,.061,.452,0,.383);lotus(m);m.pop()
      if(more)gazebo(m,.632,.056,.369,.421)
      tree(m,-.594,.06,.624,'willow',1.13)
    }else if(variant===5){
      for(const a of both)tree(m,-.661,.061,.37*a,'bamboo',1.37+.241*lv)
      shed(m,.204,.071,.558,.94,.345,.415,c)
    }else if(variant===6){
      for(const a of both){
        m.push(a*.638,.059,.371,-a*PI/2)
        home(m,0,0,0,.514,.331,.351+.04*lv,{tile:c,n:1,rise:.173,over:.115})
        m.pop()
      }
    }else{
      shed(m,-.621,.068,.069,.426,1.239,.515,c)
      tree(m,.482,.06,.453,'maple',1.026+.18*lv)
      flowerPot(m,-.234,.06,.471)
    }
    courtyard(m,0,.056,.859,1.776,0,more?.345:.223,.494)
    for(const s of both)fence(m,.879*s,.056,0,1.706,PI/2)
    return
  }
  const c=[0x454f58,0x31595b,0x855034,0x313f50][variant%4]
  m.box(0,.02,0,1.83,.038,1.79,0xc8b38e,5)
  base(m,0,-.243,1.48,1.008)
  boxStep(m,0,.095,.312,.56)
  if(variant===2){
    m.post(.58,.04,.56,.042,.58,wood);roof(m,.57,.63,.49,.63,.65,.185,{c,hip:.68})
    flowerPot(m,.56,.05,.55)
  }
  if(lv===3) {
    block(m,0,.097,-.24,1.32,.86,.52,{porch:.094})
    roof(m,0,.66,-.2,1.79,1.33,.22,{hip:.55,c})
    home(m,variant===1?.21:0,.766,-.246,variant===1?.69:1.17,.731,.438,{story:true,porch:.166,lamps:true,rise:variant===2?.49:.353,tile:c,fancy:variant===2})
    if(variant===3)for(const s of both)horsehead(m,s*.684,-.233,1.56)
    if(variant===1)gazebo(m,-.52,.729,-.24,.419)
    if(variant===0||variant===2){
      m.push(-.602,.041,.424,PI/2)
      home(m,0,0,0,.524,.389,.422,{n:1,rise:.225,tile:c,over:.15})
      m.pop()
    }
  } else {
    const h=more?[.69,.61,.73,.62][variant]:.567
    home(m,0,.098,-.263,1.329,.813,h,{porch:.122,lamps:true,rise:.36+(variant%3)*.038,tile:c,hip:more?.49:.69,plaque:more})
    if(variant===3||more&&variant===0)for(const a of both)horsehead(m,a*.774,-.198,h+.447)
    if(variant%2===0) {
      m.push(-.574,.05,.205,PI/2)
      home(m,0,0,0,.704,.415,.38,{n:1,lite:true,rise:.213,over:.195})
      m.pop()
    }
    m.box(.41,.79,-.51,.137,.472,.131,0x736c63)
    m.box(.41,1.031,-.51,.159,.05,.159,slate)
    m.chimney=m.point([.41,1.059,-.51])
  }
  if(variant%3===1||more) {
    courtyard(m,0,.038,.832,1.72,0,.283,.463)
    for(const a of both)courtyard(m,a*.853,.038,.026,1.61,PI/2,.276)
  } else {
    for(const a of both){
      fence(m,a*.546,.035,.84,.595)
      fence(m,a*.847,.04,.385,.91,PI*.5)
    }
  }
  for(let i=0;i<4;i++)m.box(0,.043,.411+i*.14,.32,.027,.11,m.color(0xbbb19f))
  jar(m,.59,.038,.407,.11)
  flowerPot(m,.313,.043,.617)
  if(more&&variant===2)banner(m,.735,.044,.755,.92)
  else if(more&&variant===3)tree(m,-.56,.044,.537,'bamboo',1.27)
  else if(more)tree(m,.69,.042,.613,variant===1?'pine':'cherry',.94)
  else if(variant%2)shrub(m,-.478,.043,.56,.51)
  else logpile(m,-.456,.044,.647,.374,2)
}
function yamen(m,b) {
  const lv=b.lv
  base(m,0,0,2.88,2.82,1,.12)
  base(m,0,-.28,2.47,1.82,1,.19)
  boxStep(m,0,.185,.704,1.05,4)
  const eaves=lv>=7?3:lv>2?2:1
  if(lv>=4)for(const s of both){
    railing(m,s*.95,.114,1.31,.77,0,cedar,5)
    if(lv>=5)roof(m,s*1.18,.893,.76,.55,1.04,.182,{hip:.6,c:0x326364})
    if(lv>=5)for(const z of [.42,1.1])m.post(s*1.18,.108,z,.041,.785,red)
    if(lv>=6)lantern(m,s*1.18,.85,1.169,.94)
    if(lv>=8)banner(m,s*.588,.128,1.288,1.15,0x9f2923)
  }
  if(lv>=9)roof(m,0,1.34,1.208,1.54,.59,.256,{hip:.6,ornate:true,c:0x9b6524})
  if(lv>=9)for(const s of both)m.post(s*.59,.11,1.208,.046,1.23,red)
  block(m,0,.192,-.351,2.183,1.342,.79,{porch:.262,fancy:true,n:5})
  roof(m,0,1.047,-.206,2.891,2.25,.474,{ornate:true,hip:.47,c:0x365163})
  for(let i=0;i<eaves;i++){
    const yy=1.226+i*.687
    const f=1-i*.19
    block(m,0,yy,-.24,1.81*f,1.016*f,.411,{fancy:true,n:5,story:true,back:true,bg:0x99452a})
    roof(m,0,yy+.468,-.225,2.549*f,1.849*f,.537*f,{ornate:true,hip:.57,c:lv>=2?0x315759:0x424f60})
    m.board=i===eaves-1?'里正堂':['勤政爱民','清正廉明'][i]
    sign(m,0,yy+.227,.298*f,.62,0x234944)
  }
  m.board='政通人和'
  sign(m,0,.906,.629,.59,0x24443f)
  for(const a of both){
    lantern(m,a*.841,.951,.679,1.17)
    lantern(m,a*.475,.951,.653,.81)
    m.push(a*.914,.128,.935)
    m.box(0,.084,0,.218,.16,.221,gray)
    m.box(0,.168,0,.251,.039,.241,pale)
    m.blob(0,.279,0,.111,.157,.099,gray,0,.134)
    m.blob(0,.401,.044,.141,.129,.125,pale,0,.184)
    for(const dx of both)m.blob(dx*.079,.361,.117,.039,.049,.052,gray)
    m.pop()
    railing(m,a*.925,.117,1.279,.807,0,gray)
    railing(m,a*1.334,.117,.859,.84,PI*.5,gray)
    banner(m,a*1.285,.137,.322,1.21,lv>1?0x225544:0xac3217)
  }
  for(let i=0;i<3;i++)m.box(0,.123,.998+i*.158,.782,.011,.133,step)
  boxStep(m,0,.108,1.449,.931)
}
function boxStep(m,x,y,z,w,count=3) {
  for(let i=0;i<count;i++)m.box(x,y-.028*i,z+.048*i,w,.053,.072,shift(step,1-.05*i))
}
function base(m,x,z,w,d,kind=0,h=.095) {
  const c=kind===1?0xafa99a:kind===2?0xb6986e:0xb2a99b
  m.box(x,h*.39,z,w,h*.82,d,shift(c,.77),0,.73,false)
  m.box(x,h*.91,z,w+.025,h*.23,d+.025,shift(c,1.11),5,.82,false)
}
function railing(m,x,y,z,len,ang=0,c=cedar,num=4) {
  m.push(x,y,z,ang)
  m.box(0,.174,0,len,.03,.036,c)
  m.box(0,.043,0,len,.024,.03,c)
  for(let i=0;i<=num;i++) {
    const xx=len*(i/num-.5),big=!i||i===num
    m.box(xx,.096,0,big?.041:.021,big?.219:.14,big?.041:.021,c)
    if(big)m.box(xx,.204,0,.047,.035,.047,gold)
  }
  m.pop()
}
function sign(m,x,y,z,w=.44,c=dark,char=3) {
  m.box(x,y,z,w,.154,.037,gold)
  m.box(x,y,z+.013,w-.026,.128,.03,c)
  const x0=x-w*.43,x1=x+w*.43,y0=y-.059,y1=y+.059,zz=z+.03
  ;(m.labels??=[]).push([m.kinds.length,m.board])
  m.quad([x0,y0,zz],[x1,y0,zz],[x1,y1,zz],[x0,y1,zz],gold,14)
}
function jar(m,x,y,z,r=.09,c=0x824830) {
  m.post(x,y,z,r*.74,r*.93,c,8,r)
  m.post(x,y+r*.91,z,r,r*.47,c,8,r*.57)
  m.post(x,y+r*1.35,z,r*.68,r*.19,shift(c,1.17),8)
  m.fan(x,y+r*1.55,z,r*.49,r*.49,0x35291e,0,8)
}
function banner(m,x,y,z,h=1,c=0xc44424) {
  m.post(x,y,z,.018,h,wood,6,.013)
  m.box(x+.1,y+h-.07,z,.29,.024,.027,plank)
  m.quad([x+.03,y+h-.085,z],[x+.21,y+h-.085,z],[x+.22,y+h-.42,z-.06],[x+.044,y+h-.42,z-.06],c)
  m.box(x+.122,y+h-.16,z-.008,.096,.023,.017,0xffd48a)
  m.box(x+.122,y+h-.22,z-.017,.021,.13,.015,0xffdf88)
  m.box(x+.122,y+h-.26,z-.025,.096,.019,.017,0xffdf88)
}

// A continuous concave roof surface, from ridge through the curved hip to each swept corner.
function roof(m,x,y,z,w,d,h,opt={}) {
  const {hip=.6,c=slate,trim=cedar,ornate=false,lite=false,crown=true}=opt
  m.push(x,y,z)
  const r=w*.5*hip,sy=ornate?.4:.26
  const at=(ex,ez,u,v)=>{
    const a=mix(ex[0],ex[1],u),b=mix(ez[0],ez[1],u)
    const up=pow(Math.min(1,abs(a)),4)*(.085*(1-v)+sy*pow(v,3.3))
    return [a*(r+(w*.5-r)*v),h*(pow(1-v,1.59)+up),b*d*.5*v]
  }
  const n=lite?3:5
  for(let k=0;k<4;k++){
    const side=k>1,sgn=k%2===0?-1:1
    const ex=side?[sgn,sgn]:[-1,1],ez=side?[-1,1]:[sgn,sgn]
    const len=side?d:w
    const N=Math.max(5,round(len/(lite?.118:.073)))
    const get=(u,v)=>at(ex,ez,u,v)
    for(let j=0;j<N;j++) {
      const u0=j/N,u1=(j+1)/N,tc=m.color(c,.067)
      for(let i=0;i<n;i++){
        const v0=i/n,v1=(i+1)/n
        const a=get(u0,v0),b=get(u1,v0),p=get(u0,v1),q=get(u1,v1)
        const course=shift(tc,1.05-.10*v0)
        m.quad(a,b,q,p,course,1,course,shift(course,.94),shift(course,.94))
        if(!lite&&(!side||i>0)){
          const rr=plus(a,[0,.01,0]),ss=plus(p,[0,.01,0])
          m.quad(rr,lerp3(a,b,.22),lerp3(p,q,.22),ss,shift(tc,1.26),1)
        }
      }
      const a=get(u0,1),b=get(u1,1)
      const t=.036
      const out=[0,-t,0],lip=[0,-t-.023,0]
      m.quad(a,b,plus(b,out),plus(a,out),shift(tc,.82))
      m.quad(plus(a,out),plus(b,out),plus(b,lip),plus(a,lip),ornate?gold:trim)
      const inner=side?[-sgn*.17,-.095,0]:[0,-.095,-sgn*.17]
      m.quad(plus(a,lip),plus(b,lip),plus(b,inner),plus(a,inner),dark)
      if(!lite&&j%2===0){
        const t=lerp3(a,b,.32)
        m.box(t[0],t[1]-.076,t[2],side?.084:.026,.027,side?.026:.083,trim)
      }
    }
  }
  for(const dx of both)for(const dz of both) {
    let prev=at([dx,dx],[dz,dz],0,0)
    for(let i=1;i<=n;i++) {
      const pt=at([dx,dx],[dz,dz],0,i/n)
      m.beam(prev,pt,lite?.025:.034,shift(c,1.35),5,lite?.025:.035,1,false)
      prev=pt
    }
    const tip=plus(prev,[dx*.042,h*.13+.01,dz*.036])
    m.beam(prev,tip,.039,shift(c,1.24),5,.021,1)
    if(ornate) {
      m.beam(tip,plus(tip,[dx*.025,.094,dz*.025]),.026,gold,5,.004)
      m.post(prev[0],prev[1]-.127,prev[2],.024,.066,gold,6,.013)
    }
  }
  if(crown&&r>.04) {
    const width=lite?.033:.054
    const ridge=(f)=>[r*f,h+h*.085*pow(abs(f),4)+width*.45,0]
    for(let i=0;i<10;i++)m.beam(ridge(i/5-1),ridge((i+1)/5-1),width,shift(c,1.4),6,width,1,false)
    for(const dx of both){
      const e=ridge(dx),p=plus(e,[dx*.042,.055,0])
      m.beam(e,p,width*1.24,shift(c,1.24),6,width)
      m.beam(p,plus(p,[dx*.006,ornate?.11:.058,0]),width,ornate?gold:shift(c,1.37),5,.012)
      if(ornate)m.blob(e[0]*.93,e[1]+.037,0,.073,.062,.055,0xc9ad74,0,.04)
    }
  }
  m.pop()
}

export function archHeight(t,len) {
  const h=Math.min(.64,len*.139)
  return .055+h*(1-(t*2-1)**2)
}
function bridge(m,b) {
  const len=max(b.w,b.d)
  const span=len+.28,half=span*.5,parts=Math.max(12,round(span*6))
  const arch=t=>archHeight(t,len)
  for(let j=0;j<parts;j++) {
    const f=j/parts,g=(j+1)/parts
    const x=mix(-half,half,f),a=mix(-half,half,g),yy=arch(f),yb=arch(g)
    const under=k=>arch(k)-.185-.94*pow(abs(k*2-1),4)
    const dy=under(f),db=under(g)
    m.quad([x,yy,-.467],[x,yy,.467],[a,yb,.467],[a,yb,-.467],m.color(0xc6bba1),11)
    m.quad([x,dy,.45],[x,dy,-.45],[a,db,-.45],[a,db,.45],gray)
    for(const s of both) {
      m.quad([x,yy,s*.447],[a,yb,s*.447],[a,db,s*.447],[x,dy,s*.447],m.color(0xa49e8c,.08))
      m.quad([x,dy+.113,s*.46],[a,db+.113,s*.46],[a,db,s*.46],[x,dy,s*.46],m.color(0xe0d6bf,.12))
      m.beam([x,yy,s*.446],[a,yb,s*.446],.044,step,4,.044,0,false)
      for(const h of [.233,.085])m.beam([x,yy+h,s*.438],[a,yb+h,s*.438],.026,0xd5c9ad,5,.026,0,false)
      if(j%2===0) {
        m.box(x,yy+.133,s*.442,.061,.31,.064,pale)
        m.box(x,yy+.288,s*.442,.081,.042,.082,step)
        m.blob(x,yy+.333,s*.442,.043,.047,.043,step)
      }
    }
  }
  for(const t of both)for(const s of both) {
    const x=t*(half-.089)
    m.box(x,-.063,s*.448,.167,.778,.157,gray)
    m.box(x,.343,s*.448,.191,.05,.173,pale)
    m.box(x,.385,s*.448,.156,.067,.149,step)
    if(t===s) {
      m.post(x,.365,s*.435,.024,.558,wood)
      m.box(x,.89,s*.435,.269,.039,.032,cedar)
      lantern(m,x-t*.099,.862,s*.435,.978)
    }
  }
}
function gazebo(m,x,y,z,scale=1,levels=1) {
  m.push(x,y,z,0,scale)
  m.post(0,0,0,.768,.076,gray,6)
  m.post(0,.076,0,.683,.072,step,6)
  for(let i=0;i<levels;i++) {
    const yy=i*.643+.143, s=1-i*.075
    m.push(0,yy,0,0,s)
    m.post(0,0,0,.63,.055,plank,6)
    if(levels>1) {
      m.post(0,.027,0,.494,.653,wall,6)
      for(let j=0;j<6;j++){
        m.push(0,0,0,TAU*(j+.5)/6)
        screen(m,0,.117,.43,.296,.34,false,red)
        m.pop()
      }
    }
    for(let j=0;j<6;j++){
      const a=TAU*j/6,x=cos(a)*.536,z=sin(a)*.536
      m.post(x,.021,z,.037,.644,red)
      m.post(x,.03,z,.058,.065,pale)
      m.post(x,.579,z,.064,.081,gold,6,.083)
      m.push(0,0,0,TAU*(j+.5)/6+PI*.5)
      if(j!==1||i)railing(m,0,.047,.467,.516,0,red,4)
      m.box(0,.617,.46,.578,.061,.086,red)
      m.pop()
    }
    const top=i===levels-1
    const slope=top?.578:.336
    const at=(a,u,v)=>{
      const rad=.045+v*.814
      const aa=cos(a)*(1-u)+cos(a+PI/3)*u,bb=sin(a)*(1-u)+sin(a+PI/3)*u
      return [aa*rad,.63+pow(1-v,1.43)*slope+.132*pow(abs(2*u-1),2.7)*pow(v,3),bb*rad]
    }
    for(let j=0;j<6;j++) {
      const a=TAU*j/6
      for(let u=0;u<9;u++) {
        const c=m.color(levels===1?0x365164:0x435056,.11)
        for(let l=0;l<4;l++) {
          const p=at(a,u/9,l/4),b=at(a,u/9,(l+1)/4)
          m.quad(p,b,at(a,(u+1)/9,(l+1)/4),at(a,(u+1)/9,l/4),c,1)
          if(!u)m.beam(p,b,.024,0x839593,5,.027,1,false)
        }
        const p=at(a,u/9,1),q=at(a,(u+1)/9,1)
        m.quad(p,q,plus(q,[0,-.07,0]),plus(p,[0,-.07,0]),red)
        m.beam(p,q,.022,0xd1a55b,5,.022,0,false)
      }
      const end=at(a,0,1)
      m.beam(end,plus(end,[.037*cos(a),.097,.037*sin(a)]),.026,gold,5,.012)
      if(i===0)lantern(m,end[0]*.839,end[1]-.108,end[2]*.839,.673)
    }
    if(top) {
      m.post(0,1.146,0,.092,.234,gold,8,.011)
      m.blob(0,1.287,0,.071,.081,.071,gold)
    }
    m.pop()
  }
  m.pop()
}
function orchardPlant(m,b,stage){
  const crop=CROPS[b.seedling||'apple'],season=Math.max(0,stage-1)
  const age=b.growth??GROW_DAYS,mature=age>=GROW_DAYS
  const dormant=season===3&&!b.greenhouse
  const fruit=!dormant&&mature&&growing(b,season)
  const leaf=b.greenhouse?3:2
  m.fan(0,.008,0,.29,.29,0x68462c,5,10)
  m.push(0,0,0,0,mature?1:.25+age*.085)
  const start=m.pos.length
  if(b.seedling==='grape'){
    for(const a of both)m.post(.35*a,0,0,.027,.715,wood)
    m.box(0,.68,0,.87,.05,.05,plank)
    m.beam([0,0,0],[-.14,.62,0],.033,wood)
    for(let j=-1;j<=1;j++){
      const x=.28*j
      if(!dormant)m.blob(x,.71,0,.252,.156,.3,m.color(0x5b8c43),leaf)
      if(fruit){
        m.blob(x,.56,.117,.113,.126,.108,m.color(crop[2]))
        m.blob(x,.435,.117,.069,.076,.071,m.color(crop[2]))
      }
    }
  }else{
    m.post(0,0,0,.055,.72,wood)
    for(let n=0;n<4;n++){
      const a=n*2.4,x=.2*cos(a),z=.2*sin(a)
      m.beam([0,.4,0],[x,.72,z],.026,wood,5,.01)
      if(dormant){
        for(const s of both)m.beam([x,.68,z],[x+s*.118,.89,z+s*.069],.013,wood,4,.004)
      }else m.blob(x,.72,z,.275,.33,.26,m.color(0x6a9938),leaf,.08)
      if(mature&&!season&&!fruit)for(const off of [-.52,.24,.81]){
        const u=x+.24*cos(a+off),v=z+.24*sin(a+off),h=.81+.11*off
        m.blob(u,h,v,.045,.041,.045,b.seedling==="pear"?0xfffcef:0xffe2da)
        m.blob(u,h+.033,v,.017,.014,.017,0xf5b554)
      }
      if(fruit)m.blob(x*2,.7,z*2,.086,.09,.08,crop[2])
    }
  }
  m.plants?.push([start,m.pos.length,...m.t.slice(0,3),Infinity])
  m.pop()
}
function field(m,b,stage){
  const w=b.w,d=b.d,orchard=b.type==='orchard',k=b.seedling??(orchard?'apple':'rice'),crop=CROPS[k]
  if(b.greenhouse&&stage===4)stage=2
  m.box(0,.017,0,w-.04,.07,d-.04,0x90613e,5)
  for(let i=0;i<w;i++)for(let j=0;j<d;j++){
    m.push(i+.5-w/2,.055,j+.5-d/2)
    for(const s of both)m.box(s*.472,.024,0,.054,.057,1,0xae8958,5)
    if(!k||!orchard&&(stage===4||k!=='rice'))for(let row=-1;row<=1;row++){
      const x=row*.293
      m.beam([x,-.062,-.49],[x,-.062,.49],.139,m.color(0x735035),8,.139,5)
      for(let q=0;q<3;q++){
        const z=q*.32-.33
        m.blob(x+.094,.033,z,.052,.039,.077,m.color(0xb28a5c),5)
      }
    }
    if(orchard){
      if(k)orchardPlant(m,b,stage)
    }else if(k&&stage!==4){
      const rice=k==='rice'
      m.slab(0,0,0,.934,.94,rice?0x79968d:0x734d2d,rice?12:5)
      const rows=rice?5:3
      for(let a=0;a<rows;a++)for(let c=0;c<rows;c++){
        const x=(a+.5)/rows-.5,z=(c+.5)/rows-.5
        if((a*rows+c+.5)*6<rows*rows*(b.harvest||0))continue
        const start=m.pos.length
        m.push(x,0,z,0,.23+.77*(b.growth??8)/8)
        m.push(-x,0,-z)
        if(rice){
          const height=(.104+.071*stage)*m.range(.8,1.2)
          for(const sign of both)m.tri([x-.06,0,z],[x+.06,0,z+.032],[x+sign*.092,height,z+.052*sign],m.color([0x8fbc45,0x9cba27,0xb8bc29,crop[2]][stage]),3)
          if(stage===3)m.beam([x,.3,z],[x+.105,.27,z],.026,0xffdb64,4)
        }else{
          const green=m.color(0x568635,.16),fruit=m.color(crop[2],.08)
          if(k==='radish'){
            m.beam([x-.025,.025,z],[x,.248,z],.014,fruit,8,.059)
            for(const s of both)m.beam([x,.23,z],[x+s*.076,.346,z+.04*s],.012,green,5,.033)
          }else if(k==='tomato'){
            m.beam([x,0,z],[x,.42,z],.012,0x997340,4)
            for(const s of both){
              m.blob(x+s*.063,.28,z,.082,.033,.091,green,3)
              m.blob(x+s*.058,.19,z+.04*s,.056,.06,.056,fruit)
            }
          }else if(k==='melon'||k==='pumpkin'){
            m.beam([x-.16,.035,z],[x+.16,.035,z+.08],.012,green,4)
            m.blob(x-.09,.045,z-.05,.09,.026,.08,green,3)
            for(let i=0;i<6;i++){
              const a=i*PI/3
              m.blob(x+.025+.044*cos(a),.098,z+.044*sin(a),.068,.088,.068,k==='melon'&&i%2?0x326637:fruit)
            }
            m.beam([x+.025,.16,z],[x+.05,.208,z],.017,green,4)
          }else{
            for(let i=0;i<5;i++){
              const a=i*PI*.4
              m.blob(x+.075*cos(a),.092,z+.075*sin(a),.069,k==='radish'?.125:.064,.067,green,3)
            }
            if(k==='potato')for(const s of both)m.blob(x+s*.07,.16,z,.024,.023,.025,0xfff3de)
            else m.blob(x,.114,z,k==='radish'?.048:.092,.101,k==='radish'?.05:.092,fruit)
          }
        }
        m.pop()
        m.plants?.push([start,m.pos.length,...m.t.slice(0,3),(a*rows+c+.5)*6/(rows*rows)])
        m.pop()
      }
    }
    m.pop()
  }
  if(b.greenhouse){
    // Plants and soil under the frame stay sheltered from the outdoor snow shader.
    for(let i=0;i<m.kinds.length;i++)if(m.kinds[i]===3||m.kinds[i]===5||m.kinds[i]===11)m.kinds[i]=0
    const h=orchard?1.16:.53
    for(let j=0;j<=d;j++){
      const z=j-d*.5
      for(const a of both){
        m.post(a*w*.478,0,z,.026,h,0xad875a)
        m.beam([a*w*.478,h,z],[0,h+.25,z],.025,0xe7eac7)
      }
    }
    for(let i=-2;i<=2;i++)m.box(i*w*.236,h+.25-Math.abs(i)*.125,0,.072,.038,d,0xd0e4d6)
  }
}
function farm(m,b,stage) {
  const d=BOOK[b.type],w=d.w,h=d.d
  const tea=b.type==='tea',mul=b.type==='mulberry'
  m.box(0,.023,0,w-.05,.071,h-.05,0x98714a,5)
  {
    const beds=w*2
    for(let i=0;i<beds;i++) {
      const x=i*.477-(beds-1)*.239
      m.box(x,.073,0,.393,.084,1.74,0x845636,5)
      for(let j=0;j<(mul?3:6);j++) {
        const z=mul?j*.5-.49:j*.273-.678
        if(stage===4){
          if(mul){
            m.post(x,.108,z,.028,.331,wood,5,.013)
            for(const s of both)m.beam([x,.294,z],[x+.1*s,.448,z+.051*s],.012,wood,4,.005)
          }else if(tea)m.blob(x,.16,z,.155,.087,.142,0x566854,3,.15)
        }else if(mul) tree(m,x,.113,z,'broad',.686,true)
        else {
          shrub(m,x,.103,z,tea?.447:.312,m.pick([0x5c8c32,0x719938,0x8ea535,0x3d7231]))
          if(!tea)m.blob(x,.291,z,.066,.055,.059,m.pick([0xe78f59,0xd690b6,0xffca72]))
        }
      }
    }
    fence(m,0,.048,-.906,w-.134)
  }
  if(b.lv>1) {
    m.push(-w/2+.102,.043,h/2-.151,1.57)
    banner(m,0,0,0,.794,0x305850)
    m.pop()
  }
}

// A low stance keeps the boatman and his bamboo hat below the arch.
export function boatman(m,blue=true){
  const coat=blue?0x386470:0x8b5536,skin=0xd99a65
  m.push(.316,.138,-.018,PI/2)
  for(const s of both){
    m.blob(s*.066,.024,.026,.044,.026,.089,dark)
    m.beam([s*.064,.032,.008],[s*.073,.119,.077],.036,0x463935,7)
    m.beam([s*.073,.119,.077],[s*.052,.158,-.019],.041,coat,7,.052)
  }
  m.post(0,.129,0,.109,.154,coat,9,.087)
  m.post(0,.168,0,.112,.029,0x653d27,9)
  m.beam([-.057,.282,.066],[.055,.197,.084],.012,0xf4dda1,5)
  m.blob(0,.352,.004,.088,.094,.084,skin,0,.022)
  m.blob(0,.38,-.029,.093,.079,.087,0x302d29)
  for(const s of both)m.box(.034*s,.346,.081,.014,.018,.007,dark)
  m.post(0,.403,.003,.171,.092,0xc38532,18,.024)
  m.post(0,.393,.003,.18,.015,0xe7b965,18,.171)
  for(let j=0;j<10;j++){
    const a=j*PI/5
    m.beam([.166*cos(a),.409,.166*sin(a)],[.023*cos(a),.492,.023*sin(a)],.004,0xf4ca73,4)
  }
  for(const s of both){
    const p=[s*.127,.212,.062],hand=[-.121+s*.031,.209+s*.026,.127-.019*s]
    m.beam([s*.067,.261,0],p,.046,coat,7,.038)
    m.beam(p,hand,.036,coat,6,.029)
    m.blob(...hand,.031,.029,.029,skin)
  }
  m.pop()
}
export function paddle(m){
  m.beam([.06,.112,-.075],[-.187,-.373,.274],.015,0xb57c47,7,.021)
  m.beam([-.174,-.339,.247],[-.261,-.491,.412],.03,0x7f4e30,6,.052)
}
export function skiff(m,x,y,z,ang=0,f=1,hood=true,crew='still') {
  m.push(x,y,z,ang,f)
  for(let j=0;j<8;j++){
    const a=j/4-1,b=(j+1)/4-1
    const ring=t=> {
      const w=.183*(1-.879*t*t),h=.122+.117*t*t
      return [[t*.804,h,-w],[t*.752,-.021,-w*.65],[t*.75,-.021,w*.65],[t*.804,h,w]]
    }
    const p=ring(a),q=ring(b)
    m.quad(p[0],q[0],q[1],p[1],wood)
    m.quad(p[3],q[3],q[2],p[2],wood)
    m.quad(p[0],q[0],q[3],p[3],plank)
    for(const i of [0,3])m.beam(p[i],q[i],.017,0x4e3528,4,.018,0,false)
  }
  if(hood){
    for(let i=0;i<10;i++) {
      const p=(x,a)=>[x,.19+.217*sin(a*PI/10),.196*cos(a*PI/10)]
      m.quad(p(-.423,i),p(.189,i),p(.189,i+1),p(-.423,i+1),m.color(0x4e463b,.123))
      for(const x of [-.43,-.227,.187])m.beam(p(x,i),p(x,i+1),.017,plank,4,.017,0,false)
    }
    m.post(-.536,.159,0,.015,.485,dark,5)
    m.box(-.536,.609,0,.036,.025,.24,wood)
    lantern(m,-.536,.599,.09,.682)
  } else {
    jar(m,-.186,.172,0,.117,0xd7ad58)
    if(!crew)m.beam([-.488,.192,.18],[.48,.233,-.21],.018,wood,5)
  }
  if(crew){
    boatman(m,hood)
    if(crew==='still'){
      m.push(.443,.347,.103)
      paddle(m)
      m.pop()
    }
  }
  m.pop()
}
function fishing(m,b) {
  const merchant=b.type==='dock'
  const len=merchant?2.72:1.818
  for(let i=0;i<15;i++)m.box(0,.084,(i-7)*.125,len,.087,.121,m.color(0x9a714d),5)
  for(const dx of both)for(const dz of [-.819,0,.819]) {
    const x=dx*(len/2-.067)
    m.post(x,-.349,dz,.063,.628,wood,7)
    m.post(x,.163,dz,.071,.047,0xd09955,7)
    m.post(x,.261,dz,.058,.038,plank,7)
  }
  const cx=merchant?-.443:-.103
  home(m,cx,.123,-.342,merchant?1.498:1.108,.752,merchant?.74:.526,{rise:merchant?.462:.343,tile:merchant?0x3a535b:0x534f48,plaque:merchant,lamps:true,porch:.109})
  if(!merchant) {
    for(const s of both)m.post(.577*s,.095,.512,.017,.716,wood)
    m.box(0,.798,.522,1.296,.025,.03,wood)
    for(let i=0;i<6;i++){
      m.beam([i*.134-.361,.795,.528],[i*.124-.351,.604,.531],.006,0x716348,3)
      m.blob(i*.124-.351,.577,.531,.034,.084,.023,0x8a9c9a)
    }
    jar(m,.645,.139,.318,.148)
  } else {
    banner(m,.892,.139,.307,1.12,0x195251)
    for(let i=0;i<5;i++)m.box(.606+i%2*.317,.257+Math.floor(i/2)*.249,-.446,.3,.246,.328,0x9d7248)
  }
  for(let i=0;i<(merchant?5:2);i++){
    const x=-len/2+.212+i*.218
    m.post(x,.126,.657,.106,.183,0xa16d3c,10)
    m.post(x,.196,.657,.11,.026,0xc6a366,10)
    m.blob(x,.301,.657,.089,.054,.082,0xffde8a)
  }
  if(!merchant)skiff(m,.118,.074,.949,.09,.652,false)
  else railing(m,.695,.109,.841,.877)
}
function stall(m,x,z,c,fruit,rot=0) {
  m.push(x,.05,z,rot)
  for(const dx of both)for(const dz of both)m.box(dx*.325,.317,dz*.223,.034,.624+(dz<0?.19:0),.034,wood)
  m.box(0,.156,0,.698,.291,.478,plank)
  m.box(0,.302,0,.748,.039,.523,0xdcaa63)
  for(let i=0;i<5;i++){
    const a=i*.168-.42,b=a+.169,cc=i%2?0xffdc97:c
    m.quad([a,.848,-.308],[a,.634,.342],[b,.634,.342],[b,.848,-.308],cc)
    m.quad([a,.634,.342],[a,.562,.346],[b,.562,.346],[b,.634,.342],cc)
    for(let j=0;j<3;j++)m.blob(a+.081,.351+j%2*.032,j*.134-.101,.061,.062,.067,m.color(fruit,.15))
  }
  m.pop()
}
function tradeHall(m,b) {
  base(m,0,0,2.937,1.936,1,.055)
  home(m,-.242,.057,-.412,1.597,.684,.618,{plaque:true,lamps:true,porch:.084,hip:.64,light:true})
  stall(m,-.969,.492,0xc0412b,0xf7bb43,.127)
  stall(m,-.067,.541,0x326c63,0xcb3e1e,-.129)
  stall(m,1,.121,0xd68727,0x82a749,-PI*.5)
  banner(m,1.014,.059,-.608,1.089)
}
function shed(m,x,y,z,w,d,h,c=tile) {
  for(const dx of both)for(const dz of both){
    m.post(x+dx*w*.452,y,z+dz*d*.423,.031,h,wood,6)
  }
  m.box(x,y+h-.054,z,w,.055,d,plank)
  roof(m,x,y+h+.02,z,w+.248,d+.223,h*.527,{c,hip:.76,lite:true})
}
function industry(m,b) {
  const t=b.type
  base(m,0,0,1.852,1.83,2,.045)
  if(t==='hunter'||t==='forest'){
    home(m,-.17,.05,-.46,1.16,.62,.44,{lite:true,rise:.31})
    fence(m,0,.05,.87,1.77)
    tree(m,.65,.04,-.51,'pine',1.45)
    if(t==='forest'){
      for(let i=0;i<3;i++)tree(m,i*.31-.67,.05,.46,'fir',.58,true)
      logpile(m,.502,.05,.428,.671,3)
    }
    else {banner(m,-.65,.05,.45);shed(m,.26,.05,.41,.84,.58,.51)}
  }else if(t==='iron'||t==='stone'||t==='fuel'||t==='hearth'){
    const kiln=t==='fuel'||t==='hearth'
    const quarry=t==='stone'
    if(kiln) {
      const r=t==='fuel'?.292:.438
      for(let i=0;i<5;i++){
        const y=.044+i*.123
        m.post(.422,y,-.346,r*(1-i*.079),.119,m.color(0x765244),10,r*(.95-i*.094))
      }
      m.post(.43,.582,-.348,.151,.58,gray,8,.117)
      m.post(.43,1.145,-.348,.146,.072,0x484743,8)
      m.chimney=m.point([.43,1.235,-.348])
      m.box(.414,.171,-.315+r,.263,.25,.071,0x3f302b)
      m.box(.414,.16,-.289+r,.173,.143,.074,0xee5725,7)
    } else {
      home(m,-.221,.054,-.373,1.133,.651,.508,{n:3,lamps:true,lite:true,rise:.341,hip:.719,tile:0x535653})
    }
    if(t==='iron')pitHead(m,.052,wood,0xd47e38,b.lv)
    else if(quarry) {
      for(let j=0;j<4;j++)for(let i=0;i<4-j;i++)
        m.box(-.437+i*.24,.131+j*.173,.516,.221,.169,.41,m.color(0x9d998e))
      m.post(.588,.042,.337,.062,1.092,wood,6)
      m.beam([.589,.399,.325],[.087,1.093,.37],.036,plank)
      m.beam([.842,1.059,.326],[-.446,1.19,.376],.049,wood)
      m.beam([-.353,1.163,.379],[-.353,.695,.379],.011,wood,4)
      stone(m,.653,.053,-.52,.434)
    } else {
      shed(m,-.49,.049,-.307,.842,.581,.49,0x8a7150)
      logpile(m,-.496,.052,-.323,.696,3)
      logpile(m,.421,.042,.528,.703,3)
      logpile(m,-.439,.051,.532,.781,2)
    }
  } else if(t==='gather'){
    home(m,-.168,.045,-.227,1.147,.834,.559,{rise:.49,tile:0xaa834a,hip:.412,lamps:true})
    tree(m,.663,.04,-.515,'pine',1.752)
    fence(m,0,.051,.838,1.724)
    for(let i=0;i<6;i++)jar(m,-.721+.256*i,.051,.473,m.range(.081,.156),m.pick([0xa57c46,0x6a5442,0xc27a42]))
  } else {
    const tall=t==='teahouse'||t==='weave'
    const c=t==='clinic'?0x486764:slate
    const f=t==='teahouse'
    home(m,0,.051,-.164,1.473,1.092,.65,{porch:.156,plaque:true,lamps:true,fancy:f,tile:c,hip:.66,rise:tall?.25:.445})
    if(tall)home(m,0,.829,-.176,1.236,.913,.474,{porch:.164,story:true,lamps:true,fancy:f,rise:.395,n:3})
    banner(m,-.731,.059,.718,tall?1.147:.961,t==='clinic'?0xe8cd81:t==='weave'?0x6672a1:red)
    if(f){
      // Two low stools and a tea service under the eaves.
      m.post(0,.055,.755,.068,.142,wood,8,.046)
      m.post(0,.193,.755,.168,.027,plank,16)
      m.post(0,.218,.755,.161,.006,0xe2bc74,16)
      jar(m,.007,.224,.714,.052,0x386462)
      m.beam([.04,.273,.72],[.081,.295,.72],.014,0x416e6a,6,.009)
      for(const side of [-1,1]){
        m.post(.36*side,.055,.755,.055,.062,wood,8)
        m.post(.36*side,.114,.755,.091,.019,plank,10)
        m.post(.093*side,.224,.807,.021,.034,0xf1e6ce,9,.032)
        m.post(.093*side,.257,.807,.026,.003,0x986437,9)
      }
      flowerPot(m,.709,.047,.682)
    }else if(t==='brewery')for(let i=0;i<5;i++)jar(m,-.51+.265*i,.056,.68,.127,0x8c3b26)
    else if(t==='smith'){
      m.post(.51,.06,.68,.232,.45,gray)
      m.post(.51,.51,.68,.16,.046,0xff8c27,8,.118,7)
      m.chimney=[.51,.63,.68]
      m.box(-.26,.26,.66,.42,.18,.18,0x424049)
      m.post(-.26,.05,.66,.12,.18,wood)
    }else if(t==='weave') {
      m.box(.39,.632,.761,.874,.031,.03,wood)
      for(let i=0;i<4;i++)m.box(.114+i*.19,.406,.759,.166,.461,.02,[0xbe4442,0xf7ce71,0xa3b39c,0x61889b][i])
    } else {
      flowerPot(m,.436,.05,.68)
      jar(m,.691,.052,.591,.139,0x534137)
      if(t==='kitchen'){
        m.post(.459,.704,-.422,.091,.702,0x785c42,7)
        m.post(.459,1.4,-.422,.105,.102,slate,7)
        m.chimney=m.point([.459,1.54,-.422])
      }
    }
  }
}

function compound(m,b) {
  const t=b.type,school=t==='school',opera=t==='theater',park=t==='park'
  if(opera) {
    base(m,0,0,2.88,1.76,1,.235)
    block(m,0,.221,-.515,2.284,.404,.753,{fancy:true,n:5,bg:0xc4874e})
    roof(m,0,1.084,-.048,2.903,1.852,.645,{ornate:true,c:0x365959})
    for(const a of both) {
      m.post(a*1.086,.234,.576,.055,.793,red)
      m.box(a*.975,.582,.22,.218,.644,.049,red)
      lantern(m,a*.94,.929,.591,1.21)
      railing(m,a*1.185,.241,.128,1.379,PI*.5)
    }
    sign(m,0,.954,.781,.687,0x23463c)
    boxStep(m,0,.227,.898,.917)
    return
  }
  base(m,0,0,2.86,2.86,1,.079)
  courtyard(m,0,.076,1.34,2.719,0,.401,.661)
  for(const a of both)courtyard(m,a*1.344,.078,-.015,2.72,1.571,.412)
  courtyard(m,0,.074,-1.34,2.719,0,.414)
  if(park) {
    m.fan(.227,.084,.134,.945,.914,0x60a49e,12)
    gazebo(m,-.582,.074,-.59,.857)
    tree(m,.752,.083,-.821,'pine',1.761)
    tree(m,-.807,.064,.739,'cherry',1.389)
    stone(m,.874,.081,.596,.549)
    for(let i=0;i<7;i++)m.fan(.229*sin(i*.89),.101,1.01-i*.264,.154,.102,pale)
    for(let i=0;i<6;i++)shrub(m,.916,.073,-1.127+i*.339,.459)
  } else {
    home(m,0,.081,-.743,2.194,.71,.67,{n:5,fancy:school,porch:.149,lamps:true,plaque:true,rise:.513})
    for(const a of both){
      m.push(.916*a,.084,.436,-a*PI/2)
      home(m,0,0,0,1.082,.469,.43,{lite:true,n:3,over:.29,rise:.276})
      m.pop()
    }
    tree(m,-.487,.098,.674,school?'bamboo':'cherry',1.317)
    flowerPot(m,.381,.1,-.057)
    for(let i=0;i<8;i++)m.box(0,.089,1.211-i*.161,.559,.034,.136,m.color(step,.062))
  }
}
function lotus(m){
  m.box(0,.023,0,1.794,.081,1.765,0x757666)
  m.slab(0,.073,0,1.693,1.697,0x457b72,12)
  for(let i=0;i<25;i++){
    const a=i*TAU/25,x=.841*Math.sign(cos(a))*Math.sqrt(abs(cos(a))),z=.841*Math.sign(sin(a))*Math.sqrt(abs(sin(a)))
    m.blob(x,.059,z,.196,m.range(.114,.259),.169,m.pick([0x9d9786,0x7a817e,0xb4a991]))
  }
  for(let i=0;i<18;i++){
    const x=m.range(-.661,.651),z=m.range(-.639,.66),r=m.range(.074,.157)
    m.fan(x,.077+i*.001,z,r,r*.931,m.pick([0x68a14a,0x9bb747,0x6e8a43]),3,8)
    if(i%4===2){
      m.post(x,.07,z,.008,.107,0x648546)
      for(let j=0;j<6;j++)m.blob(x+.042*sin(j*1.05),.182,z+.042*cos(j*1.05),.036,.051,.036,0xf4a4a7)
      m.blob(x,.194,z,.048,.059,.046,0xffddd3)
    }
  }
  tree(m,-.681,.092,-.659,'bamboo',1.36)
  stone(m,.654,.05,-.499,.414)
}
function moonGate(m) {
  m.box(0,.022,0,1,.043,.463,step,11)
  const top=.859,r=.363
  for(const dx of both){
    m.box(dx*.454,top*.5,0,.096,top,.128,wall)
    m.box(dx*.453,.056,0,.103,.116,.156,gray)
  }
  for(let j=0;j<32;j++) {
    const edge=a=>{
      const x=cos(a),y=sin(a),p=.417/Math.max(abs(x),abs(y))
      return [[r*x,r*y+.438,.086],[p*x,p*y+.438,.086]]
    }
    const [a,b]=edge(TAU*j/32),[c,d]=edge(TAU*(j+1)/32)
    for(const s of both){
      const v=[0,0,s===1?0:-.172]
      m.quad(plus(a,v),plus(c,v),plus(d,v),plus(b,v),wall)
      m.beam(plus(a,v),plus(c,v),.021,slate,5,.022,1,false)
    }
    m.quad(a,c,plus(c,[0,0,-.172]),plus(a,[0,0,-.172]),gray)
  }
  roof(m,0,.889,0,1.071,.327,.114,{lite:true,hip:.78})
}
export function wheelRotor(m,map=0) {
  if(regions[map])return regionalRotor(regionalKit(m,map===COAST))
  const point=(i,r,d)=>[cos(i*TAU/24)*r,sin(i*TAU/24)*r,d]
  m.beam([0,0,-.409],[0,0,.31],.061,wood,9)
  for(let i=0;i<24;i++){
    for(const s of both) {
      for(const r of [.628,.691])
        m.beam(point(i,r,s*.138),point(i+1,r,s*.138),.019,plank,5,.019,0,false)
      if(i%2===0)m.beam(point(0,0,s*.053),point(i,.687,s*.139),.014,0xac723e,4,.015,0,false)
    }
    m.quad(point(i,.582,-.143),point(i,.582,.143),point(i+.266,.726,.143),point(i+.266,.726,-.143),m.color(0xc08442))
    if(i%2===0)m.beam(point(i,.671,-.137),point(i,.671,.136),.048,0xe6ad59,6)
  }
}
function waterwheel(m,animated) {
  base(m,0,-.158,1.773,1.39,2,.068)
  home(m,.053,.071,-.437,1.296,.612,.519,{n:3,lite:true,rise:.334,hip:.701})
  for(const dx of both) {
    m.beam([.438*dx,.069,.54],[0,.658,.617],.049,wood,5)
    m.beam([.376*dx,-.221,1.084],[0,.648,1.109],.043,wood,5)
  }
  m.box(.434,.483,.517,.76,.07,.198,plank)
  m.box(.818,.483,.044,.129,.081,1.13,wood)
  m.box(.818,.532,.036,.083,.022,1.127,0x5c938c,12)
  for(const a of both)m.post(.82,.051,.354*a,.04,.416,wood)
  if(!animated){
    m.push(0,.624,.861)
    wheelRotor(m)
    m.pop()
  }
}
function bale(m,x,y,z,f,grain){
  m.push(x,y,z,0,f)
  if(grain){
    m.blob(0,.088,0,.142,.106,.106,m.pick([0xe2b469,0xcca264,0xe5c78a]),0,.063)
    for(const s of both)m.post(.066*s,.019,0,.009,.139,0x8b5a2e,5)
    m.beam([-.115,.128,.054],[.114,.116,.062],.007,0xf7dfa5,4)
  }else{
    m.box(0,.111,0,.267,.214,.253,m.pick([plank,0xb57b42,0xa57248]))
    for(const s of both){
      m.box(.079*s,.111,0,.021,.225,.257,dark)
      m.box(0,.111,s*.089,.274,.226,.018,wood)
    }
    m.box(0,.116,.13,.06,.079,.012,0xe3c588)
  }
  m.pop()
}
function granary(m,level){
  // Raised ventilated round bins, bound in iron hoops under reed caps.
  for(const side of both){
    const x=side*.438,z=-.217,h=.607+.118*level
    for(let i=0;i<8;i++){
      const a=TAU*i/8
      m.post(x+.281*cos(a),.04,z+.281*sin(a),.061,.243,0x81786a,7,.05)
    }
    m.post(x,.204,z,.402,.09,wood,16)
    m.post(x,.29,z,.369,h,0xb87f46,20)
    for(let j=0;j<12;j++){
      const a=TAU*j/12
      m.post(x+.369*cos(a),.272,z+.369*sin(a),.017,h+.047,0x825328,4)
    }
    for(let j=0;j<level+2;j++)m.post(x,.313+(h-.095)*j/(level+1),z,.39,.039,0x494037,20)
    m.box(x,.481,z+.378,.216,.267,.041,0x603b28)
    for(const s of both)m.box(x,.477+.078*s,z+.412,.247,.021,.026,iron)
    for(let j=0;j<4;j++){
      const r=.466-.105*j
      m.post(x,.29+h+j*.081,z,r,.106,m.color(0xbe8b43),20,Math.max(.045,r-.128),1)
    }
    m.post(x,.612+h,z,.061,.099,0x66503e,8,.014)
    for(let i=0;i<14;i++){
      const a=TAU*i/14
      m.beam([x+.045*cos(a),h+.632,z+.045*sin(a)],[x+.466*cos(a),h+.306,z+.466*sin(a)],.009,0xf2c36d,4,.013)
    }
  }
  for(let i=0;i<5;i++)m.box(0,.242+i*.123,.209,.306,.028,.042,plank)
  for(const s of both)m.box(s*.159,.521,.21,.027,.731,.028,wood)
}
function goodsShed(m,level){
  // Open loading bay, timber trusses, sliding plank doors, visible warehouse shelves.
  const h=.715+.134*level
  m.box(0,.127,-.079,1.713,.171,1.487,0x7c6d59,5)
  m.box(0,h*.5,-.718,1.644,h,.104,0x563b28)
  for(const s of both){
    m.box(s*.774,(h+.21)/2,-.153,.088,h-.21,1.21,0x9f6840)
    for(let i=0;i<9;i++)m.box(s*.824,.238+(h-.213)/9*i,-.128,.034,.023,1.211,plank)
    for(const u of both)m.beam([s*.85,.211,-.119+.54*u],[s*.85,h,-.119-.54*u],.036,wood,4)
    for(const z of [-.679,.488])m.box(s*.801,h*.5,z,.094,h,.112,dark)
    for(let i=0;i<5;i++)m.box(s*(.398+.07*i),(h+.196)/2,.46,.064,h-.2,.085,m.color(0x93512c,.13))
    for(const u of both)m.box(s*.536,h*.56+.206*u,.513,.389,.042,.035,iron)
    m.beam([s*.684,.27,.523],[s*.374,h-.061,.523],.032,wood,4)
  }
  for(let j=0;j<level;j++){
    m.box(0,.215+j*.264,-.051,1.41,.036,.78,plank)
    for(let i=-2;i<3;i++)bale(m,i*.253,.232+j*.264,.186,.872,false)
  }
  m.box(0,h-.022,.467,1.872,.082,.151,dark)
  for(const s of both)m.beam([s*.39,h,.48],[s*.791,h-.331,.48],.046,wood,4)
  roof(m,0,h+.034,-.107,1.963,1.528,.337,{hip:.935,c:0x425965,lite:true})
  m.box(0,.105,.642,.62,.112,.432,plank)
  for(let j=0;j<5;j++)m.box(0,.171,.486+.092*j,.644,.027,.08,m.color(0x97613a))
}
function storehouse(m,b){
  const grain=b.type==='barn',level=b.lv||1,n=Math.min(3,1+(b.merged||0))
  const scale=b.w/(2*n)
  m.board=grain?'聚丰仓':'百货仓'
  m.push(0,0,0,0,scale)
  m.box(0,.04,0,2*n-.08,.071,2*n-.08,0xb39c7b,5)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    m.push(i*2-n+1,0,j*2-n+1)
    if(grain)granary(m,level)
    else goodsShed(m,level)
    for(const s of both)for(let k=0;k<level+2;k++){
      const a=k%2
      bale(m,(.47+.271*a)*s,.092+Math.floor(k/2)*(grain?.148:.197),.724-.025*(k%3),.94,grain)
    }
    m.pop()
  }
  // The sign stands on the unloading side, clear of every roof at every level.
  const z=n-.16,y=.726+.082*level
  for(const s of both){
    m.box(s*.414,y*.5,z,.044,y,.043,wood)
    m.post(s*.414,y-.103,z,.037,.164,0xb88c49,7)
  }
  m.box(0,y,z,.983,.254,.058,0xdbac59)
  m.box(0,y,z+.021,.924,.217,.048,grain?0x6d3021:0x184040)
  ;(m.labels??=[]).push([m.kinds.length,m.board])
  m.quad([-.447,y-.089,z+.049],[.447,y-.089,z+.049],[.447,y+.089,z+.049],[-.447,y+.089,z+.049],gold,14)
  for(let i=0;i<level;i++)m.box((i-(level-1)/2)*.096,y+.154,z,.058,.067,.064,gold)
  m.pop()
}
// Painted tie beams, paired brackets and pendant lotus buds under the porch.
function paintedBeam(m,x,y,z,span,count){
  m.push(x,y,z)
  const jade=0x205650,blue=0x3d646c,bright=0x93bfad
  m.box(0,0,0,span+.03,.082,.048,jade)
  for(const s of both)m.box(0,s*.035,.026,span+.03,.009,.009,gold)
  for(let i=0;i<=count;i++){
    const a=span*(i/count-.5)
    m.box(a,-.072,0,.051,.082,.073,red)
    m.box(a,-.039,0,.082,.025,.084,gold)
    m.post(a,-.129,0,.013,.047,jade,8,.026)
    m.post(a,-.152,0,.003,.025,gold,8,.017)
    for(const s of both){
      m.beam([a,-.076,.012],[a+.071*s,-.026,.012],.015,blue,5,.02)
      m.box(a+.073*s,-.023,.018,.036,.025,.057,bright)
    }
    if(i===count)break
    const u=span/count,mid=a+u/2
    for(const s of both){
      m.box(mid+u*.251*s,0,.025,u*.26,.01,.008,bright)
      m.beam([mid+s*.027,0,.031],[mid+s*.115,.018,.031],.009,bright,5,.004)
      m.beam([mid+s*.026,0,.031],[mid+s*.115,-.018,.031],.009,bright,5,.004)
    }
    m.quad([mid-.046,0,.033],[mid,-.025,.033],[mid+.046,0,.033],[mid,.025,.033],gold)
  }
  m.pop()
}
function courtEntry(m,z,edge,c){
  const span=edge-.554
  for(const s of both){
    // A stone drum with a lotus rosette and a recessed plinth on each side.
    m.push(s*.449,.044,z+.223)
    m.box(0,.068,0,.155,.136,.174,0x777a79)
    m.box(0,.031,0,.171,.034,.187,pale)
    m.box(0,.128,0,.165,.035,.185,0xbfbfaf)
    m.beam([0,.195,-.064],[0,.195,.066],.09,0x888c8b,18)
    m.beam([0,.195,.066],[0,.195,.072],.079,0xd1cdb7,18)
    m.beam([0,.195,.072],[0,.195,.078],.064,0x757d78,18)
    for(let k=0;k<8;k++){
      const a=k*PI/4
      m.beam([.016*sin(a),.195+.016*cos(a),.08],[.05*sin(a),.195+.05*cos(a),.08],.013,pale,6,.006)
    }
    m.post(0,.271,0,.034,.025,gray,12,.013)
    m.pop()
    m.push(s*(.51+span*.5),.063,z-.012,PI)
    home(m,0,0,0,span,.403,.481,{tile:c,n:Math.max(3,Math.round(span/.484)),rise:.224,over:.103,bg:0xf5e6c6,back:true,col:0x673622})
    m.pop()
    for(const a of both){
      m.post(.424*s,.059,z+.151*a,.041,.676,0x8a2b21,12,.036)
      m.post(.424*s,.066,z+.151*a,.058,.056,gray,10)
      for(const h of [.145,.603])m.post(.424*s,h,z+.151*a,.043,.017,gold,10)
    }
    // Heavy doors open against the jambs. Put the nail heads on the inner face.
    m.push(.384*s,.068,z+.128,-s*.104)
    m.box(0,.263,-.151,.052,.526,.309,0x85231c)
    for(const h of [.073,.42])m.box(-s*.028,h,-.15,.011,.036,.294,0x64261d)
    for(let i=0;i<3;i++)for(let j=0;j<6;j++)
      m.blob(-s*.031,.055+.081*j,-.052-.098*i,.009,.009,.009,gold,0,0)
    m.pop()
    m.box(s*.355,.322,z+.168,.046,.522,.024,red)
    m.box(s*.355,.322,z+.182,.013,.421,.006,0xd78245)
    for(let j=0;j<5;j++)m.box(s*.355,.154+j*.084,z+.183,.029,.03,.006,gold)
    lantern(m,.424*s,.696,z+.324,.74)
  }
  m.box(0,.667,z,1.024,.164,.395,0x7d291e)
  m.box(0,.639,z+.215,1.013,.023,.054,gold)
  paintedBeam(m,0,.687,z+.249,.851,2)
  m.box(0,.606,z-.215,.874,.052,.042,cedar)
  roof(m,0,.765,z,1.266,.814,.302,{ornate:true,hip:.52,c})
  sign(m,0,.678,z+.319,.461,0x163e37)
  boxStep(m,0,.075,z+.314,.682,2)
}
function screenWall(m,z,c){
  m.push(0,0,z)
  m.box(0,.113,0,1.071,.136,.181,0x76736a)
  m.box(0,.083,0,1.115,.05,.226,0xb7b19e)
  m.box(0,.184,0,1.085,.042,.203,0xbfbcae)
  m.box(0,.389,0,1.015,.384,.104,0xf1e4c5)
  for(const s of both){
    m.box(s*.498,.393,0,.065,.409,.148,0x5b6964)
    m.push(0,.388,s*.055,s<0?PI:0)
    for(const a of both){
      m.box(0,a*.179,0,.954,.017,.023,0x577275)
      for(const b of both){
        m.box(.429*a,.109*b,.005,.015,.124,.019,0x627a74)
        m.box(.378*a,.06*b,.005,.103,.015,.019,0x627a74)
        m.box(.336*a,.096*b,.005,.015,.067,.019,0x627a74)
        m.box(.369*a,.126*b,.005,.067,.015,.019,0x627a74)
        m.box(.394*a,.112*b,.005,.013,.034,.019,0x627a74)
      }
      for(let i=0;i<8;i++){
        const angle=i*PI/4,ux=.258*a,uy=0
        m.beam([ux+.018*cos(angle),uy+.018*sin(angle),.009],[ux+.075*cos(angle),uy+.075*sin(angle),.009],.013,0x668476,6,.003)
      }
    }
    for(const [r,depth,color] of [[.176,.009,0x7d5232],[.166,.012,0xd5ab67],[.155,.015,0xab3424]])
      m.quad([-r,0,depth],[0,-r,depth],[r,0,depth],[0,r,depth],color)
    ;(m.labels??=[]).push([m.kinds.length,'福'])
    m.quad([-.09,-.096,.019],[.09,-.096,.019],[.09,.096,.019],[-.09,.096,.019],gold,14)
    m.pop()
  }
  roof(m,0,.593,0,1.143,.262,.109,{hip:.86,c,trim:0x3b5556})
  m.pop()
}
// The second threshold is a pendant-flower gate with covered galleries.
// Its open bay is on the same axis as the front door and the main stair.
function flowerGate(m,p,tile){
  m.push(0,.043,p.inner)
  for(const s of both){
    const w=p.edge-.596,x=s*(.596+w/2)
    courtyard(m,x,0,0,w,0,.385)
    roof(m,x,.633,0,w+.057,.681,.171,{lite:true,hip:.94,c:slate,trim:red})
    const count=Math.ceil(w/.733)
    for(let i=0;i<=count;i++){
      const u=x+w*(i/count-.5)
      for(const a of both){
        m.post(u,0,a*.199,.028,.63,red,6)
        m.post(u,0,a*.199,.041,.072,pale,6)
        m.box(u,.556,a*.199,.098,.058,.087,gold)
      }
      if(i%2===1)lantern(m,u,.566,.242,.636)
    }
    for(const a of both){
      m.box(x,.588,a*.199,w,.061,.052,0x205650)
      m.post(s*.521,0,a*.199,.061,.948,red,10)
      m.post(s*.521,0,a*.199,.091,.099,pale,10)
      for(const y of [.121,.769])m.post(s*.521,y,a*.199,.073,.029,gold,10)
      m.box(s*.521,.862,a*.197,.235,.083,.209,0x215e5d)
      m.box(s*.521,.925,a*.197,.274,.058,.148,gold)
    }
    lantern(m,.503*s,.815,.346,1.12)
    lantern(m,.503*s,.815,-.346,.794)
  }
  m.box(0,.927,0,1.31,.121,.606,red)
  paintedBeam(m,0,.835,.32,1.042,3)
  m.push(0,0,0,PI);paintedBeam(m,0,.835,.32,1.042,3);m.pop()
  roof(m,0,.993,0,1.646,1.045,.424,{ornate:true,c:tile,hip:.438})
  m.pop()
}
function estateRoom(m,{x,z,w,d,h,kind,turn},tile){
  const hall=kind==='hall',upper=kind==='inner',suite=kind==='suite',wing=kind==='wing'
  const high=hall||upper,level=hall?.207:.135,porch=hall?.296:upper?.192:.119
  const color=hall?red:upper?0x893629:wing?0x823c2b:wood
  const roofTile=hall||suite?tile:upper?0x315c62:0x455661
  const bays=hall?7:upper||suite||wing?5:3
  m.push(x,0,z,turn*PI/2)
  base(m,0,porch*.5,w+.194,d+porch+.207,1,level)
  const face=d/2+porch
  if(hall){
    boxStep(m,0,level-.026,face+.12,1.233,6)
    for(const s of both){
      m.beam([s*.64,level,face+.065],[s*.64,.062,face+.372],.068,pale,6)
      m.post(.689*s,level,face+.056,.069,.293,step,8)
      m.blob(.689*s,level+.31,face+.056,.071,.076,.071,gold)
    }
  }else boxStep(m,0,.113,face+.073,.506,2)
  home(m,0,level,0,w,d,h,{n:bays,col:color,fancy:high,porch,lamps:true,
    over:high?.479:.328,rise:hall?.422:upper?.237:wing?.409:.328,
    tile:roofTile,hip:high?.576:.778,lite:!high&&!wing,back:high})
  if(hall||upper||wing)paintedBeam(m,0,level+h-.079,face+.045,w,bays)
  if(hall||upper){
    const saved=m.board
    if(upper)m.board='栖霞别苑'
    sign(m,0,level+h-.076,face+.132,upper?.768:.663,0x184b43)
    m.board=saved
  }
  if(upper||suite){
    // A habitable rear floor, set back behind the projecting gallery.
    const y=level+h+.124
    m.box(0,y+.027,0,w-.106,.062,d+.094,0x74412d)
    home(m,0,y+.054,-.071,w-.422,d-.189,.631,{n:upper?5:3,porch:.213,
      col:color,fancy:upper,story:true,lamps:true,rise:upper?.527:.379,tile:roofTile})
  }else if(hall){
    // A double-eaved reception hall, with an illuminated clerestory.
    const y=level+h+.233
    block(m,0,y,-.047,w-.961,d-.351,.469,{story:true,fancy:true,n:7})
    roof(m,0,y+.497,-.047,w-.269,d+.373,.662,{ornate:true,hip:.604,c:tile})
    for(const s of both)for(const a of both)lantern(m,s*(w/2-.419),y+.441,a*.626,.952)
  }
  m.pop()
}
function greatEstate(m,b){
  const p=estatePlan(b),tile=p.side===1?0x305561:0x314653
  courtEntry(m,p.gate,p.edge,tile)
  screenWall(m,p.screen,tile)
  flowerGate(m,p,tile)
  estatePaving(m,p,0xe6d8bf,0x52635c,0xdaab64)
  for(const {x,z,w} of p.walls)courtyard(m,x,.044,z,w,0,.654)
  // Recess the threshold of the moon gates so the path remains level.
  for(const {x,z} of p.doors){m.push(x,-.104,z);moonGate(m);m.pop()}
  for(const room of p.rooms)estateRoom(m,room,tile)
  for(const {kind,x,z,size} of p.gardens){
    m.push(x,.043,z,0,size)
    if(kind==='pavilion')gazebo(m,0,0,0)
    if(kind==='pond')lotus(m)
    if(kind==='table')gardenTable(m,step,0x585650,0x7c4440)
    if(kind==='rock'){
      for(let i=-1;i<=1;i++)stone(m,.276*i,.125,i*.196,i?.487:.917)
      tree(m,-.194,.378,-.219,'pine',1.243)
    }
    if(kind==='tree'){
      m.post(0,0,0,.246,.102,0x787e7a,8,.264)
      m.post(0,.102,0,.271,.044,step,8)
      m.post(0,.146,0,.237,.008,0x617748,8)
      tree(m,0,.152,0,size>1.2?'maple':x*p.side>0?'cherry':'pine',1.07)
      for(let i=0;i<7;i++){
        const a=TAU*i/7
        shrub(m,.174*sin(a),.169,.174*cos(a),.141,0x598440)
        m.blob(.178*sin(a),.263,.178*cos(a),.043,.029,.044,i%2?0xf3e6cb:0xef8976)
      }
    }
    if(kind==='flower'){
      m.post(0,0,0,.193,.136,step,8,.186)
      flowerPot(m,0,.135,0)
    }
    m.pop()
  }
}
function estate(m,b){
  const n=b.merged,unit=b.w/(4*n),edge=2*n-.105
  const tile=0x304a54,config={tile,fancy:true,n:5,plaque:true,porch:.132,lamps:true,rise:.394,over:.306}
  m.push(0,0,0,0,unit)
  m.box(0,.019,0,4*n-.16,.047,4*n-.16,0xaaa28b,5)
  m.board='福满堂'
  // White screen walls with grey brick footings and recessed lattice panels.
  for(const angle of [PI,-PI/2,PI/2]){
    m.push(0,0,0,angle)
    courtyard(m,0,.037,edge,2*edge,0,.542)
    m.box(0,.171,edge+.032,2*edge,.119,.023,0x727979)
    m.box(0,.229,edge+.043,2*edge,.023,.037,0xb8b8ab)
    for(let j=0;j<6*n;j++){
      const x=2*edge*((j+.5)/(6*n)-.5)
      m.box(x,.387,edge+.038,.033,.322,.03,0xcdc7b3)
      if(j%2===0){
        const a=x+edge/(6*n)
        m.beam([a,.389,edge+.036],[a,.389,edge+.052],.134,0x577070,8)
        m.beam([a,.389,edge+.052],[a,.389,edge+.058],.105,0x26383a,8)
        for(let i=-2;i<=2;i++){
          const l=.204-.018*i*i
          m.box(a+.04*i,.389,edge+.06,.011,l,.014,0xacaca1)
          m.box(a,.389+.04*i,edge+.06,l,.011,.014,0xacaca1)
        }
      }
    }
    m.pop()
  }
  if(n>1)greatEstate(m,b)
  else{
    courtEntry(m,1.565,edge,tile)
    // Staggered paving under the eaves and a two-tone inlaid stone walk.
    for(let j=0;j<11;j++)for(let k=-3;k<=3;k++){
      const x=k*.26+(j%2?.065:-.065),v=-.515+.179*j
      m.slab(x,.046,v,.253,.172,m.pick([0xbdb6a1,0xd0cab3,0xc6bea8,0xbbbaa9]),5)
    }
    for(const s of both){
      m.slab(s*.709,.049,.523,.312,1.495,0x817e6b,5)
      for(let j=0;j<8;j++)m.slab(s*.709,.051,-.129+.187*j,.276,.175,0xe3dcc3,5)
      for(let j=0;j<5;j++)m.slab(s*.146,.05,.963+.157*j,.283,.15,0xe6dfc8,5)
      m.slab(s*.357,.052,1.155,.364,.221,step,5)
    }
    screenWall(m,.464,tile)
    for(let j=0;j<24;j++){
      const pt=(a,r)=>[sin(a*PI/12)*r,.055,cos(a*PI/12)*r-.084]
      m.quad(pt(j,.19),pt(j,.279),pt(j+1,.279),pt(j+1,.19),j%2?0x416262:0xe8cb87,5)
      m.tri(pt(j,.19),pt(j+1,.19),pt(j+.5,.033),j%2?0x7b8d84:0xb5beaa,5)
    }
    const hallZ=-1.233
    m.box(0,.081,hallZ+.053,2.88,.081,1.143,0x88877d)
    m.box(0,.127,hallZ+.075,2.944,.043,1.133,0xe4d5b8,5)
    boxStep(m,0,.117,-.55,.591,3)
    home(m,0,.146,hallZ,2.756,.75,.764,config)
    for(const s of both)paintedBeam(m,s*.827,.817,-.658,1.103,2)
    for(const a of both){
      m.push(a*1.404,.071,.291,-a*PI/2)
      home(m,0,0,0,1.474,.554,.557,{tile,n:3,over:.231,porch:.076,bg:wall,rise:.275,col:0x6e3527})
      paintedBeam(m,0,.48,.387,1.474,3)
      m.pop()
      // A low stone planter for each tree keeps the central sightline open.
      m.post(.765*a,.052,-.285,.177,.068,0x777870,8,.187)
      m.post(.765*a,.12,-.285,.198,.03,pale,8)
      m.post(.765*a,.15,-.285,.162,.008,0x687844,12)
      tree(m,.765*a,.152,-.285,a===1?'cherry':'pine',.487)
      flowerPot(m,.849*a,.063,1.126)
      flowerPot(m,.945*a,.06,.885)
      for(const s of both){
        m.post(a*1.035,.046,.303+.768*s,.041,.602,red,10)
        m.post(a*1.035,.049,.303+.768*s,.053,.078,pale,10)
        lantern(m,.954*a,.601,.303+.674*s,.543)
      }
    }
  }
  m.pop()
}
function landmark(m,t){
  if(t==='rockery'){
    lotus(m)
    for(let i=0;i<6;i++){
      const x=i*.268-.686,h=[.61,1.26,.85,1.65,1.13,.58][i]
      m.beam([x,.02,-.25],[x+.092,h,-.39],.301,m.pick([0x647775,0x82918a,0x526663]),6,.108)
    }
    tree(m,-.35,1.04,-.31,'pine',.864)
  }else if(t==='lotusCourt'||t==='royalGarden'){
    const large=t==='royalGarden',e=large?2.32:1.84
    m.push(0,0,.24,0,large?1.64:1.31);lotus(m);m.pop()
    for(const s of both){
      courtyard(m,e*s,0,0,e*2,PI/2,.516)
      tree(m,s*(e-.38),0,e-.493,large?'maple':'willow',1.792)
      if(large||s<0)gazebo(m,s*(e-.74),.048,-e+.82,.86)
      else tree(m,s*(e-.58),0,-e+.58,'bamboo',1.87)
    }
    shed(m,0,.024,-e+.323,2*e-.22,.562,.661,0x365656)
    courtyard(m,0,0,e,2*e,0,.431,.81)
  }else{
    const palace=t==='skyPalace',drum=t==='drumTower'
    const c=palace?0xb8822d:drum?0x484454:0x257375
    base(m,0,0,2.66,2.36,1,.173)
    for(let j=0;j<(drum?1:3);j++){
      const w=2.177-.392*j
      home(m,0,.169+j*.997,-.128,w,w*.721,.794,{tile:c,fancy:true,n:5,porch:.164,lamps:true,story:j>0,rise:.482})
    }
    if(drum){
      for(const s of both)m.post(.82*s,1.08,0,.064,1.136,red)
      m.beam([0,1.625,-.32],[0,1.625,.31],.472,red,16)
      m.beam([0,1.625,.316],[0,1.625,.36],.43,paper,16)
      roof(m,0,2.19,0,2.36,1.83,.53,{ornate:true,c})
    }
    if(palace)for(const s of both)gazebo(m,s*1.314,.032,1.247,.734,3)
  }
}
function misc(m,b) {
  const t=b.type
  if(['rockery','lotusCourt','royalGarden','drumTower','starHall','skyPalace'].includes(t))landmark(m,t)
  if(t==='pool')lotus(m)
  if(t==='wall')courtyard(m,0,0,0,1.006,0,.588)
  if(t==='moon')moonGate(m)
  if(t==='corridor'){
    base(m,0,0,2,.707,1,.046)
    shed(m,0,.049,0,1.787,.612,.644,0x39495a)
    for(const s of both) {
      railing(m,0,.049,.277*s,1.959,0,red,9)
      lantern(m,s*.753,.66,.297,.727)
    }
  }
  if(t==='pavilion')gazebo(m,0,0,0,1.093)
  if(t==='pagoda'){
    base(m,0,0,2.724,2.717,1,.143)
    gazebo(m,0,.136,0,1.363,7)
    for(const a of both)tree(m,1.042*a,.139,-1.023,'bamboo',1.6)
  }
  if(t==='well'){
    m.post(0,0,0,.448,.061,gray,12)
    m.post(0,.049,0,.298,.188,pale,10)
    m.post(0,.229,0,.331,.063,step,10)
    m.fan(0,.293,0,.234,.234,0x27595b,12)
    for(const a of both)m.post(a*.316,.074,0,.026,.637,wood)
    m.box(0,.61,0,.716,.061,.061,plank)
    roof(m,0,.751,0,.889,.591,.185,{lite:true,hip:.719})
    m.post(.32,.073,.267,.079,.128,plank)
  }
  if(t==='lantern'){
    m.post(0,0,0,.103,.147,gray,6)
    m.post(0,.129,0,.037,1.098,red,7,.028)
    m.box(0,1.116,0,.551,.041,.046,wood)
    for(const a of both)lantern(m,a*.181,1.115,0,1.013)
    roof(m,0,1.227,0,.691,.373,.11,{lite:true,hip:.539})
  }
  if(t==='levee') {
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)m.box(j*.331-.331,i*.115+.037,0,.327,.114,.758,m.color(gray))
    for(const a of both)m.post(a*.37,.392,.227,.04,.248,wood)
    railing(m,0,.42,.229,.733)
  }
  if(t==='gate'){
    m.box(0,.014,0,3,.043,.762,step,11)
    for(let i=0;i<4;i++) {
      const x=(i-1.5)*.746,h=i===0||i===3?.834:1.222
      m.box(x,.162,0,.237,.284,.291,gray)
      m.post(x,.278,0,.059,h-.238,red)
      m.box(x,h-.043,0,.267,.097,.181,cedar)
      if(i!==3){
        m.box(x+.373,h-.126,0,.751,.122,.141,red)
        roof(m,x+.373,i===1?1.307:.849,0,i===1?1.39:1.077,.701,.261,{ornate:true,hip:.581})
      }
    }
    sign(m,0,1.122,.103,.556,0x28494a)
    for(const a of both)lantern(m,.731*a,.789,.119,.971)
  }
  if(t==='dirt')m.box(0,.024,0,.96,.06,.81,0xb58652,5)
  if(t==='road'){
    for(let i=0;i<4;i++)for(let j=0;j<2;j++)m.box(j*.444-.222,.031,i*.235-.351,.441,.062,.225,m.color(step),11)
  }
  if(BOOK[t].plant){
    const start=m.kinds.length
    tree(m,0,0,0,t,(['pine','ginkgo','bamboo'].includes(t)?1.942:1.563)*(.25+.125*Math.floor((b.age??30)/5)))
    // Mix in linear colour space, keep the light and dark variation between leaves.
    const tint=({pine:0x416559,bamboo:0x81965f,maple:0xb16a4c,cherry:0xd9a599,ginkgo:0xb79c4f,willow:0x789467})[t]
    const pigment=[lin[tint>>16],lin[(tint>>8)&255],lin[tint&255]]
    for(let j=start;j<m.kinds.length;j++)if(m.kinds[j]>=2){
      const i=3*j,luma=m.rgb[i]*.25+m.rgb[i+1]*.64+m.rgb[i+2]*.11
      for(let k=0;k<3;k++)m.rgb[i+k]=.215*m.rgb[i+k]+.116*luma+pigment[k]*(.40+.44*Math.sqrt(luma))
    }
    m.post(0,.014,0,.296,.059,0x978873,12)
    m.fan(0,.076,0,.237,.237,0x775435,0,12)
  }
}
function enclosure(m,b){
  const {w,d}=b
  m.box(0,.021,0,w-.035,.06,d-.035,b.type==='yard'?0xb89568:0x969552,5)
  for(const a of both){
    fence(m,0,.05,a*(d/2-.05),w-.1)
    fence(m,a*(w/2-.05),.05,0,d-.1,PI/2)
  }
  if(b.type==='yard'){
    for(let i=1;i<w;i++)m.box(i-w/2,.055,0,.018,.012,d-.15,0xddbe83)
    for(let j=1;j<d;j++)m.box(0,.055,j-d/2,w-.15,.012,.018,0xddbe83)
    banner(m,.08-w/2,.05,.08-d/2,.73,0x3a7267)
    return
  }
  // Sheep are animated separately. Keep the pen empty until the first purchase.
  for(let i=0;i<w*d*4;i++){
    const x=(m.r()-.5)*(w-.22),z=(m.r()-.5)*(d-.22)
    m.fan(x,.052,z,.072+m.r()*.07,.05,m.pick([0x9c9a51,0x93904a,0x888948]),5,6)
  }
}
function markSite(m,b) {
  const w=(b.rot%2?b.d:b.w)/2-.07,d=(b.rot%2?b.w:b.d)/2-.07
  for(const s of both){
    m.box(0,.041,d*s,2*w,.014,.033,0xf3d589)
    m.box(w*s,.041,0,.033,.014,2*d,0xf3d589)
  }
  if(!['dirt','road'].includes(b.type))banner(m,-w,0,d,.74,0xaf4728)
}
function scaffold(m,b) {
  const w=b.type==='bridge'?max(b.w,b.d):isPlot(b.type)||b.merged?b.w:BOOK[b.type].w,d=isPlot(b.type)||b.merged?b.d:BOOK[b.type].d
  m.box(0,.022,0,w-.097,.07,d-.097,0xb49569)
  for(const a of both) {
    for(const c of both)m.post((w*.5-.132)*a,.046,(d*.5-.13)*c,.032,.885,plank)
    m.beam([-w*.5+.111,.179,(d*.5-.136)*a],[w*.5-.125,.647,(d*.5-.136)*a],.028,wood)
    m.box(0,.511,(d*.5-.132)*a,w-.06,.051,.051,plank)
    m.box((w*.5-.132)*a,.784,0,.052,.049,d-.086,plank)
  }
  logpile(m,0,.054,0,.617,3)
  banner(m,-.254,.093,.206,.914,0xc59544)
}
export function makeBuilding(b,stage=0,animated=false,map=0,plants=null) {
  const t=b.type,v=b.style??(b.id||0)%4
  const m=new Brush(8462+v*29)
  m.plants=plants
  if(regions[map])return localBuilding(m,b,stage,animated,map,archHeight)
  m.board=({hall:'里正堂',clinic:'广济堂',teahouse:'当垆茶',weave:'织云坊',barn:'聚丰仓',
    market:'四时集',dock:'商埠',school:'栖川书院',court:'福满堂',theater:'戏台',
    house:'怡然居',gate:'栖川',kitchen:'食为天'})[t]||'春和堂'
  if(b.clear?.length)markSite(m,b)
  else if(b.left&&['road','dirt'].includes(t))m.box(0,.012,0,.87,.03,.87,0xa68052,5)
  else if(b.left>0)scaffold(m,b)
  else if(t==='barn'||t==='warehouse')storehouse(m,b)
  else if(b.merged)estate(m,b)
  else if(t==='hall')yamen(m,b)
  else if(t==='house')house(m,b,v)
  else if(t==='bridge')bridge(m,b)
  else if(t==='wheel')waterwheel(m,animated)
  else if(t==='ranch'||t==='yard')enclosure(m,b)
  else if(isCrop(t))field(m,b,stage)
  else if(BOOK[t].farm)farm(m,b,stage)
  else if(t==='fish'||t==='dock')fishing(m,b)
  else if(t==='market')tradeHall(m,b)
  else if(['park','school','court','theater'].includes(t))compound(m,b)
  else if(BOOK[t].staff)industry(m,b)
  else misc(m,b)
  if(b.lv>1&&!b.left&&(BOOK[t].farm||t==='ranch')){
    const w=isPlot(t)?b.w:BOOK[t].w,d=isPlot(t)?b.d:BOOK[t].d,h=b.lv===3?.36:.242
    for(const s of both){
      fence(m,s*(w/2-.058),.06,0,d-.092,PI/2,h)
      if(w>1)fence(m,s*(w+.54)/4,.06,d/2-.052,(w-.66)/2,0,h)
      if(b.lv===3)m.post(s*(w/2-.065),.05,d/2-.072,.061,.49,cedar)
    }
    if(isPlot(t))fence(m,0,.06,-d/2+.055,w-.105,0,h)
  }else if(!b.merged&&b.lv>1&&!['hall','house','barn','warehouse'].includes(t)&&!b.left){
    const w=BOOK[t].w,d=BOOK[t].d,z=d/2-.21,span=Math.min(1.46,w-.36)
    for(const s of both)m.beam([s*span*.43,0,z],[s*span*.43,.81,z],.046,0x873c26,7)
    roof(m,0,.8,z,span,.49,.18,{hip:.65,c:b.lv===2?0x465761:0x286662})
    if(b.lv>=3){
      screen(m,0,.986,z,.68,.23,false)
      roof(m,0,1.107,z,span*.8,.42,.195,{ornate:true,hip:.5,c:0x305a60})
    }
    for(let j=1;j<b.lv;j++)lantern(m,BOOK[t].w/2-.212*j,.624,BOOK[t].d/2-.087,.691)
  }
  return m
}
export function buildingKey(b,stage=0,map=0) {
  const key=modelKey(b,stage)
  return regions[map]?map+':'+key:key
}
function modelKey(b,stage) {
  if(b.clear?.length)return ['clearing',b.type,b.w,b.d,b.rot%2].join(':')
  if(b.type==='orchard'&&!b.left)return [b.type,b.lv,b.w,b.d,b.seedling,b.greenhouse,b.growth,b.seedling?stage:0].join(':')
  if(isPlot(b.type))return [b.type,b.growth,b.harvest,b.lv,b.w,b.d,b.seedling,b.greenhouse,b.left?'site':stage].join(':')
  if(b.left)return 'site'+b.type+Math.max(b.w,b.d)
  if(b.merged>1&&['court','house'].includes(b.type))return [b.type,b.merged,b.w,estateVariant(b)].join(':')
  return b.type+':'+(b.merged||0)+':'+Math.floor((b.age??30)/5)+':'+b.lv+':'+(b.type==='bridge'?Math.max(b.w,b.d):BOOK[b.type].farm?stage:b.type==='house'||BOOK[b.type].plant?(b.style??b.id%4):0)
}
