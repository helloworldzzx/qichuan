import test from 'node:test'
import assert from 'node:assert/strict'
import {Town} from '../src/sim.js'
import {Archive,originName,slotTitle,pack,restore} from '../src/storage.js'
import {travel} from '../src/atlas.js'
import {date,yearStart,daySeconds,nightPhase,leapMonth} from '../src/lunisolar.js'

const goal={x:23,z:24,yaw:.5,pitch:.68,zoom:1}
const game=()=>({town:new Town({name:'同名乡',seed:318}),view:{goal}})
function store(){
  const data=new Map()
  return {
    data,get length(){return data.size},key:i=>[...data.keys()][i],
    getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)
  }
}
test('同名同种子的各局可分别跨村、续玩、删除，设置及其他局不变',()=>{
  const local=store(),a=new Archive(local),g=game()
  a.write('options',{quality:1})
  const id=a.create(g),next=travel(g.town,goal,10)
  const v={town:next.town,view:{goal}}
  assert(a.save(v,id))
  const b=a.create(g),c=a.create(g)
  assert.equal(new Set([id,b,c]).size,3)
  assert.equal(slotTitle(b),'第 2 局')
  const reloaded=new Archive(local)
  assert.equal(reloaded.list().length,3)
  assert.equal(originName(reloaded.read(id)),'同名乡')
  assert.equal(reloaded.load(id).town.atlas.current,10)
  assert.equal(reloaded.load(b).town.atlas.current,0)
  assert(reloaded.remove(b))
  assert.equal(a.load(b),null)
  assert.deepEqual(a.keys(),[id,c])
  assert(!a.remove('options'))
  assert.equal(a.settings().quality,1)
  assert.equal(a.load(c).town.s.seed,318)
})
test('旧自动档、三份手记和备份可独立续玩，无须额外空间迁移',()=>{
  const local=store(),a=new Archive(local),g=game()
  for(const k of ['auto','1','2','3','last'])assert(a.save(g,k))
  local.setItem('qichuan.v1.options',JSON.stringify({sound:true}))
  local.setItem('other.run-1-x','test')
  const b=new Archive(local)
  assert.deepEqual(new Set(b.keys()),new Set(['auto','1','2','3','last']))
  g.town.s.day=12
  assert(b.save(g,'1'))
  assert.equal(b.load('1').town.s.day,12)
  assert.equal(b.load('auto').town.s.day,0)
  assert(b.remove('2'))
  assert.equal(local.data.size,6)
  assert.equal(b.load('last').town.s.day,0)
})
test('配额满或删除失败时不覆盖已有进度，不产生虚假的新局',()=>{
  const local=store(),a=new Archive(local),g=game(),id=a.create(g)
  local.setItem=local.removeItem=()=>{throw Error('full')}
  g.town.s.day=8
  assert(!a.save(g,id))
  assert.equal(a.create(g),null)
  assert(!a.remove(id))
  assert.equal(a.load(id).town.s.day,0)
  assert.deepEqual(a.keys(),[id])
})
test('常速平夜 10 秒，元宵夜 30 秒，跨年、闰月和黎明边界正确',()=>{
  const seconds=day=>{
    const d=date(day),n=daySeconds(d)
    let total=0
    for(let i=0;i<10*n;i++){
      const [phase,len]=nightPhase(d,day,(i+.5)/(10*n))
      if(phase>=0&&phase<len)total++
    }
    return total/10
  }
  for(let y=1;y<=200;y++){
    const d=yearStart(y)
    assert.equal(seconds(d+3)+seconds(d+4),10)
    assert.equal(seconds(d+13),0)
    assert.equal(seconds(d+14),30)
    assert.equal(seconds(d+15),0)
    assert.equal(daySeconds(date(d+15)),12)
    if(leapMonth(y)===1)assert.equal(daySeconds(date(d+44)),12)
  }
  assert.equal(seconds(42),10)
})
test('元宵夜中途导出、恢复到原时刻，拒绝非法进度，旧档从当日开始',()=>{
  const g=game()
  g.town.s.day=14;g.town.refresh(true)
  g.elapsed=17.34
  const r=structuredClone(pack(g))
  assert.equal(restore(r).elapsed,g.elapsed)
  r.elapsed=35
  assert.throws(()=>restore(r))
  delete r.elapsed
  assert.equal(restore(r).elapsed,0)
})
