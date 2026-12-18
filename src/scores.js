// Sixteen original pentatonic phrases. Each score has its own bass,
// pulse, answering instrument and a second, quieter variation.
const phrases=[
  ['柳汀初晴',0,598,'flute','0247 9c97 4-20 2--4 7907 42-0 h-20 0---'],
  ['竹影摇窗',-5,513,'lute','4704 2-02 479c e9-7 4794 20-4 2097 4---'],
  ['归雁',-3,663,'bow','c97- 4279 7-4- 2047 940- h024 20h- 0---'],
  ['雪落空庭',-7,747,'chime','0--7 -9c- 7--4 -20- h--2 4-7- 420- h---'],
  ['溪桥问渡',2,554,'lute','2-40 2-79 c9-7 42-0 2472 479e c-79 4---'],
  ['雨过荷塘',-3,652,'flute','79c- 9-7- 4-97 42-0 2-47 9-c9 74-2 0---'],
  ['稻香十里',0,468,'lute','4707 9404 709c 9797 4-20 2479 c-97 4---'],
  ['松下听泉',-5,781,'low','h0-2 --04 7-47 9--- c-79 -4-2 40-2 h---'],
  ['上元灯市',2,378,'fest','0479 cccc e-ec 9797 4247 97c9 74-2 0---'],
  ['水阁晚风',-5,611,'bow','247- 9-ce c9-4 207- 420- h024 7974 2---'],
  ['古道秋声',-8,695,'low','7-42 4-70 -h02 4--- 9-79 7402 4-20 h---'],
  ['炉边夜话',-7,565,'lute','04-7 4-20 h-24 7--- 49-7 9424 0-h0 2---'],
  ['迎春曲',0,340,'fest','0477 9cc9 7-44 2097 4-c9 7eec 9794 0---'],
  ['花间盏',-3,520,'chime','7974 2-47 c-e9 7--4 24-0 h047 90h2 0---'],
  ['云岭暮色',-5,716,'flute','9ce- -c97 47-2 0-24 979- 4-20 2472 0---'],
  ['寒江月',-10,802,'chime','h-04 2--7 9-ec -9-- 7-42 4--2 h02- 0---']
]
const tones={'0':0,2:2,4:4,7:7,9:9,c:12,e:14,h:-5,'-':null}
export const songs=phrases.map(([name,root,beat,voice,pattern])=>({
  name,root,beat,voice,notes:[...pattern.replaceAll(' ','')].map(c=>tones[c])
}))
import {feastIndex} from './lunisolar.js'
export function scoreFor(town,round,night){
  const d=town.now
  const feast=feastIndex(d)
  if((feast===0||feast===1)&&round%4===0)return songs[feast===0?12:8]
  const pool=[[0,13,4,9,5,7],[1,5,9,13,6,14],[2,6,10,14,11,4],[3,7,11,15,0,10]][d.season]
  return songs[pool[(round+Math.floor((d.term%6)/2)+(night?1:0))%pool.length]]
}
export function playBeat(m,town,now,view){
  const d=town.now,season=d.season,occasion=Math.min(2,feastIndex(d))
  const key=season+'-'+occasion
  if(m.songKey!==key){m.songKey=key;m.pos=0;m.next=0}
  if(now<m.next)return
  const round=Math.floor(m.pos/32),k=m.pos%32
  if(!k||!m.piece){
    const night=view.paint?.uni.night.value>.5
    let next=scoreFor(town,round,night)
    if(next===m.piece)next=scoreFor(town,round+1,night)
    m.piece=m.requested||next
    m.requested=null
  }
  const {notes,voice,root,beat}=m.piece
  const n=notes[k],fest=voice==='fest',soft=voice==='low'
  const bass=root+[[-12,-17,-8,-15],[-12,-5,-10,-5],[-12,-15,-17,-20],[-12,-19,-17,-12]][season][k>>3]
  if(n!=null){
    const tone=root+n+(soft?-12:0),hz=293.665*2**(tone/12)
    if(voice==='flute'){
      m.sound(hz*.996,.01,1.68,.128,'sine',m.score,hz*1.009)
      m.sound(hz*2,.03,.8,.018,'sine',m.score,hz*2.012)
    }else if(voice==='chime'){
      m.sound(hz,0,3.3,.108,'sine',m.score)
      m.sound(hz*2.71,0,1.82,.033,'sine',m.score)
      m.sound(hz*1.004,.06,2.3,.046,'sine',m.score)
    }else if(voice==='bow'){
      m.sound(hz*.983,0,1.71,.092,'triangle',m.score,hz)
      m.sound(hz,.016,1.57,.054,'sine',m.score,hz*1.012)
      if(k%3===0)m.pluck(tone-12,.21,2,.091)
    }else{
      m.pluck(tone,0,soft?2.63:1.32,soft?.177:.156)
      if(fest||k%4===0)m.pluck(tone+(fest?12:7),.096,.63,.061)
    }
    if(round%2&&k%4===2)m.pluck(tone-12,beat*.00051,1.31,.086)
  }
  if(k%8===0)m.pluck(bass,0,4.12,.172)
  if(k%8===4)m.pluck(bass+7,.017,2.3,.107)
  if(fest){
    if(k%4===0||k%8===6)m.sound(140,0,.27,.158,'sine',m.score,56)
    if(k%8===2)for(const f of [587,883,1572])m.sound(f,.024,.94,.04,'sine',m.score)
  }
  if(k===11&&season!==3&&m.options.ambience)for(let j=0;j<3;j++)
    m.sound(1860+j*96,.171*j,.134,.033,'sine',m.sfx,2840)
  const wind=({rain:.76,shower:.76,blizzard:.76,squall:.72,typhoon:.94,breeze:.39,seaMist:.28,
    sandstorm:.92,dust:.52,heatwave:.29,springRain:.55})[town.weather]??.203
  m.wind.gain.setTargetAtTime(wind,m.ctx.currentTime,.59)
  m.pos++
  m.next=now+beat*(k%2?.967:1.033)+(k===31?(fest?880:2560):0)
}
