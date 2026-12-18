// Real clicks in an isolated Chromium profile. The debug API is used to
// select a fixed landscape, speed up the seasons and inspect the result.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {start,entry,release} from './browser.mjs'
import {expansions,COAST} from '../src/regions.js'
import {CROPS,recipesFor} from '../src/farming.js'
import {WEATHER} from '../src/catalog.js'
import {dateWeather} from '../src/sim.js'
import {restore} from '../src/storage.js'

if(!process.argv.includes('--no-build')){
  for(const flags of [['--dev'],[]])execFileSync(process.execPath,['tools/build.mjs',...flags],{stdio:'inherit'})
}
const {browser,page,errors}=await start(1366,768)
const requests=[],pics=new Set(),warnings=[]
let count=0
const watch=p=>{
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  p.on('console',m=>{if(/WebGL.*(INVALID|CONTEXT_LOST)|GL_INVALID/i.test(m.text()))warnings.push(m.text())})
  p.setDefaultTimeout(20000)
}
watch(page)
const report=(title,result)=>{assert(result,title);count++;console.log('✓ '+title)}
const read=(fn,args)=>page.evaluate(fn,args)
const press=k=>page.keyboard.press(k)
const button=(act,scope='')=>page.locator(scope+' [data-act="'+act+'"]:visible').first()
const click=(act,scope)=>button(act,scope).click()
const modal=act=>click(act,'#modal')
const wait=ms=>page.waitForTimeout(ms)
const shot=async(name,clean=false)=>{
  await page.mouse.move(30,83)
  await wait(270)
  await page.screenshot({path:'qa/dlc-'+name+'.png',style:clean?'#ui{display:none!important}':'#news,#tip{display:none!important}'})
}
const point=(x,z,y=0)=>read(([x,z,y])=>game.view.project(x,y,z),[x,z,y])
const move=async(x,z,y=0)=>{
  const p=await point(x,z,y)
  assert(p.visible)
  await page.mouse.move(p.x,p.y)
  await wait(100)
  return p
}
const put=async(x,z)=>{
  const p=await move(x,z)
  const info=await read(()=>[game.preview?.ok,game.preview?.msg,game.view.planning?.visible,game.tool])
  assert(info[0]&&info[2],JSON.stringify(info))
  await page.mouse.click(p.x,p.y)
}
const drag=async(x,z,endX,endZ)=>{
  const p=await point(endX,endZ)
  await move(x,z)
  await page.mouse.down()
  await page.mouse.move(p.x,p.y,{steps:7})
  assert(await read(()=>game.preview.ok&&game.view.planning.visible))
  await page.mouse.up()
}
const selectPlot=async(x,z,type,keys,key)=>{
  await click('tool '+type,'#shelf')
  await drag(x+.45,z+.45,x+2.5,z+2.4)
  await press('Escape')
  const p=await move(x+1.5,z+1.5,.073)
  await page.mouse.click(p.x,p.y)
  await page.waitForSelector('#side #seedling')
  const choices=await page.locator('#seedling option').evaluateAll(nodes=>nodes.slice(1).map(o=>o.value))
  assert.deepEqual(choices,keys)
  await page.selectOption('#seedling',key)
  const ok=await read(({x,z,key})=>{
    const b=game.town.at(x,z)
    return b?.w===3&&b.d===3&&!b.left&&b.seedling===key&&!b.growth&&game.view.models.has(b.id)
  },{x,z,key})
  report('拖动划定并栽植 '+CROPS[key][0]+'，菜单只给出当地品种',ok)
  await press('Escape')
}
const enterAtlas=async()=>{
  await press('m')
  await modal('open atlas')
  assert.equal(await page.locator('.map-name').count(),11)
}
const skin=async()=>{
  const hall=await read(()=>game.ui.pictures.hall)
  pics.add(hall)
  return hall
}
const journey=async region=>{
  const {map,slot,kind,name,terrain,fields,fruit}=region,sea=map===COAST
  const forecast=sea?'typhoon':'sandstorm',term=sea?10:14
  const fieldsKey=sea?'pineapple':'hami',fruitKey=sea?'coconut':'datePalm'
  await enterAtlas()
  const badge=page.locator('.map-name[data-region="'+slot+'"]')
  await badge.hover()
  report(kind+'地契免费，普通村落仍需支付',await badge.innerText().then(s=>s.includes('免费'))&&
    await read(()=>document.querySelector('.map-name[data-region="1"]').getAttribute('aria-disabled')==='true'))
  await badge.click()
  report(kind+'有独立解锁说明，无出资输入框',await page.locator('#modal .region-brief').isVisible()&&
    await page.locator('#modal [data-pay]').count()===0&&(await button('confirm','#modal').innerText()).includes('免费解锁并前往'))
  await shot('confirm-'+slot)
  if(sea){
    await modal('open atlas')
    report('取消不留地契、不扣钱',await read(()=>game.town.s.stock.coin===0&&!game.town.atlas))
    // Select the actual painted shape this time, rather than its label.
    const r=await page.locator('.map-point').nth(slot).boundingBox()
    await page.mouse.click(r.x+r.width/2,r.y+r.height/2)
  }
  await modal('confirm')
  report('抵达'+name+'，已选里正堂，原村余额未动',await read(({slot,map,name})=>{
    const t=game.town
    return t.s.founding&&t.s.map===map&&t.s.name===name&&game.tool==='hall'&&
      t.atlas.current===slot&&t.atlas.others[0].state.stock.coin===0&&!t.free&&
      game.view.paint.uni.zone.value===map-2
  },{slot,map,name}))
  await skin()
  await shot('arrival-'+slot)
  await put(23.5,23.5)
  await click('speed 0','#clock')
  await wait(620)
  report('点击平地落下当地里正堂，普通模式有建造成本',await read(()=>{
    const t=game.town
    return t.count('hall')===1&&!t.s.founding&&game.speed===0&&t.hall.x===22&&t.hall.z===22&&t.s.stock.wood===150
  }))
  await click('tab 0')
  await click('tool barn','#shelf')
  await put(26,25)
  await press('Escape')
  report('粮仓动工只扣原定木石',await read(()=>game.town.s.stock.wood===128&&game.town.s.stock.stone===67))
  await click('tab 1')
  await selectPlot(18,21,'field',fields,fieldsKey)
  await selectPlot(18,24,'orchard',fruit,fruitKey)
  const totals=await read(({fieldsKey,fruitKey})=>{
    const t=game.town
    // Both seedling types can be harvested in summer, including dates.
    t.s.day=90;t.refresh(true)
    for(let i=0;i<10;i++){
      if(t.s.pending)t.choice(2)
      if(!t.tick())throw new Error('经营计时异常')
      game.refresh()
    }
    return [t.count('barn'),t.s.crops[fieldsKey],t.s.crops[fruitKey],
      [...game.view.cache.values()].filter(g=>g.userData.plot).length,t.s.day]
  },{fieldsKey,fruitKey})
  report('粮仓完工、两种作物实际入库，已释放早期模型 '+JSON.stringify(totals),totals[0]===1&&totals[1]>0&&totals[2]>0&&totals[3]<=2)
  await click('open calendar','#clock')
  const data=await read(()=>({seed:game.town.s.seed,terms:[...document.querySelectorAll('#modal [data-term]')].map(c=>c.dataset.weather)}))
  assert.deepEqual(data.terms,Array.from({length:24},(_,i)=>dateWeather(data.seed,i*15,map)))
  report(terrain+'二十四节气和本地预报一致',data.terms[term]===forecast)
  await shot('terms-'+slot)
  await modal('open calendar '+(term+1))
  report('点开'+WEATHER[forecast]+'可查看防灾说明',(await page.locator('#modal header').innerText()).includes(WEATHER[forecast]))
  await modal('open calendar')
  await modal('open map 5')
  report('防风图准确列出露天田园',await page.locator('#fullmap[aria-label="防风舆图"]').isVisible()&&
    (await page.locator('#modal').innerText()).includes('2 处田园未挡风'))
  await shot('wind-'+slot)
  await press('Escape')
  await read(term=>{game.town.s.day=term*15;game.town.refresh();game.refresh()},term)
  await wait(430)
  report('灾害时天气、特效、产量说明一致',await read(({sea,forecast,label})=>{
    const v=game.view,t=game.town,u=v.air.uni
    return t.weather===forecast&&document.querySelector('#clock').innerText.includes(label)&&
      t.info(t.at(18,21)).factors.some(a=>a[0]===label&&a[1]<1)&&!u.snow.value&&
      (sea?u.rain.value>1&&u.dust.value===0:u.dust.value===1&&u.rain.value===0)
  },{sea,forecast,label:WEATHER[forecast]}))
  await read(()=>{
    const t=game.town;t.s.day=216;t.s.rank=2
    t.s.stock.coin=0;t.refresh(true);game.refresh()
  })
  await click('tab 2')
  await click('tool brewery','#shelf')
  const preview=await move(26,22)
  report('免费解锁后酒厂仍需铜钱，原经营方式有效',await read(()=>!game.preview.ok&&game.preview.cost.coin>0))
  await read(()=>{game.town.s.stock.coin=25;game.town.refresh();game.refresh()})
  await page.mouse.click(preview.x,preview.y)
  await press('Escape')
  await read(()=>{
    const t=game.town
    for(let i=0;i<9;i++){if(t.s.pending)t.choice(2);t.tick()}
    game.refresh()
  })
  const b=await move(26,22,.492)
  await page.mouse.click(b.x,b.y)
  await page.waitForSelector('#recipe')
  const recipes=await page.locator('#recipe option').evaluateAll(nodes=>nodes.map(o=>o.value))
  assert.deepEqual(recipes,recipesFor(map))
  await page.selectOption('#recipe',fruitKey)
  report('酒厂可选择当地果酒 '+fruitKey,await read(key=>game.town.at(25,21)?.recipe===key,fruitKey))
  await press('Escape')
  await press('g')
  await press('1')
  report('当地第一人称行走正常',await read(()=>game.view.walk?.mode===1))
  await press('g')
  await read(()=>{game.town.s.stock.coin=0;game.town.refresh();game.refresh();game.autosave()})
}
try{
  await page.goto(entry+'?seed=812')
  await page.waitForFunction(()=>window.game?.view.time>.02)
  await read(()=>{game.speed=0;game.town.s.regionSeed=852;game.town.s.stock.coin=0;game.town.refresh();game.refresh()})
  const base=await skin()
  for(const region of expansions)await journey(region)
  report('三地里正堂图标独立',pics.size===3)
  await click('open saves','#settings-tools')
  const download=page.waitForEvent('download')
  await modal('export')
  const file=await download
  await file.saveAs('qa/dlc-save.json')
  const exported=restore(JSON.parse(await readFile('qa/dlc-save.json','utf8'))).town
  report('导出记录含两地及原村',exported.s.map===4&&exported.atlas.others[9].state.map===3&&exported.atlas.others[0].state.map===0)
  await press('Escape')
  await page.reload()
  await page.waitForFunction(()=>window.game?.view.time>.02)
  report('自动读取后保留沙漠作物、天气与酒方',await read(()=>game.town.s.map===4&&
    game.town.at(18,21).seedling==='hami'&&game.town.at(25,21).recipe==='datePalm'&&game.speed===0))
  await enterAtlas()
  await modal('travel 9')
  report('直接返回海边，无重复确认和扣费',await read(()=>game.town.at(18,21).seedling==='pineapple'&&
    game.town.at(25,21).recipe==='coconut'&&game.town.s.stock.coin===0&&game.view.paint.uni.zone.value===1))
  await enterAtlas()
  await modal('travel 0')
  report('返回本乡时恢复原村模型和天气',await skin()===base&&await read(()=>game.view.paint.uni.zone.value===0&&
    game.town.atlas.current===0&&game.town.s.stock.coin===0&&!game.town.region))
  await click('open saves','#settings-tools')
  await page.setInputFiles('#readSave','qa/dlc-save.json')
  await modal('confirm')
  report('导入后回到鸣沙泉',await read(()=>game.town.atlas.current===10&&game.town.at(18,24).seedling==='datePalm'))
  // The public build exposes no game object. Verify using only its UI.
  const context=await browser.newContext({viewport:{width:800,height:540},locale:'zh-CN',hasTouch:true})
  const pub=await context.newPage()
  watch(pub)
  pub.on('pageerror',e=>errors.push(e.message))
  pub.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const action=a=>pub.locator('#modal [data-act="'+a+'"]').first()
  await pub.goto(release)
  await action('open new').click()
  report('正式版须经全境前往新区',await pub.locator('#modal [data-act^="form map "]').count()===3&&
    await pub.evaluate(()=>window.game===undefined))
  await action('start').click()
  await action('confirm').click()
  await pub.locator('#mapbar .maptitle').click()
  await action('open atlas').click()
  for(const {slot,name} of expansions){
    const chosen=action('buy '+slot)
    await chosen.tap()
    report('触控首点'+name+'显示地契',await pub.locator('.map-name.lit[data-region="'+slot+'"]').isVisible())
    await chosen.tap()
    await pub.screenshot({path:'qa/dlc-compact-'+slot+'.png'})
    assert((await action('confirm').innerText()).includes('免费解锁'))
    await action('confirm').click()
    report('小窗口可进入'+name,(await pub.locator('#brand').innerText()).includes(name))
    await pub.locator('#side [data-act="open atlas"]').click()
  }
  await action('travel 0').click()
  await pub.reload()
  await pub.locator('#modal .slotrow [data-act^="load "]').first().click()
  await pub.locator('#mapbar .maptitle').click()
  await action('open atlas').click()
  report('正式版重开两地已解锁',await action('travel 9').isVisible()&&await action('travel 10').isVisible())
  await context.close()
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
  assert.deepEqual(warnings,[])
  console.log(count+' 项区域检查通过，全程离线，无脚本和图形错误。')
}catch(e){
  await page.screenshot({path:'qa/dlc-failure.png'}).catch(()=>{})
  console.error(errors,warnings)
  throw e
}finally{
  await browser.close()
}
