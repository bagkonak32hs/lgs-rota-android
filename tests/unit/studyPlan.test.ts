import { describe, it, expect } from 'vitest'
import { generateWeeklyStudyPlan, redistributeMissedDays } from '@engines/study/StudyPlanService'

describe('StudyPlanService — haftalık plan ve yeniden dağıtım', () => {
  it('7 günlük çalışma planı üretir', () => {
    const plan = generateWeeklyStudyPlan('student-1', 30, [], new Date('2026-12-01T10:00:00Z'))
    expect(plan).toHaveLength(7)
    expect(plan[0].targetQuestions).toBeGreaterThan(0)
  })

  it('kaçırılan günlerin yükünü kalan aktif günlere dağıtır', () => {
    const plan = generateWeeklyStudyPlan('student-1', 30, [], new Date('2026-12-01T10:00:00Z'))
    const redistributed = redistributeMissedDays(plan, '2026-12-03')
    // İlk 2 gün sıfırlanır, kalan günlerin soru hedefi artar
    expect(redistributed[0].targetQuestions).toBe(0)
    expect(redistributed[2].targetQuestions).toBeGreaterThan(plan[2].targetQuestions)
  })
})
