import { describe, it, expect, beforeEach } from 'vitest'
import { checkAndAwardBadges, ALL_BADGES } from '@engines/gamification/BadgeEngine'
import { db } from '@storage/indexeddb/db'
import { createDefaultStudentStats } from '@engines/gamification/levels'
import type { StreakData } from '@core/types'

const STUDENT_ID = 'badge-test-student'

const makeStreak = (currentStreak: number): StreakData => ({
  id: 'streak-1',
  studentId: STUDENT_ID,
  currentStreak,
  longestStreak: currentStreak,
  lastActiveDate: new Date().toISOString().slice(0, 10),
  totalActiveDays: currentStreak,
})

beforeEach(async () => {
  await db.studentBadges.where('studentId').equals(STUDENT_ID).delete()
})

describe('ALL_BADGES', () => {
  it('en az 10 rozet tanımlı', () => {
    expect(ALL_BADGES.length).toBeGreaterThanOrEqual(10)
  })

  it('her rozet benzersiz id alır', () => {
    const ids = ALL_BADGES.map((b) => b.id)
    const unique = new Set(ids)
    expect(unique.size).toBe(ids.length)
  })

  it('her rozetin icon, name, description alanları dolu', () => {
    for (const badge of ALL_BADGES) {
      expect(badge.icon).toBeTruthy()
      expect(badge.name).toBeTruthy()
      expect(badge.description).toBeTruthy()
    }
  })
})

describe('checkAndAwardBadges', () => {
  it('0 soruda rozet kazanılmaz', async () => {
    const stats = createDefaultStudentStats(STUDENT_ID)
    const awarded = await checkAndAwardBadges(STUDENT_ID, stats, null)
    expect(awarded).toHaveLength(0)
  })

  it('1 soru çözülünce first-question rozeti kazanılır', async () => {
    const stats = { ...createDefaultStudentStats(STUDENT_ID), totalQuestions: 1 }
    const awarded = await checkAndAwardBadges(STUDENT_ID, stats, null)
    expect(awarded.some((b) => b.id === 'first-question')).toBe(true)
  })

  it('50 soru çözülünce questions-50 rozeti kazanılır', async () => {
    const stats = { ...createDefaultStudentStats(STUDENT_ID), totalQuestions: 50 }
    const awarded = await checkAndAwardBadges(STUDENT_ID, stats, null)
    expect(awarded.some((b) => b.id === 'questions-50')).toBe(true)
  })

  it('aynı rozet iki kez verilmez', async () => {
    const stats = { ...createDefaultStudentStats(STUDENT_ID), totalQuestions: 1 }
    await checkAndAwardBadges(STUDENT_ID, stats, null)
    const second = await checkAndAwardBadges(STUDENT_ID, stats, null)
    expect(second.some((b) => b.id === 'first-question')).toBe(false)
  })

  it('3 günlük seri rozetini verir', async () => {
    const stats = createDefaultStudentStats(STUDENT_ID)
    const streak = makeStreak(3)
    const awarded = await checkAndAwardBadges(STUDENT_ID, stats, streak)
    expect(awarded.some((b) => b.id === 'streak-3')).toBe(true)
  })

  it('7 günlük seri hem streak-3 hem streak-7 verir (ilk kez)', async () => {
    const stats = createDefaultStudentStats(STUDENT_ID)
    const streak = makeStreak(7)
    const awarded = await checkAndAwardBadges(STUDENT_ID, stats, streak)
    const ids = awarded.map((b) => b.id)
    expect(ids).toContain('streak-3')
    expect(ids).toContain('streak-7')
  })

  it('doğruluk rozeti: 50 soru ve %90+ gerekir', async () => {
    const stats = {
      ...createDefaultStudentStats(STUDENT_ID),
      totalQuestions: 50,
      accuracy: 90,
    }
    const awarded = await checkAndAwardBadges(STUDENT_ID, stats, null)
    expect(awarded.some((b) => b.id === 'accuracy-90')).toBe(true)
  })

  it('doğruluk rozeti: 49 soruda verilmez', async () => {
    const stats = {
      ...createDefaultStudentStats(STUDENT_ID),
      totalQuestions: 49,
      accuracy: 95,
    }
    const awarded = await checkAndAwardBadges(STUDENT_ID, stats, null)
    expect(awarded.some((b) => b.id === 'accuracy-90')).toBe(false)
  })

  it('seviye-5 rozeti doğru seviyede verilir', async () => {
    const stats = { ...createDefaultStudentStats(STUDENT_ID), currentLevel: 5 }
    const awarded = await checkAndAwardBadges(STUDENT_ID, stats, null)
    expect(awarded.some((b) => b.id === 'level-5')).toBe(true)
  })
})
