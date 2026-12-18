import { BOOK } from './catalog.js'
import { idx } from './world.js'
import {COAST,DESERT} from './regions.js'

export function terrainName(t,v){
  const type=t.s.map
  if(type===COAST)return v.ground==='water'?'海湾':v.ground==='hill'?'海崖':v.water<2?'沙滩':'海岸平地'
  if(type===DESERT)return v.ground==='water'?'泉水':v.ground==='hill'?'沙丘':v.water<5?'绿洲':'沙地'
  return {hill:'山地',grass:'平地',water:'水域'}[v.ground]
}
export function surveyColor(map,v){
  const {ground,h,water}=v
  if(map===COAST)return ground==='water'?(water< -2?'#267f98':'#62bdb5'):
    ground==='hill'?(h>1?'#52605e':'#718064'):water<2?'#f2d69c':'#9eb565'
  if(map===DESERT)return ground==='water'?'#3eaca7':ground==='hill'?(h>1?'#aa5734':'#d89551'):
    water<4?'#9ca856':'#eed092'
}
export function mapLayer(t,i){
  const base=MAP_LAYERS[i]
  if(!t.region)return base
  const coast=t.s.map===COAST
  if(i===0)return {...base,legend:[...base.legend.slice(0,6),...(coast?
    [['#52605e','海崖'],['#267f98','海湾']]:[['#d89551','沙丘'],['#3eaca7','泉水']])]}
  if(i===1)return {...base,text:coast?'海滩多沙，向内陆走几格再开田更适合耕作。':'泉边绿洲地力高。远离泉水时，记得为新田配水井或筒车。'}
  if(i===2)return {...base,text:coast?'井与筒车可灌溉增产，台风天需另修护岸堤。':'井与筒车可额外增产 30%，还能抵御热浪。仅仅临水不能抵御热浪。'}
  if(i===4&&coast)return {...base,text:'护岸堤保护周围 6 格的产业免受水患，也能让露天田园在台风中照常生产。'}
  if(i===5){
    const structure=BOOK[t.region.shelter].name
    return {name:'防风',legend:[['#194d55',structure],['#54b58c','已挡风'],['#e6c285','无防护'],['#c3402c','露天田园易受损'],['#387bb0','大棚']],
      text:structure+'可保护 '+t.region.radius+' 格内的露天田园。'+(coast?'台风中失去防护会减产 35%。渔舍与商埠仍受风浪影响。':'风沙减产 15%，沙暴减产 45%。井与筒车只能抗热浪。')}
  }
  return base
}

// Survey colours and labels are derived from the very same plots and rules used by Town.
export const MAP_LAYERS=[
  {name:'全境',legend:[['#bb3021','里正堂'],['#e4d1ad','民居'],['#edb637','田园'],['#845138','产业'],['#4d7041','林木'],['#857963','露岩'],['#5a6354','山地'],['#508d92','水域']]},
  {name:'地力',legend:[['#20644f','95% 起'],['#73a364','85% 起'],['#d3cb72','75% 起'],['#bf8456','低于 75%']],text:'田园按占地的平均地力增产。沿溪多沃土，开垦前也要留意汛情。'},
  {name:'水利',legend:[['#295f95','井与筒车'],['#32a59b','可抗旱'],['#82c986','仅近水'],['#d7ad6d','缺灌溉']],text:'井与筒车能抵御酷暑。近水也可增产，但遇到旱热仍可能减产。'},
  {name:'路网',legend:[['#fff3b2','主路'],['#966953','断路'],['#378f79','已接通'],['#d16643','待接通']],text:'从里正堂沿道路向外连通。隔河需修桥，未通主路的产业产能仅有七成二。'},
  {name:'防汛',legend:[['#245747','护岸堤'],['#54ac87','受保护'],['#db994b','易涝地'],['#b83428','涉险产业']],text:'临水产业可能被淹。护岸堤覆盖周围 6 格，损坏的作坊需单独修缮。'}
]
export function survey(t,mode=0) {
  const layer=mapLayer(t,mode),blanks=['#bcb789','#5e6a58','#508d92']
  const memo=new Map()
  function classify(b,occupied) {
    const d=BOOK[b.type]
    if(mode===1)return null
    if(mode===2) {
      if(b.type==='well'||b.type==='wheel')return 0
      if(t.irrigated(b))return 1
      return t.panorama(b,2).water?2:3
    }
    if(mode===3) {
      if(!occupied)return null
      if(d.path)return t.roads.has(idx(b.x,b.z))?0:1
      if(d.beds||d.staff||b.type==='hall'||b.left)return t.links(b)?2:3
      return null
    }
    if(mode===4) {
      if(b.type==='levee')return 0
      if(t.nearby(b,'levee',6))return 1
      if(t.floodRisk(b))return d?.staff?3:2
    }
    if(mode===5&&t.region){
      if(b.type===t.region.shelter&&!b.left)return 0
      if(b.greenhouse)return 4
      if(t.windShield(b))return 1
      return d?.farm&&!b.left?3:2
    }
    return null
  }
  return t.world.land.map((tile,i)=>{
    const b=t.byCell[i],{x,z,ground,fertility}=tile
    const h=ground==='hill',w=ground==='water',grass=!h&&!w
    const name=b?BOOK[b.type].name:t.resources[i]==='wood'?'林木':t.resources[i]==='stone'?'露岩':terrainName(t,tile)
    let n=null
    if(mode&&grass||mode===3&&b) {
      if(mode===1)n=fertility>=.95?0:fertility>=.85?1:fertility>=.75?2:3
      else if(b) {
        if(!memo.has(b.id))memo.set(b.id,classify(b,true))
        n=memo.get(b.id)
      } else n=classify({x,z,w:1,d:1},false)
    }
    const data=layer.legend[n]
    const desc=!mode||mode===1?grass?'地力 '+Math.floor(fertility*100)+'%':'':data?.[1]||''
    return {x,z,name,desc,color:data?.[0]||surveyColor(t.s.map,tile)||blanks[h?1:w?2:0],group:n}
  })
}
