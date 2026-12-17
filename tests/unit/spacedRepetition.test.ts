import { describe, it, expect } from 'vitest'
import { calculateSM2NextReview, calculateEloScore } from '@engines/question/MasteryService'

describe('SM-2 & Elo Aralıklı Tekrar', () => {
  it('yanlış cevapta tekrar aralığını 1 güne sıfırlar', () => {
    const res = calculateSM2NextReview(14, 2.5, 1, 1_000_000)
    expect(res.intervalDays).toBe(1)
    expect(res.easeFactor).toBeGreaterThanOrEqual(1.3)
    expect(res.nextReviewAt).toBe(1_000_000 + 24 * 60 * 60 * 1000)
  })

  it('ardışık doğru cevaplarda aralığı kademeli artırır', () => {
    const r1 = calculateSM2NextReview(1, 2.5, 4, 0)
    expect(r1.intervalDays).toBe(3)
    const r2 = calculateSM2NextReview(r1.intervalDays, r1.easeFactor, 4, 0)
    expect(r2.intervalDays).toBe(6)
    const r3 = calculateSM2NextReview(r2.intervalDays, r2.easeFactor, 5, 0)
    expect(r3.intervalDays).toBeGreaterThan(6)
  })

  it('Elo skoru doğru cevapta artar, yanlışta azalır ve 0-100 sınırında kalır', () => {
    const up = calculateEloScore(50, 50, true)
    const down = calculateEloScore(50, 50, false)
    expect(up).toBeGreaterThan(50)
    expect(down).toBeLessThan(50)
    expect(calculateEloScore(100, 20, true)).toBeLessThanOrEqual(100)
    expect(calculateEloScore(0, 80, false)).toBeGreaterThanOrEqual(0)
  })
})
