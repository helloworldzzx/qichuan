// Keep the installer on the same single-character mark as the desktop app.
import {mkdir,writeFile} from 'node:fs/promises'
import {start} from './browser.mjs'
import {seal} from './seal.mjs'

const w=328,h=628
const artwork=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 328 628">
  <rect width="328" height="628" fill="#fff5e5"/>
  <g transform="translate(84,234) scale(.625)">${seal()}</g>
</svg>`

// Windows BITMAPINFOHEADER, bottom-up BGR rows padded to four bytes.
function bitmap(rgba){
  const stride=Math.ceil(w*3/4)*4,bytes=h*stride,out=Buffer.alloc(54+bytes)
  out.write('BM')
  out.writeUInt32LE(out.length,2)
  out.writeUInt32LE(54,10)
  out.writeUInt32LE(40,14)
  out.writeInt32LE(w,18)
  out.writeInt32LE(h,22)
  out.writeUInt16LE(1,26)
  out.writeUInt16LE(24,28)
  out.writeUInt32LE(bytes,34)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const src=((h-1-y)*w+x)*4,dst=54+y*stride+x*3
    out[dst]=rgba[src+2]
    out[dst+1]=rgba[src+1]
    out[dst+2]=rgba[src]
  }
  return out
}

const {browser,page}=await start()
try{
  const data=await page.evaluate(async ({w,h,artwork})=>{
    const image=new Image()
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(artwork)
    await image.decode()
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const ctx=canvas.getContext('2d')
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(image,0,0,w,h)
    const rgba=ctx.getImageData(0,0,w,h).data
    let bytes=''
    for(let i=0;i<rgba.length;i+=32768)bytes+=String.fromCharCode(...rgba.subarray(i,i+32768))
    return {rgba:btoa(bytes),preview:canvas.toDataURL().split(',')[1]}
  },{w,h,artwork})
  await mkdir('qa',{recursive:true})
  await writeFile('qa/wizard.png',Buffer.from(data.preview,'base64'))
  await writeFile('tools/wizard.bmp',bitmap(Buffer.from(data.rgba,'base64')))
  console.log('tools/wizard.bmp',w,h)
}finally{await browser.close()}
