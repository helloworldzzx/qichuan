// Intercalary month numbers from Intl chinese calendar (Asia/Shanghai), 2015–2214.
// A game month stays 30 days so production, contracts and save timestamps remain compatible.
const months=[0,0,6,0,0,4,0,0,2,0,6,0,0,5,0,0,3,0,11,0,0,6,0,0,5,0,0,2,0,7,0,0,5,0,0,3,0,8,0,0,6,0,0,4,0,0,3,0,7,0,0,5,0,0,4,0,8,0,0,6,0,0,4,0,0,3,0,7,0,0,5,0,0,4,0,8,0,0,6,0,0,4,0,0,2,0,7,0,0,5,0,0,4,0,9,0,0,6,0,0,4,0,0,3,0,7,0,0,5,0,0,4,0,11,0,0,6,0,0,5,0,0,2,0,7,0,0,5,0,0,4,0,0,1,0,6,0,0,5,0,0,3,0,7,0,0,6,0,0,4,0,10,0,0,6,0,0,4,0,0,3,0,7,0,0,6,0,0,4,0,0,2,0,6,0,0,5,0,0,3,0,7,0,0,5,0,0,4,0,9,0,0,6,0,0,4,0,0,3,0]
const starts=[0]
for(const n of months)starts.push(starts.at(-1)+(n?390:360))
const span=starts.at(-1)
export const leapMonth=y=>months[(y-1)%months.length]
export const yearStart=y=>Math.floor((y-1)/months.length)*span+starts[(y-1)%months.length]
export const termStart=(y,i)=>yearStart(y)+i*15+(leapMonth(y)&&i>=2*leapMonth(y)?30:0)
const monthsOfYear='正月 杏月 桃月 槐月 榴月 荷月 巧月 桂月 菊月 阳月 冬月 腊月'.split(' ')
export const monthName=d=>(d.leap?'闰':'')+monthsOfYear[d.month-1]
export const lanternDay=d=>!d.leap&&d.month===1&&d.day===15
export const DAY_SECONDS=12,NIGHT_SECONDS=10,LANTERN_SECONDS=30
const twilight=4
// Sunset ends at the first instant of 正月十五. Sunrise must also finish
// before the date turns over, so no lanterns spill into the following day.
export const daySeconds=d=>lanternDay(d)?LANTERN_SECONDS+twilight:DAY_SECONDS
export function nightPhase(d,day,fraction){
  if(lanternDay(d))return [fraction*daySeconds(d),LANTERN_SECONDS]
  const spring=!d.leap&&d.month===1
  const time=spring?(d.day-1)%5+fraction:day%24+fraction
  const start=spring?(d.day===14?4:3.5):18
  return [(time-start)*DAY_SECONDS,NIGHT_SECONDS]
}
// 正月十五 belongs to 立春. Keep its celebration separate from the
// half-month Spring Festival flag in pre-existing records.
export const feastIndex=d=>d.leap?-1:lanternDay(d)?1:d.term===1?-1:d.term
export const celebrated=t=>lanternDay(t.now)?t.s.dragonDay===t.s.day:
  feastIndex(t.now)>=0&&t.s.holiday===Math.floor(t.s.day/15)
const digits='〇一二三四五六七八九'
export const dayName=n=>n===30?'三十':n===20?'二十':n===10?'初十':(n<10?'初':n<20?'十':'廿')+digits[n%10]
export function syncCalendar(s,day){
  if(s.day>=day)return
  const delta=day-s.day
  if(s.promoted!=null)s.promoted+=delta
  for(const i in s.sprouts)s.sprouts[i]+=delta
  s.day=day
}
export function date(day){
  const n=day%span
  let lo=0,hi=months.length
  while(lo+1<hi){
    const mid=(lo+hi)>>1
    if(starts[mid]<=n)lo=mid
    else hi=mid
  }
  const year=Math.floor(day/span)*months.length+lo+1,raw=n-starts[lo],extra=months[lo]*30
  const leap=extra>0&&raw>=extra&&raw<extra+30
  const doy=raw-(extra&&raw>=extra?30:0),season=Math.floor(doy/90)
  return {year,month:1+Math.floor(doy/30),day:1+day%30,leap,doy,season,term:Math.floor(doy/15),
    round:(year-1)*4+season,remaining:90-doy%90+(extra>raw&&extra<=(season+1)*90?30:0)}
}
