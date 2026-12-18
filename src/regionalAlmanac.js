import {brush} from './termBrush.js'
import {COAST,rainAmount,dustAmount} from './regions.js'

const {sin,cos,PI}=Math
const shore=[
  '春帆初挂，椰影拂沙。','轻舟过浅湾，云在水中央。','雾里钟声远，潮生白石边。',
  '双燕随风至，新芽满蔗田。','日照渔家屋，沙明一线金。','青山入海雨，渔网挂檐前。',
  '椰林留晚照，海色入窗青。','千畦添嫩绿，港口起轻帆。','晚风吹蕉叶，白浪到阶前。',
  '日长帆影短，潮入小渔村。','风翻白浪，灯照归舟。','椰子垂金，浓荫消暑。',
  '一棹穿秋水，归来满篓银。','山青海阔，风送远帆。','渔灯连塔影，星落万重波。',
  '蔗节堆新垄，秋风到海门。','凤梨香满巷，红瓦映斜阳。','一湾收落日，几处起炊烟。',
  '白鹭穿晴渚，冬潮送客舟。','云低天水近，晚渡有归人。','暖日明沙岸，椰林不知冬。',
  '夜半灯犹在，潮平月满舷。','藤下分新薯，门前理旧帆。','椰风拂岁尾，春信过南湾。'
]
const sands=[
  '春风过沙岭，泉水映青城。','驼铃穿远道，绿意到泉边。','晨光照土楼，檐下早开门。',
  '甘霖随云至，黄沙生翠芽。','泉边新叶密，枣树绿成行。','井上辘轳响，清流入瓜田。',
  '长日登高塔，遥看百里沙。','风过红岩，驼行如线。','新瓜眠叶底，古井泛微澜。',
  '金轮悬大漠，碧水绕长堤。','泉清鱼影动，帘卷纳凉风。','热浪浮金，长渠引玉。',
  '初秋收糜子，商旅过关城。','沙丘衔落日，远路伴驼铃。','风卷黄沙，闭门听鼓。',
  '榴花结红玉，枣穗照晴空。','满城瓜果熟，香透彩篷来。','夕照千重嶂，秋声到小楼。',
  '晴沙连远树，寒意入泉城。','旅人寻暖舍，一路认灯明。','夜冷星河近，泉声到枕边。',
  '月上穹庐，炉前话旧。','风歇驼铃远，长街灯渐明。','星移金塔外，泉畔又逢春。'
]
export const localVerse=(map,i)=>(map===COAST?shore:sands)[i]

// These calendar paintings share the 480 × 300 coordinate space of the
// original album. The image and the actual forecast use the same weather.
export function drawLocalTerm(c,i,map,weather){
  const {path,rect,ellipse,poly,line,gradient,rand}=brush(c,59*map+i)
  const sea=map===COAST,rain=rainAmount(weather),dust=dustAmount(weather)
  const storm=weather==='typhoon',mist=weather==='seaMist',hot=weather==='heatwave'
  const night=weather==='coldNight'||(!rain&&!dust&&[14,21].includes(i))
  const dusk=!night&&!rain&&!dust&&!mist&&[1,6,11,13,17,19,22].includes(i)
  const theme=i%6,autumn=i>=12&&i<18
  const ink=night?'#112535':sea?'#23404a':'#633527',cream='#ffedbd',gold='#e9a444',blue='#215766'
  const sky=night?['#0d1c37','#235175','#c2957f']:storm?['#162c41','#587681','#d8ddc5']:
    rain?['#476c80','#95c3bd','#faedc1']:dust?['#af5d37','#e29b5a','#f3bd71']:
    mist?['#87a8ad','#e0dabb','#e5debf']:dusk?['#955570','#f6975d','#ffe495']:
    sea?['#4095ac','#a9d9cd','#faebc0']:hot?['#d07740','#ffb149','#ffe298']:['#3e86a5','#b3d3c7','#f9d889']
  const at=(x,y,f,a,fn)=>{
    c.save();c.translate(x,y);c.rotate(a);c.scale(f,f);fn();c.restore()
  }
  const glow=(x,y,r,col)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
    ellipse(x,y,r,r,g)
  }
  const haze=(y,n,color)=>{
    for(let j=0;j<n;j++)ellipse(rand()*480,y+rand()*24,17+rand()*117,.51+rand()*4,color,-.03)
  }
  const sun=theme===0||theme===3?321:117,y=dusk?94:54+rand()*34
  rect(0,0,480,300,gradient(0,164,...sky))
  if(night)for(let j=0;j<175;j++)ellipse(rand()*480,rand()*153,.32+rand(),.24+rand(),'#ffefc7ad')
  if(!storm){
    glow(sun,y,108,night?'#b6d3e449':'#fff0a376')
    ellipse(sun,y,hot?37:24,hot?37:24,mist||rain||dust?'#ffde9866':cream)
    if(night)ellipse(sun-9,y-6,22,22,'#214a67')
  }
  haze(32+rand()*33,rain?45:18,night?'#eae7e208':'#fffad125')
  for(let j=0;j<4;j++){
    const high=29+rand()*37,baseline=136+j*8
    const edge=[]
    for(let u=-10;u<=500;u+=7){
      const x=u*.012+17*rand()*.026+j+1.97*i
      const top=high*(.51+.41*sin(x)+.12*cos(x*4.78)+.112*rand())
      edge.push([u,baseline-top*(1-.104*j)])
    }
    const col=(night?['#866974','#655470','#394556','#273646']:sea?
      ['#8dafa5','#738f89','#478180','#326667']:['#d38b57','#c97845','#a95237','#8b4531'])[j]
    poly([...edge,[495,183],[-4,183]],gradient(baseline-high,baseline,col,col+'a8'))
    line(edge,night?'#cdc1b030':'#ffdd9d4d',.86)
  }
  function palm(x,y,h,lean=0,dates=!sea){
    at(x,y,h/100,lean,()=>{
      path('M-4 0Q-12 -58 10 -94Q-3 -57 5 0Z',night?'#16283b':'#744127',ink,1)
      for(let j=1;j<12;j++)line([[-5+j*j*.109,-j*7],[2+j*j*.091,-j*7-2]],'#e6af683d',1.6)
      for(let j=0;j<13;j++){
        at(8,-91,rand()*.38+.68,j*.342-.43-(storm?.483:0),()=>{
          const col=night?ink:['#255348','#347258','#466c3a','#709345'][j%4]
          const p=t=>[58*t,-36*sin(1.98*t)+28*t*t]
          for(let k=0;k<9;k++){
            const [u,v]=p(k/9)
            const [r,w]=p((k+1)/9)
            const d=11*sin((k+.5)/9*PI)
            poly([[u,v],[r+1,w],[r+5,w+d],[u+1,v+4]],col)
            poly([[u,v],[r,w],[r-2,w-.45*d]],col)
          }
          path('M0 0Q22 -47 58 -5',null,col,2.27)
        })
      }
      for(let j=0;j<4;j++){
        const xx=j*5+2
        if(dates)for(let r=0;r<10;r++)ellipse(xx+rand()*6,-85+r*1.46,2.5,3,r%2?'#9e3222':gold)
        else ellipse(xx,-88+rand()*9,5.2,6.3,j%2?'#88a34a':'#d5a937')
      }
    })
  }
  function house(x,y,f,roof=blue){
    at(x,y,f,0,()=>{
      rect(-22,-25,44,25,night?'#2a4050':sea?'#f9db96':'#d89054')
      rect(11,-25,11,25,night?ink:'#9a5934')
      if(sea){
        path('M-30 -24L-18 -39H15L28 -24Q0 -27 -30 -24Z',roof,ink,1.13)
        for(let j=0;j<9;j++)line([[-19+4*j,-39],[-27+6*j,-25]],'#ffe49c87',.7)
      }else{
        rect(-23,-27,46,3,cream)
        for(let j=0;j<7;j++)rect(j*6.72-22,-30,4,4,'#da8a4d')
        path('M-18 -29Q-20 -41 -6 -48Q8 -41 6 -29Z',roof,ink,.7)
        path('M-16 -31Q-15 -42 -6 -48Q-13 -40 -12 -31Z','#87bbb6')
        line([[-6,-48],[-6,-55]],gold,1.3)
      }
      for(let a=-16;a<19;a+=11)rect(a,-18,4,8,night?'#ffbb50':ink)
      rect(-6,-13,8,13,night?'#ffc75a':ink)
    })
  }
  function tower(x,y,f){
    at(x,y,f,0,()=>{
      path('M-16 0L-8 -73L9 -73L16 0Z',night?'#1a3840':sea?cream:'#ffc270',ink,1.1)
      for(let j=0;j<3;j++){
        const w=14-2*j,v=-(j+1)*19
        rect(-w,v,w*2,sea?9:3,sea?'#ba4831':blue)
        rect(-2,v-7,4,6,ink)
      }
      rect(-14,-75,28,6,ink)
      rect(-10,-93,20,18,sea?'#ecad4d':'#945127')
      for(const x of [-8,0,8])rect(x-1,-92,2,18,ink)
      path(sea?'M-15 -92L0 -105L15 -92Z':'M-14 -92Q-15 -105 0 -112Q15 -105 14 -92Z',blue,ink,1.4)
      line([[0,-103],[0,-120]],ink,1.4)
      if(sea){
        glow(0,-82,30,'#ffd574a2')
        if(rain||night||mist)poly([[4,-84],[232,-112],[224,-66]],'#ffffcb39')
      }else ellipse(0,-118,2.4,3,gold)
    })
  }
  function boat(x,y,f){
    at(x,y,f,storm?-.144:-.028,()=>{
      path('M-38 -10Q-13 -3 41 -11L28 0Q10 5 -23 0Z',ink,ink,1.1)
      path('M-29 -6Q5 0 34 -8',null,gold,1.2)
      line([[1,-4],[1,-84]],ink,2.3)
      if(!storm){
        path('M-2 -78Q-35 -49 -31 -14L-2 -10ZM5 -59Q24 -33 28 -14L6 -11Z',night?'#dea459':cream,ink,1)
        for(let j=0;j<5;j++)line([[-13-j*4,-65+11*j],[-2,-71+j*13]],'#bd7632',.83)
      }
      path('M2 -84L27 -79L2 -76Z','#cb452b')
      if(night)glow(-12,-13,18,'#ffc052bc')
    })
  }
  function caravan(x,y,f){
    for(let j=0;j<5;j++)at(x+40*f*j,y+5*sin(j*.7)*f,f*(1-.065*j),.012*j,()=>{
      ellipse(2,0,21,2.5,'#78472458')
      path('M-16 -20Q-18 -25 -11 -25Q-6 -38 0 -25Q7 -33 10 -23L15 -22L18 -35L23 -35L26 -32L22 -30L20 -32L17 -18L10 -14L13 0H10L4 -14H-7L-12 0H-15L-12 -13Z',ink)
      line([[-11,-14],[-5,-1],[-2,0]],ink,1.7)
      line([[7,-15],[3,0],[6,0]],ink,1.6)
      rect(-9,-24,15,7,j%2?'#913421':blue)
      rect(-8,-21,13,1.4,gold)
      ellipse(0,-35,3.2,3.4,ink)
      line([[-2,-25],[0,-32],[6,-29],[10,-32]],ink,3)
      if(j<4)path('M24 -33Q25 -17 29 -23',null,ink,1.1)
    })
  }
  function water(top,x=0,w=480){
    rect(x,top,w,301-top,gradient(top,300,...(night?['#694e57','#17414b','#112837']:dusk?['#ffcd76','#b47364','#255865']:storm?['#42757c','#1a465e','#1a3e47']:['#75c4b8','#258e9b','#0e5568'])))
    for(let j=0;j<278;j++){
      const u=x+rand()*w,v=top+rand()*(300-top),a=3+rand()**2*36
      line([[u,v],[u+a,v+rand()*1.3]],rand()>.255?'#fff3b642':'#233f5973',.56+rand())
    }
    if(!storm)for(let j=0;j<67;j++){
      const v=rand(),u=sun+(rand()-.5)*(36+68*v)
      line([[u,top+v*134],[u+rand()*23,top+v*134]],dusk||night?'#ffc56d99':'#fffada94',.53+rand()*1.3)
    }
  }
  if(sea){
    water(151)
    const reverse=[1,4,5,7,8,11,13,14,17,19,22].includes(i)
    const village=[0,2,4,6,8,10,13,16,18,19,21,23].includes(i)
    c.save()
    if(reverse){c.translate(480,0);c.scale(-1,1)}
    if(village){
      path('M-7 101Q77 66 116 121L209 156L306 179L-8 182Z',gradient(91,182,night?'#1c3247':'#3b725e',night?'#243f48':'#b1aa59'))
      for(let j=0;j<10;j++)house(14+j*24,161+rand()*7,.5+rand()*.421,j%3?blue:'#c95430')
      tower(97+rand()*75,158,theme===0?1.164:.863)
      palm(47,172,75,.05)
      path('M-8 172Q109 160 293 177Q156 196 -9 193Z',night?'#535b58':'#f1c27d')
      path('M-8 192Q123 194 280 179',null,cream,2)
    }else{
      for(let j=0;j<6;j++)boat(49+j*72,161+rand()*17,.216+.168*rand())
    }
    for(let j=0;j<2;j++)boat((village?312:156)+rand()*26+j*102,226+27*sin(j+theme),.982-j*.479)
    if(storm){
      for(let j=0;j<7;j++)at(-48+j*84,242+rand()*62,rand()+1,0,()=>{
        path('M-42 0Q-3 -22 14 -28Q44 -37 48 -16Q20 -32 24 2Z','#25657a')
        path('M-16 -12Q27 -47 48 -16Q30 -29 21 -17Q23 -28 -16 -12Z',cream)
      })
    }else{
      path('M-5 189C30 209 52 212 72 232Q142 252 257 267Q404 275 500 248V320H-7Z',gradient(190,302,night?'#595655':'#e3ac6d',night?'#1c3043':'#ffda84'))
      path('M-6 184Q52 203 75 227C159 251 300 285 486 247',null,'#fff7debf',3.4)
    }
    if(theme===3||theme===5||!village){
      palm(31,266,177,.127,false);palm(74,251,103,.285,false)
    }
    c.restore()
    if(!storm)for(let j=0;j<7;j++)at(197+rand()*154,34+rand()*56,rand()*.85+.46,-.31+rand()*.6,()=>{
      path('M-11 -5Q-3 -6 0 1Q3 -6 13 -4',null,night?cream:ink,1.42)
    })
  }else{
    for(let j=0;j<6;j++){
      const y=137+28*j,points=[]
      for(let x=-5;x<495;x+=5)points.push([x,y+18*sin(x*.021+1.7*j+i)+5*cos(x*.04+i)])
      const shade=night?['#875866','#5f4554','#243148']:j%2?['#e08345','#c56437','#713421']:['#ffdb87','#efa352','#bf5831']
      poly([...points,[495,302],[-6,302]],gradient(y-18,y+61,...shade))
      line(points,'#fff2b454',1.18)
    }
    const oasis=[0,3,4,5,8,9,10,12,15,17,18,20,23].includes(i)
    const city=[0,2,4,6,10,12,14,16,17,19,20,22].includes(i)
    const offset=i%2?-32:119
    if(city){
      for(let j=0;j<13;j++)house(offset+j*27,160+rand()*17,.656+rand()*.664,j%4?blue:'#d58b39')
      tower(offset+71,153,.84);tower(offset+247,168,1.063)
      for(let j=0;j<6;j++)palm(offset+38+rand()*223,174,28+rand()*31,.164)
    }
    if(oasis){
      c.save();c.beginPath()
      c.moveTo(-6,197);c.bezierCurveTo(68,215,154,155,327,194)
      c.bezierCurveTo(382,201,430,181,490,184);c.lineTo(490,231)
      c.bezierCurveTo(287,268,155,207,64,241);c.lineTo(-6,227);c.closePath();c.clip()
      water(170);c.restore()
      for(let k=0;k<6;k++)palm(78+rand()*197,182+sin(k)*4,39+rand()*46,.25*rand())
      palm(411,244,167,-.191);palm(457,246,118,-.139)
      if(theme%2)caravan(-41,286,.947)
    }else{
      caravan(40+rand()*74,231+rand()*27,1.391)
      for(let j=0;j<171;j++){
        const u=rand()*473,v=234+rand()*65
        line([[u,v],[u+rand()*14,v-1.43]],rand()>.48?'#eebb5d88':'#7b483052',.73)
      }
    }
  }
  // Foreground plants follow the local harvest. The storm layer always
  // crosses the foreground so the forecast remains readable at icon size.
  if((theme===3||theme===5||theme===2)&&!storm){
    for(let j=0;j<3;j++)at(63+j*31,313,1.13+rand()*.774,-.36+rand()*.76,()=>{
      for(let k=-3;k<=3;k++){
        const l=.7+rand()*.5
        at(0,-16,l,k*.35,()=>{
          path('M0 0Q-13 -27 -8 -53Q1 -31 0 0',night?ink:k%2?'#395a31':'#719242','#314a33',.56)
        })
      }
      if(sea&&i<18){
        ellipse(0,-43,10,16,autumn?'#d88929':'#d8a640',-.053,ink,1.1)
        for(let k=0;k<5;k++)line([[-8,-49+k*4],[1,-46+k*4],[8,-51+k*4]],'#915039',.99)
        for(let k=-2;k<=2;k++)poly([[0,-55],[k*5,-71+Math.abs(k)*3],[k*3-2,-54]],'#497138')
      }else if(!sea&&autumn){
        ellipse(0,-49,12,12,'#bd3225',0,ink,.75)
        path('M-4 -59L-5 -65L0 -62L4 -66L4 -58Z','#bf4b2c')
        ellipse(-4,-54,3,2,'#f9a065')
      }
    })
  }
  if(mist)for(let j=0;j<9;j++)haze(64+j*17,24,'#efe8d02d')
  if(dust){
    rect(0,0,480,300,dust>.5?'#df894447':'#de95452e')
    for(let j=0;j<270*dust;j++)at(rand()*500-14,rand()*300,.356+rand(),-.113,()=>{
      path('M0 1Q29 -6 67 1T139 -6',null,'#ffdfa755',.46+rand()*1.48)
    })
  }
  if(rain){
    rect(0,0,480,300,storm?'#0b34475e':'#508e9224')
    for(let j=0;j<296*rain;j++){
      const x=rand()*526,y=rand()*300,a=.262+rand()
      line([[x,y],[x-(storm?19:5)*a,y+17*a]],'#f3f3e373',.36+rand()*.86)
    }
  }
  for(let j=0;j<1750;j++)rect(rand()*480,rand()*300,rand()*2,.84,j%2?'#fffac611':'#5f382e13')
}
