import {warmScene} from './termWarm.js'
import {coolScene} from './termCool.js'
import {drawLocalTerm} from './regionalAlmanac.js'

// A page of the seasonal album can be displayed as a thumbnail or an enlarged painting.
export function drawSeason(canvas,i,map=0,weather){
  const c=canvas.getContext('2d')
  c.save()
  c.scale(canvas.width/480,canvas.height/300)
  if(weather)drawLocalTerm(c,i,map,weather)
  else if(i<12)warmScene(c,i)
  else coolScene(c,i)
  c.restore()
}
export const verses=[
  '梅枝初暖，双燕试春风。','烟雨过长街，青石映红伞。','一声春雷，蛙鸣出浅塘。',
  '东风匀昼夜，纸鸢上青天。','柳丝拂水，一舟过远山。','茶山烟雨细，一芽带露青。',
  '飞泉落翠岩，白鹭入云间。','青麦渐饱，蝶落芒尖。','水满新田，秧行接远山。',
  '日长亭影短，风静一湖清。','竹扇轻摇，流萤点点。','莲开深浅红，荷叶半遮天。',
  '一叶落池心，满塘知秋意。','暑气随潮退，归帆带晚霞。','晨光初照，草尖缀珠。',
  '层田铺金，稻香满山。','菊黄篱下，雁过远塔。','瓦上薄霜，枝头红柿。',
  '芦花白尽，孤鹤立寒汀。','细雪入竹，石灯添暖。','深山夜静，一窗灯火。',
  '长夜围炉，热饺上桌。','梅花迎雪，山雀上枝。','冰封长谷，鹿踏新雪。'
]
