import type { SubjectCode, TopicMastery } from '@core/types'
import { LGS_SUBJECTS, SUBJECTS } from '@core/constants/subjects'
import { getSetting, setSetting } from '@storage/supabase'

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
