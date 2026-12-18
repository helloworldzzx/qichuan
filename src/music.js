import {WorkSounds,material} from './workSounds.js'
// Music and weather use Web Audio. The New Year recordings are bundled offline.
import {playBeat} from './scores.js'
export class Music {
  constructor(settings){this.options=settings;this.pos=0}
  unlock() {
    if(!this.options.sound||!window.AudioContext)return
    if(!this.ctx) {
      try{
        const c=this.ctx=new AudioContext()
        const out=c.createGain()
        out.gain.value=.36
        out.connect(c.destination)
        this.out=out
        this.score=c.createGain();this.score.connect(out)
        this.sfx=c.createGain();this.sfx.connect(out)
        this.work=new WorkSounds(this)
        this.festivalBus=c.createDynamicsCompressor()
        this.festivalBus.threshold.value=-12
        this.festivalBus.ratio.value=5
        this.festivalBus.attack.value=.004
        this.festivalBus.release.value=.21
        this.festivalBus.connect(this.sfx)
        this.voices=new Map()
        this.clips={}
        this.cursor={cracks:0,bloom:0}
        this.recordingsReady=Promise.all(Object.entries(Music.samples||{}).map(async ([key,files])=>{
          const clips=await Promise.all(files.map(file=>{
            const raw=Uint8Array.from(atob(file),ch=>ch.charCodeAt(0))
            return c.decodeAudioData(raw.buffer).catch(()=>null)
          }))
          this.clips[key]=clips.filter(Boolean)
        }))
        const echo=c.createDelay(.8),fb=c.createGain()
        echo.delayTime.value=.327
        fb.gain.value=.23
        this.score.connect(echo);echo.connect(fb);fb.connect(echo);fb.connect(out)
        const sr=c.sampleRate,len=sr*5
        const buf=c.createBuffer(1,len,sr),data=buf.getChannelData(0)
        let p=0
        for(let i=0;i<len;i++)data[i]=(p=p*.968+(Math.random()-.5)*.112)
        const src=c.createBufferSource()
        src.buffer=buf;src.loop=true
        this.wind=c.createGain()
        const filter=c.createBiquadFilter()
        filter.type='bandpass';filter.frequency.value=686;filter.Q.value=.48
        src.connect(filter);filter.connect(this.wind);this.wind.connect(this.sfx);src.start()
        this.wind.gain.value=.18
        this.update()
      }catch{this.ctx=null;return}
    }
    this.ctx.resume().catch(()=>{})
  }
  update(){
    const c=this.ctx,s=this.options
    if(!c)return
    this.out.gain.setTargetAtTime(s.sound?.36:0,c.currentTime,.04)
    this.score.gain.setTargetAtTime(s.music/100,c.currentTime,.06)
    this.sfx.gain.setTargetAtTime(s.ambience/100,c.currentTime,.06)
    if(!s.sound)setTimeout(()=>{if(!this.options.sound)c.suspend()},240)
  }
  pause(hidden) {
    if(!this.ctx||!this.options.sound)return
    if(hidden)this.ctx.suspend()
    else this.ctx.resume().catch(()=>{})
  }
  sound(freq,time,hold,gain,kind='sine',bus=this.sfx,to=0) {
    if(!this.options.sound||!this.ctx)return
    const ctx=this.ctx,o=ctx.createOscillator(),g=ctx.createGain()
    const at=ctx.currentTime+time
    o.type=kind;o.frequency.setValueAtTime(freq,at)
    if(to)o.frequency.exponentialRampToValueAtTime(to,at+hold)
    g.gain.setValueAtTime(.00001,at)
    g.gain.exponentialRampToValueAtTime(gain,at+.009)
    g.gain.exponentialRampToValueAtTime(.00001,at+hold)
    o.connect(g);g.connect(bus);o.start(at);o.stop(at+hold+.03)
  }
  pluck(n,delay,hold,amp,bus=this.score) {
    const hz=293.665*2**(n/12)
    this.sound(hz,delay,hold,amp,'sine',bus,hz*.996)
    this.sound(hz*2.001,delay,hold*.426,amp*.32,'sine',bus)
    this.sound(hz*3.016,delay,hold*.231,amp*.15,'sine',bus)
    this.sound(hz*.998,delay+.019,hold*.81,amp*.25,'triangle',bus)
  }
  scenic(index){
    if(!this.ctx||!this.options.sound||!this.options.ambience)return
    const base=[0,2,4,7,-5,-3,-8,5][index]||0
    const delay=Math.max(0,(this.chimeUntil||0)-this.ctx.currentTime)
    this.chimeUntil=this.ctx.currentTime+delay+1.57
    ;[0,4,7,12,16,19,24].forEach((note,i)=>this.pluck(base+note,delay+.098*i,2.7,.192,this.sfx))
    for(const n of [-12,0,7,12]){
      const f=293.665*2**((n+base)/12)
      this.sound(f,delay+.69,3.4,.166,'sine',this.sfx,f*.994)
      this.sound(f*2.74,delay+.69,1.61,.047,'sine',this.sfx)
    }
  }
  bell(){
    if(!this.ctx||!this.options.sound||!this.options.ambience)return
    // Slightly detuned bronze modes decay at different rates.
    const c=this.ctx
    for(const [ratio,amp,ring] of [[1,.24,10.2],[1.004,.128,9.6],[1.51,.103,6.8],[2.02,.09,7.1],[2.71,.066,4.5],[3.96,.054,3.7],[5.44,.038,1.9],[7.12,.029,.92],[9.67,.02,.32]]){
      const oscillator=c.createOscillator(),gain=c.createGain(),at=c.currentTime+.02
      oscillator.frequency.value=146.83*ratio
      gain.gain.setValueAtTime(.0001,at)
      gain.gain.exponentialRampToValueAtTime(amp,at+.014)
      gain.gain.exponentialRampToValueAtTime(amp*.49,at+.64)
      gain.gain.exponentialRampToValueAtTime(.0001,at+Math.max(.7,ring))
      oscillator.connect(gain);gain.connect(this.sfx)
      oscillator.start(at);oscillator.stop(at+Math.max(.72,ring+.02))
    }
    this.bellAt=c.currentTime
  }
  visit(id){
    this.touring=id
    if(id==='pagoda')this.bell()
  }
  playback(kind,level,pan,group){
    if(!this.options.sound||!this.options.ambience||level<.02)return
    const bank=this.clips[kind]
    if(!bank?.length||this.voices.size>=13)return
    const c=this.ctx,at=c.currentTime,cracks=kind==='cracks'
    const index=this.cursor[kind]++
    const src=c.createBufferSource(),gain=c.createGain(),stereo=c.createStereoPanner()
    src.buffer=bank[cracks?index%bank.length:group&&bank.length>1?1+index%(bank.length-1):0]
    const offset=cracks&&src.buffer.duration>74?[.36,9.64,19.21,34.98,52.56,68.75][index%6]:0
    const len=cracks?Math.min(src.buffer.duration-offset,4.12+index%3*.32):src.buffer.duration
    if(len<=.1)return
    const vol=(cracks?.75:group?.72:.9)*level
    gain.gain.setValueAtTime(.0001,at)
    gain.gain.linearRampToValueAtTime(vol,at+(cracks?.075:.008))
    gain.gain.setValueAtTime(vol,at+len-.32)
    gain.gain.linearRampToValueAtTime(.0001,at+len)
    stereo.pan.value=Math.max(-1,Math.min(1,pan))
    src.connect(gain);gain.connect(stereo);stereo.connect(this.festivalBus)
    this.voices.set(src,{kind,gain})
    src.onended=()=>{this.voices.delete(src);src.disconnect();gain.disconnect();stereo.disconnect()}
    src.start(at,offset,len)
  }
  hush(kind){
    if(!this.voices?.size)return
    const at=this.ctx.currentTime
    for(const [src,voice] of this.voices){
      if(voice.fading||kind&&voice.kind!==kind)continue
      voice.fading=true
      voice.gain.gain.cancelScheduledValues(at)
      voice.gain.gain.setTargetAtTime(.00001,at,.078)
      src.stop(at+.32)
    }
  }
  burst(kind,level=1,pan=0,group=false){
    if(!this.ctx||!this.options.sound||!this.options.ambience)return
    const c=this.ctx
    if(kind!=='thunder'){
      if(this.clips[kind])this.playback(kind,level,pan,group)
      else this.recordingsReady?.then(()=>this.playback(kind,level,pan,group))
      return
    }
    if(!this.noise){
      this.noise=c.createBuffer(1,c.sampleRate*4,c.sampleRate)
      const a=this.noise.getChannelData(0)
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
    }
    for(let i=0;i<4;i++){
      const src=c.createBufferSource(),g=c.createGain(),eq=c.createBiquadFilter()
      const delay=i*.394+Math.random()*.043,at=c.currentTime+delay,len=2.47
      src.buffer=this.noise
      eq.type='lowpass'
      eq.frequency.setValueAtTime(310,at)
      eq.frequency.exponentialRampToValueAtTime(62,at+len*.61)
      g.gain.setValueAtTime(.001,at)
      g.gain.exponentialRampToValueAtTime(.82,at+.008)
      g.gain.exponentialRampToValueAtTime(.0001,at+len)
      src.connect(eq);eq.connect(g);g.connect(this.sfx)
      src.start(at,Math.random());src.stop(at+len)
      this.sound(86,delay,len,.15,'sine',this.sfx,37)
    }
  }
  build(type,instant=false) {
    if(!this.ctx||!this.options.sound||!this.options.ambience)return
    this.work.play(material(type))
    if(instant&&type!=='mine'&&type!=='cut')this.play('built',.32)
  }
  play(name,delay=0) {
    if(!this.ctx||!this.options.sound||!this.options.ambience)return
    if(name==='tick')this.sound(773,0,.095,.17,'sine',this.sfx,324)
    else if(name==='break')this.work.play('rubble')
    else if(name==='wrong')this.sound(260,0,.35,.21,'sine',this.sfx,131)
    else {
      // A row of paving stones often finishes in one tick. Ring just once for the row.
      if(name==='built'){
        if(this.ctx.currentTime<this.builtUntil)return
        this.builtUntil=this.ctx.currentTime+.35
      }
      const notes=({rank:[0,7,9,12,14,19],reward:[7,12,16],start:[0,4,9,12],built:[4,9],event:[9,4,2],season:[-5,0,4,7],festival:[-5,2,7,9,12,7,9,14,16,19]})[name]
      notes?.forEach((n,i)=>this.pluck(n,delay+i*.127,1.41,.214,this.sfx))
    }
  }
  step(town,now,view) {
    if(!this.ctx||!this.options.sound||this.ctx.state!=='running')return
    if(this.options.ambience)this.work.step(town,view,now)
    if((town.region?town.weather==='typhoon':town.now.term===2)&&view.speed>0&&(!this.nextThunder||now>=this.nextThunder)){
      this.burst('thunder')
      this.nextThunder=now+14000+Math.random()*11000
    }
    if(this.touring==='pagoda'&&(this.bellAt==null||this.ctx.currentTime-this.bellAt>=14))this.bell()
    playBeat(this,town,now,view)
  }
}
