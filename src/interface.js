import {dailyWork} from './labor.js'
import {compatible,composition,assemblyCost,isWarehouse,canUndoAssembly} from './courtyards.js'
import {springFestival} from './springFestival.js'
import { BOOK, CATEGORIES, GOODS, KEYS, LEVELS, WEATHER, SEASONS, FESTIVALS, homeBeds, upgradeCost } from './catalog.js'
import { isCrop,isPlot,fruitTree,GROW_DAYS,cropsFor,winterCrop } from './farming.js'
import { COAST,DESERT,weatherNotes } from './regions.js'
import { penSize, species, stockOf, STOCK, salePrice } from './herds.js'
import { filled,depotSize,depotKind } from './depots.js'
import { CROPS,RECIPES,staffLimit } from './farming.js'
import {monthName,dayName,feastIndex,celebrated,lanternDay} from './lunisolar.js'
import { TERMS } from './sim.js'
import {feasts,DRAGON_TOUR,FIREWORK_TOUR} from './festive.js'
import { mountAtlas } from './riverMap.js'
import {regionArt} from './atlasArt.js'
import { drawSeason } from './scroll.js'
import { plot } from './atlas.js'
import { Valley, MAPS, idx, SIZE, clamp, hash, bounds } from './world.js'
import { number, list, stamp, pct, dateWeather, SEASON, DAY_SECONDS } from './sim.js'
import { icon,art } from './icons.js'
import { portraits } from './portraits.js'
import {bindTrends} from './trends.js'
import { book } from './panels.js'
import { assess } from './sights.js'
import { survey,surveyColor,terrainName } from './survey.js'
import { reliefGoals,DEADLINE } from './heritage.js'
export const $=id=>document.getElementById(id)
export const touchMode=()=>matchMedia('(pointer: coarse)').matches
export const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export const num=n=>number(n).toLocaleString('zh-CN')
export const decimal=x=>Number(x.toFixed(2)).toString()
export const delta=x=>`<em class="${x<-.001?'loss':x>.001?'plus':''}">${x>0?'+':''}${decimal(x)}</em>`
const label=tip=>tip[0]==='#'?BOOK[tip.slice(1)]?.name:tip[0]==='@'?({pop:'人口',mood:'民心'}[tip.slice(1)]||GOODS[tip.slice(1)]?.name):tip.split('|')[0]
export const btn=(act,html,cls='',tip='',disabled=false)=>`<button type="button" class="${cls}" data-act="${act}" ${tip?`data-tip="${esc(tip)}" aria-label="${esc(label(tip))}"`:''} ${disabled?'disabled':''}>${html}</button>`
export const ib=(act,i,tip,cls='')=>btn(act,icon(i),cls+' iconbtn',tip)
export const cost=(obj={},town=null)=>`<span class="cost">${Object.entries(obj||{}).map(([k,v])=>`<span class="${town&&!town.afford({[k]:v})?'shortage':''}" aria-label="${GOODS[k].name+v}">${art(k)}${num(v)}</span>`).join('')}</span>`
export const write=(id,h)=>{
  const obj=$(id)
  if(obj&&obj._written!==h){
    obj.innerHTML=h
    obj._written=h
  }
}
export const goals=(rows,link=true)=>rows.map(([name,current,target,key])=>{
  const done=current>=target
  const a=`<i class="box-check">${done?icon('check'):''}</i><span>${name}</span><b>${num(current)} <small>/ ${target}</small></b>${link&&key&&!done?icon('next'):'<i class="ico"></i>'}`
  return link&&key&&!done?btn('jump '+key,a,'goal clickable','前往'+name):`<div class="goal ${done?'done':''}">${a}</div>`
}).join('')
export const chinese=n=>n<10?'〇一二三四五六七八九'[n]:n===10?'十':n<20?'十'+chinese(n-10):n
export const seasonName=t=>`${['孟','仲','季'][(t.now.month-1)%3]}${SEASONS[t.now.season]}`
const weatherIcon=w=>({sun:'sun',mist:'mist',shower:'rain',rain:'rain',snow:'snow',heat:'sun',blizzard:'snow',frost:'snow',
  breeze:'wind',seaMist:'mist',squall:'rain',typhoon:'storm',warmSun:'sun',drySun:'sun',dust:'sand',sandstorm:'sand',heatwave:'sun',coldNight:'moon'})[w]
const sideNav=[['town','hall','政务','调整赋税与口粮，扩建聚落'],['people','users','户籍','安置居民与调派人手'],['stock','ledger','仓廪','查看库存和月度收支'],['trade','ship','商贸','集市买卖和行商委托'],['sights','fan','八景','布置八景，收集画卷与增益'],['log','scroll','乡志','目标、政绩与乡间见闻']]
const TOPIC=`<i class="stamp">川</i><strong>栖川志</strong>`
const twig=`<svg class="twig" viewBox="0 0 90 34" fill="none" stroke="currentColor"><path d="M91 0Q67 4 55 20T10 25M64 12Q33 5 20 15M65 11Q74 23 61 30"/><g fill="currentColor"><path d="M59 11Q36 11 30 2Q45 3 59 11M52 22Q39 25 31 16Q45 17 52 22M68 8Q62 27 51 31Q59 20 68 8M33 11Q21 25 14 20Q22 13 33 11M78 4Q82 10 75 23Q71 15 78 4"/></g></svg>`
export const frame=(title,body,sub='',extra='')=>`<header class="modal-head"><div><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}</div>${extra}${ib('close','close','关闭  Esc','modal-x')}</header><div class="modal-body">${body}</div>`
const cropSelect=(map,{type,seedling:key})=>`<select id="seedling" aria-label="作物"><option value="" disabled ${key?'':'selected'}>${type==='orchard'?'空园 · 选择果苗栽植':'空田 · 选择作物播种'}</option>${cropsFor(map,type).map(k=>`<option value="${k}" ${k===key?'selected':''}>${CROPS[k][0]} · ${CROPS[k][1]}</option>`).join('')}</select>`
export function description(t,k){
  const region=t.region
  if(region&&isCrop(k))return (k==='field'?'空田可种':'果园可栽')+cropsFor(t.s.map,k).map(c=>CROPS[c][0]).join('、')+'。清地后点选地块，照料八日后按季采收。'
  if(region&&k==='brewery')return '消耗相应作物与柴薪，酿制'+t.recipes.map(c=>RECIPES[c]).join('、')+'。'
  if(region&&k==='lantern')return '入夜后亮起一对'+(t.s.map===COAST?'船灯，照亮滨海木栈道。':'铜灯，照亮绿洲花砖路。')
  if(region&&k==='road')return (t.s.map===COAST?'木板栈道以石基承重。':'双色砂岩铺地，中央镶嵌花砖。')+'从里正堂向外铺设，连通产业和住宅。'
  if(region&&k==='gate')return '三道通口，行人可穿过'+region.name+'的牌坊。可直接跨建在石板路上。'
  if(region&&k==='skyPalace')return t.s.map===COAST?'金瓦高阁居中，双灯塔引船入港。':'金色穹顶巍然升起，两侧高塔俯望绿洲。'
  if(region&&k==='school')return t.s.map===COAST?'海风吹响学钟，孩子们在凉棚下读书。开蒙时全村增产 10%。':'拱廊遮阳，风塔纳凉，孩子们在庭中读书。开蒙时全村增产 10%。'
  if(region&&k==='royalGarden')return '双亭映水，棕榈环绕长廊，喷泉从池心涌出。'
  if(region&&k==='starHall')return '三层观星楼，浑仪高悬在'+(t.s.map===COAST?'屋脊':'穹顶')+'上。'
  if(t.s.map===COAST){
    if(k==='fish')return '临水建造，渔获增加 35%。海风利捕鱼，海雾、台风影响出海。冬季照常捕鱼。'
    if(k==='dock')return '临水开埠，收入增加 20%。开启定期交易，改善商价，附近 6 格渔舍增产 25%。'
    if(k==='levee')return '沿岸拖动连续修筑，防护 6 格内的产业和田园，减少水患和台风损失。'
    if(k==='wall')return '白石墙基和蓝漆木栅围合小院。按住拖动连续修筑。'
    if(k==='pagoda')return '七层楼上建灯塔，为远航的船只指路。'
    if(k==='pool')return '沿池叠礁石，池中青荷开粉花。'
  }
  if(t.s.map===DESERT){
    if(k==='wall')return '沿地块拖动连续筑墙。三格内的露天田园可免受风沙、沙暴减产。'
    if(k==='well')return '5 格内的田园得到灌溉，享受绿洲引水额外增产 30%，还能抵御热浪。附近民居提升民心。'
    if(k==='wheel')return '沿水岸架起陶罐筒车，灌溉 7 格内的田园，额外增产 30% 并抵御热浪。农田另增产 12%。'
    if(k==='stone')return '加工赤岩，采石额外增产 20%。靠近山体和散石可提高产量。'
    if(k==='pool')return '八角石池镶花砖，泉水落在白荷间。'
    if(k==='pagoda')return '七层高塔，蓝绿釉饰和金顶在沙海中遥相辉映。'
    if(k==='fish')return '沿绿洲水岸建造，入冬减产。附近商埠开业可提高渔获。'
  }
  return BOOK[k].desc
}
function shell() {
  return `<div id="vignette"></div>
    <canvas id="overlay"></canvas><div id="markers"></div>
    <section id="top">
      <div id="brand" class="jade corners"></div>
      <div id="stores" class="paper corners"></div>
      <div id="clock" class="jade corners"></div>
    </section>
    <nav id="nav">${sideNav.map(([act,symbol,name,info])=>btn('open '+act,icon(symbol)+`<small>${name}</small>`,'nav-btn',''+name+'|'+info)).join('')}</nav>
    <aside id="side"></aside>
    <section id="news" role="status"></section><section id="alerts"></section>
    <div id="mapwrap">
      <button id="minibtn" data-tip="舆图  M|点击前往此处，拖动可巡视全境。" aria-label="舆图">
        <canvas id="minimap" width="316" height="316"></canvas>
        <i class="nm">北</i><i class="rose"></i>
      </button>
      <div id="mapbar">${ib('home','focus','回到村心  F','mapbtn')} ${btn('open map','舆 图','maptitle','查看全图  M')} ${ib('north','compass','正北朝上','mapbtn')}</div>
    </div>
    <section id="tray">
      <section id="actionhint"></section>
      <nav id="categories" class="jade"></nav>
      <div id="shelf" class="jade corners"></div>
    </section>
    <section id="tools">
      <div id="camera-tools" class="jade">${btn('walk','入村','enter-walk','入村行走  G|在画面中心附近落脚，可切换第一或第三人称。')}${ib('turn -1','rotate','向左旋转  Q','flip')}${ib('zoom +','plus','拉近  滚轮上')}${ib('zoom -','minus','拉远  滚轮下')}${ib('turn 1','rotate','向右旋转  E')}</div>
      <div id="settings-tools"></div>
    </section>
    <section id="photo"></section><section id="poetry"></section>
    <div id="shade" hidden><section id="modal" class="paper corners" role="dialog" aria-modal="true"></section></div>
    <div id="tip" role="tooltip" hidden></div>
    <input type="file" id="readSave" accept=".json,application/json" hidden>`
}
export class UI {
  constructor(g) {
    this.g=g
    this.mini=document.createElement('canvas')
    this.mini.width=this.mini.height=336
    this.pictures=portraits(g.view)
    this.portraitSets=new Map([[g.town.region?g.town.s.map:0,this.pictures]])
    $('ui').innerHTML=shell()
    bindTrends($('modal'),g)
    document.addEventListener('click',e=>{
      const node=e.target.closest('[data-act]')
      if(!node||node.disabled)return
      this.hideTip()
      g.action(...node.dataset.act.split(' '))
    })
    document.addEventListener('pointerover',e=>{
      if(e.pointerType==='touch')return
      const node=e.target.closest('[data-tip]')
      if(node?.dataset.act?.startsWith('turnTile '))return this.hideTip()
      if(node&&this.tipNode!==node)this.tooltip(node)
      if(!node)this.hideTip()
    })
    document.addEventListener('pointerout',e=>{
      if(this.tipNode&&!this.tipNode.contains(e.relatedTarget))this.hideTip()
    })
    $('shade').addEventListener('pointerdown',e=>{if(e.target===$('shade'))g.action('close')})
    const map=$('minibtn')
    let dragging=false
    const seek=e=>{
      const r=map.getBoundingClientRect()
      g.view.center((e.clientX-r.left)/r.width*SIZE,(e.clientY-r.top)/r.height*SIZE)
    }
    map.onpointerdown=e=>{dragging=true;map.setPointerCapture(e.pointerId);seek(e)}
    map.onpointermove=e=>{if(dragging)seek(e)}
    map.onlostpointercapture=map.onpointerup=()=>dragging=false
    document.addEventListener('dragstart',e=>e.preventDefault())
    window.addEventListener('resize',()=>this.resize())
    $('readSave').addEventListener('change',e=>g.import(e.target))
    this.resize()
  }
  pic(t,cls=''){
    return this.pictures[t]?`<img class="portrait ${cls}" data-pic="${t}" alt="${BOOK[t].name}" draggable="false">`:icon(t,cls)
  }
  fillPics(scope=document) {
    for(const img of scope.querySelectorAll('img[data-pic]:not([src])'))img.src=this.pictures[img.dataset.pic]
  }
  resize() {
    const overlay=$('overlay')
    this.ratio=Math.min(2,devicePixelRatio)
    overlay.width=Math.floor(innerWidth*this.ratio);overlay.height=Math.floor(innerHeight*this.ratio)
    this.hideTip()
    this.mapRev=-1
  }
  update() {
    const g=this.g,t=g.town,s=t.s
    const style=t.region?s.map:0
    if(!this.portraitSets.has(style))this.portraitSets.set(style,portraits(g.view))
    if(this.pictures!==this.portraitSets.get(style)){
      this.pictures=this.portraitSets.get(style)
      for(const img of document.querySelectorAll('img[data-pic]'))img.removeAttribute('src')
    }
    if(this.tipNode&&!this.tipNode.isConnected)this.hideTip()
    document.body.classList.toggle('spring-feast',springFestival(t))
    document.body.classList.toggle('photo-on',g.photo)
    document.body.classList.toggle('walk-on',!!g.view.walk)
    document.body.classList.toggle('tour-on',g.tour>=0)
    document.body.classList.toggle('placing',!!g.tool)
    document.body.classList.toggle('tray-hidden',!!g.collapse)
    document.body.classList.toggle('in-modal',!!g.modal)
    $('view').style.cursor=g.dragging?'grabbing':g.tool?'crosshair':g.hoverId?'pointer':'grab'
    write('brand',btn('open town',`<span class="logotype">${TOPIC}</span><span class="vill-name"><b>${esc(s.name)}</b><small>${LEVELS[s.rank-1]} ${icon('next')}</small></span>`,'brandlink',esc(s.name)+' · 里正堂|点击管理聚落或改名'))
    const amounts=[['pop','人口',t.pop],['mood','民心',number(s.mood)],['health','健康',number(s.health)],['beauty','景致',+t.beauty.toFixed(1)],...KEYS.map(k=>[k,GOODS[k].name,number(s.stock[k])])]
    // All villages share the same resource slots. Keep their SVGs and focus.
    if(!this.amountNodes){
      write('stores',amounts.map(([k,name])=>btn('open '+(k==='pop'?'people':['mood','health','beauty'].includes(k)?'town 1':'stock'),
        `${art(k)}<span><small>${name}</small><b></b></span>`,'resource '+k,'@'+k)).join(''))
      this.amountNodes=Array.from($('stores').children,button=>({button,value:button.querySelector('b')}))
    }
    amounts.forEach(([k,,n],i)=>{
      const {button,value}=this.amountNodes[i],text=n>=10000?decimal(n/10000)+'万':String(n)
      if(value.textContent!==text)value.textContent=text
      if(k==='food'||k==='mood')button.classList.toggle('warn',k==='food'?t.daysFood<10:n<45)
    })
    const d=t.now,w=t.weather,paused=g.speed===0
    const timeInfo=`<div class="datebox">${btn('open calendar',`<i class="season season${d.season}">${TERMS[d.term]}</i><div><b>${d.year===1?'元':chinese(d.year)}年 · ${monthName(d)}</b><small>${icon(weatherIcon(w))}<span id="today"></span></small></div>`,'date',t.region?WEATHER[w]+'|'+weatherNotes[w]+'点开查看天气预报。':'节令|一年二十四节气，每月三十日。点开查看节日活动和天气。')}</div>`
    write('clock',timeInfo+`<div class="speed">${[0,1,2,5].map(a=>btn('speed '+a,a?a+'×':icon(paused?'play':'pause'),g.speed===a?'chosen':'',a?('以 '+a+' 倍速运行'):(paused?'继续  空格':'暂停  空格'))).join('')}</div>`)
    const today=$('today'),dateText=WEATHER[w]+'　'+dayName(d.day)
    if(today.textContent!==dateText)today.textContent=dateText
    write('settings-tools',[
      ib('open help','help','玩法与按键  ?'),ib('photo','camera','观景与截图  H'),
      ib('audio',g.settings.sound?'audio':'mute',g.settings.sound?'关闭音乐与音效':'开启音乐与音效'),
      ib('open saves','save','存档与新局'),ib('open options','gear','游戏设置  Esc')
    ].join(''))
    write('categories',CATEGORIES.map(([name,mark],i)=>btn('tab '+i,icon(mark)+`<span>${name}</span>`,i===g.cat?'chosen':'')).join('')+ib('collapse',g.collapse?'up':'down',g.collapse?'展开建造栏  B':'收起建造栏  B','fold'))
    const entries=CATEGORIES[g.cat][2]
    write('shelf',entries.map((key,i)=>{
      const def=BOOK[key],lock=s.rank<def.tier,low=!t.afford(def.cost),on=g.tool===key||key==='move'&&g.move
      return btn('tool '+key,`<div class="picture">${this.pic(key)}</div><span>${def.name}</span>${lock?icon('lock','small-lock'):`<small>${i+1}</small>`}`,`slot ${lock?'locked':low?'costly':''} ${on?'chosen':''}`,'#'+key)
    }).join(''))
    if(!document.activeElement?.matches('#side select'))this.renderSide()
    const event=!s.founding&&!s.ended&&feasts[feastIndex(d)]
    write('alerts',(event&&!celebrated(t)?btn('open calendar',icon('gift')+event[0]+' · '+event[1],'warning holiday'):'')+t.warnings.slice(0,3).map(([name,key])=>btn('jump '+key,icon('alert')+name,'warning')).join(''))
    const tour=t.sights[g.tour]||(g.tour===8&&t.festival>=0?{spec:FESTIVALS[t.festival]}:
      g.tour===DRAGON_TOUR?{spec:{name:'元宵迎龙灯',poem:esc(s.name)+' · 正月十五'}}:
      g.tour===FIREWORK_TOUR?{spec:{name:'新春焰火',poem:esc(s.name)+' · 火树银花'}}:null)
    write('poetry',tour?`<b>${tour.spec.name}</b><span>${tour.spec.poem}</span><i>栖川</i>`:'')
    const walk=g.view.walk
    const walkHint=walk&&touchMode()?'左侧拖动行走，拉远快跑　右侧拖动转头':'WASD 行走　Shift 快跑　拖动转头　Q E 转向　滚轮调远近　F 回村心'
    write('photo',g.photo?`${walk?'<div class="walk-hint">'+walkHint+'</div>':''}<div class="jade">
      ${walk?btn('cameraMode 1','第一人称',walk.mode===1?'chosen':'','第一人称  1')+btn('cameraMode 2','第三人称',walk.mode===2?'chosen':'','第三人称  2')+'<i class="walk-rule"></i>':btn('walk','入村','', '入村行走  G')}
      ${g.tour>=0&&g.tour<8?ib('tourStep -1','back','上一景')+ib('tourStep 1','next','下一景'):''}
      ${[['auto','随时辰'],['day','晴昼'],['sunset','薄暮'],['night',lanternDay(d)?'元宵灯夜':'灯夜']].map(([k,v])=>btn('light '+k,v,g.view.photo===k?'chosen':'')).join('')}${btn('shot',icon('camera')+' 存图','')}${walk?btn('walk','返回地图','','返回地图  Esc / G'):ib('photo','close','退出观景  H')}</div>`:'')
    this.renderPanel()
    this.fillPics()
    this.hint()
    if(this.tipNode?.dataset.tip?.startsWith('@'))this.tooltip(this.tipNode)
    if(t!==this.lastTown||t.rev!==this.mapRev||this.hiddenLots!==g.view.hiddenLots){
      this.makeMap();this.lastTown=t;this.mapRev=t.rev;this.hiddenLots=g.view.hiddenLots
    }
  }
  renderSide() {
    const g=this.g,t=g.town,s=t.s,q=t.quest
    const b=t.get(g.selected)
    const who=s.people.find(p=>p.id===g.person)
    if(who){
      const {role,needs}=t.personInfo(who),job=t.get(who.job),home=t.get(who.home)
      write('side',`<div class="paper info-pane corners"><h3>${esc(who.name)} <small>${who.age} 岁</small>${ib('cancel','close','关闭')}</h3>
        <div class="subrow">营生<b>${role} · ${who.task||g.view.life.actors.get(who.id)?.activity||'歇息'}</b></div>
        <p class="${needs.length?'loss':'plus'}">${needs.join(' · ')||'衣食无忧'}</p>
        <div class="tap-actions">${home?btn('locate '+home.id,'住处','light'):btn('tool house','建民居','light')}
        ${job?btn('locate '+job.id,BOOK[job.type].name,'light'):''}${btn('open people','调派','light')}</div></div>`)
      return
    }
    if(g.composing){
      const ids=g.composing,first=t.get(ids[0]),project=composition(t,ids)
      const warehouse=isWarehouse(first),noun=warehouse?'仓房':'院落'
      const name=warehouse?BOOK[first.type].name+'联仓':chinese((first.merged||0)+1)+'进四合院'
      const candidates=t.s.buildings.filter(q=>compatible(t,q,first))
      candidates.sort((a,b)=>Number(ids.includes(b.id))-Number(ids.includes(a.id))||
        Math.hypot(a.x-first.x,a.z-first.z)-Math.hypot(b.x-first.x,b.z-first.z))
      const fee=assemblyCost(first.w,first.type)
      const list=candidates.map(q=>{
        const n=ids.indexOf(q.id)
        return btn('joinPick '+q.id,(n<0?'○ ':chinese(n+1)+'　')+'('+ (q.x+1)+'，'+(q.z+1)+')',n<0?'light':'goldbtn')
      }).join('')
      write('side',`<div class="paper info-pane corners"><h3>合建${warehouse?'联仓':'四合院'} <small>${ids.length} / 4</small>${ib('cancel','close','取消')}</h3>
        <p>${project?'四处原址已腾空，可直接占用。取消选择可恢复原建筑。':'点地图上的金框或下方坐标选择'+noun+'，再点一次取消。可隔街、跨河选取。'}</p>
        <div class="merge-card"><b>${name} · ${first.w*2} × ${first.w*2} 格</b>
        ${t.free?'':cost(fee,t)}
        ${btn('joinPlace',project?'选择新址':'再选 '+(4-ids.length)+' 座','goldbtn wide','',!project||!t.afford(fee))}
        ${!t.afford(fee)?'<small>'+t.shortage(fee)+'</small>':''}</div>
        <div class="join-lots">${list}</div>
        ${candidates.length<4?'<p>还缺 '+(4-candidates.length)+' 座'+(warehouse?'同类同级同尺寸的仓房':'同进数的三级深宅大院')+'。</p>':''}</div>`)
      return
    }
    if(g.assembly||g.move&&t.get(g.move)?.merged){
      const q=g.assembly,lot=q?.after||t.get(g.move),store=isWarehouse(lot)
      write('side',`<div class="paper info-pane corners"><h3>${store?'联仓选址':q?'合院选址':'合院迁建'}${ib('cancel','close','取消')}</h3>
        <p>${store?BOOK[lot.type].name+'联仓':chinese(lot.merged)+'进四合院'} · ${lot.w} × ${lot.d} 格 · ${store?'容量 '+(q?.cap??depotSize(lot))+(lot.type==='barn'?' 担':' 份'):'可住 '+homeBeds(lot)+' 人'}</p>
        ${t.free?'':cost(q?.cost||{coin:5},t)+'<p>需 '+(q?.work||lot.w*5)+' 工日，另计清地和搬料。</p>'}
        <p>${q?'选中地块可直接使用，也可另选新址。':'点击新址开始迁建。'}按 R 转向。</p><div id="sitefacts"></div>
        <div class="tap-actions">${btn('rotate',icon('rotate')+' 转向','light')}${q?btn('joinBack',store?'重选仓房':'重选院落','light'):''}</div></div>`)
      return
    }
    if(b) { write('side',this.inspector(b));return }
    if(g.tile&& !g.tool) {write('side',this.tile(g.tile));return}
    if(g.tool) {
      const d=BOOK[g.tool]
      if(s.founding){
        write('side',`<div class="paper info-pane corners"><h3>${t.region?t.region.kind+' · ':''}择址立村</h3>${t.region?'<p>'+t.region.tip+'</p>':''}<p>先在平地放置唯一的里正堂。村民会自动清理树石，落址后开始计时。</p><div id="sitefacts"></div>${btn('open atlas','返回全境','light wide')}</div>`)
        return
      }
      const price=d.cost
      write('side',`<div class="paper info-pane corners build-pane"><h3>${d.name}${ib('cancel','close','取消  Esc')}</h3>
      ${isPlot(g.tool)?'<div id="plotSize"></div>':`<div class="spec">${this.pic(g.tool)}<div>${d.tool?'整地工具':d.path&&g.tool==='bridge'?'自动寻岸':d.w+' × '+d.d+' 格'}<span>${t.free?'即时完成':d.tool?'整地':(d.work||1)+' 工日'}${d.staff?' · '+d.staff+' 人':''}</span></div></div>
      ${!t.free&&g.move?cost({coin:5},t):!t.free&&Object.keys(price).length?cost(price,t):''}` }
      ${isCrop(g.tool)&&!g.move?btn('greenhouse',g.plant.greenhouse?'已选大棚 · 全年种植':'露天种植 · 改用大棚',g.plant.greenhouse?'goldbtn wide':'light wide'):''}
      ${g.tool==='house'&&!g.move?'<p>F 切换样式 · '+(g.houseStyle+1)+' / 8</p>':''}<p>${description(t,g.tool)}</p>${s.clearing.length&&['cut','mine'].includes(g.tool)?btn('unclear all','取消全部清理 · '+s.clearing.length+' 格','light wide'):''}
      ${d.out&&!isPlot(g.tool)?`<div class="subrow">满员日产${goodsRow(d.out)}</div>`:''}
      <div class="tap-actions">${!d.tool&&!isPlot(g.tool)&&!['road','dirt'].includes(g.tool)?btn('rotate',icon('rotate')+' 转向','light'):''}${btn('cancel','收起','light')}</div>
      ${!d.tool?'<div id="sitefacts"></div>':''}</div>`)
      return
    }
    const entry=t.sights[g.guide]
    if(entry){
      const a=entry.spec
      write('side',`<div class="paper quest corners">
      <div class="questtop">${icon('fan')}<span>八景图</span><span class="dash"></span>${ib('open sights','scroll','翻阅八景')}${ib('guide -1','close','停止追踪')}</div>
      <div class="questbody">${twig}<h3>${a.name}</h3><small>${BOOK[a.center].name}周围 ${a.r} 格 · ${a.effect}</small>
      <div class="goalrows">${goals(entry.rows)}</div>${entry.achieved?btn('visit '+g.guide,'入景一游','wide goldbtn'):''}</div></div>`)
      return
    }
    if(s.heritage) {
      const h=s.heritage
      const label=h.result==='won'?'旧县复兴':h.result==='time'?'重建纪事':'汛后重建'
      if(h.result)write('side',btn('open relief',icon('scroll')+label+icon('next'),'tinyQuest jade'))
      else write('side',`<div class="paper quest corners">
        <div class="questtop">${icon('flag')}<span>${label}</span><span class="dash"></span><small>剩 ${DEADLINE-s.day} 日</small></div>
        <div class="questbody">${goals(reliefGoals(t))}${btn('open relief','修缮与调运 '+icon('next'),'wide goldbtn')}</div></div>`)
      return
    }
    if(g.foldQuest||!q){
      write('side',btn('quest',icon('scroll')+(q?'乡里纪事':t.free?'自在营造':'名邑纪事')+icon('next'),'tinyQuest jade','查看乡志'))
      return
    }
    const [primary]=q.goals.filter(v=>v[1]<v[2])
    write('side',`<div class="paper quest corners">
      <div class="questtop">${icon('scroll')}<span>乡里纪事</span><span class="dash"></span><small>第${chinese(s.quest+1)}章</small>${ib('quest','up','收起目标')}</div>
      <div class="questbody">${twig}<h3>${q.name}</h3>
      <div class="goalrows">${goals(q.goals)}</div>
      <div class="reward">${q.done?btn('claim',icon('gift')+' 领取奖励','claim'):`<small>奖赏</small>${cost(q.reward)}${ib('open log','next','查看任务详情','mini-link')}`}</div>
      </div></div>`)
  }

  inspector(b) {
    const g=this.g,t=g.town,s=t.s,d=BOOK[b.type],v=t.info(b),work=!!b.left
    const rows=[]
    if(g.locatedType===b.type){
      const all=t.s.buildings.filter(q=>q.type===b.type)
      rows.push('<p>全村共 '+all.length+' 处 · 点击定位</p><div class="tap-actions" style="flex-wrap:wrap">'+all.map((q,i)=>btn('locateAll '+q.id,(i+1)+'号',q.id===b.id?'goldbtn':'light')).join('')+'</div>')
    }
    if(work||b.expansion){
      const job=b.expansion||b
      if(b.clear?.length){
        rows.push(`<div class="subrow">自动清地<b>${v.crew.length} 人 · 剩 ${b.clear.length} 格</b></div><p>${['yard','hall','field','orchard'].includes(b.type)||d.plant?'清完即可使用。':'清完自动搬料、施工。'}</p>`)
      }else{
        rows.push(`<div class="subrow">施工进度<b>${pct(1-job.left/job.work)}</b></div><div class="bar"><i style="width:${pct(1-job.left/job.work)}"></i></div>`)
        rows.push(`<div class="subrow">还需 ${decimal(job.left)} 工日<b>${v.crew.length} 人 · ${b.haul?'搬料':b.expansion?'扩建':'施工'}</b></div>`)
        rows.push(v.crew.length?`<p>${b.haul?'还需搬料 '+b.haul+' 趟。'+(v.staging.length?'另有 '+v.staging.length+' 名工匠提前进场整备。':'备齐后自动增派工匠。'):'全员到场后约 '+Math.ceil(job.left/dailyWork(t,b))+' 日完工。'}</p>`:btn('open people','等候人手 · 调整分派','light wide'))
      }
    }
    if(!work&&d.plant&&b.age<30)rows.push('<p>幼苗生长中 · 还需 '+(30-b.age)+' 日成树</p>')
    if(!work&&v.beds)rows.push(`<div class="subrow">住户<b>${v.residents.length} / ${v.beds} 人</b></div><p>${v.residents.map(p=>esc(p.name)).join('　')||'尚无人入住'}</p>`)
    if(!work&&d.staff) {
      rows.push(`<div class="subrow">在岗 ${v.people.length} / ${staffLimit(b)}<b class="${v.reason?'loss':'plus'}">${v.reason||'生产中'}</b></div>`)
      if(v.needsDepot)rows.push(btn('tool '+v.needsDepot,'建造'+BOOK[v.needsDepot].name,'light wide'))
      if(t.region&&d.farm){
        const protectedPlot=t.windShield(b)
        const source=b.greenhouse?'大棚':BOOK[t.region.shelter].name
        rows.push(btn('open map 5',`${protectedPlot?source+'挡风':'未挡风'} · 查看防风图`,'light wide',t.region.tip))
      }
      if(b.type==='ranch'){
        const a=stockOf(b)
        if(!b.sheep)rows.push('<div class="tap-actions herd-choice">'+['chicken','duck','goose','cow','sheep','pig'].map(k=>{
          const option=STOCK[k]
          return btn('animal '+b.id+' '+species.indexOf(k),'养'+option.name,option===a?'goldbtn':'light',option.name+' · '+option.price+' 文 / '+option.unit+'|'+option.days+' 日繁殖，屠宰得粮 '+option.meat+' 担')
        }).join('')+'</div>')
        const cap=penSize(b),surplus=Math.max(0,b.sheep-b.keep)
        const n=Math.min(surplus,Math.floor((t.capacity('food')-s.stock.food+1e-7)/a.meat))
        const progress=b.sheep<2?'成对繁殖 · '+a.days+' 日':b.sheep===cap?'满圈':(v.active?'繁殖':'暂停繁殖')+' '+b.bredDays+'/'+a.days+' 日'
        const buy=[1,2].map(q=>btn('buySheep '+b.id+' '+q,'购'+q+a.unit+(t.free?'':' '+q*a.price+'文'),'light','',b.sheep+q>cap||!t.afford({coin:q*a.price})))
        if(b.sheep)buy.push(btn('sellAnimal '+b.id,'售1'+a.unit+(t.free?'':' '+salePrice(b)+'文'),'light','出售一'+a.unit+a.name+'|空圈后可重新选择品种。'))
        rows.push(`<div class="subrow">${a.name}群 ${b.sheep} / ${cap} ${a.unit}<b>${progress}</b></div>`,
          `<p>${a.yield?a.produce+'折粮':a.produce+'供食'} · 每${a.unit}日耗粮 ${a.feed} 担 · 屠宰得粮 ${a.meat} 担</p>`,
          `<div class="tap-actions herd-buy">${buy.join('')}</div>`,
          `<div class="subrow">留养上限 · 超额自动屠宰 ${stepper('keepSheep '+b.id,b.keep,2,cap)}</div>`)
        if(surplus)rows.push(btn('slaughter '+b.id,n?'屠宰 '+n+' '+a.unit+' · 得粮 '+n*a.meat+' 担':'屠宰需粮仓空位 '+a.meat+' 格','goldbtn wide','',!n))
      }
      if(isCrop(b.type)){
        if(!b.greenhouse&&!b.expansion){
          const price=t.retrofitCost(b)
          rows.push(btn('retrofit '+b.id,'改造大棚 '+(t.free?'':cost(price,t)),'light wide',t.region?'全年种植 · 可抵御风沙、热浪和台风':'全年种植 · 田中已有稻谷会先收入粮仓',!t.afford(price)))
        }
        const status=b.seedling&&!b.greenhouse&&t.now.season===3&&!winterCrop(b)?(b.type==='field'?'来春自动续种':'来春恢复生长'):b.type==='field'?(!b.seedling?'待播种':b.growth<8?'生长 '+b.growth+'/8 日':b.seedling==='rice'?'田中 '+decimal(b.crop)+' 担':'已采收 '+(b.harvest||0)+'/6'):!b.seedling?'空园':b.growth<GROW_DAYS?'照料 '+b.growth+' / '+GROW_DAYS+' 日':'已成株'
        rows.push(cropSelect(s.map,b),`<div class="subrow">${b.greenhouse?'大棚':'露天'} · ${v.phase}<b>${status}</b></div>`)
      }
      if(b.type==='brewery')rows.push(`<select id="recipe" aria-label="酒方">${t.recipes.map(k=>`<option value="${k}" ${k===b.recipe?'selected':''}>${RECIPES[k]} · 存料 ${decimal(s.crops[k]||0)} 担</option>`).join('')}</select>`)
      if(v.out&&Object.keys(v.out).length)rows.push(`<div class="subrow">${v.rice>0?'每日蓄粮':'今日产出'}${goodsRow(v.rice>0?{food:v.rice}:v.out)}</div>`)
      if(d.input)rows.push(`<div class="subrow">${v.active?'每日用料':'开工需料'}${goodsRow(v.active?v.input:d.input)}</div>`)
      if(b.type==='smith'&&v.reason?.includes('铁料'))rows.push(btn('tool iron','建采矿场','light wide'))
      if(d.out)rows.push(`<div class="subrow">满员效率<b>${pct(v.rate)}</b></div><div class="factors">${v.factors.map(([k,f])=>`<span class="${f<1?'loss':'plus'}">${k} ${f>=1?'+':''}${pct(f-1)}</span>`).join('')}</div>`)
      if(d.out)rows.push(btn('open stock 6','生产上限 · '+Object.keys(d.out).map(k=>GOODS[k].name+' '+(s.limits[k]??'不限')).join(' / '),'limit-link wide'))
      rows.push(`<div class="subrow">用工上限 ${stepper('limit '+b.id,b.limit,0,staffLimit(b))}</div>`)
    }
    if(work||d.staff||b.expansion) {
      rows.push(`<div class="subrow">优先级 ${priority(b)}</div>`)
      if(v.people.length)rows.push(`<p>${v.people.map(p=>btn('person '+p.id,esc(p.name),'inline-link')).join('　')}</p>`)
      if(b.expansion&&v.crew.length)rows.push(`<p>工匠　${v.crew.map(p=>esc(p.name)).join('　')}</p>`)
    }
    if(!work&&d.storage&&b.type!=='hall'){
      for(const kind of b.type==='hall'?['barn','yard']:[b.type]){
        const n=filled(b,kind)
        if(n>=depotSize(b)-.01)rows.push('<b class="loss">'+d.name+'已满</b>')
        if(kind==='warehouse'){
          rows.push('<h4>百货货架 · '+decimal(n)+' / '+depotSize(b)+' 份</h4>'+KEYS.filter(k=>k!=='coin'&&depotKind(k)===kind).map(k=>'<div class="subrow">'+art(k)+GOODS[k].name+'<b>'+decimal(b.items[k]||0)+' '+GOODS[k].unit+'</b></div>').join(''))
          continue
        }
        rows.push(`<div class="subrow">${BOOK[kind].name}<b>${decimal(n)} / ${depotSize(b)} ${kind==='barn'?'担':'份'}</b></div><div class="bar"><i style="width:${pct(n/depotSize(b))}"></i></div>`)
        for(const [k,qty] of Object.entries(b.items))if(qty>.001&&depotKind(k)===kind)rows.push(`<div class="subrow">${GOODS[k].name}<b>${decimal(qty)} ${GOODS[k].unit}</b></div>`)
      }
    }
    if(!work&&d.beds)rows.push('<p>家中存量</p>'+goodsRow({food:b.pantry?.food||0,fuel:b.pantry?.fuel||0,tea:b.pantry?.tea||0}))
    if(!work&&fruitTree(b))rows.push(`<div class="subrow">果林景致<b>+${Math.min(5,b.w*b.d/4)}</b></div>`)
    if(!work&&d.beauty)rows.push(`<div class="subrow">景致<b>+${d.beauty*(b.type==='pavilion'&&t.panorama(b,2).water?2:1)}</b></div>`)
    if(b.damage)rows.push(`<p class="loss">水患减产还剩 ${b.damage} 日</p>`+btn('repair '+b.id,'修复 '+cost({wood:7,stone:4},t),'light wide'))
    if(compatible(t,b)){
      const store=isWarehouse(b),depth=(b.merged||0)+1
      const n=t.s.buildings.filter(h=>compatible(t,h,b)).length
      const next={...b,merged:depth},name=store?d.name+'联仓':chinese(depth)+'进四合院'
      const amount=store?'容量 '+4*depotSize(b)+' → '+depotSize(next)+(b.type==='barn'?' 担':' 份'):'可住 '+4*v.beds+' → '+homeBeds(next)+' 人'
      const quick=t.free&&t.mergePlan(b)
      rows.unshift(`<div class="merge-card"><div><b>${name}</b><span>${amount}</span></div>
        <small>可选 ${n} 座 · 任选 4 座，可用原址</small>
        ${t.free?'':cost(assemblyCost(b.w,b.type),t)}
        ${btn('joinHomes '+b.id,store?'合建联仓':'合建四合院','wide goldbtn')}${quick?btn('merge '+b.id+' '+quick.signature,'在原址合建','light wide'):''}</div>`)
    }else if(b.assembly){
      const note=isWarehouse(b)?'原库存并入临时仓，完工后扩容。':'住户携余粮临时安置，保留 '+v.tempBeds+' 张床位。'
      rows.unshift('<p class="merge-tip">'+note+(canUndoAssembly(t,b)?'撤工恢复四处原建筑。':'旧址已占用，腾空后才可撤工。')+'</p>')
    }else if(b.type==='court'&&!work)rows.push('<p class="merge-tip">升至三级后可选四座合建，院落间可隔街。</p>')
    if(['weave','hearth','kitchen'].includes(b.type)&&!work)rows.push('<p>晋升记录 · '+(b.operated?'已开工生产':'需完成一次生产')+'</p>')
    if(BOOK[b.type].ore&&!work)rows.push('<p>矿脉 · '+(t.free?'不限开采':t.quarryYears+' 年，剩余 '+Math.max(0,t.quarryLife-(b.minedDays||0))+' 个开采日')+'</p>')
    const upgrade=!work&&!b.expansion&&b.lv<3&&(d.beds||d.out||['barn','warehouse'].includes(b.type))&&b.type!=='hall'
    return `<div class="paper info-pane corners"><h3>${b.merged?(d.beds?chinese(b.merged)+'进四合院':d.name+' · '+b.merged+' 重联仓'):d.name}<small>${work?'在建':b.type==='hall'?LEVELS[s.rank-1]:d.beds||d.staff||['barn','warehouse'].includes(b.type)?b.lv+' 级':''}</small>${ib('cancel','close','关闭')}</h3>
      <div class="spec">${this.pic(b.type)}<div><span>${b.w} × ${b.d} 格</span><span class="${v.connected?'plus':'muted'}">${v.connected?'已通主路':'未通主路'}</span></div>${ib('locate '+b.id,'pin','移到此处','mini-link')}</div>
      ${rows.join('')}
      ${!work&&d.beds?'<p>可住 '+v.beds+' 人'+(upgrade?'，扩建后可住 '+homeBeds({...b,lv:b.lv+1})+' 人':'')+'。</p>':!work&&d.storage&&b.type!=='hall'?'' :'<p>'+description(t,b.type)+'</p>'}
      ${!work&&b.merged&&d.beds?btn('walk '+b.id,'入院游览','light wide','走近四合院正门，绕影壁入庭'):''}
      ${b.type==='hall'?btn('open town','管理聚落 '+icon('next'),'wide goldbtn'):''}
      ${(b.type==='market'||b.type==='dock')&&!work?btn('open trade','前往商贸','wide goldbtn'):''}
      ${upgrade?btn('upgrade '+b.id,`扩建 ${cost(upgradeCost(b),t)}`,'wide upgrade light','扩建至 '+(b.lv+1)+' 级|'+(d.beds?'可住 '+homeBeds({...b,lv:b.lv+1})+' 人':d.storage?'容量增加'+d.storage*5**(b.merged||0):'基础产量增加 55%'),!t.afford(upgradeCost(b))):''}
      <div class="tap-actions">${d.staff&&!work?btn('halt '+b.id,b.paused?'复工':'停工','light'):''}
      ${t.movable(b)?btn('move '+b.id,'迁建','light','迁建花费 5 文'):''}${b.type!=='hall'&&!t.committed.has(b.id)?btn('destroy '+b.id,work?'撤工':'拆除','danger-text light'):''}</div>
    </div>`
  }
  tile(p) {
    const t=this.g.town,v=t.world.get(p.x,p.z)
    if(!v)return ''
    const r=t.resources[idx(p.x,p.z)]
    return `<div class="paper info-pane corners"><h3>${r==='wood'?'林木':r==='stone'?'露岩':t.region?terrainName(t,v):{grass:'原野',hill:'山地',water:'溪流'}[v.ground]}${ib('cancel','close','关闭')}</h3>
      <div class="subrow">地块<b>${p.x+1} · ${p.z+1}</b></div>
      ${v.ground==='grass'?`<div class="subrow">地力<b>${pct(v.fertility)}</b></div><div class="subrow">近水<b>${v.water<2?'是':'否'}</b></div>`:''}
      <p>${r==='wood'?'保留树木可提高附近采集屋和护林场的产量。':r==='stone'?'可取散石，露岩可提高附近采石场和采矿场的产量。':v.ground==='water'?'可跨水架桥，也可在岸上建造渔舍和商埠。':v.ground==='hill'?'山坡难以施工。山脚的茶园、采石场和采矿场产量更高。':'平坦开阔，适宜营造。选择下方建筑开始规划。'}</p>
      ${t.s.clearing.includes(idx(p.x,p.z))?btn('unclear','取消清理','wide goldbtn'):r?btn('collect '+r,'就地'+(r==='wood'?'伐树':'拾石'),'wide goldbtn'):v.ground==='water'?btn('tool bridge','架设拱桥','wide goldbtn'):''}</div>`
  }
  hint() {
    const g=this.g,tool=g.tool,t=g.town,p=g.preview
    let h=''
    if(tool){
      const d=BOOK[tool]
      if($('plotSize')){
        const b=p?.b||t.get(g.move)||{...g.plant,type:tool,w:1,d:1}
        write('plotSize',`<div class="subrow">${b.w} × ${b.d} 格<b>${tool==='yard'?(p?.obstacles?.length&&!t.free?'清完即用':'即划即用'):staffLimit(b)+' 人上限'}</b></div>${t.free?'':cost(p?.cost||(g.move?{coin:5}:t.quote(b)),t)}`)
      }
      if($('sitefacts')){
        const facts=[]
        if(p?.ok||p?.rate!=null){
          if(p.rate!=null){
            facts.push(`<div class="subrow">选址效率<b class="${p.rate<1?'loss':'plus'}">${pct(p.rate)}</b></div>`)
            if(p.factors.length)facts.push(`<div class="factors">${p.factors.map(([k,f])=>`<span class="${f<1?'loss':'plus'}">${k} ${f>=1?'+':''}${pct(f-1)}</span>`).join('')}</div>`)
          }
          if(d.staff&&t.floodRisk(p.b)&&!t.free)facts.push('<div class="site-warn">近水易涝，建议加筑护岸堤</div>')
          if(p.ok&&!t.free&&(p.wood||p.stone))facts.push(`<div class="subrow">自动清地 · ${p.obstacles.length} 格${cost({...(p.wood?{wood:p.wood*2}:{}),...(p.stone?{stone:p.stone}:{})})}</div>`)
        }
        if(p?.ok&&p.obstacles.some(row=>row[2]))facts.push('<div class="site-warn">清地范围包含已栽种的景观树。</div>')
        if(g.points&&['road','dirt','wall','levee'].includes(tool)&&!t.free){
          const n=g.points.filter(a=>t.resources[idx(a.x,a.z)]||BOOK[t.at(a.x,a.z)?.type]?.plant).filter(a=>t.inspect(tool,a.x,a.z).ok).length
          if(n)facts.push('<div class="subrow">自动清地<b>'+n+' 格</b></div>')
        }
        write('sitefacts',facts.join(''))
      }
      const words={field:p?.ok?p.b.w+'×'+p.b.d+' 格 · '+staffLimit(p.b)+' 人上限 · 拖动圈地':'拖动圈地',dirt:'拖动铺土路',levee:'沿岸拖动筑堤',road:'拖动铺路',cut:'框选林木',mine:'框选露岩',remove:'点选建筑或拖动清路',move:'点选要迁走的建筑'}
      if(isPlot(tool))words[tool]=(p?p.b.w+'×'+p.b.d+' 格 · ':'')+'拖动圈地'
      const span=g.points?.length>1&&['road','dirt','wall','levee'].includes(tool)
      const label=g.assembly?(isWarehouse(g.assembly.after)?d.name+'联仓':'四合院')+' · 选址':g.move?'迁建 · '+(t.get(g.move)?.merged?'四合院':d.name):tool==='orchard'?(g.plant.greenhouse?'大棚果园':'空果园'):tool==='field'?(g.plant.greenhouse?'大棚空田':'空田'):d.name+(span?' · '+g.points.length+' 格':'')
      const rate=p?.rate!=null?`<b class="${p.rate<1?'yellow':'mint'}">选址 ${pct(p.rate)}</b>`:''
      const route=p?.ok&&(d.staff||d.beds)?(p.road?'已通主路':'未通主路'):''
      const scenic=t.sights[g.guide]
      const potential=scenic&&p?.ok?assess(t,scenic.spec,p.b,g.move):null
      const notice=potential&&potential.score>scenic.score?`<b class="mint">${scenic.spec.name} +1</b>`:''
      h=`<div class="hint jade"><strong>${label}</strong>${!t.free&&p?.cost?cost(p.cost,t):!t.free&&g.points&&d.cost?cost(Object.fromEntries(Object.entries(d.cost).map(([k,v])=>[k,v*g.points.length])),t):''}
        ${p&&!p.ok?`<span class="yellow">${p.msg}</span>`:`${rate} ${route} ${p?.obstacles?.length&&!t.free?'<b class="mint">自动清地 '+p.obstacles.length+' 格</b>':''} <span>${g.move?'点击迁入新址':words[tool]||'点击落址'}</span>`}
        ${notice}${!words[tool]?btn('rotate',icon('rotate')+' R','hintKey','转向 R'):''}
        ${ib('cancel','close','右键取消  Esc','hintKey')}
        </div>`
    }
    write('actionhint',h)
  }
  renderPanel(force=false) {
    const g=this.g,el=$('modal')
    $('shade').hidden=!g.modal
    if(!g.modal) {write('modal','');this.lastPanel=null;return}
    if(!force&&this.lastPanel===g.modal&&this.panelSerial===g.town.serial)return
    const scroll=el.querySelector('.modal-body')?.scrollTop||0
    el.className='paper corners book-'+g.modal
    const prev=this.lastPanel
    const focus=prev===g.modal&&el.contains(document.activeElement)?document.activeElement.dataset.act:''
    this.lastPanel=g.modal;this.panelSerial=g.town.serial
    write('modal',book(g))
    this.fillPics(el)
    if(g.startup&&g.modal==='saves')el.querySelector('.modal-x')?.remove()
    const body=el.querySelector('.modal-body')
    if(body&&prev===g.modal)body.scrollTop=scroll
    if(focus?.startsWith('turnTile ')){
      const current=el.querySelector('[data-act="'+focus+'"]:enabled')
      const next=current||el.querySelector('.trial [data-act^="turnTile "]:enabled,.trial .trial-buttons .goldbtn')
      next?.focus({preventScroll:true})
    }
    if(g.modal==='map')this.bigMap()
    if(g.modal==='confirm'){
      const scene=el.querySelector('[data-scene]')
      if(scene)scene.style.backgroundImage='url('+regionArt(+scene.dataset.scene)+')'
    }
    if(g.modal==='atlas'){
      mountAtlas(el)
      this.drawAtlas()
    }
    if(g.modal==='calendar')for(const canvas of el.querySelectorAll('[data-term]'))drawSeason(canvas,+canvas.dataset.term,g.town.s.map,canvas.dataset.weather)
  }
  tooltip(node) {
    const g=this.g,t=g.town,tip=$('tip')
    const code=node.dataset.tip,k=code.slice(1)
    let content=''
    if(code.startsWith('@')) {
      if(k==='pop')content=`<h4>全村 ${t.pop} 人</h4><p>房舍可住 ${t.beds} 人，成年 ${t.adults.length} 人，空闲 ${t.idle} 人。</p>点击查看住户与工位`
      else if(k==='health'||k==='beauty')content=k==='health'?'健康 · 近井居住和医馆有助于恢复健康':'景致 · 栽树、修亭和建园可提升民心'
      else if(k==='mood')content=`<h4>民心 ${number(t.s.mood)} / 100</h4><p>正趋向 ${number(t.target)}。民心高于 60、健康高于 65，备粮至少 10 日且有空床，季节交替时村里可添丁。落户申请每隔两三年在秋天送来。</p>点击查看民心详情`
      else content=`<h4>${art(k)} ${GOODS[k].name}　${num(t.s.stock[k])} ${GOODS[k].unit}</h4>
        <p>${k==='food'&&t.region?'当地田作、果实、渔获与畜产都计入粮食。点开仓廪可查看分项收成。':GOODS[k].detail}</p>预计每日净增 ${delta(t.daily(k))}
        ${t.free?'<br>自在营造 · 不限建材':k==='coin'?`<br>月税与游资 +${t.tax+t.visitors} 文<br>工钱、公费与欠付 −${t.expenses+t.feeOwed} 文`:k==='food'?`<br>现粮可吃 ${t.daysFood} 日`:`<br>可再存 ${num(t.capacity(k)-t.s.stock[k])}`}`
    } else if(code.startsWith('#')) {
      const d=BOOK[k]
      content=`<h4>${d.name} <small>${d.tool?'':isPlot(k)?'拖动圈地':d.w+'×'+d.d+' 格'}${d.staff?'　'+d.staff+' 人':''}</small></h4>
        ${t.free||!Object.keys(d.cost).length?'':cost(d.cost,t)}<p>${description(t,k)}</p>
        ${d.tier>t.s.rank?`<span class="yellow">升为${LEVELS[d.tier-1]}后开放</span>`:d.out?'满员日产 '+goodsRow(d.out):t.free?'即时完成':d.tool?'安排劳力':(d.work||1)+' 工日'}`
    } else {
      const [title,words]=code.split('|')
      content=`<h4>${esc(title)}</h4>${words?`<p>${esc(words)}</p>`:''}`
    }
    tip.innerHTML=content
    tip.hidden=false
    const r=node.getBoundingClientRect(),b=tip.getBoundingClientRect()
    let x=clamp(r.left+(r.width-b.width)/2,8,innerWidth-b.width-8),y=r.bottom+9
    if(r.top>innerHeight*.58||y+b.height>innerHeight-10)y=r.top-b.height-9
    if(node.closest('#nav')) {x=r.right+12;y=r.top+2}
    tip.style.left=roundPx(x);tip.style.top=roundPx(Math.max(7,y))
    this.tipNode=node
  }
  hideTip() {this.tipNode=null;if($('tip'))$('tip').hidden=true}
  note(msg,kind='info') {
    const n=document.createElement('div')
    n.className='toast '+kind
    n.innerText=msg
    const news=$('news')
    news.append(n)
    while(news.children.length>4)news.firstChild.remove()
    setTimeout(()=>n.remove(),4270)
  }
  makeMap() {
    const g=this.g,t=g.town,ctx=this.mini.getContext('2d')
    const unit=this.mini.width/SIZE
    ctx.fillStyle='#a7b575'
    ctx.fillRect(0,0,this.mini.width,this.mini.height)
    for(const v of t.world.land) {
      let col=v.ground==='hill'?'#827957':v.ground==='water'?'#508d92':v.water<.8?'#d7bc89':'#acb576'
      if(v.ground==='hill'&&v.h>1.1)col=v.h>1.7?'#5a6354':'#686849'
      ctx.fillStyle=surveyColor(t.s.map,v)||col
      ctx.fillRect(v.x*unit,v.z*unit,unit,unit)
      const r=t.resources[idx(v.x,v.z)]
      if(!r)continue
      ctx.fillStyle=r==='stone'?'#857963':'#4d7041'
      ctx.beginPath()
      ctx.arc((v.x+.5)*unit,(v.z+.5)*unit,.55*unit,0,Math.PI*2)
      ctx.fill()
    }
    for(const b of t.s.buildings) {
      if(g.view.hiddenLots?.has(b.id))continue
      const d=BOOK[b.type]
      ctx.fillStyle=b.type==='hall'?'#bb3021':b.left?'#ffe0b5':d.path?'#f5e5b7':d.farm?'#edb637':d.plant?'#487347':d.beds?'#e4d1ad':'#845138'
      ctx.fillRect(b.x*unit,b.z*unit,b.w*unit,b.d*unit)
      if(!d.path){
        ctx.strokeStyle='#624930';ctx.lineWidth=.95
        ctx.strokeRect(b.x*unit,b.z*unit,b.w*unit,b.d*unit)
      }
    }
  }
  drawMini(dst,layer=null) {
    const v=this.g.view,t=this.g.town,ctx=dst.getContext('2d')
    const scale=dst.width/SIZE
    if(!layer)ctx.drawImage(this.mini,0,0,dst.width,dst.height)
    else{
      for(const {x,z,color} of layer){
        ctx.fillStyle=color
        ctx.fillRect(x*scale,z*scale,scale,scale)
      }
      ctx.lineWidth=1.6
      for(const b of t.s.buildings) {
        if(BOOK[b.type].path) {
          if(this.g.panelTab!==3) {
            ctx.fillStyle='#f9eac890'
            ctx.fillRect(b.x*scale,b.z*scale,b.w*scale,b.d*scale)
          }
        }else{
          ctx.strokeStyle='#3b392bb0'
          ctx.strokeRect(b.x*scale,b.z*scale,b.w*scale,b.d*scale)
        }
      }
      const c=bounds(t.hall)
      ctx.fillStyle='#b23329';ctx.lineWidth=2.1;ctx.strokeStyle='#fff3c0'
      ctx.beginPath();ctx.arc(c.x*scale,c.z*scale,scale*.75,0,Math.PI*2);ctx.fill();ctx.stroke()
    }
    if(this.g.locatedType)for(const b of t.s.buildings)if(b.type===this.g.locatedType){
      const p=bounds(b)
      ctx.beginPath();ctx.arc(p.x*scale,p.z*scale,Math.max(4,scale),0,Math.PI*2)
      ctx.fillStyle='#ffb835';ctx.strokeStyle='#752819';ctx.lineWidth=2;ctx.fill();ctx.stroke()
    }
    ctx.beginPath()
    for(const [x,z] of [[0,0],[v.w,0],[v.w,v.h],[0,v.h]]) {
      const a=v.ground(x,z)
      ctx.lineTo(a.x*scale,a.z*scale)
    }
    ctx.closePath()
    ctx.fillStyle='#fff9d92b'
    ctx.fill()
    ctx.strokeStyle='#20494288'
    ctx.lineWidth=5;ctx.stroke()
    ctx.strokeStyle='#fff7db'
    ctx.lineWidth=2.7;ctx.stroke()
    const f=v.focus
    ctx.fillStyle='#fffbdd';ctx.strokeStyle='#1b3b35';ctx.lineWidth=1.75
    ctx.save();ctx.translate(f.x*scale,f.z*scale);ctx.rotate(-f.yaw)
    ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,7);ctx.lineTo(0,4);ctx.lineTo(-7,7);ctx.closePath()
    ctx.fill();ctx.stroke();ctx.restore()
  }
  drawAtlas(){
    for(const canvas of document.querySelectorAll('canvas[data-village]')){
      const {current,state,seed,map}=plot(this.g.town,+canvas.dataset.village)
      const world=current?this.g.town.world:new Valley(seed,map,state?.legacy,!state||state.terrainV===2)
      const ctx=canvas.getContext('2d'),unit=canvas.width/SIZE
      for(const {x,z,h,ground,forest,water} of world.land){
        ctx.fillStyle=surveyColor(map,{ground,h,water})||(ground==='water'?'#478993':ground==='hill'?(h>2?'#245855':'#50806a'):
          water<1?'#e2c58c':forest>.57?'#91a569':'#b9be7c')
        ctx.fillRect(x*unit,z*unit,unit,unit)
      }
      if(state)for(const b of state.buildings){
        ctx.fillStyle=BOOK[b.type].path?'#faebc6':'#81472f'
        ctx.fillRect(b.x*unit,b.z*unit,unit*b.w,unit*b.d)
      }
      const hall=state?.buildings.find(b=>b.type==='hall')
      if(!hall)continue
      ctx.beginPath();ctx.arc((hall.x+hall.w/2)*unit,(hall.z+hall.d/2)*unit,6,0,Math.PI*2)
      ctx.fillStyle=state?'#a12e22':'#79573b'
      ctx.strokeStyle='#fff0b8';ctx.lineWidth=2;ctx.fill();ctx.stroke()
    }
  }
  bigMap() {
    const big=$('fullmap')
    if(!big)return
    const g=this.g,layer=survey(g.town,g.panelTab)
    this.drawMini(big,g.panelTab?layer:null)
    big.onpointermove=e=>{
      const r=big.getBoundingClientRect()
      const x=clamp(Math.floor(SIZE*(e.clientX-r.left)/r.width),0,SIZE-1),z=clamp(Math.floor(SIZE*(e.clientY-r.top)/r.height),0,SIZE-1)
      const plot=layer[idx(x,z)]
      $('mapread').textContent=(x+1)+' · '+(z+1)+'　'+plot.name+'　'+plot.desc
    }
    big.onclick=e=>{
      const r=big.getBoundingClientRect()
      this.g.view.center(SIZE*(e.clientX-r.left)/r.width,SIZE*(e.clientY-r.top)/r.height)
      this.g.action('close')
    }
  }
  overlay() {
    const g=this.g,v=g.view,t=g.town
    const canvas=$('overlay'),ctx=canvas.getContext('2d')
    if(this.tipNode&&!this.tipNode.isConnected)this.hideTip()
    ctx.setTransform(this.ratio,0,0,this.ratio,0,0)
    ctx.clearRect(0,0,innerWidth,innerHeight)
    if(!g.photo) {
      const mini=$('minimap')
      // Reading offsetWidth here forced a synchronous layout after every tick.
      this.drawMini(mini)
      const cell=(b,fill,line='#ffe6a5',weight=1.7,h=.052)=>{
        ctx.beginPath()
        for(const [x,z] of [[0,0],[1,0],[1,1],[0,1]]) {
          const p=v.project(b.x+x*(b.w||1),h,b.z+z*(b.d||1))
          ctx.lineTo(p.x,p.y)
        }
        ctx.closePath()
        if(fill){ctx.fillStyle=fill;ctx.fill()}
        ctx.lineWidth=weight;ctx.strokeStyle=line;ctx.stroke()
      }
      const radius=(b,r)=>{
        ctx.beginPath()
        for(let i=0;i<84;i++){
          const corner=Math.floor(i/21),a=(corner+i%21/20)*Math.PI/2
          const x=b.x+(corner===0||corner===3?b.w:0)
          const z=b.z+(corner<2?b.d:0)
          const p=v.project(x+Math.cos(a)*r,.072,z+Math.sin(a)*r)
          ctx.lineTo(p.x,p.y)
        }
        ctx.closePath()
        ctx.fillStyle='#ffec9220';ctx.fill()
        ctx.save();ctx.setLineDash([5,5]);ctx.lineWidth=1.8;ctx.strokeStyle='#fff6be';ctx.stroke();ctx.restore()
      }
      const p=g.preview
      const choosing=g.composing
      if(choosing){
        const first=t.get(choosing[0])
        for(const h of t.s.buildings){
          if(!compatible(t,h,first))continue
          const n=choosing.indexOf(h.id)
          cell(h,n<0?'#ffe06320':'#3ce7a94a',n<0?'#ffd369':'#82ffd6',n<0?2:3)
          if(n<0)continue
          const pos=v.project(h.x+h.w/2,1.32,h.z+h.d/2)
          ctx.save();ctx.fillStyle='#184637';ctx.strokeStyle='#ffe29b'
          ctx.beginPath();ctx.arc(pos.x,pos.y,14,0,Math.PI*2);ctx.fill();ctx.stroke()
          ctx.fillStyle='#fff2c6';ctx.textAlign='center';ctx.font='bold 16px serif';ctx.fillText(chinese(n+1),pos.x,pos.y+5);ctx.restore()
        }
      }
      const sight=t.sights[g.guide]
      if(sight?.center){
        radius(sight.center,sight.spec.r)
        for(const b of sight.members)cell(b,'','#ffe099',1.9)
      }
      if(g.tool&&g.cursor){
        if(p){
          if(BOOK[p.b.type].radius)radius(p.b,BOOK[p.b.type].radius)
          if(!p.ok&&p.msg.includes('坡度')){
            for(let z=p.b.z;z<p.b.z+p.b.d;z++)for(let x=p.b.x;x<p.b.x+p.b.w;x++){
              const tile=t.world.get(x,z),bad=tile?.ground!=='grass'||t.at(x,z)&&!BOOK[t.at(x,z).type].plant
              cell({x,z,w:1,d:1},bad?'#ff332a88':'#70ffc729',bad?'#ff6655':'#d5ffc1',1.6)
            }
          }else cell(p.b,p.ok?'#70ffc729':'#fe555849',p.ok?'#d5ffc1':'#ffd1b4',2.5)
          if(p.ok&&!t.free)for(const [i] of p.obstacles)cell(t.world.land[i],'#ffe2aa40','#ffce82',1.6)
          if(p.b.type!=='bridge') {
            const mid=bounds(p.b),dx=[0,1,0,-1][p.b.rot],dz=[1,0,-1,0][p.b.rot]
            const x=mid.x+dx*p.b.w*.5,z=mid.z+dz*p.b.d*.5
            ctx.beginPath()
            for(const [l,f] of [[-.23,.05],[.23,.05],[0,.37]]) {
              const a=v.project(x+dx*f+dz*l,.073,z+dz*f-dx*l)
              ctx.lineTo(a.x,a.y)
            }
            ctx.closePath();ctx.fillStyle='#fff5b1';ctx.fill();ctx.lineWidth=1;ctx.strokeStyle='#72472e';ctx.stroke()
          }
        } else if(g.points) {
          for(const a of g.points) {
            const q=t.world.get(a.x,a.z)
            if(!q)continue
            const b=t.at(a.x,a.z)
            const ok=['road','dirt','wall','levee'].includes(g.tool)?t.inspect(g.tool,a.x,a.z).ok:g.tool==='move'?t.movable(b):g.tool==='remove'?b&&(g.points.length>1?['dirt','road'].includes(b.type):b.type!=='hall'):t.resources[idx(a.x,a.z)]===(g.tool==='cut'?'wood':'stone')
            cell(b&&['remove','move'].includes(g.tool)?b:a,ok?g.tool==='remove'?'#fd735d60':'#95ffbd46':'#e145313b',ok?'#ffeb9e':'#ffa88a',1.27)
          }
        }
      }
      const chosen=t.get(g.selected),under=t.get(g.hoverId)
      if(g.locatedType&&chosen?.type===g.locatedType)for(const item of t.s.buildings)if(item.type===g.locatedType)cell(item,'#ffbe3855','#ffdb71',3)
      if(chosen||(!g.tool&&under)) {
        const b=chosen||under
        if(chosen&&BOOK[b.type].radius)radius(b,BOOK[b.type].radius)
        cell(b,'',chosen?'#ffdc7e':'#fff2c2b3',chosen?2.6:1.5)
      } else if(g.tile&&!g.tool)cell(g.tile,'#ffec822e','#ffea94',2.2)
      for(const i of t.s.clearing)cell(t.world.land[i],'#ff88263d','#ffdda9')
      if(!g.tool)for(const b of t.s.buildings) {
        const state=t.info(b)
        const job=b.expansion||b
        if(v.hiddenLots?.has(b.id))continue
        if(!job.left&&!(b.damage>0)&&(!state.reason||!['缺人手','已停工','已达生产上限','待购牲畜','等待栽植'].includes(state.reason)&&!state.reason.startsWith('缺')))continue
        const mid=bounds(b),model=v.models.get(b.id)
        if(!model)continue
        const pos=v.project(mid.x,model.geometry.boundingBox.max.y+.081,mid.z)
        if(b.clear?.length){
          for(const [i] of b.clear)cell(t.world.land[i],'#f5b45027','#f6cd80',1.3)
          ctx.fillStyle='#233f36eb';ctx.fillRect(pos.x-27,pos.y-20,54,19)
          ctx.fillStyle='#ffe3a6';ctx.textAlign='center';ctx.font='12px sans-serif'
          ctx.fillText('清地 '+b.clear.length+' 格',pos.x,pos.y-6)
        }else if(job.left) {
          ctx.fillStyle='#183d37';ctx.fillRect(pos.x-25,pos.y-7,50,8)
          ctx.fillStyle='#ffd48c';ctx.fillRect(pos.x-23,pos.y-5,46*(1-job.left/job.work),4)
        } else {
          ctx.fillStyle=b.paused?'#2e4947':'#a94f37'
          ctx.strokeStyle='#fff2cf';ctx.lineWidth=1.35
          ctx.beginPath();ctx.arc(pos.x,pos.y-7,9,0,Math.PI*2);ctx.fill();ctx.stroke()
          ctx.fillStyle='#fff2cf';ctx.textAlign='center';ctx.font='bold 13px sans-serif'
          ctx.fillText(state.reason==='待购牲畜'?'购':state.reason==='等待栽植'?'种':state.reason==='已达生产上限'?'满':b.paused?'Ⅱ':'!',pos.x,pos.y-2)
        }
      }
    }
  }
}
const roundPx=n=>Math.round(n)+'px'
export function priority(b) {
  return `<span class="rank-toggle">${[-1,0,1].map(i=>btn('priority '+b.id+' '+i,['低','中','高'][i+1],b.priority===i?'on':'')).join('')}</span>`
}
export function stepper(act,value,min,max) {
  return `<div class="stepper">${btn(act+' -1',icon('minus'),'','减少',value<=min)}<b>${value}</b>${btn(act+' 1',icon('plus'),'','增加',value>=max)}</div>`
}
export function goodsRow(obj) {
  return `<span class="cost">${Object.entries(obj).map(([k,v])=>`<span data-tip="${GOODS[k].name}">${art(k)}${decimal(v)}</span>`).join('')}</span>`
}
