import { useEffect, useMemo, useState } from 'react'
import { AddDrugModal } from './components/AddDrugModal'
import { CaregiverWorkbench } from './components/CaregiverWorkbench'
import { ElderCareView } from './components/ElderCareView'
import { FridgeCardView } from './components/FridgeCardView'
import { ImpactComparisonView } from './components/ImpactComparisonView'
import { TopNav, type AppView } from './components/TopNav'
import { getDrugById } from './data/drugs'
import { INITIAL_FEEDBACK, PRESET_SCENARIOS } from './data/presets'
import { runSafetyAudit } from './engine/safetyEngine'
import { autoOptimizeSchedule, buildSlotSchedules } from './engine/scheduler'
import type {
  CheckInState,
  ElderProfile,
  FeedbackEntry,
  QuickFixAction,
  RegimenItem,
  TimeSlotId,
} from './types/med'

const CHECKIN_STORAGE_KEY = 'medplain_checkin_v1'
const FEEDBACK_STORAGE_KEY = 'medplain_feedback_v1'

function getTodayStr(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getCurrentHHMM(): string {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

function loadCheckIn(): CheckInState {
  const today = getTodayStr()
  try {
    const raw = localStorage.getItem(CHECKIN_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as CheckInState
      if (parsed.date === today && parsed.completedSlots) {
        return parsed
      }
    }
  } catch {
    // ignore storage errors
  }
  return { date: today, completedSlots: {} }
}

function loadFeedback(): FeedbackEntry[] {
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as FeedbackEntry[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_FEEDBACK
}

export default function App() {
  const initialPreset = PRESET_SCENARIOS[0]
  const [activeView, setActiveView] = useState<AppView>('caregiver')
  const [activePresetId, setActivePresetId] = useState<string>(initialPreset.id)
  const [profile, setProfile] = useState<ElderProfile>(initialPreset.profile)
  const [regimen, setRegimen] = useState<RegimenItem[]>(initialPreset.regimen)
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [highContrastElder, setHighContrastElder] = useState(false)
  const [checkIn, setCheckIn] = useState<CheckInState>(() => loadCheckIn())
  const [feedbackList, setFeedbackList] = useState<FeedbackEntry[]>(() =>
    loadFeedback(),
  )
  const [lastActionToast, setLastActionToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setLastActionToast(msg)
  }

  useEffect(() => {
    if (!lastActionToast) return
    const timer = window.setTimeout(() => setLastActionToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [lastActionToast])

  useEffect(() => {
    try {
      localStorage.setItem(CHECKIN_STORAGE_KEY, JSON.stringify(checkIn))
    } catch {
      // ignore storage errors
    }
  }, [checkIn])

  useEffect(() => {
    try {
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(feedbackList))
    } catch {
      // ignore storage errors
    }
  }, [feedbackList])

  const audit = useMemo(
    () => runSafetyAudit(regimen, profile),
    [regimen, profile],
  )

  const schedules = useMemo(
    () => buildSlotSchedules(regimen, profile, audit),
    [regimen, profile, audit],
  )

  const handleSelectPreset = (presetId: string) => {
    const found = PRESET_SCENARIOS.find((p) => p.id === presetId)
    if (!found) return
    setActivePresetId(found.id)
    setProfile({ ...found.profile, slotTimes: { ...found.profile.slotTimes } })
    setRegimen(found.regimen.map((r) => ({ ...r, slots: [...r.slots] })))
    setCheckIn({ date: getTodayStr(), completedSlots: {} })
    showToast(`已载入演示场景：「${found.title}」`)
  }

  const handleUpdateRegimenItem = (uid: string, patch: Partial<RegimenItem>) => {
    setRegimen((prev) =>
      prev.map((item) => (item.uid === uid ? { ...item, ...patch } : item)),
    )
  }

  const handleRemoveRegimenItem = (uid: string) => {
    setRegimen((prev) => prev.filter((item) => item.uid !== uid))
    showToast('已从药单中移除该药品，安全评分已实时更新。')
  }

  const handleAddItems = (items: RegimenItem[]) => {
    setRegimen((prev) => [...prev, ...items])
    showToast(`已成功加入 ${items.length} 种药品并完成实时安全体检！`)
  }

  const handleApplyQuickFix = (fix: QuickFixAction) => {
    if (fix.actionType === 'remove-item') {
      setRegimen((prev) => prev.filter((item) => item.uid !== fix.targetUid))
      showToast(`已采纳建议：${fix.description}`)
      return
    }

    if (fix.actionType === 'adjust-dose-whole' && fix.newDose) {
      setRegimen((prev) =>
        prev.map((item) =>
          item.uid === fix.targetUid ? { ...item, dose: fix.newDose! } : item,
        ),
      )
      showToast(`已修正剂型风险：${fix.description}`)
      return
    }

    if (fix.actionType === 'replace-drug' && fix.replacementDrugId) {
      const replacement = getDrugById(fix.replacementDrugId)
      if (!replacement) return
      setRegimen((prev) =>
        prev.map((item) =>
          item.uid === fix.targetUid
            ? {
                ...item,
                drugId: replacement.id,
                customDrug: undefined,
                dose: replacement.defaultDose,
                slots: [...replacement.defaultSlots],
                mealTiming: replacement.defaultMealTiming,
              }
            : item,
        ),
      )
      showToast(`已完成安全方案替换：${fix.description}`)
      return
    }

    if (fix.actionType === 'reschedule-slot' && fix.newSlots) {
      setRegimen((prev) =>
        prev.map((item) =>
          item.uid === fix.targetUid
            ? { ...item, slots: [...fix.newSlots!] }
            : item,
        ),
      )
      showToast(`已完成错峰排班：${fix.description}`)
    }
  }

  const handleAutoStagger = () => {
    const { updated, changes } = autoOptimizeSchedule(regimen, profile)
    if (changes.length > 0) {
      setRegimen(updated)
      showToast(`自动错峰完成：${changes[0]}`)
    } else {
      showToast('当前各药品服药时间间隔已处于安全状态！')
    }
  }

  const handleCheckInSlot = (slotId: TimeSlotId) => {
    const nowText = getCurrentHHMM()
    setCheckIn((prev) => ({
      date: getTodayStr(),
      completedSlots: {
        ...prev.completedSlots,
        [slotId]: nowText,
      },
    }))
  }

  const handleUndoCheckInSlot = (slotId: TimeSlotId) => {
    setCheckIn((prev) => {
      const next = { ...prev.completedSlots }
      delete next[slotId]
      return { date: getTodayStr(), completedSlots: next }
    })
  }

  const handleResetTodayCheckIn = () => {
    setCheckIn({ date: getTodayStr(), completedSlots: {} })
    showToast('已清空今日打勾，可再次演示「防重复吃药」提醒。')
  }

  const handleAddFeedback = (entry: Omit<FeedbackEntry, 'id' | 'date'>) => {
    const newEntry: FeedbackEntry = {
      ...entry,
      id: `fb-${Date.now()}`,
      date: getTodayStr(),
    }
    setFeedbackList((prev) => [newEntry, ...prev])
  }

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav
        activeView={activeView}
        onChangeView={setActiveView}
        audit={audit}
        elderName={profile.name}
        highContrastElder={highContrastElder}
      />

      <main className="flex-1">
        {activeView === 'caregiver' && (
          <CaregiverWorkbench
            activePresetId={activePresetId}
            profile={profile}
            regimen={regimen}
            audit={audit}
            schedules={schedules}
            onSelectPreset={handleSelectPreset}
            onUpdateProfile={setProfile}
            onUpdateRegimenItem={handleUpdateRegimenItem}
            onRemoveRegimenItem={handleRemoveRegimenItem}
            onApplyQuickFix={handleApplyQuickFix}
            onAutoStagger={handleAutoStagger}
            onOpenAddModal={() => setAddModalOpen(true)}
            onSwitchView={setActiveView}
            lastActionToast={lastActionToast}
          />
        )}

        {activeView === 'elder' && (
          <ElderCareView
            profile={profile}
            schedules={schedules}
            audit={audit}
            checkIn={checkIn}
            highContrast={highContrastElder}
            onToggleHighContrast={() => setHighContrastElder((v) => !v)}
            onCheckInSlot={handleCheckInSlot}
            onUndoCheckInSlot={handleUndoCheckInSlot}
            onResetTodayCheckIn={handleResetTodayCheckIn}
            onBackToCaregiver={() => setActiveView('caregiver')}
            lastActionToast={lastActionToast}
          />
        )}

        {activeView === 'card' && (
          <FridgeCardView
            profile={profile}
            schedules={schedules}
            audit={audit}
          />
        )}

        {activeView === 'impact' && (
          <ImpactComparisonView
            profile={profile}
            regimen={regimen}
            audit={audit}
            schedules={schedules}
            feedbackList={feedbackList}
            onAddFeedback={handleAddFeedback}
          />
        )}
      </main>

      <footer className="no-print border-t border-[#E5DED2] bg-white/70 py-4 text-center text-xs text-[#6B7A74]">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            药明白 MedPlain · 银发居家用药安全体检、可视化吃药表与语音关怀助手（社会公益赛道）
          </span>
          <span>
            纯本地零隐私上传 · 仅作居家整理与风险初筛，不替代执业医师/药师面诊
          </span>
        </div>
      </footer>

      <AddDrugModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        existingDrugIds={regimen.map((r) => r.drugId)}
        onAddItems={handleAddItems}
      />
    </div>
  )
}
