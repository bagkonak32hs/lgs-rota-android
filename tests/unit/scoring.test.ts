import { describe, it, expect } from 'vitest'
import { calculateNet, scoreExam } from '@engines/exam/ScoringService'
import type { ExamAttempt, ExamDefinition, Question } from '@core/types'

describe('calculateNet — LGS net puanı', () => {
  it('saf doğrular: net = doğru sayısı', () => {
    expect(calculateNet(10, 0)).toBe(10)
  })

  it('3 yanlış = 1 doğru düşürür', () => {
    expect(calculateNet(10, 3)).toBe(9)
  })

  it('tüm yanlış: negatife düşmez, 0 döner', () => {
    expect(calculateNet(0, 40)).toBe(0)
  })

  it('boş bırakılan soru skoru etkilemez', () => {
    expect(calculateNet(5, 0)).toBe(5)
  })

  it('tam LGS sınavı senaryosu — sözel 35D 5Y', () => {
    const net = calculateNet(35, 5)
    expect(net).toBeCloseTo(33.33, 2)
  })

  it('tam LGS sınavı senaryosu — sayısal 40D 10Y', () => {
    const net = calculateNet(40, 10)
    expect(net).toBeCloseTo(36.67, 2)
  })

  it('1 doğru 3 yanlış: net = 0', () => {
    expect(calculateNet(1, 3)).toBe(0)
  })
})

describe('scoreExam — sınav puanlama', () => {
  const makeQuestion = (id: string, subject: 'matematik' | 'turkce', answer: string): Question =>
    ({
      id,
      topicId: 'topic-1',
      subjectCode: subject,
      grade: 8,
      type: 'multiple_choice',
      content: { text: 'Test sorusu' },
      options: [
        { id: 'A', label: 'A', text: 'Şık A' },
        { id: 'B', label: 'B', text: 'Şık B' },
      ],
      correctAnswer: answer,
      difficulty: 'medium',
      skills: [],
      tags: [],
      points: 1,
      estimatedSeconds: 60,
      metadata: {},
      reviewStatus: 'approved',
      version: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    } as Question)

  const definition: ExamDefinition = {
    id: 'exam-1',
    type: 'lgs_full',
    title: 'Test Sınavı',
    subjects: ['matematik', 'turkce'],
    questionCount: 4,
    timeLimitSeconds: 2400,
    sessions: [
      { name: 'Sözel', subjects: ['turkce'], questionCount: 2, timeLimitSeconds: 1200 },
      { name: 'Sayısal', subjects: ['matematik'], questionCount: 2, timeLimitSeconds: 1200 },
    ],
    metadata: {},
    isActive: true,
    createdAt: Date.now(),
  }

  const questions = [
    makeQuestion('q1', 'matematik', 'A'),
    makeQuestion('q2', 'matematik', 'B'),
    makeQuestion('q3', 'turkce', 'A'),
    makeQuestion('q4', 'turkce', 'B'),
  ]

  const attempt: ExamAttempt = {
    id: 'attempt-1',
    examDefinitionId: 'exam-1',
    studentId: 'student-1',
    state: 'completed',
    startedAt: Date.now() - 60000,
    answers: [
      { questionId: 'q1', selectedOption: 'A', isMarked: false, isSkipped: false, timeSpentSeconds: 30 }, // doğru
      { questionId: 'q2', selectedOption: 'A', isMarked: false, isSkipped: false, timeSpentSeconds: 30 }, // yanlış (B)
      { questionId: 'q3', selectedOption: 'A', isMarked: false, isSkipped: false, timeSpentSeconds: 30 }, // doğru
      { questionId: 'q4', isMarked: false, isSkipped: true, timeSpentSeconds: 0 },                        // boş
    ],
    currentQuestionIndex: 3,
    currentSessionIndex: 1,
    timeRemainingSeconds: 0,
    isTimerPaused: false,
  }

  it('doğru/yanlış/boş sayılarını doğru hesaplar', () => {
    const result = scoreExam(attempt, definition, questions)
    expect(result.correct).toBe(2)
    expect(result.wrong).toBe(1)
    expect(result.empty).toBe(1)
  })

  it('net puanı LGS formülüyle hesaplar', () => {
    const result = scoreExam(attempt, definition, questions)
    // 2 doğru - 1 yanlış / 3 = 1.67
    expect(result.netScore).toBeCloseTo(1.67, 2)
  })

  it('konu bazlı sonuçları üretir', () => {
    const result = scoreExam(attempt, definition, questions)
    const mat = result.subjectResults.find((s) => s.subjectCode === 'matematik')
    const tur = result.subjectResults.find((s) => s.subjectCode === 'turkce')
    expect(mat?.correct).toBe(1)
    expect(mat?.wrong).toBe(1)
    expect(tur?.correct).toBe(1)
    expect(tur?.empty).toBe(1)
  })

  it('zaman analizini hesaplar', () => {
    const result = scoreExam(attempt, definition, questions)
    expect(result.timeAnalysis.totalSeconds).toBe(90)
    expect(result.timeAnalysis.averagePerQuestion).toBe(23) // Math.round(90/4)
  })
})
