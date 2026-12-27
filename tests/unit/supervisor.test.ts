import { describe, expect, it } from 'vitest'
import { diagnoseMistake, noticeAfterAnswer, noticeWhileSolving, reviewTest, rushLimit, type AnswerSignal, type ReviewItem } from '@engines/coach/supervisor'
import type { Question } from '@core/types'

const a = (o: Partial<AnswerSignal> = {}): AnswerSignal => ({ questionId: 'q', topicId: 't', subjectCode: 'matematik', isCorrect: false, seconds: 60, awaySeconds: 0, hinted: false, rushLimit: 10, ...o })
const list = (s: string, o: Partial<AnswerSignal> = {}) => [...s].map((c) => a({ isCorrect: c === '+', ...o }))

describe('yanlışın nedeni', () => {
  const type = (o: Partial<AnswerSignal>, ctx = {}) => { const d = diagnoseMistake(a(o), ctx); return [d.type, d.sure] }
  it('okumadan cevap: dikkat; ekrandan uzakta geçen süre hız sayılmaz; süre bilinmiyorsa hız sayılmaz', () => {
    expect([type({ seconds: 3 }), type({ seconds: 3, awaySeconds: 40 }), type({ seconds: 0 })]).toEqual([['misread', true], ['knowledge_gap', false], ['knowledge_gap', false]])
  })
  it('bildiği konuda: matematikte işlem, diğerlerinde dikkat, uzun sürdüyse süre', () => {
    const topic = { total: 10, correct: 8 }
    expect([type({}, { topic }), type({ subjectCode: 'fen' }, { topic }), type({ seconds: 200 }, { topic })].map((x) => x[0])).toEqual(['calculation_error', 'misread', 'time_pressure'])
  })
  it('kavram eksiği: zayıf konu, ipucu, tekrarlanan yanlış, uzun uğraş', () => {
    for (const d of [diagnoseMistake(a(), { topic: { total: 4, correct: 1 } }), diagnoseMistake(a({ hinted: true })), diagnoseMistake(a(), { wrongBefore: true, topic: { total: 10, correct: 9 } }), diagnoseMistake(a({ seconds: 200 }))]) {
      expect(d).toMatchObject({ type: 'knowledge_gap', sure: true })
      expect(d.reason).not.toBe('')
    }
    expect(diagnoseMistake(a(), { topic: { total: 4, correct: 0 } }).reason).toContain('hiçbiri')
  })
  it('oturumun sonu süre baskısıdır', () => expect(type({ seconds: 3 }, { late: true })).toEqual(['time_pressure', true]))
  it('okuma eşiği soru uzunluğuna göre 5-20 saniye', () => {
    const q = (n: number) => ({ content: { text: 'söz '.repeat(n) }, options: [] }) as unknown as Question
    expect([rushLimit(q(5)), rushLimit(q(80)), rushLimit(q(400))]).toEqual([5, 10, 20])
  })
})

describe('test içi uyarı', () => {
  it('hızlı ve yanlış giderse uyarır; hızlı ama doğruysa ya da sprint ise uyarmaz', () => {
    expect(noticeAfterAnswer(list('--+', { seconds: 2 }), 'adaptive', [])?.kind).toBe('rush')
    expect(noticeAfterAnswer(list('-++', { seconds: 2 }), 'adaptive', [])).toBeNull()
    expect(noticeAfterAnswer(list('--+', { seconds: 2 }), 'sprint', [])).toBeNull()
  })
  it('üç yanlış, beş doğru ve sona doğru düşüş', () => {
    expect(['+---', '+++++', '+++++-+-+-', '-+-'].map((s) => noticeAfterAnswer(list(s), 'adaptive', [])?.kind)).toEqual(['streak', 'good', 'tired', undefined])
  })
  it('seviye testinde sonuç yorumu yapılmaz', () => expect(noticeAfterAnswer(list('---'), 'level_test', [])).toBeNull())
  it('aynı uyarı tekrarlanmaz, art arda uyarı ve testte üçten fazla uyarı çıkmaz', () => {
    expect(noticeAfterAnswer(list('------'), 'adaptive', [{ kind: 'streak', at: 3 }])).toBeNull()
    expect(noticeAfterAnswer(list('----'), 'adaptive', [{ kind: 'rush', at: 3 }])).toBeNull()
    expect(noticeAfterAnswer(list('---------'), 'adaptive', [{ kind: 'rush', at: 1 }, { kind: 'good', at: 2 }, { kind: 'away', at: 3 }])).toBeNull()
  })
  it('takılma dersin süresine göre; ekrandan ayrılma üçüncüde', () => {
    const s = (seconds: number, awayCount = 0, subjectCode: 'matematik' | 'turkce' = 'matematik') => noticeWhileSolving({ seconds, awayCount, subjectCode, answered: 0 }, 'adaptive', [])?.kind
    expect([s(200), s(240), s(180, 0, 'turkce'), s(5, 2), s(5, 3)]).toEqual([undefined, 'stuck', 'stuck', undefined, 'away'])
  })
})

describe('test sonu değerlendirmesi', () => {
  const items = (s: string, type?: ReviewItem['type'], topicId = 't1') => [...s].map((c, i): ReviewItem => ({ questionId: `q${i}`, topicId, isCorrect: c === '+', type: c === '+' ? undefined : type }))
  it('kavram eksiğinde konu anlatımına, diğerlerinde yanlışlara yönlendirir', () => {
    const gap = reviewTest(items('+--', 'knowledge_gap'), { t1: 'Üslü İfadeler' })!
    expect([gap.lines[0].startsWith('Üslü İfadeler konusunda 2'), gap.action?.route]).toEqual([true, '/topic/t1?t=0'])
    const calc = reviewTest(items('+--', 'calculation_error'))!
    expect([calc.lines[0].includes('işlem'), calc.action?.route]).toEqual([true, '/quiz/wrong_review?questionIds=q1,q2'])
  })
  it('hepsi doğruysa öneri yok; çok kısa test yorumlanmaz; adı bilinmeyen konu yazılmaz', () => {
    expect(reviewTest(items('+++'))!.action).toBeUndefined()
    expect(reviewTest(items('--'))).toBeNull()
    expect(reviewTest(items('---', 'knowledge_gap'))!.lines.join()).not.toContain('undefined')
  })
  it('sona doğru düşüşü söyler', () => expect(reviewTest(items('+++++-----', 'misread'))!.lines).toHaveLength(2))
})
