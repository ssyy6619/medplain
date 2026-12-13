import type { AlertSeverity } from '../types/med'

export interface InteractionRule {
  id: string
  severity: AlertSeverity
  classA: string[]
  classB: string[]
  title: string
  summary: string
  plainExplanation: string
  referenceNote: string
  fixHint?: {
    preferAction: 'remove-b' | 'replace-b' | 'remove-a'
    replacementDrugId?: string
    label: string
    description: string
  }
}

export const INTERACTION_RULES: InteractionRule[] = [
  {
    id: 'disulfiram-alcohol-abx',
    severity: 'high',
    classA: ['Cephalosporin', 'Nitroimidazole'],
    classB: ['AlcoholContaining'],
    title: '高危双硫仑样反应：头孢/甲硝唑 + 含酒精中成药',
    summary: '两者合用可阻断酒精代谢，短时间内即可诱发剧烈面部潮红、心悸、血压骤降甚至休克！',
    plainExplanation:
      '藿香正气水里含有 40%–50% 的高度酒精，和头孢或甲硝唑一起吃就像“吃头孢喝高度白酒”，非常危险！请立即停用含酒精的藿香正气水，并确保停用抗菌药 7 天内滴酒不沾。',
    referenceNote: '依据：头孢菌素类/甲硝唑及藿香正气水药品说明书【黑框警示】',
    fixHint: {
      preferAction: 'remove-b',
      label: '一键移除含酒精藿香正气水',
      description: '从药单中移除藿香正气水（如需解暑建议线下购买无酒精藿香正气软胶囊）',
    },
  },
  {
    id: 'aspirin-nsaid-bleeding',
    severity: 'high',
    classA: ['Antiplatelet'],
    classB: ['NSAID'],
    title: '消化道出血风险剧增 & 削弱阿司匹林护心作用',
    summary: '阿司匹林肠溶片与布洛芬同服，会双重损伤胃黏膜，且布洛芬会抢占靶点削弱阿司匹林防血栓效果。',
    plainExplanation:
      '老人长期吃阿司匹林护心，如果发烧或关节痛再吃布洛芬，非常容易引起胃痛、胃出血，还会让阿司匹林白吃！如需退烧止痛，建议遵医嘱评估更温和的对乙酰氨基酚（注意勿与感冒药重复）。',
    referenceNote: '依据：FDA / 国家药监局阿司匹林与布洛芬相互作用警示',
    fixHint: {
      preferAction: 'replace-b',
      replacementDrugId: 'acetaminophen',
      label: '模拟替换为对乙酰氨基酚（遵医嘱）',
      description: '将布洛芬缓释胶囊替换为对胃更温和、不拮抗阿司匹林的对乙酰氨基酚片（演示参考，实际请遵医嘱）',
    },
  },
  {
    id: 'warfarin-bleeding-combo',
    severity: 'high',
    classA: ['Anticoagulant'],
    classB: ['Antiplatelet', 'NSAID', 'HerbBloodMover'],
    title: '高危抗凝出血预警：华法林叠加止痛/活血药',
    summary: '华法林治疗窗很窄，与阿司匹林、布洛芬或银杏叶/丹参类活血药联用极易导致内出血。',
    plainExplanation:
      '华法林本来就是强效防血栓药，再叠加止痛片或银杏叶、丹参滴丸等活血药，容易导致牙龈出血、皮下大片淤青甚至消化道出血，切勿自行加药！',
    referenceNote: '依据：华法林抗凝治疗中国专家共识',
    fixHint: {
      preferAction: 'remove-b',
      label: '一键移除叠加风险药品',
      description: '移除自行添加的止痛/活血药品，保留主治医师开具的华法林方案',
    },
  },
  {
    id: 'clopidogrel-omeprazole',
    severity: 'high',
    classA: ['P2Y12'],
    classB: ['PPI-CYP2C19'],
    title: '药效冲突：奥美拉唑会削弱氯吡格雷防血栓效果',
    summary: '奥美拉唑强效抑制肝酶 CYP2C19，会阻止氯吡格雷转化为活性形态，增加支架/心血管再堵塞风险。',
    plainExplanation:
      '长辈吃氯吡格雷护血管时，如果配奥美拉唑护胃，会让氯吡格雷药效打折！临床通常建议遵医嘱改用几乎不干扰氯吡格雷的雷贝拉唑或泮托拉唑。',
    referenceNote: '依据：氯吡格雷药品说明书 & 心血管护胃用药指南',
    fixHint: {
      preferAction: 'replace-b',
      replacementDrugId: 'rabeprazole-ec',
      label: '一键替换为雷贝拉唑（遵医嘱参考）',
      description: '将奥美拉唑替换为对氯吡格雷影响极小的雷贝拉唑肠溶片',
    },
  },
  {
    id: 'digoxin-thiazide',
    severity: 'high',
    classA: ['CardiacGlycoside'],
    classB: ['Thiazide'],
    title: '低钾诱发地高辛中毒风险',
    summary: '氢氯噻嗪为排钾利尿剂，血钾偏低时会显著提高心肌对地高辛的敏感度，诱发严重心律失常。',
    plainExplanation:
      '这两个药一起吃容易把身体里的钾排掉，钾一低，地高辛就容易中毒（出现恶心、心跳变慢、看东西发黄绿）。务必遵医嘱定期查电解质并按需补钾！',
    referenceNote: '依据：地高辛与利尿剂联合用药临床监测规范',
  },
  {
    id: 'arb-nsaid-kidney',
    severity: 'medium',
    classA: ['ARB'],
    classB: ['NSAID'],
    title: '降压减弱 + 肾脏负担加重：沙坦类降压药 + 布洛芬',
    summary: '非甾体抗炎药（布洛芬）会收缩肾小动脉，不仅抵消沙坦类降压效果，还会增加老年患者肾损伤风险。',
    plainExplanation:
      '吃厄贝沙坦或缬沙坦降压的老人，如果频繁吃布洛芬止痛，血压容易反弹偏高，还伤肾。建议尽量避免自行服用布洛芬，疼痛持续请咨询医生。',
    referenceNote: '依据：老年高血压合理用药指南',
    fixHint: {
      preferAction: 'remove-b',
      label: '移除布洛芬（避免加重肾负担）',
      description: '从常规清单移除布洛芬缓释胶囊',
    },
  },
  {
    id: 'metformin-alcohol',
    severity: 'medium',
    classA: ['Biguanide'],
    classB: ['AlcoholContaining'],
    title: '二甲双胍 + 含酒精制剂：低血糖与乳酸酸中毒风险',
    summary: '乙醇会抑制肝脏糖异生并干扰乳酸代谢，与二甲双胍合用可诱发严重低血糖或乳酸性酸中毒。',
    plainExplanation:
      '吃二甲双胍控糖期间不能碰含酒精的藿香正气水或酒类，容易突然头晕出冷汗甚至引发乳酸蓄积。',
    referenceNote: '依据：二甲双胍临床应用专家共识',
    fixHint: {
      preferAction: 'remove-b',
      label: '移除含酒精藿香正气水',
      description: '从药单中移除含酒精的藿香正气水',
    },
  },
  {
    id: 'sulfonylurea-fq',
    severity: 'medium',
    classA: ['Sulfonylurea'],
    classB: ['Fluoroquinolone'],
    title: '血糖剧烈波动预警：格列美脲 + 左氧氟沙星',
    summary: '氟喹诺酮类抗菌药与磺脲类降糖药合用，可能导致老年糖尿病患者发生严重且持久的低血糖。',
    plainExplanation:
      '吃格列美脲降糖的同时如果吃左氧氟沙星消炎，血糖可能突然掉得很低，服药期间一定要加密测血糖并备好糖块！',
    referenceNote: '依据：国家药监局氟喹诺酮类药品血糖异常风险提示',
  },
  {
    id: 'antiplatelet-ginkgo',
    severity: 'medium',
    classA: ['Antiplatelet', 'P2Y12'],
    classB: ['HerbBloodMover'],
    title: '轻中度出血倾向叠加：抗血小板药 + 活血中成药',
    summary: '阿司匹林/氯吡格雷与银杏叶、丹参等活血化瘀药同服，会叠加抗血小板效应，增加淤青或胃黏膜出血几率。',
    plainExplanation:
      '西药防血栓药加上银杏叶/丹参滴丸属于“双倍活血”，建议由医生确认是否确需联用，日常留心刷牙出血、黑便或皮肤淤青。',
    referenceNote: '依据：中西药联合使用临床安全提示',
  },
  {
    id: 'tcm-cold-hypertension',
    severity: 'info',
    classA: ['CCB', 'ARB', 'BetaBlocker'],
    classB: ['TcmCold'],
    title: '血压波动提醒：连花清瘟含麻黄，高血压老人慎用',
    summary: '连花清瘟胶囊含有炙麻黄，可能引起血管轻度收缩、血压小幅升高。',
    plainExplanation:
      '长辈有高血压时，如短期吃连花清瘟建议每天早晚多测一次血压，如血压明显升高请及时停用并咨询医生。',
    referenceNote: '依据：连花清瘟胶囊说明书【注意事项】',
  },
  {
    id: 'licorice-thiazide-hypokalemia',
    severity: 'medium',
    classA: ['Thiazide'],
    classB: ['LicoriceCough'],
    title: '低血钾叠加风险：氢氯噻嗪 + 复方甘草片',
    summary: '甘草浸膏具有类盐皮质激素排钾作用，与排钾利尿剂合用会明显加重低血钾与乏力心悸风险。',
    plainExplanation:
      '氢氯噻嗪本身就会排钾，再叠加复方甘草片更容易引起血钾偏低（浑身没劲、心跳不齐），请勿长期联用，咳嗽超过 3 天应及时就医调整止咳药。',
    referenceNote: '依据：复方甘草片及噻嗪类利尿剂说明书【药物相互作用】',
    fixHint: {
      preferAction: 'remove-b',
      label: '移除复方甘草片（避免加重低血钾）',
      description: '移出复方甘草片，建议遵医嘱选用不含甘草浸膏的温和止咳药',
    },
  },
  {
    id: 'licorice-hypertension-caution',
    severity: 'info',
    classA: ['CCB', 'ARB', 'BetaBlocker', 'Thiazide'],
    classB: ['LicoriceCough'],
    title: '高血压老人慎用复方甘草片（勿长期连服）',
    summary: '复方甘草片含甘草浸膏，长期或大剂量服用可引起水钠潴留、血压升高，并含阿片粉有成瘾风险。',
    plainExplanation:
      '长辈有高血压时，复方甘草片只能短期救急止咳（一般不超过 3–5 天），期间多测血压，切勿当作日常润喉糖长期吃。',
    referenceNote: '依据：复方甘草片药品说明书【注意事项】',
  },
]

export const DUPLICATE_CLASS_RULES: Record<
  string,
  {
    title: string
    severity: AlertSeverity
    plainExplanation: string
  }
> = {
  CCB: {
    title: '同类降压药（地平类）重复服用风险！',
    severity: 'high',
    plainExplanation:
      '清单中同时出现了两种“地平”类降压药（同属钙通道阻滞剂），重复叠加会导致血压骤降、站起眼前发黑甚至摔倒骨折！通常只需保留医生最新开具的其中一种。',
  },
  ARB: {
    title: '同类降压药（沙坦类）重复服用风险！',
    severity: 'high',
    plainExplanation:
      '清单中同时有两种“沙坦”类降压药，叠加不仅没有更好疗效，反而会升高血钾、伤肾并引发低血压！请核对旧药盒并仅保留一种。',
  },
  Statin: {
    title: '同类降脂药（他汀类）重复服用！',
    severity: 'high',
    plainExplanation:
      '两种他汀类降脂药严禁同时吃！重复吃会大幅增加肝损伤和肌肉溶解（腿疼无力、尿色变深）风险，请立刻核对保留其中一种。',
  },
  UrateLowering: {
    title: '同类降尿酸药重复叠加！',
    severity: 'high',
    plainExplanation:
      '非布司他与别嘌醇同属抑制尿酸生成药，一般不建议叠加服用，请遵医嘱保留其中一种。',
  },
}
