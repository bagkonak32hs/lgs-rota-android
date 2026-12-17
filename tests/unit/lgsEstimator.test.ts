import { describe, it, expect } from 'vitest'
import { estimateLGSScore, compareWithTargetSchool } from '@engines/exam/LGSScoreEstimator'
import type { SubjectResult } from '@core/types'

describe('LGSScoreEstimator — puan ve hedef lise kıyaslaması', () => {
  it('tam doğru (90 net) için 500 puan üretir', () => {
    const full: SubjectResult[] = [
      { subjectCode: 'turkce', total: 20, correct: 20, wrong: 0, empty: 0, net: 20, percentage: 100, timeSpentSeconds: 0 },
      { subjectCode: 'matematik', total: 20, correct: 20, wrong: 0, empty: 0, net: 20, percentage: 100, timeSpentSeconds: 0 },
      { subjectCode: 'fen', total: 20, correct: 20, wrong: 0, empty: 0, net: 20, percentage: 100, timeSpentSeconds: 0 },
      { subjectCode: 'tarih', total: 10, correct: 10, wrong: 0, empty: 0, net: 10, percentage: 100, timeSpentSeconds: 0 },
      { subjectCode: 'din', total: 10, correct: 10, wrong: 0, empty: 0, net: 10, percentage: 100, timeSpentSeconds: 0 },
      { subjectCode: 'ingilizce', total: 10, correct: 10, wrong: 0, empty: 0, net: 10, percentage: 100, timeSpentSeconds: 0 },
    ]
    const res = estimateLGSScore(full)
    expect(res.estimatedScore).toBe(500)
    expect(res.totalNet).toBe(90)
  })

  it('0 net için 100 puan üretir', () => {
    const res = estimateLGSScore([])
    expect(res.estimatedScore).toBe(100)
  })

  it('hedef lise ile puan/net farkını hesaplar', () => {
    const cmp = compareWithTargetSchool(440, 'fen-genel')
    expect(cmp).not.toBeNull()
    expect(cmp?.reached).toBe(false)
    expect(cmp?.scoreDiff).toBeCloseTo(15)
    expect(cmp?.approxNetGap).toBeGreaterThan(0)
  })
})
