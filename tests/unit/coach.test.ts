import { describe, expect, it } from 'vitest'
import { buildPlan, isStepDone, LEVEL_TEST_IDS, phaseFor, stepRoute, type CoachInput, type CoachTopic, type TodayWork } from '@engines/coach/coach'
import { isWeakTopic, rankWeakTopics } from '@engines/coach/topicPriority'
import { nextTopicMastery } from '@engines/question/MasteryService'
import { isQuestionApproved } from '@engines/question/QuestionQuality'
import TOPICS from '@data/questionTopics.json'
import type { Question, SubjectCode, TopicMastery } from '@core/types'

const now = new Date(2026, 11, 23, 12) // çarşamba
const DAY = 86_400_000
const m = (topicId: string, score: number, total: number, correct: number, dueInDays = 5): TopicMastery => ({
  id: topicId, studentId: 's', topicId, subjectCode: topicId.split('-')[1] as SubjectCode, score, level: 'beginner', totalAttempts: total, correctAttempts: correct,
  lastStudiedAt: now.getTime() - 6 * DAY, nextReviewAt: now.getTime() + dueInDays * DAY, reviewIntervalDays: 3, updatedAt: 0,
})
const T = (id: string, questionCount = 10): [string, CoachTopic] => [id, { id, name: `Ad ${id}`, subjectCode: id.split('-')[1] as SubjectCode, questionCount }]
const topics = new Map([T('8-matematik-u1-t1'), T('8-matematik-u1-t2'), T('8-matematik-u5-t2'), T('8-fen-u3-t1'), T('8-tarih-u1-t1'), T('8-turkce-u2-t3'), T('8-din-u1-t1', 2)])
const input = (o: Partial<CoachInput>): CoachInput => ({ now, minutes: 60, daysToExam: 170, masteries: [], recent: new Map(), topics, dueMistakeIds: [], daysSinceExam: 2, taskTopicIds: [], ...o })

describe('zayıf konu sıralaması', () => {
  it('katsayısı yüksek dersi öne alır; tek doğruyla başlayan konu zayıf değildir', () => {
    const list = [m('8-tarih-u1-t1', 20, 8, 2), m('8-matematik-u1-t1', 20, 8, 2), m('8-fen-u3-t1', 15, 1, 1)]
    expect(rankWeakTopics(list).map((x) => x.subjectCode)).toEqual(['matematik', 'tarih'])
  })
  it('son dönemde düzelen konu eski yanlışları yüzünden zayıf sayılmaz', () => {
    expect(isWeakTopic(m('8-fen-u3-t1', 50, 20, 6), { answered: 10, correct: 9 })).toBe(false)
  })
})

describe('buildPlan', () => {
  it('süreye göre adım sayısı değişir', () => {
    const masteries = [m('8-matematik-u5-t2', 20, 8, 2), m('8-fen-u3-t1', 30, 8, 3), m('8-tarih-u1-t1', 70, 9, 8, -1)]
    expect([15, 30, 45, 60].map((minutes) => buildPlan(input({ minutes, masteries, dueMistakeIds: ['a', 'b', 'c'] })).length)).toEqual([1, 2, 3, 4])
  })
  it('her adımın gerçek veriye dayanan bir nedeni ve geçerli bağlantısı var; konu tekrarlanmaz', () => {
    const steps = buildPlan(input({ masteries: [m('8-matematik-u5-t2', 20, 8, 2), m('8-tarih-u1-t1', 70, 9, 8, -1)], recent: new Map([['8-matematik-u5-t2', { answered: 8, correct: 2 }]]), dueMistakeIds: ['a', 'b', 'c', 'd'] }))
    expect(steps.map((s) => s.kind)).toEqual(['weak', 'review', 'mistakes', 'new'])
    expect(steps[0].reason).toContain('8 soru çözdün, 2 tanesi doğru')
    expect(steps[1].reason).toContain('6 gündür')
    expect(steps[2].reason).toContain('4 yanlışının')
    expect(stepRoute(steps[2])).toBe('/quiz/wrong_review?questionIds=a,b,c,d')
    const ids = steps.flatMap((s) => s.topicId ?? [])
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('çok eksik varken yeni konu açmaz, eksikleri farklı derslerden verir', () => {
    const masteries = [m('8-matematik-u5-t2', 25, 1, 0), m('8-matematik-u1-t1', 25, 1, 0), m('8-fen-u3-t1', 25, 1, 0), m('8-turkce-u2-t3', 25, 1, 0)]
    const steps = buildPlan(input({ minutes: 45, masteries }))
    expect(steps.map((s) => s.kind)).toEqual(['weak', 'weak', 'weak'])
    expect(new Set(steps.map((s) => s.subjectCode)).size).toBe(3)
    expect(steps.filter((s) => s.reason.includes('LGS puanını'))).toHaveLength(1)
  })
  it('önceki konu da zayıfsa temelden başlar', () => {
    const [first] = buildPlan(input({ masteries: [m('8-matematik-u1-t2', 5, 10, 1), m('8-matematik-u1-t1', 40, 10, 5)] }))
    expect(first.topicId).toBe('8-matematik-u1-t1')
    expect(first.reason).toContain('Ad 8-matematik-u1-t2 konusu da bunun üzerine')
  })
  it('günlük görevdeki zayıf konu ilk adım olur', () => {
    const masteries = [m('8-matematik-u5-t2', 5, 10, 1), m('8-tarih-u1-t1', 45, 10, 5)]
    expect(buildPlan(input({ masteries, taskTopicIds: ['8-tarih-u1-t1'] }))[0].topicId).toBe('8-tarih-u1-t1')
  })
  it('son dönemde yanlışlar önce gelir, yeni konu açılmaz', () => {
    const steps = buildPlan(input({ daysToExam: 20, masteries: [m('8-matematik-u5-t2', 20, 8, 2)], dueMistakeIds: ['a', 'b', 'c'] }))
    expect(steps[0].kind).toBe('mistakes')
    expect(steps.some((s) => s.kind === 'new')).toBe(false)
  })
  it('deneme yalnızca hafta sonu, ek öneri olarak gelir; 7. sınıfa gelmez', () => {
    const saturday = new Date(2026, 11, 26, 12), masteries = [m('8-matematik-u5-t2', 20, 8, 2)]
    const exam = (o: Partial<CoachInput>) => buildPlan(input({ masteries, daysSinceExam: null, ...o })).find((s) => s.kind === 'exam')
    expect([exam({})?.optional, exam({ now: saturday })?.optional, exam({ now: saturday, daysToExam: null }), exam({ now: saturday, daysSinceExam: 3 })]).toEqual([undefined, true, undefined, undefined])
  })
  it('sorusu az konu yeni konu olarak önerilmez; veri yoksa plan boş kalabilir', () => {
    expect(buildPlan(input({})).some((s) => s.topicId === '8-din-u1-t1')).toBe(false)
    expect(buildPlan(input({ topics: new Map() }))).toEqual([])
  })
})

describe('adımın bitmesi', () => {
  const work = (o: Partial<TodayWork>): TodayWork => ({ topicIds: new Set(), answeredByTopic: new Map(), questionIds: new Set(), exam: false, ...o })
  it('konu testi ya da konudan 5 cevap; yanlışlarda yarısı', () => {
    const [topic] = buildPlan(input({ masteries: [m('8-matematik-u5-t2', 20, 8, 2)] }))
    expect([work({}), work({ topicIds: new Set(['8-matematik-u5-t2']) }), work({ answeredByTopic: new Map([['8-matematik-u5-t2', 4]]) }), work({ answeredByTopic: new Map([['8-matematik-u5-t2', 5]]) })].map((w) => isStepDone(topic, w))).toEqual([false, true, false, true])
    const mistakes = buildPlan(input({ dueMistakeIds: ['a', 'b', 'c'] })).find((s) => s.kind === 'mistakes')!
    expect([isStepDone(mistakes, work({ questionIds: new Set(['a']) })), isStepDone(mistakes, work({ questionIds: new Set(['a', 'c']) }))]).toEqual([false, true])
  })
})

describe('seviye testi', () => {
  it('20 farklı konudan, onaylı ve 6 dersi kapsayan sorular', () => {
    const t = LEVEL_TEST_IDS.map((id) => (TOPICS as Record<string, string | null>)[id])
    expect(t.every(Boolean)).toBe(true)
    expect(new Set(t).size).toBe(20)
    expect(new Set(t.map((x) => x!.split('-')[1])).size).toBe(6)
    expect(LEVEL_TEST_IDS.every((id) => isQuestionApproved({ id, reviewStatus: 'approved' } as Question))).toBe(true)
  })
  it('yanlış konu zayıf, doğru konu zayıf değil', () => {
    const right = nextTopicMastery(undefined, 's', '8-fen-u3-t1', 'fen', true, true), wrong = nextTopicMastery(undefined, 's', '8-fen-u3-t2', 'fen', false, true)
    expect([right.score, wrong.score, isWeakTopic(right), isWeakTopic(wrong)]).toEqual([55, 25, false, true])
    expect(nextTopicMastery(right, 's', '8-fen-u3-t1', 'fen', true, true).score).toBeGreaterThan(55)
  })
  it('dönemler', () => expect([phaseFor(null), phaseFor(121), phaseFor(120), phaseFor(30)]).toEqual(['learn', 'learn', 'strengthen', 'final']))
})
