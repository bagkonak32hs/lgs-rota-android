import { supabase as _supabase } from '@storage/supabase/client'
import { allRows } from '@storage/supabase/allRows'
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import { isQuestionApproved } from '@engines/question/QuestionQuality'
import { compareWithTargetSchool, estimateLGSScore } from '@engines/exam/LGSScoreEstimator'
import { appConfig } from '@core/config'
import type { DailyTask, MistakeType, Question, StudentProfile, SubjectCode, SubjectResult } from '@core/types'
import { paceOf, realisticMinutes, recentStats, suggestedRaise, type DatedAnswer } from './adapt'
import { buildWeeklyReport, weekStart, type WeeklyReport } from './weeklyReport'
import { buildPlan, isStepDone, KNOWN_ANSWERS, LEVEL_TEST_IDS, type CoachStep, type CoachTopic, type TodayWork } from './coach'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any
const DAY = 86_400_000

interface Bank { topics: Map<string, CoachTopic>; topicOf: Map<string, string>; ids: Set<string> }
const banks = new Map<number, Promise<Bank>>()

/** Soru-konu listesi oturum boyunca bir kez indirilir. */
function loadBank(grade: number): Promise<Bank> {
  let bank = banks.get(grade)
  if (!bank) {
    bank = (async () => {
      const [{ data: questions, error }, { data: names }] = await Promise.all([
        allRows<{ id: string; topic_id: string | null; subject_code: SubjectCode }>((from, to) => sb.from('questions').select('id, topic_id, subject_code').eq('grade', grade).order('id').range(from, to)),
        sb.from('topics').select('id, name'),
      ])
      if (error) throw error
      const nameOf = new Map(((names ?? []) as Array<{ id: string; name: string }>).map((t) => [t.id, t.name]))
      const result: Bank = { topics: new Map(), topicOf: new Map(), ids: new Set() }
      for (const q of questions ?? []) {
        if (!isQuestionApproved({ id: q.id, reviewStatus: 'approved' } as Question)) continue
        result.ids.add(q.id)
        const name = q.topic_id && nameOf.get(q.topic_id)
        if (!q.topic_id || !name) continue
        result.topicOf.set(q.id, q.topic_id)
        const topic = result.topics.get(q.topic_id) ?? { id: q.topic_id, name, subjectCode: q.subject_code, questionCount: 0 }
        topic.questionCount++
        result.topics.set(q.topic_id, topic)
      }
      return result
    })()
    bank.catch(() => banks.delete(grade))
    banks.set(grade, bank)
  }
  return bank
}

export interface CoachView {
  /** Doluysa önce seviye testi önerilir */
  levelTestIds: string[] | null
  steps: Array<CoachStep & { done: boolean }>
  daysToExam: number | null
  target: { name: string; reached: boolean; netGap: number } | null
  /** Plan öğrencinin temposuna göre kısaltıldıysa */
  eased: { from: number; to: number; perDay: number } | null
  /** Planını düzenli aşan öğrenciye önerilen yeni süre */
  raise: number | null
  /** Hafta başında, geçen hafta çalışma varsa */
  reportReady: boolean
}

interface SessionRow {
  topic_id: string | null
  completed_at: string
  answers: Array<{ questionId: string; selectedOption: string | null; isCorrect: boolean; timeSpentSeconds?: number }> | null
}

const cacheKey = (studentId: string) => `sk_coach_${studentId}`
const today = () => new Date().toDateString()
const fullPlanKey = (studentId: string) => `sk_coach_full_${studentId}`

/** Kısaltılan plan yerine bugün tam plan istenir */
export function wantFullPlan(studentId: string): void {
  try { localStorage.setItem(fullPlanKey(studentId), today()) } catch { /* saklanamazsa kısa plan kalır */ }
}
function wantsFullPlan(studentId: string): boolean {
  try { return localStorage.getItem(fullPlanKey(studentId)) === today() } catch { return false }
}

/** Test cevapları, tarihleri ve konularıyla */
function datedAnswers(rows: SessionRow[], bank: Bank): DatedAnswer[] {
  return rows.flatMap((s) => {
    const at = new Date(s.completed_at).getTime()
    if (!Number.isFinite(at) || !Array.isArray(s.answers)) return []
    return s.answers.filter((a) => a.selectedOption != null).map((a) => ({
      at, topicId: bank.topicOf.get(a.questionId), isCorrect: a.isCorrect === true, seconds: Number(a.timeSpentSeconds) || 0,
    }))
  })
}

/** Çözdükçe plan değişmesin diye günün planı cihazda saklanır; süre ayarı değişirse yenilenir. */
function cachedPlan(studentId: string, minutes: number, make: () => CoachStep[]): CoachStep[] {
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey(studentId)) ?? 'null') as { day: string; minutes: number; steps: CoachStep[] } | null
    if (saved?.day === today() && saved.minutes === minutes && saved.steps.length) return saved.steps
  } catch { /* okunamazsa yeniden kurulur */ }
  const steps = make()
  try { localStorage.setItem(cacheKey(studentId), JSON.stringify({ day: today(), minutes, steps })) } catch { /* saklanamazsa da gösterilir */ }
  return steps
}

export async function loadCoach(profile: StudentProfile, dailyTask: DailyTask | null): Promise<CoachView> {
  const now = new Date()
  const since = new Date(now.getTime() - 30 * DAY).toISOString()
  const [bank, masteries, sessions, mistakes, exams] = await Promise.all([
    loadBank(profile.grade),
    studentRepository.getAllTopicMastery(profile.id),
    sb.from('quiz_sessions').select('topic_id, completed_at, answers').eq('student_id', profile.id).gte('completed_at', since),
    sb.from('mistake_records').select('question_id, next_review_at').eq('student_id', profile.id).eq('is_solved', false),
    sb.from('exam_results').select('created_at, total_questions, subject_results').eq('student_id', profile.id).order('created_at', { ascending: false }).limit(20),
  ])

  const answers = datedAnswers((sessions.data ?? []) as SessionRow[], bank)
  const recent = recentStats(answers, now)
  const work: TodayWork = { topicIds: new Set(), answeredByTopic: new Map(), questionIds: new Set(), exam: false }
  for (const s of (sessions.data ?? []) as SessionRow[]) {
    const answered = (Array.isArray(s.answers) ? s.answers : []).filter((a) => a.selectedOption != null)
    if (!answered.length || !s.completed_at) continue
    const isToday = new Date(s.completed_at).toDateString() === today()
    if (isToday && s.topic_id) work.topicIds.add(s.topic_id)
    for (const a of answered) {
      if (isToday) work.questionIds.add(a.questionId)
      const topicId = bank.topicOf.get(a.questionId)
      if (!topicId) continue
      if (isToday) work.answeredByTopic.set(topicId, (work.answeredByTopic.get(topicId) ?? 0) + 1)
    }
  }

  const examRows = (exams.data ?? []) as Array<{ created_at: string; total_questions: number; subject_results: SubjectResult[] | null }>
  const lastExam = examRows[0]
  work.exam = !!lastExam && new Date(lastExam.created_at).toDateString() === today()
  const daysToExam = profile.grade === 8 ? Math.max(0, Math.ceil((new Date(appConfig.defaultLgsExamDate).getTime() - now.getTime()) / DAY)) : null

  // Puan yalnızca 6 dersin hepsini içeren tam denemeden tahmin edilir
  const fullExam = examRows.find((e) => e.total_questions >= 80 && (e.subject_results ?? []).filter((r) => r.total > 0).length >= 6)
  const compared = fullExam && profile.targetSchool
    ? compareWithTargetSchool(estimateLGSScore(fullExam.subject_results!).estimatedScore, profile.targetSchool)
    : null
  const target = compared && { name: compared.school.name, reached: compared.reached, netGap: compared.approxNetGap }

  const totalAnswers = masteries.reduce((sum, m) => sum + m.totalAttempts, 0)
  const levelIds = LEVEL_TEST_IDS.filter((id) => bank.ids.has(id))
  if (profile.grade === 8 && totalAnswers < KNOWN_ANSWERS && levelIds.length >= KNOWN_ANSWERS) {
    return { levelTestIds: levelIds, steps: [], daysToExam, target, eased: null, raise: null, reportReady: false }
  }

  const wanted = profile.dailyGoalMinutes || 30
  const pace = paceOf(answers, now)
  const minutes = wantsFullPlan(profile.id) ? wanted : realisticMinutes(wanted, pace)
  const steps = cachedPlan(profile.id, minutes, () => buildPlan({
    now, minutes, daysToExam, recent,
    masteries: masteries.filter((m) => m.topicId.startsWith(`${profile.grade}-`)),
    topics: bank.topics,
    dueMistakeIds: ((mistakes.data ?? []) as Array<{ question_id: string; next_review_at: string | null }>)
      .filter((m) => m.next_review_at && new Date(m.next_review_at) <= now && bank.ids.has(m.question_id))
      .sort((a, b) => a.next_review_at!.localeCompare(b.next_review_at!))
      .map((m) => m.question_id),
    daysSinceExam: lastExam ? Math.floor((now.getTime() - new Date(lastExam.created_at).getTime()) / DAY) : null,
    taskTopicIds: (dailyTask?.tasks ?? []).flatMap((t) => (t.topicId ? [t.topicId] : [])),
  }))
  return {
    levelTestIds: null, steps: steps.map((s) => ({ ...s, done: isStepDone(s, work) })), daysToExam, target,
    eased: minutes < wanted ? { from: wanted, to: minutes, perDay: pace.perDay } : null,
    raise: suggestedRaise(wanted, pace),
    reportReady: [1, 2].includes(now.getDay()) && answers.some((a) => a.at >= weekStart(now, 1).getTime() && a.at < weekStart(now).getTime()),
  }
}

/** Bu haftanın ve geçen haftanın karnesi */
export async function loadWeeklyReports(profile: StudentProfile): Promise<{ current: WeeklyReport | null; last: WeeklyReport | null }> {
  const now = new Date()
  const since = new Date(weekStart(now, 1).getTime() - 31 * DAY).toISOString()
  const [bank, sessions, mistakes, exams] = await Promise.all([
    loadBank(profile.grade),
    sb.from('quiz_sessions').select('topic_id, completed_at, answers').eq('student_id', profile.id).gte('completed_at', since),
    sb.from('mistake_records').select('type, is_solved, last_encountered_at').eq('student_id', profile.id).gte('last_encountered_at', weekStart(now, 1).toISOString()),
    sb.from('exam_results').select('created_at, correct, wrong, net_score, total_questions, time_spent_seconds').eq('student_id', profile.id).order('created_at', { ascending: false }).limit(50),
  ])
  const failed = sessions.error ?? mistakes.error ?? exams.error
  if (failed) throw failed
  const input = {
    now,
    answers: datedAnswers((sessions.data ?? []) as SessionRow[], bank),
    exams: ((exams.data ?? []) as Array<{ created_at: string; correct: number; wrong: number; net_score: number; total_questions: number; time_spent_seconds: number | null }>)
      .map((e) => ({ at: new Date(e.created_at).getTime(), correct: e.correct, wrong: e.wrong, net: Number(e.net_score), total: e.total_questions, seconds: e.time_spent_seconds ?? 0 })),
    mistakes: ((mistakes.data ?? []) as Array<{ type: MistakeType; is_solved: boolean; last_encountered_at: string }>)
      .map((m) => ({ type: m.type, solved: m.is_solved, at: new Date(m.last_encountered_at).getTime() })),
    topicNames: new Map([...bank.topics.values()].map((t) => [t.id, t.name])),
  }
  return { current: buildWeeklyReport({ ...input, weeksAgo: 0 }), last: buildWeeklyReport({ ...input, weeksAgo: 1 }) }
}
