import {date,monthName,dayName} from './lunisolar.js'
import {clamp} from './world.js'
import {GOODS} from './catalog.js'

const left=48,right=299,span=right-left
const fmt=n=>String(+n.toFixed(2))

function records(g,key){
  const t=g.town,s=t.s,period=g.period||'months'
  const data=(s.stats[period]||[]).filter(a=>a.day<s.day)
  data.push({day:s.day,pop:t.pop,stock:s.stock})
  return data.map(a=>{
    const d=date(a.day)
    const stamp=d.year+'年'+monthName(d)+dayName(d.day)
    const label=period==='days'?monthName(d)+dayName(d.day):period==='years'?d.year+'年':d.year+'年'+monthName(d)
    return {label,stamp,value:key==='pop'?a.pop:a.stock[key]||0}
  })
}

// A small plot owns its time window. Scale the y axis from just the visible samples.
function draw(data,first,count,color){
  const visible=data.slice(first,first+count),arr=visible.map(d=>d.value)
  const bottom=count<data.length?Math.max(0,Math.floor(Math.min(...arr)-1)):0
  const top=bottom+Math.max(2,2*Math.ceil((Math.max(...arr)-bottom)/2))
  const x=i=>count===1?(right+left)/2:left+i*span/(count-1)
  const y=v=>108-(v-bottom)*94/(top-bottom)
  const points=arr.map((v,i)=>x(i)+','+y(v)).join(' ')
  const ticks=[...new Set([0,Math.floor(count/2),count-1])]
  return `<path d="M48 10V108H299" stroke="#968359" fill="none"/>
    ${[bottom,(top+bottom)/2,top].map(n=>`<text x="42" y="${y(n)+4}" text-anchor="end">${fmt(n)}</text><path d="M48 ${y(n)}H299" stroke="#ac99517a" stroke-dasharray="4 4"/>`).join('')}
    ${ticks.map(i=>`<text x="${x(i)}" y="126" text-anchor="middle">${visible[i].label}</text>`).join('')}
    <polygon points="${x(0)},108 ${points} ${x(count-1)},108" fill="${color}" opacity=".11"/>
    <polyline points="${points}" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" fill="none"/>
    ${visible.map(({value:v,stamp},i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="${count>20?2.35:3.25}" fill="${color}"><title>${stamp} · ${fmt(v)}</title></circle>`).join('')}
    <g class="trend-probe" pointer-events="none" visibility="hidden"><path stroke="${color}" stroke-dasharray="2 2"/><circle r="4" fill="${color}" stroke="white"/><rect rx="4" width="143" height="20" fill="#233d37"/><text fill="#fff4d4" text-anchor="middle"></text></g>`
}
export function trend(g,key,color){
  const data=records(g,key),title=key==='pop'?'人口':GOODS[key].name
  return `<div class="trend-wrap"><svg class="trend" viewBox="0 0 340 136" tabindex="0" role="img" aria-label="${title}走势，滚轮缩放，左右键平移，双击还原" data-series="${key}" data-color="${color}" data-count="${data.length}" data-first="0" font-size="11" fill="#5a513a">${draw(data,0,data.length,color)}</svg><small class="trend-window"></small></div>`
}
function fraction(el,e){
  const box=el.getBoundingClientRect()
  return clamp(((e.clientX-box.left)*340/box.width-left)/span)
}
export function windowAt(first,count,total,pivot,inward){
  const shrink=n=>Math.max(Math.min(2,total),Math.floor(n*.74))
  // Follow the same sequence in both directions so that one notch in
  // and one notch out recover the full period even after rounding.
  let size=inward?shrink(count):total
  if(!inward)while(size>2&&shrink(size)>count)size=shrink(size)
  return {first:clamp(Math.round(first+(count-size)*pivot),0,total-size),count:size}
}
export function bindTrends(modal,g){
  const get=e=>e.target.closest('svg.trend')
  const update=(el,first,count)=>{
    const data=records(g,el.dataset.series)
    const start=clamp(first,0,data.length-count)
    el.dataset.first=start;el.dataset.count=count
    el.innerHTML=draw(data,start,count,el.dataset.color)
    el.classList.toggle('zoomed',count<data.length)
    el.nextElementSibling.textContent=count<data.length?(start+1)+'–'+(start+count)+' / '+data.length:''
  }
  const zoom=(el,pivot,inward)=>{
    const n=records(g,el.dataset.series).length
    const {first,count}=windowAt(+el.dataset.first,+el.dataset.count,n,pivot,inward)
    if(count===+el.dataset.count)return false
    update(el,first,count)
    return true
  }
  const reset=el=>update(el,0,records(g,el.dataset.series).length)
  let drag=null
  modal.addEventListener('wheel',e=>{
    const el=get(e)
    if(!el||!e.deltaY)return
    // Let the ledger itself scroll when this graph is already at its limit.
    if(zoom(el,fraction(el,e),e.deltaY<0)){e.preventDefault();e.stopPropagation()}
  },{passive:false})
  modal.addEventListener('dblclick',e=>{const el=get(e);if(el)reset(el)})
  modal.addEventListener('keydown',e=>{
    const el=get(e)
    if(!el)return
    if(['=','+','-'].includes(e.key))zoom(el,.5,e.key!=='-')
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')update(el,+el.dataset.first+(e.key==='ArrowRight'?1:-1),+el.dataset.count)
    else if(e.key==='0')reset(el)
    else return
    e.stopPropagation();e.preventDefault()
  })
  modal.addEventListener('pointerdown',e=>{
    const el=get(e)
    if(!el||e.button!==0||!el.classList.contains('zoomed'))return
    drag={el,origin:fraction(el,e),first:+el.dataset.first,id:e.pointerId}
    el.setPointerCapture(e.pointerId)
  })
  modal.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null})
  modal.addEventListener('pointermove',e=>{
    const el=get(e)
    if(!el)return
    const pos=fraction(el,e),count=+el.dataset.count
    if(drag?.el===el&&drag.id===e.pointerId){
      const next=drag.first+Math.round((drag.origin-pos)*(count-1))
      if(next!==+el.dataset.first)update(el,next,count)
    }
    const i=Math.round(pos*(count-1)),dot=el.querySelectorAll(':scope > circle')[i]
    if(!dot)return
    const x=dot.cx.baseVal.value,y=dot.cy.baseVal.value,bx=clamp(x,74,266),by=y>47?y-31:y+10
    const probe=el.querySelector('.trend-probe'),[line,ring,rect,caption]=probe.children
    probe.setAttribute('visibility','visible')
    line.setAttribute('d','M'+x+' 10V108')
    ring.setAttribute('cx',x);ring.setAttribute('cy',y)
    rect.setAttribute('x',bx-71.5);rect.setAttribute('y',by)
    caption.setAttribute('x',bx);caption.setAttribute('y',by+14)
    caption.textContent=dot.textContent
  })
  modal.addEventListener('pointerout',e=>{
    const el=get(e)
    if(el&&!el.contains(e.relatedTarget))el.querySelector('.trend-probe').setAttribute('visibility','hidden')
  })
}
