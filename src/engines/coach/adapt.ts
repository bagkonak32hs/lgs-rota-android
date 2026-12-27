import type { RecentStat, TopicStat } from './topicPriority'

/** Koçun kendini düzeltmesi: öneriler işe yarıyor mu, plan öğrencinin gerçek temposuna uyuyor mu? */

export interface DatedAnswer { at: number; topicId?: string; isCorrect: boolean; seconds: number }

const WINDOW = 8
const dayOf = (at: number) => new Date(at).toDateString()
const daysAgo = (now: Date, n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n).toDateString()

export function tally(answers: DatedAnswer[]): TopicStat {
  return { answered: answers.length, correct: answers.filter((a) => a.isCorrect).length }
}

/** Konu başına toplam, son 8 cevap ve ondan önceki 8 cevap */
export function recentStats(answers: DatedAnswer[], now: Date): Map<string, RecentStat> {
  const byTopic = new Map<string, DatedAnswer[]>()
  for (const a of answers) if (a.topicId) byTopic.set(a.topicId, [...(byTopic.get(a.topicId) ?? []), a])
  return new Map([...byTopic].map(([id, list]) => {
    const sorted = [...list].sort((a, b) => a.at - b.at)
    const days = new Set(sorted.map((a) => dayOf(a.at)))
    const stat: RecentStat = tally(sorted)
    if (sorted.length >= WINDOW) stat.late = tally(sorted.slice(-WINDOW))
    if (sorted.length >= WINDOW * 2) stat.early = tally(sorted.slice(-WINDOW * 2, -WINDOW))
    stat.days = days.size
    stat.tired = days.has(daysAgo(now, 1)) && days.has(daysAgo(now, 2))
    return [id, stat]
  }))
}

/** Çok soru çözüldüğü hâlde doğru sayısı artmıyor: aynı öneriyi tekrarlamak yerine yöntem değişir. */
export function isStuck(s?: RecentStat): boolean {
  return !!s?.early && !!s.late && (s.days ?? 0) >= 2 && s.late.correct <= WINDOW / 2 && s.late.correct - s.early.correct <= 1
}

export interface Pace { activeDays: number; perDay: number }

/** Son 14 günün temposu. Bugün sayılmaz; plan gün içinde değişmesin. */
export function paceOf(answers: DatedAnswer[], now: Date): Pace {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14).getTime()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const list = answers.filter((a) => a.at >= start && a.at < today)
  const activeDays = new Set(list.map((a) => dayOf(a.at))).size
  return { activeDays, perDay: activeDays ? Math.round(list.length / activeDays) : 0 }
}

const MIN_DAYS = 4
const questionsIn = (minutes: number) => (minutes / 15) * 10

/** Öğrenci planının çok altında kalıyorsa bitirebileceği kadar plan verilir. */
export function realisticMinutes(minutes: number, pace: Pace): number {
  if (pace.activeDays < MIN_DAYS || pace.perDay * 1.5 >= questionsIn(minutes)) return minutes
  return Math.min(minutes, Math.max(15, Math.ceil((pace.perDay * 1.25) / 10) * 15))
}

/** Planını düzenli aşan öğrenciye önerilecek süre; gerek yoksa null */
export function suggestedRaise(minutes: number, pace: Pace): number | null {
  return minutes < 60 && pace.activeDays >= MIN_DAYS && pace.perDay >= questionsIn(minutes) * 1.5 ? minutes + 15 : null
}
