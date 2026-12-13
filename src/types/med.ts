export type DrugCategory =
  | '降压'
  | '降糖'
  | '心血管'
  | '感冒止痛'
  | '抗感染'
  | '胃肠消化'
  | '骨科维生素'
  | '慢病其他'

export type PillShape =
  | 'round'
  | 'scored-round'
  | 'oval'
  | 'capsule'
  | 'softgel'
  | 'sachet'
  | 'vial'
  | 'drop-pill'

export type MealTiming =
  | 'empty-stomach'
  | 'before-meal'
  | 'first-bite'
  | 'after-meal'
  | 'anytime'
  | 'bedtime'

export type TimeSlotId = 'dawn' | 'morning' | 'noon' | 'evening' | 'bedtime'

export type FormulationType =
  | 'standard'
  | 'extended-release'
  | 'controlled-release'
  | 'enteric-coated'
  | 'chewable'
  | 'liquid'
  | 'granule'
  | 'sublingual'

export interface PillVisual {
  shape: PillShape
  colorPrimary: string
  colorSecondary?: string
  label: string
}

export interface SeparationRule {
  targetClasses: string[]
  minHours: number
  reason: string
}

export interface DrugInfo {
  id: string
  name: string
  commonNames: string[]
  category: DrugCategory
  drugClass: string
  activeIngredients: string[]
  formulation: FormulationType
  doNotSplit: boolean
  doNotSplitReason?: string
  defaultDose: number
  doseUnit: string
  defaultSlots: TimeSlotId[]
  defaultMealTiming: MealTiming
  pillVisual: PillVisual
  purposePlain: string
  elderTip: string
  foodTaboos: string[]
  specialPosture?: string
  separationRules?: SeparationRule[]
  rawLeafletExcerpt: string
}

export interface RegimenItem {
  uid: string
  drugId: string
  customDrug?: DrugInfo
  dose: number
  slots: TimeSlotId[]
  mealTiming: MealTiming
  note?: string
}

export type AlertSeverity = 'high' | 'medium' | 'info'

export type AlertType =
  | 'interaction'
  | 'duplicate-ingredient'
  | 'duplicate-class'
  | 'split-danger'
  | 'timing-gap'
  | 'food-taboo'
  | 'posture'

export interface QuickFixAction {
  label: string
  description: string
  actionType: 'remove-item' | 'replace-drug' | 'adjust-dose-whole' | 'reschedule-slot'
  targetUid: string
  replacementDrugId?: string
  newDose?: number
  newSlots?: TimeSlotId[]
}

export interface SafetyAlert {
  id: string
  severity: AlertSeverity
  type: AlertType
  title: string
  summary: string
  plainExplanation: string
  involvedUids: string[]
  involvedNames: string[]
  referenceNote: string
  quickFix?: QuickFixAction
}

export interface ElderProfile {
  name: string
  age: number
  conditions: string[]
  emergencyContactName: string
  emergencyContactPhone: string
  slotTimes: Record<TimeSlotId, string>
}

export interface ScheduledDose {
  item: RegimenItem
  drug: DrugInfo
  slotId: TimeSlotId
  mealTiming: MealTiming
  separationBadge?: string
  hasHighRisk: boolean
  hasMediumRisk: boolean
  hasSplitDanger: boolean
}

export interface SlotSchedule {
  slotId: TimeSlotId
  label: string
  shortLabel: string
  timeText: string
  subtitle: string
  items: ScheduledDose[]
}

export interface SafetyAuditReport {
  score: number
  level: 'safe' | 'caution' | 'danger'
  highCount: number
  mediumCount: number
  infoCount: number
  alerts: SafetyAlert[]
  foodTaboosSummary: { taboo: string; drugs: string[] }[]
  topRedLines: string[]
}

export interface PresetScenario {
  id: string
  badge: string
  badgeTone: 'danger' | 'safe' | 'warning'
  title: string
  subtitle: string
  story: string
  profile: ElderProfile
  regimen: RegimenItem[]
}

export interface CheckInState {
  date: string
  completedSlots: Partial<Record<TimeSlotId, string>>
}

export interface FeedbackEntry {
  id: string
  author: string
  role: string
  date: string
  comment: string
  rating: number
  isSample?: boolean
}
