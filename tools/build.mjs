import {build} from 'esbuild'
import fs from 'node:fs/promises'
const mobile=process.argv.includes('--mobile'),debug=process.argv.includes('--dev')
if(mobile&&debug)throw new Error('请将公开站点与调试版分开构建')
const web=mobile?await import('./mobile.mjs'):null
const result=await build({
  entryPoints:['src/main.js'],loader:{'.png':'dataurl','.mp3':'base64'},bundle:true,minify:true,format:'iife',target:'es2020',
  write:false,legalComments:'none',charset:'utf8',define:{'__DEV__':String(debug),'__MOBILE__':String(mobile)},
  plugins:mobile?[web.mapPlugin]:[]
})
const read=p=>fs.readFile(p,'utf8')
const template=await read('src/page.html'),style=(await Promise.all(['hud','style','scroll','diversions'].map(s=>read('src/'+s+'.css')))).join('\n')
const license=await read('node_modules/three/LICENSE')
// Keep the exact file URL of the original desktop release for WebView2
// localStorage. The small page has no game code or asset payload.
export const desktopShell=template.replace('<!--style-->','<style>body{margin:0;background:#193e39;color:#f3e3b6}#view{display:none}#loading{position:absolute;top:45%;width:100%;text-align:center;font:18px serif}</style>').replace('<!--main-->','')
export const desktopScript='(()=>{document.querySelector("style").textContent='+JSON.stringify(style)+';\n'+result.outputFiles[0].text+'\n})()'
if(debug)await fs.mkdir('qa',{recursive:true})
const target=debug?'qa/debug.html':mobile?'手机部署/qichuan/index.html':'栖川志.html'
const data=template.replace('<!--style-->',()=>'<style>'+style+'</style>').replace('<!--main-->',()=>'<script>/* Three.js\n'+license+'*/\n'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
if(mobile)await fs.mkdir('手机部署/qichuan',{recursive:true})
const html=mobile?await web.withIcon(data):data
await fs.writeFile(target,html)
console.log('已生成 '+target+' · '+(Buffer.byteLength(html)/1024).toFixed(1)+' KiB')
