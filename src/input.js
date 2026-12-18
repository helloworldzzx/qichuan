import {isPlot} from './farming.js'
import { BOOK,CATEGORIES } from './catalog.js'
import { line,clamp,inside,SIZE } from './world.js'
import { box } from './sim.js'
const {round,floor,abs,hypot,PI}=Math
export class Controls {
  constructor(game) {
    const v=game.view,el=v.canvas
    this.g=game
    this.touches=new Map()
    this.keys=new Set()
    this.pointer=null
    this.start=null
    el.oncontextmenu=e=>{
      e.preventDefault()
      if(this.start?.mode==='sweep')this.abort()
    }
    el.addEventListener('wheel',e=>{
      e.preventDefault()
      if(game.modal)return
      if(v.walk)return v.walk.zoom(e.deltaY)
      v.zoom(Math.exp(-Math.sign(e.deltaY)*Math.min(.22,Math.abs(e.deltaY)*.00167)),{x:e.clientX,y:e.clientY})
    },{passive:false})
    el.onpointerdown=e=>this.down(e)
    el.onpointermove=e=>this.motion(e)
    el.onpointerup=e=>this.up(e)
    el.onpointercancel=e=>this.abort()
    el.onlostpointercapture=e=>{if(this.walkPad?.id===e.pointerId)this.walkPad=null}
    el.onpointerleave=()=>{
      if(!this.start)this.clear()
    }
    window.addEventListener('keydown',e=>this.key(e))
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>{this.abort();this.keys.clear()})
    window.addEventListener('resize',()=>{v.resize();this.updateCursor(true)})
    document.addEventListener('visibilitychange',()=>{if(document.hidden){this.keys.clear();this.walkPad=null}})
  }
  clear() {
    this.pointer=null
    const g=this.g
    g.preview=g.points=g.cursor=null
    g.hoverId=null
    g.view.ghost(null,!!g.tool)
    g.ui?.hint()
  }
  abort(){
    this.walkPad=null
    this.touches.clear()
    this.start=null
    this.g.dragging=false
    this.clear()
  }
  key(e) {
    const g=this.g,act=(...a)=>{e.preventDefault();g.action(...a)}
    if(e.code==='F11'){act('fullscreen');return}
    if(e.code==='Escape'){act('escape');return}
    if(['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return
    if(e.ctrlKey||e.metaKey){
      if(e.code==='KeyS')act('save')
      return
    }
    if(g.modal==='calendar'&&g.panelTab&&['ArrowLeft','ArrowRight'].includes(e.code)){
      act('open','calendar',1+(g.panelTab+(e.code==='ArrowLeft'?22:0))%24)
      return
    }
    if(e.altKey||g.modal)return
    if(e.code==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return
    if(e.repeat&&!['KeyQ','KeyE','KeyW','KeyS','KeyA','KeyD','ArrowRight','ArrowDown','ArrowUp','ArrowLeft'].includes(e.code)){e.preventDefault();return}
    if(e.code==='KeyG')return act('walk')
    const walk=g.view.walk
    if(walk){
      if(e.code==='Digit1'||e.code==='Digit2')return act('cameraMode',e.code.slice(-1))
      if(e.code==='KeyV')return act('cameraMode',3-walk.mode)
      if(e.code==='KeyF')return act('home')
      if(e.code==='KeyH')return act('shot')
      if(['KeyQ','KeyE','KeyW','KeyS','KeyA','KeyD','ArrowRight','ArrowDown','ArrowUp','ArrowLeft','ShiftLeft','ShiftRight'].includes(e.code)){
        e.preventDefault()
        this.keys.add(e.code)
      }
      return
    }
    switch(e.code){
      case 'Space':act('pause');break
      case 'KeyR':act('rotate');break
      case 'KeyH':act('photo');break
      case 'KeyF':
        if(g.tool==='house'&&!g.move){
          g.houseStyle=(g.houseStyle+1)%8
          this.updateCursor(true)
          g.ui.note(['偏厢民居','围院民居','赤瓦小筑','马头墙民居','荷风小舍','竹里人家','双檐绣楼','曲廊花宅'][g.houseStyle]+' · F 切换')
          g.refresh()
        }else act('home')
        break
      case 'Slash':case 'F1':act('open','help');break
      case 'KeyM':act('open','map');break
      case 'KeyB':act('collapse');break
      case 'KeyV':act('open','people');break
      case 'KeyT':act('open','trade');break
      case 'KeyJ':act('open','town','3');break
      case 'KeyC':act('open','town');break
      case 'KeyX':act('tool','remove');break
      case 'BracketLeft':act('speed',String(g.speed>2?2:g.speed>1?1:0));break
      case 'BracketRight':act('speed',String(g.speed<1?1:g.speed<2?2:5));break
      case 'Equal':act('zoom','+');break
      case 'Minus':act('zoom','-');break
      case 'KeyQ':case 'KeyE':case 'KeyW':case 'KeyS':case 'KeyA':case 'KeyD':
      case 'ArrowLeft':case 'ArrowRight':case 'ArrowUp':case 'ArrowDown':
        e.preventDefault();this.keys.add(e.code);break
      default:{
        const k=+e.key,t=CATEGORIES[g.cat][2][k-1]
        if(t&&k>0)act('tool',t)
      }
    }
  }
  down(e) {
    if(this.start?.mode==='sweep'&&e.button===2){this.abort();return}
    const g=this.g
    if(g.modal)return
    if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur()
    e.preventDefault()
    g.view.canvas.setPointerCapture(e.pointerId)
    const p=this.pointer={x:e.clientX,y:e.clientY}
    if(g.view.walk){
      // Choose each finger's job at touchdown so crossing the centre never swaps it.
      if(e.pointerType==='touch'&&p.x<innerWidth/2){
        this.walkPad??={id:e.pointerId,origin:p,x:0,z:0,fast:false}
      }else if(!this.start)this.start={mode:'walk',last:p,id:e.pointerId}
      return
    }
    this.touches.set(e.pointerId,p)
    if(this.touches.size===2) {
      const [a,b]=this.touches.values()
      this.start={mode:'pinch',distance:hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}
      this.clear()
      return
    }
    this.updateCursor(true)
    const continuous=['road','dirt','levee','cut','mine','remove','wall','field','orchard','ranch','yard'].includes(g.tool)&&!g.move
    const mode=e.button===2||e.button===1?'orbit':continuous&&!g.photo?'sweep':'pan'
    this.start={mode,x:p.x,y:p.y,last:p,anchor:g.cursor,touch:e.pointerType==='touch',id:e.pointerId,moved:false}
  }
  motion(e) {
    if(this.start?.mode==='sweep'&&(e.buttons&2)){this.abort();return}
    const g=this.g,v=g.view,s=this.start
    if(g.modal)return
    const p=this.pointer={x:e.clientX,y:e.clientY}
    const pad=this.walkPad
    if(pad?.id===e.pointerId){
      const x=p.x-pad.origin.x,z=p.y-pad.origin.y,d=hypot(x,z)
      const scale=clamp((d-8)/32)/Math.max(1,d)
      pad.x=x*scale;pad.z=z*scale;pad.fast=d>70
      return
    }
    if(this.touches.has(e.pointerId))this.touches.set(e.pointerId,p)
    if(!s){this.updateCursor();return}
    if(s.mode==='walk'){
      if(v.walk&&s.id===e.pointerId){
        v.walk.look(p.x-s.last.x,p.y-s.last.y)
        s.last=p
        v.canvas.style.cursor='grabbing'
      }
      return
    }
    if(s.mode==='pinch') {
      if(this.touches.size!==2)return
      const [a,b]=this.touches.values(),x=(a.x+b.x)/2,y=(a.y+b.y)/2,d=hypot(a.x-b.x,a.y-b.y)
      if(s.distance>1)v.zoom(d/s.distance,{x,y})
      v.pan(s.x-x,s.y-y)
      Object.assign(s,{x,y,distance:d})
      return
    }
    if(s.id!==e.pointerId)return
    if(hypot(p.x-s.x,p.y-s.y)>(s.touch?8:4))s.moved=true
    if(s.moved) {
      const dx=s.last.x-p.x,dy=s.last.y-p.y
      if(s.mode==='sweep') {
        this.updateCursor(true)
      } else {
        g.dragging=true
        v.canvas.style.cursor='grabbing'
        if(s.mode==='pan')v.pan(dx,dy)
        if(s.mode==='orbit') {
          v.goal.yaw+=dx*.006
          v.goal.pitch+=dy*.00425
        }
        v.ghost(null,!!g.tool)
      }
    }
    s.last=p
  }
  up(e) {
    if(this.walkPad?.id===e.pointerId){this.walkPad=null;return}
    this.touches.delete(e.pointerId)
    const g=this.g,s=this.start
    if(!s)return
    if(s.mode==='pinch'){
      if(!this.touches.size)this.abort()
      return
    }
    if(e.pointerId!==s.id)return
    this.pointer={x:e.clientX,y:e.clientY}
    this.updateCursor(true)
    this.start=null
    g.dragging=false
    if(!g.modal&&!g.photo) {
      if(s.mode==='orbit') {if(!s.moved)g.action('cancel')}
      else if(!s.moved||s.mode==='sweep')g.applyTool(s.moved)
    }
    if(e.pointerType==='touch')this.clear()
    else this.updateCursor(true)
    g.view.canvas.style.cursor=g.tool?'crosshair':g.hoverId?'pointer':'grab'
  }
  updateCursor(force=false) {
    const g=this.g,v=g.view,pt=this.pointer,s=this.start,t=g.town
    if(!pt||g.modal||g.photo||g.dragging) {
      if(force)v.ghost(null,!!g.tool&&!g.modal&&!g.photo)
      return
    }
    const p=v.ground(pt.x,pt.y)
    const x=floor(p.x),z=floor(p.z)
    let ax=x,az=z
    const tool=g.tool,d=BOOK[tool]
    if(tool&&!d.tool&&tool!=='bridge') {
      const b=g.assembly?.after||(g.move?t.get(g.move):box(tool,x,z,g.rot))
      ax=round(p.x-b.w*.5);az=round(p.z-b.d*.5)
    }
    const key=[ax,az,x,z,g.rot,g.tool,g.move,t.serial].join('/')
    if(!force&&key===this.lastKey&&g.cursor)return
    this.lastKey=key
    g.cursor={x,z}
    g.preview=g.points=null
    g.hoverId=null
    if(!tool) {
      const b=t.at(x,z)
      if(!['road','dirt'].includes(b?.type))g.hoverId=b?.id||null
      if(v.life.pick(pt.x,pt.y))g.hoverId=-1
      v.canvas.style.cursor=g.hoverId?'pointer':'grab'
    } else if(isPlot(tool)&&!g.move){
      const a=s?.mode==='sweep'&&s.moved&&s.anchor
      const size=a?{w:abs(a.x-x)+1,d:abs(a.z-z)+1}:{w:1,d:1}
      g.preview=t.inspect(tool,a?Math.min(a.x,x):x,a?Math.min(a.z,z):z,0,0,{...g.plant,...size})
    } else if(d.tool||!g.move&&['road','dirt','wall','levee'].includes(tool)){
      g.points=[{x,z}]
      if(s?.anchor&&s.mode==='sweep'&&s.moved){
        const a=s.anchor
        if(['road','dirt','wall','levee','remove'].includes(tool)){
          if(tool==='levee'){
            const n=Math.max(abs(x-a.x),abs(z-a.z))||1
            g.points=Array.from({length:n+1},(_,i)=>({x:round(a.x+(x-a.x)*i/n),z:round(a.z+(z-a.z)*i/n)}))
          }else{
          s.vertical??=abs(a.x-x)<abs(a.z-z)
          const first=line(a,{x,z},s.vertical),second=line(a,{x,z},!s.vertical)
          const blocked=path=>path.filter(p=>!t.inspect(tool,p.x,p.z).ok&&!BOOK[t.at(p.x,p.z)?.type]?.path).length
          g.points=tool!=='remove'&&blocked(second)<blocked(first)?second:first
          }
        }
        else {
          g.points=[]
          for(let u=clamp(Math.min(a.x,x),0,SIZE-1);u<=Math.min(SIZE-1,Math.max(a.x,x));u++)
            for(let j=clamp(Math.min(a.z,z),0,SIZE-1);j<=Math.min(SIZE-1,Math.max(a.z,z));j++)g.points.push({x:u,z:j})
        }
      }
    } else g.preview=t.inspect(tool,ax,az,g.rot,g.move,g.assembly?.after||{style:g.houseStyle})
    v.ghost(isPlot(g.preview?.b?.type)&&!g.preview.ok?null:g.preview,!!g.tool,g.move)
    g.ui.hint()
  }
  step(dt) {
    const g=this.g,v=g.view
    if(v.walk&&!g.modal)return v.walk.tick(dt,this.keys,this.walkPad)
    if(g.modal||!this.keys.size)return
    const key=(...k)=>k.some(n=>this.keys.has(n))?1:0
    const x=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
    const z=key('KeyS','ArrowDown')-key('KeyW','ArrowUp')
    const r=key('KeyE')-key('KeyQ')
    const m=Math.min(v.h,v.w)*.878*dt
    v.pan(x*m,z*m)
    v.goal.yaw+=r*dt*1.72
  }
}
