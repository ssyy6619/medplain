import type { FeedbackEntry, PresetScenario } from '../types/med'

export const SAMPLE_WECHAT_PRESCRIPTION = `阿司匹林肠溶片 每天早饭前1片
苯磺酸氨氯地平片 每日早上1片
二甲双胍缓释片 晚饭后1片
阿卡波糖片 早中晚随第一口饭各1片
阿托伐他汀钙片 睡前1片
碳酸钙D3片 晚饭后1片`

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'high-risk-grandma',
    badge: '高危演示 · 4项隐藏雷区',
    badgeTone: 'danger',
    title: '独居王奶奶：慢病药 + 自行叠加感冒止痛药',
    subtitle: '模拟春节/换季最常见隐患：头孢配藿香正气水、阿司匹林配布洛芬、控释片掰半片、两款地平重复吃',
    story:
      '74 岁的王奶奶平时吃降压和防血栓药，最近受凉嗓子痛又膝盖疼，自己翻出家里的布洛芬、头孢和藿香正气水一起吃，还觉得降压药太猛把硝苯地平控释片掰成半片吃……点开即可体验一键体检与逐步拆雷！',
    profile: {
      name: '王奶奶',
      age: 74,
      conditions: ['高血压', '冠心病', '高血脂'],
      emergencyContactName: '孙女 · 小林',
      emergencyContactPhone: '138-0010-8866',
      slotTimes: {
        dawn: '06:30',
        morning: '07:30',
        noon: '12:00',
        evening: '18:00',
        bedtime: '21:30',
      },
    },
    regimen: [
      {
        uid: 'r-asp',
        drugId: 'aspirin-ec',
        dose: 1,
        slots: ['dawn'],
        mealTiming: 'before-meal',
      },
      {
        uid: 'r-amlo',
        drugId: 'amlodipine',
        dose: 1,
        slots: ['morning'],
        mealTiming: 'after-meal',
      },
      {
        uid: 'r-nife',
        drugId: 'nifedipine-cr',
        dose: 0.5,
        slots: ['morning'],
        mealTiming: 'after-meal',
        note: '老人自己嫌降压太猛掰成了半片（高危错误！）',
      },
      {
        uid: 'r-ibu',
        drugId: 'ibuprofen-er',
        dose: 1,
        slots: ['morning', 'evening'],
        mealTiming: 'after-meal',
        note: '膝盖疼自行加服',
      },
      {
        uid: 'r-cef',
        drugId: 'cefuroxime',
        dose: 1,
        slots: ['morning', 'evening'],
        mealTiming: 'after-meal',
      },
      {
        uid: 'r-hx',
        drugId: 'huoxiang-alcohol',
        dose: 1,
        slots: ['evening'],
        mealTiming: 'after-meal',
        note: '觉得受凉肚子不舒服喝的',
      },
      {
        uid: 'r-ator',
        drugId: 'atorvastatin',
        dose: 1,
        slots: ['bedtime'],
        mealTiming: 'bedtime',
      },
    ],
  },
  {
    id: 'chronic-stagger-grandpa',
    badge: '错峰调度 · 慢病稳态示范',
    badgeTone: 'safe',
    title: '李爷爷：甲减 + 高血压 + 糖尿病 科学五时段排布',
    subtitle: '展示优甲乐与钙片 4 小时自动安全错峰、阿卡波糖随第一口饭嚼服、A4 冰箱贴与长辈语音端最佳实践',
    story:
      '71 岁的李爷爷每天要吃 6 种慢病药。过去常把优甲乐和钙片一块在早饭时咽下去导致甲减指标一直不稳；经「药明白」自动错峰排班后，清晨空腹吃优甲乐、晚饭后补钙，还打印了大字冰箱贴每天打勾。',
    profile: {
      name: '李爷爷',
      age: 71,
      conditions: ['高血压', '2型糖尿病', '甲状腺功能减退', '骨质疏松'],
      emergencyContactName: '儿子 · 李明',
      emergencyContactPhone: '139-1024-6620',
      slotTimes: {
        dawn: '06:30',
        morning: '07:30',
        noon: '12:00',
        evening: '18:00',
        bedtime: '21:30',
      },
    },
    regimen: [
      {
        uid: 'c-levo',
        drugId: 'levothyroxine',
        dose: 1,
        slots: ['dawn'],
        mealTiming: 'empty-stomach',
      },
      {
        uid: 'c-amlo',
        drugId: 'amlodipine',
        dose: 1,
        slots: ['morning'],
        mealTiming: 'after-meal',
      },
      {
        uid: 'c-acar',
        drugId: 'acarbose',
        dose: 1,
        slots: ['morning', 'noon', 'evening'],
        mealTiming: 'first-bite',
      },
      {
        uid: 'c-met',
        drugId: 'metformin-er',
        dose: 1,
        slots: ['evening'],
        mealTiming: 'after-meal',
      },
      {
        uid: 'c-cal',
        drugId: 'calcium-d3',
        dose: 1,
        slots: ['evening'],
        mealTiming: 'after-meal',
      },
      {
        uid: 'c-ator',
        drugId: 'atorvastatin',
        dose: 1,
        slots: ['bedtime'],
        mealTiming: 'bedtime',
      },
    ],
  },
  {
    id: 'cold-overlap-grandpa',
    badge: '隐形伤肝 · 复方感冒药重叠',
    badgeTone: 'warning',
    title: '张大爷：重感冒混吃中西药 + 支架术后护胃踩坑',
    subtitle: '揭秘 999 感冒灵 + 感康隐藏的「对乙酰氨基酚」过量伤肝，以及氯吡格雷 + 奥美拉唑失效预警',
    story:
      '68 岁的张大爷放过心脏支架，长期吃氯吡格雷配奥美拉唑。这周重感冒，觉得“中成药 999 感冒灵配西药感康好得快”，还把优甲乐和钙片放一起早上吃——系统瞬间揪出 3 个极易忽略的隐形风险！',
    profile: {
      name: '张大爷',
      age: 68,
      conditions: ['冠心病支架术后', '甲减', '急性上呼吸道感染'],
      emergencyContactName: '女儿 · 张悦',
      emergencyContactPhone: '136-8899-5512',
      slotTimes: {
        dawn: '06:30',
        morning: '07:30',
        noon: '12:00',
        evening: '18:00',
        bedtime: '21:30',
      },
    },
    regimen: [
      {
        uid: 'g-levo',
        drugId: 'levothyroxine',
        dose: 1,
        slots: ['dawn'],
        mealTiming: 'empty-stomach',
      },
      {
        uid: 'g-cal',
        drugId: 'calcium-d3',
        dose: 1,
        slots: ['morning'],
        mealTiming: 'after-meal',
        note: '和清晨优甲乐仅隔 1 小时（需至少隔 4 小时！）',
      },
      {
        uid: 'g-ome',
        drugId: 'omeprazole-ec',
        dose: 1,
        slots: ['dawn'],
        mealTiming: 'before-meal',
      },
      {
        uid: 'g-clop',
        drugId: 'clopidogrel',
        dose: 1,
        slots: ['morning'],
        mealTiming: 'after-meal',
      },
      {
        uid: 'g-999',
        drugId: '999-cold',
        dose: 1,
        slots: ['morning', 'noon', 'evening'],
        mealTiming: 'after-meal',
      },
      {
        uid: 'g-gk',
        drugId: 'gankang',
        dose: 1,
        slots: ['morning', 'evening'],
        mealTiming: 'after-meal',
      },
    ],
  },
]

export const INITIAL_FEEDBACK: FeedbackEntry[] = [
  {
    id: 'fb-1',
    author: '陈同学（医学生志愿者 · 内测参考）',
    role: '社区助老义诊整理药箱',
    date: '2026-12-08',
    rating: 5,
    comment:
      '帮社区三位独居老人整理药盒时用它排查，立刻发现一位阿姨同时在吃络活喜和拜新同两种地平！导出 A4 冰箱贴后她一眼就能认出白色圆片和粉红药片，比手写字条清楚太多。',
    isSample: true,
  },
  {
    id: 'fb-2',
    author: '林同学（异地就读大学生 · 内测参考）',
    role: '远程给外婆做吃药表',
    date: '2026-12-10',
    rating: 5,
    comment:
      '外婆眼神不好、老忘记早上的药吃没吃过。现在我把她 5 种药配好导出大图发家庭群打印贴在饮水机旁，手机端还能点一下听语音播报，重复吃药的焦虑少了一大半。',
    isSample: true,
  },
]
