import {Brush} from './mesh.js'

const gold=0xffc246,amber=0xeb8220,red=0xe8371a,ruby=0xa71626,ivory=0xfff0b8,
  ink=0x302034,teal=0x129886,jade=0x56e8c8
const sides=[-1,1]
const {sin,cos}=Math

function head(m,tier){
  // Carved brow, open jaws and separate curving moustaches.
  m.blob(0,.043,.013,.231,.21,.244,red,19,.035)
  m.blob(0,-.058,.229,.19,.076,.194,ink,0,.019)
  m.blob(0,-.124,.204,.201,.043,.187,ruby,19,.021)
  m.blob(0,-.11,.291,.141,.025,.099,0xff6771)
  m.blob(0,.015,.227,.185,.085,.178,gold,19,.015)
  m.blob(0,.071,.285,.168,.06,.109,red,19,.034)
  for(let i=-3;i<=3;i++){
    const x=i*.039,z=.372-.005*i*i
    m.post(x,-.063,z,.013,.046,ivory,6,.021)
    const l=.128+.065*cos(i*.63)+.014*tier
    m.beam([x,-.135,z-.051],[x*1.36,-.147-l,z-.128],.017,i%2?gold:ivory,5,.004)
  }
  for(const s of sides){
    // Antlers fork above the mane. Higher ranks gain coral tines and gems.
    const tip=[s*(.192+.014*tier),.362+.041*tier,-.231]
    m.beam([s*.098,.148,-.064],[s*.178,.309,-.101],.045,amber,8,.032)
    m.beam([s*.178,.309,-.101],tip,.032,gold,7,.009)
    m.beam([s*.153,.263,-.084],[s*.199,.382,-.032],.021,gold,7,.008)
    if(tier>=2)m.beam([s*.199,.346,-.166],[s*.289,.432,-.123],.023,ivory,6,.005)
    m.blob(s*.19,.09,-.077,.089,.107,.055,ruby,19)
    m.blob(s*.215,.115,-.048,.063,.069,.036,tier?teal:gold,19)
    for(const [x,y,z,r,c] of [[.139,.123,.145,.108,ruby],[.142,.127,.161,.095,gold],
      [.148,.124,.185,.077,ivory],[.155,.12,.231,.052,ink],[.168,.143,.269,.015,ivory]]){
      m.blob(s*x,y,z,r,r,r*.812,c,19,.008)
    }
    m.beam([s*.059,.172,.22],[s*.178,.227,.166],.026,tier>=1?jade:ivory,7,.038)
    m.beam([s*.178,.227,.166],[s*.27,.246,.037],.037,ivory,7,.005)
    m.blob(s*.086,.097,.335,.047,.032,.051,amber)
    m.blob(s*.086,.107,.358,.027,.017,.034,ink)
    m.post(s*.145,-.104,.31,.003,.095,ivory,7,.025)
    for(let j=0;j<6+tier;j++){
      const y=.152-.033*j
      m.beam([s*.136,y,.086],[s*(.28+.024*sin(j)),y-.075,-.165-.047*cos(j)],.044,
        [gold,amber,red,ivory][j%4],6,.007,19)
    }
    const w=t=>[s*(.12+.193*t+.051*sin(4*t)),.009-.127*sin(t*4.45),.345+t*.138]
    for(let j=0;j<9;j++)m.beam(w(j/9),w((j+1)/9),.013-j*.001,ivory,5,.012-j*.001)
  }
  m.blob(0,.208,.108,.074,.084,.065,gold,19)
  m.blob(0,.213,.146,.052,.056,.041,tier>=2?jade:ruby,19)
  if(tier>=3)for(let i=-2;i<=2;i++){
    const a=[i*.041,.188,.016],b=[i*.056,.363-i*i*.021,.031]
    m.beam(a,b,.014,gold,6)
    m.blob(...b,.024,.029,.024,i%2?red:teal,19)
  }
}
export function dragonSection(mat,j,size){
  const m=new Brush(j+70),tier=size.ornament,tail=size.sections-1-j
  const r=(.139+tier*.006)*Math.min(1,.48+tail*.19)
  const silk=tier>=3&&j%3===1?teal:j%2?red:0xfa6722
  if(!j)head(m,tier)
  else{
    m.blob(0,0,0,r,r,.216,silk,19,.012)
    m.beam([0,0,-.04],[0,0,.015],r*.984,gold,14,r*.986,19)
    m.blob(0,-.67*r,0,.84*r,.393*r,.167,ivory,19,.029)
    for(const s of sides){
      for(let k=-1;k<=1;k++){
        const y=k*r*.45,x=s*r*(k?.866:.973),z=k===0?-.038:.015
        m.blob(x,y,z,.025,.047,.085,gold,19,.03)
        m.blob(x+s*.008,y,z-.026,.022,.036,.068,k===0&&tier?teal:ruby,19,.02)
      }
      m.beam([s*r*.76,-r*.48,-.027],[s*r*.94,-r*1.37,-.106],.016,gold,5,.005)
      if(tier>0)m.blob(s*r*.94,-r*1.39,-.105,.018,.035,.019,tier>=2?jade:red,19)
      if(tier>=2)for(let k=0;k<tier;k++){
        const y=(k-1.5)*r*.328
        m.beam([s*r*.694,y,-.064],[s*r*1.04,y+.017,-.14],.022,k%2?ivory:amber,5,.004,19)
      }
    }
    const height=(.11+tier*.016)*(j%3===0?1.23:1)
    m.beam([0,r*.76,.062],[0,r+height,-.13],r*.396,amber,7,.004,19)
    m.beam([0,r*.91,.083],[0,r+height*.86,-.075],r*.264,gold,6,.006,19)
    if(!tail)for(let k=-3;k<=3;k++){
      const a=k*.32
      m.beam([0,0,0],[sin(a)*.113,.115*cos(a),-.224],.053,k%2?gold:red,6,.036,19)
      m.beam([sin(a)*.113,.115*cos(a),-.224],[sin(a)*.238,.276*cos(a),-.422],.037,
        k%2?amber:tier?teal:red,6,.003,19)
    }
  }
  // The translucent silk is illuminated from within at night.
  m.kinds.fill(20)
  return m.mesh(mat,false)
}
