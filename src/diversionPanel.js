import {GOODS} from './catalog.js'
import {art} from './icons.js'
import {diversions,playRound,occasion} from './diversions.js'
import {btn,frame} from './interface.js'

const goods=['food','tea','silk','coin','herb','wine']
const prize=o=>o.reward.coin?o.reward.coin+' 文':o.reward.food+' 担粮食'
function waterTile(mask,entry){
  const wet=entry!=null
  const ends=['M30 0','M60 30','M30 60','M0 30'].filter((_,i)=>mask&(1<<i))
  if(wet&&mask&((1<<entry)-1))ends.reverse()
  const d=ends[0]+' Q30 30 '+ends[1].slice(1)
  return `<svg viewBox="0 0 60 60" aria-hidden="true">
    <path d="${d}" stroke="#785732" fill="none" stroke-width="20"/>
    <path d="${d}" stroke="#e9cda1" fill="none" stroke-width="17"/>
    <path d="${d}" stroke="${wet?'#227871':'#987850'}" fill="none" stroke-width="13"/>
    ${wet?'<path d="'+d+'" stroke="#8fdbcc" fill="none" stroke-width="3" stroke-dasharray="8 7" class="rill"/>':''}
  </svg>`
}
function bag(n){
  return `<svg aria-hidden="true" viewBox="0 0 78 76"><path d="M29 19 22 7Q34 11 42 6L55 8 48 20C68 30 72 52 64 62C55 72 25 72 15 63C5 54 11 31 29 19Z" fill="#dca457" stroke="#986132" stroke-width="2"/>
    <path d="M32 24Q9 43 19 58Q36 66 55 59Q67 46 44 24Z" fill="#f6d895"/>
    <path d="M28 21Q39 24 50 20M26 19Q40 20 51 17" stroke="#9a482c" stroke-width="3" fill="none"/>
    <text x="39" y="53" font-weight="bold" font-size="24" fill="#613923" text-anchor="middle">${n}</text></svg>`
}
function scene(q){
  const ink=q===0?['#adc1a3','#749e8d','#3e8178','#27655e']:q===1?['#d6b5a4','#a7b697','#648971','#2b665a']:['#dbbb7c','#b89663','#8e8658','#486758']
  const detail=[
    '<path d="M128 68Q164 25 182 45L197 43L237 95H207L152 87Z" fill="#477f74"/><path d="M174 49Q182 70 167 92L197 95Q181 81 185 49Z" fill="#b9e3d3"/><path d="M179 55Q184 75 177 88" stroke="#fbecd0" fill="none" stroke-width="3"/><path d="M168 96Q203 94 239 102" stroke="#f2e7cd" fill="none" stroke-width="2"/>',
    Array.from({length:3},(_,i)=>'<g transform="translate('+(123+i*54)+' '+(58+5*i)+')"><path d="M3 6V33H46V6" stroke="#563725" stroke-width="3" fill="#f1ce8f"/><path d="M-6 10L4 -3H44L54 10" fill="'+['#a33a2e','#cf8456','#a33a2e'][i]+'"/><path d="M0 32H48V46H0Z" fill="#723c26"/>'+[0,1,2].map((k)=>'<circle cx="'+(8+k*15)+'" cy="28" r="6" fill="'+['#e69b72','#ecb9b8','#cc6264'][k]+'"/>').join('')+'</g>').join(''),
    '<path d="M0 87Q158 72 318 97L345 120H0Z" fill="#ad783e"/>'+Array.from({length:20},(_,i)=>'<path transform="translate('+(i*15)+' '+(90+4*Math.sin(i*2))+')" stroke="#f5c660" stroke-width="2" d="M0 14Q0 -18 13 -11M0 8L-7 -6M4 -9l-2 -6M9 -10L8 -16M11 -9L16 -14" fill="none"/>').join('')
  ][q]
  const curve='M4 107 Q92 93 124 72 T189 55 Q221 7 262 41 T325 60 Q374 8 431 47 L499 93 V126H4Z'
  const hills=Array.from({length:4},(_,j)=>'<path d="'+curve+'" transform="translate('+[102,-72,244,-25][j]+' '+[-29,3,9,36][j]+')" fill="'+ink[j]+'"/>').join('')
  return `<svg viewBox="0 0 540 120" aria-hidden="true" preserveAspectRatio="xMidYMid slice" class="village-scroll">
    <rect width="540" height="120" fill="#e1d5ad"/>
    ${hills}<circle cx="345" cy="39" r="15" fill="#cd6b43"/>
    <path d="M0 90Q182 74 268 91Q437 107 540 73V120H0Z" fill="#9abfae"/>
    <path d="M146 119Q260 80 352 99T542 85M313 111Q361 108 407 111M242 94Q273 90 311 95" fill="none" stroke="#f6e3b5" stroke-width="2"/>
    <path d="M0 24L32 34L68 70Q90 38 112 65Q141 49 195 87L245 107L121 120H0Z" fill="#285f53"/>
    <path d="M346 97Q430 97 508 55L540 53V120H502L444 109Z" fill="#184c4b"/>
    <g fill="#144544">${[36,68,95,125,139,502,470,448,526].map((x,i)=>`<path transform="translate(${x} ${i<4?87:95})" d="M-2 0L-1 -29L-16 -27L-5 -39L-11 -37L0 ${-52-i%4*6}L12 -39L6 -39L14 -27L2 -30L2 0Z"/>`).join('')}</g>
    <g transform="translate(375 73)"><path d="M0 22V0H49V22" fill="#eed3a4"/><path d="M-10 -1Q0 -2 12 -12L32 -13Q43 -2 58 -1L52 4H-5Z" fill="#1c373c"/><path d="M5 5V19M12 5V19M18 5V19M43 5V19" stroke="#733a22" stroke-width="4"/><rect x="24" y="6" width="14" height="17" fill="#944627"/></g>
    <path d="M295 22Q302 19 309 26Q314 19 323 20M270 15Q276 13 281 18Q286 13 292 14" stroke="#37544b" stroke-width="1.5" fill="none"/>
    ${detail}
  </svg>`
}
export function invitation(t){
  const e=t.s.pending,id=e.trial?.kind??occasion(t),spec=diversions[id]
  const outcome=e.trial?playRound(e.trial):null
  return `<div class="trial-invite"><div><b>${spec.name}</b><small>${outcome?.won?'已办妥，议事后另得 '+prize(outcome)+(id===0?'，免去水患减产':''):spec.prize}</small></div>
    ${outcome?.won?'<strong>已完成</strong>':btn('trialBegin',outcome?'接着玩':'亲自上阵','goldbtn')}</div>`
}
export function diversionPanel(g){
  const practice=g.modal==='diversion',q=practice?g.practice:g.town.s.pending.trial
  const r=playRound(q),id=q.kind,spec=diversions[id]
  const nav=practice?'<div class="trial-tabs">'+diversions.map((o,i)=>btn('practice '+i,o.name,i===id?'goldbtn':'light')).join('')+'</div>':''
  let grid='',status=''
  if(id===0){
    grid='<div class="trial-pipes">'+r.board.map((p,i)=>btn('turnTile '+i,waterTile(p,r.wet.get(i)),'pipe'+(r.wet.has(i)?' wet':''),'转动第 '+(i+1)+' 格',r.won)).join('')+'</div>'
    status='已转 '+q.moves.length+' 次　水流经过 '+r.wet.size+' 格'
  }else if(id===1){
    grid='<div class="trial-cards">'+r.board.map((p,i)=>{
      const hit=r.found.has(i),show=hit||r.marked.includes(i),k=goods[p]
      const face=show?art(k)+'<span>'+GOODS[k].name+'</span>':'<i aria-hidden="true"></i>'
      return btn('turnTile '+i,face,'pair-card'+(show?' face':'')+(hit?' hit':''),show?GOODS[k].name:'翻开第 '+(i+1)+' 张牌',hit)
    }).join('')+'</div>'
    status='找齐 '+r.found.size/2+' / 6 对　翻过 '+r.turns+' 轮'
  }else{
    const diff=r.scale.goal-r.total,degrees=Math.max(-9,Math.min(9,diff*.94))
    const bar=`<div class="balance"><b>${r.total} 斤</b><svg viewBox="0 0 210 54" aria-hidden="true">
      <path d="M88 48H122L105 23Z" fill="#896037"/>
      <g transform="rotate(${degrees} 105 24)"><path d="M14 24H196" stroke="#785530" stroke-width="5"/>
      <path d="M8 21Q13 32 31 24M179 24Q195 32 202 21" stroke="#c08933" stroke-width="6" fill="none"/></g>
      <circle cx="105" cy="24" r="6" fill="#e5ab4d" stroke="#754323"/></svg><b>目标 ${r.scale.goal} 斤</b></div>`
    grid=bar+'<div class="trial-sacks">'+r.scale.bags.map((n,i)=>btn('turnTile '+i,bag(n),'sack'+(r.marked.includes(i)?' picked':''),n+' 斤',r.won||r.marked.length===3&&!r.marked.includes(i))).join('')+'</div>'
    status='称准 '+r.done+' / 3 轮　已选 '+r.marked.length+' 袋　'+(diff>0?'还差 '+diff+' 斤':diff<0?'超出 '+(-diff)+' 斤':r.marked.length===3?'分量正好':'还须选满三袋')
  }
  const result=r.won?'办妥了！'+(practice?status:'议事结束后另得 '+prize(r)+(id===0?'，水患不再减产。':'。')):status
  const back=btn(practice?'open calendar':'trialBack',practice?'回到节令':'返回议事',r.won?'goldbtn':'light')
  const reset=r.won?(practice?btn('practice '+id,'再来一局','light'):''):btn('trialReset','重新开始','light')
  const play=`<section class="trial">${nav}${scene(id)}<p>${spec.help}</p>${grid}
    <div class="trial-score ${r.won?'win':''}" role="status">${result}</div><div class="trial-buttons">${reset}${back}</div></section>`
  return frame(practice?'乡间小戏':spec.name,play,practice?'自由试玩 · 不消耗物资，也不领取奖励':spec.story)
}
