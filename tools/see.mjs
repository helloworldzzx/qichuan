import {start,entry} from './browser.mjs'
const {browser,page,errors}=await start(+(process.env.W||1520),+(process.env.H||940))
try{
  await page.goto(entry)
  await page.waitForFunction(()=>window.game&&game.view.time>0.05,null,{timeout:12000})
  console.log('load',await page.evaluate(()=>[performance.now(),game.view.renderer.info.render]))
  const shoot=async name=>{await page.waitForTimeout(450);await page.screenshot({path:'qa/'+name+'.png'})}
  const names=process.argv.slice(2)
  for(const n of names.length?names:['start']){
    await page.evaluate(n=>{
      const {view,town}=game
      if(n==='close')Object.assign(view.goal,{zoom:2.24,pitch:.469,yaw:.44,x:23.6,z:24.6})
      if(n==='bridge')Object.assign(view.goal,{zoom:1.82,pitch:.426,yaw:.25,x:29,z:25.52})
      if(n==='wide')Object.assign(view.goal,{zoom:.534,pitch:.75,yaw:.57})
      if(n==='night')view.photo='night'
      if(n==='gallery')game.action('open','sights')
      if(n==='oldtown'){
        game.form={rule:3,seed:318,map:0,name:'长汀县'}
        game.confirm={what:'new'}
        game.action('confirm')
        game.action('close')
        game.action('pause')
      }
      if(n==='vista'){
        game.action('photo')
        Object.assign(view.goal,{zoom:.887,pitch:.543,yaw:.378,x:24.02,z:24.15})
        game.action('light','sunset')
      }
      if(n==='nightview')game.action('light','night')
      if(n==='tour'){
        town.place('willow',33,24)
        game.refresh()
        game.action('visit','0')
      }
      if(n==='wheel'){
        game.action('photo')
        town.s.rule=2
        town.place('wheel',22,29)
        game.refresh()
        Object.assign(view.goal,{zoom:1.936,pitch:.518,yaw:.374,x:23,z:28.5})
      }
      if(n==='winter'||n==='fall'||n==='summer'||n==='spring'){
        view.home()
        view.photo='day'
        town.s.day=({winter:77,fall:53,summer:27,spring:1})[n]
        town.refresh(true)
      }
      view.updateCam(1)
    },n)
    await shoot(n)
    console.log(n,await page.evaluate(()=>[game.view.time,game.view.renderer.info.render]))
  }
  if(errors.length)process.exitCode=1
}finally{await browser.close()}
