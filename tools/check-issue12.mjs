// Two different runs, even if every player-entered field is identical.
// All saves live in a temporary Playwright context.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile,mkdir} from 'node:fs/promises'
import {start,entry} from './browser.mjs'

const dir='qa/issue12'
await mkdir(dir,{recursive:true})
execFileSync(process.execPath,['tools/build.mjs','--dev'],{stdio:'inherit'})
const {browser,page,errors}=await start(1366,768)
const run=(f,x)=>page.evaluate(f,x)
const check=(ok,msg)=>{assert(ok,msg);console.log('✓',msg)}
const click=(act,root='#modal')=>page.locator(root+' [data-act="'+act+'"]:visible').first().click()
const saves=()=>click('open saves','#settings-tools')
const shot=async name=>{
  await page.mouse.move(2,2)
  await page.waitForTimeout(200)
  await page.screenshot({path:dir+'/'+name+'.png'})
}
const ready=()=>page.waitForFunction(()=>window.game?.view.time>.02&&game.modal==='saves')
const begin=async seed=>{
  await click('open new')
  await page.fill('#villageName','山水人家')
  await page.fill('#seed',String(seed))
  await click('start');await click('confirm')
  await click('speed 0','#clock')
  return run(()=>game.slot)
}
const reload=async()=>{await page.reload();await ready()}
const count=()=>page.locator('#modal .slotrow').count()
page.setDefaultTimeout(16000)
try{
  await page.goto(entry)
  await ready()
  check(await count()===0,'首次启动没有占位空档')
  await shot('welcome')
  const first=await begin(318)
  await run(()=>{game.town.s.day=14;game.town.refresh(true);game.elapsed=18.125;game.refresh()})
  await page.keyboard.press('Control+s')
  check(await run(()=>game.archive.load(game.slot).elapsed===18.125&&game.archive.keys().length===1),'快捷保存写入本局，不增加记录')
  await saves()
  const second=await begin(318)
  check(first&&second&&first!==second,'同种子同名开局使用两个独立自动档')
  await page.keyboard.press('m');await click('open atlas');await click('buy 10');await click('confirm')
  await saves()
  check(await count()===2&&await run(()=>game.archive.load(game.slot).town.atlas.current===10),'置地换村不增加第三个存档')
  await shot('runs')
  await click('delete '+first)
  check((await page.locator('#modal').innerText()).includes('第 1 局'),'删除提示明确标出目标局')
  await click('open saves')
  check(await count()===2,'取消删除两局都保留')
  await click('load '+first);await click('confirm')
  await page.waitForTimeout(230)
  check(await run(()=>game.elapsed===18.125&&game.view.paint.uni.night.value>.999&&game.parade.lights.root.visible&&game.speed===0),
    '读回正月十五夜原时刻，灯亮且暂停')
  await shot('lantern')
  await run(()=>{game.elapsed=29.8})
  await click('speed 5','#clock')
  await page.waitForFunction(()=>game.town.s.day===15)
  await click('speed 0','#clock')
  check(await run(()=>game.elapsed<4&&!game.parade.lights.root.visible&&game.view.paint.uni.night.value===0),'加速至十六日，天亮且花灯熄灭')
  await saves()
  const pending=page.waitForEvent('download')
  await click('export '+second)
  const dl=await pending
  await dl.saveAs(dir+'/second.json')
  const json=JSON.parse(await readFile(dir+'/second.json','utf8'))
  check(json.atlas.current===10&&json.state.founding,'不用载入也能导出指定局')
  await click('delete '+first)
  await shot('delete-current')
  await click('confirm')
  await page.waitForTimeout(700)
  check(await count()===1&&await run(()=>game.startup&&!game.slot&&game.archive.keys().length===1),'删除当前局返回列表，延时自动保存不会复活旧档')
  await reload()
  check(await count()===1&&await run(k=>game.archive.keys()[0]===k,second),'关页重开后仅存另一局')
  await click('load '+second)
  check(await run(()=>game.town.atlas.current===10&&game.town.s.founding),'另一局仍在鸣沙泉选址')
  await saves()
  await page.setInputFiles('#readSave',dir+'/second.json');await click('confirm')
  const imported=await run(()=>game.slot)
  await saves()
  check(imported!==second&&await count()===2,'导入同一文件作为独立存档')
  await click('delete '+second);await click('confirm')
  check(await count()===1&&await run(k=>game.slot===k&&game.town.atlas.current===10,imported),'删掉非当前局不退出也不清空当前局')
  await run(()=>{
    for(const key of ['auto','1','2','3','last'])game.archive.save(game,key)
  })
  await reload()
  check(await count()===6,'旧自动档、手记和备份与新局共存')
  await page.setViewportSize({width:390,height:844})
  check(await run(()=>[...document.querySelectorAll('#modal .slotrow,#modal .foot')].every(el=>el.scrollWidth<=el.clientWidth+1)),'窄屏列表操作不横向溢出')
  await shot('mobile')
  await click('delete last');await click('confirm')
  await reload()
  check(await count()===5&&!await run(()=>!!game.archive.read('last')),'旧备份也可单独删除')
  await click('load auto')
  check(await run(()=>game.slot==='auto'&&game.town.atlas.current===10),'旧自动档原位续玩，不生成重复副本')
  check(!errors.length,'网页无脚本错误')
}catch(e){
  await shot('failure').catch(()=>{})
  throw e
}finally{await browser.close()}
