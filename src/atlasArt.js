import {brush} from './termBrush.js'
import {COAST} from './regions.js'

// Two small washes on the original silk. Each has a transparent feathered
// edge so that the grain and distant mountains of the scroll show through.
const cache=new Map()
export function regionArt(map){
  if(cache.has(map))return cache.get(map)
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
  canvas.width=1350;canvas.height=615
  c.scale(3,3)
  const {path,rect,ellipse,line,gradient,rand,poly}=brush(c,map+42)
  const sea=map===COAST,ink='#493e2c',cedar='#644529',ivory='#f8dea6'
  function strokes(n,x,y,w,h,length,color){
    for(let i=0;i<n;i++){
      const u=x+rand()*w,v=y+rand()*h
      line([[u,v],[u+length*rand(),v+rand()*.8]],color,.2+rand()*.64)
    }
  }
  function palm(x,y,h){
    c.save();c.translate(x,y);c.scale(h/30,h/30)
    if(rand()<.5)c.scale(-1,1)
    path('M-1.5 0Q-1 -19 7 -30Q1 -17 1.5 0Z','#69482e',ink,.53)
    for(let j=0;j<10;j++){
      c.save();c.translate(6,-29);c.rotate((j-5)*.477)
      const l=8+rand()*7
      const leaf=j%3===0?'#809051':sea?'#395e45':'#4e633f'
      for(let i=0;i<7;i++){
        const f=i/7,u=l*f,v=-Math.sin(f*3.14)*3
        poly([[u,v],[u+3,v+1],[u+2.6,v+2.2],[u+.4,v+1]],leaf)
      }
      path('M0 0Q7 -6 '+l+' 0',null,leaf,1.1)
      c.restore()
    }
    c.restore()
  }
  function hut(x,y,s,roof){
    c.save();c.translate(x,y);c.scale(s,s)
    rect(-10,-9,20,9,'#f4ce91')
    rect(5,-9,6,9,'#a97348')
    for(const a of [-8,-2,7])rect(a,-6,2,4.7,ink)
    path('M-13 -8L-6 -15L7 -15L14 -8Q0 -9 -13 -8Z',roof,ink,.62)
    line([[-6,-15],[7,-15],[4,-9],[12,-8]],ivory,.54)
    c.restore()
  }
  if(sea){
    ellipse(218,139,225,56,gradient(83,196,'#a6bd9650','#68ab989d','#57867800'))
    strokes(158,21,104,384,78,29,'#45787587')
    strokes(164,15,110,407,81,23,'#fff5b697')
    for(let i=0;i<9;i++){
      const x=25+i*47,y=98+rand()*13,h=14+rand()*36
      c.save();c.translate(x,y);c.scale(.73+rand()*.29,h/40)
      path('M-56 1Q-24 -4 -19 -21T-2 -29Q14 -56 17 -28Q26 -20 33 -9L64 0Z',gradient(-38,0,'#567974ab','#7c987a88','#e0c47922'),'#4b684e88',.51)
      c.restore()
    }
    path('M42 145Q105 142 130 117L146 93Q154 70 176 80Q191 60 207 44Q218 26 228 47Q233 84 250 86L261 60Q278 57 291 88L317 111Q347 136 396 142L308 145L292 153L209 150L105 153Z',
      gradient(34,148,'#387c85','#558c7e','#92a561','#af9f62'), '#436052',.98)
    path('M213 40L198 75L167 100L149 126L172 111L210 82L219 59L233 77L226 48Z','#337275')
    path('M275 67L254 94L246 117L278 100L315 117Z','#376e69a3')
    for(let j=0;j<330;j++){
      const x=115+rand()*211,y=132-rand()*(34+35*Math.sin((x-115)*.015))
      if(y<100&&x>233&&x<262)continue
      ellipse(x,y,rand()*3.3,1+rand()*2,rand()>.62?'#c3b35986':'#32594a7f',rand())
    }
    path('M44 146Q105 144 133 136Q155 124 185 135T229 132Q260 124 303 137Q332 144 384 144Q335 147 310 147Q299 161 234 153Q150 151 108 157Z','#d8c384','#89633e',.69)
    line([[72,151],[111,159],[170,154],[266,158],[315,155],[335,149],[376,147]],ivory,1.31)
    for(const [x,y,s] of [[143,138,.87],[167,136,1.12],[197,141,1],[227,137,.88],[247,137,1.24],[285,143,.65]])hut(x,y,s,'#335969')
    for(const [x,y,h] of [[114,142,29],[124,141,42],[155,145,24],[207,140,31],[308,145,31],[319,143,24]])palm(x,y,h)
    path('M177 125L181 78H188L192 125Z',ivory,cedar,.82)
    path('M179 103H190L191 112H178Z','#ad4730')
    rect(178,66,13,15,cedar)
    rect(180,68,9,8,'#ffce6a')
    path('M173 67L184 57L196 67ZM176 78H193V82H176Z','#37545d',ink,.7)
    line([[184,58],[184,49]],ink,1)
    for(const [x,y,s] of [[66,129,.62],[352,167,1.06],[386,152,.5]]){
      c.save();c.translate(x,y);c.scale(s,s)
      path('M-23 -5Q-4 0 25 -6L16 1H-14Z','#744832',ink,.77)
      line([[1,-4],[1,-48]],ink,1.3)
      path('M0 -46Q-22 -30 -20 -9L0 -6ZM4 -33L18 -10L4 -8Z','#ffe7af',cedar,.88)
      for(let a=0;a<4;a++)line([[-5-a*4,-39+a*8],[0,-41+a*8]],cedar,.6)
      path('M1 -48L16 -45L1 -42Z','#af3923')
      c.restore()
    }
    for(let i=0;i<6;i++){
      const x=80+rand()*73,y=46+rand()*31
      path('M'+x+' '+y+'q4 -3 7 1q3 -5 7 -4',null,'#484c3c',.87)
    }
  }else{
    ellipse(158,57,22,22,'#d96430aa')
    for(const [d,col] of [
      ['M-3 117Q73 58 107 83Q154 91 214 48Q234 38 259 55L327 83Q373 57 464 98L455 138H0Z','#cf8c47'],
      ['M-3 131Q73 98 118 72Q140 66 170 94Q240 133 316 72Q337 62 372 94L463 125L411 151H22Z','#f1bb5e'],
      ['M26 149Q115 146 167 104Q215 77 257 118Q328 151 436 119L407 167H57Z','#d88c42']]){
      path(d,gradient(60,159,col,'#e9b269','#efc88622'),'#94512783',.86)
    }
    path('M105 81Q165 81 213 49Q198 72 213 72Q233 70 266 91Q212 101 177 96Z','#b470418c')
    path('M10 125Q67 100 118 73Q81 107 150 115L77 114Z','#bd6b36a3')
    path('M181 102Q238 118 316 72Q294 97 337 106L286 125Z','#a84f2f93')
    for(let j=0;j<9;j++){
      path('M'+(52+j*2)+' '+(137+j*2)+'q56 1 107 -27m118 -6q59 22 101 12',null,'#fff3b775',.69)
    }
    ellipse(250,150,93,17,gradient(133,169,'#698553','#579a84','#989f5e'))
    strokes(58,169,142,131,24,22,'#fcebaa8c')
    for(let j=0;j<22;j++)ellipse(137+rand()*156,127+rand()*12,9,5,rand()>.6?'#78834d':'#9e9746')
    for(const [x,y,h] of [[140,139,30],[157,135,41],[283,131,40],[295,140,29],[318,149,26],[187,133,25]])palm(x,y,h)
    for(const [x,y,w,h] of [[203,122,41,14],[233,117,21,28],[183,127,23,24],[255,129,33,18],[222,133,71,15],[173,133,16,30],[268,133,16,30]]){
      rect(x-w/2,y-h,w,h,'#d59a53')
      rect(x+w*.24,y-h,w*.26,h,'#a85d32')
      rect(x-w/2,y-h,w,.98,ivory)
      for(let j=0;j<w-2;j+=5){
        rect(x-w/2+j,y-h-2.7,2.5,3.5,'#d99649')
        rect(x-w/2+j+1.82,y-h+5,1.45,3,ink)
      }
      if(h>21){
        c.save();c.translate(x,y-h)
        path('M-8 0Q-11 -9 0 -14Q11 -9 8 0Z','#357571',ink,.61)
        path('M-5 0Q-6 -9 0 -14L-2 -2Z','#8eb995')
        line([[0,-13],[0,-21]],ink,.71)
        c.restore()
      }
    }
    path('M214 134V126Q221 115 228 126V134Z','#563b29')
    for(let i=0;i<4;i++){
      c.save();c.translate(99+i*21,153+Math.sin(i)*3);c.scale(.75+i*.04,.75+i*.04)
      path('M-9 0L-8 -8Q-5 -17 -1 -11Q4 -17 6 -8Q10 -9 10 -16L14 -15L14 -12L12 -13Q10 -4 6 -4L8 2L6 2L3 -4L-3 -4L-7 0Z',ink)
      line([[-4,-6],[-2,2],[0,2]],ink,1)
      line([[1,-9],[1,-16],[3,-19]],ink,2)
      c.restore()
    }
    strokes(130,34,158,362,19,14,'#b5764366')
  }
  c.globalCompositeOperation='destination-in'
  c.translate(225,102);c.scale(1,.468)
  const fade=c.createRadialGradient(0,0,127,0,0,229)
  fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000')
  rect(-225,-225,450,450,fade)
  const data=canvas.toDataURL()
  cache.set(map,data)
  return data
}
