import {NewYear} from './newYear.js'
import {springFestival} from './springFestival.js'
import {player,danceLion,bearer,yangge} from './players.js'
import {dragonSection} from './dragon.js'
import {mark,paradeRoute,processionSize} from './procession.js'
import {LanternNight} from './lanternNight.js'
import {feastIndex,lanternDay,celebrated} from './lunisolar.js'
import {Group} from 'three'
import {Brush} from './mesh.js'
import {streetHeight} from './life.js'
import {clamp,smooth} from './world.js'
export const DRAGON_TOUR=9,FIREWORK_TOUR=10
export const feasts={
  0:['春节','贴春联', {coin:6},'白日舞狮放爆竹，入夜各家增放烟花，短期民心 +8'],
  1:['元宵','迎龙灯', {wood:4,coin:8},'正月十五，随龙灯夜游。观赏期间暂停经营，短期民心 +8'],
  8:['端午','包粽子',{food:10},'分送艾草，健康 +8'],
  15:['中秋','分月饼',{food:12},'月下团圆，短期民心 +12'],
  16:['重阳','登高赏秋',{tea:3},'每处现存八景引来 15 文游资'],
  21:['冬至','煮饺子',{food:12},'热汤暖身，缓解受寒，健康 +6']
}
export function feast(t){
  const i=feastIndex(t.now),f=feasts[i]
  if(!f||t.s.founding||t.s.ended||celebrated(t)||!t.afford(f[2]))return false
  t.pay(f[2])
  if(i===1)t.s.dragonDay=t.s.day
  else t.s.holiday=Math.floor(t.s.day/15)
  if(i===8||i===21)t.s.health=Math.min(100,t.s.health+(i===8?8:6))
  else if(i===16)t.gain('coin',t.scenic.size*15)
  else t.s.morale=Math.min(25,t.s.morale+(i===15?12:8))
  if(i===21)t.s.chill=0
  t.log(f[0]+' · '+f[1]+'，'+f[3]+'。','good')
  t.event('festival')
  t.refresh()
  return true
}
// Fade only those parts of a procession passing through the near camera.
function paradeVisibility(actor,amount){
  actor.visible=amount>.015
  if(!actor.visible&& !actor.userData.fade)return
  if(amount>=1&&!actor.userData.fade)return
  if(!actor.userData.fade){
    let material
    actor.traverse(o=>{if(o.isMesh)material=o.material})
    const fade=material.clone()
    fade.onBeforeCompile=material.onBeforeCompile
    fade.alphaHash=true
    actor.userData.fade=fade
    actor.userData.normal=material
  }
  const {fade,normal}=actor.userData
  fade.opacity=amount
  const partial=amount<1
  if(actor.userData.partial!==partial){
    actor.traverse(o=>{if(o.isMesh)o.material=partial?fade:normal})
    actor.userData.partial=partial
  }
}
export class Parade {
  constructor(view){
    this.group=new Group()
    view.scene.add(this.group)
    this.stage=new Group()
    view.scene.add(this.stage)
    this.stage.add(player(view.paint.mat,0),player(view.paint.mat,1),danceLion(view.paint.mat))
    this.newYear=new NewYear(view.scene)
    this.lions=new Group()
    view.scene.add(this.lions)
    const ball=new Brush()
    for(let i=0;i<8;i++)ball.blob(Math.sin(i*.785)*.07,.05*Math.cos(i*2.34),Math.cos(i*.785)*.07,.073,.081,.072,i%2?0xf1a33c:0xd1261b,7,.16)
    for(const s of [-1,1]){
      ball.beam([.052*s,-.061,0],[.084*s,-.198,.078],.019,0xf5b138,5)
      ball.beam([.084*s,-.198,.078],[.11*s,-.267,.035],.02,0xc1321d,5)
    }
    this.lions.add(danceLion(view.paint.mat),danceLion(view.paint.mat),ball.mesh(view.paint.mat,false))
    this.lights=new LanternNight(view.scene)
    this.team=new Group()
    view.scene.add(this.team)
    this.followers=new Group()
    view.scene.add(this.followers)
    this.pearl=bearer(view.paint.mat,true)
    view.scene.add(this.pearl)
  }
  plan(t){
    if(t!==this.town||this.rev!==t.rev||this.rank!==t.s.rank){
      this.town=t;this.rev=t.rev;this.rank=t.s.rank
      this.route=paradeRoute(t)
      this.path=this.route?.spine||[]
    }
    return this.route
  }
  prepare(v){
    const t=v.town,route=this.plan(t)
    if(!route)return false
    const size=processionSize(t.s.rank,route.span)
    const key=[size.sections,size.followers,size.ornament].join('/')
    if(this.model!==key){
      this.model=key
      for(const group of [this.group,this.team,this.followers]){
        group.traverse(o=>{o.geometry?.dispose();o.userData.fade?.dispose()})
        group.clear()
      }
      for(let j=0;j<size.sections;j++){
        this.group.add(dragonSection(v.paint.mat,j,size))
        if(j%3===0)this.team.add(bearer(v.paint.mat))
      }
      for(let j=0;j<size.followers;j++)this.followers.add(yangge(v.paint.mat,j,size.ornament))
    }
    this.size=size
    if(this.visit!==t||this.holiday!==t.s.dragonDay){
      this.visit=t;this.holiday=t.s.dragonDay;this.started=v.life.elapsed
    }
    return true
  }
  distance(v){
    return this.route.start+this.size.sections*this.size.step*.53+(v.life.elapsed-this.started)*1.06
  }
  follow(v){
    if(!this.prepare(v))return
    const d=this.distance(v),{sections,step,followers}=this.size
    const span=Math.min((sections-1)*step+.42*followers,.59*v.w/(v.unit*v.goal.zoom))
    const a=mark(this.route,d),b=mark(this.route,d-span*.5),c=mark(this.route,d-span)
    v.center(a.x*.44+b.x*.28+c.x*.28,a.z*.44+b.z*.28+c.z*.28)
  }
  update(v,music,now){
    const t=v.town
    this.newYear.update(v,music)
    this.lights.update(v)
    this.lions.visible=springFestival(t)&&v.settings.effects
    if(this.lions.visible){
      const route=this.plan(t),a=v.life.elapsed
      this.lions.visible=!!route
      if(route)this.lions.children.forEach((o,i)=>{
        const {x,z,yaw}=mark(route,route.start+a*.82+[2.32,1.17,3.05][i])
        const h=streetHeight(t,x,z),beat=a*5+i*2.2
        const gap=i===2?.212:.562
        paradeVisibility(o,v.walk?smooth(gap,gap+.228,v.walk.clearance(x,z)):1)
        if(i===2){
          o.position.set(x,h+.64+.101*Math.sin(beat),z)
          o.rotation.y=a*3
        }else{
          o.pose(a+i*1.23)
          o.position.set(x,h+.236+.106*Math.abs(Math.sin(beat)),z)
          o.rotation.set(.2*Math.sin(beat),yaw+.29*Math.sin(beat*.61),.13*Math.cos(beat),'YXZ')
          o.scale.setScalar(i===0?1.04:.92)
        }
      })
    }
    const theater=t.groups.theater?.[0]
    this.stage.visible=!!theater&&celebrated(t)
    if(this.stage.visible){
      const a=v.life.elapsed
      this.stage.position.set(theater.x+theater.w/2,.247,theater.z+theater.d/2)
      this.stage.rotation.y=theater.rot*Math.PI/2
      this.stage.children.forEach((o,i)=>{
        o.pose(a)
        if(i===2){
          o.scale.setScalar(.74)
          o.position.set(.28*Math.sin(2*a),.19+.075*Math.abs(Math.sin(a*5)),.614)
          o.rotation.set(.17*Math.sin(a*5),.69*Math.cos(2*a),.13*Math.sin(4*a))
        }else{
          o.scale.setScalar(.81)
          o.position.set((i?1:-1)*(.61+.06*Math.sin(a*2)),.019*Math.abs(Math.cos(4*a)),.396)
          o.rotation.y=(i?-1:1)*.68*Math.cos(a*2)
          o.rotation.z=.09*Math.sin(a*3+i)
        }
      })
      if(music.ctx&&music.options.sound&&now>(this.nextStage||0)){
        const volume=clamp(1-Math.hypot(v.focus.x-theater.x,v.focus.z-theater.z)/14)
        this.nextStage=now+315
        const beat=(this.beatStage=(1+(this.beatStage||0))%8)
        if(volume){
          const pitch=[392,440,523,587,659,587,523,440][beat]
          music.sound(pitch,0,.36,.075*volume,'triangle',music.sfx,pitch*1.035)
          if(beat%2===0)music.sound(147,0,.24,.31*volume,'sine',music.sfx,62)
        }
      }
    }
    const active=lanternDay(t.now)&&celebrated(t)&&!t.s.ended&&this.prepare(v)
    this.group.visible=this.team.visible=this.pearl.visible=this.followers.visible=active
    if(!active)return
    const time=v.life.elapsed-this.started,route=this.route,headAt=this.distance(v)
    const {step,sections}=this.size
    const foot=(man,d,shift,phase)=>{
      const p=mark(route,d),x=p.x-shift*Math.sin(p.yaw),z=p.z-shift*Math.cos(p.yaw)
      man.position.set(x,streetHeight(t,x,z)+.013*Math.abs(Math.sin(time*12+phase)),z)
      paradeVisibility(man,v.walk?smooth(.252,.445,v.walk.clearance(x,z)):1)
      man.rotation.y=p.yaw
      man.pose(time+phase)
    }
    foot(this.pearl,headAt+.883,.123,0)
    this.pearl.rotation.x=.082*Math.sin(time*3.62)
    this.group.children.forEach((obj,j)=>{
      const d=headAt-j*step,{x,z,yaw}=mark(route,d)
      const wave=time*3.77-j*.528
      const y=streetHeight(t,x,z)+.766+.077*Math.sin(wave)
      obj.position.set(x,y,z)
      paradeVisibility(obj,v.walk?smooth(.284,.478,obj.position.distanceTo(v.camera.position)):1)
      if(j%3===0)foot(this.team.children[j/3],d,.123,j*.168)
      obj.rotation.set(.142*Math.cos(wave),yaw+(j?0:.14*Math.sin(time*3)),.112*Math.sin(wave),'YXZ')
    })
    this.followers.children.forEach((man,j)=>{
      foot(man,headAt-(sections-1)*step-.766-j*.73,0,j*.098)
      if(j)man.rotation.y+=Math.sin(time*3+j)*.28
    })
    const head=this.group.children[0].position
    const level=clamp(1-Math.hypot(v.focus.x-head.x,v.focus.z-head.z)/17)*clamp(v.focus.zoom)
    if(level&&music.ctx&&music.options.sound&&now>(this.next||0)){
      this.next=now+236
      const beat=this.beat=(1+(this.beat||0))%8
      music.sound(155,0,.26,.54*level,'sine',music.sfx,56)
      music.pluck([7,9,12,7,14,12,9,4][beat],0,.45,.24*level,music.sfx)
      if(!(beat%4))for(const f of [490,713,1260])music.sound(f,0,.8,.114*level,'triangle',music.sfx)
    }
  }
}
