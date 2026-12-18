import {TAU} from './mesh.js'

// A braced hoist, ore skip and narrow cart track in front of the local shed.
export function pitHead(m,y,wood=0x704631,trim=0xc77834,level=1){
  const metal=0x3b4248,rope=0xc09a65,sides=[-1,1]
  const ore=()=>m.pick([0x5f5051,0x83452f,0x485361,0xa85e3c,0x48423c])
  m.push(0,y,0)
  for(let i=0;i<8;i++)m.box(-.79+i*.219,.023,.562,.074,.043,.478,wood)
  for(const s of sides)m.box(0,.061,.562+.155*s,1.81,.04,.034,metal)
  const h=1.19+.118*(level-1)
  m.push(.446,0,.489)
  for(const s of sides){
    const x=.266*s
    for(const a of sides){
      m.box(x,.069,a*.286,.134,.138,.135,0x77736b)
      m.beam([x,.125,a*.286],[x,h,a*.049],.046,wood,6)
    }
    m.box(x,h*.628,0,.075,.063,.384,trim)
    m.box(x,h-.063,0,.133,.068,.231,metal)
    m.beam([x,.352,-.258],[-x,h-.126,-.109],.025,wood)
  }
  m.box(0,h,0,.753,.079,.196,wood)
  m.beam([-.338,h+.076,0],[.338,h+.076,0],.026,metal,8)
  for(const x of [-.081,.081])m.beam([x-.016,h+.076,0],[x+.016,h+.076,0],.162,trim,14)
  m.beam([-.076,h+.076,0],[.076,h+.076,0],.124,rope,12)
  m.beam([0,h+.076,.124],[0,.727,.124],.013,rope)
  for(const s of sides)m.beam([0,.727,.124],[s*.137,.561,.124],.011,metal)
  m.post(0,.352,.124,.107,.215,wood,8,.154)
  m.post(0,.526,.124,.154,.027,metal,8)
  for(let i=0;i<6;i++)m.blob(m.range(-.089,.089),.576,m.range(.053,.186),.061,.053,.062,ore())
  m.pop()
  m.push(-.413,.086,.562)
  for(const s of sides){
    for(const a of sides)m.beam([a*.156,.073,.13*s],[a*.156,.073,.181*s],.078,metal,10)
    for(let i=0;i<3;i++)m.box(0,.175+.065*i,(.173+i*.012)*s,.556,.06,.032,i===2?trim:wood)
    m.box(s*.257,.239,0,.037,.196,.36,wood)
    for(const a of sides)m.box(a*.209,.234,s*.206,.038,.212,.022,metal)
  }
  m.box(0,.15,0,.535,.063,.368,metal)
  for(let j=0;j<14;j++)m.blob(m.range(-.2,.2),m.range(.289,.382),m.range(-.121,.121),.094,.091,.092,ore(),10,.231)
  m.pop()
  for(let j=0;j<level+2;j++){
    const a=j*TAU/(level+2)
    m.blob(-.681+.091*Math.cos(a),.104+j*.034,.129+.098*Math.sin(a),.137,.115,.112,ore())
  }
  m.pop()
}
