import { MEAL_TIMING_LABELS, TIME_SLOT_META } from '../data/drugs'
import { formatDoseText } from '../engine/scheduler'
import type {
  ElderProfile,
  PillVisual,
  SafetyAuditReport,
  SlotSchedule,
} from '../types/med'

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawPillOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  visual: PillVisual,
  dose: number,
) {
  ctx.save()
  const isHalf = dose === 0.5
  const strokeColor = '#46544F'

  if (visual.shape === 'capsule') {
    // Left half
    ctx.fillStyle = visual.colorPrimary
    roundRect(ctx, x, y + 4, 34, 18, 9)
    ctx.fill()
    // Right half clip
    ctx.save()
    ctx.beginPath()
    ctx.rect(x + 17, y, 20, 28)
    ctx.clip()
    ctx.fillStyle = visual.colorSecondary ?? '#FFFFFF'
    roundRect(ctx, x, y + 4, 34, 18, 9)
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = strokeColor
    ctx.lineWidth = 1.6
    roundRect(ctx, x, y + 4, 34, 18, 9)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x + 17, y + 4)
    ctx.lineTo(x + 17, y + 22)
    ctx.stroke()
  } else if (visual.shape === 'oval') {
    ctx.fillStyle = visual.colorPrimary
    ctx.strokeStyle = strokeColor
    ctx.lineWidth = 1.6
    roundRect(ctx, x + 1, y + 5, 32, 16, 8)
    ctx.fill()
    ctx.stroke()
  } else if (visual.shape === 'sachet') {
    ctx.fillStyle = visual.colorSecondary ?? '#F8E7C8'
    ctx.strokeStyle = visual.colorPrimary
    ctx.lineWidth = 2
    roundRect(ctx, x + 5, y + 1, 24, 24, 3)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = visual.colorPrimary
    ctx.fillRect(x + 5, y + 6, 24, 6)
  } else if (visual.shape === 'vial') {
    ctx.fillStyle = visual.colorPrimary
    roundRect(ctx, x + 9, y + 6, 16, 20, 4)
    ctx.fill()
    ctx.fillStyle = visual.colorSecondary ?? '#D8B594'
    ctx.fillRect(x + 12, y + 1, 10, 6)
  } else {
    // Round / scored-round / softgel / drop-pill
    ctx.fillStyle = visual.colorPrimary
    ctx.strokeStyle = strokeColor
    ctx.lineWidth = 1.6
    ctx.beginPath()
    if (isHalf) {
      ctx.arc(x + 17, y + 13, 11, Math.PI * 0.5, Math.PI * 1.5)
      ctx.closePath()
    } else {
      ctx.arc(x + 17, y + 13, 11, 0, Math.PI * 2)
    }
    ctx.fill()
    ctx.stroke()
    if (visual.shape === 'scored-round' && !isHalf) {
      ctx.beginPath()
      ctx.moveTo(x + 8, y + 13)
      ctx.lineTo(x + 26, y + 13)
      ctx.strokeStyle = '#7E8F88'
      ctx.lineWidth = 1.2
      ctx.stroke()
    }
  }
  ctx.restore()
}

export function truncateTextByWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (maxWidth <= 0) return ''
  if (ctx.measureText(text).width <= maxWidth) return text

  const ellipsis = '…'
  const ellipsisW = ctx.measureText(ellipsis).width
  if (ellipsisW >= maxWidth) return ellipsis

  let acc = ''
  for (const ch of Array.from(text)) {
    const next = acc + ch
    if (ctx.measureText(next).width + ellipsisW > maxWidth) {
      break
    }
    acc = next
  }
  return acc + ellipsis
}

export function exportFridgeCardPng(
  profile: ElderProfile,
  schedules: SlotSchedule[],
  audit: SafetyAuditReport,
): string {
  // High-DPI A4 proportion: 1240 x 1754 px (150 DPI crisp A4)
  const W = 1240
  const H = 1754
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('无法创建 Canvas 绘图上下文')
  }

  const fontBase = '"Microsoft YaHei", "PingFang SC", sans-serif'

  // Background
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, W, H)

  // Outer warm editorial border
  ctx.strokeStyle = '#1F5B4D'
  ctx.lineWidth = 6
  roundRect(ctx, 36, 36, W - 72, H - 72, 24)
  ctx.stroke()

  // Header Banner
  ctx.fillStyle = '#1F5B4D'
  roundRect(ctx, 56, 56, W - 112, 162, 18)
  ctx.fill()

  ctx.fillStyle = '#E6F4EF'
  ctx.font = `600 22px ${fontBase}`
  ctx.fillText('药明白 MedPlain · 居家大字用药明白卡（建议贴在冰箱/药盒旁）', 88, 102)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 46px ${fontBase}`
  ctx.fillText(
    truncateTextByWidth(ctx, `${profile.name} 的每日吃药时间表`, 691),
    88,
    162,
  )

  // Right side emergency contact box inside banner
  ctx.fillStyle = 'rgba(255,255,255,0.14)'
  roundRect(ctx, W - 445, 78, 360, 118, 14)
  ctx.fill()
  ctx.fillStyle = '#F7DF9E'
  ctx.font = `700 20px ${fontBase}`
  ctx.fillText('紧急联系家人（拿不准先打电话）', W - 422, 114)
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `800 28px ${fontBase}`
  ctx.fillText(
    truncateTextByWidth(ctx, `${profile.emergencyContactName}`, 314),
    W - 422,
    148,
  )
  ctx.font = `700 26px ${fontBase}`
  ctx.fillText(
    truncateTextByWidth(ctx, `${profile.emergencyContactPhone}`, 314),
    W - 422,
    182,
  )

  // Safety Summary Strip
  let y = 240
  const badgeColor =
    audit.level === 'danger' ? '#C84B31' : audit.level === 'caution' ? '#C97A10' : '#1F5B4D'
  const stripBg =
    audit.level === 'danger' ? '#FDF1EE' : audit.level === 'caution' ? '#FEF7EB' : '#EEF6F3'

  ctx.fillStyle = stripBg
  ctx.strokeStyle = badgeColor
  ctx.lineWidth = 2.5
  roundRect(ctx, 56, y, W - 112, 68, 12)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = badgeColor
  ctx.font = `800 24px ${fontBase}`
  const statusHeadline =
    audit.highCount > 0
      ? `注意：当前方案仍有 ${audit.highCount} 项高危冲突未解除，打印前请先咨询医生或家人！`
      : audit.mediumCount > 0
        ? `提示：有 ${audit.mediumCount} 项服药间隔/搭配提醒，请留意下方红线叮嘱`
        : `已通过居家安全规则体检（安全评分 ${audit.score} 分 · 无高危冲突）`
  ctx.fillText(statusHeadline, 82, y + 42)

  y += 90

  // Active time slots
  const activeSlots = schedules.filter((s) => s.items.length > 0)
  const slotsToRender = activeSlots.length > 0 ? activeSlots : schedules.slice(0, 3)

  // Calculate available height for slots
  const reservedBottom = 460
  const maxSlotArea = H - reservedBottom - y
  const perSlotGap = 16

  for (const slot of slotsToRender) {
    const meta = TIME_SLOT_META[slot.slotId]
    const rowH = Math.max(82, Math.min(110, Math.floor((maxSlotArea - slotsToRender.length * perSlotGap) / Math.max(slotsToRender.length, 1) - 42)))
    const boxH = 52 + Math.max(1, slot.items.length) * Math.min(rowH, 68) + 14

    if (y + boxH > H - 440) break

    ctx.fillStyle = meta.softBg
    ctx.strokeStyle = meta.borderColor
    ctx.lineWidth = 2.5
    roundRect(ctx, 56, y, W - 112, boxH, 16)
    ctx.fill()
    ctx.stroke()

    // Slot left time pill
    ctx.fillStyle = meta.accentColor
    roundRect(ctx, 74, y + 12, 236, 36, 10)
    ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `800 22px ${fontBase}`
    ctx.fillText(`${slot.label}  ${slot.timeText}`, 90, y + 37)

    ctx.fillStyle = '#4B5A54'
    ctx.font = `600 19px ${fontBase}`
    ctx.fillText(slot.subtitle, 330, y + 37)

    let itemY = y + 60
    if (slot.items.length === 0) {
      ctx.fillStyle = '#6B7A74'
      ctx.font = `600 22px ${fontBase}`
      ctx.fillText('本时段暂无需要服用的药品', 90, itemY + 28)
    } else {
      for (const entry of slot.items) {
        // White pill card row
        ctx.fillStyle = '#FFFFFF'
        ctx.strokeStyle = entry.hasHighRisk ? '#C84B31' : '#DFE7E3'
        ctx.lineWidth = entry.hasHighRisk ? 2.5 : 1.5
        roundRect(ctx, 74, itemY, W - 148, 56, 10)
        ctx.fill()
        ctx.stroke()

        // Visual pill icon
        drawPillOnCanvas(ctx, 88, itemY + 14, entry.drug.pillVisual, entry.item.dose)

        // Drug Name (pixel-safe max 314px)
        ctx.fillStyle = '#1C2421'
        ctx.font = `800 25px ${fontBase}`
        ctx.fillText(truncateTextByWidth(ctx, entry.drug.name, 314), 140, itemY + 37)

        // Meal timing tag (pixel-safe max 164px)
        const mealLabel = MEAL_TIMING_LABELS[entry.mealTiming]
        ctx.fillStyle = '#1F5B4D'
        ctx.font = `700 20px ${fontBase}`
        ctx.fillText(truncateTextByWidth(ctx, mealLabel, 164), 470, itemY + 36)

        // Big bold dose text on right (pixel-safe max 169px)
        const doseText = `每次 ${formatDoseText(entry.item.dose, entry.drug.doseUnit)}`
        ctx.fillStyle = entry.hasSplitDanger ? '#C84B31' : '#143F35'
        ctx.font = `900 28px ${fontBase}`
        ctx.fillText(truncateTextByWidth(ctx, doseText, 169), 650, itemY + 38)

        // Appearance + key warning (pixel-safe max 315px)
        ctx.fillStyle = '#52615B'
        ctx.font = `600 18px ${fontBase}`
        const tipShort = entry.drug.doNotSplit
          ? '整片吞服勿掰开'
          : entry.drug.foodTaboos[0]
            ? `忌：${entry.drug.foodTaboos[0]}`
            : entry.drug.pillVisual.label
        ctx.fillText(truncateTextByWidth(ctx, tipShort, 315), 835, itemY + 36)

        itemY += 64
      }
    }

    y += boxH + 16
  }

  // Bottom Section 1: Top 3 Red Lines Box
  const redBoxY = Math.max(y + 8, H - 432)
  ctx.fillStyle = '#FDF2F0'
  ctx.strokeStyle = '#C84B31'
  ctx.lineWidth = 3
  roundRect(ctx, 56, redBoxY, W - 112, 178, 16)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#C84B31'
  ctx.font = `900 26px ${fontBase}`
  ctx.fillText('三条安全红线（贴在显眼处，千万记住！）', 82, redBoxY + 40)

  ctx.fillStyle = '#2B1F1D'
  ctx.font = `700 21px ${fontBase}`
  let lineY = redBoxY + 76
  for (const redLine of audit.topRedLines.slice(0, 3)) {
    ctx.fillText(truncateTextByWidth(ctx, `• ${redLine}`, 1070), 82, lineY)
    lineY += 34
  }

  // Bottom Section 2: 7-Day Physical Check-off Grid (周一至周日)
  const gridY = redBoxY + 196
  ctx.fillStyle = '#F7FAF9'
  ctx.strokeStyle = '#1F5B4D'
  ctx.lineWidth = 2.5
  roundRect(ctx, 56, gridY, W - 112, 146, 16)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#1F5B4D'
  ctx.font = `800 23px ${fontBase}`
  ctx.fillText('本周吃药打勾表（吃一顿勾一格，防忘记、防重复吃）', 82, gridY + 36)

  const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
  const startX = 82
  const cellW = Math.floor((W - 164) / 7)
  days.forEach((day, idx) => {
    const cx = startX + idx * cellW
    ctx.fillStyle = '#FFFFFF'
    ctx.strokeStyle = '#B8CCC4'
    ctx.lineWidth = 1.5
    roundRect(ctx, cx + 4, gridY + 50, cellW - 8, 80, 8)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#1C2421'
    ctx.font = `800 20px ${fontBase}`
    ctx.fillText(day, cx + cellW / 2 - 20, gridY + 78)

    ctx.fillStyle = '#73857E'
    ctx.font = `600 17px ${fontBase}`
    ctx.fillText('早□ 午□ 晚□', cx + 16, gridY + 114)
  })

  // Footer Disclaimer
  ctx.fillStyle = '#6A7A73'
  ctx.font = `500 17px ${fontBase}`
  ctx.fillText(
    '温馨声明：本卡片由「药明白 MedPlain」生成，仅用于居家用药整理、视觉识别与常见禁忌初筛，不替代执业医师/药师面诊，调药请遵医嘱。',
    62,
    H - 54,
  )

  const dataUrl = canvas.toDataURL('image/png')
  const link = document.createElement('a')
  link.download = `药明白-${profile.name}-A4冰箱贴明白卡.png`
  link.href = dataUrl
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  return dataUrl
}
