// Independent profile; all write, reload and import checks use synthetic villages.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {start,entry} from './browser.mjs'
import {riverMouths} from '../src/land.js'
import {Valley,SIZE} from '../src/world.js'
import {restore,summary} from '../src/storage.js'

const target='qa/issue11'
await mkdir(target,{recursive:true})
execFileSync(process.execPath,['tools/build.mjs','--dev'],{stdio:'inherit'})
const {browser,page,errors}=await start(1440,900)
const check=(ok,msg)=>{assert(ok,msg);console.log('✓',msg)}
const run=(fn,data)=>page.evaluate(fn,data)
const wait=ms=>page.waitForTimeout(ms)
const click=(act,where='#modal')=>page.locator(where+' [data-act="'+act+'"]:visible').first().click()
const esc=()=>page.keyboard.press('Escape')
const shot=async(name,clean=false)=>{
  await page.mouse.move(10,108)
  await wait(175)
  await page.screenshot({path:target+'/'+name+'.png',style:(clean?'#ui':'#news,#tip')+'{display:none!important}'})
}
const day=async n=>run(n=>{
  game.speed=0;game.elapsed=0;game.town.s.day=n;game.town.refresh(true);game.refresh()
},n)
const camera=async(x,z,zoom,pitch,yaw,light='day')=>run(cam=>{
  const v=game.view
  v.photo=cam.light
  Object.assign(v.goal,{x:cam.x,z:cam.z,zoom:cam.zoom,pitch:cam.pitch,yaw:cam.yaw})
  v.updateCam(1);v.render(0)
},{x,z,zoom,pitch,yaw,light})
page.setDefaultTimeout(14000)
const init=async()=>{
  await page.goto(entry+'?seed=318')
  await page.waitForFunction(()=>window.game?.view.time>.01)
  await run(()=>{game.speed=0;game.settings.cycles=false;game.refresh()})
}
async function enterAtlas(){
  await page.keyboard.press('m')
  await click('open atlas')
}
async function put(x,z){
  const p=await run(([x,z])=>game.view.project(x,0,z),[x,z])
  assert(p.visible)
  await page.mouse.move(p.x,p.y)
  await page.waitForFunction(()=>game.preview?.ok&&game.view.planning?.visible)
  await page.mouse.click(p.x,p.y)
}
async function archiveChecks(){
  const base=await run(()=>{
    const t=game.town
    t.s.name='栖川故里';t.s.stock.coin=1050;t.s.regionSeed=852
    t.refresh();game.refresh();game.autosave()
    return {buildings:t.s.buildings,stock:t.s.stock,people:t.s.people.map(p=>p.name)}
  })
  await enterAtlas();await click('buy 9');await click('confirm')
  await put(23.5,23.5)
  await run(()=>{game.speed=0;game.town.s.stock.coin=301;game.town.refresh();game.refresh()})
  await enterAtlas();await click('buy 10');await click('confirm')
  check(await run(()=>game.town.atlas.current===10&&game.town.s.founding&&game.tool==='hall'),'初次进入鸣沙泉仍可免费立堂')
  const site=await run(()=>{
    const t=game.town
    for(let x=64;x>=44;x--)for(let z=60;z>34;z--){
      const p=t.inspect('hall',x,z)
      if(!p.ok||p.obstacles.length)continue
      if(Array.from({length:7},(_,j)=>t.world.get(x+j-2,z+3)?.ground==='grass'&&!t.resources[x+j-2+80*(z+3)]).every(Boolean))
        return [x+1.5,z+1.5]
    }
  })
  assert(site)
  await camera(...site,1.48,.728,.19)
  await put(...site)
  await day(14)
  await camera(20,21,1.49,.66,.15)
  await click('open calendar','#clock');await click('feast')
  await wait(541)
  check(await run(([x,z])=>{
    const p=game.parade,v=game.view,t=game.town,head=p.group.children[0]?.position
    return game.tour===9&&t.s.map===4&&Math.hypot(v.focus.x-x,v.focus.z-z)<8&&p.group.visible&&
      head&&v.project(head.x,head.y,head.z).visible&&p.lights.root.visible&&!p.newYear.root.visible
  },site),'在鸣沙泉远离开局中心立堂，迎灯能直接看到当地队伍')
  await shot('desert-dragon')
  const paid=await run(()=>game.town.s.stock.coin)
  await esc()
  await click('open calendar','#clock');await click('feast')
  check(await run(n=>game.tour===9&&game.town.s.stock.coin===n,paid),'同日再看龙灯不重复收费')
  await esc()
  await day(24)
  await camera(34.4,24,1.33,1,.12,'night')
  check(await run(()=>{
    const v=game.view,p=game.parade
    return !p.lights.root.visible&&!p.group.visible&&!p.newYear.root.visible&&
      v.life.ships.every(b=>!b.visible)&&v.life.ferry.count===0&&v.life.fish.length>10
  }),'鸣沙泉正月廿五无花灯，泉湖有鱼无船')
  await shot('desert-water',true)
  await click('open saves','#settings-tools')
  check(await run(()=>document.querySelectorAll('.slotrow').length===1&&document.querySelector('#modal').innerText.includes('3 村共')&&
     document.querySelector('#modal').innerText.includes('栖川故里')),'三村共用一条进度，显示本乡及整局统计')
  await click('copy')
  const copy=await run(()=>game.archive.keys().find(k=>k!==game.slot))
  check(await run(k=>game.archive.read(k).atlas.current===10,copy),'手动副本也包含所有村庄')
  await shot('archive')
  await esc()
  await run(()=>{const t=game.town;while(t.pop)t.loss('离乡');t.refresh();game.refresh()})
  check(await run(()=>game.modal==='end'&&!document.querySelector('#modal [data-act="open new"]')&&game.archive.read('auto').state.ended),'最后一人离开后立即保存，仍有村庄时提供直接返回')
  await shot('end')
  await page.reload()
  await page.waitForFunction(()=>window.game?.view.time>.02)
  check(await run(()=>game.town.s.ended&&game.town.s.map===4&&game.modal==='end'),'退出、重读全境档，鸣沙泉仍是散村状态')
  await click('open atlas')
  check(await run(()=>document.querySelector('.map-name[data-region="1"]').getAttribute('aria-disabled')==='true'),'散村后不能误点空地开新局')
  await click('travel 0')
  const returned=await run(()=>{
    const s=game.town.s
    return {buildings:s.buildings,stock:s.stock,people:s.people.map(p=>p.name)}
  })
  assert.deepEqual(returned,base)
  check(await run(()=>game.town.s.day===24&&game.town.atlas.others[9].state.stock.coin===301&&!game.archive.read('last')),'切回原村建筑、资源、居民均保留，换村不另生备份')
  await enterAtlas()
  await page.locator('.map-name[data-region="10"]').hover()
  await shot('reclaim-atlas')
  await click('buy 10')
  check(await run(()=>document.querySelectorAll('[data-pay]').length===2&&document.querySelector('#modal h2').innerText.includes('重购地契')),'重购只允许存续村庄出资')
  await shot('reclaim')
  await click('open atlas')
  check(await run(()=>game.town.s.stock.coin===1050&&game.town.atlas.others[10].state.ended),'取消重购不会扣款或清空旧地')
  await click('buy 10')
  await page.locator('[data-pay="0"]').fill('1000')
  await click('confirm')
  check(await run(()=>game.modal==='confirm'&&game.town.s.stock.coin===1050&&game.town.atlas.others[9].state.stock.coin===301),'分村出资不足时不扣钱')
  await page.locator('[data-pay="9"]').fill('200')
  await click('confirm')
  check(await run(()=>{
    const t=game.town,a=t.atlas
    return a.current===10&&t.s.buildings.length===0&&t.s.founding&&t.s.day===24&&game.tool==='hall'&&
      a.others[0].state.stock.coin===50&&a.others[9].state.stock.coin===101
  }),'按两村出资重购，只清空鸣沙泉，日期保留后重新选址')
  await put(23.5,23.5)
  await click('speed 0','#clock')
  await click('open saves','#settings-tools')
  const download=page.waitForEvent('download')
  await click('export')
  const file=await download,path=target+'/whole.json'
  await file.saveAs(path)
  const data=JSON.parse(await readFile(path,'utf8')),restored=restore(data).town
  check(file.suggestedFilename().startsWith('栖川志_全境_')&&summary(data).villages===3&&restored.hall.x===22&&
    restored.atlas.others[0].state.stock.coin===50,'整局导出文件可恢复三村及重购后的里正堂')
  await click('load '+copy);await click('confirm')
  check(await run(x=>game.town.hall.x===Math.floor(x)-1&&game.town.atlas.others[0].state.stock.coin===1050&&
    game.archive.read('auto').state.buildings[0].x===22,site[0]),'读取副本回到散村前的整局，并保留刚重建的进度')
  await click('open saves','#settings-tools')
  await page.setInputFiles('#readSave',path)
  await click('confirm')
  await enterAtlas();await click('travel 0')
  check(await run(()=>game.town.s.name==='栖川故里'&&game.town.s.stock.coin===50&&game.town.atlas.others[10].state.buildings[0].x===22),'导入后本乡和重建村均能继续经营')
}
async function sceneChecks(){
  await day(14)
  await click('open calendar','#clock')
  await shot('calendar')
  await click('feast')
  await wait(520)
  check(await run(()=>game.tour===9&&game.parade.group.visible&&game.parade.team.children.length===5&&game.parade.lights.root.visible),'正月十五可迎龙灯，进入夜间观赏')
  await shot('dragon-1')
  await run(()=>{
    game.town.s.rank=9;game.town.hall.lv=9;game.town.refresh(true);game.refresh()
    game.view.goal.zoom=2.42
  })
  await wait(512)
  check(await run(()=>game.parade.team.children.length===13&&game.parade.followers.children.length===9),'名邑龙灯有 13 名舞龙人，另有鼓手和秧歌队')
  await shot('dragon-9',true)
  await run(()=>{game.view.goal.zoom=1.13})
  await wait(410)
  await shot('dragon-9-wide',true)
  await esc()
  await day(24)
  await camera(24,25,1.1,.7,.2,'night')
  await wait(350)
  check(await run(()=>!game.parade.lights.root.visible&&!game.parade.group.visible&&!game.parade.pearl.visible&&!game.parade.followers.visible),'正月廿五天灯、河灯和龙灯都已退场')
  await shot('after-festival',true)
  const cave=riverMouths(new Valley(318))[0]
  if(cave){
    await camera(cave.x,cave.z,1.84,1.369,cave.angle)
    await shot('cave-top',true)
    await camera(cave.x,cave.z,1.98,.5,cave.angle+.15)
    await shot('cave-front',true)
    await camera(cave.x,cave.z,1.05,1.29,cave.angle+3.5)
    await shot('cave-back',true)
  }
  const pond=await run(()=>game.view.life.fish[0])
  await camera(pond.x,pond.z,2.77,1.025,.39)
  check(await run(()=>game.view.life.carp.reduce((n,b)=>n+b.count,0)>=4),'天然池塘的锦鲤在水面可见')
  await shot('fish',true)
  const crossing=await run(()=>{
    const v=game.view
    v.life.elapsed=9/1.062;v.life.update(0)
    return [v.town.world.stream(29.93),29.93]
  })
  await camera(...crossing,2.47,.91,.42)
  await shot('passing',true)
}
async function skyChecks(){
  await day(1)
  await camera(25.43,26.25,3.09,.63,.22)
  await page.waitForFunction(()=>game.parade.newYear.boxes?.length>0)
  check(await run(()=>new Set(game.parade.newYear.boxes.map(b=>b.size)).size===3),'大中小三种烟花箱都已摆放')
  await shot('boxes',true)
  await click('open calendar','#clock')
  const cash=await run(()=>game.town.s.stock.coin)
  await click('fireworks')
  check(await run(cash=>game.tour===10&&game.view.photo==='night'&&game.speed===0&&game.town.s.stock.coin===cash,cash),
    '春节日历直接看烟花，暂停经营且不扣费')
  await run(()=>{
    const n=game.parade.newYear
    Object.defineProperty(n,'start',{get:()=>game.view.time-n.showTime,configurable:true})
    n.showTime=.5
  })
  for(const [age,name] of [[.69,'launch'],[1.125,'first'],[1.93,'sky'],[4.21,'palm'],[7.5,'willow']]){
    await run(t=>game.parade.newYear.showTime=t,age)
    await wait(115)
    if(name==='sky')check(await run(()=>game.parade.newYear.childCount>4),'空中主花散开后，有多处独立二次爆炸')
    if(name==='first')check(await run(()=>game.view.paint.uni.bloomAt.value.w>.01),'焰火照亮下方村庄')
    await shot(name,true)
  }
  await run(()=>{const n=game.parade.newYear;delete n.start;n.start=game.view.time})
  await esc()
  check(await run(()=>game.tour===-1&&game.speed===0&&!game.photo),'退出观赏恢复原来的暂停状态')
}
async function industryChecks(){
  await day(40)
  await camera(17.6,22.2,1.63,.798,.165)
  await click('tab 2','#categories')
  check(await run(()=>{
    const b=document.querySelector('#shelf').innerText
    return b.includes('护林场')&&b.includes('采矿场')&&!b.includes('伐木场')
  }),'工坊只有一座兼顾采木与补种的护林场')
  await click('tool smith','#shelf')
  await put(17,24)
  await esc()
  const finish=async type=>run(type=>{
    const t=game.town
    const site=t.s.buildings.find(b=>b.type===type)
    if(!site)throw new Error('未落址 '+type)
    for(let i=0;i<15&&site.left;i++)t.tick()
    game.refresh()
    return !site.left
  },type)
  assert(await finish('smith'))
  const point=await run(()=>game.view.project(17,.45,24))
  await page.mouse.click(point.x,point.y)
  check(await run(()=>game.town.info(game.town.groups.smith[0]).reason==='缺铁料'&&
    document.querySelector('#side').innerText.includes('建采矿场')),'打铁铺缺铁会停工，可以直接从详情建采矿场')
  await shot('iron-needed')
  await click('tool iron','#side')
  await put(16,20)
  await esc()
  assert(await finish('iron'))
  check(await run(()=>{
    const t=game.town,stone=t.s.stock.stone
    t.tick()
    const tools=t.s.stock.tools
    t.tick();game.refresh()
    return t.active('iron')&&t.active('smith')&&t.s.stock.tools>tools&&t.s.stock.stone===stone&&
      t.s.stock.iron>0&&t.s.stock.iron===t.groups.warehouse[0].items.iron&&
      game.view.models.get(t.groups.iron[0].id)?.name==='采矿场'
  }),'采矿场完工产铁入仓，铁匠复工制工具，石料余额不变')
  await camera(16.3,21.6,2.09,.67,.55)
  await shot('mine')
  const id=await run(()=>{game.autosave();return game.town.groups.iron[0].id})
  await page.reload()
  await page.waitForFunction(()=>window.game?.view.time>.01)
  check(await run(id=>game.town.get(id)?.type==='iron'&&game.town.active('smith')&&game.town.s.stock.iron>0,id),
    '自动档重新读入后保留矿场、铁料与工坊状态')
}
// Optional fixture extracted from the pre-update backup. Drive its actual
// release UI in another isolated context, then import the downloaded file.
async function legacyChecks(){
  const legacy=await browser.newPage({viewport:{width:1440,height:900},locale:'zh-CN'})
  const act=(s,parent='#modal')=>legacy.locator(parent+' [data-act="'+s+'"]:visible').first().click()
  const path=target+'/previous-format.json'
  try{
    await legacy.goto(pathToFileURL(resolve(target,'previous.html')).href)
    await act('open new')
    await legacy.fill('#villageName','青溪旧乡')
    await legacy.fill('#seed','318')
    await act('start');await act('confirm')
    await act('speed 0','#clock')
    await legacy.keyboard.press('m');await act('open atlas')
    await act('buy 10');await act('confirm')
    await act('open saves','#settings-tools')
    const dl=legacy.waitForEvent('download')
    await act('export');await (await dl).saveAs(path)
  }finally{await legacy.close()}
  const prior=JSON.parse(await readFile(path,'utf8'))
  const home=prior.atlas.others[0].state,wood=home.buildings.find(b=>b.type==='wood')
  check(!!wood&&!('iron' in home.stock)&&prior.atlas.current===10,'改动前的正式版实际导出本乡和鸣沙泉两地，含原伐木场')
  await click('open saves','#settings-tools')
  await page.setInputFiles('#readSave',path)
  await click('confirm')
  await click('open atlas','#side');await click('travel 0')
  check(await run(({wood,home})=>{
    const t=game.town,b=t.get(wood.id)
    return b.type==='forest'&&b.x===wood.x&&b.z===wood.z&&b.lv===wood.lv&&
      t.s.name===home.name&&t.s.people.length===home.people.length&&t.s.stock.iron===0&&
      Object.entries(home.stock).every(([k,n])=>t.s.stock[k]===n)
  },{wood,home}),'在新版本里打开真实旧档，只有伐木场类型和新增铁料发生变化')
  await click('open saves','#settings-tools')
  const dl=page.waitForEvent('download')
  await click('export');await (await dl).saveAs(target+'/migrated.json')
  const current=restore(JSON.parse(await readFile(target+'/migrated.json','utf8'))).town
  check(current.atlas.current===0&&current.atlas.others[10].state.founding&&current.groups.forest.length>0,
    '再次导出读回，保留旧档的鸣沙泉选址进度')
}
try{
  await init()
  const suites={archive:archiveChecks,scene:sceneChecks,sky:skyChecks,industry:industryChecks}
  const flags=process.argv.slice(2)
  if(flags.includes('--legacy'))suites.legacy=legacyChecks
  for(const [name,checkSuite] of Object.entries(suites)){
    if(flags.length&&!flags.includes('--'+name))continue
    if(name!=='archive')await run(()=>{
      game.switchTown(new game.town.constructor({seed:318}))
      game.refresh()
    })
    await checkSuite()
  }
  check(!errors.length,'网页无脚本错误')
}catch(e){
  await shot('failure').catch(()=>{})
  throw e
} finally {await browser.close()}
