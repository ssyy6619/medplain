import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  Square,
  Volume2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { MEAL_TIMING_LABELS, TIME_SLOT_META } from '../data/drugs'
import { formatDoseText } from '../engine/scheduler'
import type {
  CheckInState,
  ElderProfile,
  SafetyAuditReport,
  SlotSchedule,
  TimeSlotId,
} from '../types/med'
import {
  buildSingleDoseSpeechScript,
  buildSlotSpeechScript,
  speakChinese,
  stopSpeaking,
} from '../utils/speech'
import { PillIcon } from './PillIcon'

interface ElderCareViewProps {
  profile: ElderProfile
  schedules: SlotSchedule[]
  audit: SafetyAuditReport
  checkIn: CheckInState
  highContrast: boolean
  onToggleHighContrast: () => void
  onCheckInSlot: (slotId: TimeSlotId) => void
  onUndoCheckInSlot: (slotId: TimeSlotId) => void
  onResetTodayCheckIn: () => void
  onBackToCaregiver: () => void
  lastActionToast: string | null
}

export function ElderCareView({
  profile,
  schedules,
  audit,
  checkIn,
  highContrast,
  onToggleHighContrast,
  onCheckInSlot,
  onUndoCheckInSlot,
  onResetTodayCheckIn,
  onBackToCaregiver,
  lastActionToast,
}: ElderCareViewProps) {
  const firstActiveSlot =
    schedules.find((s) => s.items.length > 0)?.slotId ?? 'morning'
  const [selectedSlotId, setSelectedSlotId] = useState<TimeSlotId>(firstActiveSlot)
  const [speechRate, setSpeechRate] = useState<number>(0.78)
  const [speakingText, setSpeakingText] = useState<string | null>(null)
  const [speechFallbackNote, setSpeechFallbackNote] = useState<string | null>(null)
  const [doubleDoseGuardSlot, setDoubleDoseGuardSlot] = useState<TimeSlotId | null>(null)

  useEffect(() => {
    return () => {
      stopSpeaking()
    }
  }, [])

  const currentSlot =
    schedules.find((s) => s.slotId === selectedSlotId) ?? schedules[1]

  const slotsWithMeds = schedules.filter((s) => s.items.length > 0)
  const completedCount = slotsWithMeds.filter(
    (s) => Boolean(checkIn.completedSlots[s.slotId]),
  ).length

  const currentCheckedTime = checkIn.completedSlots[currentSlot.slotId]

  const handleSpeak = (text: string) => {
    setSpeechFallbackNote(null)
    speakChinese(text, speechRate, {
      onStart: (t) => setSpeakingText(t),
      onEnd: () => setSpeakingText(null),
      onUnsupported: (t) => {
        setSpeakingText(t)
        setSpeechFallbackNote('当前浏览器未开启系统语音引擎，已为您切换大字字幕朗读模式。')
      },
    })
  }

  const handleStopSpeak = () => {
    stopSpeaking()
    setSpeakingText(null)
    setSpeechFallbackNote(null)
  }

  const handleCheckInClick = () => {
    if (currentCheckedTime) {
      // Trigger anti-double-dose protective dialog!
      setDoubleDoseGuardSlot(currentSlot.slotId)
      handleSpeak(
        `${profile.name}别着急，今天的${currentSlot.label}您已经在 ${currentCheckedTime} 吃过啦！千万不要重复再吃，喝口温水休息吧。`,
      )
      return
    }
    onCheckInSlot(currentSlot.slotId)
    handleSpeak(
      `太棒了，${profile.name}！今天的${currentSlot.label}已经为您打好勾了，祝您身体健康！`,
    )
  }

  return (
    <div
      className={`min-h-[calc(100vh-70px)] pb-14 transition-colors ${
        highContrast
          ? 'bg-[#0B0D0C] text-[#FFF9D6]'
          : 'bg-[#FBF6EC] text-[#18221E]'
      }`}
    >
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 space-y-6">
        {/* Accessible Toast Banner */}
        {lastActionToast && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-center gap-2.5 rounded-2xl px-5 py-3.5 text-base font-extrabold shadow-md ${
              highContrast
                ? 'bg-[#FFD93D] text-[#111312]'
                : 'bg-[#146B47] text-white'
            }`}
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>{lastActionToast}</span>
          </div>
        )}

        {/* Top Elder Controls: High Contrast, Speech Rate & Reset Demo */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4 border-2 ${
            highContrast
              ? 'bg-[#171B19] border-[#FFD93D]'
              : 'bg-white border-[#E4D9C5] shadow-xs'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleHighContrast}
              className={`min-h-[44px] inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-base font-black transition-all cursor-pointer ${
                highContrast
                  ? 'bg-[#FFD93D] text-[#111312]'
                  : 'bg-[#1C2421] text-[#FFF9D6] hover:bg-[#2F3D38]'
              }`}
            >
              <Eye className="h-5 w-5" />
              {highContrast ? '切回温暖护眼版' : '低视力黑底黄字模式'}
            </button>

            <button
              type="button"
              onClick={() => setSpeechRate((r) => (r < 0.85 ? 0.96 : 0.78))}
              className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-base font-extrabold border-2 cursor-pointer ${
                highContrast
                  ? 'border-[#FFD93D]/80 text-[#FFD93D] bg-black'
                  : 'border-[#D5CCB9] bg-[#F7F2E7] text-[#1C2421]'
              }`}
            >
              语速：{speechRate < 0.85 ? '慢速清晰' : '常规语速'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-base font-extrabold">
            <span className={highContrast ? 'text-[#FFD93D]' : 'text-[#1F5B4D]'}>
              今日进度：{completedCount} / {slotsWithMeds.length || 1} 顿已吃
            </span>
            <button
              type="button"
              disabled={completedCount === 0}
              aria-disabled={completedCount === 0}
              onClick={() => {
                handleStopSpeak()
                setDoubleDoseGuardSlot(null)
                onResetTodayCheckIn()
              }}
              className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-sm font-black border-2 transition-all ${
                completedCount > 0
                  ? highContrast
                    ? 'bg-[#FFD93D] border-[#FFD93D] text-[#111312] hover:bg-[#F5CC22] cursor-pointer'
                    : 'bg-[#EEF6F3] border-[#1F5B4D] text-[#1F5B4D] hover:bg-[#1F5B4D] hover:text-white cursor-pointer'
                  : highContrast
                    ? 'bg-[#171B19] border-[#424B47] text-[#7A847F] cursor-not-allowed'
                    : 'bg-[#F5F1E9] border-[#DFD8CA] text-[#8E9B95] cursor-not-allowed'
              }`}
            >
              <RotateCcw className="h-4 w-4" />
              重置今日打勾
            </button>
          </div>
        </div>

        {/* High Risk Safety Banner for Elders */}
        {audit.highCount > 0 && (
          <div
            className={`rounded-3xl border-3 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              highContrast
                ? 'bg-[#3A0C08] border-[#FF6B57] text-[#FFF5F2]'
                : 'bg-[#FDF0ED] border-[#C84B31] text-[#6B1D0F]'
            }`}
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="h-9 w-9 shrink-0 text-[#C84B31] mt-0.5" />
              <div>
                <h2 className="text-xl sm:text-2xl font-black">
                  先别急着吃！发现 {audit.highCount} 处高危配药冲突
                </h2>
                <p className="mt-1 text-base sm:text-lg font-bold leading-snug">
                  请先联系 {profile.emergencyContactName}（{profile.emergencyContactPhone}）或在子女台排查后再服药。
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBackToCaregiver}
              className="shrink-0 rounded-2xl bg-[#C84B31] px-5 py-3 text-base font-black text-white hover:bg-[#AD3B24] cursor-pointer"
            >
              去排查冲突
            </button>
          </div>
        )}

        {/* Simulated Time-of-Day Switcher */}
        <section aria-label="选择当前服药时段">
          <div className="mb-2.5 flex items-center justify-between">
            <span
              className={`text-base font-extrabold ${
                highContrast ? 'text-[#E7DEAF]' : 'text-[#52615B]'
              }`}
            >
              点击切换时段（可模拟早中晚实景演示）：
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2 sm:gap-3">
            {schedules.map((slot) => {
              const active = slot.slotId === currentSlot.slotId
              const done = Boolean(checkIn.completedSlots[slot.slotId])
              const hasMeds = slot.items.length > 0

              return (
                <button
                  key={slot.slotId}
                  type="button"
                  onClick={() => {
                    handleStopSpeak()
                    setSelectedSlotId(slot.slotId)
                  }}
                  className={`relative flex flex-col items-center justify-center rounded-2xl border-2 px-2 py-3 sm:py-4 transition-all cursor-pointer ${
                    active
                      ? highContrast
                        ? 'bg-[#FFD93D] border-[#FFD93D] text-[#111312] scale-[1.03] shadow-lg'
                        : 'bg-[#1F5B4D] border-[#1F5B4D] text-white scale-[1.03] shadow-md'
                      : highContrast
                        ? 'bg-[#171B19] border-[#424B47] text-[#FFF9D6] hover:border-[#FFD93D]'
                        : 'bg-white border-[#DFD5C3] text-[#1C2421] hover:border-[#1F5B4D]'
                  }`}
                >
                  {done && (
                    <span className="absolute -top-2 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#146B47] text-white shadow-sm">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                  )}
                  <span className="text-lg sm:text-xl font-black">
                    {slot.shortLabel}
                  </span>
                  <span
                    className={`mt-0.5 text-xs sm:text-sm font-bold tabular-nums ${
                      active
                        ? highContrast
                          ? 'text-[#111312]/80'
                          : 'text-white/85'
                        : highContrast
                          ? 'text-[#C8C09B]'
                          : 'text-[#62716B]'
                    }`}
                  >
                    {slot.timeText}
                  </span>
                  <span
                    className={`mt-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                      hasMeds
                        ? active
                          ? highContrast
                            ? 'bg-black/15 text-[#111312]'
                            : 'bg-white/20 text-white'
                          : highContrast
                            ? 'bg-[#FFD93D]/20 text-[#FFD93D]'
                            : 'bg-[#EEF6F3] text-[#1F5B4D]'
                        : 'opacity-50'
                    }`}
                  >
                    {hasMeds ? `${slot.items.length}种` : '无药'}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Big Warm Hero Card with Primary Voice Button */}
        <section
          className={`rounded-3xl border-3 p-6 sm:p-8 ${
            highContrast
              ? 'bg-[#151917] border-[#FFD93D]'
              : 'bg-white border-[#1F5B4D]/35 shadow-sm'
          }`}
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span
                  className={`rounded-xl px-3.5 py-1 text-base font-black ${
                    highContrast
                      ? 'bg-[#FFD93D] text-[#111312]'
                      : 'bg-[#1F5B4D] text-white'
                  }`}
                >
                  {currentSlot.label} · {currentSlot.timeText}
                </span>
                {currentCheckedTime && (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-[#146B47] px-3 py-1 text-base font-black text-white">
                    <CheckCircle2 className="h-5 w-5" />
                    今日 {currentCheckedTime} 已吃过
                  </span>
                )}
              </div>
              <h1 className="mt-3 text-3xl sm:text-4xl font-black tracking-tight">
                {profile.name}，
                {currentSlot.items.length > 0
                  ? `这时段要吃 ${currentSlot.items.length} 种药`
                  : '这时段不用吃药'}
              </h1>
              <p
                className={`mt-1.5 text-lg font-bold ${
                  highContrast ? 'text-[#E7DEAF]' : 'text-[#52615B]'
                }`}
              >
                {currentSlot.subtitle}
              </p>
            </div>

            {speakingText ? (
              <button
                type="button"
                onClick={handleStopSpeak}
                className="inline-flex items-center justify-center gap-3 rounded-2xl bg-[#C84B31] px-6 py-4 text-xl font-black text-white shadow-lg hover:bg-[#B03D25] active:scale-[0.98] transition-all cursor-pointer shrink-0"
              >
                <Square className="h-6 w-6 fill-current" />
                停止语音播报
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  handleSpeak(buildSlotSpeechScript(profile, currentSlot))
                }
                className={`inline-flex items-center justify-center gap-3 rounded-2xl px-6 py-4 text-xl font-black shadow-lg active:scale-[0.98] transition-all cursor-pointer shrink-0 ${
                  highContrast
                    ? 'bg-[#FFD93D] text-[#111312] hover:bg-[#F5CC22]'
                    : 'bg-[#A65C00] text-white hover:bg-[#8A4A00]'
                }`}
              >
                <Volume2 className="h-7 w-7" />
                点我听语音播报
              </button>
            )}
          </div>

          {/* Live Subtitle & Animated Audio Waveform */}
          {speakingText && (
            <div
              className={`mt-5 rounded-2xl border-2 p-4 ${
                highContrast
                  ? 'bg-black border-[#FFD93D] text-[#FFD93D]'
                  : 'bg-[#FFF8EC] border-[#E8C17F] text-[#3F2C0D]'
              }`}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="flex items-end gap-1 h-5" aria-hidden="true">
                  {[0, 150, 300, 100, 250].map((delay, i) => (
                    <span
                      key={i}
                      className={`w-1.5 h-full rounded-full animate-voice-bar ${
                        highContrast ? 'bg-[#FFD93D]' : 'bg-[#D98A1A]'
                      }`}
                      style={{ animationDelay: `${delay}ms` }}
                    />
                  ))}
                </div>
                <span className="text-base font-black">正在大声为您朗读：</span>
              </div>
              <p className="text-xl font-extrabold leading-relaxed">
                “{speakingText}”
              </p>
              {speechFallbackNote && (
                <p className="mt-2 text-sm opacity-80">{speechFallbackNote}</p>
              )}
            </div>
          )}

          {/* Giant Pill Cards */}
          <div className="mt-6 space-y-4">
            {currentSlot.items.length === 0 ? (
              <div
                className={`rounded-3xl border-2 border-dashed p-10 text-center ${
                  highContrast
                    ? 'border-[#FFD93D]/40 text-[#E7DEAF]'
                    : 'border-[#D5CCB9] text-[#5C6B65]'
                }`}
              >
                <p className="text-2xl font-black">本时段无需服药，好好休息吧！</p>
                <p className="mt-2 text-lg font-bold">
                  记得多喝温白开水，可以点击上方切换其它时段查看。
                </p>
              </div>
            ) : (
              currentSlot.items.map((entry, idx) => (
                <article
                  key={`${currentSlot.slotId}-${entry.item.uid}`}
                  className={`rounded-3xl border-2 p-5 sm:p-6 transition-all ${
                    highContrast
                      ? 'bg-[#0F1311] border-[#FFD93D]/70'
                      : entry.hasHighRisk
                        ? 'bg-[#FFF7F5] border-[#C84B31]'
                        : 'bg-[#FAF7F2] border-[#DCD3C4]'
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-4">
                      {/* Giant visual pill box */}
                      <div
                        className={`flex flex-col items-center justify-center rounded-2xl p-3.5 min-w-[104px] border-2 ${
                          highContrast
                            ? 'bg-[#1D221F] border-[#FFD93D]'
                            : 'bg-white border-[#E2D9CA]'
                        }`}
                      >
                        <PillIcon
                          visual={entry.drug.pillVisual}
                          dose={entry.item.dose}
                          size="lg"
                          highContrast={highContrast}
                        />
                        <span
                          className={`mt-1.5 text-sm font-extrabold text-center ${
                            highContrast ? 'text-[#FFD93D]' : 'text-[#4B5A54]'
                          }`}
                        >
                          {entry.drug.pillVisual.label}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-lg font-black ${
                              highContrast
                                ? 'bg-[#FFD93D] text-[#111312]'
                                : 'bg-[#1F5B4D] text-white'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <h2 className="text-2xl sm:text-3xl font-black">
                            {entry.drug.name}
                          </h2>
                        </div>

                        <p
                          className={`text-lg sm:text-xl font-bold ${
                            highContrast ? 'text-[#FFF4B8]' : 'text-[#364841]'
                          }`}
                        >
                          作用：{entry.drug.purposePlain}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span
                            className={`rounded-xl px-4 py-1.5 text-xl sm:text-2xl font-black ${
                              highContrast
                                ? 'bg-[#FFD93D] text-[#111312]'
                                : 'bg-[#1F5B4D] text-white'
                            }`}
                          >
                            吃 {formatDoseText(entry.item.dose, entry.drug.doseUnit)}
                          </span>
                          <span
                            className={`rounded-xl px-3.5 py-1.5 text-lg font-extrabold border-2 ${
                              highContrast
                                ? 'border-[#FFD93D] text-[#FFD93D]'
                                : 'border-[#1F5B4D]/30 bg-white text-[#1F5B4D]'
                            }`}
                          >
                            {MEAL_TIMING_LABELS[entry.mealTiming]}
                          </span>
                          {entry.drug.doNotSplit && (
                            <span className="rounded-xl bg-[#C84B31] px-3.5 py-1.5 text-lg font-black text-white">
                              整{entry.drug.doseUnit}吞 · 别掰开
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleSpeak(
                          buildSingleDoseSpeechScript(
                            profile,
                            entry,
                            currentSlot.label,
                          ),
                        )
                      }
                      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-lg font-black border-2 shrink-0 cursor-pointer ${
                        highContrast
                          ? 'bg-[#222825] border-[#FFD93D] text-[#FFD93D] hover:bg-[#FFD93D] hover:text-[#111312]'
                          : 'bg-white border-[#7A4500] text-[#7A4500] hover:bg-[#FEF6E8]'
                      }`}
                    >
                      <Volume2 className="h-6 w-6" />
                      听这颗药
                    </button>
                  </div>

                  {/* Elder Tip Strip */}
                  <div
                    className={`mt-4 rounded-2xl px-4 py-3 text-lg font-bold leading-snug ${
                      highContrast
                        ? 'bg-[#1E2421] text-[#FFF8D6]'
                        : 'bg-[#FFF5E4] text-[#5B3D0D]'
                    }`}
                  >
                    暖心叮嘱：{entry.drug.elderTip}
                  </div>
                </article>
              ))
            )}
          </div>

          {/* Big Anti-Double-Dose Check-In Button */}
          {currentSlot.items.length > 0 && (
            <div className="mt-6 pt-5 border-t-2 border-dashed border-current/15 space-y-3">
              <button
                type="button"
                onClick={handleCheckInClick}
                className={`w-full flex items-center justify-center gap-3 rounded-3xl py-5 px-6 text-2xl sm:text-3xl font-black shadow-lg active:scale-[0.99] transition-all cursor-pointer ${
                  currentCheckedTime
                    ? 'bg-[#146B47] text-white hover:bg-[#0F5236]'
                    : highContrast
                      ? 'bg-[#FFD93D] text-[#111312] hover:bg-[#F5CC22]'
                      : 'bg-[#1F5B4D] text-white hover:bg-[#15453A]'
                }`}
              >
                <CheckCircle2 className="h-9 w-9 shrink-0" />
                {currentCheckedTime
                  ? `已吃过啦（今天 ${currentCheckedTime} 已打勾 · 点击核对）`
                  : `我吃完【${currentSlot.label}】的药了，打个勾`}
              </button>
              <p
                className={`text-center text-base font-bold ${
                  highContrast ? 'text-[#D6CEA5]' : 'text-[#5A6A63]'
                }`}
              >
                吃完打勾防忘记；如果过会儿忘了再点一次，系统会自动提醒您“已经吃过，千万别重复吃”！
              </p>
            </div>
          )}
        </section>

        {/* Bottom Emergency Contact Card */}
        <section
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border-2 p-5 ${
            highContrast
              ? 'bg-[#171B19] border-[#FFD93D]/60'
              : 'bg-white border-[#E4D9C5]'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl shrink-0 ${
                highContrast
                  ? 'bg-[#FFD93D] text-[#111312]'
                  : 'bg-[#EEF6F3] text-[#1F5B4D]'
              }`}
            >
              <PhoneCall className="h-7 w-7" />
            </div>
            <div>
              <p className="text-base font-bold opacity-80">
                拿不准药怎么吃？直接联系家人：
              </p>
              <p className="text-2xl font-black">
                {profile.emergencyContactName} · {profile.emergencyContactPhone}
              </p>
            </div>
          </div>
          <a
            href={`tel:${profile.emergencyContactPhone.replace(/[^0-9+]/g, '')}`}
            className={`inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-xl font-black ${
              highContrast
                ? 'bg-[#FFD93D] text-[#111312]'
                : 'bg-[#1F5B4D] text-white hover:bg-[#15453A]'
            }`}
          >
            <PhoneCall className="h-5 w-5" />
            拨给家人
          </a>
        </section>
      </div>

      {/* Anti-Double-Dose Protective Modal */}
      {doubleDoseGuardSlot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="alertdialog"
          aria-modal="true"
          aria-label="防重复吃药保护提醒"
        >
          <div className="w-full max-w-lg rounded-3xl border-4 border-[#C84B31] bg-white p-7 text-[#1C2421] shadow-2xl space-y-5">
            <div className="flex items-center gap-3 text-[#C84B31]">
              <AlertTriangle className="h-12 w-12 shrink-0" />
              <h2 className="text-3xl font-black">您今天已经吃过这顿啦！</h2>
            </div>

            <p className="text-2xl font-bold leading-relaxed text-[#2C3732]">
              {profile.name}别着急，今天的{' '}
              <span className="text-[#1F5B4D] font-black">
                【{TIME_SLOT_META[doubleDoseGuardSlot].label}】
              </span>{' '}
              您已经在{' '}
              <span className="text-[#C84B31] font-black tabular-nums">
                {checkIn.completedSlots[doubleDoseGuardSlot]}
              </span>{' '}
              吃过并打勾了。
              <br />
              <strong className="text-[#C84B31]">千万不要重复吃药哦！</strong>
            </p>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={() => setDoubleDoseGuardSlot(null)}
                className="w-full rounded-2xl bg-[#1F5B4D] py-4 text-2xl font-black text-white hover:bg-[#15453A] cursor-pointer"
              >
                我知道了，不重复吃
              </button>
              <button
                type="button"
                onClick={() => {
                  onUndoCheckInSlot(doubleDoseGuardSlot)
                  setDoubleDoseGuardSlot(null)
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#D8D0C3] py-3 text-base font-bold text-[#5E6D67] hover:bg-[#F5F1E9] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                刚才是不小心误点了，撤销本次打勾
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
