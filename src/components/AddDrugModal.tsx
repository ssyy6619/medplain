import {
  Check,
  FileText,
  Pill,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  DRUG_CATEGORIES,
  DRUG_DATABASE,
  MEAL_TIMING_LABELS,
  TIME_SLOT_META,
  TIME_SLOT_ORDER,
} from '../data/drugs'
import { SAMPLE_WECHAT_PRESCRIPTION } from '../data/presets'
import { parsePrescriptionText } from '../engine/prescriptionParser'
import { formatDoseText } from '../engine/scheduler'
import type {
  DrugCategory,
  DrugInfo,
  MealTiming,
  PillShape,
  RegimenItem,
  TimeSlotId,
} from '../types/med'
import { PillIcon } from './PillIcon'

interface AddDrugModalProps {
  open: boolean
  onClose: () => void
  existingDrugIds: string[]
  onAddItems: (items: RegimenItem[]) => void
}

type ModalTab = 'library' | 'parser' | 'custom'

export function AddDrugModal({
  open,
  onClose,
  existingDrugIds,
  onAddItems,
}: AddDrugModalProps) {
  const [tab, setTab] = useState<ModalTab>('library')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<DrugCategory | '全部'>('全部')

  // Parser state
  const [rawText, setRawText] = useState('')

  // Custom drug state
  const [customName, setCustomName] = useState('')
  const [customPurpose, setCustomPurpose] = useState('')
  const [customDose, setCustomDose] = useState(1)
  const [customUnit, setCustomUnit] = useState('片')
  const [customShape, setCustomShape] = useState<PillShape>('round')
  const [customColor, setCustomColor] = useState('#FFFFFF')
  const [customSlots, setCustomSlots] = useState<TimeSlotId[]>(['morning'])
  const [customMeal, setCustomMeal] = useState<MealTiming>('after-meal')
  const [customDoNotSplit, setCustomDoNotSplit] = useState(false)
  const [customTip, setCustomTip] = useState('按医生嘱咐温水吞服，不要擅自加量。')

  const filteredDrugs = useMemo(() => {
    const q = search.trim().toLowerCase()
    return DRUG_DATABASE.filter((drug) => {
      const catOk = category === '全部' || drug.category === category
      if (!catOk) return false
      if (!q) return true
      return (
        drug.name.toLowerCase().includes(q) ||
        drug.commonNames.some((n) => n.toLowerCase().includes(q)) ||
        drug.purposePlain.toLowerCase().includes(q) ||
        drug.category.toLowerCase().includes(q)
      )
    })
  }, [search, category])

  const parsedPreview = useMemo(() => {
    if (!rawText.trim()) return { matched: [], unmatchedLines: [] }
    return parsePrescriptionText(rawText)
  }, [rawText])

  if (!open) return null

  const handleQuickAddLibraryDrug = (drug: DrugInfo) => {
    const newItem: RegimenItem = {
      uid: `add-${drug.id}-${Date.now()}`,
      drugId: drug.id,
      dose: drug.defaultDose,
      slots: [...drug.defaultSlots],
      mealTiming: drug.defaultMealTiming,
    }
    onAddItems([newItem])
  }

  const handleImportParsed = () => {
    if (parsedPreview.matched.length === 0) return
    onAddItems(parsedPreview.matched)
    setRawText('')
    onClose()
  }

  const toggleCustomSlot = (slot: TimeSlotId) => {
    setCustomSlots((prev) =>
      prev.includes(slot)
        ? prev.length > 1
          ? prev.filter((s) => s !== slot)
          : prev
        : [...prev, slot],
    )
  }

  const handleCreateCustom = () => {
    if (!customName.trim()) return
    const cid = `custom-${Date.now()}`
    const colorLabelMap: Record<string, string> = {
      '#FFFFFF': '白色',
      '#F7DF59': '黄色',
      '#E38B7B': '粉红色',
      '#A9C8EB': '浅蓝色',
      '#3D8C6E': '绿色',
      '#C84B31': '红白色',
    }
    const shapeLabelMap: Record<PillShape, string> = {
      round: '圆片',
      'scored-round': '刻痕圆片',
      oval: '椭圆片',
      capsule: '胶囊',
      softgel: '软胶丸',
      sachet: '冲剂袋',
      vial: '口服液',
      'drop-pill': '微丸',
    }
    const customDrug: DrugInfo = {
      id: cid,
      name: customName.trim(),
      commonNames: [customName.trim()],
      category: '慢病其他',
      drugClass: 'Custom',
      activeIngredients: [customName.trim()],
      formulation: customDoNotSplit ? 'extended-release' : 'standard',
      doNotSplit: customDoNotSplit,
      doNotSplitReason: customDoNotSplit
        ? '您已标记该药为不可掰开/嚼碎剂型，请务必整片/整粒吞服！'
        : undefined,
      defaultDose: customDose,
      doseUnit: customUnit,
      defaultSlots: customSlots,
      defaultMealTiming: customMeal,
      pillVisual: {
        shape: customShape,
        colorPrimary: customColor,
        colorSecondary: '#E5ECE9',
        label: `${colorLabelMap[customColor] ?? '彩色'}${shapeLabelMap[customShape]}`,
      },
      purposePlain: customPurpose.trim() || '遵医嘱常规服用',
      elderTip: customTip.trim() || '按时温水吞服',
      foodTaboos: [],
      rawLeafletExcerpt: `【自定义药品】${customName.trim()}，每次${customDose}${customUnit}。`,
    }

    onAddItems([
      {
        uid: `uid-${cid}`,
        drugId: cid,
        customDrug,
        dose: customDose,
        slots: customSlots,
        mealTiming: customMeal,
      },
    ])
    setCustomName('')
    setCustomPurpose('')
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="添加或导入药品"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-[#FAF7F2] shadow-2xl border border-[#DFD8CA]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5DED2] bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#1C2421]">
              添加长辈药品 / 导入医嘱
            </h2>
            <p className="text-xs text-[#5E6E67]">
              内置 {DRUG_DATABASE.length} 种中国家庭高频慢病与常备药，支持商品名搜索与微信医嘱一键解析
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-[#5E6E67] hover:bg-[#F2EDE4] hover:text-[#1C2421] cursor-pointer"
            aria-label="关闭弹窗"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-[#E5DED2] bg-[#F5F1E9] px-6 py-3">
          <button
            type="button"
            onClick={() => setTab('library')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition-all cursor-pointer ${
              tab === 'library'
                ? 'bg-[#1F5B4D] text-white shadow-sm'
                : 'bg-white text-[#4A5953] hover:bg-[#EAE4D8]'
            }`}
          >
            <Pill className="h-4 w-4" />
            常备药库勾选
          </button>
          <button
            type="button"
            onClick={() => setTab('parser')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition-all cursor-pointer ${
              tab === 'parser'
                ? 'bg-[#1F5B4D] text-white shadow-sm'
                : 'bg-white text-[#4A5953] hover:bg-[#EAE4D8]'
            }`}
          >
            <FileText className="h-4 w-4" />
            微信医嘱文本解析
          </button>
          <button
            type="button"
            onClick={() => setTab('custom')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition-all cursor-pointer ${
              tab === 'custom'
                ? 'bg-[#1F5B4D] text-white shadow-sm'
                : 'bg-white text-[#4A5953] hover:bg-[#EAE4D8]'
            }`}
          >
            <Plus className="h-4 w-4" />
            自定义新药
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'library' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7C75]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜索药名、商品名或用途（如：络活喜、拜新同、优甲乐、布洛芬、999、钙片）"
                  className="w-full rounded-2xl border border-[#D8D0C3] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1C2421] outline-none focus:border-[#1F5B4D] focus:ring-2 focus:ring-[#1F5B4D]/15"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(['全部', ...DRUG_CATEGORIES] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
                      category === cat
                        ? 'bg-[#1F5B4D] text-white'
                        : 'bg-white text-[#52615B] border border-[#E0D9CC] hover:border-[#1F5B4D]/40'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filteredDrugs.map((drug) => {
                  const alreadyIn = existingDrugIds.includes(drug.id)
                  return (
                    <div
                      key={drug.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-[#E5DED2] bg-white p-3.5 transition-shadow hover:shadow-sm"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="mt-0.5 rounded-xl bg-[#F5F2EB] p-1.5">
                          <PillIcon visual={drug.pillVisual} dose={1} size="sm" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-sm text-[#1C2421] truncate">
                              {drug.name}
                            </span>
                            {drug.doNotSplit && (
                              <span className="rounded bg-[#FDF0ED] px-1.5 py-0.5 text-[10px] font-bold text-[#C84B31]">
                                勿掰开
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-[#6B7A74] truncate">
                            俗称：{drug.commonNames.slice(0, 3).join(' / ')}
                          </p>
                          <p className="mt-1 text-xs text-[#3E4F48]">
                            {drug.purposePlain}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleQuickAddLibraryDrug(drug)}
                        className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                          alreadyIn
                            ? 'bg-[#EAF5F0] text-[#1F5B4D] hover:bg-[#D7ECE4]'
                            : 'bg-[#1F5B4D] text-white hover:bg-[#16463B]'
                        }`}
                      >
                        {alreadyIn ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            再加
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            加入
                          </>
                        )}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {tab === 'parser' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#EEF6F3] p-4 border border-[#CBE2D9]">
                <div className="text-xs text-[#1F5B4D]">
                  <p className="font-extrabold text-sm">
                    纯本地智能医嘱解析（无需联网，保护长辈隐私）
                  </p>
                  <p className="mt-0.5 text-[#366558]">
                    粘贴医生/家人发在微信里的用药文字，自动识别药名、半片/整片剂量、早中晚时段与餐前餐后。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRawText(SAMPLE_WECHAT_PRESCRIPTION)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F5B4D] px-3 py-2 text-xs font-bold text-white hover:bg-[#15453A] cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  填入微信医嘱示例
                </button>
              </div>

              <textarea
                rows={6}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={`每行写一种药，例如：\n阿司匹林肠溶片 每天早饭前1片\n拜新同 早上半片\n999感冒灵 早中晚各1袋`}
                className="w-full rounded-2xl border border-[#D8D0C3] bg-white p-4 text-sm text-[#1C2421] outline-none focus:border-[#1F5B4D] focus:ring-2 focus:ring-[#1F5B4D]/15"
              />

              {parsedPreview.matched.length > 0 && (
                <div className="rounded-2xl border border-[#CBE2D9] bg-white p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-extrabold text-[#1F5B4D]">
                      已识别出 {parsedPreview.matched.length} 种药品
                    </span>
                    <button
                      type="button"
                      onClick={handleImportParsed}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F5B4D] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#15453A] cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                      一键导入到药单
                    </button>
                  </div>
                  <div className="space-y-2">
                    {parsedPreview.matched.map((item) => {
                      const d = DRUG_DATABASE.find((x) => x.id === item.drugId)
                      if (!d) return null
                      return (
                        <div
                          key={item.uid}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <PillIcon visual={d.pillVisual} dose={item.dose} size="sm" />
                            <span className="font-bold text-[#1C2421]">{d.name}</span>
                          </div>
                          <div className="flex items-center gap-2 text-[#52615B]">
                            <span className="font-bold text-[#1F5B4D]">
                              每次 {formatDoseText(item.dose, d.doseUnit)}
                            </span>
                            <span>·</span>
                            <span>
                              {item.slots.map((s) => TIME_SLOT_META[s].shortLabel).join('/')}
                            </span>
                            <span>·</span>
                            <span>{MEAL_TIMING_LABELS[item.mealTiming]}</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {parsedPreview.unmatchedLines.length > 0 && (
                <div className="rounded-xl bg-[#FEF6E8] p-3 text-xs text-[#9C610B] border border-[#F1D5A5]">
                  未能自动匹配的行：{parsedPreview.unmatchedLines.join('；')}（可在「自定义新药」中手动录入）
                </div>
              )}
            </div>
          )}

          {tab === 'custom' && (
            <div className="space-y-4 rounded-2xl border border-[#E5DED2] bg-white p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#4A5953] mb-1">
                    药品名称 *
                  </label>
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="例如：苯溴马隆片 / 维生素B12"
                    className="w-full rounded-xl border border-[#D8D0C3] px-3 py-2 text-sm outline-none focus:border-[#1F5B4D]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4A5953] mb-1">
                    通俗作用（给长辈看）
                  </label>
                  <input
                    type="text"
                    value={customPurpose}
                    onChange={(e) => setCustomPurpose(e.target.value)}
                    placeholder="例如：营养神经、缓解手脚发麻"
                    className="w-full rounded-xl border border-[#D8D0C3] px-3 py-2 text-sm outline-none focus:border-[#1F5B4D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-bold text-[#4A5953] mb-1">
                    每次剂量
                  </label>
                  <select
                    value={customDose}
                    onChange={(e) => setCustomDose(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#D8D0C3] px-3 py-2 text-sm bg-white"
                  >
                    <option value={0.5}>半（0.5）</option>
                    <option value={1}>1</option>
                    <option value={1.5}>1.5</option>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4A5953] mb-1">
                    单位
                  </label>
                  <select
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value)}
                    className="w-full rounded-xl border border-[#D8D0C3] px-3 py-2 text-sm bg-white"
                  >
                    <option value="片">片</option>
                    <option value="粒">粒</option>
                    <option value="袋">袋</option>
                    <option value="支">支</option>
                    <option value="丸">丸</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4A5953] mb-1">
                    药片外观形状
                  </label>
                  <select
                    value={customShape}
                    onChange={(e) => setCustomShape(e.target.value as PillShape)}
                    className="w-full rounded-xl border border-[#D8D0C3] px-3 py-2 text-sm bg-white"
                  >
                    <option value="round">圆片</option>
                    <option value="scored-round">刻痕圆片</option>
                    <option value="oval">椭圆片</option>
                    <option value="capsule">胶囊</option>
                    <option value="sachet">冲剂袋</option>
                    <option value="vial">口服液</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#4A5953] mb-1">
                    服药与进餐关系
                  </label>
                  <select
                    value={customMeal}
                    onChange={(e) => setCustomMeal(e.target.value as MealTiming)}
                    className="w-full rounded-xl border border-[#D8D0C3] px-3 py-2 text-sm bg-white"
                  >
                    {Object.entries(MEAL_TIMING_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <span className="block text-xs font-bold text-[#4A5953] mb-1.5">
                    药片颜色
                  </span>
                  <div className="flex items-center gap-2">
                    {[
                      '#FFFFFF',
                      '#F7DF59',
                      '#E38B7B',
                      '#A9C8EB',
                      '#3D8C6E',
                      '#C84B31',
                    ].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setCustomColor(hex)}
                        className={`h-7 w-7 rounded-full border-2 cursor-pointer ${
                          customColor === hex
                            ? 'border-[#1F5B4D] ring-2 ring-[#1F5B4D]/30 scale-110'
                            : 'border-[#C8C0B4]'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={`颜色 ${hex}`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold text-[#4A5953] mb-1.5">
                    每天吃药时段（可多选）
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {TIME_SLOT_ORDER.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => toggleCustomSlot(slot)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                          customSlots.includes(slot)
                            ? 'bg-[#1F5B4D] text-white'
                            : 'bg-[#F2EDE4] text-[#52615B]'
                        }`}
                      >
                        {TIME_SLOT_META[slot].shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-[#C84B31] cursor-pointer">
                <input
                  type="checkbox"
                  checked={customDoNotSplit}
                  onChange={(e) => setCustomDoNotSplit(e.target.checked)}
                  className="h-4 w-4 accent-[#C84B31]"
                />
                该药属于缓释片 / 控释片 / 肠溶片（严禁掰开或嚼碎）
              </label>

              <div>
                <label className="block text-xs font-bold text-[#4A5953] mb-1">
                  给长辈的一句暖心叮嘱
                </label>
                <input
                  type="text"
                  value={customTip}
                  onChange={(e) => setCustomTip(e.target.value)}
                  className="w-full rounded-xl border border-[#D8D0C3] px-3 py-2 text-sm outline-none focus:border-[#1F5B4D]"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2 text-xs text-[#52615B]">
                  <span>预览：</span>
                  <PillIcon
                    visual={{
                      shape: customShape,
                      colorPrimary: customColor,
                      colorSecondary: '#E5ECE9',
                      label: '预览',
                    }}
                    dose={customDose}
                    size="sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCreateCustom}
                  disabled={!customName.trim()}
                  className="rounded-xl bg-[#1F5B4D] px-5 py-2.5 text-sm font-extrabold text-white hover:bg-[#15453A] disabled:opacity-40 cursor-pointer"
                >
                  保存并加入药单
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
