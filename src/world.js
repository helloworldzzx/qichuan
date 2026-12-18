import {COAST,DESERT,expansions} from './regions.js'
// Terrain and simulation share a one-unit survey grid. The river is continuous between cells.
export const SIZE = 80
export const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => {
  const f = clamp((x - a) / (b - a))
  return f * f * (3 - 2 * f)
}
export const idx = (x, z) => x + z * SIZE
export const inside = (x, z) => x >= 0 && z >= 0 && x < SIZE && z < SIZE
export const around = [[1, 0], [0, 1], [-1, 0], [0, -1]]
export function hash(x, z, seed = 0) {
  let n = Math.imul(x, 0x1f1f1f1f) ^ Math.imul(z, 0x3d7d9ba7) ^ Math.imul(seed, 0xab671fc5)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
// Same first two samples locate a tree or rock for rendering and walking.
export function cellRandom(seed,x,z){
  let n=(hash(x,z,seed+112)*2147483647)|0
  return ()=>{n=Math.imul(1664525,n)+1013904223|0;return (n>>>0)/4294967296}
}
export function rand(seed) {
  let s = seed | 0
  return () => {
    s = s + 0x6D2B79F5 | 0
    let t = Math.imul(s ^ s >>> 15, 1 | s)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
export function noise(x, z, seed = 0) {
  let ix = Math.floor(x), iz = Math.floor(z)
  let u = smooth(0, 1, x - ix), v = smooth(0, 1, z - iz)
  return mix(mix(hash(ix, iz, seed), hash(ix + 1, iz, seed), u),
    mix(hash(ix, iz + 1, seed), hash(ix + 1, iz + 1, seed), u), v)
}
export function bounds(b) {
  return { x: b.x + b.w / 2, z: b.z + b.d / 2 }
}
export function distance(a, b) {
  return Math.hypot(Math.max(0, a.x - b.x - b.w, b.x - a.x - a.w),
    Math.max(0, a.z - b.z - b.d, b.z - a.z - a.d))
}
export function cells(b, fn) {
  for (let z = b.z; z < b.z + b.d; z++)
    for (let x = b.x; x < b.x + b.w; x++) fn(x, z, idx(x, z))
}
export function rim(b, fn) {
  for (let x = b.x; x < b.x + b.w; x++) {
    if (b.z > 0) fn(x, b.z - 1, idx(x, b.z - 1))
    if (b.z + b.d < SIZE) fn(x, b.z + b.d, idx(x, b.z + b.d))
  }
  for (let z = b.z; z < b.z + b.d; z++) {
    if (b.x > 0) fn(b.x - 1, z, idx(b.x - 1, z))
    if (b.x + b.w < SIZE) fn(b.x + b.w, z, idx(b.x + b.w, z))
  }
}
export function line(a, b, vertical = false) {
  let {x, z} = a
  const result = [{x, z}]
  while (x !== b.x || z !== b.z) {
    if ((vertical && z !== b.z) || x === b.x) z += Math.sign(b.z - z)
    else x += Math.sign(b.x - x)
    result.push({x, z})
  }
  return result
}

export const MAPS = [
  ['烟柳汀', '河湾环抱沃土，林木与水产丰足。', '稻田产量 +15%'],
  ['青屏岭', '峰峦间多露岩，开凿山石最为便利。', '石料产量 +35%'],
  ['双溪浦', '双溪隔岸相望，以桥连村，凭舟通商。', '渔获和卖价 +20%'],
  ...expansions.map(r=>[r.terrain,r.description,r.bonus])
]
// Keep the shore and the shoals tied to the same generated ellipses.
function pondShapes(w){
  if(w.coast)return [[16,46,4.9,.92,1.29]]
  if(w.desert)return [[34.4,24,6.6,1.14,.89],[49,58,6.9,.86,1.26],[14,62,3.5,1,.8]]
  if(!w.varied)return [[42,14,3.2,.81,1.17]]
  const b=hash(w.seed,82)
  return [[42+26*hash(w.seed,41),10+53*hash(w.seed,93),2+5*b,.55+b,1]]
}
export const pondEdge=(p,x,z)=>Math.hypot((x-p[0])*p[3],(z-p[1])*p[4])-p[2]
export class Valley {
  constructor(seed = 318, type = 0, legacy=false,varied=true) {
    this.legacy=legacy
    this.varied=varied&&!legacy
    this.seed = seed
    this.type = type
    this.phase = hash(seed, 8) * 6.28
    this.coast=type===COAST
    this.desert=type===DESERT
    this.ponds=pondShapes(this)
    this.land = []
    this.initial = []
    for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
      const u = x + .5, v = z + .5, water = this.bank(u, v), h = this.rock(u, v)
      const ground = water < 0 ? 'water' : h > .05 ? 'hill' : 'grass'
      const forest = noise(u / 5, v / 5, seed + 2) * .67 + noise(u / 11, v / 11, seed + 1) * .33
      const clearing = Math.hypot((u - 22) / 8.6, (v - 24.5) / 6.3)
      const p = hash(x, z, seed + 5)
      let density = (.12 + smooth(.32, .8, forest) * .75) * (.08 + .92 * smooth(.7, 1.32, clearing))
      if(this.coast)density*=.32+.49*smooth(1.6,6,water)
      if(this.desert)density*=.094+1.11*smooth(7,1.2,water)
      const ore = noise(u / 3.2, v / 3.2, seed + 14) * .65 + p * .35
      let res = ''
      if (ground === 'grass' && water > .08) {
        if ((ore > (type === 1 ? .715 : this.desert?.755:.8) && clearing > 1) || (x === 13 && z === 24) || (x === 14 && z === 23)) res = 'stone'
        else if (p < density || (x === 26 && z === 23)) res = 'wood'
        if((this.coast||this.desert)&&clearing<.78)res=''
      }
      const soil=noise(x/6,z/6,seed+4)
      const fertility=this.desert?clamp(.42+.28*soil+.43*smooth(10,1,water),.45,1):
        this.coast?clamp(.51+.33*soil+.21*smooth(.4,3,water)*smooth(14,4,water),.52,1):
        clamp(.51 + .35 * soil + .24 * (1 - smooth(0, 6, water)) + (type === 0 ? .08 : 0), .55, 1)
      this.land.push({ x, z, ground, water, fertility, forest, h })
      this.initial.push(res)
    }
  }
  // East of this line lies the open sea. A set of deep inlets, offshore
  // islands and a tidal creek leave room for docks, fisheries and bridges.
  coastline(z){
    const v=z-25
    return 30.15+.365*v+2.7*Math.sin(v*.206)+
      (2.7*Math.sin(z*.134+this.phase)+2*Math.cos(z*.37+this.phase))*smooth(3,16,Math.abs(v))
  }
  stream(z) {
    if(this.coast)return this.coastline(z)+3.8
    if(this.desert)return 34.6+.32*(z-25)+3.6*Math.sin((z-25)*.156)+1.23*Math.sin(z*.285+this.phase)
    const drift=this.varied?(hash(this.seed,92)-.5)*26*smooth(39,65,z)+(hash(this.seed,27)-.5)*23*smooth(17,0,z):0
    return 31.55+drift - 15.4 * smooth(24, 39, z) + 1.32 * Math.sin((z - 25.5) * .24)
      + 5.7 * smooth(32, 50, z) * Math.sin(z * .21 + this.phase)
      + 5.4 * smooth(18, 0, z) * Math.sin(z * .24 + this.phase)
  }
  width(z) {
    return 1.97 + .33 * Math.sin(.56 * z - .5) + .13 * Math.cos(z * .91) + .8 * smooth(39, 51, z)
  }
  bank(x, z) {
    if(this.coast){
      const jitter=.77*(noise(x*.64,z*.64,this.seed+95)-.5)
      const coast=this.coastline(z)-x
      const island=Math.max(
        9.1-Math.hypot((x-54)*.83,(z-18)*1.12),
        6.4-Math.hypot(x-68,(z-42)*.65),
        3.3-Math.hypot(x-42,z-10),2.8-Math.hypot(x-73,z-12),
        4.7-Math.hypot((x-67)*.73,z-69))
      const creek=Math.abs(z-46-3.25*Math.sin(x*.171+this.phase)-.085*x)-1.67
      const lagoon=pondEdge(this.ponds[0],x,z)
      return Math.max(Math.min(coast,creek,lagoon),island+1.65*(noise(x*.24,z*.24,this.seed)-.5))+jitter
    }
    if(this.desert){
      // A spring and a chain of pools in a narrow wadi. Neither the visual
      // shore nor the navigable water runs on past the last pool.
      const spring=pondEdge(this.ponds[0],x,z)
      const oasis=pondEdge(this.ponds[1],x,z)
      const pond=pondEdge(this.ponds[2],x,z)
      const wadi=Math.max(Math.abs(x-this.stream(z))-1.18-.23*Math.cos(z*.42),13-z,z-65)
      return Math.min(spring,oasis,pond,wadi)+.81*(noise(x*.395,z*.395,this.seed)-.5)
    }
    const r = this.stream(z)
    const slope = (this.stream(z + 1) - this.stream(z - 1)) * .5
    let v = Math.abs(x - r) / Math.hypot(1, slope) - this.width(z)
    if(this.varied){
      const a=hash(this.seed,41),b=hash(this.seed,82),c=hash(this.seed,93)
      const pool=pondEdge(this.ponds[0],x,z)
      const fork=Math.abs(z-42-23*b-5*Math.sin(x*.12+this.phase))-1.25
      if(a>.54)v=Math.min(v,Math.max(fork,35+30*c-x))
      const basin=Math.min(Math.hypot(x-63,z-24),Math.hypot(x-34,z-63),Math.hypot(x-63,z-63))
      return Math.max(6-basin,Math.min(v,Math.max(pool,17-Math.hypot(x-24,z-25))))+.38*(noise(x*.89,z*.89,this.seed)-.5)
    }
    if (this.type === 2) v = Math.min(v, Math.abs(x - 8 - 3 * Math.cos(z * .22 + this.phase)) - 1.5)
    const lake=pondEdge(this.ponds[0],x,z)
    // Cross-valley waterways leave four generous settlement basins.
    const cross=this.legacy?59:48
    v=Math.min(v,Math.abs(z-cross-1.9*Math.sin(x*.185+this.phase))-1.45,
      Math.abs(x-cross-1.7*Math.cos(z*.194+this.phase))-1.46)
    return Math.min(lake, v) + .38 * (noise(x * .89, z * .89, this.seed) - .5)
  }
  rock(x, z) {
    if(this.coast||this.desert){
      const edge=Math.min(x,SIZE-x,z,SIZE-z),bank=this.bank(x,z)
      if(bank<.55)return 0
      const clear=smooth(10.2,16.7,Math.hypot(x-22,(z-24)*1.14))
      const inland=smooth(.55,4.4,bank)
      const n=noise(.085*x,.085*z,this.seed+19)
      if(this.desert){
        const wind=x*.23+z*.13+1.6*Math.sin(.146*z+this.phase)+.7*Math.cos(x*.21+z*.17)
        const ridge=1-Math.abs(Math.sin(wind*.56))
        const dune=Math.max(0,ridge-.51)*(.98+5.8*n)
        const rock=Math.max(0,n-.735)*14
        return clear*inland*(smooth(7,13,bank)*(dune+rock)+smooth(5,-5,edge)*(.77+2*n))
      }
      const cliff=Math.max(0,n+.18*noise(x*.38,z*.38,this.seed)-.711)*7.8
      return clear*inland*(cliff+smooth(6,-6,edge)*(.87+2.9*n))
    }
    if (x >= 33 && x <= 38 && z >= 21 && z <= 29) return 0
    const edge=this.legacy&&x<=56&&z<=56?56:SIZE
    const border = Math.min(x, edge - x, z, edge - z)
    const far = smooth(4, -12, border)
    const core = smooth(11, 16, Math.hypot(x - 23, (z - 25) * 1.28))
    let n = noise(x * .091, z * .091, this.seed + 19) * .79 + noise(x * .24, z * .24, this.seed) * .21
    let h = Math.max(0, n - (this.type === 1 ? .52 : .64) + .25 * smooth(9, -1, border)) * 12
    h += far * (4 + n * 10)
    if(!this.legacy){
      const basin=Math.min(Math.hypot(x-63,z-24),Math.hypot(x-34,z-63),Math.hypot(x-63,z-63))
      h*=smooth(10,15,basin)
    }
    const ridge=smooth(0,-8,border)*(3+8*n)
    const base=Math.max(0,core*h*smooth(0,2.8,this.bank(x,z))-.85)
    return Math.max(ridge,base*smooth(0,2,base)*.72)
  }
  get(x, z) { return inside(x, z) ? this.land[idx(x, z)] : null }
}
