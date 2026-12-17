import { getLevelForXP, getXPToNextLevel } from '@engines/gamification/levels'
import type {
  StudentStats,
  StreakData,
  TopicMastery,
  MistakeRecord,
  SubjectCode,
} from '@core/types'

export interface LevelSummary {
  level: number
  title: string
  totalXP: number
  currentXP: number
  requiredXP: number
  xpPct: number
}

export interface StudyDurationSummary {
  totalSeconds: number
  totalMinutes: number
  formatted: string
}

export interface StreakSummary {
  currentStreak: number
  longestStreak: number
  totalActiveDays: number
}

export interface MistakeSummary {
  /** Öğrencinin geçmişte verdiği toplam yanlış cevap sayısı */
  totalWrongAnswers: number
  /** Yanlış defterindeki benzersiz, henüz çözülmemiş soru sayısı */
  unsolvedUniqueCount: number
  /** Yanlış defterinde tekrar çözülüp kapatılmış soru sayısı */
  solvedUniqueCount: number
}

export interface TrendPoint {
  date: string
  accuracy: number
  questions: number
}

/**
 * Tek Doğruluk Kaynağı: Seviye ve Unvan
 */
export function selectLevelSummary(stats: StudentStats | null | undefined): LevelSummary {
  const totalXP = stats?.totalXP ?? 0
  const levelObj = getLevelForXP(totalXP)
  const { current, required } = getXPToNextLevel(totalXP)
  const xpPct = required > 0 ? Math.min(100, Math.round((current / required) * 100)) : 100

  return {
    level: levelObj.number,
    title: levelObj.name,
    totalXP,
    currentXP: current,
    requiredXP: required,
    xpPct,
  }
}

/**
 * Tek Doğruluk Kaynağı: Çalışma Süresi (tüm sayfalarda aynı yuvarlama)
 */
export function selectStudyDuration(stats: StudentStats | null | undefined): StudyDurationSummary {
  const totalSeconds = Math.max(0, stats?.totalStudySeconds ?? 0)
  const totalMinutes = Math.round(totalSeconds / 60)

  let formatted: string
  if (totalMinutes < 60) {
    formatted = `${totalMinutes} dk`
  } else {
    const h = Math.floor(totalMinutes / 60)
    const m = totalMinutes % 60
    formatted = m > 0 ? `${h} sa ${m} dk` : `${h} sa`
  }

  return { totalSeconds, totalMinutes, formatted }
}

/**
 * Tek Doğruluk Kaynağı: Ders Doğruluk Oranı (cevaplanan soruların % doğru oranı)
 */
export function selectSubjectAccuracy(
  stats: StudentStats | null | undefined,
  subjectCode: SubjectCode
): { accuracyPct: number; totalQuestions: number; correct: number; wrong: number } {
  const s = stats?.subjectStats.find((x) => x.subjectCode === subjectCode)
  if (!s || s.totalQuestions <= 0) {
    return { accuracyPct: 0, totalQuestions: 0, correct: 0, wrong: 0 }
  }
  const accuracyPct = Math.round((s.correct / s.totalQuestions) * 100)
  return {
    accuracyPct,
    totalQuestions: s.totalQuestions,
    correct: s.correct,
    wrong: s.wrong,
  }
}

/**
 * Tek Doğruluk Kaynağı: Ders Ustalık/İlerleme Oranı (TopicMastery ortalaması)
 */
export function selectSubjectMastery(
  masteries: TopicMastery[],
  subjectCode: SubjectCode
): number {
  const rows = masteries.filter((m) => m.subjectCode === subjectCode)
  if (rows.length === 0) return 0
  return Math.round(rows.reduce((sum, r) => sum + r.score, 0) / rows.length)
}

/**
 * Tek Doğruluk Kaynağı: Seri ve Aktif Gün (tutarlılık koruması ile)
 */
export function selectStreakSummary(
  stats: StudentStats | null | undefined,
  streak: StreakData | null | undefined
): StreakSummary {
  const currentStreak = Math.max(streak?.currentStreak ?? 0, stats?.currentStreak ?? 0)
  const longestStreak = Math.max(streak?.longestStreak ?? 0, stats?.longestStreak ?? 0, currentStreak)
  const rawActiveDays = streak?.totalActiveDays ?? 0
  const hasQuestions = (stats?.totalQuestions ?? 0) > 0
  const totalActiveDays = rawActiveDays === 0 && hasQuestions ? Math.max(1, currentStreak) : rawActiveDays

  return { currentStreak, longestStreak, totalActiveDays }
}

/**
 * Tek Doğruluk Kaynağı: Yanlış Özeti (toplam yanlış cevap vs benzersiz çözülmemiş soru)
 */
export function selectMistakeSummary(
  stats: StudentStats | null | undefined,
  records: MistakeRecord[]
): MistakeSummary {
  const unsolvedUniqueCount = records.filter((r) => !r.isSolved).length
  const solvedUniqueCount = records.filter((r) => r.isSolved).length
  return {
    totalWrongAnswers: stats?.totalWrong ?? 0,
    unsolvedUniqueCount,
    solvedUniqueCount,
  }
}

export interface RawTrendSession {
  startedAt: string | number
  correct: number
  total: number
}

/**
 * Tek Doğruluk Kaynağı: Son N Günlük Doğruluk Trendi
 */
export function buildAccuracyTrend(
  sessions: RawTrendSession[],
  days = 14,
  now = new Date()
): TrendPoint[] {
  const byDate = new Map<string, { correct: number; total: number }>()
  for (const s of sessions) {
    if (s.total <= 0) continue
    const d = new Date(s.startedAt)
    if (Number.isNaN(d.getTime())) continue
    const key = `${d.getMonth() + 1}/${d.getDate()}`
    const prev = byDate.get(key) ?? { correct: 0, total: 0 }
    prev.correct += s.correct
    prev.total += s.total
    byDate.set(key, prev)
  }

  const result: TrendPoint[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const key = `${d.getMonth() + 1}/${d.getDate()}`
    const entry = byDate.get(key)
    result.push({
      date: key,
      accuracy: entry && entry.total > 0 ? Math.round((entry.correct / entry.total) * 100) : 0,
      questions: entry?.total ?? 0,
    })
  }
  return result
}
