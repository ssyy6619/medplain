import { DRUG_DATABASE } from '../data/drugs'
import type { DrugInfo, MealTiming, RegimenItem, TimeSlotId } from '../types/med'

export interface ParsedPrescriptionResult {
  matched: RegimenItem[]
  unmatchedLines: string[]
}

function parseChineseDose(line: string, fallback: number): number {
  if (/半\s*[片粒袋支丸颗]/.test(line) || /0\.5\s*[片粒袋支丸颗]/.test(line)) {
    return 0.5
  }
  if (/1\.5\s*[片粒袋支丸颗]|一[片粒]半/.test(line)) {
    return 1.5
  }
  const numMatch = line.match(/(\d+(?:\.\d+)?)\s*[片粒袋支丸颗]/)
  if (numMatch) {
    const val = Number.parseFloat(numMatch[1])
    if (!Number.isNaN(val) && val > 0 && val <= 20) return val
  }
  if (/两\s*[片粒袋支丸颗]|二\s*[片粒袋支丸颗]/.test(line)) return 2
  if (/三\s*[片粒袋支丸颗]/.test(line)) return 3
  if (/四\s*[片粒袋支丸颗]/.test(line)) return 4
  if (/一\s*[片粒袋支丸颗]/.test(line)) return 1
  return fallback
}

function parseSlots(line: string, fallback: TimeSlotId[]): TimeSlotId[] {
  const slots: TimeSlotId[] = []
  if (/清晨|空腹|晨起/.test(line)) slots.push('dawn')
  if (/早中晚|一日三次|每天三次|三餐|早午晚/.test(line)) {
    return ['morning', 'noon', 'evening']
  }
  if (/早晚|一日两次|每天两次|每日两次/.test(line)) {
    return ['morning', 'evening']
  }
  if (/早上|早餐|早饭/.test(line) && !slots.includes('dawn')) slots.push('morning')
  if (/中午|午餐|午饭/.test(line)) slots.push('noon')
  if (/晚上|晚餐|晚饭/.test(line)) slots.push('evening')
  if (/睡前|临睡/.test(line)) slots.push('bedtime')

  return slots.length > 0 ? Array.from(new Set(slots)) : fallback
}

function parseMealTiming(line: string, fallback: MealTiming): MealTiming {
  if (/第一口饭|随餐嚼/.test(line)) return 'first-bite'
  if (/空腹/.test(line)) return 'empty-stomach'
  if (/饭前|餐前/.test(line)) return 'before-meal'
  if (/饭后|餐后/.test(line)) return 'after-meal'
  if (/睡前/.test(line)) return 'bedtime'
  return fallback
}

function matchDrugInSegment(segment: string): DrugInfo | undefined {
  const normalized = segment.toLowerCase().replace(/\s+/g, '')
  let bestMatch: DrugInfo | undefined
  let bestLen = 0

  for (const drug of DRUG_DATABASE) {
    const candidates = [drug.name, ...drug.commonNames]
    for (const kw of candidates) {
      const k = kw.toLowerCase()
      if (normalized.includes(k) && k.length > bestLen) {
        bestLen = k.length
        bestMatch = drug
      }
    }
  }
  return bestMatch
}

export function parsePrescriptionText(rawText: string): ParsedPrescriptionResult {
  const segments = rawText
    .split(/[\n；;。]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)

  const matched: RegimenItem[] = []
  const unmatchedLines: string[] = []
  const seenDrugIds = new Set<string>()

  segments.forEach((seg, idx) => {
    // Allow comma-separated pairs inside a single line
    const subParts = seg.split(/[，,]+/).map((p) => p.trim()).filter(Boolean)
    const matchedInSeg: { drug: DrugInfo; text: string }[] = []

    for (const part of subParts) {
      const d = matchDrugInSegment(part)
      if (d) {
        matchedInSeg.push({ drug: d, text: part })
      } else if (matchedInSeg.length > 0) {
        // Attach dosage details to preceding matched drug in same line
        matchedInSeg[matchedInSeg.length - 1].text += ' ' + part
      }
    }

    if (matchedInSeg.length === 0) {
      const direct = matchDrugInSegment(seg)
      if (direct) {
        matchedInSeg.push({ drug: direct, text: seg })
      } else {
        unmatchedLines.push(seg)
        return
      }
    }

    for (const { drug, text } of matchedInSeg) {
      if (seenDrugIds.has(drug.id)) continue
      seenDrugIds.add(drug.id)

      // Strip matched drug names & aliases before parsing dose numbers (e.g., avoid "D3片" -> 3片)
      let doseText = text
      const tokensToStrip = [drug.name, ...drug.commonNames].sort(
        (a, b) => b.length - a.length,
      )
      for (const token of tokensToStrip) {
        if (token) {
          doseText = doseText.split(token).join(' ')
        }
      }

      const dose = parseChineseDose(doseText, drug.defaultDose)
      const slots = parseSlots(text, drug.defaultSlots)
      const mealTiming = parseMealTiming(text, drug.defaultMealTiming)

      matched.push({
        uid: `parsed-${drug.id}-${Date.now()}-${idx}`,
        drugId: drug.id,
        dose,
        slots,
        mealTiming,
      })
    }
  })

  return { matched, unmatchedLines }
}
