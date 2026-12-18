import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {start} from '../../tools/browser.mjs'
import {fileURLToPath} from 'node:url'

const artifact=name=>fileURLToPath(new URL(name,import.meta.url))
const debug=process.argv.includes('--dev')
const mobile=process.argv.includes('--mobile')
const bundle=await readFile(artifact(debug?'../debug.html':mobile?'../../手机部署/qichuan/index.html':'../../栖川志.html'))
const path=mobile?'/qichuan/':'/'
const server=createServer((req,res)=>{
  if(req.url==='/favicon.ico')return res.writeHead(204).end()
  if(req.url!==path||req.method!=='GET')return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
  res.end(bundle)
})
const {browser}=await start()
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url='http://127.0.0.1:'+server.address().port
const issues=[]
async function smoke(width,height){
  const label=width+'x'+height
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'zh-CN'})
  const page=await context.newPage()
  page.setDefaultTimeout(10000)
  const client=await context.newCDPSession(page)
  const errors=[],unrelated=[]
  page.on('request',request=>{if(!request.url().startsWith(url+'/')&&!request.url().startsWith('data:'))unrelated.push(request.url().slice(0,100))})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const act=(name,sel='#modal')=>page.locator(sel+' [data-act="'+name+'"]:visible').first()
  const tap=async(name,sel)=>{await act(name,sel).tap();await page.waitForTimeout(100)}
  const shot=async name=>page.screenshot({path:artifact(label+'-'+name+'.png'),scale:'css'})
  const saved=()=>page.evaluate(()=>{
    const keys=Object.keys(localStorage).filter(k=>k.startsWith('qichuan.v1.run-'))
    if(keys.length!==1)throw Error('unexpected number of saves '+keys.length)
    const r=JSON.parse(localStorage.getItem(keys[0]))
    return {key:keys[0],name:r.state.name,view:r.view,day:r.state.day}
  })
  const buttons=async()=>page.evaluate(()=>{
    const problems=[]
    for(const b of document.querySelectorAll('button[data-act]')){
      const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
      if(!r.width||!r.height||b.disabled||b.closest('#modal'))continue
      const shelf=b.closest('#shelf')?.getBoundingClientRect()
      if(shelf&&(x<shelf.left||x>shelf.right))continue
      const hit=document.elementFromPoint(x,y)
      if(!b.contains(hit))problems.push([b.dataset.act,Math.round(x),Math.round(y),hit?.closest('[data-act]')?.dataset.act||hit?.id||hit?.className?.toString().slice(0,18)])
    }
    return {problems,viewport:[innerWidth,innerHeight],pageSize:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],
      map:[...document.querySelectorAll('[data-act="open map"],[data-act="open atlas"]')].map(b=>b.getBoundingClientRect().width)}
  })
  try{
    await page.goto(url+path)
    if(mobile)assert(await page.evaluate(()=>!window.game&&!!document.querySelector('link[rel=icon]')))
    await tap('open new')
    await shot('new')
    await page.fill('#villageName','春水里')
    await page.fill('#seed','318')
    await tap('start');await tap('confirm')
    await tap('speed 0','#clock')
    assert(await page.locator('#clock [data-act="speed 0"].chosen').isVisible())
    await page.waitForTimeout(700)
    const initial=await saved()
    console.log(label,'opened, paused',initial,await buttons())
    await shot('paused')
    const center={x:width/2,y:height/2}
    const touch=(type,points=[])=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({id,x,y}))})
    const fingers=d=>[[center.x-d,center.y],[center.x+d,center.y]]
    await touch('touchStart',fingers(38))
    for(let j=1;j<=8;j++)await touch('touchMove',fingers(38+5*j))
    await touch('touchEnd')
    await page.waitForTimeout(500)
    await tap('open saves','#settings-tools')
    const after=await saved()
    assert(after.view.zoom>initial.view.zoom*1.5)
    console.log(label,'pinch OK',after.view.zoom)
    await shot('saves')
    await tap('close')
    await page.touchscreen.tap(center.x,center.y)
    await page.waitForTimeout(250)
    console.log(label,'tap selection', (await page.locator('#side').innerText()).slice(0,48),await buttons())
    await shot('selection')
    await page.reload()
    const row=page.locator('#modal .slotrow').first()
    assert((await row.innerText()).includes('春水里'))
    await row.locator('[data-act^="load "]').tap()
    await page.waitForTimeout(450)
    assert.equal((await saved()).key,initial.key)
    assert(await page.locator('#clock [data-act="speed 0"].chosen').isVisible())
    console.log(label,'reloaded, resumed OK')
    await shot('resume')
    if(debug||mobile){
      assert.match(await page.locator('#news').innerText(),/点右上角/)
      await tap('speed 0','#clock')
      assert(await page.locator('#clock [data-act="speed 1"].chosen').isVisible())
      await tap('speed 0','#clock')
      await tap('open map','#mapbar')
      assert(await page.locator('#fullmap').isVisible())
      await shot('atlas')
      if(mobile){
        await tap('open atlas')
        const href=await page.locator('.map-silk image').first().getAttribute('href')
        assert(href.startsWith('data:image/webp'))
        await page.evaluate(async src=>{const img=new Image();img.src=src;await img.decode()},href)
        await shot('whole-map')
      }
      await tap('close',mobile?'#modal .map-money':'#modal')
    }
    await tap('walk','#camera-tools')
    console.log(label,'walk controls', await page.locator('#photo').innerText(),await buttons())
    await shot('walk')
    if(debug){
      assert.match(await page.locator('#photo').innerText(),/左侧拖动行走/)
      const pos=()=>page.evaluate(()=>{const {x,z,yaw}=game.view.walk;return [x,z,yaw]})
      const a=width*.21,b=width*.71,c=height*.49,start=await pos()
      await touch('touchStart',[[a,c]])
      await touch('touchMove',[[a,c-6]])
      await page.waitForTimeout(220)
      assert.deepEqual(await pos(),start)
      await touch('touchMove',[[a,c-45]])
      await page.waitForTimeout(390)
      const walk=await pos()
      assert(Math.hypot(walk[0]-start[0],walk[1]-start[1])>.04)
      assert.equal(walk[2],start[2])
      await touch('touchStart',[[a,c-45],[b,c]])
      await touch('touchMove',[[a,c-78],[b+55,c+5]])
      await page.waitForTimeout(310)
      const both=await pos()
      assert(Math.hypot(walk[0]-both[0],walk[1]-both[1])>.04)
      assert(Math.abs(both[2]-walk[2])>.1)
      assert(await page.evaluate(()=>game.input.walkPad.fast))
      await touch('touchEnd')
      const stopped=await pos()
      await page.waitForTimeout(310)
      assert.deepEqual(await pos(),stopped)
      await touch('touchStart',[[a,c]])
      await touch('touchMove',[[a,c-48]])
      await touch('touchCancel')
      assert(await page.evaluate(()=>!game.input.walkPad))
      console.log(label,'map, continue, walk + turn, stop and cancel OK',start,walk,both)
    }
    await tap('walk','#photo')
    await tap('tab 0','#categories')
    await tap('tool house','#shelf')
    await shot('house')
    console.log(label,'construction',await buttons())
    const bar=await page.locator('#shelf').boundingBox()
    const point=p=>[[bar.x+bar.width*(.95-.89*p),bar.y+bar.height/2]]
    await touch('touchStart',point(0))
    for(let j=1;j<=12;j++)await touch('touchMove',point(j/12))
    await touch('touchEnd')
    await page.waitForTimeout(500)
    const last=await act('tool court','#shelf').evaluate(b=>{
      const r=b.getBoundingClientRect(),s=b.closest('#shelf')
      return {reachable:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),scroll:[s.scrollLeft,s.scrollWidth-s.clientWidth],touchAction:getComputedStyle(s).touchAction}
    })
    console.log(label,'shelf swipe',last)
    await shot('swipe')
    assert(last.reachable)
    await tap('tool court','#shelf')
  }catch(e){
    issues.push([label,e.message.slice(0,500)])
    console.error(label,e.stack.slice(0,950))
    await shot('error')
  }finally{
    console.log(label,'page errors',errors,'external requests',unrelated)
    if(errors.length||unrelated.length)issues.push([label,errors,unrelated])
    await context.close()
  }
}
try{
  await smoke(390,844)
  await smoke(844,390)
  if(issues.length)process.exitCode=1
}finally{
  await browser.close()
  server.close()
}
