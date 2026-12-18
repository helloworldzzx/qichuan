import {Brush,oval,roundedGeometry} from './mesh.js'

const both=[-1,1],cream=0xfff1d1,ink=0x281e21,web=0xe88a24
function eyes(head,x,y,z,r){
  for(const s of both){
    oval(head,s*x,y,z,r,r*1.13,r,ink,7,4)
    head.blob(s*(x+r*.55),y+r*.45,z+r*.64,r*.32,r*.32,r*.32,0xfffbec,0,0)
  }
}
function bovine(body,head,leg){
  const black=0x393237,muzzle=0xe6a68d
  oval(body,0,.293,0,.164,.173,.297,cream,12,8)
  oval(body,0,.319,-.149,.157,.155,.161,black)
  oval(body,0,.365,.125,.134,.098,.129,black)
  oval(body,0,.14,-.126,.093,.057,.09,muzzle)
  for(const s of both){
    oval(body,.132*s,.289,.09,.033,.088,.073,black)
    oval(body,.126*s,.279,-.117,.039,.092,.107,black)
    for(const dz of [-.15,-.101])body.post(.043*s,.065,dz,.011,.047,muzzle,6,.015)
    head.beam([.07*s,.04,.068],[.171*s,.067,.035],.036,black,8,.011)
    head.beam([.07*s,.074,.08],[.145*s,.103,.056],.026,0xd3ab76,8,.019)
    head.beam([.145*s,.103,.056],[.154*s,.168,.045],.021,0xffe7ae,8,.002)
    oval(head,.065*s,.004,.133,.043,.063,.047,black)
    head.blob(.037*s,-.084,.253,.014,.009,.009,0x543231,0,0)
  }
  body.beam([0,.369,-.253],[0,.143,-.324],.011,cream,6)
  oval(body,0,.124,-.324,.019,.044,.019,black,6,4)
  body.beam([0,.303,.121],[0,.342,.228],.137,cream,10,.093)
  body.beam([0,.339,.192],[0,.343,.225],.112,0xa1231a,10,.112)
  body.post(0,.183,.23,.038,.044,0xe19a3d,7,.021)
  oval(head,0,-.009,.091,.108,.125,.127,cream,10,7)
  oval(head,0,-.085,.187,.096,.065,.074,muzzle,10,6)
  eyes(head,.077,.005,.174,.014)
  leg.post(0,-.19,0,.026,.201,cream,8,.044)
  leg.post(0,-.19,0,.031,.05,black,8,.026)
  oval(leg,0,-.194,.007,.034,.022,.045,0x342928,7,4)
}
function sheep(body,head,leg){
  const face=0x674532
  oval(body,0,.21,0,.153,.142,.217,cream,10,7)
  oval(body,0,.207,-.207,.046,.053,.046,cream,7,4)
  for(const s of both){
    for(const z of [-.119,-.007,.111])
      oval(body,s*.085,.224,z,.079,.112,.098,z<0?0xffebc4:0xfff1cc,7,4)
    oval(head,.1*s,.017,.062,.059,.024,.029,face,7,4)
    oval(head,.079*s,.068,.055,.039,.048,.037,0xe9c18b,8,5)
  }
  oval(head,0,0,.07,.091,.09,.108,face)
  for(let i=-1;i<=1;i++)oval(head,i*.044,.066,.082,.052,.044,.072,cream,7,5)
  oval(head,0,-.045,.149,.057,.04,.045,0x462821,8,4)
  eyes(head,.058,.004,.147,.012)
  head.post(0,-.089,.071,.022,.041,0xeea73d,6,.012)
  leg.post(0,-.128,0,.018,.132,face,6,.027)
  leg.box(0,-.126,.005,.037,.032,.053,0x342522)
}
function pig(body,head){
  oval(body,0,.204,0,.154,.132,.221,0xe68f77,12,7)
  oval(head,0,-.021,.069,.112,.103,.116,0xf2a58c,11,7)
  oval(head,0,-.054,.171,.067,.043,.044,0xd67367)
  eyes(head,.061,.003,.151,.012)
  for(const s of both){
    head.beam([.061*s,.031,.04],[.101*s,.114,.078],.044,0xbf5e53,6,.005)
    head.blob(.027*s,-.054,.211,.011,.015,.006,0x552d22,0,0)
  }
  for(let i=0;i<8;i++){
    const p=a=>[Math.sin(a)*.024,.236+.024*Math.cos(a),-.203-.009*a]
    body.beam(p(i),p(i+1),.007,0xda7968,5)
  }
}

function poultry(body,head,leg,k){
  const hen=k==='chicken',goose=k==='goose'
  const plumage=hen?0xc06626:goose?0xfdf4e0:0x9e9b87
  const tuft=hen?0x214637:goose?0xe9e8d2:0x393432
  const orange=hen?0xf5b638:web
  const y=goose?.139:hen?.071:.035
  const z=goose?.048:hen?.067:.07
  const neck=hen?0xe69837:goose?cream:0x175a44
  oval(body,0,.125,0,.098,.083,.15,plumage,10,6)
  oval(body,0,.134,.072,.082,.084,.089,hen?0xeea340:goose?cream:0x894329)
  for(const a of [-1,0,1]){
    body.beam([a*.022,.128,-.073],[a*.059,(hen?.254:.176)-Math.abs(a)*.021,-.183],.033,tuft,6,.009)
  }
  for(const s of both){
    oval(body,s*.081,.138,-.022,.024,.052,.103,hen?0x99451f:goose?0xe5e5de:0x5e5f5d)
    oval(body,s*.088,.151,-.013,.024,.036,.08,hen?0xe39536:goose?0xfff9e6:0xa9a99d,8,4)
    if(k==='duck')body.beam([s*.1,.134,-.052],[s*.074,.134,-.144],.017,0x2d568a,6,.006)
  }
  if(goose){
    head.beam([0,-.022,0],[0,.073,-.011],.046,cream,10,.032)
    head.beam([0,.067,-.011],[0,y,z],.034,cream,10,.041)
    oval(head,0,y+.025,z+.041,.019,.027,.024,orange,8,5)
  }else{
    head.beam([0,-.021,0],[0,y,z],.054,neck,9,.048)
    if(hen){
      for(let i=-1;i<=1;i++)oval(head,0,y+.046,z+.022*i,.013,.029-.006*Math.abs(i),.017,0xc52715,7,4)
      for(const s of both)oval(head,.012*s,y-.039,z+.043,.009,.021,.012,0xd92b1c,6,4)
    }else head.beam([0,-.016,.012],[0,-.007,.026],.055,cream,10)
  }
  oval(head,0,y,z,.051,.054,.058,neck,10,6)
  eyes(head,.041,y+.006,z+.025,.0095)
  if(hen)head.beam([0,y-.008,z+.04],[0,y-.015,z+.094],.022,orange,5,.002)
  else{
    oval(head,0,y-.013,z+.068,.034,.014,.052,orange,8,4)
    head.box(0,y-.019,z+.09,.057,.003,.042,0x853719)
  }
  leg.post(0,-.067,0,.009,.075,orange,6)
  if(hen)for(const dx of [-1,0,1])leg.beam([0,-.065,0],[dx*.016,-.07,.029],.006,orange,5,.003)
  else leg.box(0,-.066,.013,.035,.009,.042,orange)
}
export function animalParts(kind){
  const body=new Brush(),head=new Brush(),leg=new Brush()
  if(kind==='cow')bovine(body,head,leg)
  else if(kind==='pig')pig(body,head)
  else if(kind==='sheep')sheep(body,head,leg)
  else poultry(body,head,leg,kind)
  return [body,head,leg].filter(p=>p.pos.length).map(roundedGeometry)
}
