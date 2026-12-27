import { describe, expect, it } from 'vitest'
import { analyse, commonFindings, findings, taskEffect, type StudyFacts } from '../../src/features/school/insights'
import { classReport } from '../../src/features/school/report'

const now = new Date('2026-12-25T12:00:00Z')
const base: StudyFacts = {
  last_study_at: '2026-12-24T12:00:00Z', answered: 100, correct: 70, answered_14: 50, correct_14: 35, answered_prev14: 50, correct_prev14: 35,
  days_14: 5, days_prev14: 5, fast: 0, fast_correct: 0, normal: 100, normal_correct: 70, slow: 0, slow_correct: 0, hinted: 0,
  first_half: 50, first_half_correct: 35, last_half: 50, last_half_correct: 35, topics: [], repeat_mistakes: 0, exams: [], homework: { due: 0, missed: 0 },
}
const kinds = (f: Partial<StudyFacts>) => findings({ ...base, ...f }, now).map((x) => x.kind)
const topic = (id: string, order: number, answered: number, correct: number, unit = 'u') =>
  ({ topic_id: id, topic_name: id, unit_id: unit, topic_order: order, subject_code: 'matematik', answered, correct })
const exam = (net: number, empty = 0, total = 90) => ({ net, correct: net, wrong: 0, empty, total, created_at: '2026-12-20T00:00:00Z' })

describe('çalışma analizi', () => {
  it('sorunsuz öğrencide bulgu üretmez', () => {
    expect(kinds({})).toEqual([])
    expect(analyse([{ record_id: '1', full_name: 'A', facts: base }], now)[0].attention).toBe('ok')
  })
  it('acelecilik yalnızca hızlı cevaplar belirgin kötüyse söylenir', () => {
    expect(kinds({ fast: 30, fast_correct: 6, normal: 70, normal_correct: 56 })).toContain('fast')
    expect(kinds({ fast: 30, fast_correct: 24, normal: 70, normal_correct: 56 })).not.toContain('fast')
    expect(kinds({ answered: 15, fast: 10, fast_correct: 0, normal: 10, normal_correct: 9 })).not.toContain('fast')
  })
  it('az veride eğilim yorumu yapmaz', () => {
    const f = { ...base, answered: 5, correct: 0, answered_14: 5, correct_14: 0 }
    expect(findings(f, now)).toEqual([])
    expect(analyse([{ record_id: '1', full_name: 'A', facts: f }], now)[0].attention).toBe('nodata')
  })
  it('zayıf konunun önceki konusu da zayıfsa oradan başlatır ve konuyu iki kez yazmaz', () => {
    const list = findings({ ...base, topics: [topic('ikinci', 2, 10, 2), topic('birinci', 1, 10, 3), topic('başka', 1, 10, 9, 'v')] }, now)
    expect(list).toHaveLength(1)
    expect(list[0].topic?.id).toBe('birinci')
    expect(findings({ ...base, topics: [topic('ikinci', 2, 10, 2), topic('x', 1, 10, 3, 'v')] }, now).map((x) => x.topic?.id)).toEqual(['ikinci', 'x'])
  })
  it('deneme düşüşünü soru sayısına oranlar ve çalışma azalmasıyla ilişkilendirir', () => {
    expect(kinds({ exams: [exam(15, 0, 20), exam(68)] })).not.toContain('exam_drop')
    const drop = findings({ ...base, exams: [exam(40), exam(68)], days_14: 1, days_prev14: 8 }, now)
    expect(drop[0]).toMatchObject({ kind: 'exam_drop', level: 'high' })
    expect(drop[0].cause).toContain('azaldığı döneme')
  })
  it('çalışmayı bırakanı ve hiç başlamayanı öne alır', () => {
    expect(findings({ ...base, last_study_at: '2026-12-10T12:00:00Z' }, now)[0]).toMatchObject({ kind: 'inactive', level: 'high' })
    expect(findings({ ...base, last_study_at: null }, now)[0].title).toBe('Henüz test çözülmemiş')
  })
  it('paylaşımı kapalı öğrenciyi sona koyar, ortak durumu iki öğrenciden başlatır', () => {
    const bad = { ...base, last_study_at: null }
    const rows = analyse([{ record_id: '1', full_name: 'Ada', facts: null }, { record_id: '2', full_name: 'Can', facts: bad }, { record_id: '3', full_name: 'Ece', facts: bad }], now)
    expect(rows.map((r) => r.full_name)).toEqual(['Can', 'Ece', 'Ada'])
    expect(commonFindings(rows)).toEqual([{ kind: 'inactive', label: 'Çalışmaya ara verenler', count: 2 }])
    expect(commonFindings(rows.slice(1))).toEqual([])
  })
  it('görev etkisi', () => {
    expect(taskEffect({ answered: 2, correct: 2, before_answered: 9, before_correct: 1 })).toMatch(/yeterli cevap yok/)
    expect(taskEffect({ answered: 10, correct: 8, before_answered: 10, before_correct: 3 })).toMatch(/işe yaradı/)
    expect(taskEffect({ answered: 10, correct: 2, before_answered: 10, before_correct: 5 })).toMatch(/geriledi/)
  })
  it('gelişmiş rapor tabloları tutarlı, eski rapor değişmeden kalır', () => {
    const row = { record_id: '1', full_name: 'Ali', joined: true, last_active_at: null, quizzes_30d: 1, exam_count: 0, avg_net: null, last_net: null, mastery_avg: null }
    const old = { students: [row], weak_topics: [], assignments: [] }
    expect(classReport('O', '8-A', '2026-12-25', old).tables.map((t) => t.heading)).toEqual(['Öğrenciler', 'En zayıf konular', 'Ödevler'])
    const summary = { students: 1, joined: 1, active_7d: 1, answered: 10, correct: 5, answered_prev: 0, correct_prev: 0 }
    const rich = classReport('O', '8-A', '2026-12-25T12:00:00Z', {
      ...old, version: 2, summary, previous: null, students: [{ ...row, facts: { ...base, last_study_at: null }, teacher_note: 'Görüşüldü' }],
      teacher: { successes: 'iyi', concerns: null, requests: null, urgent: false },
      exams: [{ id: 'e', title: 'D', starts_at: '2026-12-20', student_count: 1, done_count: 0, class_net: null, school_net: null }],
    })
    for (const t of rich.tables) for (const r of t.rows) expect(r, t.heading).toHaveLength(t.rows[0].length)
    expect(JSON.stringify(rich.tables)).toContain('Görüşüldü')
  })
})
