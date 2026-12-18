import {clamp} from './world.js'
import {BOOK} from './catalog.js'

// Materials define the first sound on placement. A working shop changes to its own voice.
const trades={
  smith:'anvil',iron:'chisel',fuel:'split',stone:'chisel',weave:'loom',
  forest:'axe',garden:'leaves',tea:'leaves',mulberry:'leaves',orchard:'leaves',
  gather:'leaves',hunter:'leaves',field:'soil',ranch:'sheep',
  hearth:'fire',kitchen:'kitchen',teahouse:'cups',brewery:'pour',clinic:'mortar',
  market:'coins',school:'pages',theater:'stage',fish:'splash',dock:'splash'
}
export function material(k){
  if(k==='cut')return 'axe'
  if(k==='mine')return 'chisel'
  if(k==='road'||k==='levee'||k==='wall'||k==='well')return 'pave'
  if(k==='dirt'||k==='yard'||k==='ranch'||BOOK[k]?.farm)return 'soil'
  if(BOOK[k]?.plant)return 'leaves'
  if(k==='pool')return 'splash'
  return 'hammer'
}

// One audible source per pulse. Camera yaw determines left/right, and a nearby source
// competes with its neighbours so even a whole street of workshops stays intelligible.
export function nearby(town,view,previous){
  const {x,z,yaw,zoom}=view.focus
  const zoomGain=clamp((zoom-.85)/1.27)
  if(!zoomGain)return
  const radius=3+7/zoom,cos=Math.cos(yaw),sin=Math.sin(yaw)
  let best,top=0
  function consider(b,kind,weight=1){
    const dx=b.x+(b.w||1)/2-x,dz=b.z+(b.d||1)/2-z
    const gap=Math.hypot(dx,dz)
    if(gap>=radius)return
    const gain=zoomGain*(1-gap/radius)
    const score=gain*gain*weight
    const priority=score*(.7+Math.random()*.6)*(previous===b ? .42:1)
    if(priority<=top)return
    top=priority
    best={kind,location:b,gain,pan:clamp((dx*cos-dz*sin)*zoom/9,-.85,.85)}
  }
  for(const b of town.s.buildings){
    const v=town.info(b)
    if(v.crew?.length&&v.phase!=='清地'){
      consider(b,v.phase==='搬料'?'haul':material(b.type),1.15)
    }else if(v.active&&trades[b.type]&&(b.type!=='ranch'||b.sheep)){
      consider(b,b.type==='ranch'?b.animal||'sheep':trades[b.type])
    }else if(!b.left&&b.type==='wheel')consider(b,'splash',.55)
  }
  for(const p of town.available)if(p.task==='清地'&&town.resources[p.target]){
    consider(town.world.land[p.target],town.resources[p.target]==='wood'?'axe':'chisel',1.28)
  }
  return best
}

// A single short noise buffer supplies the blows, scrapes, fire and water. Every voice
// uses finite one-shot sources; there is no permanent oscillator per site or worker.
export class WorkSounds {
  constructor(music){
    this.music=music
    const ctx=music.ctx
    this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const samples=this.noise.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  }
  step(town,view,now){
    if(!view?.speed||now<this.next)return
    const source=nearby(town,view,this.last)
    if(!source){this.next=now+240;this.last=null;return}
    this.last=source.location
    this.next=now+1080+Math.random()*750
    this.play(source.kind,source.gain*.85,source.pan)
  }
  play(kind,level=1,pan=0){
    const m=this.music,c=m.ctx,noise=this.noise
    if(!m.options.sound||!m.options.ambience||level<.025)return
    const bus=c.createGain()
    bus.gain.value=level
    if(pan&&c.createStereoPanner){
      const p=c.createStereoPanner()
      p.pan.value=pan
      bus.connect(p);p.connect(m.sfx)
    }else bus.connect(m.sfx)
    const pitch=.955+Math.random()*.09,pace=.91+Math.random()*.18
    function tone(t,hz,len,amp,end=0,wave='sine'){
      m.sound(hz*pitch,t*pace,len,amp,wave,bus,end*pitch)
    }
    function hiss(t,hz,len,amp,attack=.003){
      const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),at=c.currentTime+t*pace
      s.buffer=noise
      f.type='bandpass';f.frequency.value=hz*pitch;f.Q.value=.84
      g.gain.setValueAtTime(.00001,at)
      g.gain.exponentialRampToValueAtTime(amp,at+attack)
      g.gain.exponentialRampToValueAtTime(.00001,at+len)
      s.connect(f);f.connect(g);g.connect(bus)
      s.start(at,Math.random()*(1-len),len)
    }
    function knock(t,hz,amp){
      hiss(t,hz*6,.093,.69*amp)
      tone(t,hz,.224,.41*amp,hz*.57,'triangle')
      tone(t,hz*2.91,.118,.19*amp)
    }
    function ring(t,hz,amp,len){
      hiss(t,3970,.09,.57*amp)
      // Inharmonic partials give metal its bright attack and long, thin tail.
      tone(t,hz,len,.235*amp)
      tone(t,hz*1.483,len*.71,.12*amp)
      tone(t,hz*2.67,len*.36,.09*amp)
    }
    switch(kind){
      case 'anvil':
        ring(0,1160,1,1.1);knock(0,197,.62)
        ring(.362,1163,.62,.73);knock(.362,180,.43)
        hiss(.51,2800,.45,.13,.052)
        break
      case 'axe':case 'split':
        hiss(0,943,.19,.32,.085)
        knock(.11,kind==='axe'?182:292,1.14);hiss(.121,2720,.146,.66)
        if(kind==='axe')knock(.62,176,.78)
        else {hiss(.148,1460,.31,.66);knock(.277,116,.64);knock(.355,148,.38)}
        break
      case 'chisel':
        ring(0,1730,.8,.32);ring(.198,1530,.75,.33)
        hiss(.223,1250,.47,.53)
        break
      case 'pave':case 'rubble':
        knock(0,138,.94);hiss(.03,1200,.49,.72)
        for(let j=0;j<(kind==='rubble'?7:3);j++)knock(.078+j*.066,390+Math.random()*450,.45-j*.049)
        break
      case 'soil':case 'haul':
        for(const t of [0,.282]){
          hiss(t,kind==='soil'?1030:1570,.29,.53,.033);knock(t+.04,108,.64)
        }
        if(kind==='haul')knock(.15,312,.37)
        break
      case 'loom':
        for(const t of [0,.36]){
          knock(t,613,.55);hiss(t+.028,1330,.21,.3,.05);knock(t+.18,240,.73)
        }
        break
      case 'mortar':knock(0,283,.9);knock(.35,270,.72);hiss(.39,776,.55,.32,.087);break
      case 'leaves':case 'pages':
        for(let j=0;j<3;j++)hiss(.146*j,(kind==='pages'?2170:3230)+j*384,.42,.39,.065)
        if(kind==='pages')knock(.52,279,.43)
        break
      case 'cow':
        ring(.02,715,.21,.58)
        for(const f of [107,212,324])tone(.14,f,.755,.146,f*.68,'triangle')
        break
      case 'pig':
        for(const t of [.01,.247]){
          hiss(t,377,.187,.48,.024)
          tone(t,169,.18,.172,92,'triangle')
          tone(t+.037,396,.106,.081,325)
        }
        break
      case 'chicken':
        for(const [t,f] of [[0,507],[.156,573],[.311,655],[.625,482]]){
          tone(t,f,.098,.151,f*.65,'triangle')
          tone(t,f*2.4,.119,.072,f*1.83)
        }
        break
      case 'duck':case 'goose':
        for(const t of [0,.32]){
          const f=kind==='duck'?292:425,d=kind==='duck'?.16:.243
          tone(t,f,d,.126,f*.73,'triangle')
          tone(t,f*2,d,.084,f*1.76,'triangle')
          hiss(t,1.87*f,d,.22,.014)
        }
        break
      case 'sheep':
        ring(.05,961,.36,.68);ring(.17,1486,.32,.64)
        for(let j=0;j<6;j++){
          const f=346-9*j+(j%2)*18
          tone(.285+.052*j,f,.21,.16,f*.91,'triangle')
          tone(.29+.052*j,f*2.98,.185,.065,f*2.78)
        }
        break
      case 'fire':case 'kitchen':
        hiss(0,1547,.95,.49,.105)
        for(let j=0;j<7;j++)hiss(j*.119,2130+Math.random()*1290,.071,.39)
        if(kind==='kitchen'){knock(.028,446,.72);knock(.219,451,.64);knock(.455,444,.67)}
        break
      case 'coins':case 'cups':
        ring(0,kind==='coins'?1643:1222,.61,.6);ring(.12,1977,.44,.56)
        if(kind==='coins'){ring(.275,1684,.32,.45);break}
        // Pour the tea after setting the cup down.
      case 'pour':case 'splash':
        hiss(.16,kind==='splash'?910:1643,.85,.56,.115)
        for(let j=0;j<7;j++){
          const f=374+Math.random()*543
          tone(.17+j*.073,f,.131,.132,f*1.7)
        }
        break
      case 'stage':tone(0,173,.52,.47,68);knock(.25,599,.62);ring(.42,551,.74,.88);break
      case 'hammer':knock(0,242,.96);knock(.195,272,.71);knock(.48,218,.86);break
    }
  }
}
