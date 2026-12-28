import { supabase as _supabase } from '@storage/supabase/client'
import { CURRICULUM_DATA } from '@data/curriculum'
import type { SubjectCode } from '@core/types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const supabase = _supabase as any

export interface TopicHit {
  topicId: string
  topicName: string
  unitName: string
  subjectCode: SubjectCode
  subjectName: string
  /** Aramada eşleşen resmî konu adı, kazanım ve kazanım kodları */
  outcomeMatch: string
}

export interface TopicRow { id: string; unit_id: string; name: string; order: number }
export interface UnitRow { id: string; name: string; order: number }

/**
 * curriculum.ts'teki 8. sınıf listesi veritabanındaki konularla aynı sırada değil: aynı kimlik iki yerde farklı konudur.
 * Resmî konu (curriculum.ts kimliği) → veritabanında o konunun durduğu yer. Karşılığı olmayan resmî konu yazılmaz.
 */
const GRADE_8_TOPICS: Record<string, string> = {
  'matematik-u1-t1': 'u1-t1', 'matematik-u1-t2': 'u1-t2', 'matematik-u2-t1': 'u2-t1', 'matematik-u2-t2': 'u2-t2', 'matematik-u2-t3': 'u2-t3',
  'matematik-u3-t1': 'u3-t1', 'matematik-u3-t2': 'u3-t2', 'matematik-u3-t3': 'u3-t3', 'matematik-u4-t1': 'u11-t4', 'matematik-u5-t1': 'u11-t3',
  'matematik-u5-t2': 'u11-t3', 'matematik-u6-t1': 'u4-t1', 'matematik-u6-t2': 'u4-t2', 'matematik-u7-t1': 'u5-t3', 'matematik-u7-t2': 'u6-t2 u5-t4',
  'matematik-u8-t1': 'u5-t2', 'matematik-u9-t1': 'u7-t6 u7-t5', 'matematik-u9-t2': 'u7-t3', 'matematik-u10-t1': 'u7-t2 u7-t1', 'matematik-u12-t1': 'u10-t1 u10-t2',
  'matematik-u12-t2': 'u10-t2 u10-t3', 'matematik-u11-t1': 'u12-t1',
  'turkce-u1-t1': 'u1-t1', 'turkce-u1-t2': 'u1-t3 u1-t5', 'turkce-u2-t1': 'u2-t1 u2-t2', 'turkce-u2-t2': 'u2-t3', 'turkce-u2-t3': 'u2-t5 u2-t4',
  'turkce-u3-t1': 'u3-t1 u3-t2 u3-t3 u3-t4', 'turkce-u3-t2': 'u5-t4 u5-t5', 'turkce-u4-t1': 'u4-t6 u4-t1', 'turkce-u4-t2': 'u4-t2', 'turkce-u4-t3': 'u4-t3 u4-t5 u4-t7',
  'turkce-u4-t4': 'u4-t4', 'turkce-u5-t1': 'u5-t1', 'turkce-u5-t2': 'u5-t2',
  'fen-u1-t1': 'u1-t1', 'fen-u1-t2': 'u1-t2', 'fen-u2-t1': 'u2-t1 u2-t2', 'fen-u2-t2': 'u2-t7 u2-t4', 'fen-u2-t3': 'u2-t3 u2-t6', 'fen-u2-t4': 'u2-t5',
  'fen-u3-t1': 'u3-t1', 'fen-u3-t2': 'u3-t2 u3-t3', 'fen-u4-t1': 'u4-t5', 'fen-u4-t2': 'u4-t1 u4-t7', 'fen-u4-t3': 'u4-t2', 'fen-u4-t4': 'u4-t6 u4-t3',
  'fen-u5-t1': 'u8-t1', 'fen-u5-t2': 'u8-t1', 'fen-u6-t1': 'u9-t1', 'fen-u6-t2': 'u9-t2', 'fen-u6-t3': 'u9-t3', 'fen-u7-t1': 'u5-t5', 'fen-u7-t2': 'u5-t6',
  'fen-u7-t3': 'u5-t4',
  'tarih-u1-t1': 'u1-t4', 'tarih-u1-t2': 'u1-t1', 'tarih-u1-t3': 'u1-t1', 'tarih-u2-t1': 'u1-t2 u1-t3', 'tarih-u2-t2': 'u2-t1 u2-t2', 'tarih-u2-t3': 'u2-t3',
  'tarih-u3-t1': 'u3-t1', 'tarih-u3-t2': 'u3-t2', 'tarih-u3-t3': 'u3-t3', 'tarih-u4-t1': 'u5-t1', 'tarih-u4-t2': 'u4-t1 u4-t2 u4-t3 u4-t4',
  'tarih-u5-t1': 'u6-t1 u6-t2', 'tarih-u6-t1': 'u5-t3', 'tarih-u7-t1': 'u8-t1 u5-t4 u8-t2',
  'din-u1-t1': 'u1-t1', 'din-u1-t2': 'u1-t2 u1-t3', 'din-u2-t1': 'u5-t2', 'din-u2-t2': 'u5-t1', 'din-u3-t1': 'u3-t2', 'din-u3-t2': 'u4-t3', 'din-u4-t1': 'u2-t3', 'din-u4-t2': 'u2-t3',
  'din-u5-t1': 'u7-t1 u7-t2',
  'ingilizce-u1-t1': 'u14-t1', 'ingilizce-u2-t1': 'u2-t1', 'ingilizce-u3-t1': 'u4-t1', 'ingilizce-u4-t1': 'u11-t1', 'ingilizce-u5-t1': 'u3-t1 u3-t2',
  'ingilizce-u6-t1': 'u12-t1', 'ingilizce-u7-t1': 'u7-t2', 'ingilizce-u8-t1': 'u1-t2 u1-t1', 'ingilizce-u9-t1': 'u6-t1', 'ingilizce-u10-t1': 'u5-t1 u5-t2 u6-t2',
}

/** Yeni 7. sınıf programında olmayan, veritabanında arşive kalkan konular; yedek listede de görünmez. */
const ARCHIVED_7 = new Set([
  ...'u1-t1 u1-t2 u1-t3 u2-t3 u3-t1 u3-t2 u3-t3 u4-t1 u4-t2 u4-t3'.split(' ').map((t) => `din-${t}`),
  ...'u1-t1 u1-t2 u1-t3 u1-t4 u2-t1 u2-t2 u2-t3 u3-t3 u4-t4 u5-t1 u5-t3 u6-t1 u6-t2 u6-t3'.split(' ').map((t) => `fen-${t}`),
  ...'u3-t1 u3-t2 u3-t3 u4-t1 u4-t2 u5-t5 u7-t1 u7-t2 u7-t5'.split(' ').map((t) => `matematik-${t}`),
  ...'u1-t2 u2-t1 u2-t2 u3-t1 u3-t2 u3-t3 u3-t4 u4-t2 u4-t3 u5-t3 u7-t1 u7-t2 u7-t3 u7-t4'.split(' ').map((t) => `sosyal-${t}`),
  ...'u1-t1 u1-t2 u2-t1 u2-t2 u3-t2 u5-t2 u6-t1 u6-t2 u7-t2'.split(' ').map((t) => `ingilizce-${t}`),
])

/** Resmî listedeki konular; kimlikleri veritabanındaki konuyu gösterir. */
function officialTopics(grade: number) {
  const subjects = CURRICULUM_DATA.find((g) => g.grade === grade)?.subjects ?? []
  return subjects.flatMap((sub) => sub.units.flatMap((u, ui) => u.topics.flatMap((t, ti) => {
    const key = `${sub.code}-u${ui + 1}-t${ti + 1}`
    const places = grade === 8 ? (GRADE_8_TOPICS[key]?.split(' ') ?? []).map((p) => `8-${sub.code}-${p}`) : grade === 7 && ARCHIVED_7.has(key) ? [] : [`${grade}-${key}`]
    return places.map((topicId) => ({
      topicId, topicName: t.name, unitName: u.name, subjectCode: sub.code as SubjectCode, subjectName: sub.name,
      outcomeMatch: [...(t.outcomes ?? []), ...(t.outcomeCodes ?? [])].join(' · '),
    }))
  })))
}

/** Arama listesi: konu adları veritabanından; resmî ad ve kazanım kodları da aynı konuyu buldurur. */
export function buildTopicHits(grade: number, topics: TopicRow[], units: UnitRow[]): TopicHit[] {
  const official = officialTopics(grade)
  if (!topics.length || !units.length) {
    const seen = new Set<string>()
    return official.filter((t) => !seen.has(t.topicId) && seen.add(t.topicId))
  }
  const unitOf = new Map(units.map((u) => [u.id, u]))
  const subjects = CURRICULUM_DATA.find((g) => g.grade === grade)?.subjects ?? []
  return subjects.flatMap((sub) => topics
    .filter((t) => unitOf.has(t.unit_id) && t.id.startsWith(`${grade}-${sub.code}-`))
    .sort((a, b) => unitOf.get(a.unit_id)!.order - unitOf.get(b.unit_id)!.order || a.order - b.order)
    .map((t) => ({
      topicId: t.id, topicName: t.name, unitName: unitOf.get(t.unit_id)!.name, subjectCode: sub.code as SubjectCode, subjectName: sub.name,
      outcomeMatch: official.filter((o) => o.topicId === t.id).flatMap((o) => [o.topicName, o.unitName, o.outcomeMatch]).join(' · '),
    })))
}

const cache = new Map<number, Promise<TopicHit[]>>()

export function loadTopicHits(grade: number): Promise<TopicHit[]> {
  let hits = cache.get(grade)
  if (!hits) {
    hits = Promise.all([
      supabase.from('topics').select('id, unit_id, name, order').like('id', `${grade}-%`),
      supabase.from('units').select('id, name, order').like('id', `${grade}-%`),
    ]).then(([t, u]) => {
      if (t.error || u.error) throw t.error ?? u.error
      return buildTopicHits(grade, t.data ?? [], u.data ?? [])
    })
    hits.catch(() => cache.delete(grade))
    cache.set(grade, hits)
  }
  return hits
}
