import { MEAL_TIMING_LABELS } from '../data/drugs'
import { formatDoseText } from '../engine/scheduler'
import type { ElderProfile, ScheduledDose, SlotSchedule } from '../types/med'

export interface SpeechCallbacks {
  onStart?: (text: string) => void
  onEnd?: () => void
  onUnsupported?: (text: string) => void
}

let activeFallbackTimer: number | null = null

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function stopSpeaking(): void {
  if (activeFallbackTimer !== null) {
    window.clearTimeout(activeFallbackTimer)
    activeFallbackTimer = null
  }
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel()
  }
}

export function speakChinese(
  text: string,
  rate = 0.82,
  callbacks?: SpeechCallbacks,
): void {
  stopSpeaking()

  const startVisualFallback = () => {
    callbacks?.onUnsupported?.(text)
    const durationMs = Math.max(5500, Math.min(22000, text.length * 160))
    activeFallbackTimer = window.setTimeout(() => {
      activeFallbackTimer = null
      callbacks?.onEnd?.()
    }, durationMs)
  }

  if (!isSpeechSupported()) {
    startVisualFallback()
    return
  }

  const startedAt = Date.now()
  let settled = false

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'zh-CN'
  utterance.rate = rate
  utterance.pitch = 1.0

  const voices = window.speechSynthesis.getVoices()
  const zhVoice =
    voices.find((v) => v.lang.toLowerCase().startsWith('zh-cn')) ??
    voices.find((v) => v.lang.toLowerCase().startsWith('zh'))
  if (zhVoice) {
    utterance.voice = zhVoice
  }

  utterance.onstart = () => {
    callbacks?.onStart?.(text)
  }

  utterance.onend = () => {
    if (settled) return
    settled = true
    // Real Chinese speech takes multiple seconds; instant onend means OS TTS is unavailable
    if (Date.now() - startedAt < 600) {
      startVisualFallback()
    } else {
      callbacks?.onEnd?.()
    }
  }

  utterance.onerror = () => {
    if (settled) return
    settled = true
    // If browser TTS fails immediately (e.g. headless/no OS voice), keep large subtitle mode active
    if (Date.now() - startedAt < 800) {
      startVisualFallback()
    } else {
      callbacks?.onEnd?.()
    }
  }

  callbacks?.onStart?.(text)
  try {
    window.speechSynthesis.speak(utterance)
    // If browser has 0 voices and never starts speaking within 600ms, show helpful subtitle note
    if (voices.length === 0) {
      activeFallbackTimer = window.setTimeout(() => {
        if (!window.speechSynthesis.speaking && !settled) {
          settled = true
          startVisualFallback()
        }
      }, 600)
    }
  } catch {
    startVisualFallback()
  }
}

export function buildSlotSpeechScript(
  profile: ElderProfile,
  slot: SlotSchedule,
): string {
  if (slot.items.length === 0) {
    return `${profile.name}您好，${slot.label}目前不需要吃药，您可以放心休息，记得多喝温水。`
  }

  const header = `${profile.name}您好，现在是${slot.label}，大约${slot.timeText}，一共有 ${slot.items.length} 种药要吃。`
  const details = slot.items.map((entry, idx) => {
    const doseText = formatDoseText(entry.item.dose, entry.drug.doseUnit)
    const mealText = MEAL_TIMING_LABELS[entry.mealTiming]
    const tabooNote =
      entry.drug.foodTaboos.length > 0
        ? `请注意：${entry.drug.foodTaboos[0]}。`
        : ''
    const splitNote = entry.drug.doNotSplit ? '切记整片吞服，不要掰开。' : ''
    return `第 ${idx + 1} 种，${entry.drug.name}，外观是${entry.drug.pillVisual.label}，${mealText}，每次吃 ${doseText}。${splitNote}${tabooNote}`
  })

  return `${header} ${details.join(' ')} 吃完后请点一下屏幕上的绿色大按钮打个勾哦。`
}

export function buildSingleDoseSpeechScript(
  profile: ElderProfile,
  doseEntry: ScheduledDose,
  slotLabel: string,
): string {
  const doseText = formatDoseText(doseEntry.item.dose, doseEntry.drug.doseUnit)
  const mealText = MEAL_TIMING_LABELS[doseEntry.mealTiming]
  return `${profile.name}，这是${slotLabel}要吃的${doseEntry.drug.name}，用来${doseEntry.drug.purposePlain}。外观是${doseEntry.drug.pillVisual.label}，${mealText}，每次吃 ${doseText}。小叮嘱：${doseEntry.drug.elderTip}`
}
