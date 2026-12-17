import { describe, it, expect } from 'vitest'
import {
  getLevelForXP,
  getXPToNextLevel,
  LEVELS,
  createDefaultStudentProfile,
  createDefaultStudentStats,
} from '@engines/gamification/levels'

describe('Level Sistemi', () => {
  it('0 XP → seviye 1', () => {
    expect(getLevelForXP(0).number).toBe(1)
  })

  it('100 XP → seviye 2', () => {
    expect(getLevelForXP(100).number).toBe(2)
  })

  it('150 XP → seviye 2 (100-299 arası)', () => {
    expect(getLevelForXP(150).number).toBe(2)
  })

  it('299 XP → seviye 2, 300 XP → seviye 3', () => {
    expect(getLevelForXP(299).number).toBe(2)
    expect(getLevelForXP(300).number).toBe(3)
  })

  it('10000 XP → maksimum seviye (12)', () => {
    expect(getLevelForXP(10000).number).toBe(12)
    expect(getLevelForXP(999999).number).toBe(12)
  })

  it('seviyeler artan XP sırasında', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      expect(LEVELS[i].requiredXP).toBeGreaterThan(LEVELS[i - 1].requiredXP)
    }
  })
})

describe('getXPToNextLevel', () => {
  it('150 XP: mevcut ilerlemeyi doğru hesaplar', () => {
    const { current, required, next } = getXPToNextLevel(150)
    // Seviye 2: 100 XP'den başlar, seviye 3: 300 XP
    expect(current).toBe(50)   // 150 - 100
    expect(required).toBe(200) // 300 - 100
    expect(next?.number).toBe(3)
  })

  it('maksimum seviyede next = null', () => {
    const { next } = getXPToNextLevel(99999)
    expect(next).toBeNull()
  })

  it('tam seviye eşiğinde: current = 0', () => {
    const { current } = getXPToNextLevel(300)
    expect(current).toBe(0) // tam seviye 3 başlangıcı
  })
})

describe('createDefaultStudentProfile', () => {
  it('adı ve sınıfı doğru atar', () => {
    const profile = createDefaultStudentProfile('Ahmet', 8)
    expect(profile.name).toBe('Ahmet')
    expect(profile.grade).toBe(8)
  })

  it('8. sınıf için hedef lgs olur', () => {
    const profile = createDefaultStudentProfile('Fatma', 8)
    expect(profile.goal).toBe('lgs')
  })

  it('7. sınıf için hedef school olur', () => {
    const profile = createDefaultStudentProfile('Ali', 7)
    expect(profile.goal).toBe('school')
  })

  it('avatar varsayılan değerlerle gelir', () => {
    const profile = createDefaultStudentProfile('Test', 8)
    expect(profile.avatar.baseId).toBe('default')
    expect(profile.avatar.accessories).toHaveLength(0)
  })

  it('her profil benzersiz id alır', () => {
    const p1 = createDefaultStudentProfile('A', 8)
    const p2 = createDefaultStudentProfile('B', 8)
    expect(p1.id).not.toBe(p2.id)
  })
})

describe('createDefaultStudentStats', () => {
  it('tüm sayaçlar sıfırdan başlar', () => {
    const stats = createDefaultStudentStats('student-1')
    expect(stats.totalQuestions).toBe(0)
    expect(stats.totalCorrect).toBe(0)
    expect(stats.currentLevel).toBe(1)
    expect(stats.currentXP).toBe(0)
    expect(stats.accuracy).toBe(0)
    expect(stats.currentStreak).toBe(0)
  })

  it('studentId doğru atanır', () => {
    const stats = createDefaultStudentStats('test-student')
    expect(stats.studentId).toBe('test-student')
  })
})
