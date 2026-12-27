import type { SubjectCode, TopicMastery } from '@core/types'
import { LGS_SUBJECTS, SUBJECTS } from '@core/constants/subjects'
import { getSetting, setSetting } from '@storage/supabase'
import { supabase as _supabase } from '@storage/supabase/client'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = _supabase as any

export interface StudyPlanDay {
  date: string // YYYY-MM-DD
  dayLabel: string
  subjectCode: SubjectCode
  subjectName: string
  targetMinutes: number
  targetQuestions: number
  completed: boolean
  missed: boolean
}

const PLAN_STORAGE_PREFIX = 'sk_study_plan_'
const DAY_NAMES = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt']

export function generateWeeklyStudyPlan(
  studentId: string,
  dailyGoalMinutes = 30,
  masteries: TopicMastery[] = [],
  startDate = new Date()
): StudyPlanDay[] {
  // Zayıf dersleri öne al
  const masteryAvg = new Map<SubjectCode, number>()
  for (const sc of LGS_SUBJECTS) {
    const rows = masteries.filter((m) => m.subjectCode === sc)
    const avg = rows.length > 0 ? rows.reduce((a, b) => a + b.score, 0) / rows.length : 0
    masteryAvg.set(sc, avg)
  }

  const orderedSubjects = [...LGS_SUBJECTS].sort(
    (a, b) => (masteryAvg.get(a) ?? 0) - (masteryAvg.get(b) ?? 0)
  )

  const plan: StudyPlanDay[] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(startDate)
    d.setDate(d.getDate() + i)
    const iso = d.toISOString().slice(0, 10)
    const sc = orderedSubjects[i % orderedSubjects.length]
    const mins = Math.max(15, dailyGoalMinutes)
    plan.push({
      date: iso,
      dayLabel: DAY_NAMES[d.getDay()],
      subjectCode: sc,
      subjectName: SUBJECTS[sc].shortName,
      targetMinutes: mins,
      targetQuestions: Math.max(10, Math.round(mins * 0.6)),
      completed: false,
      missed: false,
    })
  }

  saveStudyPlan(studentId, plan)
  return plan
}

export function loadStudyPlan(studentId: string): StudyPlanDay[] {
  try {
    if (typeof localStorage === 'undefined') return []
    const raw = localStorage.getItem(PLAN_STORAGE_PREFIX + studentId)
    if (!raw) return []
    const parsed = JSON.parse(raw) as StudyPlanDay[]
    const today = new Date().toISOString().slice(0, 10)
    return parsed.map((d) => ({
      ...d,
      missed: !d.completed && d.date < today,
    }))
  } catch {
    return []
  }
}

export async function fetchStudyPlan(studentId: string): Promise<StudyPlanDay[]> {
  const local = loadStudyPlan(studentId)
  try {
    const cloud = await getSetting<StudyPlanDay[] | null>(`study_plan_${studentId}`, null)
    if (Array.isArray(cloud) && cloud.length > 0) {
      const today = new Date().toISOString().slice(0, 10)
      const normalized = cloud.map((d) => ({
        ...d,
        missed: !d.completed && d.date < today,
      }))
      try {
        localStorage.setItem(PLAN_STORAGE_PREFIX + studentId, JSON.stringify(normalized))
      } catch { /* ignore */ }
      return normalized
    }
    if (local.length > 0) {
      await setSetting(`study_plan_${studentId}`, local)
    }
    return local
  } catch {
    return local
  }
}

export function saveStudyPlan(studentId: string, plan: StudyPlanDay[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PLAN_STORAGE_PREFIX + studentId, JSON.stringify(plan))
    }
  } catch { /* ignore */ }
  if (typeof window !== 'undefined') {
    void setSetting(`study_plan_${studentId}`, plan).catch(() => {})
  }
}

/**
 * Kaçırılan günlerin soru/süre yükünü kalan aktif günlere otomatik yeniden dağıtır.
 */
export function redistributeMissedDays(plan: StudyPlanDay[], todayIso = new Date().toISOString().slice(0, 10)): StudyPlanDay[] {
  const missedQuestions = plan
    .filter((d) => !d.completed && d.date < todayIso)
    .reduce((sum, d) => sum + d.targetQuestions, 0)

  const remaining = plan.filter((d) => !d.completed && d.date >= todayIso)
  if (missedQuestions === 0 || remaining.length === 0) return plan

  const extraPerDay = Math.ceil(missedQuestions / remaining.length)
  return plan.map((d) => {
    if (!d.completed && d.date < todayIso) {
      return { ...d, missed: false, targetQuestions: 0, targetMinutes: 0 }
    }
    if (!d.completed && d.date >= todayIso) {
      return {
        ...d,
        targetQuestions: d.targetQuestions + extraPerDay,
        targetMinutes: d.targetMinutes + Math.round(extraPerDay * 1.5),
      }
    }
    return d
  })
}

/** Hedefi çözülen günleri tamamlanmış sayar. solved anahtarı: "YYYY-MM-DD|ders". */
export function markSolvedDays(plan: StudyPlanDay[], solved: Map<string, number>): StudyPlanDay[] {
  return plan.map((d) =>
    !d.completed && d.targetQuestions > 0 && (solved.get(`${d.date}|${d.subjectCode}`) ?? 0) >= d.targetQuestions
      ? { ...d, completed: true, missed: false }
      : d
  )
}

/** Planın günlerinde testlerde cevaplanan soruların gün ve derse göre sayısı. */
async function countSolved(studentId: string, since: string): Promise<Map<string, number>> {
  const { data } = await sb
    .from('quiz_sessions')
    .select('completed_at, answers')
    .eq('student_id', studentId)
    .gte('completed_at', `${since}T00:00:00Z`)
  const answered: Array<{ date: string; id: string }> = []
  for (const s of (data ?? []) as Array<{ completed_at: string | null; answers: Array<{ questionId: string; selectedOption: string | null }> | null }>) {
    if (!s.completed_at || !Array.isArray(s.answers)) continue
    const date = new Date(s.completed_at).toISOString().slice(0, 10)
    for (const a of s.answers) if (a.selectedOption != null) answered.push({ date, id: a.questionId })
  }
  const ids = [...new Set(answered.map((a) => a.id))]
  const chunks = Array.from({ length: Math.ceil(ids.length / 100) }, (_, i) => ids.slice(i * 100, i * 100 + 100))
  const subjects = new Map<string, string>()
  for (const { data: rows } of await Promise.all(chunks.map((c) => sb.from('questions').select('id, subject_code').in('id', c)))) {
    for (const r of (rows ?? []) as Array<{ id: string; subject_code: string }>) subjects.set(r.id, r.subject_code)
  }
  const solved = new Map<string, number>()
  for (const a of answered) {
    const key = `${a.date}|${subjects.get(a.id)}`
    solved.set(key, (solved.get(key) ?? 0) + 1)
  }
  return solved
}

/** Güncel planı döndürür: yoksa ya da 7 günü dolduysa zayıf derslere göre yenisini kurar, çözülen günleri işaretler. */
export async function ensureWeeklyStudyPlan(studentId: string, dailyGoalMinutes: number, masteries: TopicMastery[]): Promise<StudyPlanDay[]> {
  const today = new Date().toISOString().slice(0, 10)
  let plan = await fetchStudyPlan(studentId)
  if (!plan.length || plan[plan.length - 1].date < today) plan = generateWeeklyStudyPlan(studentId, dailyGoalMinutes, masteries)
  try {
    const marked = markSolvedDays(plan, await countSolved(studentId, plan[0].date))
    if (marked.some((d, i) => d !== plan[i])) {
      saveStudyPlan(studentId, marked)
      return marked
    }
  } catch { /* işaretlenemezse plan olduğu gibi gösterilir */ }
  return plan
}
