import {stockOf} from './herds.js'
import {diversionPanel,invitation} from './diversionPanel.js'
import {wonTrial} from './diversions.js'
import {songs} from './scores.js'
import {dailyWork} from './labor.js'
import { BOOK, GOODS, KEYS, LEVELS, RANKS, RULES, POLICIES, WEATHER, SEASONS, FESTIVALS } from './catalog.js'
import {filled,depotSize} from './depots.js'
import {plot,living} from './atlas.js'
import {summary,slotTitle,originName,pack} from './storage.js'
import {atlas} from './riverMap.js'
import {COAST,weatherNotes} from './regions.js'
import {verses} from './scroll.js'
import {localVerse} from './regionalAlmanac.js'
import {CROPS,staffLimit} from './farming.js'
import {feasts} from './festive.js'
import {TERMS} from './sim.js'
import { MAPS, Valley, clamp } from './world.js'
import {termStart,monthName,feastIndex,celebrated,lanternDay} from './lunisolar.js'
import { YEAR,MONTH,SEASON,DAY_SECONDS,date,number,list,dateWeather,pct,stamp,sum } from './sim.js'
import { art,icon } from './icons.js'
import { DEADLINE, RELIEF, reliefGoals } from './heritage.js'
import { MAP_LAYERS,mapLayer } from './survey.js'
import { $, esc, frame, btn, ib, cost, goals, num, delta, decimal, chinese, priority, stepper,goodsRow,description } from './interface.js'
const TAB=(items,index)=>`<div class="tabs">${items.map((v,i)=>btn('panel '+i,v,i===index?'current':'')).join('')}</div>`
const block=(head,html,cls='')=>`<section class="card ${cls}">${head?`<h4>${head}</h4>`:''}${html}</section>`
const note=html=>`<p class="caption">${html}</p>`
const badge=(k,v,cc='')=>`<span class="stat ${cc}"><small>${k}</small><b>${v}</b></span>`
const stats=(rows)=>`<div class="stats">${rows.map(a=>badge(...a)).join('')}</div>`
const row=(k,v)=>`<div class="subrow"><span>${k}</span>${v}</div>`
const tune=(act,v,items)=>`<div class="radio">${items.map((name,i)=>btn(act+' '+i,name,i===v?'current':'')).join('')}</div>`
const pages=(arr,tab)=>TAB(arr.map(a=>a[0]),tab)+arr[tab][1]()
const title=t=>esc(t.s.name)+' · '+LEVELS[t.s.rank-1]
const sub=t=>stamp(t.s.day)+'　'+MAPS[t.s.map][0]+'　'+RULES[t.s.rule][0]
const blessings={farm:['劝课农桑','所有田园产量增加 22%'],craft:['百工争巧','木、石、柴、炭和织坊产量增加 25%'],trade:['开市通商','户税增加 25%，商品卖价增加 12%']}
function council(g) {
  const t=g.town,s=t.s,r=RANKS[s.rank-1]
  const stage=()=>{
    const req=t.rankStatus(),ok=r&&req.every(v=>v[1]>=v[2])&&t.afford(r.cost)
    const advantages=Object.entries(blessings).map(([id,[name,effect]])=>btn('bless '+id,`<strong>${name}</strong><small>${effect}</small>`,id===g.blessing?'selected':'')).join('')
    return `<div class="pair"><div class="enlarge">
      <div class="showcase">${g.ui.pic('hall')}<div><h3>${title(t)} ${ib('open rename','edit','更改村名')}</h3>${note(sub(t))}</div></div>
      ${stats([['人口',t.pop],['民心',number(s.mood)],['景致',t.beauty]])}
      ${block('升迁之路',`<div class="ladder">${LEVELS.map((label,i)=>`<span class="${i<s.rank?'reached':''}">${label}</span>`).join('')}</div>`)}
      ${s.blessing?block('乡约 · '+blessings[s.blessing][0],note(blessings[s.blessing][1])):''}
      </div>
      ${t.hall.expansion?block('正在扩建为'+LEVELS[s.rank],note('工匠还需 '+decimal(t.hall.expansion.left)+' 工日。')+btn('locate '+t.hall.id,'查看工地','goldbtn')):r?block('扩建为'+LEVELS[s.rank],`<div class="goalrows">${goals(req)}</div>${row('备料',cost(r.cost,t))}${note(r.desc)}
        ${s.rank===1?'':btn('rankup','扩建聚落','wide goldbtn','',!ok)}`):block(t.free?'自在营造':'名邑已成',note(t.free?'本局物资不限，建筑即刻落成。':'书香遍野，商旅云集，已誉满一方。仍可继续经营并壮大聚落。')+btn('open log','翻阅乡志','wide goldbtn'))}</div>
      ${s.rank===1&&!t.hall.expansion?`<h4 class="subtitle">立下乡约 <small>升为乡里时择一项，长久生效</small></h4><div class="choices">${advantages}</div><div class="foot">${btn('rankup','立约，扩为乡里','goldbtn','',!ok)}</div>`:''}`
  }
  const wellbeing=()=>stats([['民心',number(s.mood)],['趋向',number(t.target)],['健康',number(s.health)],['可住',t.beds+' 人'],['空床',Math.max(0,t.beds-t.pop)]])+
    `<div class="pair">${block('民心所系',t.moodFactors.map(([why,x])=>row(why,delta(x))).join('')+note('民心每日向目标靠近，高于 80 全村增产 8%，低于 45 减产 20%。'))}
    ${block('乡民来去',`<p>每隔两三年，秋天会有一批难民申请落户。可全部接纳、接纳一部分或送往邻县。首次来访在元年秋天。</p>
    ${s.lodging?'<p>里正堂暂时安置了 '+s.lodging.count+' 人。请在 '+(s.lodging.until-s.day)+' 日内补足床位。</p>':''}
    <p>季节交替时，村里添丁需满足以下条件。</p><div class="goalrows">${goals([['空床',Math.max(0,t.beds-t.pop),1,'house'],['口粮天数',t.daysFood,10,'fish'],['民心',Math.floor(s.mood),61],['健康',Math.floor(s.health),66,'clinic']])}</div>
    ${note('饥寒伤身，民心过低会使村民离乡。接纳难民前记得查看安置后的空床和每日耗粮。')}
    ${row('近井居民',t.healthReach+' 人')}${row('健康日常变化',delta(t.healthDelta))}
    ${note('为民居就近建井，或让医馆开诊，可改善健康。每级在营医馆能照料 32 人。')}`)}</div>`
  const policy=()=>`<div class="rows">${Object.entries(POLICIES).map(([k,[name,opts,detail]])=>block('',`<div class="linepair"><strong>${name}</strong>${tune('policy '+k,s.policy[k],opts)}<span>${detail[s.policy[k]]}</span></div>`)).join('')}</div>`+stats([['日需口粮',decimal(t.needFood)],['日需柴薪',decimal(t.needFuel)],['下月户税',t.tax+' 文'],['民心趋向',number(t.target)]])+note('此处颁行的政令即日生效，可随时调整。村民的感受会在几日内逐渐改变。')
  return frame('里正堂',pages([['聚落扩建',stage],['民心与安居',wellbeing],['村中政令',policy],['四时节会',()=>festivals(g)]],g.panelTab),'议一村之事，定四时之计')
}
function festivals(g) {
  const t=g.town,s=t.s,{f,goals:needs,reason}=t.festivalPlan()
  const active=t.festival>=0,season=active?t.festival:t.now.season,show=FESTIVALS[season]
  const cards=FESTIVALS.map((event,i)=>`<section class="fest-tile scene${[1,3,7,6][i]} ${season===i?'now':''}">
    ${g.ui.pic(['cherry','lantern','theater','teahouse'][i])}
    <small class="${s.fest.marks.includes(i)?'inked':''}">${SEASONS[i]}</small>
    <strong>${event.name}</strong></section>`).join('')
  const invite=active?`<h3>${show.name} · 还余 ${s.fest.until-s.day} 日</h3>
    <p>${show.poem}</p>${note(show.effect+'。节会期间民心趋向增加 8。')}
    ${btn('festivalView',icon('camera')+' 夜游村庄','goldbtn wide')}`:
    `<h3>${f.name}　<small>${SEASONS[season]}季</small></h3><p>${f.poem}</p>
    ${note(f.effect+'。'+(season===2?'此刻可获 '+t.scenic.size*30+' 文。':''))}
    ${row('筹备',t.free?'自在模式免费':cost(f.cost,t))}
    ${btn('celebrate',reason||'开席庆贺','wide goldbtn','',!!reason)}`
  return `<div class="fest-tiles">${cards}</div>
    <div class="pair">${block('',invite)}${block('节会印记　'+s.fest.marks.length+' / 4',
      (!active&&!t.free?goals(needs):'')+note('每季可办一次，持续三十日。其间街巷悬灯，民心趋向增加 8。集齐四季节印，此后每月多得 40 文游资。'))}</div>
    <div class="foot">${btn('open calendar','四时节令','light')}${btn('close','返回聚落','light')}</div>`
}
function residents(g) {
  const t=g.town,s=t.s,n=t.pop
  const working=t.available.filter(p=>p.task==='生产').length,site=t.available.length-working-t.idle
  const info=stats([['居民',n+' 人'],['生产',working],['营造',site],['空闲',t.idle],['孩童',n-t.adults.length],['病休',t.adults.length-t.available.length]])
  const jobs=()=>{
    const workers=[...t.sites,...t.built.filter(b=>!b.expansion&&BOOK[b.type].staff)]
    const briefing=t.sites.length?t.sites.length+' 处工程 · '+t.workers.length+' 人已派往工地':'目前没有工程'
    return block('',row('优先留给工程',stepper('builder',s.builders,1,9))+note('先给工程留人，再按优先级安排生产。空闲成年人自动支援所有工地，施工人数越多，工期越短。清地每格一人，搬料每趟一人。整备的工匠会先到工地，等材料运到就开工。')+
      row(briefing,t.short?'生产岗位还缺 '+t.short+' 人':'生产岗位已配齐'))+
    `<div class="table-wrap"><table><thead><tr><th>工位</th><th>状况</th><th>在岗</th><th>人数上限</th><th>优先级</th><th>调度</th></tr></thead><tbody>${workers.map(b=>{
      const v=t.info(b),d=BOOK[b.type]
      const task=b.expansion||b
      const phase=v.crew?(v.crew.length?(b.clear?.length?'清地 · 余 '+b.clear.length+' 格':b.haul?'搬料 '+v.crew.length+' 人'+(v.staging.length?' · 整备 '+v.staging.length+' 人':''):(b.expansion?'扩建':'施工')+' · 到齐约 '+Math.ceil(task.left/dailyWork(t,b))+' 日'):'等候人手'):''
      const lack=!b.left&&!b.expansion&&(!v.reason||v.reason==='缺人手')&&v.people.length<b.limit
      return `<tr class="${lack?'short-row':''}"><td>${btn('locate '+b.id,(b.merged&&d.beds?'四合院':d.name)+icon('pin'),'inline-link')}</td><td class="${v.reason?'muted':'plus'}">${v.crew?phase:lack?'缺 '+(b.limit-v.people.length)+' 人':v.reason||'工作中'}</td>
      <td>${v.crew?v.crew.length+v.staging.length:v.people.length}</td><td>${b.left||b.expansion?'自动增派':stepper('limit '+b.id,b.limit,0,staffLimit(b))}</td>
      <td>${priority(b)}</td><td>${b.left||b.expansion?'—':btn('halt '+b.id,b.paused?'复工':'停工','textbtn')}</td></tr>`
    }).join('')}</tbody></table></div>`
  }
  const who=()=>`<div class="table-wrap"><table><thead><tr><th>姓名</th><th>年龄</th><th>住处</th><th>营生</th><th>需求</th></tr></thead><tbody>${s.people.map(p=>{
    const b=t.get(p.job),home=t.get(p.home)
    return `<tr><td>${btn('person '+p.id,esc(p.name),'inline-link')}</td><td>${p.age} 岁</td><td>${home?btn('locate '+home.id,BOOK[home.type].name+' '+home.id+icon('pin'),'inline-link'):t.personInfo(p).needs.includes('暂借宿里正堂')?'借宿里正堂':'无住所'}</td>
      <td>${b?btn('locate '+b.id,t.personInfo(p).role+' · '+BOOK[b.type].name,'textbtn'):p.age<16?'孩童':p.sick?'休养':g.view.life.actors.get(p.id)?.activity||'空闲'}</td><td>${t.personInfo(p).needs.join(' · ')||'安康'}</td></tr>`
    }).join('')}</tbody></table></div>`
  return frame('户籍与劳役',info+pages([['分派人手',jobs],['住户名册',who]],g.panelTab),title(t)+'　已有 '+t.beds+' 张床位')
}
import {trend} from './trends.js'
function stock(g) {
  const t=g.town,s=t.s,tab=g.panelTab,month=s.stats.months.at(-1)
  const values=()=>{
    const current=tab===0,m=tab===1?s:month
    const daily=`<th>库存</th><th>预计产出</th><th>预计消耗</th><th>日净增</th>`
    const history=`<th>入账</th><th>支出</th><th>结余</th><th>库存</th>`
    if(!m&&!current)return note('第一个月尚未结束。每月结束后记入账簿。')
    return `<div class="table-wrap"><table class="inventory"><thead><tr><th>物资</th>${current?daily:history}</tr></thead><tbody>${KEYS.map(k=>{
      const plus=current?t.production[k]:tab===1?s.monthIn[k]:month.in[k]
      const minus=current?t.consumption[k]:tab===1?s.monthOut[k]:month.out[k]
      const value=(tab===2?m:s).stock[k]
      const amount=`<td><b>${num(value)}</b> ${!current||k==='coin'?'':`<small>　余 ${num(t.capacity(k)-value)} 格</small>`}</td>`
      return `<tr><td><div class="iname">${art(k)} ${GOODS[k].name}</div></td>${current?amount:''}<td>${decimal(plus)}</td><td>${decimal(minus)}</td><td>${delta(plus-minus)}</td>${current?'':amount}</tr>`
    }).join('')}</tbody></table></div>`+note(current?'预估已扣除居民口粮、取暖和工坊用料。月税、建造和商贸另记。'+(t.region?'各地作物分批入库':'稻谷秋季入库')+'，余粮超出库容会损失。':'入账含产出、交易、拾取和奖励，支出含营造与日常消耗。')
  }
  const history=()=>{
    const controls=[['days','日'],['months','月'],['years','年']].map(([k,n])=>btn('period '+k,n,(g.period||'months')===k?'goldbtn':'light')).join(' ')
    const chart=k=>{
      const color=({food:'#9e7230',pop:'#267956',wood:'#975731',coin:'#b48824'})[k]||'#35757a'
      return block(k==='pop'?'人口（人）':GOODS[k].name+'（'+GOODS[k].unit+'）',trend(g,k,color))
    }
    return '<div class="trend-tools">'+controls+'<small>图内滚轮缩放 · 拖动平移 · 双击还原</small></div>'+
      '<div class="trend-grid">'+['pop',...KEYS].map(chart).join('')+'</div>'+note('悬停查看日期和数值。每张图独立缩放，最少保留两个时间点。')
  }
  const days=t.needFuel?number(s.stock.fuel/t.needFuel):number(s.stock.fuel/(Math.max(1,t.pop)*.105*t.hard*(s.map===COAST?.5:1)))
  const cropLine=t.region?['田园存粮',num(sum(Object.values(s.crops),n=>n))+' 担']:['待收稻谷',num(sum(t.groups.field||[],b=>b.crop))+' 担']
  const prelude=stats([['现粮可吃',t.free?'不限':t.daysFood+' 日'],['存柴可御寒',t.free?'不限':days+' 日'],cropLine,['月税',t.tax+' 文']])
  const monthly=()=>block('下月结算',row('户税及游资',delta(t.tax+t.visitors)+' 文')+row('工钱与公费',delta(-t.expenses)+' 文')+row('历月欠付',num(s.dues)+' 文')+row('预计钱款净增',delta(t.tax+t.visitors-t.expenses-t.feeOwed)+' 文')+
    row('存粮折损',decimal(t.spoilage*100)+'%')+note('工钱和公费随建筑、扩建和聚落等级增加。欠付工钱会影响民心，月初有余钱时自动补足。每月粮食会损耗，夏季较多，有粮仓可减损 68%。'))
  const depots=()=>['barn','yard','warehouse'].map(kind=>block(BOOK[kind].name,t.stores[kind].map(b=>row(
      btn('locate '+b.id,BOOK[b.type].name+(b.type==='yard'?'':' · '+b.lv+' 级')+' #'+b.id+icon('pin'),'inline-link'),
      decimal(filled(b,kind))+' / '+depotSize(b)+(kind==='barn'?' 担':' 份'))).join(''))).join('')+
    block('田产明细',note('下列作物已计入总粮食，酒厂按所选酒方领料。')+Object.entries(s.crops).filter(([,n])=>n>.001).map(([k,n])=>row(CROPS[k][0],decimal(n)+' 担')).join(''))+
    (Object.values(s.unpacked).some(n=>n>0)?note('待入库物资　'+list(s.unpacked)+'。可直接使用，增建仓库后会自动归仓。'):'')
  const limits=()=>note('按本村库存控制各业生产。达到上限自动撤回人手，库存降低后复工。留空为不限，填 0 为停产。')+
    `<div class="stock-limits">${KEYS.map(k=>`<label>${art(k)}<span>${GOODS[k].name}<small>存 ${decimal(s.stock[k])} ${GOODS[k].unit}</small></span>
      <input data-product="${k}" aria-label="${GOODS[k].name}生产上限" type="number" inputmode="numeric" step="1" min="0" max="10000000" placeholder="不限" value="${s.limits[k]??''}"></label>`).join('')}</div>`+
    note('同类物资共用一个上限。采集屋的粮食与草药分别计量。手动采集、交易、奖励与税收不受影响。')+
    `<div class="foot">${btn('close','取消','light')}${btn('saveLimits','保存上限','goldbtn')}</div>`
  return frame('仓廪账簿',(tab===6?'':prelude)+pages([['今日预计',values],['本月收支',values],['上月收支',values],['库存走势',history],['月结',monthly],['分仓',depots],['生产上限',limits]],tab),title(t)+'　'+stamp(s.day))
}

function market(g) {
  const t=g.town,s=t.s,active=t.active('market'),dock=t.active('dock')
  const unlock=active?'':block('',`<div class="callout">${g.ui.pic('market')}<div><b>市集尚未开张</b>${note('建成市集并至少安排一名商贩即可交易。')}</div>${t.count('market')?btn('open people','调派人手','light'):btn('tool market','营造市集','goldbtn')}</div>`)
  const auto=g.panelTab===2
  const stock=()=>`${auto&&!dock?block('',row('商埠在营后，每月月初按约定买入或售出。',btn('tool dock','营造商埠','light'))):''}
    <div class="table-wrap"><table><thead><tr><th>物资</th><th>库存</th><th>每批</th><th>可交易</th>${auto?'<th>定期交易</th>':'<th>买入价</th><th>卖出价</th>'}</tr></thead>
    <tbody>${KEYS.slice(0,-1).map(k=>{
      const item=GOODS[k],n=item.pack
      const price=sell=>{
        const q=t.tradeQuote(k,n,sell)
        return btn('trade '+k+' '+n+' '+(sell?'sell':'buy'),(sell?'卖 ':'买 ')+q.price+' 文',sell?'light':'goldbtn',q.why||((sell?'卖出':'买入')+n+item.unit+item.name),!!q.why)
      }
      const sel=`<select aria-label="${item.name}定期交易" data-auto="${k}" ${!dock||!active?'disabled':''}>${[0,n*2,n*4,n*8,-n,-n*2,-n*4].map(x=>`<option value="${x}" ${(s.auto[k]||0)===x?'selected':''}>${!x?'暂不交易':x<0?'补足至 '+(-x):'卖出超出 '+x+' 的部分'}</option>`).join('')}</select>`
      return `<tr><td><div class="iname">${art(k)} ${item.name}</div></td><td>${num(s.stock[k])}</td><td>${n} ${item.unit}</td><td>${t.remaining(k)} ${item.unit}</td>${auto?`<td>${sel}</td>`:`<td>${price(false)}</td><td>${price(true)}</td>`}</tr>`
    }).join('')}</tbody></table></div>`+note(auto?'每月每种货物自动交易最多两批。余额或库容不足时跳过交易。':'每次买卖一批，每月更新货量与价格。商埠开张后每种货量从三批增加到六批，价格更优惠。')
  const orders=()=>`<div class="rows">${s.orders.map((o,i)=>block('',`<div class="callout order"><span class="orderIcon">${art(o.k)}</span><div><h4>${esc(o.patron)}</h4>${note('委托收购 '+o.qty+' '+GOODS[o.k].unit+GOODS[o.k].name+'　现有 '+num(s.stock[o.k]))}</div>
     <div>${cost({coin:o.coin})}</div>${btn('fulfill '+i,o.done?'已交付':'交付','goldbtn','',!active||o.done||!t.afford({[o.k]:o.qty}))}</div>`)).join('')}</div>`+note('每季更换三份商单。交付所得通常高于市价，名邑评定需累计完成九单。')
  return frame('水陆商贸',stats([['现钱',num(s.stock.coin)+' 文'],['累计交易',num(s.stats.trade)+' 文'],['已交付',s.stats.deals+' 单'],['换单倒计时',t.now.remaining+' 日']])+unlock+pages([['市集买卖',stock],['行商委托',orders],['定期交易',stock]],g.panelTab),dock?'商埠在营，船货往来':'集市与远客')
}
function chronicle(g) {
  const t=g.town,s=t.s,q=t.quest,a=s.stats
  const tale=q?`<div class="pair">${block('第'+chinese(s.quest+1)+'章 · '+q.name,`<p>${q.text}</p>${goals(q.goals)}${row('奖赏',cost(q.reward))}${btn('claim','领取奖励','wide goldbtn','',!q.done)}`)}
    ${block('乡里纪事',note('依次完成九章，各章对应一个聚落等级。达到本章等级和经营目标后可领取谢礼。')+`<div class="chapters">${Array.from({length:9},(_,i)=>`<span class="${i<s.quest?'done':i===s.quest?'now':''}">${i<s.quest?'✓':chinese(i+1)}</span>`).join('')}</div>`+note('聚落可独立扩建，不必等待章节奖励。')+btn('open town','前往里正堂','light'))}</div>`:
    block(t.free?'自在营造':'九章俱成',note(t.free?'自在模式中可自由营造，不设章节任务。':'一路走来，柳溪人家已是闻名四方的富庶之地。继续经营，看看这片水土还能养育多少人。'))
  const records=()=>`<div class="timeline">${s.notices.map(n=>`<div class="${n.kind}"><time>${stamp(n.day)}</time><span>${esc(n.msg)}</span></div>`).join('')}</div>`
  const statsPanel=()=>stats([['建成',a.built+' 处'],['收成',num(a.harvest)+' 担'],['添丁',a.births+' 人'],['离世或离乡',a.losses+' 人']])+stats([['商单',a.deals+' 单'],['交易额',num(a.trade)+' 文'],['度过冬季',a.saved+' 次']])+block('村庄人口',trend(g,'pop','#357451'))
  return frame('乡志',pages([['乡里纪事',()=>s.heritage?objectives(g):tale],['大事记',records],['经营成果',statsPanel]],g.panelTab),title(t)+'　'+stamp(s.day))
}
function calendar(g) {
  const t=g.town,s=t.s,d=t.now
  const rows=[['春耕','水田插秧，山茶采摘，林野复苏。春雨可让田园增产。'],['夏长','田园蓄产。炎热时水井可抗旱，近水产业留意护岸。'],['秋收','农人分批采收稻谷，留足收获人手。趁早备足柴薪与绢帛。'],['冬藏','露天田园歇作，大棚可继续生产，渔舍减产。立冬每三人用一匹绢做棉衣，之后每个冬月每九人补一匹，最多可省 42% 柴薪。']]
  if(t.region)rows.forEach((row,i)=>row[1]=t.region.seasons[i])
  let forecast=''
  for(let i=0;i<4;i++) {
    const day=i?Math.floor(s.day/15)*15+i*15:s.day
    forecast+=badge(i?stamp(day):'今日',WEATHER[dateWeather(s.seed,day,s.map)])
  }
  const holiday=!s.founding&&!s.ended&&feasts[feastIndex(d)],done=celebrated(t)
  const seasonLabel=i=>i===0?'春节 · 十五元宵':i===1?'':feasts[i]?.[0]||''
  const termWeather=i=>dateWeather(s.seed,d.term===i&&d.leap?s.day:termStart(d.year,i),s.map)
  const localCanvas=i=>t.region?' data-weather="'+termWeather(i)+'"':''
  if(g.panelTab>0){
    const i=g.panelTab-1,day=d.term===i&&d.leap?s.day:termStart(d.year,i),w=termWeather(i)
    const page=k=>'open calendar '+(1+(k+24)%24)
    const sub=stamp(day)+'　'+WEATHER[w]+(t.region?' · '+weatherNotes[w]:'')+(!date(day).leap?'　'+seasonLabel(i):'')
    return frame(TERMS[i]+'　'+(t.region?localVerse(s.map,i):verses[i]),`<canvas class="term-painting" width="1440" height="900" data-term="${i}"${localCanvas(i)}></canvas>
      <div class="term-nav">${btn(page(i-1),icon('back')+TERMS[(i+23)%24],'light')}${btn('open calendar','二十四节气','goldbtn')}${btn(page(i+1),TERMS[(i+1)%24]+icon('next'),'light')}</div>`,sub)
  }
  const terms=TERMS.map((name,i)=>{
    const w=termWeather(i),hazard=['typhoon','heatwave','sandstorm'].includes(w)
    const badge=t.region?`<i class="term-weather${hazard?' harsh':''}">${WEATHER[w]}</i>`:''
    return btn('open calendar '+(i+1),`<canvas width="480" height="300" data-term="${i}"${localCanvas(i)}></canvas>${badge}<span>${name}</span><small>${d.leap&&d.term===i?'闰月':seasonLabel(i)}</small>${d.term===i?'<em>今日</em>':''}`,'term-card'+(d.term===i?' now':''),t.region?name+' · '+WEATHER[w]+'|'+weatherNotes[w]:'')
  }).join('')
  let activity=''
  if(holiday){
    const label=done?(lanternDay(d)?'再看龙灯':'已庆贺'):holiday[1]+(t.free?'':cost(holiday[2],t))
    const celebrate=btn('feast',label,'goldbtn','',done?!lanternDay(d):!t.afford(holiday[2]))
    const watch=feastIndex(d)===0?btn('fireworks',g.settings.effects?'看烟花':'需开启特效','light',
      '新春焰火|夜间观赏，经营暂停。按 Esc 返回。',!g.settings.effects):''
    activity=block(holiday[0]+' · '+holiday[1],row(holiday[3],watch+celebrate))
  }
  const climate=t.region?`<div class="local-forecast"><div><b>${t.region.terrain} · ${WEATHER[t.weather]}</b> ${weatherNotes[t.weather]}</div>${btn('open map 5','防风图','light')}</div>`:''
  return frame('二十四节气 · '+TERMS[d.term],`${climate}<div class="play-access"><span>引水入渠　花市理货　义仓称粮</span>${btn('practice 0','乡间小戏','light')}</div><div class="termlist">${terms}</div>${activity}`+`<div class="stats">${forecast}</div><div class="pair">${rows.map(([title,body],i)=>block(title,`<p>${body}</p>`,i===d.season?'accent':'')).join('')}</div>`+
    note('每月 30 日，元年对应 2015 年，按农历安排闰月。常速每日 '+DAY_SECONDS+' 秒，正月十五延长，元宵夜可赏灯 30 秒。月初结算户税和交易，季初更换商单。入秋有时会收到落户申请。')+
    `<div class="foot">${btn('open stock','查看粮柴','light')}${btn('open town 2','调整政令','light')}${btn('open town 3','节会 · '+FESTIVALS[t.festival<0?d.season:t.festival].name,'goldbtn')}</div>`,
    stamp(s.day)+' · '+SEASONS[d.season]+'季还余 '+(t.now.remaining)+' 日')
}
function landMap(g) {
  const t=g.town,s=t.s,i=g.panelTab,layer=mapLayer(t,i),built=t.built.filter(b=>BOOK[b.type].staff)
  const tabs=MAP_LAYERS.map(l=>l.name)
  if(t.region)tabs.push(mapLayer(t,5).name)
  const sub=[title(t),'耕作选址',t.healthReach+' 人近井而居',
    built.filter(b=>!t.info(b).connected).length+' 处产业待通路',
    built.filter(b=>t.floodRisk(b)).length+' 处产业易受灾',
    built.filter(b=>BOOK[b.type].farm&&!t.windShield(b)).length+' 处田园未挡风'][i]
  return frame('舆图 · '+MAPS[s.map][0],TAB(tabs,i)+`<div class="map-content"><canvas id="fullmap" width="672" height="672" aria-label="${layer.name}舆图"></canvas><div>
      ${block(sub,i?note(layer.text):note(MAPS[s.map][1])+note(MAPS[s.map][2]))}
      <div class="legend">${layer.legend.map(([c,n])=>`<span><i style="background:${c}"></i>${n}</span>`).join('')}</div>
      <div id="mapread" class="mapread">移动鼠标查看地块</div>
      ${btn('locate '+t.hall.id,icon('focus')+' 返回村心','light wide')}${btn('open atlas','栖川全境 · 置地换村<small class="map-dlc-hint">海边 · 沙漠</small>','goldbtn wide')}
      </div></div>`,'上北下南。点选舆图任意一处，即可移至该地。')
}

function choices(g) {
  const t=g.town,e=t.s.pending
  if(!e)return ''
  const migration=e.kind==='refugees',party=e.choices[0],spare=Math.max(0,t.beds-t.pop)
  const census=migration?stats([['申请落户',party.people+' 人'],['成年',party.people-party.children+' 人'],['孩童',party.children+' 人'],['空床',spare+' 张'],['现粮',num(t.s.stock.food)+' 担']]):''
  return frame(esc(e.title),`<p class="story">${esc(e.story)}</p>${census}${invitation(t)}<div class="event-choices">${e.choices.map((c,i)=>{
    const effects=[]
    if(Object.keys(c.pay).length)effects.push('花费 '+list(c.pay))
    if(Object.keys(c.reward).length)effects.push('获得 '+list(c.reward))
    if(c.people)effects.push('迁入 '+c.people+' 人'+(c.people>spare?'，还缺 '+(c.people-spare)+' 张床':''))
    if(c.mood)effects.push('短期民心 '+(c.mood>0?'+':'')+c.mood)
    if(c.health)effects.push('健康 '+(c.health<0?'':'+')+c.health)
    if(c.damage?.length)effects.push(e.trial?.kind===0&&wonTrial(e)?'水渠已通，免去减产':c.damage.length+' 处减产')
    if(c.ill&&!t.active('clinic'))effects.push(c.ill+' 人卧病六日')
    const allow=t.afford(c.pay)
    if(migration&&c.people){
      const need=Math.max(0,t.pop+c.people-t.beds)
      const outlay=t.free?'免安置费':'安置用粮 '+c.pay.food+' 担'
      return btn('choice '+i,`<div class="settle-row"><b>${esc(c.text)}　${c.people} 人</b>
        <small><span>${outlay}</span><span class="${need?'loss':'plus'}">${need?'还缺 '+need+' 张床':'床位充足'}</span>
        ${t.free?'':'<span>每日多耗粮 '+decimal(c.people*t.needFood/t.pop)+' 担</span>'}<span>短期民心 +${c.mood}</span>
        ${allow?'':'<span class="loss">'+t.shortage(c.pay)+'</span>'}</small></div>${icon('next')}`,'event-pick','',!allow)
    }
    return btn('choice '+i,`<div><b>${esc(c.text)}</b><small>${effects.join('　')||'无额外消耗'}${!allow?'　'+t.shortage(c.pay):''}</small></div>${icon('next')}`,'event-pick','',!allow)
  }).join('')}</div>`,stamp(t.s.day)+(migration?'　安置议事 · 两三年一次':'　乡间来信'))
}
function recordTitle(record){
  const r=summary(record)
  return (RULES[r.rule]?.[0]||'栖川')+' · '+stamp(r.day)+'　'+r.villages+' 村共 '+num(r.people)+' 人'+(r.lost?' · '+r.lost+' 地待重建':'')
}
function saveLabel(slot,record){
  return slotTitle(slot)+' · '+esc(String(originName(record)))
}
function saves(g) {
  const all=g.archive.list().sort((a,b)=>Number(b.key===g.slot)-Number(a.key===g.slot))
  const rows=all.map(({key,record})=>{
    const active=key===g.slot,r=active?pack(g):record
    const valid=typeof r?.state?.name==='string'&&Number.isInteger(r.state.day)&&Array.isArray(r.state.people)
    const seconds=valid?summary(r).seconds:0
    const time=record?.time?new Date(record.time).toLocaleString('zh-CN',{hour12:false}):''
    const info=valid?`<span>${recordTitle(r)}</span><small>已玩 ${Math.floor(seconds/3600)} 小时 ${Math.floor(seconds/60)%60} 分钟　·　${esc(time)}</small>`:note('存档数据不完整')
    return `<div class="slotrow${active?' current':''}"><div><strong>${saveLabel(key,r)}${active?'<em>当前</em>':''}</strong>${info}</div>
      <aside>${btn('delete '+key,'删除','light danger-text')}${btn(active?'export':'export '+key,'导出','light','',!valid)}${btn('load '+key,active?'返回游戏':'继续','goldbtn','',!valid)}</aside></div>`
  }).join('')
  const noSaves='<div class="save-empty"><h3>初到栖川</h3><p>从「开始新局」安家，或导入以前的存档。</p></div>'
  const hint=g.archive.persist?'每局独立自动保存。换村请用「栖川全境」，本局所有村庄共用一条记录。':'本地保存不可用或空间不足。请先导出文件，关闭前保留副本。'
  const controls=btn('import','导入文件','light')+(g.startup?'':btn('copy','另存副本','light','将当前进度复制为独立的一局')+btn('open atlas','置地换村','light'))+btn('open new','开始新局','goldbtn')
  return frame(g.startup?'栖川志 · 选择存档':'存档与新局',
    (rows?'<div class="rows">'+rows+'</div>':noSaves)+'<div class="foot">'+controls+'</div>',hint)
}
function newGame(g) {
  const f=g.form
  return frame('择地安家',`<div class="formrow"><label>聚落名 <input type="text" id="villageName" maxlength="6" value="${esc(f.name)}"></label>
    <label>地形种子 <input type="number" id="seed" min="1" max="999999" value="${f.seed}"> ${ib('seed','rotate','随机种子')}</label></div>
    <h4 class="subtitle">择一处水土</h4><div class="choices maps">${MAPS.slice(0,COAST).map(([name,desc,effect],i)=>btn('form map '+i,`${g.ui.pic(['field','stone','bridge'][i])}<strong>${name}</strong><small>${desc}</small><em>${effect}</em>`,f.map===i?'selected':'','',f.rule===3)).join('')}</div>
    <h4 class="subtitle">经营方式</h4><div class="choices modes">${[4,0,5,1,2,3].map(i=>{const [label,text]=RULES[i];return btn('form rule '+i,`<strong>${label}</strong><small>${text}</small>`,f.rule===i?'selected':'')}).join('')}</div>
    <div class="foot">${btn('open saves','返回存档','light')}${btn('start','在此安家','goldbtn')}</div>`,'入村后按 M 打开「栖川全境」，可前往海边听潮湾和沙漠鸣沙泉。')
}
function repairs(g) {
  const t=g.town
  const damaged=t.built.filter(b=>b.damage)
  return note('水患令受损产业减产 55%。等待水退可自行恢复，也可每处花 7 木、4 石立刻修好。护岸堤防护周围 6 格的下次汛情。')+`<div class="table-wrap"><table><thead><tr><th>产业</th><th>位置</th><th>自行恢复</th><th>修缮</th></tr></thead><tbody>
    ${damaged.map(b=>`<tr><td>${btn('locate '+b.id,BOOK[b.type].name+icon('pin'),'inline-link')}</td><td>${b.x+1} · ${b.z+1}</td><td>${b.damage} 日</td><td>${btn('repair '+b.id,'修复','light','',!t.afford({wood:7,stone:4}))}</td></tr>`).join('')}</tbody></table></div>`+
    (damaged.length?'':note('所有受损建筑均已修复。'))+`<div class="foot">${btn('tool levee','修筑护岸堤','light')}${btn('close','回到聚落','goldbtn')}</div>`
}
function objectives(g) {
  const t=g.town,s=t.s,h=s.heritage
  return `<div class="pair">${block('汛后重建',`<p>溪水刚退，岸边百业受损。县中有 ${t.pop} 名乡亲，${t.built.filter(b=>b.damage).length} 处产业受灾。下游村落也正盼着我们的粮船。</p>${note('优先修复渔舍、水田和柴坊。分派工人，备好口粮与冬柴，富余物资再运往下游。')}`)}
  ${block(h.result?h.result==='won'?'重建告捷':'限期已至':'第三年正月前 · 还余 '+(DEADLINE-s.day)+' 日',goals(reliefGoals(t)))}</div>
    ${h.result?note(h.result==='won'?'长汀旧埠重归繁盛，乡亲们安居乐业。此后可继续建设与经营。':'重建限期已至，仍有目标未达成。县城保留，可继续经营。'):note('五项目标需同时满足，提前完成即可获胜。到期后无论成败，都能继续经营这座城。')}
    <div class="foot">${btn('open relief 1','受灾清单','light')}${btn('open relief 2','赈济下游','light')}${btn('close','回到长街','goldbtn')}</div>`
}
function relief(g) {
  const t=g.town,h=t.s.heritage
  const send=()=>`<div class="rows">${Object.entries(RELIEF).map(([k,v])=>{
    const n=h.paid[k],left=v-n,can=left>0&&t.s.stock[k]>=1&&!h.result
    return block('',`<div class="subrow"><b>${art(k)} ${GOODS[k].name}　${n} / ${v}</b><span>现有 ${num(t.s.stock[k])}</span>
      ${btn('donate '+k,'运 '+Math.min(k==='coin'?200:GOODS[k].pack,left,number(t.s.stock[k])),'light','',!can)}
      ${btn('donate '+k+' all',left?'尽量补齐':'已送足','goldbtn','',!can)}</div>
      <div class="bar"><i style="width:${pct(n/v)}"></i></div>`)
  }).join('')}</div>`+note('尽量补齐会优先使用全部可用库存，直到目标达成。已送出的物资不能收回，请为乡亲预留口粮和建材。')
  return frame('汛后重建',pages([['复兴目标',()=>objectives(g)],['受灾清单',()=>repairs(g)],['赈济下游',send]],g.panelTab),title(t)+'　'+stamp(t.s.day))
}
function confirmation(g) {
  const t=g.town,c=g.confirm,b=t.get(c.id)
  let label='',text='',action='确认',back='close'
  if(c.what==='buy'){
    const p=plot(t,c.id)
    const r=p.region
    label='开辟 · '+esc(p.name)
    text='花费 '+p.cost+' 文，购下地契并前往新村。可从舆图随时返回。'
    if(p.reclaim){
      label='重购地契 · '+esc(p.name)
      text='这里的村民已经散去。'+(p.cost?'重购需 '+num(p.cost)+' 文。':'自在营造可免费重建。')+
        '确认后只清空此地的旧建筑和存货，保留原地形，重新选址放置里正堂。其余村庄保留原有进度。'
    }else if(r){
      label=r.kind+' · '+esc(p.name)
      const list=keys=>keys.map(k=>CROPS[k][0]).join('、')
      const w=dateWeather(p.seed,t.s.day,p.map)
      text=`<div class="region-brief ${p.map===COAST?'coast':'desert'}">
        <div class="region-view" data-scene="${p.map}"></div>
        <p>${r.description}</p><strong>${r.bonus}</strong>
        ${row('农田',list(r.fields))}${row('果园',list(r.fruit))}
        <p class="region-weather">今日${WEATHER[w]} · ${weatherNotes[w]}</p>
        <p>${p.cost?'解锁需 '+num(p.cost)+' 文。':'现可免费解锁，不扣铜钱。'}选址建里正堂后开始经营，可随时从全境往返。</p></div>`
    }
    if(p.cost){
      let rest=p.cost
      text+='<br>分村出资，合计须等于地价。'+living(t).map(([id,s])=>{
        const cap=Math.floor(s.stock.coin),n=Math.min(cap,rest)
        rest-=n
        return '<label class="subrow">'+esc(s.name)+' · 可用 '+cap+' 文 <input type="number" min="0" max="'+cap+'" value="'+n+'" data-pay="'+id+'" style="width:100px"></label>'
      }).join('')
    }
    action=p.reclaim?'确认重建':r?(p.cost?'解锁并前往':'免费解锁并前往'):'置地启程';back='open atlas'
  }else if(c.what==='sow'){
    label='改种'+CROPS[c.seed][0]
    text=b.type==='orchard'?'原有的'+CROPS[b.seedling][0]+'将被移除，改种后要重新育苗。':b.crop>0?'田间尚未收获的 '+decimal(b.crop)+' 担作物将被清除。':'改种将清除原来的'+CROPS[b.seedling][0]+'，新作物需要重新育苗。'
    action='确认改种'
  }else if(c.what==='demolish'&&b){
    label=(b.left?'取消营建':'拆除')+' · '+(b.merged&&BOOK[b.type].beds?'四合院':BOOK[b.type].name)
    const v=t.info(b)
    text=(v.residents?.length?('此处有 '+v.residents.length+' 位居民，床位不足时将无处安家。'):'')+
      (t.free||!Object.keys(t.refund(b)).length?'确认移除此处建筑？':'返还 '+list(t.refund(b))+'。库存超过上限的部分无法保留。')
    if(b.assembly)text='取消合建后，四处原建筑将恢复原址。'+text
    if(b.movedFrom)text=(t.canReturn(b)?'旧址仍空置，四合院将恢复原址。':'旧址已占用，此时撤工将拆掉整座四合院。')+text
    if(b.type==='ranch'&&b.sheep)text+=' 圈内 '+b.sheep+' '+stockOf(b).unit+stockOf(b).name+'将一并移除。'
    action=b.left?'取消营建':'确认拆除'
  } else if(c.what==='new') {
    label='开始新局'
    text='前往'+MAPS[g.form.map][0]+'建立「'+esc(g.form.name)+'」。新局单独自动保存，其他各局的进度都会保留。'
    action='确认新局';back='open saves'
  } else if(c.what==='delete'){
    const r=c.slot===g.slot?pack(g):g.archive.read(c.slot)
    label='删除存档'
    text='确定删除「'+saveLabel(c.slot,r)+'」吗？'+(r?.state?'<br>'+recordTitle(r)+'<br>':'')+
      (c.slot===g.slot?'删除后将退出当前局。':'')+'本局所有村庄的进度将一并删除，无法撤销。其他各局不受影响。'
    action='确认删除';back='open saves'
  } else {
    const importing=c.what==='import'
    label=importing?'导入存档':'切换存档'
    const r=importing?{state:g.imported.town.s,atlas:g.imported.town.atlas}:g.archive.read(c.slot)
    text=importing?'「'+esc(String(originName(r)))+'」将作为独立的一局保存。':'将继续「'+saveLabel(c.slot,r)+'」，当前局会自动保存。'
    if(r?.state)text+='<br>'+recordTitle(r)
    action=importing?'导入新局':'继续';back='open saves'
  }
  return frame(label,`<div class="confirm-text">${text}</div><div class="foot">${btn(back,'返回','light')}${btn('confirm',action,'goldbtn')}</div>`)
}
function tunes(g) {
  const names={flute:'笛',lute:'拨弦',bow:'弦乐',chime:'编钟',low:'低弦',fest:'锣鼓'}
  const on=g.settings.sound,now=on&&(g.music.requested||g.music.piece)
  return frame('栖川曲谱',`<div class="tune-list">${songs.map((s,i)=>
    btn('tune '+i,'<small>'+names[s.voice]+'</small><b>'+s.name+'</b>'+(now===s?'<span>在奏</span>':''),now===s?'goldbtn':'light','',!on)
  ).join('')}</div>
  <div class="foot">${btn('open options','回到设置','light')}${on?'':btn('audio','开启乐声','goldbtn')}</div>`,
    on?(g.settings.music?'点选一曲立即演奏，曲终后随四时轮换。':'配乐音量为零，请回到设置调高音量。'):'请先开启乐声，再点选曲目。')
}
function options(g) {
  const s=g.settings
  const choose=(key,label,arr,vals)=>row(label,`<div class="radio">${arr.map((name,i)=>btn('setting '+key+' '+vals[i],name,s[key]===vals[i]?'current':'')).join('')}</div>`)
  const toggle=(key,label,act)=>row(label,btn(act||'setting '+key,s[key]?'已开启':'已关闭',s[key]?'goldbtn smallbtn':'light smallbtn'))
  const slider=(key,label)=>row(label,`<input aria-label="${label}" type="range" min="0" max="100" data-opt="${key}" value="${s[key]}">`)
  return frame('游戏设置',`<div class="settings">
    ${choose('quality','画面精度',['轻盈','均衡','精细'],[0,1,2])}
    ${choose('fps','帧率上限',['30','60','120'],[30,60,120])}
    ${toggle('cycles','昼夜流转')}
    ${toggle('effects','天气、炊烟与节庆特效')}
    ${toggle('sound','乐声与音效','audio')}
    ${slider('music','配乐音量')}
    ${row('栖川曲谱',btn('open tunes','选曲 · '+songs.length+' 首','light smallbtn'))}
    ${slider('ambience','环境与操作音量')}
    </div>${note('轻盈模式会降低阴影精度，并关闭动态倒影。设置会留在本机。')}
    <div class="foot">${btn('quit','退出游戏','light danger-text')}${btn('fullscreen',icon('full')+' 全屏','light')}${btn('open help','玩法','light')}${btn('open saves','存档与新局','light')}${btn('close','返回','goldbtn')}</div>`,title(g.town))
}
function help(g) {
  const r=g.town.region
  const start=()=>`<div class="pair">${[
    ['一 · 凿井安家',r?'先在平地放下里正堂，再建好民居、粮仓、料场和仓库。'+r.tip:'点下方「乡建」，选民居后点击平地。再在民居和水田附近放一口水井。首年入秋会有难民申请落户，此后每隔两三年一次。备足空床和口粮，在弹窗里决定接纳人数。'],
    ['二 · 通路兴工','拖动铺路或沿岸筑堤。泥土路免材料，石板路每格一石。有树石也能直接选址，村民会先清地，再搬料施工。道路从里正堂连至建筑边缘。未通路时产能只有 72%。用「户籍」调节用工，有工程才抽调工匠。'],
    ['三 · 备柴越冬',r?r.seasons[3]+'点击节气查看天气与产量影响，按 M 切换到「防风」检查田园。':'及早建柴坊。安居模式下，无棉衣每人越冬约需 9.5 捆柴，风雪天更多。柴坊用木材，护林场请靠林。缺料可点「整地」框选树木或散石。'],
    ['四 · 秋收通商',(r?r.seasons[2]:'春夏的稻谷要等秋天才入仓。')+'粮仓增加库容，渔舍可补日常口粮。建起市集，接单赚铜钱，再去里正堂扩城。'],
    ['五 · 种植养殖','空田和果园点选作物后育苗八日。农田收完自动续种，跨年保留品种，果树保留。空圈可养鸡、鸭、鹅、牛、羊、猪。成对繁殖，蛋奶折算为粮食，超额自动屠宰。卖空后可更换品种。'],
    ['六 · 按需生产','在「仓廪 → 生产上限」设置各类库存目标，存够后自动撤回人手，消耗后复工。木石柴薪优先入料场。放大镜头，能听见附近工坊的劳作声。']
  ].map(([a,b])=>block(a,note(b))).join('')}</div>`+note('点节气圆盘参与节日，元宵迎龙灯后开启声音并移近主街听锣鼓。按 J 张罗四时节会，按 M 查看全境、置地换村。在「存档与新局」可选自在营造，或接手受灾旧县，挑战汛后重建。')+
  `<div class="foot">${btn('open saves','存档与新局','light')}${btn('tool house','营造民居','goldbtn')}</div>`
  const keys=()=>`<div class="hotkeys">${[
    ['平移视角','左键拖动 / WASD'],['旋转与俯仰','右键拖动 / Q E'],['缩放','滚轮 / − +'],['回到村心','F'],['暂停或继续','空格'],['减速 / 加速','[ / ]'],['查看详情','左键点选'],['建造 / 连续放置','左键点击平地'],['转向建筑或拱桥','R'],['铺路 / 采集','按住拖动'],['取消当前操作','右键 / Esc'],['建造栏收起或展开','B'],['选择本栏建筑','1 至 8'],['拆除工具','X'],['地图 / 观景','M / H'],['入村 / 返回地图','G'],['第一 / 第三人称','1 / 2 或 V'],['行走 / 跑步','WASD / 按住 Shift'],['入村转头 / 回村心','拖动或 Q E / F'],['政务 / 户籍 / 商贸','C / V / T'],['玩法与按键','? / F1'],['保存当前局','Ctrl + S']
  ].map(([a,b])=>row(a,`<kbd>${b}</kbd>`)).join('')}</div>`+note('触控设备可以单指拖动平移，双指缩放和移动。选中工具后，点击落址或按住拖动选择范围。')
  const guide=()=>`<div class="guide">${Object.entries(BOOK).filter(([,d])=>!d.tool).map(([k,d])=>`<div>${g.ui.pic(k)}<div><h4>${d.name} <small>${LEVELS[d.tier-1]} · ${d.staff?d.staff+' 人':'无需常驻'}</small></h4>${note(description(g.town,k))}${cost(d.cost)}</div>${k!=='hall'?btn('tool '+k,'选用','light','',g.town.s.rank<d.tier):''}</div>`).join('')}</div>`
  return frame('初到栖川',pages([['第一年',start],['操作按键',keys],['营造图鉴',guide]],g.panelTab),'点选主路旁的建筑，可查看产量、住户和扩建条件。')
}
function gallery(g) {
  const t=g.town,s=t.s
  const cards=t.sights.map(({spec,rows,achieved,score,target,center},i)=>{
    const earned=s.earned.includes(spec.id)
    const label=achieved?'成景':earned?'留印':score+' / '+target
    const buildings=[spec.need[0][0],spec.need[1][0],spec.center]
    return `<section class="sightcard ${achieved?'active':''}">
      <div class="vignette scene${i}"><div><strong>${spec.name}</strong><small>${spec.poem}</small></div>
        <div class="silhouette">${buildings.map(type=>g.ui.pic(type)).join('')}</div>
      </div>
      <div class="sight-status">${label}</div>
      <div class="sighttext">
        <p>以<b>${BOOK[spec.center].name}</b>为中心，周围 ${spec.r} 格内布置</p>
        <div class="ingredients">${rows.slice(1).map(([k,v,n])=>`<span class="${v===n?'ready':''}">${k} ${v}/${n}</span>`).join('')}</div>
        <div class="subrow"><em>${spec.effect}</em>${achieved?btn('visit '+i,icon('camera')+' 游览','goldbtn'):btn('guide '+i,icon('pin')+' 追踪','light')}</div>
      </div>
    </section>`
  }).join('')
  return frame('栖川八景',`<div class="gallery-intro">${note('按建筑边缘的距离计算，取最接近成景的一组。首次成景会留下印记，景物齐备时全村享受加成。追踪后，选址能补上缺项会显示「+1」。')}</div><div class="pair gallery">${cards}</div>`,
    '已入卷 '+s.earned.length+' / 8　当前成景 '+t.scenic.size+' 处')
}
export function book(g){
  const t=g.town
  if(g.modal==='diversion'||g.modal==='event'&&g.inTrial&&t.s.pending?.trial)return diversionPanel(g)
  if(g.modal==='sights')return gallery(g)
  if(g.modal==='relief'&&t.s.heritage)return relief(g)
  if(g.modal==='repair')return frame('受灾清单',repairs(g),title(t))
  if(g.modal==='result')return frame(t.s.heritage.result==='won'?'水乡重光':'重建限期已至',objectives(g),title(t))
  const f={atlas,town:council,people:residents,stock,trade:market,log:chronicle,map:landMap,calendar,event:choices,saves,new:newGame,options,tunes,help,confirm:confirmation}[g.modal]
  if(f)return f(g)
  if(g.modal==='rename')return frame('更改聚落名称',`<label class="formrow">聚落名 <input id="newname" maxlength="6" value="${esc(t.s.name)}"></label><div class="foot">${btn('rename','题字','goldbtn')}</div>`)
  if(g.modal==='ranked')return frame('贺 · '+title(t),`<div class="celebrate">${g.ui.pic(t.s.rank===9?'pagoda':'hall')}<p>${RANKS[t.s.rank-2].desc}</p></div><div class="foot">${btn('close','继续经营','goldbtn')}</div>`)
  if(g.modal==='end'){
    const [home]=living(t)
    return frame('炊烟已散',`<p>${esc(t.s.name)}的最后一位村民离开了。这里的乡志写到了${stamp(t.s.day)}，曾经建成 ${t.s.stats.built} 处新建筑。</p>
      <p>${home?'其余村庄已保留。回到有人居住的村庄后，可在「栖川全境」重购此地，再择址立堂。':'全境已无村民。可以读取之前的整局存档，或另开新局。'}</p>
      <div class="foot">${btn('open saves','存档与新局','light')}${home?btn('open atlas','前往别村','light')+btn('travel '+home[0],'回到'+esc(home[1].name),'goldbtn'):btn('open new','开始新局','goldbtn')}</div>`)
  }
  return ''
}
