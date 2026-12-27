import type { MistakeType } from '@core/types'
import { isStuck, recentStats, tally, type DatedAnswer } from './adapt'
import type { TopicStat } from './topicPriority'

const DAY = 86_400_000
const MIN_TOPIC_ANSWERS = 4
/** Açık unutulan soru süreyi şişirmesin */
const MAX_QUESTION_SECONDS = 600

export interface ReportExam { at: number; correct: number; wrong: number; net: number; total: number; seconds: number }
export interface ReportMistake { type: MistakeType; at: number; solved: boolean }

export interface ReportInput {
  now: Date
  /** 0: bu hafta, 1: geçen hafta */
  weeksAgo: 0 | 1
  /** Haftadan en az 30 gün öncesini de içermeli */
  answers: DatedAnswer[]
  exams: ReportExam[]
  mistakes: ReportMistake[]
  topicNames: Map<string, string>
}

export interface WeekNumbers { questions: number; accuracy: number | null; days: number; minutes: number }
export type Verdict = 'better' | 'same' | 'worse'
export interface TopicOutcome { topicId: string; name: string; before: TopicStat; after: TopicStat; verdict: Verdict; stuck: boolean; note: string }

export interface WeeklyReport {
  start: Date
  /** Haftanın son günü (dahil) */
  end: Date
  current: WeekNumbers
  /** Geçen haftanın aynı uzunluktaki bölümü */
  previous: WeekNumbers
  good: string[]
  watch: string[]
  outcomes: TopicOutcome[]
  goal: string
}

/** Pazartesi 00.00 */
export function weekStart(now: Date, weeksAgo = 0): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) - weeksAgo * 7)
}

const percent = (s: TopicStat) => (s.answered ? Math.round((s.correct / s.answered) * 100) : 0)

function numbers(answers: DatedAnswer[], exams: ReportExam[]): WeekNumbers {
  const t = tally(answers)
  const examAnswers = exams.reduce((sum, e) => sum + e.correct + e.wrong, 0)
  const questions = t.answered + examAnswers
  const correct = t.correct + exams.reduce((sum, e) => sum + e.correct, 0)
  const seconds = answers.reduce((sum, a) => sum + Math.min(MAX_QUESTION_SECONDS, Math.max(0, a.seconds)), 0) + exams.reduce((sum, e) => sum + e.seconds, 0)
  return {
    questions,
    accuracy: questions ? Math.round((correct / questions) * 100) : null,
    days: new Set([...answers, ...exams].map((x) => new Date(x.at).toDateString())).size,
    minutes: Math.round(seconds / 60),
  }
}

const MISTAKE_TIPS: Partial<Record<MistakeType, string>> = {
  misread: 'dikkat ya da okumayla ilgili. Soru kökünü işaretleyerek oku.',
  careless: 'dikkatle ilgili. Cevabı işaretlemeden önce soruyu bir kez daha oku.',
  calculation_error: 'işlem hatası. İşlemleri atlamadan, adım adım yaz.',
  time_pressure: 'süreyle ilgili. Uzun süren soruyu işaretle, önce yapabildiklerini bitir.',
  knowledge_gap: 'konu eksiğinden. Soru çözmeden önce konu anlatımına bak.',
  unknown: 'bilmediğin konulardan. Soru çözmeden önce konu anlatımına bak.',
}

/** Haftanın karnesi. O hafta hiç çalışma yoksa null. */
export function buildWeeklyReport(input: ReportInput): WeeklyReport | null {
  const start = weekStart(input.now, input.weeksAgo)
  const next = weekStart(start, -1)
  const until = Math.min(next.getTime(), input.now.getTime() + 1)
  const within = <T extends { at: number }>(list: T[], from: number, to: number) => list.filter((x) => x.at >= from && x.at < to)

  const week = within(input.answers, start.getTime(), until)
  const exams = within(input.exams, start.getTime(), until)
  const current = numbers(week, exams)
  if (!current.questions) return null
  // Hafta bitmediyse geçen haftanın da aynı günlerine kadar bakılır
  const prevStart = weekStart(start, 1).getTime(), prevEnd = Math.min(start.getTime(), prevStart + (until - start.getTime()))
  const previous = numbers(within(input.answers, prevStart, prevEnd), within(input.exams, prevStart, prevEnd))

  const outcomes: TopicOutcome[] = []
  const before = within(input.answers, start.getTime() - 30 * DAY, start.getTime())
  const trends = recentStats([...before, ...week], new Date(until))
  for (const topicId of new Set(week.flatMap((a) => (a.topicId ? [a.topicId] : [])))) {
    const name = input.topicNames.get(topicId)
    const past = tally(before.filter((a) => a.topicId === topicId)), now = tally(week.filter((a) => a.topicId === topicId))
    if (!name || past.answered < MIN_TOPIC_ANSWERS || now.answered < MIN_TOPIC_ANSWERS) continue
    const change = percent(now) - percent(past)
    // Baştan beri iyi giden konu "işe yaradı mı" sorusunun konusu değildir
    if (percent(past) >= 70 && change > -15) continue
    const verdict: Verdict = change >= 15 ? 'better' : change <= -15 ? 'worse' : 'same'
    const stuck = verdict !== 'better' && isStuck(trends.get(topicId))
    const note = verdict === 'better'
      ? percent(now) >= 70 ? 'Çalışman işe yaradı. Bundan sonra kısa tekrar yeter.' : 'İlerliyorsun, aynı şekilde devam.'
      : stuck ? 'Soru çözmek tek başına yetmedi. Planın önce konu anlatımına yönlendirecek.' : verdict === 'worse' ? 'Bu kez zorlandın. Kısa bir tekrarla yeniden dene.' : 'Henüz belirgin bir değişim yok. Birkaç gün daha çalış.'
    outcomes.push({ topicId, name, before: past, after: now, verdict, stuck, note })
  }
  const gain = (o: TopicOutcome) => percent(o.after) - percent(o.before)
  outcomes.sort((a, b) => gain(b) - gain(a) || a.topicId.localeCompare(b.topicId))

  const good: string[] = []
  const watch: string[] = []
  if (current.days >= 5) good.push(`${current.days} gün çalıştın. Düzenli çalışmak en kalıcı yöntem.`)
  else if (current.days > previous.days && previous.days > 0) good.push(`${current.days} gün çalıştın, geçen hafta ${previous.days} gündü.`)
  const best = outcomes.find((o) => o.verdict === 'better')
  if (best) good.push(`${best.name}: doğru oranın %${percent(best.before)} iken %${percent(best.after)} oldu.`)
  const solved = within(input.mistakes, start.getTime(), until).filter((m) => m.solved).length
  if (solved) good.push(`Yanlış defterinden ${solved} soruyu kapattın.`)
  const enough = current.questions >= 10 && previous.questions >= 10
  const accuracyChange = enough ? current.accuracy! - previous.accuracy! : 0
  if (accuracyChange >= 5) good.push(`Genel doğru oranın ${accuracyChange} puan arttı.`)

  const sorted = [...input.exams].sort((a, b) => a.at - b.at)
  const lastExam = sorted.filter((e) => e.at >= start.getTime() && e.at < until).pop()
  const earlier = lastExam && sorted.filter((e) => e.at < lastExam.at && e.total === lastExam.total).pop()
  if (lastExam && earlier) {
    const diff = Math.round((lastExam.net - earlier.net) * 100) / 100
    const text = `Son denemende ${format(lastExam.net)} net yaptın, bir öncekinde ${format(earlier.net)} netti.`
    if (diff > 0) good.push(text)
    else if (diff < 0) watch.push(text)
  }

  if (accuracyChange <= -10) watch.push(`Genel doğru oranın ${-accuracyChange} puan düştü. Az soru, daha dikkatli çözüm deneyebilirsin.`)
  const worst = [...outcomes].reverse().find((o) => o.verdict === 'worse')
  if (worst) watch.push(`${worst.name}: doğru oranın %${percent(worst.before)} iken %${percent(worst.after)} oldu.`)
  const open = within(input.mistakes, start.getTime(), until).filter((m) => !m.solved)
  const counts = new Map<MistakeType, number>()
  for (const m of open) counts.set(m.type, (counts.get(m.type) ?? 0) + 1)
  const [type, count] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? []
  if (type && count && count >= 3 && count / open.length >= 0.4 && MISTAKE_TIPS[type]) watch.push(`${open.length} yanlışının ${count} tanesi ${MISTAKE_TIPS[type]}`)

  const perDay = Math.min(40, Math.max(5, Math.round(current.questions / current.days / 5) * 5))
  const focus = [...outcomes].reverse().find((o) => percent(o.after) < 70)
  const finished = until === next.getTime()
  const when = finished ? 'Yeni hafta' : 'Hafta sonuna kadar'
  const goal = finished && current.days < 5
    ? `${when} en az ${current.days + 1} gün çalış, günde ${perDay} soru yeter.`
    : focus
      ? focus.stuck
        ? `${when} önce ${focus.name} konusunun anlatımını bitir, sonra 5 soru çöz.`
        : `${when} ${focus.name} konusundan 10 soru daha çöz.`
      : finished ? `${when} de en az ${Math.min(6, current.days)} gün çalış, günde ${perDay} soru yeter.` : `${when} günde ${perDay} soruyla devam et.`

  return { start, end: new Date(next.getFullYear(), next.getMonth(), next.getDate() - 1), current, previous, good: good.slice(0, 4), watch: watch.slice(0, 3), outcomes: outcomes.slice(0, 6), goal }
}

const format = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 })
export const ratePercent = percent
