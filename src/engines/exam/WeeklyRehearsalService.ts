import { LGS_RULES } from '@core/config/examRules'
import { supabase as _supabase } from '@storage/supabase/client'
import type { Question, SubjectCode, SubjectResult } from '@core/types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any

export type RehearsalPhase = 'before_window' | 'waiting_room' | 'live_open' | 'late_locked'

export interface IstanbulTimeParts {
  year: number
  month: number
  day: number
  dayOfWeek: number // 0 = Sunday
  hour: number
  minute: number
  second: number
  weekKey: string
}

export interface RehearsalWindowState {
  phase: RehearsalPhase
  weekKey: string
  istanbulNow: IstanbulTimeParts
  secondsToWaitingRoom: number
  secondsToStart: number
  secondsLate: number
}

export interface RehearsalRankingStats {
  totalParticipants: number
  rank: number
  avgNet: number
  topNet: number
  subjectAverages: Record<string, number>
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
}

export function getIstanbulNowParts(date = new Date()): IstanbulTimeParts {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
  const parts = fmt.formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '0'
  const year = Number(get('year'))
  const month = Number(get('month'))
  const day = Number(get('day'))
  const dayOfWeek = WEEKDAY_MAP[get('weekday')] ?? 0
  const hour = Number(get('hour')) % 24
  const minute = Number(get('minute'))
  const second = Number(get('second'))

  // Bu haftanın Pazar günü tarihiyle benzersiz hafta anahtarı (YYYY-MM-DD)
  const istanbulMidnight = new Date(Date.UTC(year, month - 1, day))
  const daysToSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek
  istanbulMidnight.setUTCDate(istanbulMidnight.getUTCDate() + daysToSunday)
  const weekKey = istanbulMidnight.toISOString().slice(0, 10)

  return { year, month, day, dayOfWeek, hour, minute, second, weekKey }
}

export function getRehearsalWindowState(date = new Date()): RehearsalWindowState {
  const ist = getIstanbulNowParts(date)
  const secOfDay = ist.hour * 3600 + ist.minute * 60 + ist.second
  const waitingStart = 9 * 3600 + 15 * 60 // 09:15:00
  const examStart = 9 * 3600 + 30 * 60 // 09:30:00
  const lateCutoff = 9 * 3600 + 40 * 60 // 09:40:00 (10 dk geç giriş)

  if (ist.dayOfWeek === 0) {
    if (secOfDay < waitingStart) {
      return {
        phase: 'before_window',
        weekKey: ist.weekKey,
        istanbulNow: ist,
        secondsToWaitingRoom: waitingStart - secOfDay,
        secondsToStart: examStart - secOfDay,
        secondsLate: 0,
      }
    }
    if (secOfDay < examStart) {
      return {
        phase: 'waiting_room',
        weekKey: ist.weekKey,
        istanbulNow: ist,
        secondsToWaitingRoom: 0,
        secondsToStart: examStart - secOfDay,
        secondsLate: 0,
      }
    }
    if (secOfDay <= lateCutoff) {
      return {
        phase: 'live_open',
        weekKey: ist.weekKey,
        istanbulNow: ist,
        secondsToWaitingRoom: 0,
        secondsToStart: 0,
        secondsLate: secOfDay - examStart,
      }
    }
    return {
      phase: 'late_locked',
      weekKey: ist.weekKey,
      istanbulNow: ist,
      secondsToWaitingRoom: 0,
      secondsToStart: 0,
      secondsLate: secOfDay - examStart,
    }
  }

  // Hafta içi: sonraki Pazar 09:15 ve 09:30'a kalan saniye
  const daysUntilSunday = 7 - ist.dayOfWeek
  const remainingToday = 86400 - secOfDay
  const fullDaysBetween = Math.max(0, daysUntilSunday - 1) * 86400
  return {
    phase: 'before_window',
    weekKey: ist.weekKey,
    istanbulNow: ist,
    secondsToWaitingRoom: remainingToday + fullDaysBetween + waitingStart,
    secondsToStart: remainingToday + fullDaysBetween + examStart,
    secondsLate: 0,
  }
}

// Veritabanında sınav kimlikleri UUID; hafta (YYYY-MM-DD) son haneye yazılır, herkes aynı kimliği üretir.
const REHEARSAL_ID_PREFIX = 'b0000000-0000-4000-8000-0000'

export function rehearsalExamId(weekKey: string): string {
  return REHEARSAL_ID_PREFIX + weekKey.replaceAll('-', '')
}

/** Kimlik bir haftalık provaya aitse hafta anahtarını, değilse null döner. */
export function rehearsalWeekFromExamId(examId: string): string | null {
  const m = examId.startsWith(REHEARSAL_ID_PREFIX) && /^(\d{4})(\d{2})(\d{2})$/.exec(examId.slice(REHEARSAL_ID_PREFIX.length))
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null
}

function fnv1aHash(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items]
  const rand = mulberry32(fnv1aHash(seedStr))
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/**
 * Her hafta (`weekKey`) farklı ama o hafta giren tüm öğrenciler için birebir eşit 90 soru seçer.
 */
export function selectWeeklyRehearsalQuestions(allPool: Question[], weekKey: string): Question[][] {
  const pick = (sc: SubjectCode, count: number) => {
    const subPool = allPool.filter((q) => q.subjectCode === sc)
    return seededShuffle(subPool, `${weekKey}:${sc}`).slice(0, count)
  }

  const sozel = [
    ...pick('turkce', LGS_RULES.QUESTION_COUNTS.turkce),
    ...pick('tarih', LGS_RULES.QUESTION_COUNTS.tarih),
    ...pick('din', LGS_RULES.QUESTION_COUNTS.din),
    ...pick('ingilizce', LGS_RULES.QUESTION_COUNTS.ingilizce),
  ]
  const sayisal = [
    ...pick('matematik', LGS_RULES.QUESTION_COUNTS.matematik),
    ...pick('fen', LGS_RULES.QUESTION_COUNTS.fen),
  ]
  return [sozel, sayisal]
}

export async function fetchRehearsalRanking(
  examDefinitionId: string,
  myNet: number
): Promise<RehearsalRankingStats | null> {
  try {
    const { data, error } = await sb
      .rpc('exam_ranking', { p_exam: examDefinitionId })
    if (error || !data || data.length === 0) return null

    const rows = data as Array<{ net_score?: number; subject_results?: SubjectResult[] }>
    const nets = rows.map((r) => Number(r.net_score ?? 0)).sort((a, b) => b - a)
    const totalParticipants = nets.length
    const betterCount = nets.filter((n) => n > myNet).length
    const rank = betterCount + 1
    const avgNet = Math.round((nets.reduce((s, n) => s + n, 0) / totalParticipants) * 100) / 100
    const topNet = Math.round((nets[0] ?? myNet) * 100) / 100

    const subSums: Record<string, { sum: number; count: number }> = {}
    for (const r of rows) {
      for (const sr of r.subject_results ?? []) {
        if (!subSums[sr.subjectCode]) subSums[sr.subjectCode] = { sum: 0, count: 0 }
        subSums[sr.subjectCode].sum += Number(sr.net ?? 0)
        subSums[sr.subjectCode].count += 1
      }
    }
    const subjectAverages: Record<string, number> = {}
    for (const [k, v] of Object.entries(subSums)) {
      subjectAverages[k] = Math.round((v.sum / Math.max(1, v.count)) * 100) / 100
    }

    return { totalParticipants, rank, avgNet, topNet, subjectAverages }
  } catch {
    return null
  }
}
