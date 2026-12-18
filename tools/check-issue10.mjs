// Run after node tools/build.mjs --dev. This browser profile has no player saves.
import assert from 'node:assert/strict'
import {start,entry} from './browser.mjs'
import {species} from '../src/herds.js'

const {browser,page,errors}=await start(1440,840)
const net=[]
page.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())})
page.setDefaultTimeout(65000)
const run=(fn,arg)=>page.evaluate(fn,arg)
const press=key=>page.keyboard.press(key)
const act=(name,scope='#side')=>page.locator(scope+' [data-act="'+name+'"]').first().click()
const check=async(title,fn,arg)=>{assert(await run(fn,arg),title);console.log('✓ '+title)}
const shot=async(name,clean=false)=>{
  if(name!=='granary-plan')await page.mouse.move(255,318)
  if(clean)await run(()=>document.getElementById('ui').style.display='none')
  await page.waitForTimeout(360)
  await page.screenshot({path:'qa/issue10-'+name+'.png'})
  if(clean)await run(()=>document.getElementById('ui').style.display='')
}
const camera=async(x,z,zoom=1.35,pitch=.74,yaw=.13)=>{
  await run(pos=>{
    const v=game.view
    Object.assign(v.goal,pos)
    v.camDirty=true;v.updateCam(1)
    v.render(0)
  },{x,z,zoom,pitch,yaw})
}
const reset=async()=>run(()=>{
  const t=new game.town.constructor({rule:2,seed:318})
  t.s.day=102
  for(let x=50;x<=69;x++)for(let z=50;z<=69;z++)t.s.cleared[x+z*80]=1
  t.refresh(true)
  game.switchTown(t)
  game.speed=0
  game.refresh()
})

try{
  await page.goto(entry+'?seed=318')
  await page.waitForFunction(()=>window.game?.view.time>.04)
  await run(()=>{game.speed=0;game.refresh()})
  await camera(23.8,24.8,1,.68,.54)
  const before=await run(()=>({...game.view.goal,day:game.town.s.day}))
  await act('walk','#camera-tools')
  await page.waitForFunction(()=>game.view.visitor?.visible)
  await check('由地图进入第三人称，主相机与水面倒影相机同步',()=>{
    const v=game.view
    return v.camera.isPerspectiveCamera&&v.mirrorCamera.isPerspectiveCamera&&v.walk.mode===2&&v.dome.visible
  })
  await shot('stroll')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>game.view.walk.x>23.99)
  await page.keyboard.up('w')
  await act('cameraMode 1','#photo')
  await check('键盘实际移动，切第一人称后不显示自己的头',()=>game.view.walk.x>23.99&&!game.view.visitor.visible&&game.view.walk.mode===1)
  await shot('first-person',true)
  const yaw=await run(()=>game.view.walk.yaw)
  await page.mouse.move(660,398)
  await page.mouse.down()
  await page.mouse.move(836,425,{steps:5})
  await page.mouse.up()
  await check('拖动转头，不挪动地图中心或触发建造',yaw=>Math.abs(game.view.walk.yaw-yaw)>.3&&!game.selected&&!game.tool,yaw)
  await press('v')
  await page.mouse.wheel(0,80)
  await page.waitForFunction(()=>game.view.walk.distance>1.32)
  await press('f')
  await check('回到村心后可以快跑',()=>game.view.walk.mode===2&&Math.abs(game.view.walk.x-23.5)<.01)
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await page.waitForFunction(()=>game.view.walk.x>=30.4)
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  await check('桥面行走随拱桥抬升，村庄时间在漫游时暂停',day=>game.view.walk.feet>.35&&game.town.s.day===day,before.day)
  await shot('crossing',true)
  await act('light night','#photo')
  await shot('river-night',true)
  await page.setViewportSize({width:1050,height:660})
  await page.waitForFunction(()=>game.view.w===1050&&game.view.h===660)
  await check('窄屏按钮可见，透视镜头跟随窗口尺寸',()=>{
    const v=game.view,c=document.querySelector('#photo .jade'),r=c.getBoundingClientRect()
    return Math.abs(v.camera.aspect-innerWidth/innerHeight)<.001&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&c.scrollWidth<=c.clientWidth+1
  })
  await press('Escape')
  await check('退出后原地图角度、中心、缩放、时辰全部还原',before=>{
    const v=game.view
    return v.camera.isOrthographicCamera&&v.mirrorCamera.isOrthographicCamera&&!v.walk&&!v.visitor.visible&&!v.dome.visible&&
      !game.photo&&v.photo==='auto'&&Object.keys(v.goal).every(k=>before[k]===v.goal[k])
  },before)
  await page.setViewportSize({width:1440,height:840})
  await page.waitForFunction(()=>game.view.w===1440&&game.view.h===840)

  for(const type of ['barn','warehouse','court']){
    await reset()
    const {ids,w}=await run(type=>{
      const t=game.town,ids=[],w=type==='court'?3:2
      for(let i=0;i<4;i++){
        const b=t.place(type,58+i%2*w,58+Math.floor(i/2)*w).b
        b.lv=type==='court'?3:2
        ids.push(b.id)
      }
      t.s.rule=0;t.refresh(true)
      for(const k of ['coin','wood','stone','silk'])t.gain(k,220)
      t.refresh()
      game.selected=ids[0];game.refresh()
      return {ids,w}
    },type)
    await camera(58+w,58+w,1.56,.94,.01)
    await act('joinHomes '+ids[0])
    for(const id of ids.slice(1))await act('joinPick '+id)
    await check(type+' 选满四座立即隐去原模型',ids=>ids.every(id=>!game.view.models.has(id)),ids)
    await act('joinPick '+ids[3])
    await check('重新选择时可恢复原模型',ids=>ids.every(id=>game.view.models.has(id)),ids)
    await act('joinPick '+ids[3])
    await act('joinPlace')
    await press('r')
    await page.mouse.move(720,420)
    await check(type+' 原址上能旋转并放置',w=>game.preview?.ok&&game.preview.b.w===w*2&&game.preview.b.rot===1&&game.preview.b.x===58&&game.preview.b.z===58,w)
    if(type==='barn'){
      await check('底部标签显示粮仓联仓',()=>document.getElementById('actionhint').innerText.includes('粮仓联仓'))
      await shot('granary-plan')
    }
    await page.mouse.click(720,420)
    await check(type+' 合建工程立即替代原四座，工期和容量已显示',ids=>{
      const t=game.town,b=t.get(game.selected)
      return b?.parts?.length===4&&t.at(58,58)===b&&ids.every(id=>!t.get(id))&&b.left>0&&!!document.querySelector('#side [data-act^="destroy "]')
    },ids)
    await run(()=>{
      const t=game.town,id=game.selected
      for(let i=0;i<170&&t.get(id).left;i++){
        if(t.s.pending)t.choice(2)
        t.tick()
      }
      if(t.s.pending)t.choice(2)
      t.events.length=0
      game.selected=id
      game.refresh()
    })
    await check(type+' 完工保留级别，同时可参与下一次合建',type=>{
      const b=game.town.get(game.selected)
      return !b.left&&!b.parts&&b.lv===(type==='court'?3:2)&&!!document.querySelector('#side [data-act^="joinHomes "]')
    },type)
    if(type==='court'){
      const b=await run(()=>game.town.get(game.selected))
      await camera(61,61,2.1,.78,Math.PI*.5+.37)
      await shot('courtyard',true)
      await act('walk '+b.id)
      await press('1')
      await check('入院游览会朝向旋转后的正门',()=>game.view.walk.mode===1&&Math.abs(game.view.walk.yaw-Math.PI*.5)<.0001)
      await shot('gate',true)
      await page.keyboard.down('w')
      await page.waitForFunction(()=>game.view.walk.x<62.35)
      await page.keyboard.up('w')
      await check('从门口向前行走，影壁会挡住玩家',()=>{
        const w=game.view.walk
        for(let n=0;n<10;n++)w.tick(.1,new Set(['KeyW']))
        return w.x>61.84&&w.x<62.1
      })
      await shot('screen-wall',true)
      await run(()=>{
        const w=game.view.walk
        for(let i=0;i<8;i++)w.tick(.095,new Set(['KeyD']))
        for(let i=0;i<5;i++)w.tick(.087,new Set(['KeyW']))
        w.look(-119,-61)
      })
      await check('绕过影壁，能到院内侧廊和正房前',()=>game.view.walk.x<61.47&&game.view.walk.z<60.17)
      await shot('court-interior',true)
      await press('g')
    }
  }

  await reset()
  const kinds=['cow','sheep','pig','chicken','duck','goose']
  const pens=await run(()=>Array.from({length:6},(_,i)=>game.town.place('ranch',55+i%3*3,55+Math.floor(i/3)*3).b.id))
  await camera(59,57.5,2.08,.84,.1)
  await page.setViewportSize({width:1080,height:680})
  for(const [j,k] of kinds.entries()){
    const id=pens[j]
    await run(id=>{game.selected=id;game.refresh()},id)
    await act('animal '+id+' '+species.indexOf(k))
    if(k==='duck')await shot('choose-animal')
    await act('buySheep '+id+' 2')
    await check('选择并购买 '+k+'，窄屏控制栏正常',([id,k])=>{
      const b=game.town.get(id)
      return b.animal===k&&b.sheep===2&&document.querySelectorAll('#side [data-act^="animal "]').length===0&&
        [...document.querySelectorAll('#side .herd-buy button')].every(e=>e.scrollWidth<=e.clientWidth+1)
    },[id,k])
  }
  await act('sellAnimal '+pens[5])
  await act('sellAnimal '+pens[5])
  await check('售空后可另选品种',()=>document.querySelectorAll('#side .herd-choice button').length===6)
  await act('buySheep '+pens[5]+' 2')
  await press('Escape')
  await page.setViewportSize({width:1440,height:840})
  await page.waitForFunction(()=>game.view.w===1440&&game.view.h===840)
  await run(()=>{
    const t=game.town
    for(const b of t.groups.ranch)b.sheep=b.animal==='cow'?2:4
    t.refresh();game.refresh()
  })
  await shot('six-pens',true)
  await check('六栏都有对应模型和动画',kinds=>{
    const f=game.view.life.flock
    return kinds.every(k=>f.batches[f.indices[k][0]].count>0)
  },kinds)
  await press('g')
  await press('1')
  await run(()=>{const w=game.view.walk;w.place({x:59,z:60.56,yaw:0});w.pitch=.147})
  await shot('ducks',true)
  await press('Escape')

  await reset()
  await run(()=>{
    const t=game.town
    t.place('house',56,56);t.place('house',58,56)
    game.refresh()
  })
  await press('g');await press('1')
  await run(()=>game.view.walk.place({x:58,z:58.87,yaw:0}))
  await shot('lane',true)
  await page.keyboard.down('w')
  await page.waitForFunction(()=>game.view.walk.z<55.83)
  await page.keyboard.up('w')
  await check('玩家穿过两户之间的小巷',()=>Math.abs(game.view.walk.x-58)<.02)
  await press('Escape')
  await press('h')
  for(const [name,x,z,yaw] of [['south',40,72,0],['middle',40,38,0],['east',68,42,Math.PI/2],['corner',62,66,.6]]){
    await camera(x,z,.39,.366,yaw)
    await check('低角度镜头沿 '+name+' 边界移动时山体保持在裁剪面内',()=>{
      const v=game.view
      return v.camera.position.distanceTo(v.target)>160&&v.camera.far>350&&v.paint.uni.nearRidge.value.z>.5
    })
    await shot(name,true)
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(net,[])
  console.log('问题十专项浏览器场景全部通过，无联网请求或控制台错误。')
}catch(e){
  console.error(await run(()=>({modal:game.modal,side:document.querySelector('#side')?.innerText.slice(0,240),walk:game.view.walk?[game.view.walk.x,game.view.walk.z,game.view.walk.yaw]:null})))
  await shot('failed')
  throw e
}finally{await browser.close()}
