export const GOODS = {
  food:  {name:'粮食',unit:'担', price:1.1, pack:30, detail:'水稻秋收，蔬菜、瓜果按品种和季节采收。渔获、畜牧、采集和食肆也能供粮。'},
  wood:  {name:'木材',unit:'根', price:1.6, pack:15, detail:'护林场定期补种并供应木材，也可用伐树工具采集。'},
  stone: {name:'石料',unit:'方', price:2.4, pack:10, detail:'修桥、筑基与扩建所需。采石场和开采散石可得。'},
  fuel:  {name:'柴薪',unit:'捆', price:1.5, pack:20, detail:'冬季取暖。柴坊把木材劈成柴薪，暖衣可减用量。'},
  herb:  {name:'草药',unit:'束', price:3.2, pack:8, detail:'药圃种植，可供医馆治病，也可用于应急赈济。'},
  tea:   {name:'茶叶',unit:'斤', price:4.5, pack:8, detail:'茶园出产，茶楼煮茶待客，也可用来交付商单。'},
  silk:  {name:'绢帛',unit:'匹', price:7, pack:5, detail:'织坊出产，用于制冬衣、修筑名胜，也可出售。'},
  tools: {name:'工具',unit:'套',price:5,pack:6,detail:'营造和各业每日磨损工具，短缺时工效降低。打铁铺可补充。'},
  wine: {name:'酒',unit:'坛',price:6,pack:5,detail:'酒厂以田间收成酿造。存酒三坛可增加民心，也可出售。'},
  iron:  {name:'铁料',unit:'斤',price:3.6,pack:10,detail:'采矿场出产，存入仓库。打铁铺用铁料和柴薪锻造工具。'},
  coin:  {name:'铜钱',unit:'文', price:1, detail:'按月征收户税。市集、茶楼和商贸往来也能带来收入。'}
}
export const KEYS = Object.keys(GOODS)
export const SEASONS = ['春','夏','秋','冬']
export const WEATHER = {
  sun:'晴', mist:'薄雾', shower:'细雨', rain:'大雨', heat:'酷暑', frost:'霜降', snow:'小雪', blizzard:'大雪',
  breeze:'海风',seaMist:'海雾',squall:'海雨',typhoon:'台风',warmSun:'暖阳',
  drySun:'晴燥',heatwave:'热浪',dust:'风沙',sandstorm:'沙暴',springRain:'甘霖',coldNight:'寒夜'
}
export const LEVELS = ['村落','乡里','市镇','大镇','县城','州城','郡城','府城','名邑']
export const FESTIVALS=[
  {name:'花朝游春',poem:'桃花绕井，童子提灯。',sites:{cherry:3,well:1},cost:{food:22,coin:12},effect:'田园产量增加 25%'},
  {name:'荷灯夜市',poem:'一河灯火，照见百家。',sites:{bridge:1,market:1},cost:{wood:12,fuel:4,coin:16},effect:'市集、茶楼、商埠收入增加 80%'},
  {name:'丰收社戏',poem:'谷香入巷，一曲酬秋。',sites:{theater:1,field:2},cost:{food:45,silk:4},effect:'开场时每处现存八景引来 30 文游资'},
  {name:'围炉岁宴',poem:'雪满青阶，茶香暖客。',sites:{kitchen:1,teahouse:1},cost:{tea:8,food:32},effect:'耗柴减少 40%，开宴时健康增加 10'}
]
export const RULES = [
  ['安居','常规经营。收成与消耗均衡，四时各有所需。'],
  ['砥砺','物资稀少，口粮与柴薪用量增加两成，工钱与公费增加三成半。'],
  ['自在','不扣物资，立即建成，全部解锁。自由营造山水园林。'],
  ['汛后重建','接手固定的长汀旧县。在两度越冬前，安民复业、集景、支援下游。'],
  ['长乐','起步物资充裕，口粮与柴薪用量减少三成，免遭灾事。'],
  ['拓荒','起步物资较少，口粮与柴薪用量增加一成，工钱与公费增加一成半。']
]
export const CATEGORIES = [
  ['乡建','home',['house','dirt','road','well','barn','yard','warehouse','bridge','levee','court']],
  ['农桑','food',['field','orchard','fish','gather','garden','wheel','tea','mulberry','ranch','hunter']],
  ['工坊','wood',['forest','stone','iron','fuel','smith','weave','kitchen','hearth','brewery']],
  ['市井','coin',['market','clinic','dock','school','teahouse','theater']],
  ['园林','leaf',['cherry','willow','pine','bamboo','maple','ginkgo','pool','park','rockery','lotusCourt','royalGarden']],
  ['风物','fan',['lantern','wall','moon','corridor','pavilion','gate','pagoda','drumTower','starHall','skyPalace']],
  ['整地','tools',['cut','mine','remove','move']]
]
// Size is the occupied footprint. Output vectors are per-day at full employment.
function def(name,w,d,cost,work,desc,more={}) {
  return {name,w,d,cost,work,desc,staff:0,tier:1,...more}
}
export const BOOK = {
  hall: def('里正堂',3,3,{},0,'全村议事之所。道路从这里连通各家，满足条件后可扩建聚落。',{storage:420}),
  house: def('民居',2,2,{wood:14,stone:4},8,'初建可住 4 人，扩建后每级增加 1 个床位。',{beds:4}),
  court: def('深宅大院',3,3,{wood:34,stone:18,coin:28},22,'初建可住 5 人，扩建至三级后可参与合院。',{beds:5,tier:2,beauty:1}),
  dirt:def('泥土路',1,1,{},1,'拖动铺路。无需材料，仍需工人夯实。',{path:true}),
  yard:def('料场',2,2,{},0,'空地即划即用，有树石会自动派人清地。木材、石料和柴薪优先堆在料场，每格可存 225 份。',{storage:900}),
  hunter:def('狩猎小屋',2,2,{wood:14,stone:4},8,'在林间打猎，附近林木越多，猎获越丰。',{staff:2,out:{food:4.6},woods:true,radius:5}),
  forest:def('护林场',2,2,{wood:9,stone:3},7,'采木与补种兼顾。五格内林木越多，出材越多。每四日照料林地，幼苗三十日长成。',{staff:2,out:{wood:2.45},woods:true,radius:5}),
  ranch:def('养殖场',2,2,{wood:18,stone:4},9,'空圈可养鸡、鸭、鹅、牛、羊、猪。蛋奶和肉食计入粮食，成对繁殖，超出留养上限自动屠宰。',{staff:2,input:{food:1},out:{food:5.4}}),
  smith:def('打铁铺',2,2,{wood:14,stone:8},9,'每日用铁料 0.6 斤、柴薪 0.28 捆锻造工具。铁料可由采矿场供应，或在市集购买。',{staff:1,input:{iron:.6,fuel:.28},out:{tools:1.35}}),
  brewery:def('酒厂',2,2,{wood:18,stone:8,coin:12},10,'点选酒厂更换酒方，每日消耗指定作物与柴薪。',{staff:1,tier:2,input:{food:1.4,fuel:.2},out:{wine:1.1}}),
  road: def('石板路',1,1,{stone:1},1,'按住拖动铺路。接通里正堂可提高生产效率，也能加快施工。',{path:true}),
  bridge: def('拱桥',1,1,{wood:8,stone:8},12,'指向水面，自动寻岸搭桥。可旋转选择跨河方向，每跨一格另需 2 木、1 石。',{path:true}),
  well: def('水井',1,1,{wood:5,stone:8},5,'周围 5 格内的田园增产，酷暑时可抗旱。民居近井能提升民心。',{radius:5}),
  warehouse:def('仓库',2,2,{wood:16,stone:6},10,'存放铁料、工具、药材、茶酒等百货，每级增加800份容量。',{storage:800}),
  barn: def('粮仓',2,2,{wood:22,stone:8},12,'专储粮食，初始800担，扩建后可存1600、2400担。',{storage:800,radius:6}),
  levee: def('护岸堤',1,1,{wood:4,stone:10},6,'沿岸拖动连续修筑，保护周围 6 格的建筑和农田免受汛期损失。',{radius:6,shore:true}),
  orchard:def('果园',3,3,{wood:8},9,'划出空园后，点选果园栽植果树或葡萄。由果农照料 8 日后按季结果，大棚可越冬。',{staff:2,out:{food:7.2},farm:true}),
  field: def('农田',3,3,{wood:8},9,'拖动划空田，清地后点田播种。育苗八日，分批采收，收完自动续种。大棚可越冬。',{staff:2,out:{food:7.2},farm:true}),
  wheel: def('筒车',2,2,{wood:24,stone:8,coin:18},12,'临水建造，灌溉周围 7 格的田园，抵御旱热。水田可额外增产 12%。',{shore:true,radius:7,beauty:1}),
  fish: def('渔舍',2,2,{wood:16,stone:3},9,'紧靠河岸建造，四时捕鱼，冰雪时减产。码头可提高渔获。',{staff:2,out:{food:4.45},shore:true}),
  gather: def('采集屋',2,2,{wood:12,stone:2},6,'在周围林地寻找野果、菌菇和草药。林木越密，收获越多。',{staff:2,out:{food:3.5,herb:.22},woods:true,radius:5}),
  garden: def('药圃',2,2,{wood:12,stone:4},8,'春至秋采药，医馆据此照看病患。水井可增产。',{staff:1,out:{herb:1.26},farm:true}),
  tea: def('茶园',3,2,{wood:18,stone:6,coin:15},14,'春夏秋采茶，春茶尤盛。临山得益，可供茶楼或外销。',{staff:2,out:{tea:1.52},tier:2,farm:true}),
  mulberry: def('桑园',2,2,{wood:14,coin:10},10,'种桑养蚕，直接产出少量绢帛，周围 5 格的织坊产能翻倍。冬季休养。',{staff:1,out:{silk:.27},tier:2,farm:true,radius:5}),
  iron: def('采矿场',2,2,{wood:18,stone:6},10,'开采铁料，送入仓库供打铁铺使用。靠近山体和露岩可增产，按实际开采日损耗。',{staff:2,out:{iron:1.48},ore:true,radius:4}),
  stone: def('采石场',2,2,{wood:14,stone:2},10,'凿石修城。靠近山体和露岩能提高产量，按实际开采日损耗，安居可采50年。',{staff:2,out:{stone:1.72},ore:true,radius:4}),
  fuel: def('柴坊',2,2,{wood:10,stone:4},7,'把木材劈成柴薪。冬季每人每天约需 0.24 捆。存木太少时可停工。',{staff:1,input:{wood:.84},out:{fuel:2.75}}),
  weave: def('织坊',2,2,{wood:24,stone:6,coin:16},14,'织造绢帛。近桑园时产出翻倍，立冬后按月制棉衣，穿暖可节省柴薪。',{staff:2,out:{silk:.72},tier:2}),
  kitchen: def('食肆',2,2,{wood:22,stone:9,coin:16},12,'用柴灶烹制杂粮，增加可食用的口粮，开工时全村口粮消耗降低一成，改善周围 5 格住户的膳食。',{staff:2,input:{fuel:.6,food:2},out:{food:5.7},radius:5,tier:2}),
  hearth: def('炭窑',2,2,{wood:22,stone:20,coin:30},16,'烧炭节木。每份木料制出更多燃料，可供大城越冬。',{staff:2,input:{wood:1},out:{fuel:5.2},tier:3}),
  market: def('市集',3,2,{wood:26,stone:9,coin:20},14,'商贩临街摆摊，每日收摊租。开通买卖与行商委托，服务附近住户。',{staff:2,out:{coin:2.35},radius:6}),
  clinic: def('医馆',2,2,{wood:20,stone:10,coin:20},12,'消耗草药，提升健康和民心，降低疫病损失。',{staff:1,input:{herb:.32},heal:1}),
  dock: def('商埠',3,2,{wood:35,stone:14,coin:40},20,'临水开埠。改善商贸价格并解锁定期交易，附近 6 格渔舍增产 25%。',{staff:2,out:{coin:3.1},radius:6,shore:true,tier:2}),
  school: def('书院',3,3,{wood:34,stone:20,coin:45},18,'开设义塾。首座在任书院让全村生产提升 10%，孩童提早两年成丁。',{staff:2,input:{coin:.65},tier:2,beauty:2}),
  teahouse: def('茶楼',2,2,{wood:28,stone:10,coin:22},14,'煮茶待客，赚取铜钱，提升周围 6 格住户的民心。',{staff:2,input:{tea:.95},out:{coin:6.5},tier:2,radius:6,beauty:1}),
  theater: def('戏台',3,2,{wood:38,stone:14,silk:6,coin:48},20,'锣鼓开场，民心上扬。附近 7 格市集、茶楼的收入提高 35%。',{staff:1,input:{coin:.85},tier:3,radius:7,beauty:4}),
  cherry: def('桃树',1,1,{coin:3},0,'春日满树桃花，点染庭前院后。',{beauty:.5,plant:true}),
  willow: def('垂柳',1,1,{coin:3},0,'一树垂丝，适合栽在桥头溪畔。',{beauty:.5,plant:true}),
  pine: def('青松',1,1,{coin:3},0,'四时常青，为山脚村头添绿。',{beauty:.5,plant:true}),
  bamboo: def('修竹',1,1,{coin:3},0,'疏影摇窗，适合栽在月洞门和书院旁。',{beauty:.5,plant:true}),
  maple: def('丹枫',1,1,{coin:5},0,'入秋红叶似火，可与银杏相映。',{beauty:.5,plant:true}),
  ginkgo: def('银杏',1,1,{coin:5},0,'树冠高挑，金叶满枝，适宜列植于街巷。',{beauty:.5,plant:true}),
  pool: def('荷塘',2,2,{stone:10,coin:8},5,'叠石围池，锦鲤游过青荷与粉花。',{beauty:2}),
  wall: def('粉墙',1,1,{stone:2},0,'白墙黛瓦，围合庭院。按住拖动可连续建造。',{beauty:.25}),
  moon: def('月洞门',1,1,{stone:6,wood:2},3,'可跨建在道路上。回环一洞，借景成画。',{path:true,beauty:1}),
  corridor: def('画廊',2,1,{wood:8,stone:3,coin:3},5,'有顶的长廊。可盖在石板路上，遮阳避雨、连接巷道。',{path:true,beauty:1}),
  lantern: def('灯柱',1,1,{wood:2,coin:2},0,'暮色中亮起的一双红灯笼。',{beauty:.5}),
  pavilion: def('六角亭',2,2,{wood:16,stone:10,coin:10},8,'凭栏听雨，歇脚纳凉。近水而建，景致加倍。',{beauty:2}),
  gate: def('牌坊',3,1,{wood:16,stone:16,coin:18},11,'石柱飞檐，贯通整排街道。可直接跨建在石板路上。',{beauty:2,path:true,tier:2}),
  pagoda: def('凌云塔',3,3,{wood:62,stone:68,silk:12,coin:135},32,'七层檐影映水中。名邑地标，全村居民可登楼望远。',{beauty:10,tier:3}),
  park: def('听泉园',3,3,{wood:36,stone:32,coin:50},18,'小池、曲廊与叠石相映，点缀街巷。',{beauty:6,tier:2}),
  rockery:def('叠翠假山',2,2,{stone:38,coin:32},12,'峰石错落，松荫下留一方清池。',{beauty:5,tier:4}),
  drumTower:def('暮鼓楼',3,3,{wood:54,stone:32,coin:62},18,'飞檐重阁，朱柱环抱一面大鼓。',{beauty:8,tier:5}),
  lotusCourt:def('曲水荷院',4,4,{wood:52,stone:45,coin:82},26,'水榭临荷，曲廊绕岸。',{beauty:12,tier:6}),
  starHall:def('摘星阁',3,3,{wood:86,stone:58,silk:12,coin:120},30,'三层碧瓦高阁，凭栏观星。',{beauty:15,tier:7}),
  royalGarden:def('栖霞别苑',5,5,{wood:108,stone:76,silk:16,coin:180},36,'双亭映水，枫影落在长廊两端。',{beauty:22,tier:8}),
  skyPalace:def('云阙',4,4,{wood:140,stone:118,silk:26,coin:260},48,'金顶飞檐，左右双阙拱卫正殿。',{beauty:30,tier:9}),
  cut: def('伐树',1,1,{},0,'拖选林地，闲人或工人到场后逐格取木。会影响附近护林场和采集屋的产量。',{tool:true}),
  mine: def('拾石',1,1,{},0,'拖选露岩，闲人或工人到场后收取散石。山体保留，可在附近兴建采石场。',{tool:true}),
  remove: def('拆除',1,1,{},0,'点选建筑确认拆除，已建成的返还一半固定造价，取消在建工程全额退还。拖动可清除泥土路和石板路。',{tool:true}),
  move: def('迁建',1,1,{},0,'点选建筑再择址，花费 5 文迁建，保留等级与进度。里正堂和拱桥不可迁建。',{tool:true})
}
export const RANKS = [
  {pop:18,mood:55,need:['well'],cost:{wood:16,stone:8,coin:28},desc:'可建深宅大院、桑茶园、商埠和书院。'},
  {pop:22,mood:60,need:['market','fuel'],beauty:4,cost:{wood:30,stone:16,coin:58},desc:'可建戏台、炭窑和凌云塔。'},
  {pop:28,mood:64,need:['barn','kitchen'],harvest:200,beauty:7,cost:{wood:40,stone:24,coin:95},desc:'解锁叠翠假山，食肆开灶供应乡里。'},
  {pop:36,mood:68,need:['school','clinic','hearth'],harvest:640,beauty:10,winters:1,cost:{wood:55,stone:32,coin:130},desc:'解锁暮鼓楼，炭窑备柴过冬。'},
  {pop:45,mood:71,need:['dock','weave'],deals:2,harvest:1250,beauty:13,winters:2,cost:{wood:65,stone:40,coin:180,silk:5},desc:'解锁曲水荷院，织坊备衣，丝茶远销。'},
  {pop:56,mood:74,need:['park'],sights:2,deals:4,harvest:2100,beauty:17,winters:3,cost:{wood:80,stone:55,coin:225,silk:8},desc:'解锁摘星阁，乡间胜景载入郡志。'},
  {pop:70,mood:78,need:['theater','pagoda'],sights:3,deals:6,harvest:3400,beauty:23,winters:4,cost:{wood:95,stone:70,coin:300,silk:12},desc:'解锁栖霞别苑，丝竹之声绕城。'},
  {pop:90,mood:82,need:['teahouse'],sights:5,deals:9,harvest:5200,beauty:30,winters:6,cost:{wood:125,stone:92,coin:480,silk:18},desc:'解锁云阙，获赐名邑匾额。可继续经营，置地开辟新村。'}
]
// Each deeper courtyard joins four residences and adds rooms in the front wing.
export function homeBeds(b){
  if(!b.merged)return BOOK[b.type].beds+b.lv-1
  let capacity=30
  for(let i=1;i<b.merged;i++)capacity=capacity*4+2*i
  return capacity
}
export function upgradeCost(b) {
  const d = BOOK[b.type], lv = b.lv*4**(b.merged||0)
  return {wood:lv*(8+Math.ceil((d.cost.wood||0)*.55)),stone:lv*(6+Math.ceil((d.cost.stone||0)*.55)),coin:lv*15}
}
export const POLICIES = {
  ration: ['口粮',['节食','常例','加餐'],['耗粮 −24%，民心 −10','安居每人每日约 0.29 担','耗粮 +25%，民心 +7']],
  taxes: ['户税',['免税','薄赋','重税'],['不收税，民心 +6','每名成人每月 1 文','税收翻倍，民心 −10']],
  labor: ['劳役',['休养','常役','赶工'],['生产 −15%，民心 +6','按常规作息','生产、施工 +18%，民心 −9']]
}
