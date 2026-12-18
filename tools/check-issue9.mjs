import assert from 'node:assert/strict'
import {start,entry} from './browser.mjs'
import {solution} from '../tests/puzzleSteps.mjs'
import {playRound} from '../src/diversions.js'

const {browser,page,errors}=await start(1366,800)
const net=[]
page.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())})
page.setDefaultTimeout(60000)
const run=(fn,arg)=>page.evaluate(fn,arg)
const act=async(name,scope='#modal')=>page.locator(scope+' [data-act="'+name+'"]').first().click()
const verify=async(title,fn)=>{assert(await run(fn),title);console.log('✓ '+title)}
const snap=async name=>{
  await page.mouse.move(12,310)
  await page.waitForTimeout(220)
  await page.screenshot({path:'qa/'+name+'10.png'})
}
const useTown=async (day=95,rule=0)=>run(([day,rule])=>{
  const t=new game.town.constructor({rule,seed:318})
  t.s.day=day;t.refresh(true)
  game.switchTown(t)
  game.speed=0;game.refresh()
},[day,rule])
try{
  await page.goto(entry+'?seed=318')
  await page.waitForFunction(()=>window.game?.view.time>.03)
  await act('audio','body')
  await run(async()=>{await game.music.recordingsReady;game.speed=0;game.action('open','options')})
  await act('open tunes')
  await verify('可从设置直接点选十六首乐曲',()=>document.querySelectorAll('.tune-list button').length===16)
  await act('tune 6')
  await page.waitForFunction(()=>game.music.piece?.name==='稻香十里'&&game.music.pos%32!==0)
  await snap('music')
  await page.keyboard.press('Escape')
  await act('close')
  await run(()=>game.action('open','calendar'))
  await act('practice 0')
  const stock=await run(()=>game.town.s.stock)
  for(let id=0;id<3;id++){
    if(id)await act('practice '+id)
    await verify('独立试玩棋盘完整显示 '+id,()=>{
      const body=document.querySelector('.modal-body')
      return !!game.practice&&body.scrollWidth<=body.clientWidth+1&&body.scrollHeight<=body.clientHeight+1
    })
    if(id===0)await snap('games')
    if(id===1){
      await act('turnTile 0')
      await verify('牌面只在点开后显示',()=>document.querySelectorAll('.pair-card.face').length===1)
      await act('trialReset')
    }
    if(id===2)await act('turnTile 3')
    await act('trialReset')
    await verify('重开恢复开局',()=>!game.practice.moves.length)
  }
  const practice=await run(()=>game.practice)
  for(const i of solution(practice))await act('turnTile '+i)
  await verify('试玩通关',()=>!!document.querySelector('.trial-score.win'))
  await act('open calendar')
  await page.keyboard.press('Escape')
  assert.deepEqual(await run(()=>game.town.s.stock),stock)
  for(const [id,day,name] of [[0,102,'canal'],[1,12,'cards'],[2,192,'scales']]){
    await useTown(day)
    await run(()=>{const t=game.town;t.holdEvent();game.refresh()})
    await verify('乡事保留三项直接决定入口',()=>game.modal==='event'&&document.querySelectorAll('#modal [data-act^="choice "]').length===3)
    if(id===2)await snap('settle')
    await act('trialBegin')
    const q=await run(()=>game.town.s.pending.trial)
    assert.equal(q.kind,id)
    const moves=solution(q),cut=id===2?2:id===1?4:Math.max(2,Math.floor(moves.length*.55))
    for(const i of moves.slice(0,cut))await act('turnTile '+i)
    await snap(name)
    await page.keyboard.press('Escape')
    await verify('退出只返回议事，游戏时间仍暂停',()=>game.modal==='event'&&!game.inTrial&&!game.town.tick())
    await run(()=>{
      game.archive.save(game,'3')
      const saved=game.archive.load('3')
      game.switchTown(saved.town,saved.view);game.refresh()
    })
    await act('trialBegin')
    assert.deepEqual(await run(()=>game.town.s.pending.trial.moves),moves.slice(0,cut))
    for(const i of moves.slice(cut))await act('turnTile '+i)
    await verify(name+' 读档续玩并完成，等待决定后才发奖',()=>document.querySelector('.trial-score.win')&&game.inTrial&&!!game.town.s.pending)
    const result=playRound(await run(()=>game.town.s.pending.trial))
    const before=await run(()=>game.town.s.stock)
    if(id===0)await snap('water')
    await act('trialBack')
    await verify('通关后不能重复刷奖励',()=>!document.querySelector('.trial-invite button')&&document.querySelector('.trial-invite strong')?.textContent==='已完成')
    await act('choice 2')
    const after=await run(()=>game.town.s.stock)
    for(const [k,v]of Object.entries(result.reward))assert.equal(after[k],before[k]+v)
    assert.equal(await run(()=>game.town.s.pending),null)
  }
  await page.setViewportSize({width:960,height:650})
  await run(()=>game.action('open','calendar'))
  await act('practice 0')
  await snap('compactGame')
  await verify('小屏试玩没有横向溢出',()=>{const el=document.querySelector('.modal-body');return el.scrollWidth<=el.clientWidth+1})
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.setViewportSize({width:1366,height:800})
  await useTown(201,3)
  await run(()=>{
    const t=game.town
    t.s.rule=2;t.s.rank=t.hall.lv=9
    t.refresh(true)
    for(const kind of ['ginkgo','corridor']){
      let placed=false
      for(let z=16;z<=21&&!placed;z++)for(let x=23;x<=29&&!placed;x++)if(!t.inspect(kind,x,z).replace?.length&&t.place(kind,x,z).ok)placed=true
    }
    game.refresh()
    game.action('visit',7)
  })
  await verify('古塔秋钟实景落成，进入观景即奏钟',()=>game.tour===7&&game.music.touring==='pagoda'&&game.music.bellAt>0)
  await run(()=>{game.music.bellAt=game.music.ctx.currentTime-15})
  await page.waitForFunction(()=>game.music.ctx.currentTime-game.music.bellAt<1)
  await page.keyboard.press('Escape')
  await verify('离开古塔后不再续敲',()=>game.tour===-1&&game.music.touring==null)
  await useTown(0,2)
  await run(()=>{
    const t=game.town
    const target=t.homes.length+5
    for(let z=16;z<32&&t.homes.length<target;z++)for(let x=16;x<29&&t.homes.length<target;x++)
      if(!t.inspect('house',x,z).replace?.length)t.place('house',x,z)
    if(t.homes.length!==target)throw Error('住宅布置失败')
    t.s.holiday=0;t.refresh(true);game.refresh()
  })
  const festival=async mode=>run(mode=>{
    const v=game.view,t=game.town,m=game.music,p=game.parade,n=p.newYear
    v.photo=mode
    v.speed=1
    Object.assign(v.focus,{x:23.5,z:25})
    v.light()
    n.town=null
    p.update(v,m,performance.now())
    const first={...m.cursor}
    let sky=0,crackers=0
    for(let i=1;i<=40;i++){
      n.start=v.time-i*.15
      p.update(v,m,performance.now())
      sky=Math.max(sky,n.skyCount);crackers=Math.max(crackers,n.gateCount)
    }
    const data={night:v.paint.uni.night.value,sky,crackers,blooms:m.cursor.bloom-first.bloom,
      voices:m.voices.size,gates:n.gates.length,homes:t.homes.length,lion:p.lions.visible}
    v.speed=0
    return data
  },mode)
  await verify('自然光照下正月上半月每年都有白天和烟花之夜',()=>{
    const t=game.town,v=game.view
    v.photo='auto'
    for(const first of [0,360,720,1110]){
      let night=0,day=0
      for(let i=0;i<15;i++){
        t.s.day=first+i;t.refresh();v.fraction=.84;v.light()
        if(v.paint.uni.night.value>.5)night++
        if(!v.paint.uni.night.value)day++
      }
      if(night<3||day<4)return false
    }
    t.s.day=0;t.refresh();v.fraction=0;game.refresh()
    return true
  })
  const day=await festival('day')
  assert(day.lion&&day.sky===0&&day.blooms===0&&day.crackers>0)
  console.log('✓ 白天有爆竹和舞狮，无高空烟花')
  await page.waitForTimeout(520)
  const night=await festival('night')
  assert(night.sky>=4&&night.blooms>0&&night.voices>1&&night.gates===night.homes&&night.gates>=5,JSON.stringify(night))
  console.log('✓ 夜间烟花和爆竹多层叠放，各住宅均有独立燃放点',night.sky,night.voices)
  await verify('河面行船带有摇橹船工',()=>game.view.life.ships.length===3&&game.view.life.ships.every(b=>b.getObjectByName('摇橹'))&&game.view.life.ships.some(b=>b.visible))
  await useTown(95)
  const progress=await run(()=>{
    const t=game.town
    for(const b of t.built)if(b.limit)b.paused=true
    t.s.builders=1;t.refresh(true)
    const sites=[]
    for(let z=19;z<=28&&sites.length<2;z++)for(let x=13;x<=27&&sites.length<2;x++){
      const check=t.inspect('house',x,z)
      if(!check.ok||check.obstacles.length)continue
      const b=t.place('house',x,z).b
      sites.push(b)
    }
    if(sites.length!==2)throw Error('找不到两块空地')
    game.refresh()
    game.view.life.update(.02,1)
    const days=[],life=game.view.life
    for(let i=0;i<36&&sites.some(b=>b.left);i++){
      const before=sites.map(b=>b.left)
      const crew=sites.map(b=>t.info(b).crew?.length||0)
      const stage=sites.map(b=>b.haul?'搬料':b.left?'施工':'完工')
      for(let j=0;j<80;j++)life.update(.15,1)
      const here=sites.map(b=>t.info(b).crew?.filter(p=>life.delivered.has(p.task+':'+b.id+':'+p.id)).length||0)
      const idle=t.idle
      if(t.s.pending)t.choice(2)
      t.tick(life.delivered)
      days.push({day:i,stage,crew,here,idle,gain:sites.map((b,j)=>+(before[j]-b.left).toFixed(2))})
    }
    t.events.length=0
    game.refresh()
    return {days,done:sites.every(b=>!b.left)}
  })
  assert(progress.done,JSON.stringify(progress.days.slice(-3)))
  assert(progress.days.some(d=>Math.max(...d.here)>3&&Math.max(...d.gain)>2))
  assert(progress.days.every(d=>!d.stage.includes('施工')||d.idle===0))
  console.log('✓ 两处工人在实际路线上运料、分工、增援并完工',progress.days.length,'日')
  assert(progress.days[0].idle===0)
  assert.deepEqual(net,[]);assert.deepEqual(errors,[])
  console.log('问题九专项浏览器场景全部通过，无联网请求。')
}finally{await browser.close()}
