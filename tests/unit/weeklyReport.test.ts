import { describe, expect, it } from 'vitest'
import { isStuck, paceOf, realisticMinutes, recentStats, suggestedRaise, type DatedAnswer } from '@engines/coach/adapt'
import { buildPlan, stepRoute, type CoachInput, type CoachTopic } from '@engines/coach/coach'
import { isWeakTopic } from '@engines/coach/topicPriority'
import { buildWeeklyReport, weekStart, type ReportInput } from '@engines/coach/weeklyReport'
import type { SubjectCode, TopicMastery } from '@core/types'

const now = new Date(2026, 11, 23, 12) // çarşamba
const at = (daysAgo: number, hour = 10) => new Date(2026, 11, 23 - daysAgo, hour).getTime()
const A = (s: string, daysAgo: number, topicId = '8-fen-u3-t1', seconds = 60): DatedAnswer[] => [...s].map((c, i) => ({ at: at(daysAgo) + i, topicId, isCorrect: c === '+', seconds }))

describe('önerinin işe yarayıp yaramadığı', () => {
  const stat = (...a: DatedAnswer[][]) => recentStats(a.flat(), now).get('8-fen-u3-t1')!
  it('16 soruda ilerleme yoksa takılmış sayılır; ilerleme, tek gün ya da az soru sayılmaz', () => {
    expect([
      stat(A('++------', 5), A('+-+-----', 1)), stat(A('++------', 5), A('++++----', 1)), stat(A('++------+-------', 1)), stat(A('--------', 5)),
    ].map((s) => isStuck(s))).toEqual([true, false, false, false])
  })
  it('son cevapları iyi olan konu eski yanlışları yüzünden yeniden önerilmez', () => {
    const m = { score: 40, totalAttempts: 30, correctAttempts: 10 } as TopicMastery
    expect(isWeakTopic(m, stat(A('----------', 9), A('+++++++-', 1)))).toBe(false)
    expect(isWeakTopic(m, stat(A('++++++++++', 9), A('--------', 1)))).toBe(true)
  })
  const topic = (id: string): [string, CoachTopic] => [id, { id, name: id, subjectCode: id.split('-')[1] as SubjectCode, questionCount: 10 }]
  const m = (topicId: string): TopicMastery => ({ id: topicId, studentId: 's', topicId, subjectCode: topicId.split('-')[1] as SubjectCode, score: 20, level: 'beginner', totalAttempts: 20, correctAttempts: 5, lastStudiedAt: 0, nextReviewAt: 0, reviewIntervalDays: 3, updatedAt: 0 })
  const plan = (ids: string[], recent: CoachInput['recent']) => buildPlan({ now, minutes: 15, daysToExam: 170, masteries: ids.map(m), recent, topics: new Map(ids.map(topic)), dueMistakeIds: [], daysSinceExam: 2, taskTopicIds: [] })
  it('takılan konuda plan soru yerine konu anlatımına yönlendirir', () => {
    const [step] = plan(['8-fen-u3-t1'], recentStats([...A('++------', 5), ...A('+-+-----', 1)], now))
    expect([step.kind, stepRoute(step), step.questions]).toEqual(['lesson', '/topic/8-fen-u3-t1?t=0', 5])
    expect(step.reason).toContain('Önceki 8 soruda 2, son 8 soruda 2')
  })
  it('iki gün üst üste çalışılan takılmış konu dinlenir; başka eksik yoksa yine gelir', () => {
    const recent = recentStats([...A('++------', 2), ...A('+-+-----', 1)], now)
    expect(plan(['8-fen-u3-t1', '8-din-u1-t1'], recent)[0].topicId).toBe('8-din-u1-t1')
    expect(plan(['8-fen-u3-t1'], recent)[0].topicId).toBe('8-fen-u3-t1')
  })
})

describe('plan temposu', () => {
  const pace = (perDay: number, activeDays = 5) => ({ perDay, activeDays })
  it('planın çok altında kalan öğrenciye bitirebileceği kadar verilir', () => {
    expect([realisticMinutes(60, pace(12)), realisticMinutes(60, pace(5)), realisticMinutes(30, pace(14)), realisticMinutes(60, pace(12, 3)), realisticMinutes(15, pace(2))]).toEqual([30, 15, 30, 60, 15])
  })
  it('planını düzenli aşana süre artışı önerilir', () => {
    expect([suggestedRaise(30, pace(30)), suggestedRaise(30, pace(25)), suggestedRaise(60, pace(90)), suggestedRaise(30, pace(40, 2))]).toEqual([45, null, null, null])
  })
  it('bugün ve 14 günden eskisi sayılmaz', () => {
    expect(paceOf([...A('++++', 0), ...A('++', 1), ...A('++++', 14), ...A('+++++', 15)], now)).toEqual({ activeDays: 2, perDay: 3 })
  })
})

describe('haftalık karne', () => {
  const names = new Map([['8-fen-u3-t1', 'Basınç'], ['8-din-u1-t1', 'Kader']])
  const report = (o: Partial<ReportInput>) => buildWeeklyReport({ now, weeksAgo: 0, answers: [], exams: [], mistakes: [], topicNames: names, ...o })
  it('hafta pazartesi başlar; pazar günü önceki pazartesiye aittir', () => {
    expect([weekStart(now), weekStart(new Date(2026, 11, 27, 23)), weekStart(now, 1)].map((d) => d.getDate())).toEqual([21, 21, 14])
  })
  it('çalışma yoksa karne yok', () => expect(report({ answers: A('++++', 9) })).toBeNull())
  it('sayılar ve geçen haftanın aynı günleriyle karşılaştırma', () => {
    const r = report({ answers: [...A('++--', 1), ...A('+', 0), ...A('+-', 8), ...A('++++++', 4)] })! // 4 gün önce = geçen cumartesi, sayılmaz
    expect(r.current).toEqual({ questions: 5, accuracy: 60, days: 2, minutes: 5 })
    expect(r.previous).toMatchObject({ questions: 2, days: 1 })
  })
  it('deneme soruları ve süresi dahil; açık unutulan soru süreyi şişirmez', () => {
    const r = report({ answers: A('+', 1, '8-fen-u3-t1', 99999), exams: [{ at: at(1), correct: 40, wrong: 20, net: 33.33, total: 90, seconds: 3600 }] })!
    expect(r.current).toMatchObject({ questions: 61, days: 1, minutes: 70 })
  })
  it('konuda ilerleme, gerileme ve notları', () => {
    const r = report({ answers: [...A('+---', 10), ...A('+++-', 1), ...A('+++-', 10, '8-din-u1-t1'), ...A('----', 1, '8-din-u1-t1')] })!
    expect(r.outcomes.map((o) => [o.name, o.verdict])).toEqual([['Basınç', 'better'], ['Kader', 'worse']])
    expect(r.good.join()).toContain('Basınç: doğru oranın %25 iken %75 oldu')
    expect(r.watch.join()).toContain('Kader')
    expect(r.goal).toContain('Kader')
  })
  it('takılan konuda yöntem değişeceğini söyler', () => {
    const r = report({ answers: [...A('++------', 10), ...A('+-+-----', 1)] })!
    expect(r.outcomes[0]).toMatchObject({ verdict: 'same', note: expect.stringContaining('konu anlatımına') })
    expect(r.goal).toBe('Hafta sonuna kadar önce Basınç konusunun anlatımını bitir, sonra 5 soru çöz.')
  })
  it('deneme neti yalnızca aynı uzunluktaki denemeyle karşılaştırılır', () => {
    const exam = (daysAgo: number, net: number, total = 90) => ({ at: at(daysAgo), correct: 10, wrong: 0, net, total, seconds: 0 })
    expect(report({ exams: [exam(9, 40), exam(5, 10, 20), exam(1, 45.5)] })!.good.join()).toContain('45,5 net yaptın, bir öncekinde 40 netti')
    expect(report({ exams: [exam(5, 10, 20), exam(1, 45)] })!.good.join()).not.toContain('net')
  })
  it('baskın yanlış nedeni en az 3 yanlışta söylenir, kapanan yanlış başarıdır', () => {
    const mis = (type: 'misread' | 'knowledge_gap', solved = false) => ({ type, solved, at: at(1) })
    const r = report({ answers: A('----', 1), mistakes: [mis('misread'), mis('misread'), mis('misread'), mis('knowledge_gap'), mis('knowledge_gap', true)] })!
    expect(r.watch.join()).toContain('4 yanlışının 3 tanesi dikkat')
    expect(r.good.join()).toContain('1 soruyu kapattın')
  })
  it('biten haftanın hedefi gerçekçi: bir gün fazlası', () => {
    const r = report({ weeksAgo: 1, answers: [...A('++++++++++++', 9), ...A('++++++++', 8)] })!
    expect([r.current.days, r.goal, r.end.getDate()]).toEqual([2, 'Yeni hafta en az 3 gün çalış, günde 10 soru yeter.', 20])
  })
})
