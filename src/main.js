import {Game} from './game.js'
import {Music} from './music.js'



import crack1 from './audio/cracks1.mp3'
import crack2 from './audio/cracks2.mp3'
import bloom1 from './audio/bloom1.mp3'
import bloom2 from './audio/bloom2.mp3'
import bloom3 from './audio/bloom3.mp3'

// The public site uses the short CC0 recordings documented in audio/来源.md.
Music.samples={cracks:[crack1,crack2],bloom:[bloom1,bloom2,bloom3]}
requestAnimationFrame(()=>requestAnimationFrame(()=>{
  try {
    const game=new Game(__DEV__?(+new URLSearchParams(location.search).get('seed')||undefined):undefined)
    if(__DEV__)window.game=game
  } catch(e) {
    console.error(e)
    const note=document.querySelector('#loading span')
    if(note) note.textContent=/WebGL/i.test(String(e))?
      '此处需要 WebGL 2。请在已开启硬件加速的新版 Edge 或 Chrome 中打开本文件。':'载入未完成，请重新打开游戏。'+e.message
  }
}))
