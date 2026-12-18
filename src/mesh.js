import * as T from 'three'
import {rand,clamp,mix} from './world.js'
const {sin,cos,PI}=Math
export const TAU=PI*2
export const lin=Array.from({length:256},(_,i)=>T.ColorManagement.toWorkingColorSpace(new T.Color(i/255,i/255,i/255),T.SRGBColorSpace).r)
export const shift=(c,f)=>((Math.min(255,(c>>16)*f)|0)<<16)+((Math.min(255,((c>>8)&255)*f)|0)<<8)+(Math.min(255,(c&255)*f)|0)
export const blend=(a,b,t)=>((mix(a>>16,b>>16,t)|0)<<16)+((mix((a>>8)&255,(b>>8)&255,t)|0)<<8)+(mix(a&255,b&255,t)|0)
export const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const times3=(a,f)=>[a[0]*f,a[1]*f,a[2]*f]
export const unit=a=>times3(a,1/(Math.hypot(...a)||1))
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
const ICO=new T.IcosahedronGeometry(1,0).getAttribute('position').array
export const SIGNS=['里正堂','柳溪渡','广济堂','当垆茶','织云坊','聚丰仓','四时集','商埠','栖川书院','福满堂','戏台','怡然居','栖川','食为天','凌云阁','春和堂','百货仓','政通人和','勤政爱民','清正廉明','福','迎春接福','岁','平','安','年','有','余',
  '听潮湾','鸣沙泉','栖霞别苑','暮鼓楼','摘星阁','云阙']
const icoPts=[],icoIdx=[]
for(let i=0;i<ICO.length;i+=3){
  let index=icoPts.findIndex(a=>a[0]===ICO[i]&&a[1]===ICO[i+1]&&a[2]===ICO[i+2])
  if(index<0)index=icoPts.push([ICO[i],ICO[i+1],ICO[i+2]])-1
  icoIdx.push(index)
}
export const PAINT={ tile:1,leaf:2,green:3,lawn:4,earth:5,light:6,lamp:7,petal:8,reed:9,metal:10,road:11,water:12,shine:13 }
export class Brush {
  constructor(seed=1) {
    this.pos=[]
    this.rgb=[]
    this.kinds=[]
    this.transforms=[]
    this.r=rand(seed)
    this.t=[0,0,0,1,0,1]
    this.mark=0
  }
  pick(a){return a[Math.floor(this.r()*a.length)]}
  range(lo,hi){return mix(lo,hi,this.r())}
  color(c,j=.08){return shift(c,this.range(1-j,1+j))}
  vertex(a,c,k) {
    const [x,y,z,u,v,f]=this.t
    this.pos.push(x+f*(a[0]*u+a[2]*v),y+f*a[1],z+f*(a[2]*u-a[0]*v))
    this.rgb.push(lin[c>>16&255],lin[c>>8&255],lin[c&255])
    this.kinds.push(k)
  }
  point(a) {
    const [x,y,z,u,v,f]=this.t
    return [x+f*(a[0]*u+a[2]*v),y+f*a[1],z+f*(a[2]*u-a[0]*v)]
  }
  push(x,y,z,angle=0,f=1) {
    let [a,b,c]=this.point([x,y,z])
    const t=this.t
    this.transforms.push(t)
    this.t=[a,b,c,cos(angle)*t[3]-sin(angle)*t[4],sin(angle)*t[3]+cos(angle)*t[4],f*t[5]]
    return this
  }
  pop(){this.t=this.transforms.pop()}
  tri(a,b,c,color,k=this.mark,cb=color,cc=color) {
    this.vertex(a,color,k);this.vertex(b,cb,k);this.vertex(c,cc,k)
  }
  quad(a,b,c,d,col,k=this.mark,cb=col,cc=col,cd=col) {
    this.tri(a,b,d,col,k,cb,cd)
    this.tri(b,c,d,cb,k,cc,cd)
  }
  box(x,y,z,w,h,d,color,k=this.mark,dim=.91,bottom=true) {
    const x0=x-w*.5,x1=x+w*.5,z0=z-d*.5,z1=z+d*.5,y0=y-h*.5,y1=y+h*.5
    const a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y0,z1],e=[x0,y0,z1]
    const A=[x0,y1,z0],B=[x1,y1,z0],C=[x1,y1,z1],E=[x0,y1,z1]
    const low=dim===1?color:shift(color,dim)
    this.quad(A,E,C,B,color,k)
    if(bottom)this.quad(a,b,c,e,low,k)
    this.quad(a,A,B,b,low,k,color,color,low)
    this.quad(b,B,C,c,low,k,color,color,low)
    this.quad(c,C,E,e,low,k,color,color,low)
    this.quad(e,E,A,a,low,k,color,color,low)
  }
  slab(x,y,z,w,d,color,k=this.mark) {
    this.quad([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],color,k)
  }
  post(x,y,z,r,h,color,n=8,rt=r,k=this.mark) {
    this.beam([x,y,z],[x,y+h,z],r,color,n,rt,k)
  }
  beam(a,b,r,col,n=5,rt=r,k=this.mark,caps=true) {
    const p=unit(sub(b,a)),u=unit(cross(p,Math.abs(p[1])>.94?[0,0,1]:[0,1,0])),v=cross(p,u)
    let prev=plus(a,times3(u,r)),top=plus(b,times3(u,rt))
    const bottomColor=shift(col,.93)
    for(let i=1;i<=n;i++){
      const ang=i*TAU/n,dir=plus(times3(u,cos(ang)),times3(v,sin(ang)))
      const bot=plus(a,times3(dir,r)),end=plus(b,times3(dir,rt))
      if(rt>0)this.quad(prev,bot,end,top,bottomColor,k,bottomColor,col,col)
      else this.tri(prev,bot,b,bottomColor,k,bottomColor,col)
      if(caps) {
        this.tri(a,bot,prev,bottomColor,k)
        if(rt>0)this.tri(b,top,end,col,k)
      }
      prev=bot;top=end
    }
  }
  blob(x,y,z,rx,ry,rz,c,kind=this.mark,rough=.15,dim=.78) {
    const angle=this.r()*TAU,u=cos(angle),v=sin(angle)
    const data=icoPts.map(a=>{
      const m=1+(this.r()-.5)*rough*2
      return [[x+(u*a[0]+v*a[2])*rx*m,y+a[1]*ry*m,z+(u*a[2]-v*a[0])*rz*m],shift(c,mix(dim,1.07,.5+.5*a[1]))]
    })
    for(let i=0;i<icoIdx.length;i+=3){
      const [a,c1]=data[icoIdx[i]], [b,c2]=data[icoIdx[i+1]], [d,c3]=data[icoIdx[i+2]]
      this.tri(a,b,d,c1,kind,c2,c3)
    }
  }
  fan(x,y,z,rx,rz,color,k=this.mark,n=16) {
    for(let i=0;i<n;i++){
      const a=i*TAU/n,b=(i+1)*TAU/n
      this.tri([x,y,z],[x+rx*sin(a),y,z+rz*cos(a)],[x+rx*sin(b),y,z+rz*cos(b)],color,k)
    }
  }
  geo() {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    g.setAttribute('kind',new T.Float32BufferAttribute(this.kinds,1))
    g.userData={lights:this.lights||[],chimney:this.chimney}
    if(this.labels) {
      const uvs=new Float32Array(this.kinds.length*2)
      for(const [i,label] of this.labels) {
        const row=Math.max(0,SIGNS.indexOf(label)),n=SIGNS.length
        const y=1-(row+.94)/n,h=.88/n
        const l=label?.length===1?.378:0,r=1-l
        uvs.set([l,y,r,y,l,y+h,r,y,r,y+h,l,y+h],i*2)
      }
      g.setAttribute('uv',new T.BufferAttribute(uvs,2))
    }
    g.computeVertexNormals()
    if(this.pos.length)g.computeBoundingSphere()
    return g
  }
  mesh(mat,cast=true,receive=true) {
    const m=new T.Mesh(this.geo(),mat)
    m.castShadow=cast
    m.receiveShadow=receive
    return m
  }
}

// Smooth the surface normals of ellipsoids without rounding the surrounding trim.
export function oval(m,x,y,z,w,h,d,c,n=9,rings=6,limit){
  const start=m.pos.length/3
  const point=(i,j)=>{
    const u=TAU*i/n,v=(limit?limit(u):PI)*j/rings
    return [x+w*sin(u)*sin(v),y+h*cos(v),z+d*cos(u)*sin(v)]
  }
  for(let i=0;i<n;i++)for(let j=0;j<rings;j++){
    const a=point(i,j),b=point(i+1,j),q=point(i+1,j+1),e=point(i,j+1)
    if(j)m.tri(a,e,b,c)
    if(j<rings-1||limit)m.tri(b,e,q,c)
  }
  ;(m.rounded??=[]).push([start,m.pos.length/3,x,y,z,w,h,d])
}
export function roundedGeometry(m){
  const g=m.geo(),p=g.attributes.position,v=g.attributes.normal
  for(const [a,b,x,y,z,w,h,d] of m.rounded||[])for(let i=a;i<b;i++){
    const nx=(p.getX(i)-x)/(w*w),ny=(p.getY(i)-y)/(h*h),nz=(p.getZ(i)-z)/(d*d)
    const k=1/(Math.hypot(nx,ny,nz)||1)
    v.setXYZ(i,nx*k,ny*k,nz*k)
  }
  return g
}
