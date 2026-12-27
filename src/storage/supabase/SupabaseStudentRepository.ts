import { supabase as _supabase } from './client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const supabase = _supabase as any
import type { IStudentRepository } from '@storage/interfaces/IStudentRepository'
import type { StudentProfile, StudentStats, TopicMastery, StreakData } from '@core/types'

function parseAvatar(raw: unknown): unknown {
  if (!raw) return { baseId: 'default', accessories: [], themeId: 'default' }
  if (typeof raw === 'string') {
    try { return JSON.parse(raw) } catch { return { baseId: raw, accessories: [], themeId: 'default' } }
  }
  return raw
}

/** Öğrencinin plan tercihleri; students.settings.prefs içinde saklanır */
type ProfilePrefs = Partial<Pick<StudentProfile, 'targetSchool' | 'dailyGoalMinutes'>>

function rowToProfile(row: Record<string, unknown>): StudentProfile {
  return {
    id: row.id as string,
    userId: (row.user_id as string) ?? undefined,
    name: row.name as string,
    grade: row.grade as 7 | 8,
    avatar: parseAvatar(row.avatar),
    xp: (row.xp as number) ?? 0,
    level: (row.level as number) ?? 1,
    streak: (row.streak as number) ?? 0,
    lastActiveAt: row.last_active_at
      ? new Date(row.last_active_at as string).getTime()
      : Date.now(),
    settings: ((row.settings as Record<string, unknown>) ?? {}),
    ...((row.settings as { prefs?: ProfilePrefs } | null)?.prefs ?? {}),
    createdAt: row.created_at
      ? new Date(row.created_at as string).getTime()
      : Date.now(),
    updatedAt: Date.now(),
  } as unknown as StudentProfile
}

function profileToRow(p: StudentProfile) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pa = p as any
  return {
    id: p.id,
    user_id: p.userId ?? null,
    name: p.name,
    grade: p.grade,
    avatar: typeof p.avatar === 'string' ? p.avatar : (p.avatar ? JSON.stringify(p.avatar) : null),
    xp: pa.xp ?? 0,
    level: pa.level ?? 1,
    streak: pa.streak ?? 0,
    last_active_at: new Date(pa.lastActiveAt ?? Date.now()).toISOString(),
    settings: (pa.settings as Record<string, unknown>) ?? {},
  }
}

function rowToMastery(row: Record<string, unknown>): TopicMastery {
  return {
    id:                  row.id as string,
    studentId:           row.student_id as string,
    topicId:             row.topic_id as string,
    subjectCode:         row.subject_code as string,
    score:               (row.score as number) ?? 0,
    level:               (row.level as TopicMastery['level']) ?? 'beginner',
    totalAttempts:       (row.total_attempts as number) ?? 0,
    correctAttempts:     (row.correct_attempts as number) ?? 0,
    lastStudiedAt:       new Date(row.last_studied_at as string).getTime(),
    nextReviewAt:        new Date(row.next_review_at as string).getTime(),
    reviewIntervalDays:  (row.review_interval_days as number) ?? 1,
    updatedAt:           new Date(row.updated_at as string).getTime(),
  } as unknown as TopicMastery
}

export class SupabaseStudentRepository implements IStudentRepository {
  async getById(id: string): Promise<StudentProfile | undefined> {
    const { data } = await supabase.from('students').select('*').eq('id', id).single()
    return data ? rowToProfile(data) : undefined
  }

  async getByUserId(userId: string): Promise<StudentProfile | undefined> {
    const { data } = await supabase.from('students').select('*').eq('user_id', userId).maybeSingle()
    return data ? rowToProfile(data) : undefined
  }

  async getAll(): Promise<StudentProfile[]> {
    // Sadece giriş yapan kullanıcının profillerini döndür
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return []
    const { data } = await supabase.from('students').select('*').eq('user_id', user.id).order('created_at')
    return (data ?? []).map(rowToProfile)
  }

  async save(profile: StudentProfile): Promise<void> {
    await supabase.from('students').upsert(profileToRow(profile), { onConflict: 'id' })
  }

  async update(id: string, patch: Partial<StudentProfile>): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pa = patch as any
    const row: Record<string, unknown> = {}
    if (patch.name !== undefined)     row.name          = patch.name
    if (patch.grade !== undefined)    row.grade         = patch.grade
    if (patch.avatar !== undefined)   row.avatar        = typeof patch.avatar === 'string' ? patch.avatar : JSON.stringify(patch.avatar)
    if (pa.xp !== undefined)          row.xp            = pa.xp
    if (pa.level !== undefined)       row.level         = pa.level
    if (pa.streak !== undefined)      row.streak        = pa.streak
    if (pa.settings !== undefined)    row.settings      = pa.settings
    if ('targetSchool' in patch || patch.dailyGoalMinutes !== undefined) {
      const { data } = await supabase.from('students').select('settings').eq('id', id).single()
      const settings = (row.settings ?? data?.settings ?? {}) as Record<string, unknown>
      row.settings = {
        ...settings,
        prefs: {
          ...(settings.prefs as ProfilePrefs | undefined),
          ...('targetSchool' in patch && { targetSchool: patch.targetSchool }),
          ...(patch.dailyGoalMinutes !== undefined && { dailyGoalMinutes: patch.dailyGoalMinutes }),
        },
      }
    }
    row.last_active_at = new Date().toISOString()
    await supabase.from('students').update(row).eq('id', id)
  }

  async delete(id: string): Promise<void> {
    await supabase.from('students').delete().eq('id', id)
  }

  // ── Stats (student_stats tablosundan günlük toplam) ──────────────

  async getStats(studentId: string): Promise<StudentStats | undefined> {
    const { data } = await supabase
      .from('student_stats')
      .select('*')
      .eq('student_id', studentId)
      .order('date', { ascending: false })
      .limit(30)

    if (!data?.length) return undefined

    const totals = data.reduce(
      (acc: Record<string, number>, row: Record<string, unknown>) => ({
        questionsAnswered: acc.questionsAnswered + ((row.questions_answered as number) ?? 0),
        correct:  acc.correct  + ((row.correct  as number) ?? 0),
        wrong:    acc.wrong    + ((row.wrong     as number) ?? 0),
        xpEarned: acc.xpEarned + ((row.xp_earned as number) ?? 0),
      }),
      { questionsAnswered: 0, correct: 0, wrong: 0, xpEarned: 0 }
    )

    return {
      studentId,
      totalQuestionsAnswered: totals.questionsAnswered,
      totalCorrect:  totals.correct,
      totalWrong:    totals.wrong,
      totalXPEarned: totals.xpEarned,
      updatedAt: Date.now(),
    } as unknown as StudentStats
  }

  async saveStats(stats: StudentStats): Promise<void> {
    const today = new Date().toISOString().split('T')[0]
    await supabase.from('student_stats').upsert({
      student_id:         stats.studentId,
      date:               today,
      questions_answered: (stats as unknown as Record<string, number>).totalQuestionsAnswered ?? 0,
      correct:            (stats as unknown as Record<string, number>).totalCorrect ?? 0,
      wrong:              (stats as unknown as Record<string, number>).totalWrong ?? 0,
      xp_earned:          (stats as unknown as Record<string, number>).totalXPEarned ?? 0,
    }, { onConflict: 'student_id,date' })
  }

  // ── Topic Mastery (konu hakimiyeti) ──────────────────────────────

  async getTopicMastery(studentId: string, topicId: string): Promise<TopicMastery | undefined> {
    const { data } = await supabase
      .from('topic_mastery')
      .select('*')
      .eq('student_id', studentId)
      .eq('topic_id', topicId)
      .single()
    return data ? rowToMastery(data) : undefined
  }

  async getAllTopicMastery(studentId: string): Promise<TopicMastery[]> {
    const { data } = await supabase
      .from('topic_mastery')
      .select('*')
      .eq('student_id', studentId)
    return (data ?? []).map(rowToMastery)
  }

  async saveTopicMastery(mastery: TopicMastery): Promise<void> {
    await this.saveTopicMasteries([mastery])
  }

  async saveTopicMasteries(list: TopicMastery[]): Promise<void> {
    if (!list.length) return
    await supabase.from('topic_mastery').upsert(list.map((mastery) => ({
      id:                   mastery.id,
      student_id:           mastery.studentId,
      topic_id:             mastery.topicId,
      subject_code:         mastery.subjectCode,
      score:                mastery.score,
      level:                mastery.level,
      total_attempts:       mastery.totalAttempts,
      correct_attempts:     mastery.correctAttempts,
      last_studied_at:      new Date(mastery.lastStudiedAt).toISOString(),
      next_review_at:       new Date(mastery.nextReviewAt).toISOString(),
      review_interval_days: mastery.reviewIntervalDays,
      updated_at:           new Date(mastery.updatedAt).toISOString(),
    })), { onConflict: 'student_id,topic_id' })
  }

  // ── Streak ────────────────────────────────────────────────────────

  async getStreak(studentId: string): Promise<StreakData | undefined> {
    const { data } = await supabase
      .from('students').select('streak, last_active_at').eq('id', studentId).single()
    if (!data) return undefined
    return {
      studentId,
      currentStreak: (data as unknown as Record<string, number>).streak ?? 0,
      longestStreak: (data as unknown as Record<string, number>).streak ?? 0,
      lastActiveDate: (data as unknown as Record<string, string>).last_active_at?.split('T')[0] ?? '',
    } as unknown as StreakData
  }

  async saveStreak(streak: StreakData): Promise<void> {
    await supabase.from('students').update({
      streak: streak.currentStreak,
      last_active_at: new Date().toISOString(),
    }).eq('id', streak.studentId)
  }
}

export const studentRepository = new SupabaseStudentRepository()
