import {occasion,newRound,moveRound,playRound,wonTrial} from './diversions.js'
import {songs} from './scores.js'
import {compatible,composition,canUndoAssembly} from './courtyards.js'
import { Town, stamp } from './sim.js'
import { Stage } from './view.js'
import { BOOK, CATEGORIES, LEVELS, GOODS } from './catalog.js'
import { clamp, bounds, inside, idx } from './world.js'
import { Archive, pack, restore, download } from './storage.js'
import { UI, $, num, touchMode } from './interface.js'
import { Controls } from './input.js'
import { scenicView } from './sights.js'
import { staffLimit,RECIPES,CROPS } from './farming.js'
import { plot, travel } from './atlas.js'
import { manageHerd } from './herds.js'
import { Parade,feast,DRAGON_TOUR,FIREWORK_TOUR } from './festive.js'
import { springFestival } from './springFestival.js'
import { festivalTarget } from './fireworkBoxes.js'
import { lanternDay,celebrated,daySeconds } from './lunisolar.js'
import { Music } from './music.js'
const resumeHint=()=>touchMode()?'点右上角 ▶ 继续。':'按空格继续。'
export class Game {
  constructor(seed) {
    this.archive=new Archive()
    this.settings=this.archive.settings()
    this.music=new Music(this.settings)
    let record=null,error=false
    this.startup=seed==null
    this.slot=null
    if(!this.startup){
      this.slot=this.archive.list()[0]?.key||'auto'
      try{record=this.archive.load(this.slot)}catch{error=true}
    }
    this.bound=!!record
    this.town=record?.town||new Town({seed:seed??1+Math.floor(Math.random()*999999)})
    this.view=new Stage($('view'),this.town,this.settings)
    this.parade=new Parade(this.view)
    this.houseStyle=0
    this.plant={seedling:'',greenhouse:false}
    if(record?.view){
      this.view.goal={...record.view}
      this.view.updateCam(1)
    }
    this.speed=record?0:1
    this.oldSpeed=1
    this.elapsed=record?.elapsed||0
    this.unsavedSeconds=0
    this.cat=0
    this.tool=null
    this.move=0
    this.selected=null
    this.tile=null
    this.cursor=null
    this.rot=0
    this.modal=this.startup?'saves':null
    this.panelTab=0
    this.collapse=false
    this.foldQuest=false
    this.photo=false
    this.tour=-1
    this.guide=-1
    this.blessing=this.town.s.blessing||'farm'
    this.form={map:0,rule:0,seed:Math.floor(Math.random()*999999),name:'云溪里'}
    this.saveError=error
    this.ui=new UI(this)
    this.input=new Controls(this)
    if(this.town.s.pending)this.modal='event'
    else if(this.town.s.ended)this.modal='end'
    this.refresh()
    if(error)this.ui.note('自动存档读取失败，已暂时停用覆盖。请先导出备份。','bad')
    else if(record&&!this.modal)this.ui.note('已回到'+this.town.s.name+'，'+resumeHint())
    window.addEventListener('pagehide',()=>this.autosave())
    window.addEventListener('qichuan-close',e=>{
      if(!this.startup&&!this.autosave())e.preventDefault()
    })
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)this.autosave()
      this.music.pause(document.hidden)
      this.previous=performance.now()
    })
    document.addEventListener('pointerdown',()=>this.music.unlock(),{once:true})
    document.addEventListener('keydown',()=>this.music.unlock(),{once:true})
    document.addEventListener('change',e=>this.change(e.target))
    this.previous=performance.now()
    this.frame=this.frame.bind(this)
    this.view.render(0)
    $('loading').remove()
    requestAnimationFrame(this.frame)
  }
  refresh() {
    if(this.town.s.founding){this.tool='hall';this.move=0;this.collapse=true}
    this.drain()
    this.view.hideForAssembly(this.assembly?.after.assembly||(this.composing?.length===4?this.composing:null))
    this.ui.update()
    this.input?.updateCursor(true)
    this.view.sync()
    this.dirty=true
  }
  drain() {
    for(const event of this.town.events.splice(0)){
      if(event.type==='note')this.ui.note(event.msg,event.kind)
      if(event.type==='decision'||event.type==='end'){
        this.cancel()
        this.leavePhoto()
        this.modal=event.type==='end'?'end':'event'
        this.music.play('event')
      }
      if(event.type==='rank')this.modal='ranked'
      if(event.type==='relief'){
        if(!this.town.s.pending)this.modal='result'
        this.music.play('rank')
      }
      if(event.type==='scenic')this.music.scenic(event.index)
      if(event.type==='place')this.music.build(event.b.type,!event.b.left)
      else if(['reward','rank','built','season','festival'].includes(event.type))this.music.play(event.type)
      if(event.type==='month'||event.type==='decision'||event.type==='end')this.autosave()
    }
  }
  frame(now) {
    requestAnimationFrame(this.frame)
    const interval=now-this.previous
    if(document.hidden||interval<1000/this.settings.fps-1)return
    const dt=Math.max(0,Math.min(.2,interval/1000))
    this.previous=now
    const speed=this.modal||this.town.s.founding||this.view.walk?0:this.speed
    if(this.tour===DRAGON_TOUR){
      if(!lanternDay(this.town.now)||!this.parade.plan(this.town))this.leavePhoto()
      else if(!this.dragging&&!this.modal)this.parade.follow(this.view)
    }else if(this.tour===FIREWORK_TOUR){
      if(!springFestival(this.town))this.leavePhoto()
    }else if(this.tour>=0&&!this.dragging&&!this.modal)this.view.goal.yaw+=dt*.034
    if(!this.modal&&!this.startup)this.town.s.playSeconds=(this.town.s.playSeconds||0)+dt
    const duration=daySeconds(this.town.now)
    this.elapsed+=dt*speed
    if(this.elapsed>=duration) {
      this.elapsed-=duration
      this.town.tick(this.view.life.delivered)
      this.refresh()
    }
    if(speed&&(this.unsavedSeconds+=dt)>=30)this.autosave()
    this.input.step(dt)
    this.view.speed=this.tour>=0||this.view.walk?1:speed
    this.view.fraction=this.elapsed/daySeconds(this.town.now)
    const moving=this.view.updateCam(dt)
    if(moving)this.input.updateCursor(true)
    this.view.light()
    this.parade.update(this.view,this.music,now)
    this.view.render(dt)
    if(this.dirty||moving||this.input.pointer||this.lastPointer) {
      this.ui.overlay()
      this.lastPointer=!!this.input.pointer
      this.dirty=false
    }
    const before=this.music.piece
    this.music.step(this.town,now,this.view)
    if(this.modal==='tunes'&&before!==this.music.piece)this.ui.renderPanel(true)
  }
  autosave() {
    this.unsavedSeconds=0
    if(this.saveError||this.startup||!this.slot)return false
    // A second tab may have removed this run since it was opened.
    if(this.bound&&this.archive.raw(this.slot)==null){
      this.saveError=true
      this.ui.note('这局存档已在别处删除。可导出文件保留当前进度。','bad')
      return false
    }
    const ok=this.archive.save(this,this.slot)
    if(!ok&&!this.failed)this.ui.note('无法写入本地存档。请先导出文件，检查可用空间。','bad')
    this.failed=!ok
    if(ok)this.bound=true
    return ok
  }
  saveSoon() {
    clearTimeout(this.saveTimer)
    this.saveTimer=setTimeout(()=>this.autosave(),370)
  }
  cancel() {
    this.composing=null;this.assembly=null
    this.locatedType=null;this.tool=null;this.move=0;this.rot=0;this.selected=null;this.tile=null;this.person=null
    this.input?.clear()
    this.view.ghost(null,false)
  }
  close() {
    if(this.startup){this.open('saves');return}
    if(this.modal==='event'&&this.town.s.pending)return
    this.modal=this.town.s.ended?'end':null
    this.panelTab=0
    this.confirm=null
  }
  open(name,tab=0) {
    if(name!==this.modal)$('news').replaceChildren()
    this.input.keys.clear()
    this.input.clear()
    this.modal=name
    this.panelTab=tab
    this.ui.lastPanel=null
    if(name==='new'){
      this.form={map:0,rule:0,seed:Math.floor(Math.random()*999999),name:'云溪里'}
    }
  }
  selectTool(k,move=0) {
    const d=BOOK[k]
    if(!d)return
    if(!move&&d.tier>this.town.s.rank){
      this.ui.note('升为'+LEVELS[d.tier-1]+'后可建造'+d.name+'。')
      return
    }
    this.close()
    const reset=this.tool===k&&this.move===move
    this.cancel()
    if(reset)return
    this.photo=false
    if(k==='orchard')this.plant.seedling=''
    if(k==='field')this.plant.seedling=''
    this.tool=k
    this.move=move
    this.rot=move?this.town.get(move).rot:0
    if(this.tool==='fish'||this.tool==='dock')this.rot=1
    this.cat=CATEGORIES.findIndex(c=>c[2].includes(move?'move':k))
    this.collapse=false
  }
  selectCourt(b){
    const ids=this.composing,t=this.town
    if(!ids||!compatible(t,b,t.get(ids[0])))return this.ui.note('请点选金框标记的同类、同级、同尺寸建筑。')
    if(ids.includes(b.id)){
      if(ids.length===1)return this.cancel()
      ids.splice(ids.indexOf(b.id),1)
    }else if(ids.length<4)ids.push(b.id)
    else this.ui.note('已经选满四座，可点击已选的建筑换选。')
  }
  applyTool(dragged) {
    const t=this.town,v=this.view,k=this.tool,p=this.preview,pt=this.input.pointer
    if(!this.cursor||!pt)return
    if(!inside(this.cursor.x,this.cursor.z)) {this.ui.note('这里已超出聚落地界。');return}
    const b=()=>v.pick(pt.x,pt.y)
    if(this.composing){
      const picked=b()
      this.selectCourt(picked?.type===t.get(this.composing[0])?.type?picked:t.at(this.cursor.x,this.cursor.z))
      this.refresh()
      return
    }
    if(!k) {
      this.person=v.life.pick(pt.x,pt.y)?.id
      const picked=this.person?null:b()
      this.selected=picked?.id||null
      this.tile=picked||this.person?null:this.cursor
      this.music.play('tick')
    } else if(k==='remove'&&!dragged) {
      const old=b()
      if(old)this.destroy(old.id)
      else this.ui.note('请点选要拆除的建筑。')
    } else if(k==='move') {
      const old=b()
      if(t.movable(old))this.selectTool(old.type,old.id)
      else this.ui.note('请点选可以迁建的建筑。')
    } else if(!this.move&&['road','dirt','wall','levee','cut','mine','remove'].includes(k)) {
      const pts=this.points||[]
      if(['cut','mine'].includes(k)&&pts.length===1&&t.s.clearing.includes(idx(pts[0].x,pts[0].z))){
        t.cancelClearing(pts);this.ui.note('已取消清理。');this.refresh();this.saveSoon();return
      }
      const r=t.sweep(k,pts,this.rot)
      if(r.n){
        if(k==='remove')this.music.play('break')
        else this.music.build(k,t.free)
        this.ui.note(BOOK[k].name+' · '+r.n+' 格'+(t.free||k==='remove'?'已完成':'已安排人手'))
      }else this.ui.note(['mine','cut'].includes(k)?'没有新资源可清理。':'没有可用地块，请检查地形和用料。')
    } else if(p) {
      if(!p.ok){this.ui.note(p.msg,'bad');this.music.play('wrong');return}
      const q=t.place(k,p.b.x,p.b.z,p.b.rot,this.move,false,p.b)
      if(!q.ok)this.ui.note(q.msg,'bad')
      else if(this.assembly){
        this.cancel();this.selected=q.b.id
        this.ui.note((k==='court'?'四合院':'联仓')+(q.b.left?'已动工，四处原址已腾空。':'已落成。'),'good')
      }
      else if(k==='hall'){
        this.cancel();this.collapse=false;this.speed=1;v.center(q.b.x+1.5,q.b.z+1.5)
        if(q.b.clear.length)this.ui.note('里正堂已选址，村民将自动清地。','good')
      }
      else if(q.b.clear.length){
        this.ui.note(BOOK[k].name+'已选址，自动清地 '+q.b.clear.length+' 格。'+(['yard','field','orchard'].includes(k)||BOOK[k].plant?'清完即可使用。':'清完自动施工。'),'good')
        if(this.move){this.cancel();this.selected=q.b.id}
      }
      else if(this.move){this.cancel();this.selected=q.b.id}
      else if(q.b.left){
        const b=q.b
        const count=t.info(b).people.length+(t.info(b).staging?.length||0)
        this.ui.note(BOOK[b.type].name+(count?'动工，已安排 '+count+' 人。':'已排队，工匠腾出手就会动工。'),'good')
      }
    }
    this.refresh()
    this.saveSoon()
  }
  destroy(id) {
    const t=this.town,b=t.get(id)
    if(!b||b.type==='hall'){this.ui.note('里正堂是村心，不能拆除。');return}
    if(!canUndoAssembly(t,b)){this.ui.note('原址已有其他建筑或树石，腾空后才可撤销合建。','bad');return}
    if(!t.canRemoveDepot(b)){this.ui.note('其余仓库放不下存货，请先腾出空间。','bad');return}
    if(['road','dirt'].includes(b.type))t.demolish(id)
    else {
      this.confirm={what:'demolish',id}
      this.open('confirm')
    }
  }
  locate(id,detail=false) {
    const b=this.town.get(id)
    if(!b)return
    this.close();this.cancel()
    const p=bounds(b)
    this.view.center(p.x,p.z)
    if(detail)this.selected=id
  }
  change(node) {
    if(node.matches('select'))node.blur()
    if(node.id==='seedling'&&Object.hasOwn(CROPS,node.value)){
      if(this.selected){
        const b=this.town.get(this.selected)
        if((b?.type==='field'&&b.seedling||b?.crop>0||b?.type==='orchard'&&b.seedling)&&node.value!==b.seedling){
          this.confirm={what:'sow',id:b.id,seed:node.value}
          node.value=b.seedling
          this.open('confirm')
        }else this.town.chooseCrop(this.selected,node.value)
      }else this.plant.seedling=node.value
      this.refresh();this.saveSoon()
    }
    if(node.id==='recipe'&&Object.hasOwn(RECIPES,node.value)){
      this.town.chooseRecipe(this.selected,node.value)
      this.refresh();this.saveSoon()
    }
    if(node.dataset.opt){
      this.settings[node.dataset.opt]=+node.value
      this.archive.write('options',this.settings)
      this.music.update()
      this.view.applySettings()
    }
    if(node.dataset.auto) {
      this.town.s.auto[node.dataset.auto]=+node.value
      this.saveSoon()
      this.town.refresh()
      this.refresh()
    }
  }
  switchTown(town,view=null,traveling=false,elapsed=0) {
    clearTimeout(this.saveTimer)
    const action=this.confirm?.what
    if(!traveling&&['new','import','load'].includes(action)){
      if(!this.startup&&!this.saveError&&!this.autosave()&&this.archive.local){
        this.ui.note('当前进度未能保存。请先导出文件，腾出空间后再切换。','bad')
        return false
      }
      const key=action==='load'?this.confirm.slot:this.archive.create({town,view:{goal:view},elapsed})
      if(!key){
        this.ui.note('无法新增存档，其他各局已保留。请先导出旧档并腾出空间。','bad')
        return false
      }
      this.slot=key
      this.bound=true
      this.failed=false
    }
    this.confirm=null
    this.startup=false
    this.saveError=false
    this.cancel();this.modal=null;this.cat=0;this.panelTab=0
    this.leavePhoto();this.guide=-1
    $('news').replaceChildren()
    this.elapsed=traveling?this.elapsed:elapsed
    this.speed=0;this.oldSpeed=1
    this.town=town
    this.plant={seedling:'',greenhouse:false}
    this.inTrial=false;this.practice=null
    this.view.setTown(town,view)
    if(town.s.heritage&&!view)Object.assign(this.view.goal,{x:24.8,z:21.55,pitch:.567,yaw:.39,zoom:.736})
    this.blessing=town.s.blessing||'farm'
    this.ui.lastPanel=null
    this.foldQuest=false;this.collapse=false
    if(town.s.pending)this.open('event')
    if(town.s.ended)this.open('end')
    this.autosave()
    return true
  }
  async import(input){
    const file=input.files[0];input.value=''
    if(!file)return
    try{
      if(file.size>12000000)throw new Error()
      this.imported=restore(JSON.parse(await file.text()))
      this.confirm={what:'import'}
      this.open('confirm')
      this.refresh()
    }catch{this.ui.note('无法读取此文件，请选择《栖川志》导出的 JSON 存档。','bad')}
  }
  enact() {
    const t=this.town,c=this.confirm
    if(!c)return
    if(c.what==='sow'){
      t.chooseCrop(c.id,c.seed)
      this.close()
    }else if(c.what==='buy')this.action('travel',String(c.id))
    else if(c.what==='demolish'){
      t.demolish(c.id)
      this.selected=null
      this.music.play('break')
      this.close()
    } else if(c.what==='import') {
      if(!this.switchTown(this.imported.town,this.imported.view,false,this.imported.elapsed))return
      this.imported=null
      this.ui.note('已导入为独立存档，'+resumeHint(),'good')
    } else if(c.what==='delete'){
      const active=c.slot===this.slot
      if(active)clearTimeout(this.saveTimer)
      if(!this.archive.remove(c.slot)){
        this.ui.note('删除未成功，原存档仍保留。','bad')
        return
      }
      if(active){
        this.slot=null
        this.bound=false
        this.startup=true
        this.speed=0;this.elapsed=0
        this.cancel();this.leavePhoto()
        this.town=new Town({seed:318})
        this.view.setTown(this.town)
      }
      this.confirm=null
      this.open('saves')
      this.ui.note('已删除所选存档。')
    } else if(c.what==='load') {
      try{
        const r=this.archive.load(c.slot)
        if(!r)throw new Error()
        if(!this.switchTown(r.town,r.view,false,r.elapsed))return
        this.ui.note('已读档，'+resumeHint(),'good')
      } catch{this.open('saves');this.ui.note('存档不可用。','bad')}
    } else if(c.what==='new') {
      if(!this.switchTown(new Town(this.form)))return
      this.speed=1
      if(this.town.s.heritage)this.open('relief')
      else this.ui.note('新聚落已立，愿此间风调雨顺。','good')
    }
  }
  visit(i) {
    const sights=this.town.sights
    const a=sights[i]
    if(!a?.achieved)return
    this.close()
    this.cancel()
    if(this.tour<0)this.visitSpeed=this.speed
    this.speed=0
    this.photo=true
    this.tour=i
    this.music.visit(a.spec.id)
    const target=scenicView(a)
    const angle=(target.yaw-this.view.focus.yaw)
    target.yaw=this.view.focus.yaw+Math.atan2(Math.sin(angle),Math.cos(angle))
    Object.assign(this.view.goal,target)
    this.view.photo=i===6?'night':i===7?'sunset':'day'
  }
  watchFestival(tour){
    this.close();this.cancel()
    this.visitSpeed=this.speed;this.speed=0
    const v=this.view,t=this.town,dragon=tour===DRAGON_TOUR
    const home=dragon?null:festivalTarget(t,v.focus)
    const p=home||bounds(t.hall),r=(home?.rot??t.hall.rot)*Math.PI/2
    this.photo=true;this.tour=tour;v.photo='night'
    const angle=r+(dragon?.31:.16)-v.focus.yaw
    Object.assign(v.goal,{yaw:v.focus.yaw+Math.atan2(Math.sin(angle),Math.cos(angle)),
      zoom:dragon?2.22-.116*t.s.rank:.98,pitch:dragon?.736:.598})
    if(dragon)this.parade.follow(v)
    else v.center(p.x-.74*Math.cos(r)-2.16*Math.sin(r),p.z+.74*Math.sin(r)-2.16*Math.cos(r))
    v.updateCam(1)
  }
  enterWalk(court){
    if(this.modal||this.town.s.founding)return
    if(this.photo)this.leavePhoto()
    this.input.abort()
    this.input.keys.clear()
    this.cancel()
    if(!this.view.startWalk(this.walkMode||2,court))return this.ui.note('附近没有可落脚的空地。')
    this.photo=true
  }
  leavePhoto(){
    if(this.view.walk){
      this.input.abort()
      this.input.keys.clear()
      this.view.walk.stop()
    }
    if(this.tour>=0)this.speed=this.visitSpeed
    this.music.visit(null)
    this.photo=false;this.view.photo='auto';this.tour=-1
  }
  action(a,x,y,z) {
    const t=this.town,s=t.s,v=this.view,u=this.ui,b=t.get(+x)
    const opt=this.settings
    if(!['audio','light','shot'].includes(a))this.music.play('tick')
    if(this.modal==='event'&&this.inTrial&&a==='escape')a='trialBack'
    if(this.modal==='event'&&!['choice','save','export','trialBegin','trialBack','turnTile','trialReset'].includes(a)){
      u.note('请先决定如何处理这件乡事。')
      return
    }
    if(this.photo&&!['photo','escape','light','shot','zoom','home','turn','pause','speed','tourStep','walk','cameraMode','fullscreen'].includes(a))return
    if(this.tour>=0&&['pause','speed'].includes(a))return
    switch(a) {
      case 'escape':
        if(this.modal==='calendar'&&this.panelTab||this.modal==='diversion')this.open('calendar')
        else if(this.modal==='tunes')this.open('options')
        else if(this.modal)this.close()
        else if(this.photo)this.leavePhoto()
        else if(this.tool||this.composing||this.selected||this.tile||this.person)this.cancel()
        else if(this.guide>=0)this.guide=-1
        else this.open('options')
        break
      case 'close':this.close();break
      case 'open':
        if(x==='saves'&&!this.startup)this.autosave()
        this.open(x,+y||0);break
      case 'back':this.open(x,+y||0);break
      case 'period':this.period=x;u.lastPanel=null;break
      case 'panel':this.panelTab=+x;u.lastPanel=null;break
      case 'tab':
        this.cancel();this.cat=+x;this.collapse=false;break
      case 'tool':this.selectTool(x);break
      case 'collapse':this.cancel();this.collapse=!this.collapse;break
      case 'quest':
        if(this.foldQuest&&t.quest)this.foldQuest=false
        else if(t.quest)this.foldQuest=true
        else this.open('log')
        break
      case 'guide': {
        this.close();this.cancel()
        this.guide=+x
        const entry=t.sights[this.guide]
        if(entry?.center) {
          const p=bounds(entry.center)
          v.center(p.x,p.z)
          v.goal.zoom=1
        } else if(entry&&s.rank>=BOOK[entry.spec.center].tier)this.selectTool(entry.spec.center)
        break
      }
      case 'visit':this.visit(+x);break
      case 'celebrate':if(!t.celebrate())u.note('尚不具备开席条件。','bad');break
      case 'festivalView': {
        if(t.festival<0)break
        this.close();this.cancel()
        this.visitSpeed=this.speed;this.speed=0
        this.photo=true;this.tour=8
        const bridge=t.groups.bridge?.[0]
        const p=bridge?bounds(bridge):bounds(t.hall)
        const yaw=.315+(bridge?.rot||0)*Math.PI/2
        Object.assign(v.goal,{x:p.x-1.35,z:p.z-.19,zoom:1.44,pitch:.456,
          yaw:v.focus.yaw+Math.atan2(Math.sin(yaw-v.focus.yaw),Math.cos(yaw-v.focus.yaw))})
        v.photo='night'
        break
      }
      case 'tourStep':{
        for(let i=1;i<=t.sights.length;i++){
          const n=(this.tour+i*(+x)+t.sights.length)%t.sights.length
          if(t.sights[n].achieved){this.visit(n);break}
        }
        break
      }
      case 'saveLimits':{
        const limits={}
        for(const field of document.querySelectorAll('#modal [data-product]')){
          if(!field.reportValidity())return
          if(field.value!=='')limits[field.dataset.product]=field.valueAsNumber
        }
        s.limits=limits
        t.refresh()
        this.close()
        u.note('本村生产上限已保存。')
        break
      }
      case 'claim':if(!t.claim())u.note('还未达成目标。');break
      case 'jump':
        if(BOOK[x])this.selectTool(x)
        else if(x==='rank'||x==='mood')this.open('town',x==='mood'?1:0)
        else if(x==='workers')this.open('people')
        else this.open(x)
        break
      case 'retrofit':if(t.retrofit(+x))u.note('已改为大棚，可全年生产。','good');else u.note('请先为田中稻谷腾出粮仓空间。','bad');break
      case 'greenhouse':this.plant.greenhouse=!this.plant.greenhouse;break
      case 'fireworks':
        if(springFestival(t)&&opt.effects)this.watchFestival(FIREWORK_TOUR)
        break
      case 'feast':{
        const dragon=lanternDay(t.now)
        if(dragon&&!this.parade.plan(t)){
          u.note('里正堂附近空间不足，请先留出一段空地或铺通街道。','bad')
          break
        }
        if(!(dragon&&celebrated(t))&&!feast(t))break
        if(dragon)this.watchFestival(DRAGON_TOUR)
        else this.close()
        break
      }
      case 'buy':this.confirm={what:'buy',id:+x};this.open('confirm');break
      case 'travel':{
        const inputs=[...document.querySelectorAll('[data-pay]')]
        const buying=this.confirm?.what==='buy'&&this.confirm.id===+x&&this.modal==='confirm'
        if(!buying&&plot(t,+x).reclaim)return
        const next=travel(t,v.goal,+x,buying?Object.fromEntries(inputs.map(el=>[el.dataset.pay,el.value])):null)
        if(!next){u.note('请检查各村余额，出资合计必须等于地价。','bad');return}
        if(next){
          const speed=this.speed
          this.switchTown(next.town,next.view,true)
          this.speed=speed
          u.note('已抵达'+this.town.s.name+'。')
        }
        break
      }
      case 'person':{
        this.close();this.cancel()
        this.person=+x
        const who=v.life.actors.get(+x)
        if(Number.isFinite(who?.x))v.center(who.x,who.z)
        break
      }
      case 'cancel':this.cancel();break
      case 'rotate':
        if(this.tool&&!BOOK[this.tool].tool)this.rot=(this.rot+1)%4
        break
      case 'turn':v.goal.yaw+=+x*Math.PI*.25;break
      case 'north':v.goal.yaw=0;break
      case 'home':if(v.walk)v.walk.recall();else v.home();break
      case 'zoom':v.zoom(x==='+'?1.23:1/1.23);break
      case 'pause':case 'speed':{
        const n=a==='pause'||+x===0?(this.speed===0?this.oldSpeed:0):+x
        this.speed=n
        if(n>0)this.oldSpeed=n
        break
      }
      case 'walk':
        if(v.walk)this.leavePhoto()
        else this.enterWalk(b)
        break
      case 'cameraMode':
        if(v.walk){
          this.walkMode=+x===1?1:2
          v.walk.setMode(this.walkMode)
          v.walk.tick(0,this.input.keys)
        }
        break
      case 'photo':
        if(this.photo)this.leavePhoto()
        else {this.photo=true;this.cancel()}
        break
      case 'light':v.photo=x;break
      case 'shot':
        v.render(0)
        v.canvas.toBlob(blob=>{if(blob)download(blob,'栖川志_'+s.name+'_'+stamp(s.day)+'.png')})
        u.note('已导出不含界面的风景图。')
        break
      case 'move':if(b)this.selectTool(b.type,b.id);break
      case 'destroy':this.destroy(+x);break
      case 'confirm':this.enact();break
      case 'unclear':t.cancelClearing(x==='all'?t.s.clearing.map(i=>t.world.land[i]):[this.tile]);this.cancel();break
      case 'collect':
        if(this.tile){
          const r=t.sweep(x==='wood'?'cut':'mine',[this.tile])
          if(r.n)this.music.build(x==='wood'?'cut':'mine')
          if(r.amount>0)u.note('采得 '+num(r.amount)+' '+GOODS[x].unit+GOODS[x].name+'。','good')
          else u.note(r.n?'已安排清理。':'该地块已排队。')
          this.cancel()
        }
        break
      case 'limit':if(b){b.limit=clamp(b.limit+(+y),0,staffLimit(b));if(b.limit)b.paused=false;t.refresh()}break
      case 'animal':case 'sellAnimal':case 'buySheep':case 'keepSheep':case 'slaughter':
        if(!manageHerd(t,b,a,+y))u.note('请检查圈舍余位、粮仓和现钱。','bad')
        break
      case 'builder':s.builders=clamp(s.builders+(+x),1,9);t.refresh();break
      case 'priority':if(b){b.priority=+y;t.refresh()}break
      case 'halt':if(b){b.paused=!b.paused;if(!b.paused&&!b.limit)b.limit=staffLimit(b);t.refresh()}break
      case 'repair':if(!t.repair(+x))u.note('修复需要木材 7、石料 4。','bad');else this.music.build(b.type,true);break
      case 'donate':if(t.donate(x,y==='all'))this.music.play('built');break
      case 'joinHomes':
        if(compatible(t,b)){
          this.cancel();this.composing=[b.id]
        }
        break
      case 'joinPick':this.selectCourt(b);break
      case 'joinPlace':{
        const project=composition(t,this.composing)
        if(!project){u.note('需要选择四座同类、同级、同尺寸建筑。');break}
        if(!t.afford(project.cost)){u.note(t.shortage(project.cost),'bad');break}
        this.cancel();this.assembly=project;this.tool=project.after.type
        break
      }
      case 'joinBack':
        if(this.assembly){
          const ids=this.assembly.after.assembly
          this.cancel();this.composing=[...ids]
        }
        break
      case 'merge':{
        const merged=t.merge(+x,y)
        if(merged)this.selected=merged.id
        else u.note('请重新核对相邻建筑与合建用料。','bad')
        break
      }
      case 'upgrade':
        if(!t.upgrade(+x))u.note('扩建条件不足。','bad')
        else this.music.build(b.type,t.free)
        break
      case 'locateAll':case 'locate':{const all=a==='locateAll'||this.modal==='people';this.locate(+x,true);if(all)this.locatedType=t.get(+x)?.type;break}
      case 'trade':t.trade(x,+y,z==='sell');break
      case 'fulfill':if(t.fulfill(+x))this.music.play('reward');break
      case 'policy':t.setPolicy(x,+y);break
      case 'bless':this.blessing=x;u.lastPanel=null;break
      case 'rankup':if(!t.rankUp(this.blessing))u.note('尚未满足扩建条件。','bad');else {this.music.build('hall');this.locate(t.hall.id,true)}break
      case 'practice':
        if(!['calendar','diversion'].includes(this.modal)||![0,1,2].includes(+x))break
        this.practice=newRound(+x,Math.floor(Math.random()*4294967296))
        this.open('diversion')
        break
      case 'trialBegin':
        if(this.modal!=='event'||!s.pending||wonTrial(s.pending))break
        s.pending.trial??=newRound(occasion(t),s.seed+s.day*7919)
        this.inTrial=true;u.lastPanel=null
        break
      case 'trialBack':this.inTrial=false;u.lastPanel=null;break
      case 'trialReset':
      case 'turnTile':{
        const q=this.modal==='diversion'?this.practice:this.inTrial?s.pending?.trial:null
        if(!q||playRound(q).won)break
        if(a==='trialReset')q.moves=[]
        else if(moveRound(q,+x)){
          const r=playRound(q)
          if(r.won)this.music.play('reward')
          else if(q.kind===1&&r.found.has(+x)||q.kind===2&&r.marked.length===0)this.music.play('built')
          else if(q.kind===0&&r.wet.has(+x)&&opt.ambience)this.music.pluck(2+r.wet.size,0,.36,.117,this.music.sfx)
        }else if(q.moves.length>=512)u.note('请重新开始本局。')
        u.panelSerial=-1
        break
      }
      case 'choice':if(!this.inTrial&&t.choice(+x))this.close();break
      case 'rename':{
        const name=$('newname').value.trim().slice(0,6)
        if(name) {s.name=name;this.open('town');u.note('乡名已改为'+name+'。')}
        break
      }
      case 'save':
        if(!this.startup&&this.autosave()){
          this.music.play('reward')
          this.ui.note('已保存当前整局进度。','good')
          u.lastPanel=null
        }
        break
      case 'copy':
        if(this.startup)break
        if(this.archive.create(this)){
          u.lastPanel=null
          this.ui.note('已另存为独立的一局。','good')
        }else this.ui.note('无法新增存档，请先导出文件并腾出空间。','bad')
        break
      case 'delete':
        if(this.modal!=='saves'||!this.archive.keys().includes(x))return
        this.confirm={what:'delete',slot:x}
        this.open('confirm')
        break
      case 'load':
        if(this.modal!=='saves'||!this.archive.keys().includes(x))return
        if(x===this.slot){this.close();break}
        this.confirm={what:'load',slot:x}
        if(this.startup)this.enact()
        else this.open('confirm')
        break
      case 'export':{
        const current=!this.startup&&(!x||x===this.slot)
        const record=current?pack(this):this.archive.read(x)
        if(!record?.state)break
        const name='栖川志_全境_'+stamp(record.state.day)+'_'+(x||this.slot)+'.json'
        download(new Blob([JSON.stringify(record)],{type:'application/json'}),name)
        break
      }
      case 'import':$('readSave').click();break
      case 'form':
        this.form.name=$('villageName').value
        this.form.seed=clamp(Math.floor(+$('seed').value)||318,1,999999)
        if(x==='rule'&&+y===3){
          if(this.form.name==='云溪里')this.form.name='长汀县'
          this.form.seed=318;this.form.map=0
        }
        if(x==='rule'&&+y!==3&&this.form.name==='长汀县')this.form.name='云溪里'
        this.form[x]=+y
        u.lastPanel=null
        break
      case 'seed':$('seed').value=Math.floor(Math.random()*999998)+1;break
      case 'start':
        this.form.name=$('villageName').value.trim().slice(0,6)||'云溪里'
        this.form.seed=clamp(Math.floor(+$('seed').value)||318,1,999999)
        this.confirm={what:'new'}
        this.open('confirm')
        break
      case 'tune':
        if(this.modal!=='tunes'||!opt.sound||!songs[+x])break
        this.music.unlock()
        this.music.requested=songs[+x]
        this.music.pos=(Math.floor(this.music.pos/32)+1)*32
        this.music.next=0
        u.lastPanel=null
        break
      case 'audio':
        opt.sound=!opt.sound
        if(opt.sound)this.music.unlock()
        this.music.update()
        if(opt.sound)this.music.play('start')
        if(!this.modal)u.note(opt.sound?'已开启乐声与环境音。':'已静音。')
        u.lastPanel=null
        this.archive.write('options',opt)
        break
      case 'setting':
        opt[x]=y==null?!opt[x]:+y
        this.archive.write('options',opt)
        v.applySettings()
        u.lastPanel=null
        break
      case 'quit':
        this.autosave()
        if(window.chrome?.webview)window.chrome.webview.postMessage('quit')
        else {window.close();u.note('已请求关闭，若浏览器阻止，请按 Ctrl + W。')}
        break
      case 'fullscreen':
        if(window.chrome?.webview){window.chrome.webview.postMessage('fullscreen');break}
        if(document.fullscreenElement)document.exitFullscreen()
        else document.documentElement.requestFullscreen?.().catch(()=>u.note('请按 F11 切换全屏。'))
        break
    }
    this.refresh()
    this.saveSoon()
  }
}
