import { describe, it, expect } from 'vitest'
import {
  selectLevelSummary,
  selectStudyDuration,
  selectSubjectAccuracy,
  selectSubjectMastery,
  selectStreakSummary,
  selectMistakeSummary,
  buildAccuracyTrend,
} from '@engines/analytics/StatsSelectors'
import { createDefaultStudentStats } from '@engines/gamification/levels'
import type { MistakeRecord, StreakData, TopicMastery } from '@core/types'

describe('StatsSelectors — tek doğruluk kaynağı', () => {
  it('seviye ve unvanı totalXP üzerinden tutarlı üretir', () => {
    const stats = { ...createDefaultStudentStats('s1'), totalXP: 350, currentLevel: 1 }
    const res = selectLevelSummary(stats)
    expect(res.level).toBeGreaterThanOrEqual(2)
    expect(res.title.length).toBeGreaterThan(0)
    expect(res.xpPct).toBeGreaterThanOrEqual(0)
    expect(res.xpPct).toBeLessThanOrEqual(100)
  })

  it('çalışma süresini tek yuvarlama ile formatlar', () => {
    const stats150s = { ...createDefaultStudentStats('s1'), totalStudySeconds: 150 }
    expect(selectStudyDuration(stats150s).totalMinutes).toBe(3)
    expect(selectStudyDuration(stats150s).formatted).toBe('3 dk')

    const stats3900s = { ...createDefaultStudentStats('s1'), totalStudySeconds: 3900 }
    expect(selectStudyDuration(stats3900s).formatted).toBe('1 sa 5 dk')
  })

  it('doğruluk (accuracy) ve ustalık (mastery) kavramlarını ayrı hesaplar', () => {
    const stats = {
      ...createDefaultStudentStats('s1'),
      subjectStats: [
        { subjectCode: 'turkce' as const, totalQuestions: 10, correct: 4, wrong: 6, accuracy: 40, masteryAverage: 0, totalSeconds: 300 },
      ],
    }
    const masteries: TopicMastery[] = []
    expect(selectSubjectAccuracy(stats, 'turkce').accuracyPct).toBe(40)
    expect(selectSubjectMastery(masteries, 'turkce')).toBe(0)
  })

  it('soru çözülmüşse aktif gün sayısını 0 bırakmaz', () => {
    const stats = { ...createDefaultStudentStats('s1'), totalQuestions: 164, currentStreak: 0 }
    const streak: StreakData = {
      id: 'str-1',
      studentId: 's1',
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: '2026-12-01',
      totalActiveDays: 0,
    }
    const summary = selectStreakSummary(stats, streak)
    expect(summary.totalActiveDays).toBe(1)
  })

  it('toplam yanlış cevap ile çözülmemiş benzersiz yanlış sayısını ayırır', () => {
    const stats = { ...createDefaultStudentStats('s1'), totalWrong: 105 }
    const records = [
      { id: '1', studentId: 's1', questionId: 'q1', topicId: 't1', subjectCode: 'matematik', type: 'careless', isSolved: false },
      { id: '2', studentId: 's1', questionId: 'q2', topicId: 't1', subjectCode: 'matematik', type: 'careless', isSolved: true },
    ] as unknown as MistakeRecord[]
    const m = selectMistakeSummary(stats, records)
    expect(m.totalWrongAnswers).toBe(105)
    expect(m.unsolvedUniqueCount).toBe(1)
    expect(m.solvedUniqueCount).toBe(1)
  })

  it('14 günlük doğruluk trendini doğru hesaplar', () => {
    const now = new Date('2026-12-02T12:00:00Z')
    const trend = buildAccuracyTrend(
      [
        { startedAt: '2026-12-02T10:00:00Z', correct: 8, total: 10 },
        { startedAt: '2026-12-01T10:00:00Z', correct: 3, total: 5 },
      ],
      14,
      now
    )
    expect(trend).toHaveLength(14)
    expect(trend[13].accuracy).toBe(80)
    expect(trend[12].accuracy).toBe(60)
  })
})
