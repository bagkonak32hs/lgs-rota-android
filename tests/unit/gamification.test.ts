import { describe, it, expect } from 'vitest'
import { getLevelForXP, getXPToNextLevel, LEVELS } from '@engines/gamification/levels'

describe('Level System', () => {
  it('returns level 1 for 0 XP', () => {
    expect(getLevelForXP(0).number).toBe(1)
  })

  it('returns level 2 at 100 XP', () => {
    expect(getLevelForXP(100).number).toBe(2)
  })

  it('returns level 2 for 150 XP (between 100 and 300)', () => {
    expect(getLevelForXP(150).number).toBe(2)
  })

  it('returns correct level for large XP', () => {
    expect(getLevelForXP(10000).number).toBe(12)
    expect(getLevelForXP(10001).number).toBe(12)
  })

  it('handles XP just below next level threshold', () => {
    expect(getLevelForXP(299).number).toBe(2)
    expect(getLevelForXP(300).number).toBe(3)
  })

  it('getXPToNextLevel returns progress correctly', () => {
    const { current, required } = getXPToNextLevel(150)
    // At 150 XP: level 2 (100 XP), next level at 300 XP
    expect(current).toBe(50)  // 150 - 100
    expect(required).toBe(200) // 300 - 100
  })

  it('returns null next level at max level', () => {
    const { next } = getXPToNextLevel(99999)
    expect(next).toBeNull()
  })

  it('levels are in ascending order', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      expect(LEVELS[i].requiredXP).toBeGreaterThan(LEVELS[i - 1].requiredXP)
    }
  })
})
