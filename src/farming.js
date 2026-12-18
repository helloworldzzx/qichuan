import {BOOK} from './catalog.js'
import {idx,inside,hash} from './world.js'
import {regions,expansions} from './regions.js'
// Name, field guide, fruit colour, spring/summer/autumn yield, tree, winter yield.
export const CROPS={
 rice:['水稻','春播夏长，秋收',0xe8bc38],
 cabbage:['白菜','春秋两收',0xb8db74,1,.4,1.15],
 radish:['红萝卜','秋收最佳',0xcc3926,.8,.48,1.24],
 potato:['土豆','春薯丰产',0xe6b462,1.23,.6,.88],
 tomato:['番茄','盛夏挂果',0xea4629,.5,1.26,.82],
 pumpkin:['南瓜','秋瓜丰产',0xed902e,.42,.86,1.27],
 melon:['西瓜','夏日丰收',0x569644,.25,1.48,.57],
 grape:['葡萄','夏秋采摘',0x754382,0,.86,1.28],
 apple:['苹果','秋季挂果',0xd83b26,0,.35,1.55,true],
 pear:['梨树','夏末秋初采摘',0xf5d658,0,.8,1.18,true],
 plum:['青梅','春末夏初采摘',0xb4d147,.87,1.14,.25,true],
 cane:['甘蔗','四季可割，秋冬最甜',0xd5b05b,.88,.91,1.17, false,1.12],
 pineapple:['凤梨','夏秋结实',0xf39b27,.42,1.18,1.31],
 sweetPotato:['番薯','四季可挖，秋季丰产',0xde7449,1.08,.63,1.34,false,.79],
 samphire:['海芦笋','春季嫩芽丰产',0x92cc5c,1.42,1.03,.54],
 coconut:['椰子','四季挂果，暑季丰产',0xafbd44,.69,1.33,.88,true,.72],
 mango:['芒果','夏季盛果',0xffb428,.4,1.61,.61,true],
 banana:['香蕉','夏秋收蕉',0xffdd43,.55,1.09,1.36,true],
 millet:['糜子','春播，秋季丰产',0xe7b535,.78,.9,1.38],
 hami:['哈密瓜','暑季甜瓜丰产',0xf6c966,.34,1.55,.92],
 cumin:['孜然','春夏收籽',0xeac17d,1.19,1.26,.41],
 chickpea:['鹰嘴豆','春季丰产',0xd8b675,1.39,.61,.89],
 datePalm:['椰枣','夏末秋初采摘',0xbd4a1d,0,1.04,1.53,true],
 pomegranate:['石榴','秋季果熟',0xe8321d,0,.63,1.7,true],
 fig:['无花果','夏季盛果',0x853d68,.45,1.34,.87,true]
}
export const RECIPES={rice:'米酒',grape:'葡萄酒',apple:'苹果酒',pear:'梨酒',plum:'青梅酒',potato:'薯酒',
  cane:'甘蔗酒',pineapple:'凤梨酒',coconut:'椰子酒',mango:'芒果酒',
  millet:'黄米酒',datePalm:'椰枣酒',pomegranate:'石榴酒',fig:'无花果酒'}
export const isCrop=k=>k==='field'||k==='orchard'
export const isPlot=k=>isCrop(k)||k==='ranch'||k==='yard'
export const isFruit=k=>!!CROPS[k]?.[6]||k==='grape'
const localKeys=new Set(expansions.flatMap(r=>[...r.fields,...r.fruit]))
const native=Object.keys(CROPS).filter(k=>!localKeys.has(k))
const valley={fields:native.filter(k=>!isFruit(k)),fruit:native.filter(isFruit)}
export const cropsFor=(map,type)=>(regions[map]||valley)[type==='orchard'?'fruit':'fields']
export const localCrop=(map,key)=>cropsFor(map,isFruit(key)?'orchard':'field').includes(key)
export const recipesFor=map=>Object.keys(RECIPES).filter(k=>localCrop(map,k))
export const winterCrop=b=>!!CROPS[b.seedling]?.[7]
export const GROW_DAYS=8
export const raising=b=>b.type==='orchard'&&!!b.seedling&&b.growth<GROW_DAYS
export const fruitTree=b=>b.type==='orchard'&&!!CROPS[b.seedling]?.[6]&&!raising(b)
export const staffLimit=b=>isCrop(b.type)||b.type==='ranch'?Math.ceil(b.w*b.d/9):BOOK[b.type].staff
export const fieldCost=b=>({wood:Math.ceil(b.w*b.d*(b.greenhouse?2:.86)),...b.greenhouse?{stone:Math.ceil(b.w*b.d*.6),coin:b.w*b.d*2}:{}})
export function growing(b,season){
  if(!b.seedling)return false
  if(b.greenhouse)return true
  if(season===3)return winterCrop(b)
  if(raising(b))return true
  return b.seedling==='rice'?season<2||b.crop>0:!!CROPS[b.seedling][3+season]
}
export function cultivate(b,v,season,day) {
  if(b.seedling&&!b.greenhouse&&season===3&&!winterCrop(b)){v.out.food=v.rice=0;v.phase=b.type==='field'?'冬季休耕':'冬季休眠';return}
  if(!b.seedling||raising(b)){
    v.out.food=v.rice=0
    v.phase=!b.seedling?'待栽植':growing(b,season)?'育苗':'休眠'
    return
  }
  if(b.type==='field'&&b.growth<8){
    v.phase='育苗';v.out.food=v.rice=0;return
  }
  const rice=b.seedling==='rice',normal=rice&&!b.greenhouse,harvest=normal&&season===2
  const base=v.out.food*b.w*b.d/9
  const yieldRate=normal?0:season===3?CROPS[b.seedling][7]??.71:rice?.71:CROPS[b.seedling][3+season]||(b.greenhouse?.62:0)
  v.rice=normal&&season<2?base:0
  v.out.food=harvest&&v.active?b.crop/(90-day%90):base*yieldRate
  v.phase=!growing(b,season)?'休耕':harvest?'秋收':v.out.food?'采收':season?'生长':'播种'
}
export function trimCrops(s) {
  let over=Object.values(s.crops).reduce((a,b)=>a+b,0)-s.stock.food
  for(const key in s.crops){
    if(over<=0)break
    const used=Math.min(over,s.crops[key])
    s.crops[key]-=used
    over-=used
  }
}
export function tendForest(t,b) {
  const cells=[],logs=[]
  const thinning=t.s.day%8===7
  for(let z=b.z-5;z<b.z+b.d+5;z++)for(let x=b.x-5;x<b.x+b.w+5;x++){
    const i=idx(x,z)
    if(!inside(x,z)||t.at(x,z)||t.world.land[i].ground!=='grass'||t.world.land[i].water<.3||t.bridgeEnds.has(i))continue
    if(t.resources[i]==='wood'&&!t.s.clearing.includes(i))logs.push(i)
    if(t.resources[i])continue
    cells.push([i,(t.world.initial[i]==='wood'?0:1)+hash(i,t.s.day,b.id)])
  }
  if(thinning&&logs.length>55){
    const i=logs[Math.floor(hash(b.id,t.s.day,t.s.seed)*logs.length)]
    t.s.cleared[i]=1
    return true
  }
  const first=cells.sort((a,b)=>a[1]-b[1])[0]
  if(!first)return false
  t.s.cleared[first[0]]='tree'
  ;(t.s.sprouts??={})[first[0]]=t.s.day
  return true
}
