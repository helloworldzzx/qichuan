// The same limit is shared by all workshops in a village. Purchases, taxes,
// manual clearing and rewards are not production and can pass the limit.
export function reached(s,products){
  return products&&Object.keys(products).every(k=>s.stock[k]+1e-7>=s.limits[k])
}

// Reserve only the remaining net output. Some workshops (kitchen, livestock)
// consume and produce the same good. Gathering can yield two independent goods.
export function fitBatch(v,stock,limits,free){
  let fraction=0,limited=false
  for(const key in v.out){
    if(limits[key]==null){fraction=1;continue}
    limited=true
    const room=Math.max(0,limits[key]-stock[key])
    const net=v.out[key]-(free?0:v.input[key]||0)
    fraction=Math.max(fraction,room<1e-7?0:net>room?room/net:1)
  }
  if(!limited)return true
  if(fraction<1)for(const key in v.input)v.input[key]*=fraction
  for(const key in v.out){
    const input=free?0:v.input[key]||0
    v.out[key]=Math.min(v.out[key]*fraction,Math.max(0,(limits[key]??Infinity)-stock[key]+input))
  }
  return fraction>0
}
