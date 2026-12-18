import silk from './valley-map.png'
import {villages,plot,balance} from './atlas.js'
import {MAPS} from './world.js'
import {esc,num,btn,ib} from './interface.js'
import {icon} from './icons.js'
import {regionArt} from './atlasArt.js'
import {COAST,DESERT} from './regions.js'

// Coordinates on the painted silk. Each border is the actual clickable shape.
// Neighbours share a stroke, traversed in the opposite direction.
const edge={
  western:'M0 355 C76 370 98 327 160 379 Q198 407 237 384',
  bridge:'M237 384 C354 366 322 457 395 470 Q453 479 470 516',
  marsh:'M470 516 C491 557 594 560 616 614',
  basin:'M602 360 C658 393 613 421 688 450 Q705 501 641 527',
  pass:'M963 352 Q914 387 966 406 Q987 428 942 455',
  coast:'M942 455 Q1033 433 1101 455 Q1169 477 1246 443',
  ridge:'M1355 279 Q1348 344 1390 358 Q1407 399 1349 430',
  pier:'M1246 443 Q1304 410 1349 430',
  hill:'M0 684 Q106 625 180 686 Q212 723 280 707'
}
const outline=[
  'M602 360 Q676 344 715 345 Q785 278 901 332 L963 352 @pass C896 498 902 562 641 527 ~basin Z',
  'M0 355 @western @bridge @marsh Q546 640 356 673 L280 707 ~hill Z',
  'M237 384 Q297 261 428 298 Q555 266 602 360 @basin Q758 561 616 614 ~marsh ~bridge Z',
  'M963 352 Q1024 244 1110 228 Q1195 190 1246 275 Q1311 230 1355 279 @ridge ~pier ~coast ~pass Z',
  'M1355 279 Q1478 309 1540 216 Q1612 170 1672 166 V514 Q1589 525 1519 485 Q1438 485 1349 430 ~ridge Z',
  'M942 455 @coast @pier Q1475 484 1364 561 Q1232 626 1081 576 Q870 589 858 542 Q933 498 942 455 Z',
  'M0 684 @hill C430 648 508 789 649 785 Q763 803 836 890 L685 941 H0 Z',
  'M0 355 V224 Q66 160 142 179 Q245 158 239 288 Q263 335 237 384 ~western Z',
  'M1672 570 V914 Q1543 891 1389 889 C1240 868 1236 787 1132 763 Q1122 712 1288 704 Q1390 695 1456 655 Q1511 620 1587 649 Z',
  'M747 724 Q743 646 849 632 Q895 548 992 603 Q1102 585 1150 657 Q1193 689 1107 731 Q1044 783 940 765 Q775 796 747 724 Z',
  'M272 194 Q306 112 410 127 Q473 53 574 95 Q677 77 696 170 Q721 227 594 257 Q538 279 388 253 Q251 259 272 194 Z'
]
// Reverse quadratic and cubic segments without changing their curvature.
function trace(_,dir,key){
  const parts=edge[key].match(/[MQC][^MQC]+/g)
  if(dir==='@')return parts.slice(1).join(' ')
  return parts.slice(1).map((s,i)=>{
    const a=parts[i].slice(1).trim().split(' ').slice(-2)
    const v=s.slice(1).trim().split(' ')
    const ctrl=s[0]==='C'?[...v.slice(2,4),...v.slice(0,2)]:v.slice(0,2)
    return s[0]+[...ctrl,...a].join(' ')
  }).reverse().join(' ')
}
const shapes=outline.map(d=>d.replace(/([@~])(\w+)/g,trace))
const positions=[[827,465,840,311],[257,628,284,507],[538,504,518,387],[1111,425,1142,236],[1536,410,1500,327],[1269,531,1322,488],[450,843,474,767],[128,252,204,240],[1490,815,1447,735],[952,724,1056,674],[475,226,590,166]]
const land='M128 252 C115 349 253 305 201 406 S121 519 174 548 S263 570 257 628 Q367 612 339 597 C325 577 451 569 441 552 S394 527 470 512 Q512 495 538 504 T634 495 Q767 475 827 465 C905 469 964 423 1026 448 Q1060 458 1111 425 Q1170 456 1240 442 T1390 434 Q1451 440 1536 410 M1111 425 Q1082 485 1171 508 L1269 531'
const water='M257 628 C201 767 343 702 450 843 Q619 790 538 504 M450 843 Q878 619 1190 780 Q1353 841 1490 815 M1490 815 Q1551 562 1269 531 Q1083 647 827 465'
export function atlas(g){
  const t=g.town
  const places=villages.map((_,i)=>{
    const p=plot(t,i)
    const owned=p.state&&!p.reclaim
    const action=p.current?'close':(owned?'travel ':'buy ')+i
    const locked=!p.current&&!owned&&(t.s.ended||balance(t)<p.cost)
    const info=p.current?(p.reclaim?'此地已散村':'此地'):owned?'前往 · '+p.state.people.length+' 人':
      t.s.ended?'请先返回有人居住的村庄':locked?'尚缺 '+num(p.cost-balance(t))+' 文':
      p.reclaim?(p.cost?'重购 '+num(p.cost)+' 文':'免费重建'):p.cost?'置地 '+num(p.cost)+' 文':p.region?'免费解锁':'开辟新村'
    return {...p,action,locked,info}
  })
  const names=places.map(({name,action,current,state,info,locked,region,cost,reclaim},i)=>{
    const [,,x,y]=positions[i],label=esc(name)
    const seal=region?`<small class="region-seal">${region.kind}${!state&&!locked&&!cost?' · 免费':''}</small>`:''
    return `<button class="map-name${current?' here':state&&!reclaim?' owned':''}" style="left:${100*x/1672}%;top:${100*y/941}%" data-region="${i}" data-act="${action}" aria-disabled="${locked}" aria-label="${region?region.kind+' · ':''}${label} · ${info}"><span>${label}</span>${seal}${reclaim?'<em>待重建</em>':current?'<em>此地</em>':''}</button>`
  }).join('')
  const paths=places.map(({action,locked},i)=>`<path class="map-hit" data-region="${i}" data-act="${action}" aria-disabled="${locked}" d="${shapes[i]}"/>`).join('')
  const notes=places.map(({name,map,state,info,locked,cost},i)=>`<div hidden class="map-legend" data-preview="${i}"><canvas width="160" height="160" data-village="${i}"></canvas><div><strong>${esc(name)}</strong> · ${MAPS[map][0]}<p>${locked?'地价 '+num(cost)+' 文':MAPS[map][2]}</p></div><b>${info}</b></div>`).join('')
  return `<div class="map-pan"><div class="map-sheet">${names}
    <svg class="map-silk" viewBox="0 0 1672 941" preserveAspectRatio="none" aria-hidden="true">
      <defs><clipPath id="mapClip"><path id="mapCut"/></clipPath></defs>
      <g id="river-country">
        <image width="1672" height="941" preserveAspectRatio="none"/>
        <image x="730" y="570" width="450" height="205" data-wash="${COAST}"/>
        <image x="254" y="78" width="450" height="205" data-wash="${DESERT}"/>
        <g class="map-roads" fill="none" stroke-linecap="round">
          <path d="${land}" stroke="#805433" stroke-width="5" opacity=".44"/>
          <path d="${land}" stroke="#ffe4a0" stroke-width="2.6"/>
          <path d="${water}" stroke="#735539" stroke-width="2.5" stroke-dasharray="2 10" opacity=".7"/>
          <path d="M128 252Q217 100 341 208Q395 246 475 226" stroke="#8d4f21" stroke-width="3.2" stroke-dasharray="6 8" opacity=".71"/>
          <path d="M952 724Q821 722 828 608T827 465 M952 724Q1090 731 1269 531" stroke="#256861" stroke-width="2.8" stroke-dasharray="2 10" opacity=".84"/>
        </g>
      </g>
      <g class="map-lift"><use href="#river-country" clip-path="url(#mapClip)"/><use href="#mapCut" fill="#fff4c024" stroke="#754e2a" stroke-width="6"/><use href="#mapCut" fill="none" stroke="#ffefb0" stroke-width="3.7"/></g>
      ${positions.map(([x,y],i)=>`<g class="map-point" transform="translate(${x} ${y})"><circle r="10" fill="#ffe6ae" stroke="#614127" stroke-width="1.8"/><circle r="5.7" fill="${places[i].current?'#aa3320':'#20554e'}"/></g>`).join('')}
      ${paths}
    </svg></div></div>
    <div class="map-sign"><h2>栖川全境</h2><i>舆图</i></div>
    <div class="map-money">${icon('coin')}全境 ${num(balance(t))} 文 ${ib('close','close','关闭  Esc','map-x')}</div>
    <div class="map-legends" aria-live="polite">${notes}</div>
    ${btn('open map',icon('back')+' 本村舆图','map-return')}`
}

export function mountAtlas(el){
  const pan=el.querySelector('.map-pan'),sheet=pan.firstElementChild
  sheet.querySelector('image').setAttribute('href',silk)
  for(const layer of sheet.querySelectorAll('[data-wash]'))layer.setAttribute('href',regionArt(+layer.dataset.wash))
  const here=sheet.querySelector('.here')
  pan.scrollLeft=here.offsetLeft-pan.clientWidth/2
  const cut=sheet.querySelector('#mapCut'),names=sheet.querySelectorAll('.map-name')
  const notes=el.querySelectorAll('.map-legend')
  let shown=null
  function highlight(node){
    const id=node?.closest('[data-region]')?.dataset.region??null
    if(id===shown)return
    if(shown!=null){notes[shown].hidden=true;names[shown].classList.remove('lit')}
    shown=id
    sheet.classList.toggle('lit',id!=null)
    if(id==null)return
    cut.setAttribute('d',shapes[id])
    names[id].classList.add('lit')
    notes[id].hidden=false
  }
  sheet.onpointerover=sheet.onfocusin=e=>highlight(e.target)
  sheet.onpointerleave=e=>{if(e.pointerType!=='touch')highlight(null)}
  sheet.onfocusout=()=>highlight(null)
  sheet.onclick=e=>{
    const region=e.target.closest('[data-region]')
    if(!region)return
    if(region.getAttribute('aria-disabled')==='true'||(e.detail>0&&(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents)&&region.dataset.region!==sheet.dataset.chosen)){
      e.stopPropagation()
      highlight(region)
      sheet.dataset.chosen=region.dataset.region
    }
  }
}
