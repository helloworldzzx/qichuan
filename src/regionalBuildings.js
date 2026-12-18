import {BOOK} from './catalog.js'
import {COAST} from './regions.js'
import {isPlot,isCrop} from './farming.js'
import {regionalKit,sides,beam,ivory,rose,blue,clay} from './regionalKit.js'
import {regionalHall,regionalHouse,court,academy,storehouse,crate} from './regionalHomes.js'
import {regionalField,perennial} from './regionalFarms.js'
import {workshops,workshop,market,theater,wharf,waterworks,enclosure} from './regionalTrade.js'
import {streetTree,streetscape} from './regionalStreets.js'
import {gardens} from './regionalGardens.js'

function buildingSite(k,b){
  const {m,sea}=k,t=b.type
  const w=(t==='bridge'?Math.max(b.w,b.d):isPlot(t)||b.merged?b.w:BOOK[t].w)/2-.064
  const d=(isPlot(t)||b.merged?b.d:BOOK[t].d)/2-.064,road=t==='road'||t==='dirt'
  if(!b.clear?.length)m.box(0,.019,0,w*2,.062,d*2,sea?0xc8965f:0xc97938,5)
  if(!road||b.clear?.length)for(const s of sides){
    m.box(0,.063,d*s,w*2,.021,.033,sea?ivory:0xffdb79)
    m.box(w*s,.063,0,.033,.021,d*2,sea?ivory:0xffdb79)
  }
  if(road)return
  k.pennant(-w,0,d,.914,sea?blue:rose)
  if(b.clear?.length)return
  for(const a of sides){
    for(const s of sides)m.post(w*s,.05,d*a,.034,.86,beam,6)
    m.beam([-w,.153,d*a],[w,.69,d*a],.026,k.wood)
    m.box(0,.531,d*a,2*w+.036,.047,.055,k.wood)
    m.box(w*a,.748,0,.048,.047,2*d+.034,k.wood)
  }
  if(sea){
    for(let i=0;i<4;i++)m.box(.073,.098+i*.076,0,w*1.39,.071,.392,m.color(0xa4653c))
    crate(k,-w*.41,.056,d*.524,.755)
  }else{
    for(let i=0;i<2;i++)for(let j=0;j<3-i;j++)m.box((j-1+i*.5)*.246,.143+i*.181,-.126,.235,.172,.315,m.color(clay))
    k.jar(.166,.057,.174,.131)
  }
}

export function localBuilding(m,b,stage,animated,map,archHeight){
  const k=regionalKit(m,map===COAST),t=b.type
  if(b.clear?.length||b.left)buildingSite(k,b)
  else if(t==='warehouse'||t==='barn')storehouse(k,b)
  else if(b.merged||t==='court')court(k,b)
  else if(t==='school')academy(k,b)
  else if(t==='hall')regionalHall(k,b)
  else if(t==='house')regionalHouse(k,b)
  else if(isCrop(t))regionalField(k,b,stage)
  else if(BOOK[t].farm)perennial(k,b,stage)
  else if(t==='ranch'||t==='yard')enclosure(k,b)
  else if(t==='market')market(k,b)
  else if(t==='theater')theater(k,b)
  else if(t==='dock'||t==='fish')wharf(k,b)
  else if(t==='wheel')waterworks(k,b,animated)
  else if(workshops.includes(t))workshop(k,b)
  else if(BOOK[t].plant)streetTree(m,k.sea,b)
  else if(!streetscape(k,b,archHeight)&&!gardens(k,t))throw new Error('缺少当地建筑模型 '+t)
  return m
}
