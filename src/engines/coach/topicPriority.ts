import type { SubjectCode, TopicMastery } from '@core/types'
import { LGS_SUBJECT_COEFFICIENTS } from '@engines/exam/LGSScoreEstimator'

export interface TopicStat { answered: number; correct: number }

export interface RecentStat extends TopicStat {
  /** Son 8 cevap ve ondan önceki 8 cevap; yeterli cevap yoksa boş */
  late?: TopicStat
  early?: TopicStat
  /** Kaç farklı günde çalışıldı */
  days?: number
  /** Dün ve önceki gün çalışıldı */
  tired?: boolean
}

export const isHighWeight = (subject: SubjectCode) => LGS_SUBJECT_COEFFICIENTS[subject] === 4

/** Doğruluk oranı (0-1): önce son 8 cevap, sonra son 30 gün, yoksa tüm zamanlar */
function successRate(m: TopicMastery, recent?: RecentStat): number {
  if (recent?.late) return recent.late.correct / recent.late.answered
  if (recent && recent.answered >= 3) return recent.correct / recent.answered
  return m.totalAttempts > 0 ? m.correctAttempts / m.totalAttempts : 0
}

/** Konu puanı düşük ve cevapların önemli bölümü yanlış; tek doğruyla başlayan konu zayıf sayılmaz. */
export function isWeakTopic(m: TopicMastery, recent?: RecentStat): boolean {
  return m.totalAttempts > 0 && m.score < 60 && successRate(m, recent) < 0.7
}

/** Eksik ne kadar büyük, kanıt ne kadar güçlü ve ders puana ne kadar etkiliyse o kadar öncelikli. */
export function rankWeakTopics(masteries: TopicMastery[], recent: Map<string, RecentStat> = new Map()): TopicMastery[] {
  const priority = (m: TopicMastery) => {
    const need = 0.6 * (1 - successRate(m, recent.get(m.topicId))) + 0.4 * (1 - m.score / 100)
    const evidence = 0.5 + 0.5 * Math.min(1, m.totalAttempts / 6)
    return need * evidence * (isHighWeight(m.subjectCode) ? 1 : 0.55)
  }
  return masteries
    .filter((m) => isWeakTopic(m, recent.get(m.topicId)))
    .sort((a, b) => priority(b) - priority(a) || a.topicId.localeCompare(b.topicId))
}
