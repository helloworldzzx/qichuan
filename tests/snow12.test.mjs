import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {Air} from '../src/air.js'
import {SIZE} from '../src/world.js'

function scene(){
  const town={weather:'snow',s:{seed:318,buildings:[]},resources:[],world:{}}
  const v={town,renderer:{getPixelRatio:()=>1},scene:new Scene(),
    paint:{uni:{night:{value:0},sunset:{value:0}}},
    focus:{x:24,z:25},ppu:64,span:20,settings:{effects:true}}
  const air=new Air(v)
  air.rebuild([],[])
  air.tick()
  return {air,v,town}
}

test('雪花锚点覆盖整片河谷，移动视角和添置房舍不会重新打乱雪花',()=>{
  const {air,v}=scene()
  const geometry=air.flakes.geometry
  const {position,params}=geometry.attributes
  const positions=position.array.slice(),seeds=params.array.slice()
  const covered=new Set()
  for(let i=0;i<position.count;i++){
    const x=Math.floor(position.getX(i)/10),z=Math.floor(position.getZ(i)/10)
    covered.add(x+','+z)
  }
  for(let x=-1;x<=SIZE/10;x++)for(let z=-1;z<=SIZE/10;z++)assert(covered.has(x+','+z))
  v.focus={x:74,z:55}
  v.ppu=24
  v.span=64
  air.rebuild([[21,1,23]],[[20,1,26]])
  air.tick()
  assert.equal(air.flakes.geometry,geometry)
  assert.deepEqual(position.array,positions)
  assert.deepEqual(params.array,seeds)
})

test('霜、小雪和大雪共用落点，关闭特效或进入沙漠时停止绘雪',()=>{
  const {air,v,town}=scene()
  const geometry=air.flakes.geometry
  for(const [weather,strength] of [['frost',.046],['snow',.44],['blizzard',1],['rain',0]]){
    town.weather=weather
    air.tick()
    assert.equal(air.flakes.visible,strength>0)
    assert.equal(air.uni.snow.value,strength)
    assert.equal(air.flakes.geometry,geometry)
  }
  town.weather='blizzard'
  v.settings.effects=false
  air.tick()
  assert(!air.flakes.visible)
  v.settings.effects=true
  town.weather='sandstorm'
  town.world.desert=true
  town.region={}
  air.rebuild([],[])
  air.tick()
  assert(!air.flakes.visible&&air.particles.visible&&air.uni.dust.value>0)
})
