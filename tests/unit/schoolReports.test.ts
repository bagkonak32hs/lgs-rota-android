import { afterEach, describe, expect, it, vi } from 'vitest'
import { classReport, printReport, studentReport, successRate } from '../../src/features/school/report'
import type { StudentDetailData } from '../../src/features/school/schoolApi'

const student = { record_id: '1', full_name: 'Ali Can', joined: true, last_active_at: null, quizzes_30d: 3, exam_count: 1, avg_net: 61.5, last_net: 61.5, mastery_avg: 40 }

describe('okul raporları', () => {
  afterEach(() => { document.body.innerHTML = '' })

  it('soru çözmeyen öğrencide başarıyı sıfır yerine boş gösterir', () => {
    expect(successRate(0, 0)).toBe('—')
    expect(successRate(2, 3)).toBe('%67')
  })

  it('her tabloda satırlar başlıkla aynı sayıda sütun taşır', () => {
    const cls = classReport('Okul', '8-A', '2026-12-24T10:00:00Z', {
      students: [student, { ...student, record_id: '2', full_name: 'Ece Su', joined: false }] as never,
      weak_topics: [{ topic_id: 't', topic_name: 'Üslü İfadeler', subject_code: 'matematik', avg_score: 30, student_count: 2 }] as never,
      assignments: [{ id: 'a', title: 'Ödev', due_at: '2026-12-25T10:00:00Z', done_count: 1, student_count: 2 }] as never,
    })
    const detail: StudentDetailData = {
      full_name: 'Ali Can', grade: 8, xp: 0, level: 1, streak: 0, last_active_at: null, achievements: 0,
      totals: { quizzes: 1, answered: 3, correct: 2, seconds: 60 }, daily: [], quizzes: [], mistakes: [],
      topics: [{ topic_id: 't', topic_name: 'Konu', subject_code: 'matematik', score: 40, total_attempts: 5, correct_attempts: 2, last_studied_at: null }],
      exams: [{ id: 'e', title: 'Deneme', correct: 1, wrong: 1, empty: 0, net_score: 0.67, created_at: '2026-12-24T10:00:00Z', subject_results: [] }],
      assignments: [{ id: 'a', title: 'Ödev', due_at: '2026-12-25T10:00:00Z', target: 10, answered: 3, correct: 2, done_at: null }],
    }
    for (const t of [...cls.tables, ...studentReport('Okul', '8-A', detail).tables]) {
      for (const row of t.rows) expect(row, t.heading).toHaveLength(t.rows[0].length)
    }
    expect(cls.tables[0].rows[2]).toContain('Katılmadı')
  })

  it('yazdırırken isimleri HTML olarak yorumlamaz', () => {
    const create = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => create(tag))
    const append = document.body.appendChild.bind(document.body)
    vi.spyOn(document.body, 'appendChild').mockImplementation((node) => {
      const out = append(node)
      const win = (node as unknown as HTMLIFrameElement).contentWindow!
      win.print = vi.fn()
      win.focus = vi.fn()
      return out
    })
    printReport({ title: 'R', subtitle: '', tables: [{ heading: 'H', rows: [['Ad'], ['<img src=x onerror=alert(1)>']] }] })
    const frame = document.querySelector('iframe')!
    expect(frame.contentDocument!.querySelector('img')).toBeNull()
    expect(frame.contentDocument!.body.textContent).toContain('<img src=x')
    expect(frame.contentWindow!.print).toHaveBeenCalledOnce()
    vi.restoreAllMocks()
  })
})
