import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  Plus,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  Volume2,
  Wand2,
} from 'lucide-react'
import { useState } from 'react'
import {
  MEAL_TIMING_LABELS,
  TIME_SLOT_META,
  TIME_SLOT_ORDER,
} from '../data/drugs'
import { PRESET_SCENARIOS } from '../data/presets'
import { resolveDrug } from '../engine/safetyEngine'
import { formatDoseText } from '../engine/scheduler'
import type {
  ElderProfile,
  MealTiming,
  QuickFixAction,
  RegimenItem,
  SafetyAuditReport,
  SlotSchedule,
  TimeSlotId,
} from '../types/med'
import { PillIcon } from './PillIcon'
import type { AppView } from './TopNav'

interface CaregiverWorkbenchProps {
  activePresetId: string
  profile: ElderProfile
  regimen: RegimenItem[]
  audit: SafetyAuditReport
  schedules: SlotSchedule[]
  onSelectPreset: (presetId: string) => void
  onUpdateProfile: (next: ElderProfile) => void
  onUpdateRegimenItem: (uid: string, patch: Partial<RegimenItem>) => void
  onRemoveRegimenItem: (uid: string) => void
  onApplyQuickFix: (fix: QuickFixAction) => void
  onAutoStagger: () => void
  onOpenAddModal: () => void
  onSwitchView: (view: AppView) => void
  lastActionToast: string | null
}

export function CaregiverWorkbench({
  activePresetId,
  profile,
  regimen,
  audit,
  schedules,
  onSelectPreset,
  onUpdateProfile,
  onUpdateRegimenItem,
  onRemoveRegimenItem,
  onApplyQuickFix,
  onAutoStagger,
  onOpenAddModal,
  onSwitchView,
  lastActionToast,
}: CaregiverWorkbenchProps) {
  const [showProfileEditor, setShowProfileEditor] = useState(false)
  const [activeSubTab, setActiveSubTab] = useState<'pillbox' | 'editor'>('pillbox')

  const hasTimingGapAlert = audit.alerts.some((a) => a.type === 'timing-gap')

  const toggleItemSlot = (item: RegimenItem, slotId: TimeSlotId) => {
    const exists = item.slots.includes(slotId)
    const nextSlots = exists
      ? item.slots.length > 1
        ? item.slots.filter((s) => s !== slotId)
        : item.slots
      : [...item.slots, slotId]
    onUpdateRegimenItem(item.uid, { slots: nextSlots })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Live Feedback Toast */}
      {lastActionToast && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#1F5B4D] px-4 py-3 text-sm font-bold text-white shadow-md">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-[#9AE3C8] shrink-0" />
            <span>{lastActionToast}</span>
          </div>
        </div>
      )}

      {/* Hero Scenario Switcher Strip */}
      <section className="rounded-3xl border border-[#E2DACB] bg-white p-5 sm:p-6 shadow-xs bg-paper-grid">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF6F3] px-3 py-1 text-xs font-extrabold text-[#1F5B4D] border border-[#C9E2D9]">
              <Sparkles className="h-3.5 w-3.5" />
              一分钟体验：选择典型家庭场景，立即开启居家用药安全体检
            </div>
            <h1 className="mt-2.5 text-2xl sm:text-3xl font-black tracking-tight text-[#1C2421]">
              把密密麻麻的小字说明书，变成有温度的居家明白卡
            </h1>
            <p className="mt-1 text-sm text-[#566660] max-w-3xl">
              面向独居/慢病长辈与在外求学的子女。纯本地规则引擎秒级拦截药物冲突、控释片误掰与重复用药，并一键生成「长辈大字语音端」与「A4 冰箱贴」。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F5B4D] px-4 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-[#15453A] active:scale-[0.98] transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              加药 / 导入微信医嘱
            </button>
            <button
              type="button"
              onClick={() => setShowProfileEditor((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D0C3] bg-white px-3.5 py-2.5 text-sm font-bold text-[#3D4D46] hover:bg-[#F5F1E9] cursor-pointer"
            >
              <UserRound className="h-4 w-4" />
              长辈信息
            </button>
          </div>
        </div>

        {/* 3 Preset Cards */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          {PRESET_SCENARIOS.map((preset) => {
            const selected = activePresetId === preset.id
            const badgeStyle =
              preset.badgeTone === 'danger'
                ? 'bg-[#FDF0ED] text-[#C84B31] border-[#F3C5BA]'
                : preset.badgeTone === 'warning'
                  ? 'bg-[#FEF6E8] text-[#B86E0B] border-[#F1D5A5]'
                  : 'bg-[#EAF5F0] text-[#1F5B4D] border-[#BFE0D4]'

            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                className={`group text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                  selected
                    ? 'border-[#1F5B4D] bg-[#F7FBF9] ring-2 ring-[#1F5B4D]/20 shadow-sm'
                    : 'border-[#E6DFD3] bg-white/95 hover:border-[#1F5B4D]/45 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${badgeStyle}`}
                  >
                    {preset.badge}
                  </span>
                  {selected && (
                    <span className="text-[11px] font-extrabold text-[#1F5B4D]">
                      当前演示
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-sm font-extrabold text-[#1C2421] group-hover:text-[#1F5B4D]">
                  {preset.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#5C6B65] line-clamp-2">
                  {preset.subtitle}
                </p>
              </button>
            )
          })}
        </div>

        {/* Collapsible Profile Editor */}
        {showProfileEditor && (
          <div className="mt-4 rounded-2xl border border-[#DCE5E0] bg-[#F8FBF9] p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-bold text-[#4A5953] mb-1">
                  长辈称呼（用于语音与冰箱贴）
                </label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) =>
                    onUpdateProfile({ ...profile, name: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#D8D0C3] bg-white px-3 py-2 text-sm font-bold outline-none focus:border-[#1F5B4D]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4A5953] mb-1">
                  年龄
                </label>
                <input
                  type="number"
                  value={profile.age}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      age: Number(e.target.value) || 70,
                    })
                  }
                  className="w-full rounded-xl border border-[#D8D0C3] bg-white px-3 py-2 text-sm font-bold outline-none focus:border-[#1F5B4D]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4A5953] mb-1">
                  紧急联系人
                </label>
                <input
                  type="text"
                  value={profile.emergencyContactName}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      emergencyContactName: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#D8D0C3] bg-white px-3 py-2 text-sm font-bold outline-none focus:border-[#1F5B4D]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4A5953] mb-1">
                  紧急联系电话
                </label>
                <input
                  type="text"
                  value={profile.emergencyContactPhone}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      emergencyContactPhone: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#D8D0C3] bg-white px-3 py-2 text-sm font-bold outline-none focus:border-[#1F5B4D]"
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Main 2-Column Layout: Left Safety Audit (5 cols), Right 5-Slot Pillbox & Editor (7 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: SAFETY AUDIT ENGINE */}
        <section className="lg:col-span-5 space-y-4">
          {/* Score Card */}
          <div
            className={`rounded-3xl border p-5 shadow-xs transition-colors ${
              audit.level === 'danger'
                ? 'border-[#F0BFB4] bg-gradient-to-br from-[#FFF5F2] to-white'
                : audit.level === 'caution'
                  ? 'border-[#EED2A0] bg-gradient-to-br from-[#FFF9EE] to-white'
                  : 'border-[#BFE0D4] bg-gradient-to-br from-[#EEF8F4] to-white'
            }`}
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#61716A]">
                  居家用药安全体检得分
                </span>
                <div className="mt-1 flex items-baseline gap-2">
                  <span
                    className={`text-5xl font-black tabular-nums ${
                      audit.level === 'danger'
                        ? 'text-[#C84B31]'
                        : audit.level === 'caution'
                          ? 'text-[#C2780E]'
                          : 'text-[#1F5B4D]'
                    }`}
                  >
                    {audit.score}
                  </span>
                  <span className="text-sm font-bold text-[#61716A]">/ 100 分</span>
                </div>
                <p className="mt-1.5 text-sm font-extrabold text-[#1C2421]">
                  {audit.level === 'danger'
                    ? `拦截到 ${audit.highCount} 项高危用药隐患，请立即排查！`
                    : audit.level === 'caution'
                      ? `发现 ${audit.mediumCount} 项间隔/搭配提醒，建议一键优化`
                      : `当前 ${regimen.length} 种药品无已知高危冲突，可放心生成明白卡`}
                </p>
              </div>

              <div
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${
                  audit.level === 'danger'
                    ? 'bg-[#C84B31] text-white'
                    : audit.level === 'caution'
                      ? 'bg-[#D98A1A] text-white'
                      : 'bg-[#1F5B4D] text-white'
                }`}
              >
                {audit.level === 'danger' ? (
                  <ShieldAlert className="h-9 w-9" />
                ) : audit.level === 'caution' ? (
                  <AlertTriangle className="h-9 w-9" />
                ) : (
                  <ShieldCheck className="h-9 w-9" />
                )}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-white/90 px-3 py-2 border border-black/5">
                <div className="text-[11px] font-bold text-[#6B7A74]">高危冲突</div>
                <div className="text-lg font-black tabular-nums text-[#C84B31]">
                  {audit.highCount} 项
                </div>
              </div>
              <div className="rounded-xl bg-white/90 px-3 py-2 border border-black/5">
                <div className="text-[11px] font-bold text-[#6B7A74]">间隔/慎用</div>
                <div className="text-lg font-black tabular-nums text-[#C2780E]">
                  {audit.mediumCount} 项
                </div>
              </div>
              <div className="rounded-xl bg-white/90 px-3 py-2 border border-black/5">
                <div className="text-[11px] font-bold text-[#6B7A74]">饮食红线</div>
                <div className="text-lg font-black tabular-nums text-[#1F5B4D]">
                  {audit.foodTaboosSummary.length} 条
                </div>
              </div>
            </div>

            {hasTimingGapAlert && (
              <button
                type="button"
                onClick={onAutoStagger}
                className="mt-3.5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#D98A1A] px-4 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-[#BD7510] cursor-pointer"
              >
                <Wand2 className="h-4 w-4" />
                一键自动智能错峰排班（拉开安全吸收间隔）
              </button>
            )}
          </div>

          {/* Alerts List */}
          <div className="space-y-3">
            {audit.alerts.length === 0 ? (
              <div className="rounded-3xl border border-[#CBE2D9] bg-white p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF5F0] text-[#1F5B4D]">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h3 className="mt-3 text-base font-extrabold text-[#1C2421]">
                  体检全绿灯 · 未检出高危冲突与剂型风险
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5C6B65]">
                  你可以直接切换到「长辈大字语音端」试听中文朗读，或导出「A4 冰箱贴明白卡」打印贴在家中。
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSwitchView('elder')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#D98A1A] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#BE7711] cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4" />
                    去体验长辈大字语音端
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchView('card')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F5B4D] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#15453A] cursor-pointer"
                  >
                    <Printer className="h-4 w-4" />
                    导出 A4 冰箱贴
                  </button>
                </div>
              </div>
            ) : (
              audit.alerts.map((alert) => {
                const isHigh = alert.severity === 'high'
                const isMed = alert.severity === 'medium'
                return (
                  <article
                    key={alert.id}
                    className={`rounded-2xl border p-4 bg-white shadow-xs ${
                      isHigh
                        ? 'border-l-4 border-[#F0BFB4] border-l-[#C84B31]'
                        : isMed
                          ? 'border-l-4 border-[#EED2A0] border-l-[#D98A1A]'
                          : 'border-l-4 border-[#CBE2D9] border-l-[#1F5B4D]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                            isHigh
                              ? 'bg-[#C84B31] text-white'
                              : isMed
                                ? 'bg-[#D98A1A] text-white'
                                : 'bg-[#1F5B4D] text-white'
                          }`}
                        >
                          {isHigh ? '高危警报' : isMed ? '重要提醒' : '特别叮嘱'}
                        </span>
                        <span className="text-[11px] font-bold text-[#667670]">
                          涉及：{alert.involvedNames.join(' + ')}
                        </span>
                      </div>
                    </div>

                    <h3 className="mt-2 text-sm font-extrabold text-[#1C2421]">
                      {alert.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#3E4F48]">
                      {alert.plainExplanation}
                    </p>
                    <p className="mt-2 flex items-center gap-1 text-[11px] text-[#73837D]">
                      <Info className="h-3.5 w-3.5 shrink-0" />
                      {alert.referenceNote}
                    </p>

                    {alert.quickFix && (
                      <div className="mt-3 pt-3 border-t border-[#EFEAE0]">
                        <button
                          type="button"
                          onClick={() => onApplyQuickFix(alert.quickFix!)}
                          className={`w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                            isHigh
                              ? 'bg-[#C84B31] text-white hover:bg-[#AE3D26]'
                              : 'bg-[#1F5B4D] text-white hover:bg-[#15453A]'
                          }`}
                        >
                          <Wand2 className="h-3.5 w-3.5" />
                          {alert.quickFix.label}
                        </button>
                      </div>
                    )}
                  </article>
                )
              })
            )}
          </div>

          {/* Food Taboo Summary Box */}
          {audit.foodTaboosSummary.length > 0 && (
            <div className="rounded-2xl border border-[#E5DED2] bg-white p-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5B6B64]">
                本药单饮食忌口汇总（自动同步至长辈端与 A4 卡片）
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {audit.foodTaboosSummary.map((item) => (
                  <div
                    key={item.taboo}
                    className="rounded-xl bg-[#FDF4E7] border border-[#F0D5AC] px-3 py-1.5 text-xs"
                  >
                    <span className="font-extrabold text-[#A85E08]">
                      忌：{item.taboo}
                    </span>
                    <span className="ml-1.5 text-[#6D5A40]">
                      ({item.drugs.map((d) => d.replace(/（.*?）/g, '')).join('、')})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Medical Disclaimer */}
          <p className="rounded-2xl bg-[#EFEAE0]/70 px-4 py-3 text-[11px] leading-relaxed text-[#5F6E68]">
            医学免责声明：本工具基于药品公开说明书与临床常见禁忌知识库，仅用于居家药箱整理、适老化视觉呈现与风险初筛提醒，不替代执业医师/药师面诊，任何处方加减调整请务必遵医嘱。
          </p>
        </section>

        {/* RIGHT COLUMN: 5-SLOT VISUAL PILLBOX + REGIMEN EDITOR */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5DED2] bg-white px-4 py-3">
            <div className="flex items-center gap-1.5 rounded-xl bg-[#F2EDE4] p-1">
              <button
                type="button"
                onClick={() => setActiveSubTab('pillbox')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                  activeSubTab === 'pillbox'
                    ? 'bg-white text-[#1F5B4D] shadow-xs'
                    : 'text-[#5A6963]'
                }`}
              >
                五时段可视化药盒
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab('editor')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition-all cursor-pointer ${
                  activeSubTab === 'editor'
                    ? 'bg-white text-[#1F5B4D] shadow-xs'
                    : 'text-[#5A6963]'
                }`}
              >
                逐项调剂量 / 试掰半片 ({regimen.length})
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSwitchView('elder')}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[#1F5B4D] hover:underline cursor-pointer"
              >
                预览长辈端
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {activeSubTab === 'pillbox' ? (
            <div className="space-y-3.5">
              {schedules.map((slot) => {
                const meta = TIME_SLOT_META[slot.slotId]
                return (
                  <div
                    key={slot.slotId}
                    className="rounded-3xl border bg-white overflow-hidden shadow-xs"
                    style={{ borderColor: meta.borderColor }}
                  >
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"
                      style={{ backgroundColor: meta.softBg }}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-extrabold text-white"
                          style={{ backgroundColor: meta.accentColor }}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          {slot.timeText}
                        </span>
                        <h3 className="text-base font-extrabold text-[#1C2421]">
                          {slot.label}
                        </h3>
                        <span className="text-xs text-[#5E6D67] hidden sm:inline">
                          {slot.subtitle}
                        </span>
                      </div>
                      <span className="text-xs font-extrabold text-[#4D5D56]">
                        {slot.items.length > 0
                          ? `共 ${slot.items.length} 种药`
                          : '本时段无药'}
                      </span>
                    </div>

                    {slot.items.length === 0 ? (
                      <div className="px-5 py-4 text-xs text-[#83918B]">
                        此时段暂无安排药品，长辈可安心休息。
                      </div>
                    ) : (
                      <div className="divide-y divide-[#F0ECE4]">
                        {slot.items.map((entry) => (
                          <div
                            key={`${slot.slotId}-${entry.item.uid}`}
                            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 ${
                              entry.hasHighRisk ? 'bg-[#FFF8F6]' : ''
                            }`}
                          >
                            <div className="flex items-start gap-3.5">
                              <div className="mt-0.5 rounded-2xl bg-[#F7F4ED] p-2 border border-[#E9E2D5]">
                                <PillIcon
                                  visual={entry.drug.pillVisual}
                                  dose={entry.item.dose}
                                  size="md"
                                />
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-base font-extrabold text-[#1C2421]">
                                    {entry.drug.name}
                                  </span>
                                  {entry.hasSplitDanger && (
                                    <span className="rounded-md bg-[#C84B31] px-2 py-0.5 text-[11px] font-extrabold text-white">
                                      禁止掰半！
                                    </span>
                                  )}
                                  {entry.hasHighRisk && !entry.hasSplitDanger && (
                                    <span className="rounded-md bg-[#FDF0ED] border border-[#F0BFB4] px-2 py-0.5 text-[11px] font-extrabold text-[#C84B31]">
                                      存在冲突
                                    </span>
                                  )}
                                  {entry.drug.doNotSplit && !entry.hasSplitDanger && (
                                    <span className="rounded-md bg-[#F4F0F9] px-2 py-0.5 text-[11px] font-bold text-[#5B4578]">
                                      整{entry.drug.doseUnit}吞服
                                    </span>
                                  )}
                                  {entry.separationBadge && (
                                    <span className="rounded-md bg-[#EAF5F0] px-2 py-0.5 text-[11px] font-bold text-[#1F5B4D]">
                                      ✓ {entry.separationBadge}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs text-[#54645E]">
                                  {entry.drug.pillVisual.label} · {entry.drug.purposePlain}
                                </p>
                                <p className="mt-1 text-xs font-medium text-[#706352]">
                                  叮嘱：{entry.drug.elderTip}
                                </p>
                              </div>
                            </div>

                            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0 pl-14 sm:pl-0">
                              <span
                                className={`text-lg font-black tabular-nums ${
                                  entry.hasSplitDanger
                                    ? 'text-[#C84B31]'
                                    : 'text-[#1F5B4D]'
                                }`}
                              >
                                每次 {formatDoseText(entry.item.dose, entry.drug.doseUnit)}
                              </span>
                              <span className="rounded-lg bg-[#F3EFE6] px-2.5 py-1 text-xs font-bold text-[#44544D]">
                                {MEAL_TIMING_LABELS[entry.mealTiming]}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            /* Detailed Interactive Regimen Editor */
            <div className="space-y-3">
              <div className="rounded-2xl bg-[#EEF6F3] border border-[#CBE2D9] px-4 py-3 text-xs text-[#1F5B4D]">
                <strong>互动彩蛋：</strong>试着把带有「控释/缓释/肠溶」标签的药改成 <strong>半片（0.5）</strong>，左侧安全体检引擎会立刻触发高危防掰开红警！
              </div>
              {regimen.map((item) => {
                const drug = resolveDrug(item)
                if (!drug) return null
                return (
                  <div
                    key={item.uid}
                    className="rounded-2xl border border-[#E5DED2] bg-white p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-[#F7F4ED] p-1.5 border border-[#E9E2D5]">
                          <PillIcon
                            visual={drug.pillVisual}
                            dose={item.dose}
                            size="sm"
                          />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold text-sm text-[#1C2421]">
                              {drug.name}
                            </span>
                            <span className="rounded-full bg-[#F2EDE4] px-2 py-0.5 text-[10px] font-bold text-[#52615B]">
                              {drug.category}
                            </span>
                            {drug.doNotSplit && (
                              <span className="rounded-full bg-[#FDF0ED] px-2 py-0.5 text-[10px] font-extrabold text-[#C84B31]">
                                特殊剂型·勿掰开
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#61716A] mt-0.5">
                            {drug.purposePlain}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveRegimenItem(item.uid)}
                        className="rounded-lg p-1.5 text-[#8A9892] hover:bg-[#FDF0ED] hover:text-[#C84B31] cursor-pointer"
                        title="移出药单"
                        aria-label={`移除 ${drug.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2 border-t border-[#F2EDE4]">
                      {/* Dose Selector */}
                      <div>
                        <span className="block text-[11px] font-bold text-[#61716A] mb-1">
                          单次剂量（{drug.doseUnit}）
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {[0.5, 1, 1.5, 2, ...(item.dose > 2 ? [item.dose] : [])].map(
                            (d) => (
                              <button
                                key={d}
                                type="button"
                                onClick={() =>
                                  onUpdateRegimenItem(item.uid, { dose: d })
                                }
                                className={`rounded-lg px-2.5 py-1 text-xs font-extrabold cursor-pointer ${
                                  item.dose === d
                                    ? d === 0.5 && drug.doNotSplit
                                      ? 'bg-[#C84B31] text-white'
                                      : 'bg-[#1F5B4D] text-white'
                                    : 'bg-[#F3EFE6] text-[#4C5C56] hover:bg-[#E7E0D3]'
                                }`}
                              >
                                {d === 0.5 ? `半${drug.doseUnit}` : `${d}${drug.doseUnit}`}
                              </button>
                            ),
                          )}
                        </div>
                      </div>

                      {/* Meal Timing */}
                      <div>
                        <span className="block text-[11px] font-bold text-[#61716A] mb-1">
                          进餐关系
                        </span>
                        <select
                          value={item.mealTiming}
                          onChange={(e) =>
                            onUpdateRegimenItem(item.uid, {
                              mealTiming: e.target.value as MealTiming,
                            })
                          }
                          className="w-full rounded-lg border border-[#DCD4C6] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1C2421]"
                        >
                          {Object.entries(MEAL_TIMING_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Slots */}
                      <div>
                        <span className="block text-[11px] font-bold text-[#61716A] mb-1">
                          每日服药时段
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {TIME_SLOT_ORDER.map((s) => {
                            const active = item.slots.includes(s)
                            return (
                              <button
                                key={s}
                                type="button"
                                onClick={() => toggleItemSlot(item, s)}
                                className={`rounded-lg px-2 py-1 text-[11px] font-extrabold cursor-pointer ${
                                  active
                                    ? 'bg-[#1F5B4D] text-white'
                                    : 'bg-[#F3EFE6] text-[#667670]'
                                }`}
                              >
                                {TIME_SLOT_META[s].shortLabel}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
