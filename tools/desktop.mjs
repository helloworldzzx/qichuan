import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {mkdirSync,existsSync,readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {desktopShell,desktopScript} from './build.mjs'

if(process.argv.includes('--dev'))throw new Error('不能打包调试版')
export const version=JSON.parse(readFileSync('package.json','utf8')).version
if(!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(version))throw new Error('请使用三段数字版本号')
export const work='qa/installer'
const sdk=process.env.WEBVIEW2_SDK||join(work,'webview2-sdk')
const nuget=existsSync(join(sdk,'lib/net45/Microsoft.Web.WebView2.Core.dll'))
const managed=nuget?join(sdk,'lib/net45'):sdk
const native=nuget?join(sdk,'runtimes/win-x64/native'):sdk
const compiler=join(process.env.SystemRoot,'Microsoft.NET/Framework64/v4.0.30319/csc.exe')
const stage=process.argv.includes('--stage')
export const output=stage?join('qa','desktop-stage','栖川志.exe'):'栖川志.exe'
if(stage)mkdirSync(join('qa','desktop-stage'),{recursive:true})
mkdirSync(work,{recursive:true})
const libs=['Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll']
const resources=[...libs.map(f=>join(managed,f)),join(native,'WebView2Loader.dll')]
const read=p=>readFileSync(p,'utf8')
if(!resources.every(existsSync)||!existsSync(join(sdk,'LICENSE.txt'))){
  throw new Error('找不到 WebView2 SDK，先运行 tools/prepare-setup.ps1')
}
const notices=['Three.js',read('node_modules/three/LICENSE'),'Microsoft Edge WebView2 SDK',
  read(join(sdk,'LICENSE.txt')),read(join(sdk,'NOTICE.txt'))].join('\r\n\r\n')
writeFileSync(join(work,'Notices.txt'),notices)
writeFileSync(join(work,'Version.cs'),'using System.Reflection;\n[assembly: AssemblyVersion("'+version+'.0")]\n[assembly: AssemblyInformationalVersion("'+version+'")]\n')
writeFileSync(join(work,'boot.html'),desktopShell)
writeFileSync(join(work,'game.gz'),gzipSync(desktopScript,{level:9}))
execFileSync(compiler,['/nologo','/platform:x64','/target:winexe','/optimize+','/codepage:65001','/out:'+output,
  '/win32icon:tools/qichuan.ico','/resource:'+join(work,'boot.html')+',index.html',
  '/resource:'+join(work,'game.gz')+',game.gz','/resource:'+join(work,'Notices.txt')+',Notices.txt',
  ...libs.map(f=>'/reference:'+join(managed,f)),
  ...resources.map(f=>'/resource:'+f+','+f.split(/[\\/]/).at(-1)),
  join(work,'Version.cs'),join('tools','Desktop.cs')],{stdio:'inherit'})
console.log('已打包 '+output+' · '+version)
