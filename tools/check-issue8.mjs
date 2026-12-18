// Run after node tools/build.mjs --dev. Every scenario uses an isolated browser profile.
import assert from 'node:assert/strict'
import {start,entry} from './browser.mjs'
const {browser,page,errors}=await start(1440,840)
const requests=[]
page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
page.setDefaultTimeout(45000)
const act=async (name,scope='')=>page.locator(scope+' [data-act="'+name+'"]').first().click()
const run=fn=>page.evaluate(fn)
const verify=async (title,fn)=>{assert(await run(fn),title);console.log('✓ '+title)}
const snap=async (name,clean=false)=>{
  if(clean)await run(()=>document.getElementById('ui').style.display='none')
  await page.waitForTimeout(350)
  await page.screenshot({path:'qa/'+name+'9.png',timeout:18000})
  if(clean)await run(()=>document.getElementById('ui').style.display='')
}
const camera=async (x,z,zoom,pitch,yaw,mode='day')=>{
  await page.evaluate(({x,z,zoom,pitch,yaw,mode})=>{
    const v=game.view
    v.photo=mode
    Object.assign(v.goal,{x:x??game.town.world.stream(0),z,zoom,pitch,yaw})
    Object.assign(v.focus,v.goal)
    v.camDirty=true
    v.updateCam(1)
    v.render(0)
  },{x,z,zoom,pitch,yaw,mode})
  await page.waitForTimeout(320)
}
const reset=async (rule=2,day=95)=>{
  await page.evaluate(({rule,day})=>{
    const t=new game.town.constructor({rule,seed:318})
    t.s.day=day;t.refresh()
    game.switchTown(t)
    game.speed=0
    game.refresh()
  },{rule,day})
}
try {
  await page.goto(entry+'?seed=318')
  await page.waitForFunction(()=>window.game?.view.time>.04)
  await act('audio')
  await run(async ()=>{
    await game.music.recordingsReady
    game.speed=0;game.town.s.day=0;game.town.refresh()
    game.refresh()
  })
  await verify('春节三段新录音均可离线解码',()=>{
    const {cracks,bloom}=game.music.clips
    return cracks.length===1&&bloom.length===2&&cracks[0].duration>80&&[...cracks,...bloom].every(c=>c.numberOfChannels>=1&&c.duration>1.3)
  })
  await camera(23.5,25.3,1.33,.601,.21,'night')
  await run(()=>{
    const v=game.view,n=game.parade.newYear
    game.action('feast')
    game.view.speed=1
    n.town=null
    game.parade.update(v,game.music,performance.now())
    n.start=v.time-.85
    game.parade.update(v,game.music,performance.now())
    game.view.speed=0
    game.refresh()
  })
  await verify('街灯、舞狮、烟花与实录鞭炮同场',()=>{
    const {newYear,lions}=game.parade,{cursor}=game.music
    return cursor.cracks>0&&cursor.bloom>0&&game.view.gala&&game.view.paint.uni.gala.value===1&&lions.visible&&
      newYear.smoke.geometry.drawRange.count>0&&newYear.paper.count&&newYear.lines.geometry.drawRange.count>100&&game.view.festivalDecor?.geometry.userData.lights.length>10
  })
  await snap('newyear',true)
  await camera(23.5,24.6,1,.71,.28,'day')
  await snap('galaHUD')
  await run(()=>{
    const t=game.town
    t.s.day=15;t.s.holiday=1;t.refresh()
    game.refresh();game.view.photo='night'
  })
  await page.waitForTimeout(400)
  await verify('正月十六迎春装饰与元宵灯会均退场',()=>!game.view.festivalDecor&&!game.view.gala&&game.view.paint.uni.gala.value===0&&!game.parade.newYear.root.visible&&!game.parade.lions.visible&&!game.parade.group.visible&&!game.parade.lights.root.visible)
  await run(()=>{
    const t=game.town
    t.s.day=191;t.s.holiday=-1;t.refresh()
    game.speed=0;game.view.photo='day';t.tick();game.refresh()
  })
  await verify('秋季落户议事有三项选择，弹窗期间暂停',()=>game.modal==='event'&&game.town.s.pending.kind==='refugees'&&!game.town.tick()&&game.town.s.day===192&&document.querySelectorAll('.event-pick').length===3&&['成年','孩童','空床','每日多耗粮'].every(x=>document.querySelector('#modal').innerText.includes(x)))
  await snap('guests')
  await page.keyboard.press('Escape')
  await verify('不能按 Esc 跳过未决的落户',()=>game.modal==='event'&&game.town.s.pending?.kind==='refugees')
  await act('choice 2','#modal')
  await verify('拒绝后不迁入，下次申请至少两年后',()=>game.town.pop===14&&!game.town.s.pending&&game.town.s.nextArrivalYear>=3)
  await run(()=>{
    const t=game.town
    for(let i=0;i<48;i++){
      if(t.s.pending)t.choice(2)
      t.tick()
    }
    game.refresh()
    game.action('open','stock',3)
  })
  await act('period days')
  const plots=page.locator('#modal svg.trend')
  const get=async i=>plots.nth(i).evaluate(o=>[+o.dataset.first,+o.dataset.count])
  const rotate=async(i,delta)=>{
    await plots.nth(i).hover()
    await page.mouse.wheel(0,delta)
    await page.waitForTimeout(180)
  }
  const normal=await get(0)
  assert(normal[1]>10)
  await rotate(0,-120)
  await rotate(0,-120)
  assert((await get(0))[1]<normal[1])
  assert.deepEqual(await get(1),normal)
  const start=await get(0)
  const {x,y,width,height}=await plots.first().boundingBox()
  await page.mouse.move(x+.66*width,y+.5*height)
  await page.mouse.down()
  await page.mouse.move(x+.39*width,y+.5*height,{steps:4})
  await page.mouse.up()
  assert((await get(0))[0]>start[0])
  await rotate(1,-120)
  assert.deepEqual(await get(2),normal)
  await snap('charts')
  await plots.first().dblclick()
  assert.deepEqual(await get(0),normal)
  await rotate(1,120)
  assert.deepEqual(await get(1),normal)
  console.log('✓ 图表滚轮、拖动、双击互不影响')
  await page.keyboard.press('Escape')
  for(const type of ['barn','warehouse']){
    const item=await page.evaluate(kind=>{
      const t=game.town,b=t.groups[kind][0]
      t.s.rule=2;b.lv=1;t.refresh(true);game.selected=b.id;game.refresh()
      return b.id
    },type)
    await verify(type+' 一级标题',()=>document.querySelector('#side h3').innerText.includes('1 级'))
    await act('upgrade '+item,'#side')
    await verify(type+' 二级标题',()=>document.querySelector('#side h3').innerText.includes('2 级'))
  }
  await run(()=>{
    const t=game.town
    t.s.rule=2;t.s.rank=9;t.hall.lv=9;t.s.day=90
    for(const [type,x,z,w,d]of [['teahouse',16,23,2,2],['theater',13,23,3,2]])t.add({type,x,z,w,d,rot:0},true)
    for(let i=0;i<6;i++)t.person(23)
    t.refresh(true);game.cancel();game.refresh()
    game.view.life.refreshRoutes()
    for(const a of game.view.life.actors.values()){
      const rest=a.path.findIndex(p=>p.activity)
      if(rest>=0){a.step=rest+3;a.transfer=false}
    }
    game.view.life.update(0,0)
  })
  await verify('两桌位、两位戏曲扮相和台下观众',()=>{
    const life=game.view.life,actors=[...life.actors.values()]
    return life.cup.count===2&&life.singers.flat().filter(o=>o.visible).length===2&&actors.some(a=>a.activity==='看戏')
  })
  await camera(15.66,24.96,3.14,.49,.14)
  await snap('opera',true)
  await camera(16.96,24.72,3.16,.45,-.12)
  await snap('tea',true)
  await run(()=>{
    const t=game.town
    for(const b of t.groups.teahouse.concat(t.groups.theater))b.paused=true
    t.refresh();game.refresh()
    game.view.life.update(.2,1)
  })
  await verify('停业后立即离开舞台并收杯',()=>!game.view.life.cup.count&&!game.view.life.singers.flat().some(o=>o.visible))
  await reset(2,92)
  await run(()=>{
    const t=game.town
    const b=t.place('court',58,58).b
    game.selected=b.id;t.refresh(true);game.refresh()
  })
  await verify('深宅初建容量及下级预告',()=>document.querySelector('#side').innerText.includes('可住 5 人，扩建后可住 6 人'))
  const house=await run(()=>game.selected)
  await act('upgrade '+house,'#side')
  await verify('扩建后实时更新容量',()=>document.querySelector('#side').innerText.includes('可住 6 人，扩建后可住 7 人'))
  await act('upgrade '+house,'#side')
  await run(()=>{
    const t=game.town
    for(const [x,z] of [[62,58],[58,62],[62,62]])t.place('court',x,z).b.lv=3
    for(let z=58;z<65;z++)t.place('road',61,z)
    for(let x=58;x<65;x++)if(x!==61)t.place('road',x,61)
    t.s.rule=0;t.refresh(true)
    const cost={wood:84,stone:60,silk:12,coin:180}
    for(const [k,n] of Object.entries(cost))t.gain(k,n)
    game.refresh()
  })
  await camera(61,61.4,1.675,.76,.23)
  await verify('合建费用与容量分列，短按钮不截断',()=>{
    const card=document.querySelector('#side .merge-card'),button=card?.querySelector('button')
    return button?.textContent==='合建四合院'&&button.offsetHeight<52&&card.innerText.includes('28 → 30')&&[84,60,12,180].every(s=>card.textContent.includes(s))&&card.scrollWidth<=card.clientWidth+1
  })
  await snap('merge')
  await page.setViewportSize({width:960,height:650})
  await page.waitForTimeout(450)
  await verify('窄屏合建卡不横向溢出',()=>[...document.querySelectorAll('#side .merge-card, #side .merge-card .cost')].every(o=>o.scrollWidth<=o.clientWidth+1))
  await verify('无需滚动即可看到合建按钮',()=>{
    const btn=document.querySelector('#side .merge-card button'),panel=document.querySelector('#side .info-pane')
    return btn.getBoundingClientRect().bottom<=panel.getBoundingClientRect().bottom
  })
  await snap('compact')
  await act('joinHomes '+house,'#side')
  await verify('隔街可选四宅，未选满不能另选址',()=>game.composing?.length===1&&document.querySelector('#side [data-act="joinPlace"]').disabled)
  await page.keyboard.press('Escape')
  await verify('取消勾选后原宅保留',()=>!game.composing&&game.town.at(58,58)?.type==='court')
  await page.evaluate(id=>{game.selected=id;game.refresh()},house)
  await act('joinHomes '+house,'#side')
  const ids=await run(()=>[[62,58],[58,62],[62,62]].map(([x,z])=>game.town.at(x,z).id))
  await camera(61.5,61.5,1.27,.95,.16)
  const roof=await run(()=>game.view.project(63.5,.48,59.5))
  await page.mouse.click(roof.x,roof.y)
  assert.equal(await run(()=>game.composing[1]),ids[0])
  for(const id of ids.slice(1))await act('joinPick '+id,'#side')
  await snap('choiceHomes')
  await act('joinPlace','#side')
  await verify('进入新址选择并显示工日',()=>game.assembly?.work===60&&document.querySelector('#side').innerText.includes('60 工日'))
  await page.setViewportSize({width:1440,height:840})
  const [cx,cz]=await run(()=>{
    const t=game.town
    for(let z=51;z>=40;z--)for(let x=52;x<=65;x++)if(t.inspect('court',x,z,0,0,game.assembly.after).ok)return [x+3,z+3]
    throw Error('找不到新址')
  })
  await camera(cx,cz,1.55,.93,.1)
  await page.mouse.move(720,420)
  await verify('六格见方新址预览可落地',()=>game.preview?.ok&&game.preview?.b.w===6&&game.preview.b.merged===1)
  await page.mouse.click(720,420)
  await verify('开工立即释放四宅旧址，合建工程保留住户名额',()=>game.town.get(game.selected)?.assembly?.length===4&&!game.town.at(58,58)&&game.town.info(game.town.get(game.selected)).tempBeds===28&&game.town.committed.size===4)
  await run(()=>{
    const t=game.town,id=game.selected
    for(let i=0;i<160&&t.get(id)?.left;i++){if(t.s.pending)t.choice(2);t.tick()}
    if(t.s.pending)t.choice(2)
    t.events.length=0;game.selected=id;game.refresh()
  })
  await verify('合建落成可迁建，街道完好，显示一进四合院 30 人',()=>game.town.get(game.selected)?.merged===1&&!game.town.at(58,58)&&game.town.at(61,60)?.type==='road'&&document.querySelector('#side [data-act^="move "]')&&document.querySelector('#side').innerText.includes('一进四合院')&&document.querySelector('#side').innerText.includes('可住 30 人'))
  await camera(cx,cz+.3,1.89,1.03,.09)
  await snap('court',true)
  const estate=await run(()=>game.selected)
  await act('move '+estate,'#side')
  await camera(61,69,1.42,.92,.188)
  await page.mouse.move(720,420)
  await page.keyboard.press('r')
  await verify('迁建保留尺寸，可旋转预览',()=>game.move&&game.preview?.ok&&game.preview.b.merged===1&&game.preview.b.w===6&&game.preview.b.rot===1)
  await page.mouse.click(720,420)
  await verify('迁建按一半工时开工',()=>game.town.get(game.selected)?.left===30&&game.town.canReturn(game.town.get(game.selected)))
  await act('destroy '+estate,'#side')
  await verify('撤工说明原院去向',()=>document.querySelector('#modal').textContent.includes('恢复原址'))
  await act('confirm','#modal')
  const restored=await page.evaluate(([x,z])=>game.town.at(x,z)?.id,[cx,cz])
  assert.equal(restored,estate)
  await camera(null,.15,.39,.69,.02)
  await snap('source',true)
  await camera(null,.15,.39,.48,.39)
  await snap('sourceSide',true)
  await reset(0,96)
  await verify('拆桥后在水中的人物有船，靠岸后重新步行',()=>{
    const t=game.town,life=game.view.life
    const target=t.at(35,23),person=t.s.people[0]
    target.source=t.groups.yard[0].id;target.material='wood'
    const assign=()=>{person.task='搬料';person.job=target.id;life.refreshRoutes()}
    assign()
    const onLand=a=>Math.floor(a.x)<29
    const atBridge=a=>t.at(Math.floor(a.x),Math.floor(a.z))?.type==='bridge'
    let a=life.actors.get(person.id)
    for(let j=0;j<900&&!atBridge(a);j++)life.update(.1,1)
    if(!atBridge(a)||a.boat)return false
    t.demolish(t.at(31,25).id)
    assign()
    let sailing=false
    a=life.actors.get(person.id)
    for(let j=0;j<800;j++){
      life.update(.1,1)
      if(t.world.get(Math.floor(a.x),Math.floor(a.z)).ground==='water'){
        if(!a.boat||!life.ferry.count)return false
        sailing=true
      }
      if(sailing&&!onLand(a)&&a.x>=33.4&&!a.boat)return true
    }
    return false
  })
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[])
  console.log('专项浏览器场景全部通过，无联网请求。')
}finally{await browser.close()}
