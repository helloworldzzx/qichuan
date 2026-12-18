import test from 'node:test'
import assert from 'node:assert/strict'
import {BOOK} from '../src/catalog.js'
import {Music} from '../src/music.js'
import {nearby,material,WorkSounds} from '../src/workSounds.js'

function setup(type){
  const b={type,x:10,z:10,w:2,d:2},v={active:true}
  const town={s:{buildings:[b]},available:[],info:()=>v}
  const view={focus:{x:10,z:11,yaw:0,zoom:3},speed:1}
  return {b,v,town,view}
}
test('作坊按状态、镜头距离、方向发声，空场与停工时安静',()=>{
  const {b,v,town,view}=setup('smith')
  const sound=()=>nearby(town,view)
  assert.equal(sound().kind,'anvil')
  assert(sound().pan>0)
  const loud=sound().gain
  view.focus.yaw=Math.PI
  assert(sound().pan<0)
  view.focus.zoom=1.25
  assert(sound().gain<loud)
  view.focus.zoom=.5
  assert(!sound())
  view.focus.zoom=2
  view.focus.x=30
  assert(!sound())
  view.focus.x=11
  v.active=false
  assert(!sound())
  v.active=true
  b.type='ranch'
  assert(!sound())
  b.sheep=2
  assert.equal(sound().kind,'sheep')
  for(const [k,d] of Object.entries(BOOK))if(d.staff){
    b.type=k
    assert(sound()?.kind,k)
  }
})
test('清地、搬料、施工及铺路区分音效，暂停时不再发声',()=>{
  const {v,town,view}=setup('house')
  v.active=false;v.crew=[{}];v.phase='清地'
  town.available=[{task:'清地',target:0}]
  town.resources=['wood']
  town.world={land:[{x:10,z:10}]}
  const heard=[],effects=Object.create(WorkSounds.prototype)
  effects.play=key=>heard.push(key)
  effects.step(town,view,0)
  town.resources[0]='stone'
  effects.step(town,view,2000)
  town.available=[]
  v.phase='搬料'
  effects.step(town,view,4000)
  v.phase='施工'
  effects.step(town,view,6000)
  effects.step(town,view,6010)
  view.speed=0
  effects.step(town,view,10000)
  assert.deepEqual(heard,['axe','chisel','haul','hammer'])
  assert.equal(material('dirt'),'soil')
  assert.equal(material('road'),'pave')
})
test('连续完工合并提示，环境音量与总开关控制营建音效',()=>{
  const m=new Music({ambience:55,sound:true}),heard=[]
  m.ctx={currentTime:0}
  m.work={play:key=>heard.push(key)}
  m.pluck=n=>heard.push(n)
  m.build('house')
  m.play('built')
  m.play('built')
  m.ctx.currentTime=1
  m.build('road',true)
  m.options.ambience=0
  m.build('wood',true)
  m.options.sound=false;m.options.ambience=100
  m.build('field',true)
  assert.deepEqual(heard,['hammer',4,9,'pave',4,9])
})
