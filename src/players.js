import {Group} from 'three'
import {Brush} from './mesh.js'

const gold=0xffc24d,ink=0x282034,red=0xd53321,cream=0xfff0ce,skin=0xffbd85
const sides=[-1,1]
function part(root,mat,x,y,z,draw){
  const m=new Brush()
  draw(m)
  if(root.userData.procession)m.kinds.fill(21)
  const o=m.mesh(mat,false,false)
  o.position.set(x,y,z)
  root.add(o)
  return o
}
function face(m,opera){
  m.blob(0,0,0,.095,.109,.092,opera?cream:skin,0,.02)
  m.blob(0,.057,-.021,.105,.083,.105,ink)
  for(const s of sides){
    m.blob(.056*s,-.025,.07,.023,.014,.011,opera?0xf58170:0xf59665)
    m.beam([s*.015,.005,.093],[s*.055,.012,.08],.008,ink,6,.012)
    m.beam([s*.018,.032,.088],[s*.067,.049,.066],.008,ink,5,.003)
    m.blob(.09*s,-.01,0,.016,.023,.017,skin)
  }
  m.blob(0,-.05,.079,.02,.009,.008,red)
}
export function player(mat,j){
  const root=new Group(),silk=j?0x167e86:0xc21d35,trim=j?0x7beddb:0xff917a
  part(root,mat,0,0,0,m=>{
    for(const s of sides)m.blob(.063*s,.029,.026,.047,.03,.078,ink)
    m.post(0,.049,0,.166,.2,silk,16,.084)
    m.post(0,.05,0,.169,.019,gold,16,.162)
    m.post(0,.239,0,.083,.136,silk,14,.115)
    m.post(0,.211,0,.107,.037,ink,14,.096)
    for(let k=0;k<12;k++){
      m.push(0,0,0,k*Math.PI/6)
      m.beam([0,.07,.16],[0,.21,.103],.006,trim,4)
      m.blob(0,.094,.154,.016,.02,.009,gold)
      m.pop()
    }
    for(const s of sides)m.beam([s*.07,.383,.05],[-s*.055,.27,.084],.017,cream,7,.009)
    m.blob(0,.23,.103,.032,.027,.013,gold)
    m.blob(0,.231,.115,.016,.017,.01,trim)
  })
  const head=part(root,mat,0,.469,0,m=>{
    face(m,true)
    m.blob(0,.134,-.051,.087,.078,.086,ink)
    for(let k=-4;k<=4;k++){
      const a=k*.34,x=.135*Math.sin(a),y=.047+.105*Math.cos(a)
      m.beam([0,.062,0],[x,y,.04],.012,gold)
      m.blob(x,y,.05,.033,.034,.028,k%2?trim:gold)
      m.blob(x,y,.073,.02,.021,.017,k%2?cream:red)
    }
    for(const s of sides){
      m.beam([s*.102,.063,0],[s*.172,.223,-.061],.008,gold)
      m.blob(s*.172,.223,-.061,.034,.035,.034,silk)
      for(let k=0;k<5;k++)m.blob(s*.12,.043-.03*k,.038,.014,.017,.014,k%2?gold:cream)
    }
  })
  const arms=sides.map(s=>part(root,mat,.09*s,.342,0,m=>{
    m.beam([0,0,0],[s*.097,-.051,.032],.052,silk,10,.068)
    m.beam([s*.097,-.051,.032],[s*.15,.012,.127],.067,silk,10,.086)
    m.beam([s*.15,.012,.127],[s*.159,.019,.143],.088,gold,10)
    m.blob(s*.16,.025,.161,.032,.033,.034,cream)
    for(let k=-1;k<=1;k++){
      const x=s*(.16+k*.032)
      m.beam([x,.015,.147],[x+s*.028,-.114,.17],.034,cream,7,.027)
      m.beam([x+s*.028,-.114,.17],[x-s*.026,-.232-k*.018,.21],.028,cream,7,.017)
    }
  }))
  root.pose=t=>{
    head.rotation.y=.55*Math.sin(t*2+j)
    arms.forEach((o,i)=>o.rotation.z=sides[i]*(.41+.61*Math.sin(t*3+i*2.8+j)))
  }
  return root
}
export function danceLion(mat){
  const root=new Group()
  part(root,mat,0,0,0,m=>{
    for(let i=0;i<6;i++){
      const z=.075-i*.069,y=.024*Math.cos(i)
      m.blob(0,y,z,.197,.159,.105,i%2?red:gold)
      for(const s of sides)m.blob(s*.164,y-.06,z,.048,.082,.053,i%2?cream:gold)
    }
    m.blob(0,.086,-.347,.092,.097,.092,cream)
  })
  const paws=[]
  for(const s of sides)for(const d of sides)paws.push(part(root,mat,s*.121,-.073,d*.148-.09,m=>{
    m.post(0,-.121,0,.065,.141,red)
    m.blob(0,-.128,.032,.08,.046,.098,gold)
    m.post(0,-.1,0,.08,.035,cream)
  }))
  const head=part(root,mat,0,.121,.145,m=>{
    m.blob(0,.02,0,.25,.226,.201,red)
    for(let i=0;i<18;i++){
      const a=i*Math.PI/9
      m.blob(.231*Math.cos(a),.04+.196*Math.sin(a),-.04,.06,.057,.062,i%2?gold:cream)
    }
    m.post(0,.2,0,.062,.132,gold,9,.009)
    m.blob(0,.163,.149,.057,.055,.025,gold)
    m.blob(0,.163,.17,.037,.036,.022,0x31b7b0)
    for(const s of sides){
      m.blob(s*.21,.203,0,.069,.094,.048,red)
      m.blob(s*.21,.205,.031,.046,.061,.032,gold)
      for(const [z,r,c] of [[.141,.103,gold],[.17,.089,cream],[.202,.062,ink],[.235,.021,cream]])
        m.blob(s*.122,.071,z,r,r,.039,c,0,.01)
      for(let k=0;k<5;k++)m.blob(s*(.056+.035*k),.15+.036*Math.sin(k*.83),.156,.035,.03,.028,cream)
      m.blob(s*.052,-.021,.216,.061,.047,.042,red)
      m.blob(s*.051,-.021,.251,.024,.018,.015,ink)
      m.blob(s*.14,-.067,.172,.081,.042,.061,cream)
    }
    m.blob(0,-.088,.169,.188,.033,.09,ink)
    for(let k=-3;k<=3;k++)m.blob(k*.039,-.089,.241,.019,.018,.014,cream)
  })
  const jaw=part(head,mat,0,-.107,.084,m=>{
    m.blob(0,-.021,.091,.192,.038,.102,red)
    m.blob(0,-.034,.136,.175,.026,.082,gold)
    for(let k=-4;k<=4;k++)m.beam([k*.032,-.035,.159],[k*.029,-.163+.017*Math.abs(k),.147],.019,cream,6,.006)
  })
  root.pose=t=>{
    head.rotation.set(.23*Math.cos(t*6),.36*Math.sin(t*3),.19*Math.cos(t*4))
    jaw.rotation.x=.28+.27*Math.sin(t*8)
    paws.forEach((o,i)=>o.rotation.x=.57*Math.sin(t*8+i*3))
  }
  return root
}
export function bearer(mat,pearl=false){
  const root=new Group()
  root.userData.procession=true
  part(root,mat,0,0,0,m=>{
    m.post(0,.145,0,.094,.165,red,12,.081)
    m.post(0,.18,0,.098,.03,gold,12)
    m.post(0,.205,.123,.012,.55,0xb87738)
    if(pearl){
      m.blob(0,.765,.123,.124,.126,.124,gold,6,.012)
      for(let j=0;j<8;j++){
        m.push(0,.765,.123,j*Math.PI/4)
        m.beam([0,.116,.023],[0,.047,.117],.014,red,5)
        m.beam([0,.047,.117],[0,-.077,.101],.014,red,5)
        m.pop()
      }
      m.post(0,.874,.123,.014,.078,red)
      m.blob(0,.951,.123,.024,.026,.024,gold)
    }
    for(const s of sides){
      const h=.288+s*.047
      m.beam([s*.069,.28,0],[s*.111,h-.048,.063],.038,red)
      m.beam([s*.111,h-.048,.063],[0,h,.123],.034,red,7,.023)
      m.blob(0,h,.123,.029,.027,.029,skin)
    }
    m.push(0,.381,-.01,0,.79)
    face(m,false)
    m.post(0,.039,0,.115,.039,red,12)
    m.blob(0,.125,-.051,.047,.049,.051,ink)
    for(const s of sides)m.beam([0,.06,-.082],[s*.056,-.007,-.198],.023,red)
    m.pop()
  })
  const legs=sides.map(s=>part(root,mat,s*.043,.165,0,m=>{
    m.beam([0,0,0],[0,-.136,0],.046,ink,8,.028)
    m.post(0,-.122,0,.034,.046,cream)
    m.blob(0,-.139,.019,.036,.025,.057,ink)
  }))
  root.pose=t=>legs.forEach((o,i)=>o.rotation.x=sides[i]*.63*Math.sin(12*t))
  return root
}

// A waist drummer and pairs of yangge dancers with pleated fans, loose
// ribbons, embroidered cuffs and separately posed feet, arms and heads.
export function yangge(mat,index,tier){
  const root=new Group(),drum=index===0
  root.userData.procession=true
  const cloth=drum?0xa8251f:[0x179883,0xd82743,0x3476b2,0xf07727][(index-1)%4]
  const trim=index%2?0xff536f:0x52ded2
  part(root,mat,0,0,0,m=>{
    m.post(0,.146,0,.107,.108,cloth,12,.073)
    m.post(0,.144,0,.108,.015,gold,12,.109)
    m.post(0,.226,0,.077,.096,cloth,10,.094)
    m.post(0,.218,0,.089,.029,gold,10)
    for(const s of sides)m.beam([s*.067,.322,.039],[-s*.036,.229,.073],.012,cream)
    if(drum){
      m.beam([-.134,.21,.111],[.134,.21,.111],.089,red,12,.089,19)
      for(const s of sides){
        m.beam([.104*s,.21,.111],[.14*s,.21,.111],.094,gold,12)
        m.beam([.138*s,.21,.111],[.146*s,.21,.111],.083,cream,12)
      }
    }
  })
  const head=part(root,mat,0,.404,0,m=>{
    face(m,false)
    m.post(0,.043,0,.111,.031,red,12)
    if(!drum)for(const s of sides){
      m.blob(.069*s,.103,-.046,.055,.054,.059,ink)
      m.blob(.084*s,.101,.005,.036,.034,.024,trim,19)
      m.blob(.088*s,.103,.029,.014,.015,.014,gold)
      if(tier>=2)for(let j=0;j<4;j++)m.blob(.112*s,.083-j*.029,-.022,.013,.018,.014,j%2?cream:gold)
    }
  })
  const arms=sides.map(s=>part(root,mat,s*.075,.301,0,m=>{
    m.beam([0,0,0],[s*.05,-.064,.036],.044,cloth,8,.04)
    m.beam([s*.05,-.064,.036],[s*.081,0,.119],.04,cloth,8,.049)
    m.beam([s*.075,-.013,.108],[s*.081,0,.119],.052,gold,8)
    m.blob(s*.084,.012,.129,.027,.024,.028,skin)
    if(drum){
      m.beam([s*.079,.025,.11],[s*.074,-.156,.106],.009,0xbe7035)
      m.blob(s*.074,-.156,.106,.023,.021,.022,red)
    }else{
      const p=(j,r)=>[s*(.084+r*Math.sin((j-5)*.207)),.019+r*Math.cos((j-5)*.207),.132+.012*(j%2)]
      for(let j=0;j<10;j++){
        m.tri(p(j,0),p(j,.137),p(j+1,.137),j%2?trim:cream,19)
        m.quad(p(j,.131),p(j,.151),p(j+1,.151),p(j+1,.131),gold)
      }
      for(let j=0;j<4;j++){
        const ribbon=k=>[s*(.087+.054*Math.sin(k*1.54)),.01-.061*k,.156-.028*k]
        m.beam(ribbon(j),ribbon(j+1),.018,trim,5,.012,19)
      }
    }
  }))
  const legs=sides.map(s=>part(root,mat,s*.043,.156,0,m=>{
    m.beam([0,0,0],[0,-.123,.011],.036,ink,8,.027)
    m.blob(0,-.131,.024,.032,.021,.058,cloth)
  }))
  root.pose=t=>{
    const beat=t*5.86+index*.94
    head.rotation.y=.279*Math.sin(beat*.53)
    arms.forEach((o,i)=>{
      o.rotation.x=drum?-.18+.61*Math.sin(beat*2+i*Math.PI):-.36+.55*Math.sin(beat+i*1.7)
      o.rotation.z=drum?sides[i]*.167:sides[i]*.14+.73*Math.sin(beat*.93)
      legs[i].rotation.x=sides[i]*.72*Math.cos(beat)
    })
  }
  return root
}
