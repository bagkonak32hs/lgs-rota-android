import { describe, it, expect } from 'vitest'
import {
  isSundaySystemExamBlackout,
  validateRoomCreationTime,
  selectRoomQuestions,
} from '../../src/engines/exam/StudentRoomService'
import type { Question, SubjectCode } from '../../src/core/types'

function makePool(): Question[] {
  const subjects: SubjectCode[] = ['turkce', 'tarih', 'din', 'ingilizce', 'matematik', 'fen']
  const out: Question[] = []
  for (const sc of subjects) {
    for (let i = 1; i <= 25; i++) {
      out.push({
        id: `${sc}-${i}`,
        topicId: `${sc}-t1`,
        subjectCode: sc,
        grade: 8,
        type: 'multiple_choice',
        content: { text: `Soru ${sc} ${i}` },
        options: [
          { id: 'A', label: 'A', text: 'A' },
          { id: 'B', label: 'B', text: 'B' },
          { id: 'C', label: 'C', text: 'C' },
          { id: 'D', label: 'D', text: 'D' },
        ],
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

describe('StudentRoomService', () => {
  it('blocks room creation on Sunday between 09:30 and 13:30 Istanbul time', () => {
    expect(isSundaySystemExamBlackout(new Date('2026-12-06T09:29:59+03:00'))).toBe(false)
    expect(isSundaySystemExamBlackout(new Date('2026-12-06T09:30:00+03:00'))).toBe(true)
    expect(isSundaySystemExamBlackout(new Date('2026-12-06T11:15:00+03:00'))).toBe(true)
    expect(isSundaySystemExamBlackout(new Date('2026-12-06T13:30:00+03:00'))).toBe(true)
    expect(isSundaySystemExamBlackout(new Date('2026-12-06T13:30:01+03:00'))).toBe(false)
    expect(isSundaySystemExamBlackout(new Date('2026-12-07T10:30:00+03:00'))).toBe(false)
  })

  it('rejects rooms created during or scheduled for Sunday 09:30-13:30', () => {
    // Attempt during blackout
    const duringBlackout = validateRoomCreationTime(
      new Date('2026-12-06T10:00:00+03:00'),
      '2026-12-07T20:00:00+03:00'
    )
    expect(duringBlackout.ok).toBe(false)

    // Attempt on Monday scheduled for Sunday 10:00
    const scheduledInBlackout = validateRoomCreationTime(
      new Date('2026-12-07T15:00:00+03:00'),
      '2026-12-13T10:00:00+03:00'
    )
    expect(scheduledInBlackout.ok).toBe(false)

    // Valid Sunday 14:00
    const validAfterBlackout = validateRoomCreationTime(
      new Date('2026-12-07T15:00:00+03:00'),
      '2026-12-13T14:00:00+03:00'
    )
    expect(validAfterBlackout.ok).toBe(true)
  })

  it('selects identical deterministic questions for everyone joining the same room', () => {
    const pool = makePool()
    const a1 = selectRoomQuestions(pool, 'room-abc', 'mini_karma')
    const a2 = selectRoomQuestions(pool, 'room-abc', 'mini_karma')
    const b1 = selectRoomQuestions(pool, 'room-xyz', 'mini_karma')

    expect(a1.flat().map((q) => q.id)).toEqual(a2.flat().map((q) => q.id))
    expect(a1.flat()).toHaveLength(20)
    expect(a1.flat().map((q) => q.id)).not.toEqual(b1.flat().map((q) => q.id))
  })
})
