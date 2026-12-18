// Exercise actual frame boundaries with a synthetic town and an isolated profile.
import {execFileSync} from 'node:child_process'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {start,entry} from './browser.mjs'

const out='qa/issue13'
await mkdir(out,{recursive:true})
execFileSync(process.execPath,['tools/build.mjs','--dev'],{stdio:'inherit'})
const {browser,page,errors}=await start(1366,768)
try{
  await page.goto(entry+'?seed=318')
  await page.waitForFunction(()=>window.game?.view.time>0)
  const result=await page.evaluate(async()=>{
    const g=game,t=g.town,v=g.view
    const $=selector=>document.querySelector(selector)
    const check=(ok,msg)=>{if(!ok)throw Error(msg+' on day '+t.s.day)}
    const step=()=>new Promise(requestAnimationFrame)
    const road=v.road,decor=v.festivalDecor,hall=v.models.get(t.hall.id)
    const icon=$('#stores .food .token'),clock=$('#clock .speed'),calendar=$('#clock .date')
    const names='初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三'.split(' ')
    const changes=[]
    check(t.s.day===0&&calendar.textContent.includes(names[0]),'initial date')
    for(let i=1;i<=12;i++){
      const before=t.rev
      g.speed=1
      g.elapsed=11.999
      g.previous=performance.now()-25
      await step()
      check(t.s.day===i,'advance exactly one day')
      check(icon===$('#stores .food .token')&&clock===$('#clock .speed')&&calendar===$('#clock .date'),'persistent controls')
      check(calendar.textContent.includes(names[i]),'visible date')
      check(road===v.road&&hall===v.models.get(t.hall.id)&&decor===v.festivalDecor,'static meshes reused')
      check(v.life.rev===t.rev&&v.rev===t.rev,'updated routes and terrain')
      check($('button.resource.food b').textContent===String(Math.floor(t.s.stock.food+1e-6)),'visible food')
      changes.push({day:i,pathsChanged:before!==t.rev,food:t.s.stock.food})
    }
    check(changes.some(x=>x.pathsChanged),'forest change exercised')
    g.speed=0
    g.refresh()
    check($('#clock .chosen').dataset.act==='speed 0','pause')
    const day=t.s.day
    await step()
    check(t.s.day===day,'pause time')
    check(g.autosave()&&g.archive.load(g.slot).town.s.day===day,'save and restore')
    return changes
  })
  await writeFile(out+'/days.json',JSON.stringify(result,null,2))
  await page.screenshot({path:out+'/day13.png'})
  console.log('✓ 初一至十三，日历、库存、村民路线、道路与年饰、暂停和存读档')
  const farm=await page.evaluate(()=>{
    const t=game.town,v=game.view,b=t.groups.field[0]
    Object.assign(b,{w:8,d:8,seedling:'melon',growth:0,harvest:0})
    t.refresh(true);game.refresh()
    const model=v.models.get(b.id),geo=model.geometry
    const updates=[]
    for(let i=1;i<=14;i++){
      b.growth=i===14?0:Math.min(i,8)
      b.harvest=i===14?0:Math.max(0,i-8)
      t.refresh()
      const start=performance.now()
      v.sync()
      updates.push(+(performance.now()-start).toFixed(2))
      if(geo!==model.geometry)throw Error('field rebuilt at step '+i)
    }
    return {vertices:geo.attributes.position.count,updates}
  })
  console.log('✓ 8×8 西瓜地连续生长、采收与复种，沿用同一模型',farm)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
