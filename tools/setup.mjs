// NSIS changes directory to the directory containing the .nsi script.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,existsSync,mkdirSync,statSync} from 'node:fs'
import {join,resolve,basename} from 'node:path'
import {createHash,randomBytes} from 'node:crypto'
import {output,version,work} from './desktop.mjs'

const compiler=resolve(process.env.MAKENSIS||join(work,'nsis-3.13/makensis.exe'))
if(!existsSync(compiler))throw new Error('缺少 NSIS，先运行 tools/prepare-setup.ps1')
const binary=resolve(output)
const release=resolve('发布包')
const options={stdio:'inherit',windowsHide:true}
const test=process.argv.includes('--verify')
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
const kib=Math.ceil((statSync(binary).size+statSync(join(work,'Notices.txt')).size)/1024)
function compile(path,args=[],label=version){
  execFileSync(compiler,['/INPUTCHARSET','UTF8','/OUTPUTCHARSET','UTF8','/V2','/DVERSION='+label,'/DBINARY='+binary,
    '/DKIB='+kib,'/DOUTPUT='+path,...args,resolve('tools/installer.nsi')],options)
}
if(test){
  // The QA-only build redirects the two shortcuts, the application directory
  // and the uninstall entry. The production installer accepts no QA options.
  const id=randomBytes(8).toString('hex')
  const root=resolve(work,'verify-'+id)
  mkdirSync(root,{recursive:true})
  const target=join(root,'Qichuan-Test.exe')
  const redirected=['/DQA_ROOT='+root,'/DQA_ID='+id]
  compile(join(root,'Previous.exe'),redirected,'2.0.0')
  compile(target,redirected)
  execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',resolve('tools/check-setup.ps1'),
    '-Id',id,'-Version',version,'-GameHash',hash(binary)],options)
}
if(!test||process.argv.includes('--release')){
  mkdirSync(release,{recursive:true})
  const target=join(release,'栖川志-Setup-'+version+'-x64.exe')
  compile(target)
  const digest=hash(target)
  const meta={version,platform:'windows-x64',filename:basename(target),bytes:statSync(target).size,sha256:digest}
  writeFileSync(join(release,'版本信息.json'),JSON.stringify(meta,null,2)+'\n')
  console.log('发送给玩家的单文件安装包 '+target)
  console.log('SHA-256 '+digest)
}
