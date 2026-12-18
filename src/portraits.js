import * as T from 'three'
import { BOOK } from './catalog.js'
export function portraits(view) {
  const renderer=view.renderer
  const w=192,h=138
  const target=new T.WebGLRenderTarget(w,h,{samples:4,colorSpace:T.SRGBColorSpace})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,60)
  const bg=renderer.getClearColor(new T.Color()), alpha=renderer.getClearAlpha()
  const sunlight=new T.DirectionalLight(0xffedca,3.33)
  sunlight.position.set(-4,7,4)
  const fill=new T.HemisphereLight(0xeaf8ff,0xffcc9b,1.88)
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const obj=new T.Mesh(undefined,mat)
  obj.geometry.dispose()
  scene.add(obj,fill,sunlight)
  camera.position.set(5.1,6.3,9.7)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  const pixel=new Uint8Array(w*h*4)
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  canvas.width=w;canvas.height=h
  const data=ctx.createImageData(w,h)
  const point=new T.Vector3()
  const results={}
  renderer.setClearColor(0x000000,0)
  for(const [type,d] of Object.entries(BOOK)) {
    if(d.tool)continue
    const geo=obj.geometry=view.geo({type,id:2,lv:1,w:type==='bridge'?3:d.w,d:d.d,left:0},['field','orchard'].includes(type)?3:0)
    const pos=geo.attributes.position
    let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity
    for(let i=0;i<pos.count;i++) {
      point.fromBufferAttribute(pos,i).applyMatrix4(camera.matrixWorldInverse)
      x=Math.min(x,point.x);r=Math.max(r,point.x)
      y=Math.min(y,point.y);b=Math.max(b,point.y)
    }
    const cx=(x+r)/2,cy=(y+b)/2,sy=Math.max((r-x)*h/w,b-y)*.52,sx=sy*w/h
    camera.left=cx-sx;camera.right=cx+sx;camera.top=cy+sy;camera.bottom=cy-sy
    camera.updateProjectionMatrix()
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.readRenderTargetPixels(target,0,0,w,h,pixel)
    for(let i=0;i<h;i++)data.data.set(pixel.subarray((h-i-1)*w*4,(h-i)*w*4),i*w*4)
    ctx.putImageData(data,0,0)
    results[type]=canvas.toDataURL()
  }
  renderer.setRenderTarget(null)
  renderer.setClearColor(bg,alpha)
  mat.dispose();target.dispose()
  return results
}
