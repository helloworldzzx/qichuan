// Solve using only displayed channel shapes. Never look at the generator's routes.
import {playRound,moveRound} from '../src/diversions.js'
export function connect(board){
  const used=new Set()
  function visit(i,entry){
    if(used.has(i)||!board[i])return
    used.add(i)
    let m=board[i]
    for(let turns=0;turns<4;turns++,m=(m<<1&15)|(m>>3)){
      if(!(m&(1<<entry)))continue
      const exit=Math.log2(m^(1<<entry))
      const spin=Array(turns).fill(i)
      if(i===15&&exit===1)return spin
      if(exit===1&&i%4===3||exit===3&&i%4===0)continue
      const next=visit(i+[-4,1,4,-1][exit],(exit+2)%4)
      if(next)return spin.concat(next)
    }
    used.delete(i)
  }
  return visit(0,3)
}
function weigh({bags,goal}){
  for(let a=0;a<6;a++)for(let b=a+1;b<7;b++)for(let c=b+1;c<8;c++)
    if(bags[a]+bags[b]+bags[c]===goal)return [a,b,c]
  throw Error('无可用组合')
}
export function solution(q){
  const r=playRound(q)
  if(q.kind===0)return connect(r.board)
  if(q.kind===1)return Array.from({length:12},(_,i)=>i).sort((a,b)=>r.board[a]-r.board[b])
  const test=structuredClone(q)
  for(let k=0;k<3;k++)for(const i of weigh(playRound(test).scale))moveRound(test,i)
  return test.moves
}
