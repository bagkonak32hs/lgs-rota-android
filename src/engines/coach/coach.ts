import type { SubjectCode, TopicMastery } from '@core/types'
import { isHighWeight, rankWeakTopics, type RecentStat } from './topicPriority'
import { isStuck } from './adapt'

const DAY = 86_400_000
const STEP_MINUTES = 15
export const STEP_QUESTIONS = 10
const MIN_QUESTIONS = 4
const minutesFor = (questions: number) => Math.ceil(questions * (STEP_MINUTES / STEP_QUESTIONS))

/** Başlangıç düzeyini ölçen test: cevapları tek tek denetlenmiş, görsel gerektirmeyen sorular. */
export const LEVEL_TEST_IDS = [
  'lgs-mat-014', 'lgs-mat-001', 'q-mat-019', 'lgs-mat-003', 'lgs-mat-011',
  'lgs-tur-007', 'lgs2018-soz-tur-q17', 'lgs2019-soz-tur-q08', 'lgs2019-soz-tur-q15', 'lgs2018-soz-tur-q09',
  'lgs-fen-003', 'lgs-fen-004', 'lgs-fen-009', 'lgs-fen-002',
  'lgs-tar-004', 'lgs2019-soz-tar-q08',
  'lgs-din-001', 'lgs-din-005',
  'lgs-ing-003', 'q-ing-004',
]
/** Bu kadar cevap varsa öğrenci tanınıyor sayılır, seviye testi önerilmez. */
export const KNOWN_ANSWERS = 15

export interface CoachTopic { id: string; name: string; subjectCode: SubjectCode; questionCount: number }

export interface CoachInput {
  now: Date
  minutes: number
  /** 7. sınıfta null */
  daysToExam: number | null
  masteries: TopicMastery[]
  recent: Map<string, RecentStat>
  /** Yalnızca çözülebilir sorusu olan konular */
  topics: Map<string, CoachTopic>
  dueMistakeIds: string[]
  /** Hiç deneme yoksa null */
  daysSinceExam: number | null
  /** Günlük görevlerin konuları; plan görevlerle aynı konuları gösterir */
  taskTopicIds: string[]
}

export type CoachStepKind = 'weak' | 'lesson' | 'review' | 'mistakes' | 'new' | 'exam'

export interface CoachStep {
  kind: CoachStepKind
  title: string
  reason: string
  subjectCode?: SubjectCode
  topicId?: string
  questionIds?: string[]
  questions: number
  minutes: number
  /** Günlük süreye sığmayan ek öneri */
  optional?: boolean
}

export type CoachPhase = 'learn' | 'strengthen' | 'final'
export const PHASE_LABEL: Record<CoachPhase, string> = {
  learn: 'Öğrenme dönemi: eksikleri kapat, yeni konu ekle',
  strengthen: 'Pekiştirme dönemi: zayıf konular ve düzenli deneme',
  final: 'Son dönem: tekrar, yanlışlar ve deneme',
}

export function phaseFor(daysToExam: number | null): CoachPhase {
  if (daysToExam === null || daysToExam > 120) return 'learn'
  return daysToExam > 30 ? 'strengthen' : 'final'
}

const place = (topicId: string) => {
  const m = topicId.match(/^(.*-u)(\d+)-t(\d+)$/)
  return m ? { unit: m[1] + m[2], unitNo: Number(m[2]), order: Number(m[3]) } : { unit: topicId, unitNo: 0, order: 0 }
}

/** Günün planı: ne yapılacağı ve neden. Aynı girdiyle hep aynı planı verir. */
export function buildPlan(input: CoachInput): CoachStep[] {
  const { now, topics, recent } = input
  const phase = phaseFor(input.daysToExam)
  const limit = Math.max(1, Math.min(4, Math.round((input.minutes || 30) / STEP_MINUTES)))
  // Birkaç soruluk konu günün adımı olmaya yetmez
  const known = input.masteries.filter((m) => (topics.get(m.topicId)?.questionCount ?? 0) >= MIN_QUESTIONS)
  const byId = new Map(known.map((m) => [m.topicId, m]))
  const studiedIds = new Set(input.masteries.map((m) => m.topicId))
  const used = new Set<string>()
  const usedSubjects = new Set<SubjectCode>()
  let weightTold = false
  const weight = (s: SubjectCode) => {
    if (weightTold || input.daysToExam === null || !isHighWeight(s)) return ''
    weightTold = true
    return ' Bu ders LGS puanını en çok etkileyenlerden.'
  }

  const topicStep = (kind: CoachStepKind, topicId: string, title: string, reason: string): CoachStep => {
    const t = topics.get(topicId)!
    used.add(topicId)
    usedSubjects.add(t.subjectCode)
    const questions = Math.min(STEP_QUESTIONS, t.questionCount)
    return { kind, title: `${title}: ${t.name}`, reason, subjectCode: t.subjectCode, topicId, questions, minutes: minutesFor(questions) }
  }

  const weakIds = rankWeakTopics(known, recent).map((m) => m.topicId)
  const weakStep = (): CoachStep | null => {
    const all = weakIds.filter((id) => !used.has(id))
    // İlerleme durmuşsa ve iki gündür üst üste çalışıldıysa konu bugün dinlendirilir (başka eksik varsa)
    const rested = all.filter((id) => !(isStuck(recent.get(id)) && recent.get(id)?.tired))
    const free = rested.length ? rested : all
    const fromTask = free.find((id) => input.taskTopicIds.includes(id))
    const picked = fromTask ?? free.find((id) => !usedSubjects.has(topics.get(id)!.subjectCode)) ?? free[0]
    if (!picked) return null
    // Aynı ünitenin önceki konusu da zayıfsa temelden başlanır; günlük görevin konusu değiştirilmez
    const at = place(picked)
    const base = fromTask ? undefined : free
      .filter((id) => place(id).unit === at.unit && place(id).order < at.order)
      .sort((a, b) => place(a).order - place(b).order)[0]
    const id = base ?? picked
    const s = recent.get(id)
    if (isStuck(s)) {
      return {
        ...topicStep('lesson', id, 'Önce konuyu yeniden öğren', `Önceki 8 soruda ${s!.early!.correct}, son 8 soruda ${s!.late!.correct} doğrun var. Daha çok soru çözmek yetmedi, yöntemi değiştirelim: önce anlatım, sonra 5 soru.`),
        questions: 5, minutes: STEP_MINUTES,
      }
    }
    const evidence = s && s.answered >= 3
      ? `Son 30 günde bu konudan ${s.answered} soru çözdün, ${s.correct} tanesi doğru.`
      : byId.get(id)!.totalAttempts === 1
        ? 'Bu konudaki ilk soruyu yanlış yaptın. Birkaç soruyla gerçekten eksik mi, bakalım.'
        : `Bu konuda bugüne kadar ${byId.get(id)!.totalAttempts} sorunun ${byId.get(id)!.correctAttempts} tanesini doğru yaptın.`
    return topicStep('weak', id, 'Eksiğini kapat', evidence + (base ? ` ${topics.get(picked)!.name} konusu da bunun üzerine kuruluyor.` : weight(topics.get(id)!.subjectCode)))
  }

  const reviewStep = (): CoachStep | null => {
    const due = known
      .filter((m) => m.nextReviewAt > 0 && m.nextReviewAt <= now.getTime() && !used.has(m.topicId) && !weakIds.includes(m.topicId))
      .sort((a, b) => Number(input.taskTopicIds.includes(b.topicId)) - Number(input.taskTopicIds.includes(a.topicId)) || a.nextReviewAt - b.nextReviewAt)[0]
    if (!due) return null
    const days = Math.max(1, Math.floor((now.getTime() - due.lastStudiedAt) / DAY))
    return topicStep('review', due.topicId, 'Tekrar et', `Bu konuyu ${days} gündür çalışmadın. Unutmadan kısa bir tekrar yeter.`)
  }

  let hasMistakes = false
  const mistakeStep = (): CoachStep | null => {
    const n = input.dueMistakeIds.length
    if (hasMistakes || n < 3) return null
    hasMistakes = true
    const ids = input.dueMistakeIds.slice(0, STEP_QUESTIONS)
    return { kind: 'mistakes', title: 'Yanlışlarını yeniden çöz', reason: `${n} yanlışının tekrar zamanı geldi. İki farklı günde doğru çözdüğün soru kapanıyor.`, questionIds: ids, questions: ids.length, minutes: minutesFor(ids.length) }
  }

  const newStep = (): CoachStep | null => {
    const studied = new Map<string, number>()
    for (const m of known) studied.set(m.subjectCode, (studied.get(m.subjectCode) ?? 0) + 1)
    const next = [...topics.values()]
      .filter((t) => !studiedIds.has(t.id) && !used.has(t.id) && t.questionCount >= MIN_QUESTIONS)
      .sort((a, b) =>
        Number(isHighWeight(b.subjectCode)) - Number(isHighWeight(a.subjectCode)) ||
        (studied.get(a.subjectCode) ?? 0) - (studied.get(b.subjectCode) ?? 0) ||
        place(a.id).unitNo - place(b.id).unitNo || place(a.id).order - place(b.id).order || a.id.localeCompare(b.id))[0]
    return next ? topicStep('new', next.id, 'Yeni konuya başla', `Bu konudan henüz soru çözmedin.${weight(next.subjectCode)}`) : null
  }

  const steps: CoachStep[] = []
  const add = (step: CoachStep | null) => { if (step && steps.length < limit) steps.push(step) }
  const wanting = (make: () => CoachStep | null) => { if (steps.length < limit) add(make()) }

  if (phase === 'final') {
    wanting(mistakeStep)
    wanting(weakStep)
    wanting(reviewStep)
  } else {
    wanting(weakStep)
    wanting(reviewStep)
    wanting(mistakeStep)
    // Kapatılacak eksik çokken yeni konu açılmaz
    if (phase === 'learn' && weakIds.length <= 2) wanting(newStep)
  }
  wanting(weakStep)
  if (phase !== 'final' && weakIds.length <= 2) wanting(newStep)
  wanting(reviewStep)
  wanting(weakStep)
  wanting(weakStep)
  if (phase !== 'final') wanting(newStep)

  const day = now.getDay()
  const gap = phase === 'final' ? 4 : 7
  if (input.daysToExam !== null && (day === 0 || day === 6 || phase === 'final') && (input.daysSinceExam === null || input.daysSinceExam >= gap)) {
    steps.push({
      kind: 'exam', title: 'Vaktin varsa: LGS denemesi',
      reason: input.daysSinceExam === null ? 'Henüz deneme çözmedin. Süreyi kullanmayı ancak denemeyle öğrenirsin.' : `Son denemenin üzerinden ${input.daysSinceExam} gün geçti. Süre alışkanlığını koru.`,
      questions: 90, minutes: 155, optional: true,
    })
  }
  return steps
}

/** Bugün bitirilen testler */
export interface TodayWork {
  topicIds: Set<string>
  answeredByTopic: Map<string, number>
  questionIds: Set<string>
  exam: boolean
}

export function isStepDone(step: CoachStep, today: TodayWork): boolean {
  if (step.kind === 'mistakes') {
    const ids = step.questionIds ?? []
    return ids.length > 0 && ids.filter((id) => today.questionIds.has(id)).length >= Math.ceil(ids.length / 2)
  }
  if (step.kind === 'exam') return today.exam
  if (!step.topicId) return false
  return today.topicIds.has(step.topicId) || (today.answeredByTopic.get(step.topicId) ?? 0) >= Math.min(5, step.questions)
}

export function stepRoute(step: CoachStep): string {
  if (step.kind === 'mistakes') return `/quiz/wrong_review?questionIds=${(step.questionIds ?? []).join(',')}`
  if (step.kind === 'exam') return '/lgs-arena'
  if (step.kind === 'lesson') return `/topic/${step.topicId}?t=0`
  return `/quiz/topic?topicId=${step.topicId}`
}
