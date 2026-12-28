import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LEVEL_TEST_IDS } from '@engines/coach/coach'
import { getTopicSummary } from '@data/topicSummaries'
import { getTopicVideoId } from '@data/topicVideos'
import { mixByLevel, pickBalanced, type PoolItem } from '@engines/question/AdaptiveSelector'
import { nextTopicMastery, splitReviewed } from '@engines/question/MasteryService'
import { generateWeeklyStudyPlan, markSolvedDays } from '@engines/study/StudyPlanService'
import { gamificationService } from '@engines/gamification/GamificationService'
import { OFF_CURRICULUM_IDS, withCorrectTopics } from '@engines/question/questionTopics'
import TOPICS from '@data/questionTopics.json'
import type { Question, TaskItem } from '@core/types'

const items = (prefix: string, n: number, difficulty: PoolItem['difficulty'], topicId?: string): PoolItem[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}`, difficulty, topicId }))
const count = (list: PoolItem[], prefix: string) => list.filter((q) => q.id.startsWith(prefix)).length

describe('mixByLevel', () => {
  it('%70 hedef, %20 üst, %10 alt zorluk seçer', () => {
    const r = mixByLevel([...items('k', 20, 'easy'), ...items('o', 20, 'medium'), ...items('z', 20, 'hard')], [], 'medium', 10)
    expect([count(r, 'o'), count(r, 'z'), count(r, 'k')]).toEqual([7, 2, 1])
  })
  it('görülmüş soruyu yalnızca yeni soru yetmeyince verir, aynı soruyu iki kez vermez', () => {
    const r = mixByLevel(items('yeni', 4, 'medium'), items('eski', 20, 'medium'), 'medium', 10)
    expect([count(r, 'yeni'), count(r, 'eski'), new Set(r).size]).toEqual([4, 6, 10])
  })
  it('istenen zorlukta soru yoksa yakın zorlukla, havuz azsa olanla döner', () => {
    expect(mixByLevel(items('o', 12, 'medium'), [], 'very_hard', 10)).toHaveLength(10)
    expect(mixByLevel(items('o', 3, 'medium'), [], 'easy', 10)).toHaveLength(3)
  })
})

describe('pickBalanced', () => {
  const mastery = Array.from({ length: 20 }, (_, i) => ({ topicId: `t${i}`, score: i * 5 }))
  const pool = [...mastery.flatMap((m) => items(`${m.topicId}-`, 8, 'medium', m.topicId)), ...items('konusuz', 40, 'medium')]
  const isWeak = (q: PoolItem) => !!q.topicId && Number(q.topicId.slice(1)) < 8
  it('çok konuda bile en az %60 zayıf konudan gelir ve sayı tamdır', () => {
    for (let i = 0; i < 30; i++) {
      const r = pickBalanced(pool, mastery, new Set(), 10, 'medium')
      expect(new Set(r).size).toBe(10)
      expect(r.filter(isWeak).length).toBeGreaterThanOrEqual(6)
    }
  })
  it('konusuz sorular da çıkabilir; son görülenler çıkmaz', () => {
    let free = 0
    const recent = new Set(pool.filter((q) => q.id.endsWith('1')).map((q) => q.id))
    for (let i = 0; i < 40; i++) {
      const r = pickBalanced(pool, mastery, recent, 10, 'medium')
      free += count(r, 'konusuz')
      expect(r.some((q) => recent.has(q.id))).toBe(false)
    }
    expect(free).toBeGreaterThan(0)
  })
  it('zayıf konunun sorusu bitince sıradaki zayıf konudan tamamlar', () => {
    const p = [...items('a', 1, 'medium', 't0'), ...items('b', 9, 'medium', 't8'), ...items('g', 40, 'medium')]
    expect(pickBalanced(p, mastery, new Set(), 10, 'medium').filter((q) => q.topicId).length).toBeGreaterThanOrEqual(6)
  })
  it('sorusu olmayan zayıf konular testi eksiltmez', () => {
    expect(pickBalanced(items('g', 15, 'medium'), mastery, new Set(), 10, 'medium')).toHaveLength(10)
  })
})

describe('yanlış defteri', () => {
  const now = new Date(2026, 11, 26, 12)
  const m = (id: string, n: number | null, day: number) => ({ id, consecutive_correct: n, last_encountered_at: new Date(2026, 11, day, 10).toISOString() })
  it('ilk doğru işaretlenir, aynı gün tekrar kapatmaz, başka gün kapatır', () => {
    expect(splitReviewed([m('a', 0, 26), m('b', null, 20), m('c', 1, 26), m('d', 1, 25)], now)).toEqual({ first: ['a', 'b'], solved: ['d'] })
  })
})

describe('konu puanı', () => {
  it('ilk doğru 15, ilk yanlış 0; sonraki yanlış puanı düşürür ve tekrarı yarına alır', () => {
    const first = nextTopicMastery(undefined, 's', 't', 'matematik', true)
    expect(first.score).toBe(15)
    expect(nextTopicMastery(undefined, 's', 't', 'matematik', false).score).toBe(0)
    const wrong = nextTopicMastery({ ...first, score: 50 }, 's', 't', 'matematik', false)
    expect([wrong.score < 50, wrong.reviewIntervalDays, wrong.totalAttempts, wrong.id]).toEqual([true, 1, 2, first.id])
  })
})

describe('haftalık plan', () => {
  it('yalnızca o gün o dersin hedefi dolunca işaretler; sıfırlanmış günü işaretlemez', () => {
    const plan = generateWeeklyStudyPlan('s', 30, [], new Date('2026-12-01T10:00:00Z'))
    plan[2].targetQuestions = 0
    const solved = new Map([[`${plan[0].date}|${plan[0].subjectCode}`, plan[0].targetQuestions], [`${plan[1].date}|${plan[1].subjectCode}`, plan[1].targetQuestions - 1], [`${plan[3].date}|${plan[4].subjectCode}`, 99]])
    expect(markSolvedDays(plan, solved).map((d) => d.completed)).toEqual([true, false, false, false, false, false, false])
  })
})

describe('günlük görevler', () => {
  const base = ['solve_questions', 'study_minutes', 'topic_review'].map((type, i) => ({ id: `${i}`, type, title: type, description: '', target: 15, progress: 0, completed: false, xpReward: 10 + i })) as TaskItem[]
  it('konu yoksa görevler aynen kalır', () => expect(gamificationService.personalizeDailyTasks(base, {})).toEqual(base))
  it('konu görevleri eski sürümün tanıdığı türde kalır, XP değişmez', () => {
    const r = gamificationService.personalizeDailyTasks(base, { weak: { topicId: 'x', name: 'X', subjectCode: 'fen' }, due: { topicId: 'y', name: 'Y', subjectCode: 'fen' } })
    expect(r.map((t) => [t.type, t.topicId, t.target, t.xpReward])).toEqual([['solve_questions', undefined, 15, 10], ['topic_review', 'x', 1, 11], ['topic_review', 'y', 1, 12]])
  })
})

describe('konu etiketleri', () => {
  it('etiketler sorunun kendi dersine ait; liste yüklemede uygulanır', () => {
    expect(Object.values(TOPICS).filter((t) => t !== null && !/^[78]-(matematik|fen|turkce|tarih|din|ingilizce)-u\d+-t\d+$/.test(t))).toEqual([])
    const [a, b, c] = withCorrectTopics([{ id: 'q-mat-001', topicId: 'eski' }, { id: 'lgs2018-say-mat-q01', topicId: 'eski' }, { id: 'okulun-sorusu', topicId: 'eski' }] as unknown as Question[])
    expect([a.topicId, b.topicId, c.topicId]).toEqual(['8-matematik-u2-t2', undefined, 'eski'])
  })
})

describe('7. ve 8. sınıf program düzeni (curriculum_7_8.sql)', () => {
  const sql = readFileSync('src/storage/supabase/curriculum_7_8.sql', 'utf8')
  const table = (name: string) => [...sql.slice(sql.indexOf(`INSERT INTO ${name} VALUES`)).split(';')[0].matchAll(/^ {2}\('([^']+)', (?:'([^']+)'|NULL), (?:'((?:[^']|'')+)'|(\d+))/gm)]
  const topics = table('c_topics').map((m) => ({ id: m[1], unit: m[2], name: m[3].replace(/''/g, "'") }))
  const shown = topics.filter((t) => !t.unit.startsWith('arsiv-'))
  const questions = JSON.parse(sql.split('$soru$')[1]) as Array<{ id: string; topic_id: string; subject_code: string; grade: number; correct_answer: string; options: Array<{ id: string; text: string }> }>

  it('görünen her konunun videosu ve ders metni var', () => {
    expect(shown.length).toBeGreaterThan(100)
    expect(shown.filter((t) => !getTopicVideoId(t.name, t.id)).map((t) => t.id)).toEqual([])
    expect(shown.filter((t) => !getTopicSummary(t.name, t.id)).map((t) => t.id)).toEqual([])
  })
  it('yeni sorular geçerli: 4 farklı seçenek, doğru cevap, kendi dersinin görünen konusu', () => {
    const hidden = new Set(topics.filter((t) => t.unit.startsWith('arsiv-')).map((t) => t.id))
    expect(questions.length).toBe(327)
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length)
    expect(questions.filter((q) => new Set(q.options.map((o) => o.text)).size !== 4 || !q.options.some((o) => o.id === q.correct_answer) || !q.topic_id.startsWith(`${q.grade}-${q.subject_code}-`) || hidden.has(q.topic_id))).toEqual([])
  })
  it('hazır dosyalar aynı taşımayı uygular; seviye testi soruları kaldırılmaz', () => {
    const moves = table('c_moves')
    expect(moves.filter((m) => m[2] && m[1] in TOPICS && (TOPICS as Record<string, string | null>)[m[1]] !== m[2]).map((m) => m[1])).toEqual([])
    expect(moves.filter((m) => m[4] === '0').map((m) => m[1]).sort()).toEqual([...OFF_CURRICULUM_IDS].sort())
    expect(LEVEL_TEST_IDS.filter((id) => OFF_CURRICULUM_IDS.has(id))).toEqual([])
    const [a, b] = withCorrectTopics([{ id: 'lgs-mat-004', grade: 8 }, { id: 'lgs-mat-007', grade: 8 }] as unknown as Question[])
    expect([a.grade, b.grade, b.topicId]).toEqual([0, 7, '7-matematik-u10-t2'])
  })
})
