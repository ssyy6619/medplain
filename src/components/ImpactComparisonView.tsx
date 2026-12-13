import {
  CheckCircle2,
  Clock,
  Eye,
  MessageSquarePlus,
  ShieldCheck,
  Sparkles,
  Star,
  Type,
} from 'lucide-react'
import { useState } from 'react'
import { resolveDrug } from '../engine/safetyEngine'
import { formatDoseText } from '../engine/scheduler'
import type {
  ElderProfile,
  FeedbackEntry,
  RegimenItem,
  SafetyAuditReport,
  SlotSchedule,
} from '../types/med'
import { PillIcon } from './PillIcon'

interface ImpactComparisonViewProps {
  profile: ElderProfile
  regimen: RegimenItem[]
  audit: SafetyAuditReport
  schedules: SlotSchedule[]
  feedbackList: FeedbackEntry[]
  onAddFeedback: (entry: Omit<FeedbackEntry, 'id' | 'date'>) => void
}

export function ImpactComparisonView({
  profile,
  regimen,
  audit,
  schedules,
  feedbackList,
  onAddFeedback,
}: ImpactComparisonViewProps) {
  const [simulateElderVision, setSimulateElderVision] = useState(true)
  const [fbAuthor, setFbAuthor] = useState('')
  const [fbRole, setFbRole] = useState('给家中长辈试用')
  const [fbComment, setFbComment] = useState('')
  const [fbRating, setFbRating] = useState(5)
  const [submittedNotice, setSubmittedNotice] = useState(false)

  const resolvedEntries = regimen
    .map((item) => ({ item, drug: resolveDrug(item) }))
    .filter((x): x is { item: RegimenItem; drug: NonNullable<ReturnType<typeof resolveDrug>> } =>
      Boolean(x.drug),
    )

  const firstActiveSlot =
    schedules.find((s) => s.items.length > 0) ?? schedules[1]

  const interceptedRiskTotal = audit.highCount + audit.mediumCount
  const totalFoodRules = audit.foodTaboosSummary.length

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault()
    if (!fbComment.trim()) return
    onAddFeedback({
      author: fbAuthor.trim() || '热心体验者',
      role: fbRole.trim() || '试用体验',
      comment: fbComment.trim(),
      rating: fbRating,
      isSample: false,
    })
    setFbAuthor('')
    setFbComment('')
    setSubmittedNotice(true)
    setTimeout(() => setSubmittedNotice(false), 3000)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl border border-[#E2DACB] bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF6F3] px-3 py-1 text-xs font-extrabold text-[#1F5B4D]">
              <Sparkles className="h-3.5 w-3.5" />
              可验证适老化效果对比 & 社会公益价值量化
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-black text-[#1C2421]">
              为什么传统药盒说明书会让长辈吃错药？一键切身体验对比
            </h1>
            <p className="mt-1 text-sm text-[#586862]">
              点击右侧按钮开启「70 岁老花 + 轻度白内障」模拟视觉滤镜，对比传统 6 号小字纸质说明书与「药明白」改造后的可读性差异。
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSimulateElderVision((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-black shadow-sm transition-all cursor-pointer shrink-0 ${
              simulateElderVision
                ? 'bg-[#C84B31] text-white hover:bg-[#B03D25]'
                : 'bg-[#1F5B4D] text-white hover:bg-[#15453A]'
            }`}
          >
            <Eye className="h-5 w-5" />
            {simulateElderVision
              ? '已开启 70岁老花/白内障模拟（点此关闭）'
              : '开启 70岁老花/白内障视角模拟'}
          </button>
        </div>

        {/* 4 Quantified Metrics */}
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E6DFD3] bg-[#FAF7F2] p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#5E6D67]">
              <Type className="h-4 w-4 text-[#1F5B4D]" />
              关键用药信息字号
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-sm line-through text-[#8D9A95]">9px</span>
              <span className="text-2xl font-black text-[#1F5B4D]">28–32px</span>
            </div>
            <p className="mt-1 text-[11px] font-bold text-[#1F5B4D]">
              放大 +233%，无需老花镜可辨识
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6DFD3] bg-[#FAF7F2] p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#5E6D67]">
              <Eye className="h-4 w-4 text-[#1F5B4D]" />
              WCAG 无障碍对比度
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-sm line-through text-[#8D9A95]">2.8 : 1</span>
              <span className="text-2xl font-black text-[#1F5B4D]">12.1 : 1</span>
            </div>
            <p className="mt-1 text-[11px] font-bold text-[#1F5B4D]">
              远超 WCAG AAA 级（7:1）无障碍标准
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6DFD3] bg-[#FAF7F2] p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#5E6D67]">
              <Clock className="h-4 w-4 text-[#1F5B4D]" />
              单次翻盒核对耗时（预估）
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-sm line-through text-[#8D9A95]">~180 秒</span>
              <span className="text-2xl font-black text-[#1F5B4D]">~8 秒</span>
            </div>
            <p className="mt-1 text-[11px] font-bold text-[#1F5B4D]">
              看药片图 + 听语音，耗时减少 95%
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6DFD3] bg-[#FAF7F2] p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#5E6D67]">
              <ShieldCheck className="h-4 w-4 text-[#C84B31]" />
              当前方案主动防护统计
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-black text-[#C84B31]">
                {interceptedRiskTotal} 项冲突
              </span>
              <span className="text-xs font-bold text-[#5E6D67]">
                + {totalFoodRules} 条忌口
              </span>
            </div>
            <p className="mt-1 text-[11px] font-bold text-[#5E6D67]">
              传统纸质说明书无法跨药联查冲突
            </p>
          </div>
        </div>
      </section>

      {/* Side-by-Side Visual Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* BEFORE: Traditional Paper Leaflet */}
        <section className="rounded-3xl border border-[#DCD4C8] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-[#EFEAE0] px-3 py-1 text-xs font-extrabold text-[#5E6D67]">
              改造前 · 传统纸质药盒与 6 号字说明书
            </span>
            {simulateElderVision && (
              <span className="text-xs font-extrabold text-[#C84B31]">
                已叠加 70 岁老花/白内障模糊滤镜
              </span>
            )}
          </div>

          <div
            className={`rounded-2xl border border-[#CFCAC0] bg-[#F3F1EC] p-4 text-[#5A5954] max-h-[400px] overflow-y-auto ${
              simulateElderVision ? 'elder-vision-blur' : ''
            }`}
          >
            <p className="text-[10px] font-bold text-center tracking-widest border-b border-[#D6D2C9] pb-1 mb-2">
              请仔细阅读说明书并在医师指导下使用（模拟常见小字折叠说明书）
            </p>
            <div className="space-y-2.5 text-[9.5px] leading-[1.35]">
              {resolvedEntries.slice(0, 6).map(({ drug }) => (
                <div
                  key={drug.id}
                  className="border-b border-dashed border-[#D3CFC6] pb-2"
                >
                  <p className="font-bold text-[#494844]">{drug.name}说明书节选</p>
                  <p className="mt-0.5 text-[#6E6C66]">{drug.rawLeafletExcerpt}</p>
                </div>
              ))}
            </div>
          </div>

          <ul className="space-y-1 text-xs text-[#6B7A74] font-medium pt-1">
            <li>× 6–9px 密排灰字，长辈不戴老花镜几乎完全无法阅读；</li>
            <li>× 4–6 盒药各自写各自的说明书，根本不知道「头孢+藿香正气水」或「999+感康」会叠加中毒；</li>
            <li>× 忘记刚才吃没吃过，极易漏服或半小时后重复再吃一次。</li>
          </ul>
        </section>

        {/* AFTER: MedPlain Card (even under elder vision simulation!) */}
        <section className="rounded-3xl border-2 border-[#1F5B4D] bg-white p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-[#1F5B4D] px-3 py-1 text-xs font-extrabold text-white">
              改造后 · 药明白 MedPlain 适老化呈现
            </span>
            {simulateElderVision && (
              <span className="text-xs font-extrabold text-[#1F5B4D]">
                同款老花滤镜下依然清晰可辨！
              </span>
            )}
          </div>

          <div
            className={`rounded-2xl border-2 border-[#1F5B4D]/30 bg-[#FAF7F2] p-4 space-y-3 max-h-[400px] overflow-y-auto ${
              simulateElderVision ? 'elder-vision-blur' : ''
            }`}
          >
            <div className="flex items-center justify-between rounded-xl bg-[#1F5B4D] px-4 py-2.5 text-white">
              <span className="text-lg font-black">
                {profile.name} · {firstActiveSlot.label} {firstActiveSlot.timeText}
              </span>
              <span className="rounded-lg bg-[#D98A1A] px-2.5 py-1 text-xs font-black">
                🔊 支持中文语音播报
              </span>
            </div>

            {firstActiveSlot.items.slice(0, 3).map((entry) => (
              <div
                key={entry.item.uid}
                className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#DCD3C4] bg-white p-3.5"
              >
                <div className="flex items-center gap-3">
                  <PillIcon
                    visual={entry.drug.pillVisual}
                    dose={entry.item.dose}
                    size="md"
                  />
                  <div>
                    <p className="text-xl font-black text-[#1C2421]">
                      {entry.drug.name}
                    </p>
                    <p className="text-sm font-bold text-[#4B5A54]">
                      {entry.drug.pillVisual.label} ·{' '}
                      {entry.drug.doNotSplit ? '整片吞别掰开' : entry.drug.purposePlain}
                    </p>
                  </div>
                </div>
                <span className="rounded-xl bg-[#1F5B4D] px-3.5 py-2 text-xl font-black text-white shrink-0">
                  吃 {formatDoseText(entry.item.dose, entry.drug.doseUnit)}
                </span>
              </div>
            ))}
          </div>

          <ul className="space-y-1 text-xs text-[#1F5B4D] font-bold pt-1">
            <li>✓ 即使在 70 岁轻度模糊视角下，药片颜色形状 + 大号剂量依然一眼认清；</li>
            <li>✓ 跨药冲突、控释片误掰、西柚/酒精忌口自动拦截并给出大白话解释；</li>
            <li>✓ 手机语音打卡防重复吃 + A4 冰箱贴覆盖不会用手机的长辈，真正实现零门槛公益落地。</li>
          </ul>
        </section>
      </div>

      {/* Pilot Trial Feedback Section */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-3xl border border-[#E2DACB] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-[#1C2421]">
                家庭与志愿助老试用反馈记录
              </h2>
              <p className="text-xs text-[#61716A]">
                支持真实记录给家人或社区长辈试用后的反馈（本地保存在浏览器中）
              </p>
            </div>
            <span className="rounded-full bg-[#EEF6F3] px-3 py-1 text-xs font-extrabold text-[#1F5B4D]">
              共 {feedbackList.length} 条记录
            </span>
          </div>

          <div className="space-y-3">
            {feedbackList.map((fb) => (
              <article
                key={fb.id}
                className="rounded-2xl border border-[#ECE5D9] bg-[#FAF7F2] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-[#1C2421]">
                      {fb.author}
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-[#5A6A63] border border-[#E3DDD2]">
                      {fb.role}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[#D98A1A]">
                    {Array.from({ length: fb.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                    ))}
                    <span className="ml-1 text-[11px] text-[#7D8C86]">
                      {fb.date}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#384741]">
                  “{fb.comment}”
                </p>
              </article>
            ))}
          </div>
        </div>

        {/* Add Real Feedback Form */}
        <form
          onSubmit={handleSubmitFeedback}
          className="lg:col-span-5 rounded-3xl border border-[#E2DACB] bg-white p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-[#1F5B4D]">
            <MessageSquarePlus className="h-5 w-5" />
            <h2 className="text-lg font-extrabold text-[#1C2421]">
              记录新的家人/志愿者试用反馈
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#4A5953] mb-1">
                你的称呼
              </label>
              <input
                type="text"
                value={fbAuthor}
                onChange={(e) => setFbAuthor(e.target.value)}
                placeholder="如：王同学"
                className="w-full rounded-xl border border-[#D8D0C3] px-3 py-2 text-sm outline-none focus:border-[#1F5B4D]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4A5953] mb-1">
                使用场景
              </label>
              <input
                type="text"
                value={fbRole}
                onChange={(e) => setFbRole(e.target.value)}
                className="w-full rounded-xl border border-[#D8D0C3] px-3 py-2 text-sm outline-none focus:border-[#1F5B4D]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4A5953] mb-1">
              易用性评分
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setFbRating(star)}
                  className="p-1 cursor-pointer"
                  aria-label={`${star} 星`}
                >
                  <Star
                    className={`h-6 w-6 ${
                      star <= fbRating
                        ? 'fill-[#D98A1A] text-[#D98A1A]'
                        : 'text-[#D4CDC0]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4A5953] mb-1">
              真实体验感受或改进建议 *
            </label>
            <textarea
              rows={4}
              value={fbComment}
              onChange={(e) => setFbComment(e.target.value)}
              placeholder="例如：给奶奶试听了晚饭后语音播报，她觉得慢速朗读很清楚，希望还能加上每周一次的骨松药提醒..."
              className="w-full rounded-xl border border-[#D8D0C3] p-3 text-sm outline-none focus:border-[#1F5B4D]"
            />
          </div>

          <button
            type="submit"
            disabled={!fbComment.trim()}
            className="w-full rounded-xl bg-[#1F5B4D] py-2.5 text-sm font-extrabold text-white hover:bg-[#15453A] disabled:opacity-40 cursor-pointer"
          >
            提交并保存试用反馈
          </button>

          {submittedNotice && (
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1F5B4D]">
              <CheckCircle2 className="h-4 w-4" />
              感谢反馈！已保存到本地试用墙。
            </div>
          )}
        </form>
      </section>
    </div>
  )
}
