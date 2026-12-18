// Run from the project root with node tools/make-icon.mjs.
// Original vector artwork. No fonts, network or image files are needed.
import {mkdir,writeFile} from 'node:fs/promises'
import {start} from './browser.mjs'
import {seal} from './seal.mjs'
const sizes=[16,20,24,32,40,48,64,96,128,256]
function artwork(px){
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 256 256">${seal(px)}</svg>`
}

// A 32-bpp Windows icon uses bottom-up BGRA and a DWORD-aligned AND mask.
// Keep a PNG frame for the Explorer extra-large icon view.
function dib(size,rgba){
  const stride=Math.ceil(size/32)*4,bytes=size*size*4
  const out=Buffer.alloc(40+bytes+stride*size)
  out.writeUInt32LE(40)
  out.writeInt32LE(size,4)
  out.writeInt32LE(size*2,8)
  out.writeUInt16LE(1,12)
  out.writeUInt16LE(32,14)
  out.writeUInt32LE(bytes,20)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const src=((size-1-y)*size+x)*4,dst=40+(y*size+x)*4
    out[dst]=rgba[src+2]
    out[dst+1]=rgba[src+1]
    out[dst+2]=rgba[src]
    out[dst+3]=rgba[src+3]
    if(!rgba[src+3])out[40+bytes+y*stride+(x>>3)]|=128>>(x&7)
  }
  return out
}

function ico(frames){
  const header=Buffer.alloc(6+frames.length*16)
  header.writeUInt16LE(1,2)
  header.writeUInt16LE(frames.length,4)
  let offset=header.length
  for(const [i,frame] of frames.entries()){
    const p=6+i*16
    header[p]=header[p+1]=sizes[i]&255
    header.writeUInt16LE(1,p+4)
    header.writeUInt16LE(32,p+6)
    header.writeUInt32LE(frame.length,p+8)
    header.writeUInt32LE(offset,p+12)
    offset+=frame.length
  }
  return Buffer.concat([header,...frames])
}

const {browser,page}=await start()
try{
  const assets=[...sizes,512].map(size=>({size,svg:artwork(size)}))
  const result=await page.evaluate(async icons=>{
    const renders=[]
    for(const {size,svg} of icons){
      // Explicit coverage sampling keeps the three strokes distinct even
      // on machines where the browser disables high-quality downscaling.
      const img=new Image()
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
      await img.decode()
      const k=Math.min(16,Math.floor(1024/size)),w=size*k
      const source=document.createElement('canvas')
      source.width=source.height=w
      const hi=source.getContext('2d',{willReadFrequently:true})
      hi.drawImage(img,0,0,w,w)
      const pixels=hi.getImageData(0,0,w,w).data
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=size
      const ctx=canvas.getContext('2d'),out=ctx.createImageData(size,size)
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        let red=0,green=0,blue=0,alpha=0
        for(let j=0;j<k;j++)for(let i=0;i<k;i++){
          const src=((y*k+j)*w+x*k+i)*4,a=pixels[src+3]
          alpha+=a
          red+=pixels[src]*a
          green+=pixels[src+1]*a
          blue+=pixels[src+2]*a
        }
        if(!alpha)continue
        const index=(y*size+x)*4
        out.data[index]=red/alpha
        out.data[index+1]=green/alpha
        out.data[index+2]=blue/alpha
        out.data[index+3]=alpha/(k*k)
      }
      ctx.putImageData(out,0,0)
      renders.push(canvas)
    }
    const sheet=document.createElement('canvas')
    sheet.width=880
    sheet.height=418
    const c=sheet.getContext('2d')
    for(let y=0;y<2;y++){
      c.fillStyle=y?'#172629':'#faf3e0'
      c.fillRect(0,y*209,880,209)
      let x=25
      for(const icon of renders.slice(0,-2).reverse()){
        const n=icon.width
        c.drawImage(icon,x,92-n/2+y*209)
        c.fillStyle=y?'#e2d7b8':'#344947'
        c.font='14px sans-serif'
        c.textAlign='center'
        c.fillText(n+' px',x+n/2,181+y*209)
        x+=n+39
      }
    }
    const png=c=>c.toDataURL().split(',')[1]
    return {sheet:png(sheet),large:png(renders.pop()),frames:renders.map(c=>c.width===256?png(c):
      Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data))}
  },assets)
  const frames=result.frames.map((f,i)=>sizes[i]===256?Buffer.from(f,'base64'):dib(sizes[i],f))
  await mkdir('qa',{recursive:true})
  await writeFile('qa/icon.png',Buffer.from(result.large,'base64'))
  await writeFile('qa/icon-sizes.png',Buffer.from(result.sheet,'base64'))
  await writeFile('tools/qichuan.ico',ico(frames))
  console.log('tools/qichuan.ico  '+sizes.join(' / ')+' px')
}finally{await browser.close()}
