import {rand} from './world.js'

export const diversions=[
  {name:'引水入渠',story:'山雨将至，接通泉眼与塘口。',help:'点一格顺时针转动水渠。让左上角的泉水流到右下角，再从右边流出。',prize:'修渠可免本次减产，另得 18 文'},
  {name:'花市理货',story:'商队将行，帮掌柜配齐六对货物。',help:'每次翻两张，货物相同即可收好。翻错时记住位置，下次翻牌会将错牌盖回。',prize:'理货后可得 18 至 30 文'},
  {name:'义仓称粮',story:'米袋轻重各异，请为乡亲称出一份口粮。',help:'每轮恰选三袋，凑到右盘的重量。再点已选米袋可放回，称准三轮即可过关。',prize:'称准后获得粮食 24 担'}
]
export function occasion(t){
  const e=t.s.pending
  if(e?.choices.some(c=>Array.isArray(c.damage)))return 0
  return e?.kind==='refugees'||t.now.season===3||e?.title.endsWith('春社祈年')?2:1
}
export function newRound(kind,seed){
  return {kind,seed:seed>>>0,moves:[]}
}
const draw=(a,r)=>{
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(r()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
const rotate=m=>((m<<1)&15)|(m>>3)
// Each base route is a continuous path with a western inlet and eastern outlet.
const routes=[
  [0,1,5,4,8,9,10,6,7,11,15],
  [0,4,8,12,13,9,5,1,2,6,10,11,15],
  [0,1,2,3,7,6,5,9,13,14,10,11,15],
  [0,4,5,1,2,6,10,9,13,14,15],
  [0,1,5,9,8,12,13,14,10,6,7,11,15]
]
const steps=[-4,1,4,-1]
function channel(r){
  const line=routes[Math.floor(r()*routes.length)]
  const pipes=Array.from({length:16},()=>[3,6,12,9,5,10][Math.floor(r()*6)])
  for(let k=0;k<line.length;k++){
    const i=line[k]
    const a=k?steps.indexOf(line[k-1]-i):3
    const b=k===line.length-1?1:steps.indexOf(line[k+1]-i)
    pipes[i]=(1<<a)|(1<<b)
    const n=Math.floor(r()*4)
    for(let j=0;j<n;j++)pipes[i]=rotate(pipes[i])
  }
  if(pipes[0]&8)pipes[0]=rotate(rotate(pipes[0]))
  if(pipes[0]&8)pipes[0]=rotate(pipes[0])
  return pipes
}
function flow(board){
  const wet=new Map()
  if(board[0]&8)wet.set(0,3)
  for(const i of wet.keys()){
    for(let dir=0;dir<4;dir++){
      if(!(board[i]&(1<<dir))||dir===1&&i%4===3||dir===3&&i%4===0)continue
      const next=i+steps[dir]
      const entry=(dir+2)%4
      if(!wet.has(next)&&board[next]&(1<<entry))wet.set(next,entry)
    }
  }
  return wet
}
const weigh=r=>{
  const bags=draw(Array.from({length:13},(_,i)=>i+2),r).slice(0,8)
  const [a,b,c]=draw(bags.slice(),r)
  return {bags,goal:a+b+c}
}
// Save only the seed and the actions. Restoring derives the board, score and
// entitlement from the same rules as a fresh play, never from a saved reward.
export function playRound(round){
  const {kind,seed,moves}=round,r=rand(seed)
  const board=kind===0?channel(r):kind===1?draw(Array.from({length:12},(_,i)=>i%6),r):[]
  const found=new Set(),marked=[]
  let scale=kind===2?weigh(r):null,done=0,checks=0,turns=0
  for(const i of moves){
    if(kind===0){
      board[i]=rotate(board[i])
    }else if(kind===1){
      if(found.has(i))continue
      if(marked.length===2)marked.length=0
      if(marked.includes(i))continue
      marked.push(i)
      if(marked.length===2){
        turns++
        if(board[marked[0]]===board[i]){
          for(const n of marked)found.add(n)
          marked.length=0
        }
      }
    }else if(done<3){
      if(marked.includes(i))marked.splice(marked.indexOf(i),1)
      else if(marked.length<3){
        marked.push(i)
        if(marked.length===3){
          checks++
          if(total()===scale.goal){
            done++
            if(done<3){scale=weigh(r);marked.length=0}
          }
        }
      }
    }
  }
  function total(){return marked.reduce((n,i)=>n+scale.bags[i],0)}
  const wet=kind===0?flow(board):null
  const won=kind===0?wet.has(15)&&!!(board[15]&2):kind===1?found.size===12:done===3
  const reward=kind===2?{food:24}:{coin:kind===0?18:18+Math.max(0,12-Math.max(0,turns-6))}
  return {kind,board,wet,found,marked,scale,done,checks,turns,won,reward,total:scale?total():0}
}
export const validRound=q=>q&&Number.isInteger(q.kind)&&q.kind>=0&&q.kind<=2&&
  Number.isInteger(q.seed)&&q.seed>=0&&q.seed<=4294967295&&Array.isArray(q.moves)&&q.moves.length<=512&&
  q.moves.every(i=>Number.isInteger(i)&&i>=0&&i<[16,12,8][q.kind])
export const wonTrial=e=>e?.trial&&playRound(e.trial).won
export function moveRound(q,i){
  if(!Number.isInteger(i)||i<0||i>=[16,12,8][q.kind]||q.moves.length>=512)return false
  const state=playRound(q)
  if(state.won||state.found.has(i))return false
  if(q.kind===1&&state.marked.length===1&&state.marked.includes(i))return false
  if(q.kind===2&&state.marked.length===3&&!state.marked.includes(i))return false
  q.moves.push(i)
  return true
}
