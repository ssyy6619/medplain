import { TIME_SLOT_META, TIME_SLOT_ORDER } from '../data/drugs'
import type {
  ElderProfile,
  RegimenItem,
  SafetyAuditReport,
  ScheduledDose,
  SlotSchedule,
  TimeSlotId,
} from '../types/med'
import { computeMinSlotGapHours, resolveDrug } from './safetyEngine'

export function buildSlotSchedules(
  regimen: RegimenItem[],
  profile: ElderProfile,
  audit: SafetyAuditReport,
): SlotSchedule[] {
  const highRiskUids = new Set<string>()
  const mediumRiskUids = new Set<string>()
  const splitDangerUids = new Set<string>()

  for (const alert of audit.alerts) {
    for (const uid of alert.involvedUids) {
      if (alert.severity === 'high') highRiskUids.add(uid)
      if (alert.severity === 'medium') mediumRiskUids.add(uid)
      if (alert.type === 'split-danger') splitDangerUids.add(uid)
    }
  }

  const resolved = regimen
    .map((item) => ({ item, drug: resolveDrug(item) }))
    .filter((entry): entry is { item: RegimenItem; drug: NonNullable<ReturnType<typeof resolveDrug>> } =>
      Boolean(entry.drug),
    )

  return TIME_SLOT_ORDER.map((slotId) => {
    const meta = TIME_SLOT_META[slotId]
    const items: ScheduledDose[] = []

    for (const { item, drug } of resolved) {
      if (!item.slots.includes(slotId)) continue

      // Check if this drug successfully satisfies a separation rule against another drug in the regimen
      let separationBadge: string | undefined
      if (drug.separationRules?.length) {
        for (const sepRule of drug.separationRules) {
          const partner = resolved.find(
            (other) =>
              other.item.uid !== item.uid &&
              sepRule.targetClasses.includes(other.drug.drugClass),
          )
          if (partner) {
            const { minGapHours } = computeMinSlotGapHours(
              [slotId],
              partner.item.slots,
              profile.slotTimes,
            )
            if (minGapHours >= sepRule.minHours) {
              const shortPartner = partner.drug.name
                .replace(/左甲状腺素钠片（优甲乐）/g, '优甲乐')
                .replace(/片|胶囊|咀嚼片/g, '')
              separationBadge = `已与${shortPartner}安全错开 ${minGapHours.toFixed(1)}h`
              break
            }
          }
        }
      }

      items.push({
        item,
        drug,
        slotId,
        mealTiming: item.mealTiming,
        separationBadge,
        hasHighRisk: highRiskUids.has(item.uid),
        hasMediumRisk: mediumRiskUids.has(item.uid),
        hasSplitDanger: splitDangerUids.has(item.uid),
      })
    }

    return {
      slotId,
      label: meta.label,
      shortLabel: meta.shortLabel,
      timeText: profile.slotTimes[slotId] || meta.defaultTime,
      subtitle: meta.subtitle,
      items,
    }
  })
}

export function autoOptimizeSchedule(
  regimen: RegimenItem[],
  profile: ElderProfile,
): { updated: RegimenItem[]; changes: string[] } {
  const changes: string[] = []
  const updated = regimen.map((item) => ({ ...item, slots: [...item.slots] }))

  const resolved = updated
    .map((item) => ({ item, drug: resolveDrug(item) }))
    .filter((e): e is { item: RegimenItem; drug: NonNullable<ReturnType<typeof resolveDrug>> } =>
      Boolean(e.drug),
    )

  for (const entry of resolved) {
    if (!entry.drug.separationRules?.length) continue

    for (const rule of entry.drug.separationRules) {
      const partner = resolved.find(
        (other) =>
          other.item.uid !== entry.item.uid &&
          rule.targetClasses.includes(other.drug.drugClass),
      )
      if (!partner) continue

      const { minGapHours } = computeMinSlotGapHours(
        entry.item.slots,
        partner.item.slots,
        profile.slotTimes,
      )

      if (minGapHours < rule.minHours) {
        const movable =
          entry.drug.drugClass === 'Calcium' || entry.drug.drugClass === 'Antacid'
            ? entry
            : partner
        const anchor = movable === entry ? partner : entry

        const candidates: TimeSlotId[] = ['evening', 'noon', 'bedtime']
        for (const cand of candidates) {
          const { minGapHours: newGap } = computeMinSlotGapHours(
            anchor.item.slots,
            [cand],
            profile.slotTimes,
          )
          if (newGap >= rule.minHours) {
            movable.item.slots = [cand]
            changes.push(
              `将「${movable.drug.name}」调整至${TIME_SLOT_META[cand].label}，与「${anchor.drug.name}」错开 ${newGap.toFixed(1)} 小时`,
            )
            break
          }
        }
      }
    }
  }

  return { updated, changes }
}

export function formatDoseText(dose: number, unit: string): string {
  if (dose === 0.5) return `半${unit}`
  if (dose === 1.5) return `1${unit}半`
  return `${dose}${unit}`
}

export function getActiveSlotByHour(hour: number): TimeSlotId {
  if (hour < 7) return 'dawn'
  if (hour < 11) return 'morning'
  if (hour < 16) return 'noon'
  if (hour < 20) return 'evening'
  return 'bedtime'
}
