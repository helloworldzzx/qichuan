import {readFile} from 'node:fs/promises'
import {start} from './browser.mjs'

// Keep the painted map at the original resolution, without shipping the PNG
// alongside it. The desktop/offline builds continue to use the lossless map.
export const mapPlugin={
  name:'mobile-map',
  setup(build){
    build.onLoad({filter:/valley-map\.png$/},async ({path})=>{
      const png=await readFile(path,'base64')
      const {browser,page}=await start()
      try{
        const url=await page.evaluate(async bytes=>{
          const img=new Image()
          img.src='data:image/png;base64,'+bytes
          await img.decode()
          const canvas=document.createElement('canvas')
          canvas.width=img.naturalWidth
          canvas.height=img.naturalHeight
          canvas.getContext('2d').drawImage(img,0,0)
          return canvas.toDataURL('image/webp',.92)
        },png)
        if(!url.startsWith('data:image/webp;base64,'))throw Error('浏览器无法编码 WebP')
        return {contents:url,loader:'text'}
      }finally{await browser.close()}
    })
  }
}

export async function withIcon(html){
  // make-icon.mjs writes a PNG frame for the 256px Windows shell icon.
  const ico=await readFile('tools/qichuan.ico')
  const pos=6+16*(ico.readUInt16LE(4)-1),off=ico.readUInt32LE(pos+12)
  const icon=ico.subarray(off,off+ico.readUInt32LE(pos+8))
  if(icon.toString('ascii',1,4)!=='PNG')throw Error('请先运行 npm run icons')
  const href='data:image/png;base64,'+icon.toString('base64')
  return html.replace('</head>',[
    '<meta name="apple-mobile-web-app-title" content="栖川志">',
    '<meta name="mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-capable" content="yes">',
    '<link rel="icon" type="image/png" href="'+href+'">',
    '<link rel="apple-touch-icon" href="'+href+'">',
    '</head>'
  ].join('\n'))
}
