import { describe, expect, it } from 'vitest'
import { PRESET_SCENARIOS, SAMPLE_WECHAT_PRESCRIPTION } from '../../data/presets'
import { parsePrescriptionText } from '../prescriptionParser'
import { runSafetyAudit } from '../safetyEngine'
import { autoOptimizeSchedule, buildSlotSchedules } from '../scheduler'

describe('MedPlain clinical safety & scheduling engine', () => {
  it('catches all 4 critical hazards in the high-risk grandma scenario', () => {
    const grandma = PRESET_SCENARIOS.find((p) => p.id === 'high-risk-grandma')!
    const report = runSafetyAudit(grandma.regimen, grandma.profile)

    expect(report.level).toBe('danger')
    expect(report.highCount).toBeGreaterThanOrEqual(4)
    expect(report.score).toBeLessThan(30)

    const types = new Set(report.alerts.map((a) => a.type))
    expect(types.has('split-danger')).toBe(true)
    expect(types.has('interaction')).toBe(true)
    expect(types.has('duplicate-class')).toBe(true)

    // Verify specific disulfiram + aspirin/ibuprofen rules
    expect(
      report.alerts.some((a) => a.title.includes('双硫仑')),
    ).toBe(true)
    expect(
      report.alerts.some((a) => a.title.includes('阿司匹林')),
    ).toBe(true)
    expect(
      report.alerts.some((a) => a.title.includes('硝苯地平控释片')),
    ).toBe(true)
  })

  it('validates chronic staggered grandpa scenario as safe with separation badges', () => {
    const grandpa = PRESET_SCENARIOS.find(
      (p) => p.id === 'chronic-stagger-grandpa',
    )!
    const report = runSafetyAudit(grandpa.regimen, grandpa.profile)

    expect(report.level).toBe('safe')
    expect(report.highCount).toBe(0)
    expect(report.mediumCount).toBe(0)
    expect(report.score).toBe(100)

    const schedules = buildSlotSchedules(
      grandpa.regimen,
      grandpa.profile,
      report,
    )
    const dawnSlot = schedules.find((s) => s.slotId === 'dawn')!
    const levoEntry = dawnSlot.items.find((i) => i.drug.id === 'levothyroxine')!
    expect(levoEntry.separationBadge).toContain('安全错开')
  })

  it('detects hidden acetaminophen overlap, clopidogrel+omeprazole, and auto-fixes calcium timing gap', () => {
    const coldGrandpa = PRESET_SCENARIOS.find(
      (p) => p.id === 'cold-overlap-grandpa',
    )!
    const report = runSafetyAudit(coldGrandpa.regimen, coldGrandpa.profile)

    expect(
      report.alerts.some(
        (a) =>
          a.type === 'duplicate-ingredient' &&
          a.title.includes('对乙酰氨基酚'),
      ),
    ).toBe(true)
    expect(
      report.alerts.some((a) => a.title.includes('氯吡格雷')),
    ).toBe(true)
    expect(
      report.alerts.some((a) => a.type === 'timing-gap'),
    ).toBe(true)

    const { updated, changes } = autoOptimizeSchedule(
      coldGrandpa.regimen,
      coldGrandpa.profile,
    )
    expect(changes.length).toBeGreaterThan(0)

    const reportAfterStagger = runSafetyAudit(updated, coldGrandpa.profile)
    expect(
      reportAfterStagger.alerts.some((a) => a.type === 'timing-gap'),
    ).toBe(false)
  })

  it('parses Chinese WeChat prescription text accurately', () => {
    const parsed = parsePrescriptionText(SAMPLE_WECHAT_PRESCRIPTION)
    expect(parsed.matched.length).toBe(6)
    expect(parsed.unmatchedLines.length).toBe(0)

    const acarbose = parsed.matched.find((m) => m.drugId === 'acarbose')!
    expect(acarbose.slots).toEqual(['morning', 'noon', 'evening'])
    expect(acarbose.mealTiming).toBe('first-bite')

    // Regression check: "碳酸钙D3片 晚饭后1片" must parse 1片, not 3片 from "D3"
    const calcium = parsed.matched.find((m) => m.drugId === 'calcium-d3')!
    expect(calcium.dose).toBe(1)
    expect(calcium.slots).toEqual(['evening'])

    const customHalf = parsePrescriptionText('拜新同 早上半片，藿香正气水 晚饭后1支')
    expect(customHalf.matched.length).toBe(2)
    expect(customHalf.matched[0].drugId).toBe('nifedipine-cr')
    expect(customHalf.matched[0].dose).toBe(0.5)
    expect(customHalf.matched[1].drugId).toBe('huoxiang-alcohol')
  })

  it('triggers a timing-gap alert when montmorillonite and amlodipine share breakfast slot', () => {
    const profile = {
      name: '测试老人',
      age: 72,
      conditions: ['高血压', '急性腹泻'],
      emergencyContactName: '家属',
      emergencyContactPhone: '138-0000-0000',
      slotTimes: {
        dawn: '06:30',
        morning: '07:30',
        noon: '12:00',
        evening: '18:00',
        bedtime: '21:30',
      },
    }
    const amlodipine = {
      uid: 't-amlo',
      drugId: 'amlodipine',
      dose: 1,
      slots: ['morning' as const],
      mealTiming: 'after-meal' as const,
    }
    const montmorillonite = {
      uid: 't-mont',
      drugId: 'montmorillonite',
      dose: 1,
      slots: ['morning' as const],
      mealTiming: 'before-meal' as const,
    }

    const report = runSafetyAudit([amlodipine, montmorillonite], profile)
    const gapAlert = report.alerts.find((a) => a.type === 'timing-gap')
    expect(gapAlert).toBeDefined()
    expect(gapAlert!.involvedNames).toEqual(
      expect.arrayContaining(['蒙脱石散', '苯磺酸氨氯地平片']),
    )

    const reportStaggered = runSafetyAudit(
      [amlodipine, { ...montmorillonite, slots: ['noon' as const] }],
      profile,
    )
    expect(reportStaggered.alerts.some((a) => a.type === 'timing-gap')).toBe(false)
  })
})
