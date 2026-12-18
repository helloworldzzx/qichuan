import {start,entry} from './browser.mjs'
import fs from 'node:fs/promises'
const {browser,page,errors}=await start(1366,768)
const pause=n=>page.waitForTimeout(n)
page.setDefaultTimeout(4000)
async function capture(name){
  await pause(180)
  await page.screenshot({path:'qa/'+name+'.png'})
}
const act=(a)=>page.locator('[data-act="'+a+'"]').first().click()
const key=k=>page.keyboard.press(k)
try{
  await page.goto(entry)
  await page.waitForFunction(()=>window.game&&game.view.time>.05)
  await key('Space')
  await capture('laptop')
  for(const kind of ['town','people','trade','stock','log','options','help','saves','new','calendar','map']) {
    await page.evaluate(k=>game.action('open',k),kind)
    await capture('panel_'+kind)
    await key('Escape')
  }
  const sample=async()=>page.evaluate(()=> {
    const box=id=>document.getElementById(id).getBoundingClientRect()
    const stats=[...document.querySelectorAll('#stores .resource,#categories,#shelf,#clock,#brand,#top,#side,#tray')].map(n=>[n.id||n.className,n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight]).filter(a=>a[1]>1||a[2]>1)
    return [innerWidth,innerHeight,Math.floor(box('tools').left-box('tray').right),Math.floor(box('nav').bottom-box('mapwrap').top),stats]
  })
  console.log(await sample())
  const pt=await page.evaluate(()=>game.view.project(17,0,24))
  await act('tool house')
  await page.mouse.move(pt.x,pt.y)
  await capture('plot')
  console.log('preview',await page.evaluate(()=>game.preview))
  await page.mouse.click(pt.x,pt.y)
  await key('Escape')
  await page.mouse.click(pt.x,pt.y)
  await capture('inspect')
  await key('Escape')
  for(const [w,h] of [[1920,1080],[1280,720],[1120,690],[1024,768],[820,620],[852,393],[390,844]]) {
    await page.setViewportSize({width:w,height:h})
    await capture('size_'+w)
    console.log(await sample())
  }
  console.log('errors',errors)
}finally{await browser.close()}
