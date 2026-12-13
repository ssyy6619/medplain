import {
  ClipboardCheck,
  HeartHandshake,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react'
import type { SafetyAuditReport } from '../types/med'

export type AppView = 'caregiver' | 'elder' | 'card' | 'impact'

interface TopNavProps {
  activeView: AppView
  onChangeView: (view: AppView) => void
  audit: SafetyAuditReport
  elderName: string
  highContrastElder: boolean
}

export function TopNav({
  activeView,
  onChangeView,
  audit,
  elderName,
  highContrastElder,
}: TopNavProps) {
  const isDarkBar = activeView === 'elder' && highContrastElder

  const navItems: {
    id: AppView
    label: string
    shortLabel: string
    icon: typeof ClipboardCheck
  }[] = [
    {
      id: 'caregiver',
      label: '子女配药体检台',
      shortLabel: '配药体检',
      icon: ClipboardCheck,
    },
    {
      id: 'elder',
      label: '长辈大字语音端',
      shortLabel: '长辈语音',
      icon: Volume2,
    },
    {
      id: 'card',
      label: 'A4 冰箱贴明白卡',
      shortLabel: '冰箱贴卡',
      icon: Printer,
    },
    {
      id: 'impact',
      label: '适老改造对比',
      shortLabel: '效果对比',
      icon: Sparkles,
    },
  ]

  return (
    <header
      className={`no-print sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
        isDarkBar
          ? 'bg-[#0F1110]/95 border-[#FFD93D]/40 text-[#FFF8D6]'
          : 'bg-[#FAF7F2]/92 border-[#E3DDD2] text-[#1C2421]'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 py-2.5">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onChangeView('caregiver')}
            className="flex items-center gap-2.5 text-left group cursor-pointer shrink-0"
          >
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-sm transition-transform group-hover:scale-105 ${
                isDarkBar
                  ? 'bg-[#FFD93D] text-[#111312]'
                  : 'bg-[#1F5B4D] text-[#FAF7F2]'
              }`}
            >
              <HeartHandshake className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base xl:text-lg font-extrabold tracking-tight whitespace-nowrap">
                  药明白 MedPlain
                </span>
                <span
                  className={`hidden xl:inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                    isDarkBar
                      ? 'bg-[#FFD93D]/20 text-[#FFD93D]'
                      : 'bg-[#1F5B4D]/10 text-[#1F5B4D]'
                  }`}
                >
                  社会公益
                </span>
              </div>
              <p
                className={`text-[11px] whitespace-nowrap ${
                  isDarkBar ? 'text-[#E7DEAF]' : 'text-[#5D6D66]'
                }`}
              >
                当前照护：{elderName} · 离线本地体检
              </p>
            </div>
          </button>

          {/* Navigation Tabs */}
          <nav
            aria-label="主视图切换"
            className={`flex items-center gap-1 rounded-2xl p-1 shrink-0 ${
              isDarkBar
                ? 'bg-[#1C1F1D] border border-[#FFD93D]/30'
                : 'bg-[#EFEAE0] border border-[#E3DDD2]'
            }`}
          >
            {navItems.map((tab) => {
              const Icon = tab.icon
              const active = activeView === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeView(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 xl:px-3 py-1.5 text-xs xl:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? isDarkBar
                        ? 'bg-[#FFD93D] text-[#111312] shadow-sm'
                        : 'bg-white text-[#1F5B4D] shadow-sm'
                      : isDarkBar
                        ? 'text-[#E8E2C8] hover:bg-white/10'
                        : 'text-[#52615B] hover:text-[#1C2421] hover:bg-white/60'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="hidden md:inline">{tab.label}</span>
                  <span className="md:hidden">{tab.shortLabel}</span>
                </button>
              )
            })}
          </nav>

          {/* Right Status + Dual-Mode CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onChangeView('caregiver')}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                audit.highCount > 0
                  ? 'bg-[#FDF0ED] text-[#C84B31] border border-[#F2C3B8]'
                  : audit.mediumCount > 0
                    ? 'bg-[#FEF6E8] text-[#B86E0B] border border-[#F1D5A5]'
                    : 'bg-[#EAF5F0] text-[#1F5B4D] border border-[#BFE0D4]'
              }`}
              title="点击查看用药安全体检报告"
            >
              {audit.highCount > 0 ? (
                <ShieldAlert className="h-3.5 w-3.5" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" />
              )}
              <span className="tabular-nums">
                {audit.highCount > 0
                  ? `高危 ${audit.highCount} 项 · ${audit.score}分`
                  : audit.mediumCount > 0
                    ? `提醒 ${audit.mediumCount} 项 · ${audit.score}分`
                    : `安全 · ${audit.score}分`}
              </span>
            </button>

            {activeView !== 'elder' ? (
              <button
                type="button"
                onClick={() => onChangeView('elder')}
                className="hidden lg:inline-flex items-center gap-1.5 rounded-xl bg-[#D98A1A] px-3 py-1.5 text-xs font-extrabold text-white whitespace-nowrap shadow-sm hover:bg-[#C07710] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                切长辈语音端
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onChangeView('caregiver')}
                className={`hidden lg:inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold whitespace-nowrap shadow-sm transition-all cursor-pointer ${
                  isDarkBar
                    ? 'bg-white text-[#111312] hover:bg-[#F3EEDB]'
                    : 'bg-[#1F5B4D] text-white hover:bg-[#16463B]'
                }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                回子女配药台
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
