import {brush} from './termBrush.js'

// Each panel is composed at 480 × 300. All motifs use the same seed on the card and on its detail view.
export function warmScene(c,i){
  const {poly,path,line,ellipse,rect,gradient,rand}=brush(c,i)
  const {PI,sin,cos}=Math
  function at(x,y,r,s,draw){
    c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);draw();c.restore()
  }
  function sky(...colors){rect(0,0,480,300,gradient(0,300,...colors))}
  function sun(x,y,r,color){
    for(let j=3;j;j--)ellipse(x,y,r*(1+j*.2),r*(1+j*.2),'#fffac629')
    ellipse(x,y,r,r,color)
  }
  function water(top,base,color='#fffad66b'){
    rect(0,top,480,300-top,base)
    for(let j=0;j<95;j++)ellipse(rand()*480,top+rand()*(300-top),2+rand()*18,.35+rand(),color)
  }
  function haze(y,n=20){
    for(let j=0;j<n;j++)ellipse(rand()*480,y+(rand()-.5)*28,20+rand()*94,1+rand()*4,'#fffde839')
  }
  function rain(n){
    for(let j=0;j<n;j++){
      const x=rand()*520,y=rand()*330-30
      line([[x,y],[x-7,y+22]],'#f7fff87a',.4+rand())
      if(y>224&&j%3===0)ellipse(x-7,y+22,rand()*12+3,2,null,0,'#effffd96',1)
    }
  }
  function swallow(x,y,r,s,color='#263141'){
    at(x,y,r,s,()=>{
      path('M-10 -4Q-7 -27 19 -44L10 -24L5 -8Q15 -12 25 -2L34 0L21 4Q19 9 5 11Q6 30 29 42Q-5 36 -14 9L-41 20L-22 4L-45 -7Z',color)
      path('M19 4Q9 12 -13 5Q-9 10 -2 11L-2 9Q7 15 19 4','#fff4d5')
      ellipse(17,-3,1.5,1.5,'#fff7df')
    })
  }
  function leaf(x,y,r,s,color,vein='#d4e78e88'){
    at(x,y,r,s,()=>{
      path('M0 0Q9 -23 48 -6Q21 11 0 0',color)
      path('M1 0Q19 -7 45 -6',null,vein,1.4)
    })
  }
  function willow(x,y,s){
    at(x,y,0,s,()=>{
      path('M0 0Q38 42 27 118T54 255',null,'#426456',2)
      for(let k=0;k<17;k++){
        const t=k/17
        const u=26*(1-(1-t)**5)+23*t**8
        const v=17+k*13
        path('M'+u+' '+v+'q'+(k%2?'-22 13 -12 35q2 -17 12 -35':'20 5 26 31q-9 -13 -26 -31'),k%3?'#6e9959':'#93b760')
      }
    })
  }
  function sprig(x,y,r,s,col,core){
    at(x,y,r,s,()=>{
      for(let k=0;k<5;k++)at(0,0,k*PI*.4,1,()=>{
        path('M0 0C-21 -10 -13 -32 -1 -26C14 -33 22 -10 0 0',col,'#fffbd652',.9)
        path('M0 0L-5 -15L0 -7L4 -19L4 -3',core+'77')
      })
      ellipse(0,0,6,6,core)
      for(let k=0;k<10;k++){
        const u=cos(k*.628)*11,v=sin(k*.628)*11
        line([[0,0],[u,v]],'#ffe697',.9);ellipse(u,v,1.6,1.6,'#fff1a2')
      }
    })
  }
  function pagoda(x,y,s,n){
    at(x,y,0,s,()=>{
      rect(-12,-n*21,24,n*21,'#904734')
      rect(-9,-n*21,17,n*21,'#f2c77e')
      for(let j=0;j<n;j++){
        const v=-j*21,w=31-j*2
        for(let a=-1;a<2;a++)rect(a*7-2,v-14,4,14,'#563f36')
        path('M-'+w+' '+(v-25)+'q8 10 '+w+' -4q'+(w-8)+' 14 '+w+' 4q-5 12 -'+w+' 10q-'+(w-5)+' 2 -'+w+' -10','#234548')
        line([[-w,v-24],[-w+6,v-20],[w-6,v-20],[w,v-24]],'#e2a055',1.8)
      }
      poly([[-18,-n*21-2],[0,-n*21-23],[18,-n*21-2]],'#234548')
      line([[0,-n*21-42],[0,-n*21-14]],'#3a4641',3)
      ellipse(0,-n*21-36,3,4,'#c38030')
    })
  }
  function dew(x,y,r){
    ellipse(x,y+2,r+1,r,'#1d424866')
    ellipse(x,y,r,r,'#defff683',0,'#fcfffc99',1)
    ellipse(x-r*.3,y-r*.46,r*.35,r*.18,'#fffdeb',-.45)
    ellipse(x+r*.26,y+r*.4,r*.35,r*.14,'#c9fffd',-.62)
  }
  function bluff(x,y,r,ink){
    for(let k=0;k<45;k++){
      const u=x+(rand()-.5)*r*1.8,v=y+rand()*r*.23-Math.sqrt(Math.max(0,r*r-(u-x)**2))*.48
      ellipse(u,v,r*.15,r*(.15+rand()*.16),ink)
    }
    ellipse(x,y,r,.36*r,ink)
  }

  // 立春 · 红梅双燕
  function spring(){
    sky('#eba082','#ffebc9','#fad0a9')
    sun(333,82,45,'#fcf1bd')
    path('M0 178Q80 92 131 148T204 149T280 168Q329 121 383 158L480 113V300H0Z',gradient(136,199,'#a2757e','#f5d5ad'))
    path('M0 173Q61 113 111 180Q157 190 197 209Q232 190 270 190Q317 165 349 190Q437 131 480 181V286H0Z',gradient(169,226,'#755668','#ffddb4'))
    water(220,gradient(220,300,'#ffdda4','#ae7182'))
    haze(213)
    for(let j=0;j<20;j++)ellipse(333+(rand()-.5)*42,223+j*4,rand()*30,1,'#fffccc')
    path('M-22 304L55 166L129 123L179 47L215 11L184 52L163 104L215 87L266 103L217 93L151 118L130 148L105 157L64 198L25 305Z','#492739')
    path('M15 250L105 205L172 191L227 147L180 195L201 211L272 207L321 178L274 212L192 220L163 208L103 222L60 256L26 300H0Z','#4e293e')
    for(const [x,y,r] of [[61,194,-2.1],[111,156,-1.73],[173,67,-2.4],[153,209,.87],[266,209,.08],[109,209,1.64],[251,102,-.57]]){
      at(x,y,r,1,()=>path('M0 -6L42 -13L56 -48L48 -11L93 -3L115 15L89 -1L24 -3L0 8','#582938'))
    }
    for(const [x,y,s] of [[169,49,.73],[244,96,.8],[112,129,1.24],[38,106,.87],[22,229,1.31],[128,211,.98],[216,170,.73],[266,212,1],[317,186,.72],[172,268,.68],[388,266,.75]]){
      for(let k=0;k<6;k++)ellipse(x+(rand()-.5)*78*s,y+(rand()-.5)*75*s,6*s,9*s,k%2?'#c62f47':'#ef6b6e',rand()*3)
      sprig(x-24*s,y+19*s,rand(),s*.79,'#ff937e','#b92d47')
      sprig(x,y,rand(),s,'#de3b53','#8d2136')
    }
    for(let j=0;j<27;j++)ellipse(rand()*480,rand()*300,3,6,'#f65c6dba',rand()*6)
    swallow(347,105,-.48,1.12);swallow(419,68,.06,.57)
  }

  // 雨水 · 江南红伞
  function drizzle(){
    sky('#7aa9ab','#cfe2d7','#b3cabe')
    path('M0 104Q87 48 172 79T304 90T480 46V223H0Z',gradient(60,159,'#649394','#c5d9cd'))
    for(const [x,y,a] of [[149,116,.69],[85,99,.97],[9,74,1.17],[391,115,.86],[455,87,1.23]])at(x,y,0,a,()=>{
      rect(-55,0,112,119,'#f5f0d7')
      rect(-55,0,32,119,'#acc4bd')
      path('M-76 3Q-34 4 0 -39Q29 0 77 2Q48 15 -76 9','#204752')
      for(let j=-6;j<=6;j++)line([[j*7,-26+Math.abs(j)*4],[j*10,7]],'#65858a',2)
      for(let k=-1;k<2;k++){
        rect(11+22*k,29,14,27,'#325760')
        rect(14+22*k,31,4,22,'#e8bb73')
      }
      rect(-18,67,33,53,'#774339')
      ellipse(29,73,8,12,'#d84b32')
    })
    water(203,gradient(203,300,'#8db2a8','#306774'))
    path('M0 210Q248 52 480 210V241H349C314 139 171 136 136 241H0Z','#355865')
    path('M0 200Q245 24 480 201V220Q371 166 323 191Q246 119 161 192Q88 172 0 225Z','#6d8a85')
    path('M0 199Q245 24 480 201M147 224C178 119 312 119 340 224',null,'#d3d7be',7)
    for(let k=-9;k<=9;k++){
      const y=110+k*k*.97,x=243+k*25
      rect(x-3,y-21,6,23,'#426267')
      ellipse(x,y-22,5,5,'#d5d8c8')
    }
    path('M10 174Q245 9 480 176',null,'#375258',4)
    path('M224 63L221 91L211 111L245 111L234 72Z','#943834')
    path('M229 67L236 112L247 111L236 70Z','#e05b3a')
    line([[225,95],[233,51]],'#644934',3)
    at(230,59,.12,1,()=>{
      path('M-55 2Q-30 -27 0 -29Q30 -26 55 2Q-4 -5 -55 2','#f84631')
      for(let k=-3;k<=3;k++)line([[0,-29],[k*16,0]],'#ffb95f',1.3)
      ellipse(0,2,55,4,'#9a3127')
    })
    for(let j=0;j<24;j++)ellipse(230+rand()*30,213+rand()*89,rand()*23,1.2,'#ffc58070')
    for(let j=0;j<9;j++)willow(290+j*22,-51,.48+rand()*.75)
    rain(130)
  }

  // 惊蛰 · 春雷
  function thunder(){
    sky('#22304c','#788bb0','#b1ca6c')
    for(let j=0;j<40;j++)ellipse(rand()*480,rand()*63-31,rand()*82+36,48,rand()<.6?'#273452':'#3e5473')
    const bolt='M335 -18L237 103L290 87L199 206L339 60L280 73L371 -15'
    path(bolt,'#e1e9ff', '#d5e1ff26',26)
    path(bolt,'#ffffde','#d6fcff59',7)
    line([[264,86],[190,111],[171,105],[121,144]],'#d6faff',2)
    line([[280,142],[343,108],[393,127],[480,49]],'#c3edff',1.8)
    path('M0 228L132 139L180 190L227 166L280 210L401 128L480 168V300H0Z','#39596a')
    water(212,gradient(212,300,'#7ba394','#1c5660'))
    rain(76)
    ellipse(247,255,172,43,'#143e46')
    ellipse(244,248,168,39,'#689b51')
    for(let k=0;k<14;k++)line([[240,245],[240+161*cos(k*.45),245+37*sin(k*.45)]],'#93b84f',2)
    at(229,200,0,1,()=>{
      for(const j of [-1,1]){
        ellipse(j*52,25,29,39,'#295339',j*.55)
        ellipse(j*58,48,34,8,'#56953d')
      }
      ellipse(0,12,60,47,'#86bc4b')
      ellipse(0,17,46,40,'#f5e198')
      ellipse(0,-12,69,33,'#7eb348')
      path('M-59 -3Q-5 5 60 -4Q9 36 -59 -3','#ebdc8c')
      path('M-58 -5Q0 10 58 -5',null,'#415133',3)
      for(const j of [-1,1]){
        ellipse(j*42,-33,22,23,'#8fbe50')
        ellipse(j*43,-34,16,16,'#f3d776')
        ellipse(j*42,-35,12,12,'#172938')
        ellipse(j*39,-41,4,4,'#fffdec')
        ellipse(j*29,34,10,28,'#64983f',-j*.23)
        for(let k=-1;k<=1;k++)ellipse(j*35+k*8,60,6,4,'#aac354')
        ellipse(j*9,-13,2,2,'#325639')
      }
    })
    for(let j=0;j<11;j++){
      const x=j<6?rand()*114:480-rand()*100
      const y=rand()*190+108
      path('M'+x+' '+y+'q-34 83 8 230',null,'#385d48',6)
      leaf(x,y+42,rand()*2-1,1.3,'#74a344')
      sprig(x,y,rand(),.6+rand()*.52,'#f5c336','#db6a24')
    }
  }

  // 春分 · 纸鸢
  function kite(){
    sky('#4aa6b2','#b3e5d4','#fff1ae')
    for(const [x,y,s] of [[20,61,1.1],[357,129,.83],[165,147,.5]])at(x,y,0,s,()=>{
      path('M-70 14Q-76 -11 -37 -14C-14 -64 48 -45 43 -15Q85 -30 95 1L147 12Z','#fff7dd')
      path('M3 -10C14 -30 38 -8 19 -1Q-10 1 5 -22Q25 -45 52 -12Q70 -14 84 3L137 9',null,'#e0e1bb',3)
    })
    path('M0 195Q100 132 194 181T362 178T480 143V300H0Z','#65a67c')
    path('M0 173Q84 159 257 210Q418 179 480 188V300H0Z','#8fac45')
    path('M0 178Q131 184 224 216Q394 184 480 200V300H0Z','#fbcc3e')
    for(let j=-6;j<=6;j++)line([[210+j*34,211-Math.abs(j)*3],[210+j*89,300]],'#91a13b',4)
    for(let j=0;j<310;j++)ellipse(rand()*480,194+rand()*112,rand()*5+.5,rand()*4,'#fff29aa1')
    path('M-12 256Q118 167 189 156T302 75',null,'#fffce1',2)
    path('M32 247C192 98 152 202 275 115Q172 222 153 147Q95 128 32 247','#dc4140')
    path('M164 201Q210 127 262 118Q205 154 164 201','#ff9e28')
    at(292,81,.56,1,()=>{
      path('M0 -72L98 -7L0 79L-98 -7Z','#f44738','#793530',3)
      path('M0 -72L49 -38L0 -5L-49 -38Z M0 -5L50 35L0 77L-50 35Z','#ffe49d')
      path('M-88 -6Q-24 -65 -1 -7Q-29 28 -64 15ZM88 -6Q24 -65 1 -7Q29 28 64 15Z','#244456','#ffc654',3)
      for(const x of [-41,41]){
        for(const [r,col] of [[21,'#fff4c3'],[15,'#24979c'],[10,'#24354d']])ellipse(x,-11,r,r,col)
        ellipse(x-3,-15,4,4,'#fff8cc')
        poly([[x,32],[0,6],[0,65]],'#ee4c2a')
      }
      poly([[-12,-8],[0,20],[12,-8]],'#ffbe25')
    })
    for(let j=0;j<14;j++){
      const x=rand()*480,y=250+rand()*60
      line([[x,y],[x-18,310]],'#538451',3)
      sprig(x,y,rand(),rand()*.5+.4,'#ffe253','#eb972e')
    }
  }

  // 清明 · 柳岸过舟
  function river(){
    sky('#d2dfc4','#e8edde','#9ab899')
    sun(208,81,29,'#fff4c4')
    path('M0 154L79 88L153 143L196 118L232 149L292 71L325 92L377 38L404 84L479 5L487 188H0Z',gradient(60,170,'#80afa0','#e7ecda'))
    path('M0 37Q64 123 117 128L171 185L0 231ZM480 89Q448 109 426 105Q360 128 309 177L282 203H480Z',gradient(97,202,'#558c83','#d3e1c8'))
    water(190,gradient(192,300,'#dee6ca','#59988a'))
    haze(156)
    pagoda(351,174,.81,5)
    path('M480 126Q422 166 381 159Q337 144 258 208H480Z','#315c53')
    for(let j=0;j<16;j++)bluff(294+j*13,176+14*cos(j*.67),16+rand()*21,j%3?'#386354':'#598453')
    haze(206,14)
    path('M1 218Q59 185 118 209Q138 210 176 222L0 231','#426b58')
    for(let k=0;k<10;k++)willow(k*19-43,-55-rand()*67,.6+rand()*.69)
    for(let j=0;j<4;j++)swallow(123+j*34,83+j*13,.2,.24,'#365157')
    at(212,253,-.03,1,()=>{
      path('M-83 -12Q-20 2 81 -10L60 6H-56Z','#643e34')
      path('M-65 -10Q-56 -42 -33 -42L-4 -42Q11 -33 11 -5Z','#c78943')
      for(let k=0;k<5;k++)path('M'+(8-k*11)+' -6q0 -29 -14 -35',null,'#826338',2)
      ellipse(-5,-23,13,18,'#3c4037')
      poly([[22,-4],[35,-35],[45,-36],[55,-4]],'#963925')
      poly([[21,-33],[38,-46],[58,-33]],'#f8bf69')
      line([[34,-29],[66,-18],[97,18]],'#5c4737',3)
      line([[5,7],[112,7]],'#ffefb2',2)
    })
    for(let k=0;k<31;k++)ellipse(138+rand()*144,261+rand()*16,rand()*24,1.2,'#5c514470')
    for(let k=0;k<9;k++)leaf(480,300,3.4+rand()*.9,1+rand()*2,'#275849')
  }

  // 谷雨 · 雨前新茶
  function teaRain(){
    sky('#abc7be','#e8e9d3','#fff4d3','#b2c3a3')
    // Fold the ridges into successive layers of wet mist.
    for(let j=0;j<4;j++){
      const y=76+j*24,points=[[0,275]]
      for(let x=0;x<=480;x+=2){
        const v=y+19*sin(x/63+j*1.7)+11*sin(x/29+.6*j)+3*sin(x/11)+rand()*2
        points.push([x,v])
      }
      points.push([480,275])
      poly(points,gradient(y-36,y+29,['#76a39899','#699b8fa8','#548a80ce','#427a73'][j],'#e6ead6'))
      haze(y+23,12)
    }
    path('M-2 102Q53 89 89 135T217 177L0 237Z',gradient(85,187,'#3a7065','#9bb299'))
    path('M480 92Q429 132 391 131T307 179H480Z',gradient(104,190,'#377269','#aec5a5'))
    for(let i=0;i<43;i++){
      const x=rand()*475,y=175-48*(x/475)**4+rand()*12
      const h=4+rand()*20
      line([[x,y],[x+1,y-h]],'#385548',.9)
      for(let k=0;k<12;k++)ellipse(x+(rand()-.5)*10,y-h+rand()*h*.64,2+rand()*2,2.7,'#305d4d35')
    }
    haze(165,14)
    path('M97 207Q164 201 230 174Q292 158 375 171L421 209L97 228Z',gradient(162,204,'#97ab83','#74967c'))
    // White walls, wet slate and two fine columns of kitchen smoke.
    for(const [x,y,w] of [[306,149,38],[272,162,32],[331,157,47],[368,164,31],[305,169,34]]){
      at(x,y,0,w/40,()=>{
        rect(-18,0,36,15,'#fff8dc')
        poly([[-18,0],[-7,-9],[1,0],[1,15],[-18,15]],'#c9ceaf')
        path('M-23 1L-9 -10L15 -10Q15 -5 25 1L0 2L-9 -7L-16 1Z','#264f4a')
        line([[-9,-10],[14,-10],[17,-12]],'#385551',1.2)
        rect(-11,6,4,9,'#5b5642')
        for(let j=0;j<3;j++)rect(j*5+4,5,2.6,4,'#596455')
      })
    }
    path('M306 141Q311 128 293 119T265 94',null,'#fffdf4a6',1.8)
    path('M352 150Q364 135 350 132T325 113',null,'#fffdf480',1.1)
    for(let k=0;k<17;k++){
      const x=226+k*9
      bluff(x,179+sin(k*.43)*5,4+rand()*8,k%3?'#567c5c':'#729458')
    }
    path('M0 176Q201 232 480 136V302H0Z',gradient(150,260,'#779463','#224e44'))
    // Curved rows of tea follow the slopes; the light only catches the new tips.
    for(let row=0;row<8;row++){
      const edge=x=>182+row*14+sin(x/103+row*.36)*16+cos(x/287)*17+row*row*.33
      const pts=[]
      for(let x=-3;x<=483;x+=3)pts.push([x,edge(x)])
      const y=edge(220)
      poly([...pts,[483,314],[-3,314]],gradient(y-20,y+27,'#789657','#285344'))
      line(pts,'#b8c47b',1+row*.27)
      for(let j=0;j<260;j++){
        const x=rand()*480,v=edge(x)+rand()*(row+5)-3
        ellipse(x,v,1+rand()*(row*.6+2),.6+rand()*1.5,rand()<.38?'#c3cd7cbb':'#7fa04aba',-.52+rand())
      }
    }
    for(let n=0;n<135;n++){
      const x=rand()*489,y=rand()*305-25
      line([[x,y],[x-6,y+16+rand()*14]],'#f9fff780',.46+rand()*.48)
    }
    // A single wet tea shoot against the open sky.
    path('M-9 214Q18 169 54 137T121 79Q147 60 177 29',null,'#455e37',4)
    for(const [x,y,r,s,a,b] of [[23,170,-1.84,2.14,'#174938','#4e7c47'],[44,144,.26,2.05,'#194b40','#59854c'],[77,119,-1.82,1.8,'#25624a','#90ac55'],[108,89,.22,1.97,'#2d6441','#84a54a'],[128,75,-1.55,1.34,'#4f8042','#b4c75d'],[147,59,-.19,1.35,'#53883f','#c6d478'],[159,48,-.74,.87,'#789c44','#cbd87a']]){
      at(x,y,r,s,()=>{
        path('M0 0Q14 -21 53 -6Q27 11 0 0',gradient(-12,4,b,a),'#324e394f',.5)
        path('M0 0Q23 -7 52 -6',null,'#dbe198ab',.74)
        for(let k=0;k<6;k++){
          const u=6+5*k,v=-1-k*.78
          path('M'+u+' '+v+'q5 -2 7 -7m-7 7q6 0 9 4',null,'#bdd28179',.44)
        }
      })
    }
    for(const [x,y,r] of [[202,103,4.2],[113,158,5],[78,151,3.1]]){
      at(x,y,0,r,()=>{
        path('M0 -2C.12 -1 1.1 -.32 1 .4C.85 1.67 -1 1.65 -1 .4Q-1 -.3 0 -2',gradient(-1,1,'#518377ab','#fffde9'),'#e3f3e5',.18)
        ellipse(-.36,.04,.17,.39,'white',.37)
      })
    }
  }

  // 立夏 · 飞瀑白鹭
  function cataract(){
    sky('#fff5bc','#72b692','#357d79')
    for(let j=0;j<22;j++){
      const x=rand()*480
      rect(x,0,3+rand()*9,184,'#426b5759')
      bluff(x,rand()*100,29+rand()*41,'#54895787')
    }
    path('M0 98Q122 120 231 85Q399 148 480 124V254H0Z','#244f4a')
    for(let j=0;j<18;j++)bluff(j*28,123+cos(j*.42)*8,22+rand()*26,j%2?'#457e3e':'#235c41')
    path('M140 10L0 241V297L243 0Z','#ffeda750')
    path('M137 100Q217 112 262 91L307 256H95Z',gradient(97,234,'#f9fdda','#8ecfc5','#d3fae3'))
    for(let j=0;j<68;j++){
      const x=rand()*124+137,y=96+sin(x*.12)*6
      line([[x,y],[x+(x-200)*.36,y+50+rand()*100]],'#fffdea88',rand()*4)
    }
    water(224,gradient(224,300,'#abdfc1','#236965'))
    haze(226,34)
    for(const [x,y] of [[0,218],[64,238],[383,217],[439,184],[471,260],[18,300]]){
      ellipse(x,y,70,30,'#254546')
      ellipse(x,y-14,62,19,'#528143')
      ellipse(x,y-22,49,10,'#82aa44')
    }
    at(287,210,.04,1,()=>{
      line([[25,2],[31,49],[39,66]],'#363a31',3)
      line([[13,4],[5,36],[10,64]],'#373b34',3)
      path('M86 18Q24 17 2 11Q-24 4 -11 -34C-2 -62 -5 -77 -32 -75C-26 -98 13 -104 13 -69Q14 -59 5 -31Q49 -30 86 18','#fff8dc')
      path('M7 -23Q35 -39 73 14Q16 7 7 -23','#bcd9c7')
      poly([[-31,-82],[-83,-71],[-25,-76]],'#eb9529')
      ellipse(-17,-83,3,3,'#1c3b36')
    })
    for(let j=0;j<32;j++){
      const x=rand()*480,y=rand()*87-28
      for(let k=0;k<5;k++)leaf(x,y,k*.68,.9,j%3?'#277342':'#a4c629')
    }
  }

  // 小满 · 麦青蝶至
  function grain(){
    sky('#9fc8a1','#f2e997','#74a043')
    sun(110,92,49,'#fff2b2')
    for(let j=0;j<120;j++){
      const x=rand()*535,y=130+rand()*177
      line([[x,y],[x-60,304]],j%3?'#62903166':'#e7e74970',3)
      ellipse(x,y,6,31,'#b6c23eaa',.46)
    }
    for(const [x,y,r,s] of [[44,134,-.2,.93],[352,39,.33,1.09],[153,142,.17,.9],[444,103,.33,.94],[246,94,-.1,1.15]])at(x,y,r,s,()=>{
      path('M-6 298Q11 193 0 0',null,'#427139',6)
      path('M0 196Q4 128 94 97Q37 140 0 196M0 171Q-31 94 -90 81Q-31 130 0 171','#4c892e')
      for(let j=0;j<17;j++){
        const a=j%2?1:-1
        line([[a*9,7*j],[a*23,7*j-42]],'#eff275',1.6)
        ellipse(a*7,7*j,7,17,j%3?'#a6c82c':'#d2da41',a*.57,'#6f922e',1.2)
        ellipse(a*10,7*j-6,2,6,'#f8f485',a*.57)
      }
    })
    at(177,67,-.47,1,()=>{
      for(const j of [-1,1]){
        c.save();c.scale(j,1)
        path('M0 0C25 -60 69 -53 49 -16L28 4C53 6 23 52 5 22Z','#e7792b','#423536',6)
        for(let k=0;k<4;k++)line([[4,1],[38-k*9,-39+k*16]],'#724326',2)
        for(let k=0;k<4;k++)ellipse(21+k*8,-27-6*sin(k),3,3,'#fff289')
        path('M0 -5Q5 -26 14 -24',null,'#4d412b',1.8)
        c.restore()
      }
      ellipse(0,4,4,25,'#452f31')
    })
    dew(251,176,7);dew(332,136,6)
  }

  // 芒种 · 水田插秧
  function transplant(){
    sky('#eec397','#ffeab9','#efd893')
    sun(145,73,35,'#fff6cc')
    path('M0 64Q74 82 153 141L199 123L240 131L309 83L363 115L442 56L480 95V200H0Z',gradient(70,160,'#49968d','#e8ce94'))
    path('M0 92L118 162L247 157L302 143L360 148L480 109V168H0Z','#457c6d')
    water(168,gradient(168,300,'#ffe296','#9fc3ab'))
    path('M0 168Q592 174 328 198Q143 212 0 202L0 215Q199 226 383 201Q574 163 0 168M0 235Q452 218 480 259L480 270Q379 228 0 235','#a89e42')
    for(let k=0;k<8;k++){
      const x=22+k*17
      line([[x,166],[x+1,109]],'#594431',4)
      ellipse(x,132-19*sin(k*.6),12,34,k%2?'#32635b':'#3d7868')
    }
    for(let j=0;j<6;j++)for(let k=0;k<12;k++){
      const x=52*k-j*10,y=182+4*j*j
      if(x>140&&x<310&&j>2)continue
      at(x,y,0,.3+j*.16,()=>path('M0 3L-12 -18L-2 -10L-2 -24L3 -6L12 -18L3 3','#428252'))
    }
    at(226,223,.1,1,()=>{
      line([[-29,-25],[-36,3],[-29,31],[-22,42]],'#7b5331',11)
      line([[-7,-21],[10,4],[13,33]],'#8e5536',11)
      path('M-44 2L-34 -45L1 -62L13 -19L19 6L1 8L-17 -14L-24 4Z','#264755')
      path('M-47 -29Q-19 -85 26 -68L62 -38L39 -11Q5 -39 -3 -26L-12 -17Z','#b54631')
      path('M5 -45L31 -21L24 -3L6 25',null,'#9a5d39',9)
      path('M44 -41L51 -14L49 26',null,'#ab6840',9)
      ellipse(54,-42,13,17,'#a86239')
      path('M18 -71L70 -85L93 -25Z','#f3bf51','#735039',2)
      for(let a=0;a<5;a++)line([[70,-83],[29+13*a,-66+8*a]],'#ae7038',1.7)
      path('M19 36L-8 -8L11 8L4 -14L20 13L29 -16L26 30ZM53 38L38 5L55 18L56 -5L59 24L68 9L57 39','#538940')
    })
    for(let j=0;j<9;j++)ellipse(207+rand()*62,260+rand()*39,rand()*34,1.4,'#a7493466')
    for(let j=0;j<2;j++)swallow(325+j*57,64-j*20,-.35,.34,'#366362')
  }

  // 夏至 · 湖亭长日
  function solstice(){
    sky('#83bcaf','#f4e7ba','#e2d8a0')
    sun(259,64,41,'#fff9cd')
    path('M0 114Q90 50 153 125L203 106L277 165L358 103L400 88L480 113V200H0Z',gradient(77,184,'#5ca499','#f3e2b9'))
    water(176,gradient(176,300,'#dbd5a3','#369b93'))
    haze(173)
    for(const [x,y,s] of [[224,233,.7],[302,206,.41]])at(x,y,0,s,()=>{
      line([[0,0],[0,-77]],'#795531',2)
      path('M-6 -74Q-40 -39 -34 -12L-4 -10ZM5 -60L26 -9L4 -11Z','#ffebbf','#b78550',1.6)
      path('M-50 -12Q-5 1 37 -8L25 1H-34Z','#805339')
    })
    path('M0 78Q58 109 81 155Q132 191 135 247L221 300H0Z',gradient(103,289,'#15726f','#84b252','#9d843e'),'#2e6658',2)
    path('M480 33Q405 54 423 87Q364 100 370 149L310 180Q363 200 480 202Z',gradient(58,194,'#236e71','#73a862','#c0b872'),'#426e61',2)
    for(let k=0;k<8;k++)path('M'+(390+k*13)+' '+(134-k*8)+'l-19 13 -4 20 -16 10',null,'#f7e79766',2)
    pagoda(104,176,1.16,1)
    path('M4 236Q91 164 148 177L168 185L19 199','#235044')
    for(let k=0;k<7;k++){
      const x=k*14
      const y=129+24*cos(k*.77)
      line([[10,205],[x*.7,157],[x,y]],'#59412c',5)
      bluff(x,y,23,k%2?'#1d5f50':'#397056')
    }
    for(const [x,y,s] of [[424,274,1],[386,260,.72],[356,295,.91],[474,234,.79]]) {
      leaf(x,y,2.7,s*1.6,'#23634b')
      sprig(x,y,.24,s,'#ea6940','#b64226')
    }
  }

  // 小暑 · 竹扇流萤
  function summerNight(){
    sky('#143f51','#2c746c','#78a354')
    sun(340,81,35,'#fff5be')
    haze(99,5)
    for(let j=0;j<5;j++){
      const x=18+j*30,y=165+rand()*42
      line([[x,y],[x-29,-5]],'#214742',10)
      for(let k=0;k<6;k++){
        const v=k*37,u=x-(y-v)*.16
        line([[u-5,v],[u+5,v]],'#6c905c',2)
        leaf(u,v,rand()*2-1,1.45,k%2?'#1a5646':'#397557')
      }
    }
    for(let j=0;j<3;j++){
      const x=346+j*73
      path('M'+x+' 300q34 -119 82 -155q-46 77 -48 155M'+x+' 300q-2 -81 -33 -115q38 28 53 115','#224d3f')
    }
    at(189,163,.79,1,()=>{
      rect(-6,81,12,150,'#c28b47')
      ellipse(0,0,96,87,gradient(-86,80,'#fff3ca','#e7b978'),0,'#8e5132',5)
      for(let j=-10;j<=10;j++)line([[0,80],[93*sin(j*.23),-83*cos(j*.23)]],'#af724251',1.2)
      path('M-51 65Q-9 43 -43 -49Q-13 -39 -24 59M-26 47Q1 11 48 -17Q2 18 -15 61','#547659')
      for(const [x,y,s] of [[-14,28,.94],[21,10,.72],[34,-29,.85],[-51,-17,.63]])sprig(x,y,.4,s,'#bc4435','#853133')
    })
    for(let j=0;j<31;j++){
      const x=rand()*480,y=95+rand()*210
      if(x>110&&x<279&&y<236)continue
      for(const r of [20,10,5])ellipse(x,y,r,r,'#e5f26228')
      ellipse(x,y,1+rand()*2,3,'#ffed68')
    }
  }

  // 大暑 · 接天莲叶
  function lotus(){
    water(0,gradient(0,300,'#8cc3aa','#307f7d','#114957'),'#e1f6bc55')
    for(const [x,y,r] of [[3,53,107],[455,29,98],[377,271,135],[107,239,126],[17,157,69]]){
      at(x,y,-.22,1,()=>{
        ellipse(0,0,r,r*.6,gradient(-r*.6,r*.6,'#9fbe58','#438955','#26664c'))
        for(let j=0;j<13;j++)line([[0,0],[r*cos(j*.49),r*.59*sin(j*.49)]],'#b9cf7473',2)
        poly([[0,0],[-r*.56,r*.52],[-r*.24,r*.62]],'#216355')
        dew(28,7,8);dew(-19,-8,5)
      })
    }
    path('M123 300L96 148M241 148L265 305',null,'#244e3c',7)
    path('M99 161Q58 145 91 76Q128 132 99 161',gradient(81,162,'#d64b62','#fad0bc','#6c9e41'))
    at(239,170,.12,1,()=>{
      function petal(r,s,col){
        at(0,0,r,s,()=>{
          path('M0 10Q-69 -21 0 -116Q69 -21 0 10',gradient(-116,10,col,'#ffe8cf','#eea4a2'),'#cf5260',1.4)
          path('M-1 -3Q24 -58 1 -109M-4 -12Q-25 -55 -1 -104',null,'#e15c785e',1.3)
        })
      }
      for(const r of [-1.31,1.31,-.72,.72,0])petal(r,1,'#e84964')
      for(const r of [-1.51,1.51,-.45,.45])petal(r,.76,'#e44869')
      ellipse(0,-15,27,13,'#e9a135')
      for(let j=0;j<22;j++)ellipse(cos(j)*34,sin(j)*12-19,3,7,'#ffd550',j)
      for(const r of [-1.96,1.96,-1.23,1.23])petal(r,.66,'#d72f55')
    })
    at(358,76,-.35,1,()=>{
      for(const j of [-1,1]){
        ellipse(6,j*23,8,27,'#fffcd4cf',-j*.57,'#ac6a42',1)
        ellipse(-10,j*24,7,26,'#fff8dfcf',j*.15,'#ac6a42',1)
      }
      ellipse(0,0,16,5,'#b53022')
      ellipse(32,0,32,2.5,'#c94e26')
      ellipse(-16,0,5,6,'#662e26')
    })
  }
  const scenes=[spring,drizzle,thunder,kite,river,teaRain,cataract,grain,transplant,solstice,summerNight,lotus]
  c.save()
  scenes[i]()
  c.restore()
}
