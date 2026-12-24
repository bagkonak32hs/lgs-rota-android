import { describe, it, expect } from 'vitest'
import {
  getRehearsalWindowState,
  rehearsalExamId,
  rehearsalWeekFromExamId,
  selectWeeklyRehearsalQuestions,
} from '../../src/engines/exam/WeeklyRehearsalService'
import type { Question, SubjectCode } from '../../src/core/types'

function makePool(): Question[] {
  const subjects: SubjectCode[] = ['turkce', 'tarih', 'din', 'ingilizce', 'matematik', 'fen']
  const out: Question[] = []
  for (const sc of subjects) {
    for (let i = 1; i <= 40; i++) {
      out.push({
        id: `${sc}-${i}`,
        topicId: `${sc}-t1`,
        subjectCode: sc,
        grade: 8,
        type: 'multiple_choice',
        content: { text: `Soru ${sc} ${i}` },
        options: [],
        correctAnswer: 'A',
        difficulty: 'medium',
        skills: [],
        tags: [],
        points: 10,
        estimatedSeconds: 60,
        metadata: {},
        reviewStatus: 'approved',
        version: 1,
        createdAt: 0,
        updatedAt: 0,
      })
    }
  }
  return out
}

describe('WeeklyRehearsalService', () => {
  it('prova kimliği veritabanının kabul ettiği bir UUID olur ve haftaya geri çevrilir', () => {
    const id = rehearsalExamId('2026-12-27')
    expect(id).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/)
    expect(rehearsalWeekFromExamId(id)).toBe('2026-12-27')
    expect(rehearsalExamId('2027-01-03')).not.toBe(id)
    expect(rehearsalWeekFromExamId('c0000000-0000-4000-8000-000000002026')).toBeNull()
  })

  it('detects Sunday 09:20 Istanbul time as waiting_room', () => {
    // 2026-12-06 is Sunday; 06:20 UTC = 09:20 Europe/Istanbul (UTC+3)
    const d = new Date('2026-12-06T06:20:00Z')
    const state = getRehearsalWindowState(d)
    expect(state.phase).toBe('waiting_room')
    expect(state.secondsToStart).toBe(600)
  })

  it('detects Sunday 09:35 Istanbul time as live_open with 5m late', () => {
    const d = new Date('2026-12-06T06:35:00Z')
    const state = getRehearsalWindowState(d)
    expect(state.phase).toBe('live_open')
    expect(state.secondsLate).toBe(300)
  })

  it('detects Sunday 09:41 Istanbul time as late_locked', () => {
    const d = new Date('2026-12-06T06:41:00Z')
    const state = getRehearsalWindowState(d)
    expect(state.phase).toBe('late_locked')
  })

  it('selects equal 90 questions for same weekKey and different questions for next week', () => {
    const pool = makePool()
    const w1a = selectWeeklyRehearsalQuestions(pool, '2026-12-06')
    const w1b = selectWeeklyRehearsalQuestions(pool, '2026-12-06')
    const w2 = selectWeeklyRehearsalQuestions(pool, '2026-12-13')

    expect(w1a.flat().length).toBe(90)
    expect(w1a.flat().map((q) => q.id)).toEqual(w1b.flat().map((q) => q.id))
    expect(w1a.flat().map((q) => q.id)).not.toEqual(w2.flat().map((q) => q.id))
  })
})
