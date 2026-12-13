import { getDrugById } from '../data/drugs'
import { DUPLICATE_CLASS_RULES, INTERACTION_RULES } from '../data/rules'
import type {
  DrugInfo,
  ElderProfile,
  RegimenItem,
  SafetyAlert,
  SafetyAuditReport,
  TimeSlotId,
} from '../types/med'

export function resolveDrug(item: RegimenItem): DrugInfo | undefined {
  return item.customDrug ?? getDrugById(item.drugId)
}

export function parseTimeToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':')
  const h = Number.parseInt(hStr ?? '0', 10)
  const m = Number.parseInt(mStr ?? '0', 10)
  if (Number.isNaN(h) || Number.isNaN(m)) return 0
  return h * 60 + m
}

export function computeMinSlotGapHours(
  slotsA: TimeSlotId[],
  slotsB: TimeSlotId[],
  slotTimes: Record<TimeSlotId, string>,
): { minGapHours: number; pair?: [TimeSlotId, TimeSlotId] } {
  let minDiff = Infinity
  let closestPair: [TimeSlotId, TimeSlotId] | undefined

  for (const sa of slotsA) {
    for (const sb of slotsB) {
      const ma = parseTimeToMinutes(slotTimes[sa])
      const mb = parseTimeToMinutes(slotTimes[sb])
      const diff = Math.abs(ma - mb) / 60
      if (diff < minDiff) {
        minDiff = diff
        closestPair = [sa, sb]
      }
    }
  }

  return { minGapHours: minDiff, pair: closestPair }
}

function chooseSafeSlotForSeparation(
  anchorSlots: TimeSlotId[],
  minHours: number,
  slotTimes: Record<TimeSlotId, string>,
): TimeSlotId {
  const candidates: TimeSlotId[] = ['evening', 'noon', 'bedtime', 'morning', 'dawn']
  for (const cand of candidates) {
    const { minGapHours } = computeMinSlotGapHours(anchorSlots, [cand], slotTimes)
    if (minGapHours >= minHours) {
      return cand
    }
  }
  return 'evening'
}

export function runSafetyAudit(
  regimen: RegimenItem[],
  profile: ElderProfile,
): SafetyAuditReport {
  const resolved = regimen
    .map((item) => ({ item, drug: resolveDrug(item) }))
    .filter((entry): entry is { item: RegimenItem; drug: DrugInfo } => Boolean(entry.drug))

  const alerts: SafetyAlert[] = []
  const seenAlertIds = new Set<string>()

  const pushAlert = (alert: SafetyAlert) => {
    if (!seenAlertIds.has(alert.id)) {
      seenAlertIds.add(alert.id)
      alerts.push(alert)
    }
  }

  // 1. Formulation split danger (half-pill on controlled/extended/enteric formulation)
  for (const { item, drug } of resolved) {
    const hasFractionalDose = item.dose % 1 !== 0
    if (drug.doNotSplit && hasFractionalDose) {
      pushAlert({
        id: `split-${item.uid}`,
        severity: 'high',
        type: 'split-danger',
        title: `严禁掰开警示：${drug.name}当前设为「${item.dose}${drug.doseUnit}」`,
        summary: `该药属于特殊剂型，绝对禁止掰半、压碎或咀嚼服用！`,
        plainExplanation:
          drug.doNotSplitReason ??
          `${drug.name}的外层有特殊缓释/肠溶包衣，掰成半片会破坏控释结构，引发血药浓度骤升或胃部灼伤。`,
        involvedUids: [item.uid],
        involvedNames: [drug.name],
        referenceNote: `依据：${drug.name}药品说明书【用法用量】`,
        quickFix: {
          label: `一键恢复为整${drug.doseUnit}（${Math.max(1, Math.ceil(item.dose))}${drug.doseUnit}）`,
          description: `恢复整${drug.doseUnit}剂量（如需减量请让医生更换更小规格或可掰开剂型）`,
          actionType: 'adjust-dose-whole',
          targetUid: item.uid,
          newDose: Math.max(1, Math.ceil(item.dose)),
        },
      })
    }
  }

  // 2. Pairwise clinical interaction rules
  for (let i = 0; i < resolved.length; i++) {
    for (let j = i + 1; j < resolved.length; j++) {
      const a = resolved[i]
      const b = resolved[j]

      for (const rule of INTERACTION_RULES) {
        const forward =
          rule.classA.includes(a.drug.drugClass) && rule.classB.includes(b.drug.drugClass)
        const backward =
          rule.classA.includes(b.drug.drugClass) && rule.classB.includes(a.drug.drugClass)

        if (!forward && !backward) continue

        const entryA = forward ? a : b
        const entryB = forward ? b : a
        const pairKey = [entryA.item.uid, entryB.item.uid].sort().join('-')

        let quickFix: SafetyAlert['quickFix']
        if (rule.fixHint) {
          if (rule.fixHint.preferAction === 'remove-b') {
            quickFix = {
              label: rule.fixHint.label,
              description: rule.fixHint.description,
              actionType: 'remove-item',
              targetUid: entryB.item.uid,
            }
          } else if (rule.fixHint.preferAction === 'remove-a') {
            quickFix = {
              label: rule.fixHint.label,
              description: rule.fixHint.description,
              actionType: 'remove-item',
              targetUid: entryA.item.uid,
            }
          } else if (
            rule.fixHint.preferAction === 'replace-b' &&
            rule.fixHint.replacementDrugId
          ) {
            quickFix = {
              label: rule.fixHint.label,
              description: rule.fixHint.description,
              actionType: 'replace-drug',
              targetUid: entryB.item.uid,
              replacementDrugId: rule.fixHint.replacementDrugId,
            }
          }
        }

        pushAlert({
          id: `inter-${rule.id}-${pairKey}`,
          severity: rule.severity,
          type: 'interaction',
          title: rule.title,
          summary: rule.summary,
          plainExplanation: rule.plainExplanation,
          involvedUids: [entryA.item.uid, entryB.item.uid],
          involvedNames: [entryA.drug.name, entryB.drug.name],
          referenceNote: rule.referenceNote,
          quickFix,
        })
      }
    }
  }

  // 3. Duplicate active ingredients (e.g., hidden Acetaminophen across 999 + Gankang + Tylenol)
  const ingredientMap = new Map<string, { item: RegimenItem; drug: DrugInfo }[]>()
  for (const entry of resolved) {
    for (const ing of entry.drug.activeIngredients) {
      const list = ingredientMap.get(ing) ?? []
      list.push(entry)
      ingredientMap.set(ing, list)
    }
  }

  for (const [ingredient, entries] of ingredientMap.entries()) {
    if (entries.length >= 2) {
      const names = entries.map((e) => e.drug.name)
      const uids = entries.map((e) => e.item.uid)
      const isAcetaminophen = ingredient === '对乙酰氨基酚'
      pushAlert({
        id: `dup-ing-${ingredient}`,
        severity: 'high',
        type: 'duplicate-ingredient',
        title: isAcetaminophen
          ? `高危隐形伤肝：多种药物均含「对乙酰氨基酚」`
          : `重复成分警告：多种药物均含「${ingredient}」`,
        summary: `${names.join(' + ')} 含有相同有效成分「${ingredient}」，叠加极易过量中毒！`,
        plainExplanation: isAcetaminophen
          ? `很多中成药感冒冲剂（如999感冒灵）里其实含有西药退烧成分“对乙酰氨基酚”，和感康或退烧片一起吃会导致剂量超标，引发急性肝损伤！感冒药只选 1 种就够了。`
          : `${names.join(' 与 ')} 含有重复的有效成分「${ingredient}」，同时服用等于双倍吃药，请核对后仅保留一种。`,
        involvedUids: uids,
        involvedNames: names,
        referenceNote: '依据：国家药监局复方感冒药合理用药警示',
        quickFix: {
          label: `一键移除重复的「${entries[entries.length - 1].drug.name}」`,
          description: `仅保留 ${entries[0].drug.name}，消除相同成分过量风险`,
          actionType: 'remove-item',
          targetUid: entries[entries.length - 1].item.uid,
        },
      })
    }
  }

  // 4. Duplicate pharmacological class (e.g., two CCBs, two ARBs, two Statins)
  const classMap = new Map<string, { item: RegimenItem; drug: DrugInfo }[]>()
  for (const entry of resolved) {
    const list = classMap.get(entry.drug.drugClass) ?? []
    list.push(entry)
    classMap.set(entry.drug.drugClass, list)
  }

  for (const [drugClass, entries] of classMap.entries()) {
    const dupRule = DUPLICATE_CLASS_RULES[drugClass]
    if (dupRule && entries.length >= 2) {
      const names = entries.map((e) => e.drug.name)
      const uids = entries.map((e) => e.item.uid)
      // Prefer removing the one with split danger or the second entry
      const targetToRemove =
        entries.find((e) => e.drug.doNotSplit && e.item.dose % 1 !== 0) ?? entries[1]
      pushAlert({
        id: `dup-class-${drugClass}`,
        severity: dupRule.severity,
        type: 'duplicate-class',
        title: dupRule.title,
        summary: `同时服用 ${names.join(' 与 ')} 属于同类药物重复叠加。`,
        plainExplanation: dupRule.plainExplanation,
        involvedUids: uids,
        involvedNames: names,
        referenceNote: '依据：临床慢病处方精简与防重复用药原则',
        quickFix: {
          label: `一键移除重复的「${targetToRemove.drug.name}」`,
          description: `移除重复同类药物，避免低血压或不良反应叠加`,
          actionType: 'remove-item',
          targetUid: targetToRemove.item.uid,
        },
      })
    }
  }

  // 5. Timing separation rules (e.g. Levothyroxine + Calcium >= 4h)
  for (let i = 0; i < resolved.length; i++) {
    const a = resolved[i]
    if (!a.drug.separationRules?.length) continue

    for (let j = 0; j < resolved.length; j++) {
      if (i === j) continue
      const b = resolved[j]

      for (const sepRule of a.drug.separationRules) {
        if (!sepRule.targetClasses.includes(b.drug.drugClass)) continue

        const pairKey = [a.item.uid, b.item.uid].sort().join('-')
        const { minGapHours } = computeMinSlotGapHours(
          a.item.slots,
          b.item.slots,
          profile.slotTimes,
        )

        if (minGapHours < sepRule.minHours) {
          // Prefer moving calcium/antacid rather than morning thyroid/bisphosphonate
          const moveTarget =
            b.drug.drugClass === 'Calcium' || b.drug.drugClass === 'Antacid' ? b : a
          const anchor = moveTarget === b ? a : b
          const suggestedSlot = chooseSafeSlotForSeparation(
            anchor.item.slots,
            sepRule.minHours,
            profile.slotTimes,
          )

          pushAlert({
            id: `sep-${pairKey}`,
            severity: 'medium',
            type: 'timing-gap',
            title: `服药间隔不足：${a.drug.name} 与 ${b.drug.name} 仅隔 ${minGapHours.toFixed(1)} 小时`,
            summary: `两者至少需间隔 ${sepRule.minHours} 小时以上，否则会严重影响关键药物吸收！`,
            plainExplanation: sepRule.reason,
            involvedUids: [a.item.uid, b.item.uid],
            involvedNames: [a.drug.name, b.drug.name],
            referenceNote: '依据：药品说明书【药物吸收相互作用】',
            quickFix: {
              label: `一键将「${moveTarget.drug.name}」错峰调整至${suggestedSlot === 'evening' ? '晚餐时段' : suggestedSlot === 'noon' ? '午餐时段' : '睡前时段'}`,
              description: `自动拉开 ≥ ${sepRule.minHours} 小时安全间隔`,
              actionType: 'reschedule-slot',
              targetUid: moveTarget.item.uid,
              newSlots: [suggestedSlot],
            },
          })
        }
      }
    }
  }

  // 6. Special posture reminders (info)
  for (const { item, drug } of resolved) {
    if (drug.specialPosture) {
      pushAlert({
        id: `posture-${item.uid}`,
        severity: 'info',
        type: 'posture',
        title: `特殊服药姿势提醒：${drug.name}`,
        summary: drug.specialPosture,
        plainExplanation: drug.elderTip,
        involvedUids: [item.uid],
        involvedNames: [drug.name],
        referenceNote: `依据：${drug.name}说明书【特别提示】`,
      })
    }
  }

  // Sort alerts: high -> medium -> info
  const severityRank = { high: 0, medium: 1, info: 2 }
  alerts.sort((x, y) => severityRank[x.severity] - severityRank[y.severity])

  const highCount = alerts.filter((a) => a.severity === 'high').length
  const mediumCount = alerts.filter((a) => a.severity === 'medium').length
  const infoCount = alerts.filter((a) => a.severity === 'info').length

  const rawScore = 100 - highCount * 22 - mediumCount * 10 - (highCount === 0 && mediumCount === 0 ? 0 : 2)
  const score = resolved.length === 0 ? 100 : Math.max(12, Math.min(100, rawScore))
  const level: SafetyAuditReport['level'] =
    highCount > 0 ? 'danger' : mediumCount > 0 ? 'caution' : 'safe'

  // Aggregate food taboos
  const tabooMap = new Map<string, Set<string>>()
  for (const { drug } of resolved) {
    for (const taboo of drug.foodTaboos) {
      const set = tabooMap.get(taboo) ?? new Set<string>()
      set.add(drug.name)
      tabooMap.set(taboo, set)
    }
  }
  const foodTaboosSummary = Array.from(tabooMap.entries()).map(([taboo, set]) => ({
    taboo,
    drugs: Array.from(set),
  }))

  // Top 3 red lines for A4 fridge card
  const topRedLines: string[] = []
  const hasNoSplitDrug = resolved.some((e) => e.drug.doNotSplit)
  if (hasNoSplitDrug) {
    const names = resolved
      .filter((e) => e.drug.doNotSplit)
      .map((e) => e.drug.name.replace(/片|胶囊|缓释片|控释片|肠溶片|肠溶胶囊/g, ''))
      .slice(0, 3)
      .join('、')
    topRedLines.push(`【绝对不要掰开/嚼碎】${names}等特殊剂型必须整片/整粒温水吞服！`)
  }
  const hasGrapefruit = foodTaboosSummary.some((t) => t.taboo.includes('西柚'))
  if (hasGrapefruit) {
    topRedLines.push('【忌吃西柚和柚子】降压药/降脂药服药期间切勿吃西柚、柚子或喝西柚汁，防血压骤降！')
  }
  const hasAlcohol = foodTaboosSummary.some((t) => t.taboo.includes('酒'))
  if (hasAlcohol) {
    topRedLines.push('【滴酒不沾】服药期间严禁饮酒、喝藿香正气水或吃含酒精食物，防止危险不良反应！')
  }
  const hasFirstBite = resolved.some((e) => e.item.mealTiming === 'first-bite')
  if (hasFirstBite) {
    topRedLines.push('【第一口饭一起嚼】阿卡波糖必须随第一口主食嚼碎咽下，饭后再吃无效！')
  }
  if (topRedLines.length < 3) {
    topRedLines.push('【漏服不要双倍补】某顿忘了吃若快到下次时间，跳过即可，千万不要一次吃两倍！')
  }
  if (topRedLines.length < 3) {
    topRedLines.push('【加吃新药先核对】感冒、止痛或保健品不要自行叠加，先给家人拍照核对再吃！')
  }

  return {
    score,
    level,
    highCount,
    mediumCount,
    infoCount,
    alerts,
    foodTaboosSummary,
    topRedLines: topRedLines.slice(0, 3),
  }
}
