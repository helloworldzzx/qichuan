import { chromium } from 'playwright-core'
import {existsSync} from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const bins=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
export const entry=pathToFileURL(path.resolve('qa/debug.html')).href
export const release=pathToFileURL(path.resolve('栖川志.html')).href
export async function start(width=1520,height=940){
  const executablePath=process.env.CHROME_PATH||bins.find(existsSync)
  const browser=await chromium.launch({
    executablePath,headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking','--disable-sync',...(process.env.CPU?['--use-angle=swiftshader']:[])]
  })
  const page=await browser.newPage({viewport:{width,height},locale:'zh-CN',deviceScaleFactor:1})
  const errors=[]
  page.on('console',msg=>{
    if(msg.type()==='error')errors.push(msg.text())
    if(!msg.text().includes('ReadPixels'))console.log('[web]',msg.type(),msg.text().slice(0,1800))
  })
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.stack)})
  return {browser,page,errors}
}
if(process.argv[1]?.endsWith('browser.mjs')){
  const {browser,page}=await start()
  console.log(await page.evaluate(()=>{
    const gl=document.createElement('canvas').getContext('webgl2')
    if(!gl)return 'no webgl2'
    const dbg=gl.getExtension('WEBGL_debug_renderer_info')
    return [gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL), gl.getParameter(gl.MAX_TEXTURE_SIZE),navigator.hardwareConcurrency]
  }))
  await browser.close()
}
