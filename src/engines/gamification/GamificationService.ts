import { supabase as _supabase } from '@storage/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const supabase = _supabase as any
import {
  getLevelForXP,
  createDefaultStudentStats,
  LEVELS,
} from './levels'
import type {
  StudentStats,
  StreakData,
  XPSource,
  DailyTask,
  WeeklyTask,
  TaskItem,
  SubjectCode,
  TopicMastery,
  Question,
} from '@core/types'
import { XP_REWARDS } from '@core/config'
import { studentRepository } from '@storage/supabase/SupabaseStudentRepository'
import { isQuestionApproved } from '@engines/question/QuestionQuality'
import { rankWeakTopics } from '@engines/coach/topicPriority'
import { useStudentStore } from '@app/stores/studentStore'
import { useNotificationStore } from '@app/stores/notificationStore'

// Stats and daily tasks are stored in students.settings JSONB for simplicity.
// Normalized data (xp_log, student_stats) is also written for analytics.

interface DailyTopic { topicId: string; name: string; subjectCode: SubjectCode }
export interface DailyTopics { weak?: DailyTopic; due?: DailyTopic }

export class GamificationService {
  async getOrCreateStats(studentId: string): Promise<StudentStats> {
    const { data } = await supabase
      .from('students').select('settings, xp, level, streak').eq('id', studentId).single()
    if (!data) return createDefaultStudentStats(studentId)

    const settings = (data.settings ?? {}) as Record<string, unknown>
    if (settings.stats) return settings.stats as StudentStats

    const stats = createDefaultStudentStats(studentId)
    await this._saveStats(studentId, stats)
    return stats
  }

  private async _saveStats(studentId: string, stats: StudentStats): Promise<void> {
    const { data } = await supabase
      .from('students').select('settings').eq('id', studentId).single()
    const settings = ((data?.settings ?? {}) as Record<string, unknown>)
    await supabase.from('students').update({
      settings: { ...settings, stats },
      xp: stats.totalXP,
      level: stats.currentLevel,
      streak: stats.currentStreak,
    }).eq('id', studentId)
  }

  async awardXP(
    studentId: string,
    amount: number,
    source: XPSource,
    description: string,
  ): Promise<{ newLevel: number; leveledUp: boolean; newXP: number }> {
    const stats = await this.getOrCreateStats(studentId)
    const oldLevel = stats.currentLevel

    await supabase.from('xp_log').insert({
      student_id: studentId,
      amount,
      source,
      description,
    })

    const newTotalXP = stats.totalXP + amount
    const newLevel = getLevelForXP(newTotalXP)
    const newCurrentXP = newTotalXP - newLevel.requiredXP
    const nextLevel = LEVELS.find((l) => l.number === newLevel.number + 1)

    const updated: StudentStats = {
      ...stats,
      totalXP: newTotalXP,
      currentXP: nextLevel ? newCurrentXP : newTotalXP,
      currentLevel: newLevel.number,
      updatedAt: Date.now(),
    }
    await this._saveStats(studentId, updated)

    return {
      newLevel: newLevel.number,
      leveledUp: newLevel.number > oldLevel,
      newXP: updated.currentXP,
    }
  }

  async recordCorrectAnswer(
    studentId: string,
    difficulty: 'easy' | 'medium' | 'hard' | 'very_hard',
    subjectCode: SubjectCode
  ): Promise<void> {
    const xpMap = {
      easy: XP_REWARDS.correct_easy,
      medium: XP_REWARDS.correct_medium,
      hard: XP_REWARDS.correct_hard,
      very_hard: XP_REWARDS.correct_very_hard,
    }
    await this.awardXP(studentId, xpMap[difficulty], 'correct_answer', `${subjectCode} - doğru cevap`)
    await this.recordStudyActivity(studentId)
  }

  async recordStudyActivity(studentId: string): Promise<void> {
    const { data } = await supabase
      .from('students').select('settings, streak').eq('id', studentId).single()
    if (!data) return

    const settings = ((data.settings ?? {}) as Record<string, unknown>)
    const existing = settings.streak as StreakData | undefined
    const now = new Date()
    const todayStr = now.toISOString().split('T')[0]

    if (!existing) {
      const streak: StreakData = {
        id: crypto.randomUUID(),
        studentId,
        currentStreak: 1,
        longestStreak: 1,
        lastActiveDate: todayStr,
        totalActiveDays: 1,
      }
      await supabase.from('students').update({
        settings: { ...settings, streak },
        streak: 1,
        last_active_at: new Date().toISOString(),
      }).eq('id', studentId)
      // sync stats
      const stats = settings.stats as StudentStats | undefined
      if (stats) {
        await this._saveStats(studentId, {
          ...stats, currentStreak: 1, longestStreak: 1, updatedAt: Date.now()
        })
      }
      return
    }

    if (existing.lastActiveDate === todayStr) {
      if ((existing.totalActiveDays ?? 0) === 0) {
        const fixedStreak: StreakData = { ...existing, totalActiveDays: Math.max(1, existing.currentStreak || 1) }
        await supabase.from('students').update({ settings: { ...settings, streak: fixedStreak } }).eq('id', studentId)
      }
      return
    }

    const [y1, m1, d1] = existing.lastActiveDate.split('-').map(Number)
    const [y2, m2, d2] = todayStr.split('-').map(Number)
    const diffDays = Math.round(
      (Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / (1000 * 60 * 60 * 24)
    )
    const newStreak = diffDays === 1 ? existing.currentStreak + 1 : 1
    const longestStreak = Math.max(newStreak, existing.longestStreak)

    const updatedStreak: StreakData = {
      ...existing,
      currentStreak: newStreak,
      longestStreak,
      lastActiveDate: todayStr,
      totalActiveDays: (existing.totalActiveDays ?? 0) + 1,
    }
    await supabase.from('students').update({
      settings: { ...settings, streak: updatedStreak },
      streak: newStreak,
      last_active_at: new Date().toISOString(),
    }).eq('id', studentId)

    const stats = settings.stats as StudentStats | undefined
    if (stats) {
      await this._saveStats(studentId, {
        ...stats, currentStreak: newStreak, longestStreak, updatedAt: Date.now()
      })
    }

    if (newStreak === 7)  await this.awardXP(studentId, XP_REWARDS.streak_7,  'streak', '7 günlük seri!')
    if (newStreak === 30) await this.awardXP(studentId, XP_REWARDS.streak_30, 'streak', '30 günlük seri!')
  }

  /**
   * Seri Dondurma: öğrencinin aktif serisini 1 günlüğüne korur.
   */
  async freezeStreak(studentId: string): Promise<{ frozen: boolean; message: string }> {
    const { data } = await supabase
      .from('students').select('settings').eq('id', studentId).single()
    if (!data) return { frozen: false, message: 'Profil bulunamadı.' }
    const settings = (data.settings ?? {}) as Record<string, unknown>
    const existing = settings.streak as StreakData | undefined
    if (!existing) return { frozen: false, message: 'Aktif seri henüz başlamamış.' }

    const todayStr = new Date().toISOString().split('T')[0]
    if (settings.lastStreakFreezeDate === todayStr) {
      return { frozen: false, message: 'Bugün için seri dondurma zaten kullanıldı.' }
    }

    const updatedStreak: StreakData = { ...existing, lastActiveDate: todayStr }
    await supabase.from('students').update({
      settings: { ...settings, streak: updatedStreak, lastStreakFreezeDate: todayStr },
    }).eq('id', studentId)

    return { frozen: true, message: 'Serin bugün için dondurularak korundu!' }
  }

  async getOrCreateDailyTask(studentId: string, grade: 7 | 8): Promise<DailyTask> {
    const today = new Date().toISOString().split('T')[0]
    const { data } = await supabase
      .from('students').select('settings').eq('id', studentId).single()
    const settings = ((data?.settings ?? {}) as Record<string, unknown>)
    const existing = settings.dailyTask as DailyTask | undefined

    if (existing?.date === today) return existing

    const tasks = this.personalizeDailyTasks(
      this.generateDailyTasks(grade),
      await this.pickDailyTopics(studentId, grade).catch(() => ({}))
    )
    // Konular aranırken ayarlar değişmiş olabilir; üzerine yazmamak için yeniden okunur
    const { data: latest } = await supabase
      .from('students').select('settings').eq('id', studentId).single()
    const current = ((latest?.settings ?? settings) as Record<string, unknown>)
    const created = current.dailyTask as DailyTask | undefined
    if (created?.date === today) return created

    const task: DailyTask = {
      id: crypto.randomUUID(),
      studentId,
      date: today,
      tasks,
      xpReward: tasks.reduce((a, t) => a + t.xpReward, 0),
    }
    await supabase.from('students').update({
      settings: { ...current, dailyTask: task },
    }).eq('id', studentId)
    return task
  }

  /** Bugünün zayıf konusu ve tekrarı gelen konusu; yalnızca sorusu olan konular. */
  private async pickDailyTopics(studentId: string, grade: 7 | 8): Promise<DailyTopics> {
    const all = (await studentRepository.getAllTopicMastery(studentId)).filter((m) => m.topicId.startsWith(`${grade}-`))
    const weak = rankWeakTopics(all).slice(0, 10)
    const due = all.filter((m) => m.nextReviewAt > 0 && m.nextReviewAt <= Date.now()).sort((a, b) => a.nextReviewAt - b.nextReviewAt).slice(0, 10)
    const ids = [...new Set([...weak, ...due].map((m) => m.topicId))]
    if (!ids.length) return {}
    const [{ data: topics }, { data: questions }] = await Promise.all([
      supabase.from('topics').select('id, name').in('id', ids),
      supabase.from('questions').select('id, topic_id').in('topic_id', ids),
    ])
    const names = new Map(((topics ?? []) as Array<{ id: string; name: string }>).map((t) => [t.id, t.name]))
    const ready = new Set(((questions ?? []) as Array<{ id: string; topic_id: string }>)
      .filter((q) => isQuestionApproved({ id: q.id, reviewStatus: 'approved' } as Question)).map((q) => q.topic_id))
    const pick = (list: TopicMastery[], except?: string): DailyTopic | undefined => {
      const m = list.find((x) => x.topicId !== except && names.has(x.topicId) && ready.has(x.topicId))
      return m && { topicId: m.topicId, name: names.get(m.topicId)!, subjectCode: m.subjectCode }
    }
    const weakTopic = pick(weak)
    return { weak: weakTopic, due: pick(due, weakTopic?.topicId) }
  }

  /**
   * Genel soru hedefi kalır; zayıf konu süre görevinin, tekrarı gelen konu genel tekrarın yerine geçer.
   * Türleri 'topic_review' kalır: eski Android sürümü bu türü tanır ve görevler orada da tamamlanabilir.
   */
  personalizeDailyTasks(tasks: TaskItem[], topics: DailyTopics): TaskItem[] {
    const forTopic = (task: TaskItem, topic: DailyTopic, title: string, description: string): TaskItem => ({
      ...task, type: 'topic_review', title, description, target: 1, topicId: topic.topicId, subjectCode: topic.subjectCode,
    })
    return tasks.map((t) => {
      if (t.type === 'study_minutes' && topics.weak) return forTopic(t, topics.weak, `Zayıf konun: ${topics.weak.name}`, 'Bu konudan bir test çöz')
      if (t.type === 'topic_review' && topics.due) return forTopic(t, topics.due, `Tekrar zamanı: ${topics.due.name}`, 'Unutmadan bu konudan bir test çöz')
      return t
    })
  }

  private generateDailyTasks(grade: 7 | 8): TaskItem[] {
    const baseQuestions = grade === 8 ? 15 : 10
    return [
      {
        id: crypto.randomUUID(),
        type: 'solve_questions',
        title: `${baseQuestions} soru çöz`,
        description: 'Herhangi bir dersten soru çöz',
        target: baseQuestions,
        progress: 0,
        completed: false,
        xpReward: 20,
      },
      {
        id: crypto.randomUUID(),
        type: 'study_minutes',
        title: '15 dakika çalış',
        description: 'Herhangi bir modda 15 dk çalış',
        target: 15,
        progress: 0,
        completed: false,
        xpReward: 15,
      },
      {
        id: crypto.randomUUID(),
        type: 'topic_review',
        title: '1 konu tekrarla',
        description: 'Yanlış yaptığın bir konuya dön',
        target: 1,
        progress: 0,
        completed: false,
        xpReward: 10,
      },
    ]
  }

  async updateDailyTaskProgress(
    studentId: string,
    taskType: string,
    increment: number,
    /** Bu testte çalışılan konular; konuya bağlı görevler yalnızca bunlarla ilerler */
    topicIds: string[] = []
  ): Promise<void> {
    const today = new Date().toISOString().split('T')[0]
    const { data } = await supabase
      .from('students').select('settings').eq('id', studentId).single()
    const settings = ((data?.settings ?? {}) as Record<string, unknown>)
    const taskRecord = settings.dailyTask as DailyTask | undefined
    if (!taskRecord || taskRecord.date !== today) return

    let allDone = true
    const updatedTasks = taskRecord.tasks.map((t) => {
      if (t.type === taskType && !t.completed && (!t.topicId || topicIds.includes(t.topicId))) {
        const newProgress = Math.min(t.progress + increment, t.target)
        const completed = newProgress >= t.target
        if (!completed) allDone = false
        return { ...t, progress: newProgress, completed }
      }
      if (!t.completed) allDone = false
      return t
    })

    const updated: DailyTask = {
      ...taskRecord,
      tasks: updatedTasks,
      completedAt: allDone ? Date.now() : taskRecord.completedAt,
    }
    await supabase.from('students').update({
      settings: { ...settings, dailyTask: updated },
    }).eq('id', studentId)

    useStudentStore.getState().setStudentData({ todayTask: updated })

    if (allDone && !taskRecord.completedAt) {
      await this.awardXP(studentId, taskRecord.xpReward, 'daily_task', 'Günlük görev tamamlandı!')
      useNotificationStore.getState().addNotification({
        type: 'daily_complete',
        title: 'Günlük Görev Tamamlandı! 🎉',
        body: `+${taskRecord.xpReward} XP kazandın`,
        icon: '✅',
      })
    }
  }

  async getOrCreateWeeklyTask(studentId: string, grade: 7 | 8): Promise<WeeklyTask> {
    const weekStart = this._getWeekStart()
    const { data } = await supabase
      .from('students').select('settings').eq('id', studentId).single()
    const settings = ((data?.settings ?? {}) as Record<string, unknown>)
    const existing = settings.weeklyTask as WeeklyTask | undefined

    if (existing?.weekStart === weekStart) return existing

    const tasks = this.generateWeeklyTasks(grade)
    const task: WeeklyTask = {
      id: crypto.randomUUID(),
      studentId,
      weekStart,
      tasks,
      xpReward: XP_REWARDS.weekly_task,
    }
    await supabase.from('students').update({
      settings: { ...settings, weeklyTask: task },
    }).eq('id', studentId)
    return task
  }

  private _getWeekStart(): string {
    const now = new Date()
    const day = now.getDay()
    const diff = day === 0 ? -6 : 1 - day
    const monday = new Date(now)
    monday.setDate(now.getDate() + diff)
    return monday.toISOString().split('T')[0]
  }

  private generateWeeklyTasks(grade: 7 | 8): TaskItem[] {
    const questionTarget = grade === 8 ? 60 : 40
    return [
      {
        id: crypto.randomUUID(),
        type: 'solve_questions',
        title: `${questionTarget} soru çöz`,
        description: 'Bu hafta toplam soru hedefi',
        target: questionTarget,
        progress: 0,
        completed: false,
        xpReward: 30,
      },
      {
        id: crypto.randomUUID(),
        type: 'study_minutes',
        title: '60 dakika çalış',
        description: 'Bu hafta toplam çalışma süresi',
        target: 60,
        progress: 0,
        completed: false,
        xpReward: 25,
      },
      {
        id: crypto.randomUUID(),
        type: 'topic_review',
        title: '3 konu tekrarla',
        description: 'Bu hafta konu tekrarı yap',
        target: 3,
        progress: 0,
        completed: false,
        xpReward: 25,
      },
      {
        id: crypto.randomUUID(),
        type: 'correct_streak',
        title: '5 doğru art arda',
        description: 'Arka arkaya 5 doğru yap',
        target: 5,
        progress: 0,
        completed: false,
        xpReward: 20,
      },
    ]
  }

  async updateWeeklyTaskProgress(
    studentId: string,
    taskType: string,
    increment: number
  ): Promise<void> {
    const weekStart = this._getWeekStart()
    const { data } = await supabase
      .from('students').select('settings').eq('id', studentId).single()
    const settings = ((data?.settings ?? {}) as Record<string, unknown>)
    const taskRecord = settings.weeklyTask as WeeklyTask | undefined
    if (!taskRecord || taskRecord.weekStart !== weekStart) return

    let allDone = true
    const updatedTasks = taskRecord.tasks.map((t) => {
      if (t.type === taskType && !t.completed) {
        const newProgress = Math.min(t.progress + increment, t.target)
        const completed = newProgress >= t.target
        if (!completed) allDone = false
        return { ...t, progress: newProgress, completed }
      }
      if (!t.completed) allDone = false
      return t
    })

    const updated: WeeklyTask = {
      ...taskRecord,
      tasks: updatedTasks,
      completedAt: allDone ? Date.now() : taskRecord.completedAt,
    }
    await supabase.from('students').update({
      settings: { ...settings, weeklyTask: updated },
    }).eq('id', studentId)

    useStudentStore.getState().setStudentData({ weeklyTask: updated })

    if (allDone && !taskRecord.completedAt) {
      await this.awardXP(studentId, taskRecord.xpReward, 'weekly_task', 'Haftalık hedefler tamamlandı!')
      useNotificationStore.getState().addNotification({
        type: 'weekly_complete',
        title: 'Haftalık Hedefler Tamamlandı! 🏆',
        body: `+${taskRecord.xpReward} XP kazandın`,
        icon: '🏆',
      })
    }
  }

  async updateAnswerStats(
    studentId: string,
    isCorrect: boolean,
    subjectCode: SubjectCode,
    timeSpentSeconds: number
  ): Promise<void> {
    const stats = await this.getOrCreateStats(studentId)
    const total = stats.totalQuestions + 1
    const correct = stats.totalCorrect + (isCorrect ? 1 : 0)
    const wrong = stats.totalWrong + (isCorrect ? 0 : 1)

    const subjectStats = [...stats.subjectStats]
    const subIdx = subjectStats.findIndex((s) => s.subjectCode === subjectCode)
    if (subIdx >= 0) {
      const s = subjectStats[subIdx]
      const sTotal = s.totalQuestions + 1
      const sCorrect = s.correct + (isCorrect ? 1 : 0)
      subjectStats[subIdx] = {
        ...s,
        totalQuestions: sTotal,
        correct: sCorrect,
        wrong: s.wrong + (isCorrect ? 0 : 1),
        accuracy: Math.round((sCorrect / sTotal) * 100),
        totalSeconds: s.totalSeconds + timeSpentSeconds,
      }
    } else {
      subjectStats.push({
        subjectCode,
        totalQuestions: 1,
        correct: isCorrect ? 1 : 0,
        wrong: isCorrect ? 0 : 1,
        accuracy: isCorrect ? 100 : 0,
        masteryAverage: 0,
        totalSeconds: timeSpentSeconds,
      })
    }

    const updated: StudentStats = {
      ...stats,
      totalQuestions: total,
      totalCorrect: correct,
      totalWrong: wrong,
      accuracy: Math.round((correct / total) * 100),
      totalStudySeconds: stats.totalStudySeconds + timeSpentSeconds,
      averageTimePerQuestion: Math.round((stats.totalStudySeconds + timeSpentSeconds) / total),
      subjectStats,
      updatedAt: Date.now(),
    }
    await this._saveStats(studentId, updated)

    await this.updateDailyTaskProgress(studentId, 'solve_questions', 1)
    await this.updateDailyTaskProgress(studentId, 'study_minutes', Math.round(timeSpentSeconds / 60))
    await this.updateWeeklyTaskProgress(studentId, 'solve_questions', 1)
    await this.updateWeeklyTaskProgress(studentId, 'study_minutes', Math.round(timeSpentSeconds / 60))
  }
}

export const gamificationService = new GamificationService()
