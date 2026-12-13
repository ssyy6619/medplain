import {
  CheckCircle2,
  Download,
  Phone,
  Printer,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { useState } from 'react'
import { MEAL_TIMING_LABELS, TIME_SLOT_META } from '../data/drugs'
import { formatDoseText } from '../engine/scheduler'
import type {
  ElderProfile,
  SafetyAuditReport,
  SlotSchedule,
} from '../types/med'
import { exportFridgeCardPng } from '../utils/cardExporter'
import { PillIcon } from './PillIcon'

interface FridgeCardViewProps {
  profile: ElderProfile
  schedules: SlotSchedule[]
  audit: SafetyAuditReport
}

export function FridgeCardView({
  profile,
  schedules,
  audit,
}: FridgeCardViewProps) {
  const [showCheckGrid, setShowCheckGrid] = useState(true)
  const [exportedMsg, setExportedMsg] = useState<string | null>(null)

  const activeSlots = schedules.filter((s) => s.items.length > 0)
  const displaySlots = activeSlots.length > 0 ? activeSlots : schedules.slice(0, 3)

  const handleExportPng = () => {
    try {
      exportFridgeCardPng(profile, schedules, audit)
      setExportedMsg(
        `已成功导出高清 A4 图片「药明白-${profile.name}-A4冰箱贴明白卡.png」，可直接发家庭微信群或去打印店 A4 彩打！`,
      )
    } catch {
      setExportedMsg('导出图片时遇到浏览器限制，您也可以使用右侧「直接打印 A4 纸」另存为 PDF。')
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-5">
      {/* Action Toolbar */}
      <div className="no-print rounded-3xl border border-[#E2DACB] bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#1C2421]">
              A4 大字冰箱贴明白卡（贴在家里，不会用手机也能看懂）
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#586862]">
              专为独居老人与异地子女设计：你在学校花 2 分钟配好发微信，家里打印出来贴在冰箱或饮水机旁，每天用笔打勾防漏服！
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExportPng}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1F5B4D] px-4 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-[#15453A] active:scale-[0.98] transition-all cursor-pointer"
            >
              <Download className="h-4 w-4" />
              导出高清 PNG 图片
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border-2 border-[#1F5B4D] bg-white px-4 py-2.5 text-sm font-extrabold text-[#1F5B4D] hover:bg-[#EEF6F3] cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              直接打印 A4 / 存 PDF
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EFEAE0]">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#495952] cursor-pointer">
            <input
              type="checkbox"
              checked={showCheckGrid}
              onChange={(e) => setShowCheckGrid(e.target.checked)}
              className="h-4 w-4 accent-[#1F5B4D]"
            />
            在底部附带「周一至周日手写打勾表」
          </label>
          {exportedMsg && (
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1F5B4D]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {exportedMsg}
            </span>
          )}
        </div>
      </div>

      {/* Printable A4 Card Sheet */}
      <div className="print-only-card mx-auto max-w-[820px] rounded-3xl border-4 border-[#1F5B4D] bg-white p-6 sm:p-8 shadow-xl space-y-5">
        {/* Card Header Banner */}
        <div className="rounded-2xl bg-[#1F5B4D] p-5 sm:p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-wide text-[#CBE8DD]">
              药明白 MedPlain · 银发居家大字用药明白卡（建议贴在冰箱/药盒旁）
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight">
              {profile.name} 的每日吃药时间表
            </h2>
            {profile.conditions.length > 0 && (
              <p className="mt-1 text-xs font-bold text-[#DFEFE9]">
                关注慢病：{profile.conditions.join(' · ')}
              </p>
            )}
          </div>

          <div className="rounded-xl bg-white/15 px-4 py-3 border border-white/25 shrink-0">
            <p className="text-[11px] font-bold text-[#F8E2A6]">
              拿不准先给家人打电话
            </p>
            <p className="mt-0.5 text-base font-black flex items-center gap-1.5">
              <Phone className="h-4 w-4" />
              {profile.emergencyContactName}
            </p>
            <p className="text-lg font-black tracking-wide tabular-nums">
              {profile.emergencyContactPhone}
            </p>
          </div>
        </div>

        {/* Audit Status Strip */}
        <div
          className={`flex items-center gap-2.5 rounded-xl border-2 px-4 py-2.5 text-sm font-extrabold ${
            audit.highCount > 0
              ? 'border-[#C84B31] bg-[#FDF1EE] text-[#B0341C]'
              : audit.mediumCount > 0
                ? 'border-[#D98A1A] bg-[#FEF7EB] text-[#9F610A]'
                : 'border-[#1F5B4D] bg-[#EEF6F3] text-[#1F5B4D]'
          }`}
        >
          {audit.highCount > 0 ? (
            <ShieldAlert className="h-5 w-5 shrink-0" />
          ) : (
            <ShieldCheck className="h-5 w-5 shrink-0" />
          )}
          <span>
            {audit.highCount > 0
              ? `提醒：当前方案仍有 ${audit.highCount} 项高危用药冲突未解除，建议先返回体检台处理后再打印给长辈！`
              : audit.mediumCount > 0
                ? `已排查无高危冲突（尚有 ${audit.mediumCount} 项间隔/慎用提示，请留意下方红线）`
                : `已通过本地安全体检（评分 ${audit.score} 分 · 无高危药物冲突）`}
          </span>
        </div>

        {/* Daily Slots Table */}
        <div className="space-y-3.5">
          {displaySlots.map((slot) => {
            const meta = TIME_SLOT_META[slot.slotId]
            return (
              <div
                key={slot.slotId}
                className="rounded-2xl border-2 overflow-hidden"
                style={{ borderColor: meta.borderColor, backgroundColor: meta.softBg }}
              >
                <div className="flex items-center justify-between px-4 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="rounded-lg px-3 py-1 text-sm font-black text-white"
                      style={{ backgroundColor: meta.accentColor }}
                    >
                      {slot.label} · {slot.timeText}
                    </span>
                    <span className="text-xs font-bold text-[#4B5A54]">
                      {slot.subtitle}
                    </span>
                  </div>
                  <span className="text-xs font-black text-[#4B5A54]">
                    共 {slot.items.length} 种
                  </span>
                </div>

                <div className="px-3 pb-3 space-y-2">
                  {slot.items.map((entry) => (
                    <div
                      key={`${slot.slotId}-${entry.item.uid}`}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2.5 border ${
                        entry.hasHighRisk ? 'border-[#C84B31]' : 'border-[#DCE5E0]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <PillIcon
                          visual={entry.drug.pillVisual}
                          dose={entry.item.dose}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base sm:text-lg font-black text-[#1C2421]">
                              {entry.drug.name}
                            </span>
                            <span className="text-xs font-bold text-[#61716A]">
                              （{entry.drug.pillVisual.label}）
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[#54645E]">
                            {entry.drug.purposePlain}
                            {entry.drug.doNotSplit ? ' · 切记整片吞服勿掰开' : ''}
                            {entry.drug.foodTaboos[0]
                              ? ` · 忌：${entry.drug.foodTaboos[0]}`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="rounded-lg bg-[#F3EFE6] px-2.5 py-1 text-xs font-extrabold text-[#3E4F48]">
                          {MEAL_TIMING_LABELS[entry.mealTiming]}
                        </span>
                        <span
                          className={`text-lg sm:text-xl font-black tabular-nums ${
                            entry.hasSplitDanger ? 'text-[#C84B31]' : 'text-[#143F35]'
                          }`}
                        >
                          每次 {formatDoseText(entry.item.dose, entry.drug.doseUnit)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Top 3 Red Lines */}
        <div className="rounded-2xl border-2 border-[#C84B31] bg-[#FDF2F0] p-4 space-y-2">
          <h3 className="text-base font-black text-[#C84B31]">
            三条安全红线（贴在显眼处，千万记住！）
          </h3>
          <ul className="space-y-1.5 text-sm font-bold text-[#2D1F1D]">
            {audit.topRedLines.map((line, i) => (
              <li key={i}>• {line}</li>
            ))}
          </ul>
        </div>

        {/* 7-Day Physical Check-Off Grid */}
        {showCheckGrid && (
          <div className="rounded-2xl border-2 border-[#1F5B4D] bg-[#F6FAF8] p-4">
            <h3 className="text-sm font-black text-[#1F5B4D] mb-2.5">
              本周吃药手写打勾表（吃一顿勾一格，不怕忘记也不怕重复吃）
            </h3>
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map((day) => (
                <div
                  key={day}
                  className="rounded-xl border border-[#BED3CB] bg-white py-2 px-1"
                >
                  <div className="text-sm font-black text-[#1C2421]">{day}</div>
                  <div className="mt-1.5 text-[11px] font-bold text-[#61716A] space-y-0.5">
                    <div>早 □</div>
                    <div>午 □</div>
                    <div>晚 □</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-[11px] text-[#6B7A74] text-center">
          温馨声明：本卡片由「药明白 MedPlain」自动排版生成，仅用于居家用药整理、视觉识别与常见禁忌初筛，不替代执业医师/药师面诊，任何处方调整请遵医嘱。
        </p>
      </div>
    </div>
  )
}
