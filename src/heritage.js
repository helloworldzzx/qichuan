import { line } from './world.js'
import { BOOK } from './catalog.js'
// A fixed starting valley. The old town uses the same footprints and terrain checks as a player.
export const DEADLINE=720
export function oldTown(t) {
  const s=t.s
  s.rule=2
  s.rank=4
  const set=(k,x,z,r=0,lv=1)=>{
    const result=t.place(k,x,z,r)
    if(!result.ok)throw new Error(BOOK[k].name+' ('+x+','+z+') '+result.msg)
    result.b.lv=lv
    return result.b
  }
  // The historical plan deliberately leaves landscaped gaps in these lanes.
  const road=(x,z,xx,zz)=>t.sweep('road',line({x,z},{x:xx,z:zz}).filter(p=>!t.at(p.x,p.z)))
  // The threshing grounds and the west gate
  set('field',15,19)
  set('field',18,29)
  set('field',15,29)
  set('barn',13,20,1)
  set('stone',10,18)
  set('forest',9,26)
  set('fuel',12,26,2)
  set('well',18,23)
  set('market',15,23)
  set('theater',16,26,2)
  set('gate',16,25)
  set('house',12,23,0,2)
  set('court',9,22)
  set('house',9,29,0,2)
  set('court',12,29,1)
  set('garden',10,20)
  set('clinic',12,18)
  set('well',12,22)
  // The tower overlooks the former magistrate's garden
  set('pagoda',25,17)
  set('park',22,17)
  set('dock',25,20)
  set('house',22,20,0,2)
  set('lantern',24,21)
  set('lantern',25,22)
  set('ginkgo',25,16)
  set('maple',28,19)
  set('maple',24,16)
  set('cherry',14,23)
  set('lantern',14,24)
  set('lantern',15,22)
  set('lantern',14,28)
  set('fish',16,32)
  set('wheel',22,29)
  set('bridge',21,32,1)
  set('willow',33,24)
  set('pavilion',22,36)
  set('hearth',24,36)
  // Silk and tea district across the river
  set('school',35,20,3)
  set('bamboo',33,21)
  set('bamboo',33,22)
  set('pool',35,18)
  set('pine',36,28)
  set('teahouse',35,26,2)
  set('tea',37,26)
  set('tea',37,23)
  set('court',35,29,3)
  set('well',33,27)
  set('weave',32,30,1)
  set('mulberry',30,33)
  set('mulberry',32,33)
  set('gather',39,29,2)
  set('fish',32,28,3)
  set('house',35,33)
  set('house',37,33)
  set('lantern',34,35)
  set('lantern',36,32)
  set('willow',30,31)
  set('willow',18,32)
  set('willow',25,28)
  set('cherry',24,34)
  set('cherry',33,26)
  set('pine',17,18)
  set('cherry',20,18)
  set('maple',13,22)
  set('lantern',18,28)
  set('cherry',24,29)
  set('bamboo',25,23)
  set('cherry',26,26)
  set('willow',28,22)
  set('ginkgo',15,28)
  set('maple',20,28)
  set('pine',19,18)
  set('cherry',12,28)
  set('wall',35,32)
  set('wall',37,32)
  set('wall',36,35)
  road(8,25,14,25)
  road(8,20,8,29)
  road(8,21,9,21)
  road(9,18,9,20)
  road(16,22,11,22)
  road(14,19,14,24)
  road(11,25,11,31)
  road(8,28,21,28)
  road(21,25,21,39)
  road(18,17,20,17)
  road(24,16,24,21)
  road(26,22,27,22)
  road(34,16,34,36)
  road(34,25,41,25)
  road(34,32,30,32)
  road(34,28,42,28)
  road(38,28,38,32)
  road(35,35,39,35)
  road(21,35,29,35)
  road(21,36,21,35)
  road(21,38,26,38)
  road(21,39,30,39)
  road(30,39,30,35)
  road(29,35,34,35)
  road(37,36,34,36)
  road(41,25,41,28)
  set('moon',34,21)
  set('corridor',26,22)
  set('gate',34,29,1)
  // The county has existing housing for the flood survivors and their children.
  set('house',40,23)
  set('house',39,33,2)
  for(const b of s.buildings)if(BOOK[b.type].beds)b.lv=3
  s.rule=3
  s.rank=3
  t.hall.lv=3
  s.day=90
  s.blessing='craft'
  s.builders=3
  s.heritage={paid:{coin:0,food:0,wood:0,silk:0},result:''}
  for(const k of Object.keys(s.monthIn))s.monthIn[k]=s.monthOut[k]=0
  s.name=s.name||'长汀县'
  while(t.pop<46)t.person(t.pop%7===0?11:19+t.pop%24)
  s.stock={...s.stock,tools:64,food:209,wood:61,stone:26,fuel:27,herb:19,tea:4,silk:3,coin:142}
  s.mood=53;s.health=67
  s.morale=-12
  for(const b of t.built) {
    if(b.type==='field'){b.crop=34;b.seedling='rice';b.growth=8}
    if(['field','fish','dock','fuel','forest','hearth','market','weave','garden'].includes(b.type))b.damage=32
  }
  s.stats.built=0
  s.notices=[]
  t.events=[]
  s.quest=0
  t.log('洪水初退，乡人托你修缮旧县，支援下游。','info',false)
  t.log('可在工坊详情消耗木石提前修复。两度越冬前完成重建与物资调运。','info',false)
}
export const RELIEF={food:720,wood:270,silk:78,coin:1900}
export function reliefGoals(t) {
  const a=t.s.heritage
  if(!a)return []
  return [['人口',t.pop,72,'house'],['民心',Math.floor(t.s.mood),80,'mood'],['现存八景',t.scenic.size,6,'sights'],
    ['行商委托',t.s.stats.deals,6,'trade'],['济民物资',Object.keys(RELIEF).filter(k=>a.paid[k]>=RELIEF[k]).length,4,'relief']]
}
