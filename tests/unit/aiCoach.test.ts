import { describe, it, expect } from 'vitest'
import { getSocraticHint, explainDifferently, isCurriculumSafe } from '@engines/ai/AICoachService'
import type { Question } from '@core/types'

const sampleQuestion = {
  id: 'q-test',
  topicId: '8-matematik-u1-t1',
  subjectCode: 'matematik',
  grade: 8,
  type: 'multiple_choice',
  content: { text: '24 sayısının asal çarpanları nelerdir?' },
  options: [
    { id: 'A', label: 'A', text: '2 ve 3' },
    { id: 'B', label: 'B', text: '2 ve 5' },
    { id: 'C', label: 'C', text: '3 ve 5' },
    { id: 'D', label: 'D', text: '4 ve 6' },
  ],
  correctAnswer: 'A',
  difficulty: 'easy',
  skills: ['problem_solving'],
  tags: ['standard'],
  points: 1,
  estimatedSeconds: 45,
  solution: {
    explanation: '24 = 2^3 × 3 olduğu için asal çarpanları 2 ve 3 tür.',
    whyCorrect: '2 ve 3 asaldır.',
    hints: ['24 ü en küçük asal sayı olan 2 ye bölerek başla.'],
  },
  metadata: {},
  reviewStatus: 'approved',
  version: 1,
  createdAt: 0,
  updatedAt: 0,
} as Question

describe('AICoachService — sokratik ipucu ve güvenlik', () => {
  it('sokratik ipucu doğrulanmış havuz dışı olarak işaretlenir', () => {
    const res = getSocraticHint(sampleQuestion, 1)
    expect(res.verifiedPool).toBe(false)
    expect(res.isAIGenerated).toBe(true)
    expect(res.curriculumChecked).toBe(true)
    expect(res.text).toContain('1. İpucu')
  })

  it('farklı anlat günlük yaşam benzetmesi ve özet döner', () => {
    const res = explainDifferently(sampleQuestion)
    expect(res.verifiedPool).toBe(false)
    expect(res.text.length).toBeGreaterThan(20)
  })

  it('yaşa uygun olmayan ifadeleri filtreler', () => {
    expect(isCurriculumSafe('24 sayısının çarpanları')).toBe(true)
    expect(isCurriculumSafe('kumar oyunu olasılığı')).toBe(false)
  })
})
