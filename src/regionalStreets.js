import {TAU} from './mesh.js'
import {sides,gold,ivory,beam,ink,clay,blue,rose,aqua} from './regionalKit.js'
import {tree} from './flora.js'
import {rosette} from './regionalPlants.js'

const {PI,sin,cos,max,ceil}=Math

// The portrait, placement ghost and joined street mesh use the same paving.
// l,r and a,p include only the edges that are connected to neighbouring lots.
export function surface(m,sea,dirt,l=-.477,r=.477,a=-.38,p=.38){
  const x=(r+l)/2,z=(a+p)/2,w=r-l,d=p-a
  m.slab(x,0,z,w,d,sea?0xb78b55:0xb6743c,dirt?5:11)
  if(dirt){
    for(const s of sides)m.slab(x,.004,s*.152,w,.056,sea?0xf5cb82:0xe49954,5)
    if(sea){
      for(let i=0;i<4;i++){
        const u=l+w*(i+.5)/4
        m.box(u,.008,z,.124,.022,d*.75,m.color(0xd2a567),11,.9,false)
      }
    }else for(let i=0;i<6;i++)m.fan(m.range(l+.07,r-.07),.007,m.range(a+.05,p-.05),.054,.033,m.color(0xedbc7b),5,5)
    return
  }
  if(sea){
    for(const s of sides)m.box(x,.004,s*.222,w,.025,.082,beam,11,.9,false)
    for(let i=0;i<6;i++){
      const u=l+w*(i+.5)/6
      m.box(u,.018,z,w/6-.007,.031,d-.009,m.color(i%2?0xbd7c45:0xd1985e),11,.8,false)
      if(i%2)for(const s of sides)m.fan(u,.034,.228*s,.014,.014,beam,11,5)
    }
  }else{
    for(let j=0;j<3;j++)for(let i=0;i<3;i++)
      m.box(l+w*(j+.5)/3,.014,a+d*(i+.5)/3,w/3-.009,.032,d/3-.009,m.color((i+j)%2?0xf2c68a:0xffdb9a),11,.9,false)
    const diamond=(y,f,c)=>m.quad([x-w*f,y,z],[x,y,z-d*f],[x+w*f,y,z],[x,y,z+d*f],c,11)
    diamond(.031,.258,0xa9562b);diamond(.032,.208,ivory);diamond(.033,.15,aqua)
  }
}
export function breakwater(m,sea,length=1,joining=false){
  const n=ceil(length/.35)
  for(let i=0;i<n;i++){
    const x=length*((i+.5)/n-.5)
    if(sea){
      m.box(x,.123,0,length/n-.006,.307,.81,m.color(0x887d6e))
      m.box(x,.324,0,length/n-.006,.114,.725,m.color(0xb5aa94))
      if(!joining)for(const s of sides)m.blob(x,.15,s*.376,.187,.142,.131,m.color(0x9f9687))
    }else for(let j=0;j<3;j++)m.box(x,.062+j*.13,0,length/n-.006,.127,.817-j*.054,m.color(j%2?0xc78143:0xe09a55))
  }
  m.box(0,joining?.405:.413,0,length,.072,.738,sea?0xc4b393:ivory)
  if(!joining){
    if(sea){
      for(const s of sides){
        m.post(.386*s,.315,.253,.044,.403,beam,8)
        m.post(.386*s,.65,.253,.052,.039,ivory,8)
        for(const y of [.573,.663])m.beam([.386*s,y,.253],[0,y-.034,.253],.014,0xfad374)
      }
    }else{
      m.box(0,.533,.237,1,.185,.145,clay)
      m.box(0,.635,.237,1,.044,.165,ivory)
      for(let j=-1;j<=1;j++)m.box(j*.323,.542,.316,.168,.068,.018,aqua)
    }
  }
}
export function spanBridge(k,b,archHeight){
  const {m,sea}=k
  const len=max(b.w,b.d),span=len+.28,n=2*max(4,ceil(span*(sea?3.5:2.45)))
  const p=(i,z,y=0)=>[span*(i/n-.5),archHeight(i/n,len)+y,z]
  for(let i=0;i<n;i++){
    const c=m.color(sea?0xc18046:0xf0bd79),a=i+.014,d=i+.986
    const under=i=>sea?-.077:-.172-.841*(2*i/n-1)**4
    m.quad(p(a,-.46),p(a,.46),p(d,.46),p(d,-.46),c,11)
    m.quad(p(i,-.443,under(i)),p(i,.443,under(i)),p(i+1,.443,under(i+1)),p(i+1,-.443,under(i+1)),sea?beam:clay)
    for(const s of sides){
      const z=.433*s
      m.quad(p(i,z),p(i,z,under(i)),p(i+1,z,under(i+1)),p(i+1,z),m.color(sea?beam:0xd58042))
      m.beam(p(i,z,-.02),p(i+1,z,-.02),.034,sea?beam:ivory,4,.034,0,false)
      if(!sea){
        m.beam(p(i,z,under(i)+.019),p(i+1,z,under(i+1)+.019),.032,i%2?ivory:gold,4,.032,0,false)
        m.beam(p(i,z,.241),p(i+1,z,.241),.033,aqua,5,.033,0,false)
        m.beam(p(i,z,.069),p(i+1,z,.069),.056,ivory,4,.056,0,false)
        m.quad(p(i,.22*s,.005),p(i,.289*s,.005),p(i+1,.289*s,.005),p(i+1,.22*s,.005),i%2?ivory:aqua,11)
      }else for(const h of [.136,.273]){
        const dip=i=>h-.059*sin(i*PI/2)**2
        m.beam(p(i,z,dip(i)),p(i+1,z,dip(i+1)),.013,ivory,5,.013,0,false)
      }
      if(!(i%2)||!sea){
        const [x,y]=p(i,z)
        if(sea)m.post(x,y-.108,z,.037,.429,k.wood,7)
        else m.box(x,y+.163,z,.065,.312,.072,clay)
        m.box(x,y+.301,z,.081,.043,.083,sea?ivory:gold)
      }
    }
  }
  for(const s of sides)for(const a of sides){
    const x=s*(span/2-.069),z=a*.433
    k.post(x,-.462,z,.936,.081,sea?beam:clay)
    if(s===a){
      k.post(x,.466,z,.496,.036)
      m.box(x-s*.098,.96,z,.331,.047,.051,sea?blue:aqua)
      k.lamp(x-s*.205,.937,z,1.053)
    }
  }
}
function well(k){
  const {m,sea}=k
  const n=sea?12:8
  m.post(0,-.021,0,.481,.091,k.stone,n)
  m.post(0,.061,0,.36,.236,sea?0xd29d6b:0xe99555,n)
  m.fan(0,.302,0,.302,.302,0x198089,12,n)
  for(let j=0;j<n;j++){
    m.push(0,0,0,j*TAU/n)
    m.box(0,.311,.329,.716*sin(PI/n),.08,.097,j%2?ivory:k.trim)
    m.pop()
  }
  for(const s of sides)k.post(.357*s,.069,0,.762,.031)
  m.beam([-.414,.665,0],[.429,.665,0],.037,beam,8)
  m.beam([-.143,.666,0],[.133,.666,0],.056,gold,8)
  m.post(0,.469,.047,.009,.202,ivory,5)
  m.post(0,.363,.044,.067,.129,beam,8,.089)
  m.post(0,.472,.044,.094,.019,ivory,8)
  if(sea)k.gable(0,.819,0,.947,.683,.257,blue)
  else{
    k.arch(0,.332,0,.623,.592,clay,null,.146)
    k.dome(0,.87,0,.331,.211,aqua,10)
    k.jar(.238,.071,.325,.083)
  }
}
function lampStand(k){
  const {m,sea}=k
  m.post(0,-.025,0,.187,.177,k.stone,sea?8:6,.139)
  k.post(0,.137,0,1.007,.058,sea?blue:clay)
  for(const s of sides){
    const x=s*.236
    m.beam([0,.781,0],[x,1.131,0],.024,beam,5)
    m.beam([0,1.117,0],[x*1.46,1.182,0],.033,k.trim,6,.021)
    k.lamp(x*1.197,1.146,0,1.154)
  }
  if(sea){
    m.post(0,1.104,0,.117,.177,0xffe292,8,.11,6)
    m.post(0,1.279,0,.17,.168,blue,8,.018)
  }else k.dome(0,1.132,0,.127,.144,blue,8)
}
function wall(k){
  const {m,sea}=k
  if(sea){
    m.box(0,.177,0,1.005,.381,.16,ivory)
    for(let j=-3;j<=3;j++){
      m.box(j/7,.481,0,.107,.309,.077,j%2?blue:0x358891)
      m.post(j/7,.627,0,.079,.061,ivory,4,.007)
    }
    for(const h of [.352,.536])m.box(0,h,0,1.002,.042,.154,beam)
  }else{
    m.box(0,.341,0,1.002,.708,.192,0xe99658)
    m.box(0,.082,0,1.003,.173,.243,clay)
    m.box(0,.687,0,1.003,.063,.25,ivory)
    for(let i=0;i<3;i++)m.box((i-1)*.333,.792,0,.163,.157,.183,clay)
    for(const a of [0,PI]){
      m.push(0,0,0,a)
      k.frieze(0,.582,.098,1.002,.077)
      for(let i=0;i<3;i++)m.box((i-1)*.333,.358,.097,.048,.146,.023,ink)
      m.pop()
    }
  }
}
function gateway(k,t){
  const {m,sea}=k
  if(t==='moon'){
    m.box(0,.014,0,1,.052,.526,k.stone,11)
    if(sea){
      // A round ship's porthole stepped down to a level threshold.
      const p=(i,r,z)=>[r*cos(i*TAU/24),.461+r*sin(i*TAU/24),z]
      for(let j=-2;j<15;j++){
        for(const s of sides){
          m.quad(p(j,.378,.096*s),p(j+1,.378,.096*s),p(j+1,.501,.096*s),p(j,.501,.096*s),j%3?blue:ivory)
          m.beam(p(j,.471,.112*s),p(j+1,.471,.112*s),.015,gold,5,.015,0,false)
        }
        for(const r of [.378,.501])m.quad(p(j,r,.096),p(j+1,r,.096),p(j+1,r,-.096),p(j,r,-.096),aqua)
      }
      for(const s of sides)m.box(s*.381,.156,0,.181,.318,.214,ivory)
    }else{
      k.arch(0,.035,0,.693,.898,aqua,null,.201)
      for(const s of sides){
        m.box(.416*s,.441,0,.161,.847,.137,clay)
        m.box(.416*s,.865,0,.176,.08,.192,ivory)
        m.post(.416*s,.897,0,.078,.128,gold,6,.002)
      }
      m.box(0,1.022,0,.742,.088,.183,clay)
    }
    return
  }
  if(t==='corridor'){
    m.box(0,.009,0,2,.064,.731,k.stone,11)
    for(const s of sides){
      for(const u of [-.896,0,.896])k.post(u,.041,s*.331,.79,.047,sea?beam:clay)
      if(!sea)for(const u of [-.445,.445])k.arch(u,.041,s*.331,.749,.713,aqua,null,.084)
      k.rail(0,.04,.332*s,1.863,0,.17)
      k.lamp(s*.844,.772,.389,.807)
    }
    if(sea)k.gable(0,.811,0,1.989,.924,.271,blue)
    else{
      k.terrace(0,.822,0,1.941,.812)
      for(const s of sides)k.dome(s*.451,.879,0,.26,.153,aqua,10)
    }
    return
  }
  m.box(0,.019,0,3,.049,.736,k.stone,11)
  for(const s of sides)for(const f of [1,3]){
    const x=s*f*.373,h=f===1?1.383:1.048
    m.box(x,.127,0,.228,.234,.234,k.stone)
    k.post(x,.232,0,h-.221,.087,sea?beam:clay)
  }
  for(const j of [-1,0,1]){
    const h=j?1.024:1.372,x=.746*j
    m.box(x,h-.069,0,.808,.173,.191,sea?0x126474:clay)
    if(sea){
      k.gable(x,h,0,j?1.019:1.365,.71,j?.219:.384,j?blue:rose,!j)
      if(j)k.pennant(x+j*.332,h,0,.764,j<0?rose:aqua,.678)
    }else{
      k.arch(x,.039,0,.607,h-.241,aqua,null,.188)
      k.frieze(x,h-.079,.098,.724)
      k.terrace(x,h,0,j?.943:1.139,.532,true)
      if(!j)k.dome(0,h+.056,0,.326,.34,blue)
    }
    if(j)k.lamp(x,h-.084,.167)
  }
  k.sign(0,1.294,.142,sea?'听潮湾':'鸣沙泉',.564)
}
export function streetTree(m,sea,b){
  const n=sea?12:8,f=.25+.125*Math.floor((b.age??30)/5)
  const h=(['pine','ginkgo','bamboo'].includes(b.type)?1.892:1.548)*f
  m.post(0,-.028,0,.332,.116,sea?0xab7345:0xde8546,n,.376)
  m.fan(0,.092,0,.344,.344,sea?0x927049:0x915324,5,n)
  for(let i=0;i<n;i++){
    m.push(0,0,0,i*TAU/n)
    if(sea){
      m.box(0,.093,.344,.161,.056,.071,ivory)
      if(!(i%3))m.post(0,.041,.346,.036,.164,blue,7)
    }else m.box(0,.098,.327,.267,.082,.089,i%2?aqua:ivory)
    if(i%3===0)rosette(m,0,.099,.222,.117,sea?0x6ba439:0x7c9d6a,6)
    m.pop()
  }
  tree(m,0,.086,0,b.type,h)
}

export function streetscape(k,b,archHeight){
  const {m,sea}=k,t=b.type
  if(t==='bridge')spanBridge(k,b,archHeight)
  else if(t==='road'||t==='dirt')surface(m,sea,t==='dirt')
  else if(t==='levee')breakwater(m,sea)
  else if(t==='well')well(k)
  else if(t==='wall')wall(k)
  else if(t==='lantern')lampStand(k)
  else if(['gate','moon','corridor'].includes(t))gateway(k,t)
  else return false
  return true
}
