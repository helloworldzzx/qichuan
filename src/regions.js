// Map numbers and atlas slots are part of the save format. The first nine
// villages keep their original slots, seeds and price progression.
export const COAST=3, DESERT=4
export const regions={
  [COAST]:{
    slot:9, name:'听潮湾', kind:'海边', terrain:'椰风海岸', shelter:'levee', radius:6,
    description:'白沙环抱海湾，椰林间架起木楼，浅滩外帆影往来。',
    bonus:'渔获 +35% · 商埠收入 +20%',
    tip:'靠海建渔舍，台风前筑堤护田。甘蔗、番薯和椰子入冬仍可收获。',
    fields:['cane','pineapple','sweetPotato','samphire'],
    fruit:['coconut','mango','banana'],
    seasons:[
      '海风送暖，渔船趁风出海。海雾时出船较慢。',
      '海雨滋润田园。台风会减少渔获，露天田园可用护岸堤防风。',
      '凤梨、番薯和香蕉丰收。甘蔗、凤梨、椰子、芒果可酿酒。',
      '暖冬少用柴，渔舍照常捕鱼。甘蔗、番薯和椰子仍有收成。'
    ]
  },
  [DESERT]:{
    slot:10, name:'鸣沙泉', kind:'沙漠', terrain:'沙海绿洲', shelter:'wall', radius:3,
    description:'赤岩与沙丘间涌出碧泉，沿绿洲筑土城，架风塔纳凉。',
    bonus:'灌溉田园 +30% · 采石 +20%',
    tip:'沿绿洲开田，打井或立筒车抗热浪。遇沙暴，靠近围墙的田园可避风。',
    fields:['millet','hami','cumin','chickpea'],
    fruit:['datePalm','pomegranate','fig'],
    seasons:[
      '泉边地力高，先种鹰嘴豆和孜然。水井、筒车可让田园额外增产。',
      '热浪时无井无筒车的露天田园减产。甘霖有助生长，蜜瓜当季。',
      '糜子、椰枣和石榴丰收。风沙和沙暴中，距围墙三格内的田园可避风。',
      '沙漠寒夜耗柴较多。露天田园休养，大棚仍可育苗采收。'
    ]
  }
}
export const expansions=Object.entries(regions).map(([map,r])=>({...r,map:+map}))
// Set either value to a positive number of 文 to enable the normal shared
// payment form for that deed. Owned villages always stay accessible.
export const unlockPrices={ [COAST]:0, [DESERT]:0 }
export const regionMap=slot=>expansions.find(r=>r.slot===slot)?.map
export const isLocalMap=(i,map)=>regionMap(i)==null?map<COAST:map===regionMap(i)

// One forecast per solar term. Fixed terms ensure each local hazard occurs
// every year, with the other terms varying by map seed and year.
const climates={
  [COAST]:{
    fixed:{0:'breeze',2:'seaMist',5:'squall',10:'typhoon',15:'breeze',20:'warmSun'},
    terms:[
      ['breeze','seaMist','breeze','squall'],
      ['squall','breeze','squall','warmSun'],
      ['breeze','warmSun','seaMist','breeze'],
      ['warmSun','seaMist','breeze','warmSun']
    ]
  },
  [DESERT]:{
    fixed:{0:'drySun',3:'springRain',7:'dust',11:'heatwave',14:'sandstorm',20:'coldNight'},
    terms:[
      ['drySun','dust','drySun','springRain'],
      ['heatwave','drySun','dust','heatwave'],
      ['drySun','springRain','drySun','dust'],
      ['coldNight','dust','coldNight','drySun']
    ]
  }
}
export function localWeather(map,d,r){
  const {terms,fixed}=climates[map]
  return (!d.leap&&fixed[d.term])||terms[d.season][Math.floor(4*r)]
}
export const weatherNotes={
  breeze:'顺风出海，渔获增加 15%。',
  seaMist:'海雾遮航，渔获和商埠收入减少 20%。',
  squall:'海雨润田，露天田园增产 18%。',
  typhoon:'渔获和商埠收入减半。露天田园减产 35%，六格内有护岸堤可免。',
  warmSun:'暖阳照海，果园增产 12%。',
  drySun:'日照充足，果园增产 12%。',
  heatwave:'无井或筒车灌溉的露天田园减产 45%。',
  springRain:'甘霖润土，露天田园增产 30%。',
  dust:'露天田园减产 15%，三格内有围墙可免。',
  sandstorm:'露天田园减产 45%，三格内有围墙可免。商埠收入减少 30%。',
  coldNight:'寒夜取暖，耗柴增加 30%。'
}
export const rainAmount=w=>({rain:1,shower:.54,squall:.83,typhoon:1.35,springRain:.71})[w]||0
export const dustAmount=w=>w==='sandstorm'?1:w==='dust'?.48:0
