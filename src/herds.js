// Keep 'sheep' as the persistent count so farms from the first release load as-is.
// Kind indices 0 and 1 are also used by the original toolbar shortcuts.
export const STOCK={
  sheep:  {name:'羊',unit:'只',young:'羊羔',price:15,days:8, meat:6, feed:.25,yield:1.35,produce:'羊奶',density:2},
  pig:    {name:'猪',unit:'头',young:'猪崽',price:15,days:8, meat:6, feed:.25,yield:0,produce:'猪肉',density:2},
  chicken:{name:'鸡',unit:'只',young:'雏鸡',price:5,days:4, meat:2, feed:.08,yield:.38,produce:'鸡蛋',density:4},
  duck:   {name:'鸭',unit:'只',young:'雏鸭',price:7,days:5, meat:3, feed:.1,yield:.48,produce:'鸭蛋',density:3},
  goose:  {name:'鹅',unit:'只',young:'雏鹅',price:10,days:6,meat:4, feed:.16,yield:.68,produce:'鹅蛋',density:2},
  cow:    {name:'牛',unit:'头',young:'牛犊',price:32,days:13,meat:12,feed:.48,yield:2.46,produce:'牛奶',density:1}
}
export const species=Object.keys(STOCK)
export const stockOf=b=>STOCK[b.animal||'sheep']
export const {price:SHEEP_PRICE,days:BREED_DAYS,meat:MEAT}=STOCK.sheep
export const penSize=b=>Math.max(b.animal==='cow'?3:4,stockOf(b).density*b.w*b.d)
export const dailyFeed=b=>stockOf(b).feed*b.sheep
export const dailyYield=b=>stockOf(b).yield*Math.min(b.sheep,b.w*b.d*Math.max(1,stockOf(b).density/2))
export const salePrice=b=>Math.floor(stockOf(b).price*.5)
export function initHerd(b,legacy=false){
  b.animal??='sheep'
  b.sheep??=legacy&&!b.left?b.w*b.d:0
  b.keep??=Math.max(2,b.w*b.d)
  b.bredDays??=0
}

export function breed(t,b){
  if(b.sheep<2||b.sheep>=penSize(b))return
  const a=stockOf(b)
  if(++b.bredDays<a.days)return
  b.bredDays=0
  const born=Math.min(Math.floor(b.sheep/2),penSize(b)-b.sheep)
  b.sheep+=born
  t.log('养殖场添了 '+born+' '+a.unit+a.young+'。'+(b.sheep>b.keep?'超过留养上限，粮仓有空位时自动屠宰。':''),'good',false)
}
export function trimHerd(t,b){
  const a=stockOf(b)
  const room=Math.floor((t.capacity('food')-t.s.stock.food+1e-7)/a.meat)
  const n=Math.min(room,b.sheep-b.keep)
  if(n<1)return false
  b.sheep-=n
  t.gain('food',a.meat*n,b)
  t.log('屠宰余'+a.name+' '+n+' '+a.unit+'，肉食入仓 '+a.meat*n+' 担。','good',false)
  return true
}
export function manageHerd(t,b,action,amount){
  if(b?.type!=='ranch'||b.left||t.s.ended)return false
  const a=stockOf(b)
  if(action==='animal'){
    if(b.sheep||!Number.isInteger(amount)||!species[amount])return false
    b.animal=species[amount]
    b.keep=Math.min(b.keep,penSize(b))
    b.bredDays=0
  }else if(action==='buySheep'){
    if(![1,2].includes(amount)||b.sheep+amount>penSize(b))return false
    const price={coin:a.price*amount}
    if(!t.afford(price))return false
    t.pay(price)
    b.sheep+=amount
    t.log('购入 '+amount+' '+a.unit+a.name+'，现有 '+b.sheep+' '+a.unit+'。','good')
  }else if(action==='sellAnimal'){
    if(!b.sheep)return false
    b.sheep--
    if(b.sheep<2)b.bredDays=0
    if(!t.free)t.gain('coin',salePrice(b))
    t.log('售出一'+a.unit+a.name+(t.free?'':'，得 '+salePrice(b)+' 文')+'。','good')
  }else if(action==='keepSheep'){
    if(![-1,1].includes(amount)||b.keep+amount<2||b.keep+amount>penSize(b))return false
    b.keep+=amount
  }else if(action==='slaughter'){
    if(!trimHerd(t,b))return false
  }else return false
  t.refresh()
  return true
}
